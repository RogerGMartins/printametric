/** Version dispatch and atomic accepted designs. Generator 1 keeps its original
 * worker path; generators 2/3 retain immutable archives outside disposable heaps. */
import type { ExportFormat,ModelResult } from '../../../shared/geometry/types.ts';
import { DesignError, LIMITS } from '../model/budget.ts';
import { definitionDigest,validateSavedDefinition,type SavedDefinition as DesignDefinition } from '../model/definition.ts';
import { bandFor, starterPalette, validatePalette } from '../model/colour.ts';
import {imageBand} from '../assets/image.ts';
import { STARTER_PARAMETERS } from '../model/parameters-v4.ts';
import { upgradePartCorrespondence } from '../model/part-identity.ts';
import { generateLayout,type LayoutHost,type LayoutProgress } from '../geometry/layout-coordinator.ts';
import type { LayoutSnapshot } from '../geometry/batch-protocol.ts';
import type { WorkerPort } from '../geometry/protocol.ts';
import { WallArtClient } from './worker-client.ts';
import type { exportLayout } from './layout-export.ts';

function assign(definition:DesignDefinition,result:ModelResult){
  if(!('palette' in definition))return result;
  const {palette,parameters:{width,height}}=definition;
  const blocks='blocks' in definition?definition.blocks:{};
  const colours=[...new Set(Object.values(blocks).flatMap(b=>b.colour?[b.colour]:[]))].sort();
  return {...result,parts:result.parts.map(part=>{
    if(!Number.isFinite(part.surfaceMean))throw new DesignError('SAMPLE','Missing surface sample. Regenerate the design.');
    const colour=blocks[part.id]?.colour;
    if(colour){const slot=palette.bandCount+1+colours.indexOf(colour);return {...part,material:{slot,colour,label:`Block ${slot}`}};}
    const slot=definition.generatorVersion===6&&definition.image.colour?imageBand(part.imageMean!,palette):bandFor(palette,part.id,part.surfaceMean!,part.translation,width,height);
    return {...part,material:{slot,colour:palette.colours[slot-1]!,label:palette.labels[slot-1]!}};
  })};
}
export interface AcceptedDefinition {
  definition:DesignDefinition;result:ModelResult;originalBytes:Uint8Array|null;layout:LayoutSnapshot|null;
}
export type UpgradePreview=LayoutSnapshot & {definition:Extract<DesignDefinition,{generatorVersion:3|4|5|6}>;source:AcceptedDefinition;
  correspondence:ReturnType<typeof upgradePartCorrespondence>};
