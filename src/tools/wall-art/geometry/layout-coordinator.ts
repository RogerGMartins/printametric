/** Atomic v2/v3 generation. Accepted archives are read-only inputs; a failed or
 * cancelled job returns no candidate and never releases the previous design. */
import { DesignError } from '../model/budget.ts';
import { LIMITS_V2, validateParametersV2, checkLayoutBudget } from '../model/validation-v2.ts';
import { definitionDigest,type FrameDesign,type AssetDesign } from '../model/definition.ts';
import { surfaceParameters, validateParametersV4 } from '../model/parameters-v4.ts';
import { enumerateCells } from './layouts/cells.ts';
import { clearancePairs, movementPairs } from './clearance.ts';
import { abortable, requestBatch } from './batch-client.ts';
import type { ParametersV2 } from '../model/parameters-v2.ts';
import { validateParametersV3, layoutParametersV3 } from '../model/validation-v3.ts';
import { surfaceContourIdentity } from '../model/part-identity.ts';
import { SURFACE_WORK_LIMITS } from './surface-work.ts';
import type { BaseContour, ExcludedContour } from './layout-metadata.ts';
import type { ArchivedPart, BatchPort, BatchRequest, BatchResult, LayoutSnapshot } from './batch-protocol.ts';

export type LayoutProgress={stage:'initialize'|'partition'|'parts'|'clearance'|'frame';completed:number;total:number};
export const NATIVE_BATCH_RESERVATION=Math.floor(LIMITS_V2.memoryBytes/6);
const footprintKeys=['width','height','outline','layout','pitch','gap','seed','straightBoundary'] as const;
export const sameFootprint=(a:Pick<ParametersV2,typeof footprintKeys[number]>,b:Pick<ParametersV2,typeof footprintKeys[number]>)=>footprintKeys.every(key=>a[key]===b[key]);

export interface LayoutHost {
  createPort: ()=>BatchPort;
  loadModule: (signal: AbortSignal)=>Promise<WebAssembly.Module>;
  progress?: (value: LayoutProgress)=>void;
  /** Other accepted-version native/renderer allocations retained by the caller. */
  reservedBytes?:number;
}

export async function generateLayout(value: unknown, revision: number, accepted: LayoutSnapshot | null,
  host: LayoutHost, signal: AbortSignal, generatorVersion: 2 | 3 | 4 = 2,design?:FrameDesign|AssetDesign,local?:import('../model/definition.ts').BlockDesign): Promise<LayoutSnapshot> {
  const localDigest=local?definitionDigest(local):undefined;
  if(generatorVersion!==2&&generatorVersion!==3&&generatorVersion!==4)throw new DesignError('VERSION','Unsupported layout generator.');
  const movement=generatorVersion===4?validateParametersV4(value):null;
  const surface=movement?surfaceParameters(movement):generatorVersion===3?validateParametersV3(value):null;
  const parameters=movement??surface??validateParametersV2(value),layoutParameters=surface?layoutParametersV3(surface):validateParametersV2(value);
  if(!Number.isSafeInteger(revision)||revision<1)throw new DesignError('PROTOCOL','Invalid model revision.');
  // Pure enumeration rejects excessive cell/contour work before any native heap.
  const outline=design?.generatorVersion===6&&design.outlineAssetId?design.assets[design.outlineAssetId]:undefined;
  const grid=design?.generatorVersion===6&&design.imageAssetId?design.assets[design.imageAssetId]:undefined;
  const image=grid?.kind==='image'&&design?.generatorVersion===6?{asset:grid,settings:design.image}:undefined;
  const custom=outline?.kind==='outline'&&design?.generatorVersion===6?{asset:outline,fit:design.outlineFit}:undefined;
  const reuse=Boolean(!custom&&accepted&&!accepted.bases.some(b=>b.imported)&&sameFootprint(accepted.parameters,parameters)&&!(generatorVersion===2&&(accepted.generatorVersion??2)>2));
  const cells=reuse?[]:enumerateCells(layoutParameters);
  const started=performance.now(),job=new AbortController();
  const cancel=()=>job.abort(signal.reason??new DesignError('CANCELLED','Generation cancelled.'));
  signal.addEventListener('abort',cancel,{once:true});if(signal.aborted)cancel();
  const timer=setTimeout(()=>job.abort(new DesignError('TIMEOUT','Generation exceeded 120 seconds. The previous design is retained. Increase pitch or reduce dimensions.','pitch')),LIMITS_V2.timeoutMs);
  const workers=accepted||host.reservedBytes?2:3;
  const bases: BaseContour[]=reuse?[...accepted!.bases]:[],excluded: ExcludedContour[]=reuse?[...accepted!.excluded]:[],parts: ArchivedPart[]=[];
  if(surface&&reuse){
    const version=movement?4:3;
    bases.splice(0,bases.length,...bases.map(b=>surfaceContourIdentity(b,version)));
    excluded.splice(0,excluded.length,...excluded.map(b=>surfaceContourIdentity(b,version)));
  }
  let retainedBytes=reuse?accepted!.partitionBytes:0,operations=0,triangles=0,wasmBytes=0,contourVertices=0;
  let evaluations=0,reservedOperations=0,reservedEvaluations=0;
  const acceptedBytes=accepted?accepted.retainedBytes+accepted.result.budget.meshBytes*3:0;
  const check=()=>{
    checkLayoutBudget({parts:bases.length,contourVertices,cadOperations:operations,triangles,
      // Candidate copies, normal/GPU arrays and accepted renderer coexist with
      // active native heaps. Whole-process measurements remain separate evidence.
      memoryBytes:workers*NATIVE_BATCH_RESERVATION+acceptedBytes+(host.reservedBytes??0)+retainedBytes*4});
    job.signal.throwIfAborted();
    if(evaluations>SURFACE_WORK_LIMITS.evaluations)throw new DesignError('SURFACE_BUDGET','Surface evaluation budget exceeded.','density');
  };
  try {
    check();host.progress?.({stage:'initialize',completed:0,total:0});
    const module=await abortable(host.loadModule(job.signal),job.signal);
    const run=async(stage: BatchRequest['stage'],items: unknown[],accept:(result:BatchResult)=>void)=>{
      // Curved v3 construction needs smaller fresh heaps than the v2 part path.
      const batchSize=surface&&stage==='parts'?16:32;
      let next=0,completed=0;
      host.progress?.({stage:stage as LayoutProgress['stage'],completed,total:items.length});
      const lane=async()=>{
        try {
          while(next<items.length){
            check();const start=next;next+=batchSize;
            const operationLimit=Math.min(SURFACE_WORK_LIMITS.operations-operations-reservedOperations,Math.floor((SURFACE_WORK_LIMITS.operations-operations)/workers));
            const evaluationLimit=stage==='parts'?Math.min(SURFACE_WORK_LIMITS.evaluations-evaluations-reservedEvaluations,Math.floor((SURFACE_WORK_LIMITS.evaluations-evaluations)/workers)):0;
            if(surface&&operationLimit<1)throw new DesignError('GENERATION_BUDGET','Native operation allowance exhausted.','pitch');
            if(surface){reservedOperations+=operationLimit;reservedEvaluations+=evaluationLimit;}
            let result:BatchResult;
            try {result=await requestBatch(host.createPort,{stage,items:items.slice(start,start+batchSize),parameters,generatorVersion,module,reservation:NATIVE_BATCH_RESERVATION,
              ...(local&&stage==='parts'?{blocks:local.blocks}:{}),
              ...(image&&stage==='parts'?{image}:{}),...(custom&&stage==='partition'?{custom}:{}),...(surface?{operationLimit,evaluationLimit}:{})} as BatchRequest,job.signal);}
            finally{if(surface){reservedOperations-=operationLimit;reservedEvaluations-=evaluationLimit;}}
            for(const key of ['operations','triangles','retainedBytes','wasmBytes'] as const)
              if(!Number.isSafeInteger(result[key])||result[key]<0)throw new DesignError('PROTOCOL','Invalid native batch accounting.');
            if(result.wasmBytes+result.retainedBytes>NATIVE_BATCH_RESERVATION)throw new DesignError('GENERATION_BUDGET','Native batch exceeded its memory reservation.');
            if(surface){
              if(!Number.isSafeInteger(result.evaluations)||result.evaluations!<0||result.evaluations!>evaluationLimit||result.operations>operationLimit)
                throw new DesignError('PROTOCOL','Invalid surface work accounting.');
              evaluations+=result.evaluations!;
            }
            operations+=result.operations;triangles+=result.triangles;wasmBytes=Math.max(wasmBytes,result.wasmBytes);
            accept(result);completed+=Math.min(batchSize,items.length-start);check();
            host.progress?.({stage:stage as LayoutProgress['stage'],completed,total:items.length});
          }
        }catch(error){job.abort(error);throw error;}
      };
      const results=await Promise.allSettled(Array.from({length:workers},lane));
      const failure=results.find(result=>result.status==='rejected');
      if(failure?.status==='rejected')throw job.signal.reason??failure.reason;
    };
    if(!reuse)await run('partition',cells,result=>{
      bases.push(...result.bases);excluded.push(...result.excluded);retainedBytes+=result.retainedBytes;
      // Native path commands bound the actual retained contour complexity too.
      contourVertices+=JSON.stringify([result.bases.map(base=>base.paths),result.excluded.map(base=>base.paths)]).match(/[MLCQAZ]/gi)?.length??0;
    });
    else contourVertices=JSON.stringify([...bases,...excluded].map(base=>base.paths)).match(/[MLCQAZ]/gi)?.length??0;
    check();
    if(!bases.length)throw new DesignError('CONTOUR','All cells were excluded. Increase dimensions or reduce the gap.');
    if(!reuse){
      bases.sort((a,b)=>b.centroid[1]-a.centroid[1]||a.centroid[0]-b.centroid[0]||(a.id<b.id?-1:a.id>b.id?1:0));
      bases.forEach((base,index)=>{base.mapNumber=index+1;});
      excluded.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
    }
    if(local){
      const ids=new Set(bases.map(b=>b.id));
      if(Object.keys(local.blocks).some(id=>!ids.has(id)))throw new DesignError('IDENTITY','An edited block is missing from this layout.');
    }
    const partitionBytes=retainedBytes;
    await run('parts',bases,result=>{parts.push(...result.parts);retainedBytes+=result.retainedBytes;});
    parts.sort((a,b)=>a.part.mapNumber-b.part.mapNumber);
    if(parts.length!==bases.length||parts.some((item,index)=>item.part.id!==bases[index]!.id||item.part.mapNumber!==index+1))
      throw new DesignError('PROTOCOL','Native generation lost a part or changed its identity.');
    const boxes=parts.map(item=>({id:item.part.id,bounds:item.assemblyBounds,clearanceHull:item.clearanceHull}));
    const pairs=movement?movementPairs(boxes):clearancePairs(boxes);
    const chunk:[ArchivedPart,ArchivedPart][]=[];
    for(const [a,b] of pairs){
      chunk.push([parts[a]!,parts[b]!]);
      if(chunk.length===workers*32){await run('clearance',chunk,()=>{});chunk.length=0;}
    }
    if(chunk.length)await run('clearance',chunk,()=>{});
    let frame:LayoutSnapshot['frame'];
    if(design?.frame.frameEnabled){
      await run('frame',[{frame:design.frame,bed:design.bed,bases,parts,...(custom?{custom}:{})}],result=>{
        frame=result.frame;retainedBytes+=result.retainedBytes;
      });
      if(!frame?.parts.length||frame.parts.length!==frame.tiles.length)throw new DesignError('PROTOCOL','Missing native frame tiles.');
    }
    const bounds={min:[Infinity,Infinity,Infinity] as [number,number,number],max:[-Infinity,-Infinity,-Infinity] as [number,number,number]};
    let meshBytes=0;
    for(const item of frame?[...parts,...frame.parts]:parts){
      for(let axis=0;axis<3;axis++){bounds.min[axis]=Math.min(bounds.min[axis]!,item.assemblyBounds.min[axis]!);bounds.max[axis]=Math.max(bounds.max[axis]!,item.assemblyBounds.max[axis]!);}
      meshBytes+=item.part.mesh.positions.byteLength+item.part.mesh.indices.byteLength;
    }
    const exclusionKey=excluded.length?Array.from(new Uint8Array(await abortable(crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(excluded))),job.signal)),v=>v.toString(16).padStart(2,'0')).join(''):'';
    check();
    return {parameters,generatorVersion,bases,excluded,parts,exclusionKey,partitionBytes,retainedBytes,...(frame?{frame}:{}),
      result:{revision,digest:localDigest??definitionDigest(design??(movement?{modelSchemaVersion:4,generatorVersion:4,parameters:movement}:surface?{modelSchemaVersion:3,generatorVersion:3,parameters:surface}:{modelSchemaVersion:2,generatorVersion:2,parameters:layoutParameters})),units:'mm',parts:parts.map(item=>item.part),bounds,
        diagnostics:excluded.length?[`${excluded.length} fragments excluded. Review the numbered plan before export.`]:[],
        budget:{triangles,meshBytes,wasmBytes,elapsedMs:performance.now()-started}}};
  }finally{clearTimeout(timer);signal.removeEventListener('abort',cancel);job.abort();}
}