export interface DesignSnapshot {
  accepted:AcceptedDefinition|null;status:'starting'|'generating'|'ready'|'recovering'|'failed';
  error:{code:string;message:string;field?:string}|null;exporting:ExportFormat|null;
  progress:LayoutProgress|null;upgrade:UpgradePreview|null;acknowledgedKey:string;
}
export type LayoutDownload=Awaited<ReturnType<typeof exportLayout>>;
export interface DesignClientHost extends LayoutHost {
  createLegacy:()=>WorkerPort;
  exportLayout:typeof exportLayout;
  download:(data:Uint8Array<ArrayBuffer>|LayoutDownload,format:ExportFormat,revision:number,manifest?:Uint8Array<ArrayBuffer>)=>void;
}
type Candidate={definition:DesignDefinition;originalBytes:Uint8Array|null;upgrade:boolean;source?:AcceptedDefinition};
export class DesignClient {
  snapshot:DesignSnapshot={accepted:null,status:'starting',error:null,exporting:null,progress:null,upgrade:null,acknowledgedKey:''};
  private generation:AbortController|null=null;
  private exporting:AbortController|null=null;
  private legacy:WallArtClient|null=null;
  private legacyListening=false;
  private sequence=0;
  private revision=0;
  private disposed=false;
  private queued:Candidate|null=null;
  private pending:Candidate|null=null;
  private readonly host:DesignClientHost;
  private readonly changed:(snapshot:DesignSnapshot)=>void;
  constructor(host:DesignClientHost,changed:(snapshot:DesignSnapshot)=>void){this.host=host;this.changed=changed;}
  private publish(patch:Partial<DesignSnapshot>){if(this.disposed)return;this.snapshot={...this.snapshot,...patch};this.changed(this.snapshot);}
  start(){this.submit({modelSchemaVersion:5,generatorVersion:4,parameters:{...STARTER_PARAMETERS},palette:starterPalette()});}
  recolour(value:unknown,metadata?:DesignDefinition){
    const accepted=this.snapshot.accepted;
    if(!accepted){
      const job=this.pending;
      if(job&&!job.originalBytes&&'palette' in job.definition)job.definition={...job.definition,palette:validatePalette(value)};
      return;
    }
    if(!('palette' in accepted.definition)||this.snapshot.upgrade)return;
    const palette=validatePalette(value),definition=metadata??{...accepted.definition,palette};
    if(metadata&&definitionDigest(metadata)!==accepted.result.digest)throw Error('Colour changes must preserve geometry.');
    const result=assign(definition,accepted.result);
    for(const job of [this.pending,this.queued])if(job&&'palette' in job.definition&&!job.originalBytes&&!job.upgrade)job.definition={...job.definition,palette};
    this.publish({accepted:{...accepted,definition,result,originalBytes:null,layout:accepted.layout&&{...accepted.layout,result}}});
  }
  submit(value:unknown,originalBytes:Uint8Array|null=null,upgrade=false){
    const definition=validateSavedDefinition(value);
    const source=this.snapshot.accepted;
    if(upgrade&&(!source||source.definition.modelSchemaVersion>=definition.modelSchemaVersion||definition.generatorVersion<3))
      throw new DesignError('VERSION','Choose a newer surface generator.');
    const candidate={definition,originalBytes,upgrade,...(upgrade&&source?{source}:{})};
    if(this.disposed)return;
    if(this.pending&&definitionDigest(this.pending.definition)===definitionDigest(definition)&&this.pending.originalBytes===originalBytes&&this.pending.upgrade===upgrade)return;
    if(this.exporting||this.snapshot.exporting){this.queued=candidate;return;}
    this.queued=null;
    this.run(candidate);
  }
  private accept(candidate:Candidate,result:ModelResult,layout:LayoutSnapshot|null){
    result=assign(candidate.definition,result);
    if(layout)layout={...layout,result};
    const ack=layout?.exclusionKey===this.snapshot.accepted?.layout?.exclusionKey?this.snapshot.acknowledgedKey:'';
    this.pending=null;
    if(layout){this.legacyListening=false;this.legacy?.dispose();this.legacy=null;}
    this.publish({accepted:{definition:candidate.definition,result,originalBytes:candidate.originalBytes,layout},status:'ready',error:null,progress:null,upgrade:null,acknowledgedKey:ack});
  }
  private run(candidate:Candidate){
    if(candidate.upgrade&&candidate.source!==this.snapshot.accepted){this.fail(new DesignError('REVISION','The upgrade source changed. Preview the upgrade again.'));return;}
    const sequence=++this.sequence;this.generation?.abort();this.generation=null;
    this.pending=candidate;this.legacyListening=false;
    this.publish({status:'generating',error:null,progress:null,upgrade:null});
    if(candidate.definition.generatorVersion===1){
      // Retain an existing v1 worker only when it owns the accepted v1 design.
      if(!this.legacy){
        const client=new WallArtClient(this.host.createLegacy,state=>{
          if(this.disposed||!this.legacyListening||this.legacy!==client)return;
          if(state.accepted&&state.status==='ready'&&!state.error&&this.pending?.definition.generatorVersion===1&&
            state.accepted.result.digest===definitionDigest(this.pending.definition)&&state.accepted.originalBytes===this.pending.originalBytes)
            this.accept(this.pending,state.accepted.result,null);
          else if(state.error){this.pending=null;this.publish({status:this.snapshot.accepted?'ready':'failed',error:state.error,exporting:null});}
          else {
            if(state.accepted&&state.status==='ready'&&!this.pending&&this.snapshot.accepted&&this.legacyMatchesAccepted())
              this.publish({accepted:{...this.snapshot.accepted,result:state.accepted.result}});
            this.publish({status:state.status,exporting:state.exporting});
          }
          // STEP completion publishes before retiring its heap. Submit only after
          // that synchronous sequence; a newer submission clears the old queue.
          if(!state.exporting&&this.queued)queueMicrotask(()=>{if(!this.snapshot.exporting)this.pump();});
        },(bytes,format,revision)=>this.host.download(bytes,format,revision));
        this.legacy=client;client.start();
      }
      this.legacyListening=true;
      try {this.legacy.submit(candidate.definition.parameters,candidate.originalBytes);}
      catch(error){this.fail(error);}
      return;
    }
    // Hidden legacy work must not change the CAD backing the retained definition.
    // An idle matching heap can survive an upgrade preview; all others retire.
    if(this.legacy&&!this.legacyMatchesAccepted()){this.legacy.dispose();this.legacy=null;}
    const controller=new AbortController();this.generation=controller;
    const old=this.snapshot.accepted;
    const reservedBytes=old&&!old.layout?LIMITS.memoryBytes+old.result.budget.wasmBytes+old.result.budget.meshBytes*4:0;
    const host={...this.host,reservedBytes,progress:(progress:LayoutProgress)=>{if(sequence===this.sequence&&!controller.signal.aborted)this.publish({progress});}};
    const design=candidate.definition;
    void generateLayout(design.parameters,++this.revision,this.snapshot.accepted?.layout??null,host,controller.signal,'frame' in design?4:design.generatorVersion,'frame' in design?design:undefined,'blocks' in design?design:undefined).then(layout=>{
      if(this.disposed||sequence!==this.sequence)return;
      this.generation=null;this.pending=null;
      if(candidate.upgrade){
        if(candidate.definition.generatorVersion===1||candidate.definition.generatorVersion===2||!candidate.source||candidate.source!==this.snapshot.accepted)throw new DesignError('REVISION','Upgrade source changed.');
        const sourceParts=candidate.source.layout?candidate.source.layout.bases:candidate.source.result.parts;
        const correspondence=upgradePartCorrespondence(sourceParts,layout.bases,candidate.definition.generatorVersion===3?3:4);
        this.publish({upgrade:{...layout,definition:candidate.definition,source:candidate.source,correspondence},status:'ready',progress:null});
      }
      else this.accept(candidate,layout.result,layout);
    }).catch(error=>{if(!this.disposed&&sequence===this.sequence){this.generation=null;this.fail(error);}});
  }
  private fail(error:unknown){this.pending=null;this.publish({status:this.snapshot.accepted?'ready':'failed',progress:null,
    error:{code:error instanceof DesignError?error.code:'CAD',message:error instanceof Error?error.message:'CAD failed.',...(error instanceof DesignError&&error.field?{field:error.field}:{})}});}
  confirmUpgrade(){
    const preview=this.snapshot.upgrade;
    if(!preview||preview.source!==this.snapshot.accepted||this.snapshot.status!=='ready'||this.snapshot.exporting)return;
    // Confirmation releases the old source; do not retain preview provenance in archives.
    const {definition,source:_source,correspondence:_correspondence,...layout}=preview;
    this.accept({definition,originalBytes:null,upgrade:false},layout.result,layout);
  }
  cancelGeneration(){
    ++this.sequence;this.queued=null;this.pending=null;this.generation?.abort();this.generation=null;
    const accepted=this.snapshot.accepted;
    if(accepted?.definition.generatorVersion===1){
      if(this.legacy?.snapshot.exporting){this.legacy.cancelGeneration();return;}
      if(!this.legacyMatchesAccepted()){
        this.legacyListening=false;this.legacy?.dispose();this.legacy=null;
        this.run({definition:accepted.definition,originalBytes:accepted.originalBytes,upgrade:false});return;
      }
      this.legacyListening=true;
    }
    else if(this.legacy){this.legacyListening=false;this.legacy.dispose();this.legacy=null;}
    this.publish({status:this.snapshot.accepted?'ready':'failed',upgrade:null,progress:null,error:this.snapshot.accepted?null:{code:'CANCELLED',message:'Generation cancelled. Retry when ready.'}});
  }
  acknowledge(){const layout=this.snapshot.accepted?.layout;if(layout)this.publish({acknowledgedKey:layout.exclusionKey});}
  /** Committing the accepted values supersedes queued edits without regenerating
   * matching CAD or changing the original imported bytes. */
  clearError(){
    this.queued=null;
    if(this.snapshot.accepted?.definition.generatorVersion===1){
      if(!this.legacyMatchesAccepted(true)){this.cancelGeneration();return;}
      this.legacyListening=true;this.legacy?.clearError();
    }
    this.publish({error:null});
  }
  retry(){const definition=this.snapshot.accepted?.definition??{modelSchemaVersion:5 as const,generatorVersion:4 as const,parameters:{...STARTER_PARAMETERS},palette:starterPalette()};
    if(definition.generatorVersion===1){this.legacy?.dispose();this.legacy=null;}
    this.submit(definition,this.snapshot.accepted?.originalBytes??null);}
  export(format:ExportFormat,frame:boolean|'coupon'=false){
    const accepted=this.snapshot.accepted;
    if(!accepted||this.pending||this.snapshot.upgrade||this.snapshot.error||this.snapshot.status!=='ready'||this.snapshot.exporting)return;
    if(!accepted.layout){
      if(!this.legacyMatchesAccepted()){this.fail(new DesignError('CAD_SYNC','Restore the accepted design before exporting. Select Revert or Retry.'));return;}
      this.legacyListening=true;this.legacy?.export(format);return;
    }
    let layout=accepted.layout;
    if(frame){
      if(!layout.frame)return;
      const parts=frame==='coupon'?layout.frame.coupon:layout.frame.parts;
      layout={...layout,parts,result:{...layout.result,parts:parts.map(item=>item.part)}};
    }
    const controller=new AbortController();this.exporting=controller;
    this.publish({exporting:format});
    void this.host.exportLayout(layout,format,this.snapshot.acknowledgedKey,this.host,controller.signal).then(download=>{
      if(this.disposed||controller.signal.aborted){void download.release();return;}
      try {
        const manifest=format==='stl'&&!frame&&'palette' in accepted.definition?
          new TextEncoder().encode(JSON.stringify({revision:accepted.result.revision,units:'mm',
            parts:accepted.result.parts.map(({id,mapNumber,material})=>({id,mapNumber,material}))})):undefined;
        this.host.download(download,format,accepted.result.revision,manifest);
      }
      catch(error){void download.release();throw error;}
    }).catch(error=>{if(!this.disposed&&!controller.signal.aborted)this.fail(error);}).finally(()=>{
      if(this.exporting===controller){this.exporting=null;this.publish({exporting:null});this.pump();}
    });
  }
  private pump(){const candidate=this.queued;this.queued=null;if(candidate&&!this.disposed)this.run(candidate);}
  private legacyMatchesAccepted(allowError=false){
    const accepted=this.snapshot.accepted,state=this.legacy?.snapshot;
    return accepted?.definition.generatorVersion===1&&state?.status==='ready'&&(allowError||!state.error)&&
      state.accepted?.result.digest===definitionDigest(accepted.definition)&&state.accepted.originalBytes===accepted.originalBytes;
  }
  cancelExport(){this.queued=null;this.exporting?.abort();if(this.legacyListening)this.legacy?.cancelExport();}
  dispose(){this.disposed=true;++this.sequence;this.generation?.abort();this.exporting?.abort();this.legacy?.dispose();this.queued=null;}
}
