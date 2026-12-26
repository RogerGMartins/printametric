/** React owns drafts and download controls; DesignClient owns accepted revisions. */
import { useEffect,useRef,useState } from 'react';
import { downloadBytes } from '../../../shared/export/download.ts';
import { STARTER_PARAMETERS,newInfluence,type Influence } from '../model/parameters-v4.ts';
import { definitionDigest,geometryDefinition,type SavedDefinition,type DesignDefinition } from '../model/definition.ts';
import {resizeOutline} from '../assets/settings.ts';
import { assetFileBytes,parseSavedDesign,serializeVersionedDesign } from '../model/design-file.ts';
import { proposeUpgradeV5,proposeUpgradeV6,proposeUpgradeV7 } from '../model/migrate-v4.ts';
import { starterPalette } from '../model/colour.ts';
import {livePreview} from './live-preview.ts';
import type {Blocks,BlockEdit} from '../model/blocks.ts';
import {emptyBindings,type Bindings} from '../integrations/materials.ts';
import {validatePalette} from '../model/colour.ts';
import type { ColourDesign } from '../model/definition.ts';
import { adaptPreset } from '../model/catalogue.ts';
import { DesignError } from '../model/budget.ts';
import { DesignClient,type DesignSnapshot,type LayoutDownload } from './design-client.ts';
import { createLayoutHost } from './layout-host.ts';
import { exportLayout } from './layout-export.ts';
import { decimal,definitionDrafts,parseDefinitionDrafts } from './definition-drafts.ts';
import {advance,empty} from '../projects/history.ts';
import {useProjects} from '../projects/useProjects.ts';
import {decode,designOf,encode,fresh,project,source,type Project} from '../projects/document.ts';

const initial:Extract<DesignDefinition,{generatorVersion:4}>={modelSchemaVersion:4,generatorVersion:4,parameters:{...STARTER_PARAMETERS}};
const factory:ColourDesign={...initial,modelSchemaVersion:5,palette:starterPalette()};
type Baseline={name:string;design:ColourDesign};
const defaults={name:'Factory',design:factory};
type Transaction={design:ColourDesign;baseline:Baseline};
export function useWallArt(locale:'en'|'it'='en'){
  const [doc,setDoc]=useState(()=>({...fresh(source(factory)),name:'Factory'}));
  const [history,remember]=useState(empty);
  const base=designOf(doc.baseline);
  const baseline:Baseline='palette' in base?{name:doc.name,design:{...factory,parameters:base.parameters,palette:base.palette}}:defaults;
  const transaction=useRef<{bytes:Uint8Array;accept:()=>void}|null>(null);
  const [fallback,setFallback]=useState<Baseline|null>(null);
  const [manifest,setManifest]=useState<{bytes:Uint8Array<ArrayBuffer>;name:string}|null>(null);
  const [snapshot,setSnapshot]=useState<DesignSnapshot>({accepted:null,status:'starting',error:null,exporting:null,progress:null,upgrade:null,acknowledgedKey:''});
  const [drafts,setDrafts]=useState(()=>definitionDrafts(initial)),[version,setVersion]=useState<1|2|3|4>(4);
  const [selection,select]=useState(0),[placing,place]=useState(false);
  const previous=useRef<DesignDefinition>(initial);
  useEffect(()=>{if(!placing)return;function escape(e:KeyboardEvent){if(e.key==='Escape')place(false);}
    window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);},[placing]);
  const [plan,setPlan]=useState(false),[selectedPart,setSelectedPart]=useState(1);
  const [inputError,setInputError]=useState<{message:string;field?:string}|null>(null),[loadingFile,setLoadingFile]=useState(false);
  const [downloadHeld,setDownloadHeld]=useState(false);
  const downloadRef=useRef<{download:LayoutDownload;url:string}|null>(null);
  const client=useRef<DesignClient|null>(null),pendingImport=useRef<Uint8Array|null>(null),loadSequence=useRef(0);
  const draftRef=useRef(drafts);draftRef.current=drafts;
  const versionRef=useRef(version);versionRef.current=version;
  const saved=snapshot.accepted?.definition;
  const [firstPalette,setFirstPalette]=useState(factory.palette);
  const palette=saved&&'palette' in saved?saved.palette:null;
  const quickPalette=saved?palette:firstPalette;
  const frameDesign=saved&&'frame' in saved?saved:null;
  const [blockId,pickBlock]=useState('');
  const [local,setLocal]=useState<Blocks|null>(null);
  const localRef=useRef<Blocks|null>(null);
  const stored=saved&&'blocks' in saved?saved.blocks:{};
  const blocks=local??stored;
  function updateBlocks(next:Blocks|null){localRef.current=next;setLocal(next);}
  function editBlock(patch:BlockEdit|null,submit=false){
    if(!blockId)return;
    if(saved?.modelSchemaVersion===5&&snapshot.accepted?.originalBytes&&!localRef.current&&
      !confirm(locale==='it'?'Aggiornare il progetto al formato 9?':'Upgrade this design to format 9 for individual block edits?'))return;
    const next={...(localRef.current??stored)};
    if(patch)next[blockId]={...next[blockId],...patch};else delete next[blockId];
    updateBlocks(next);setInputError(null);if(submit)commit();
  }
  useEffect(()=>{
    if(!blockId)return;
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!document.querySelector('dialog[open]'))pickBlock('');};
    window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);
  },[blockId]);
  const [frameView,setFrameView]=useState({mode:'Assembly',colour:'#74787d'});
  function withPalette(d:DesignDefinition):SavedDefinition{
    if(d.generatorVersion!==4)return d;
    if(localRef.current&&(!saved||saved.modelSchemaVersion===5||saved.modelSchemaVersion===9))return {...factory,modelSchemaVersion:9,blocks:localRef.current,parameters:d.parameters,palette:quickPalette??firstPalette};
    if(!saved)return {...factory,parameters:d.parameters,palette:firstPalette};
    if(!('palette' in saved))return d;
    const next={...saved,parameters:d.parameters};
    return next.generatorVersion===6?resizeOutline(next):next;
  }
  function apply(saved:SavedDefinition){const definition=geometryDefinition(saved);previous.current=definition;select(0);place(false);const next=definitionDrafts(definition);draftRef.current=next;versionRef.current=definition.generatorVersion;setDrafts(next);setVersion(definition.generatorVersion);setInputError(null);}
  const current=useRef(doc);current.current=doc;
  function record(next:Project,move:'edit'|'undo'|'redo'|'open'='edit'){
    const prior=current.current;current.current=next;setDoc(next);
    remember(h=>move==='open'?empty():advance(h,prior,move));
  }
  function report(error:unknown){setInputError({message:error instanceof Error?error.message:'The design could not be loaded.',...(error instanceof DesignError&&error.field?{field:error.field}:{})});}
  useEffect(()=>{
    let last:SavedDefinition|undefined;
    const controller=new DesignClient({...createLayoutHost(),createLegacy:()=>new Worker(new URL('../geometry/worker.ts',import.meta.url),{type:'module'}),exportLayout,
      download(data,format,revision,groups){
        setManifest(groups?{bytes:groups,name:`wall-art-r${revision}-groups.json`}:null);
        const name=`wall-art-r${revision}-mm.${format==='3mf'?'model.3mf':format}`;
        if(data instanceof Uint8Array){downloadBytes(data,name,format==='3mf'?'model/3mf':'application/octet-stream');return;}
        const url=URL.createObjectURL(data.file),anchor=document.createElement('a');anchor.href=url;anchor.download=name;
        document.body.append(anchor);anchor.click();anchor.remove();downloadRef.current={download:data,url};setDownloadHeld(true);
      }},state=>{
        setSnapshot(state);
        if(pendingImport.current&&state.accepted?.originalBytes===pendingImport.current){
          const t=transaction.current?.bytes===pendingImport.current?transaction.current:null;
          if(t)t.accept();else record(fresh(decode(pendingImport.current)),'open');
          setFallback(null);transaction.current=null;
          updateBlocks(null);pickBlock('');apply(state.accepted.definition);pendingImport.current=null;
        }
        else if(state.error){pendingImport.current=null;transaction.current=null;}
        else if(state.accepted&&state.accepted.definition!==last){
          const design=source(state.accepted.definition),p=current.current;
          if(design!==p.design)record({...p,design,...(designOf(p.baseline).modelSchemaVersion!==state.accepted.definition.modelSchemaVersion?{baseline:design,name:'Upgrade',preset:null}:{})});
        }
        last=state.accepted?.definition;
      });
    client.current=controller;controller.start();
    return()=>{loadSequence.current++;controller.dispose();if(client.current===controller)client.current=null;
      const held=downloadRef.current;downloadRef.current=null;if(held){URL.revokeObjectURL(held.url);void held.download.release().catch(()=>{});}};
  },[]);
  function change(name:string,value:string,raw?:string){loadSequence.current++;setLoadingFile(false);pendingImport.current=null;const next={...draftRef.current,[name]:value};
    if(raw===undefined)delete next['raw:'+name];else next['raw:'+name]=raw;
    if(versionRef.current===4&&(name==='width'||name==='height')&&next.panelWidth===undefined){next.panelWidth=draftRef.current.width!;next.panelHeight=draftRef.current.height!;}
    draftRef.current=next;setDrafts(next);}
  function entry(name:string,fallback=''){
    const raw=drafts['raw:'+name],value=drafts[name]??fallback;
    return {type:locale==='it'||raw!==undefined?'text':'number',value:raw??(locale==='it'?value.replace('.',','):value),
      onChange:(event:{target:{value:string}})=>{const text=event.target.value;
        if(locale==='it')change(name,decimal(text,locale),text);else change(name,decimal(text,locale));}};
  }
  function commit(){try{
    const definition=parseDefinitionDrafts(draftRef.current,versionRef.current);setInputError(null);
    if(definition.generatorVersion===4&&definitionDigest(definition)!==definitionDigest(previous.current)){
      previous.current=definition;
      draftRef.current=definitionDrafts(definition);setDrafts(draftRef.current);
    }
    if(saved&&'palette' in saved&&definition.generatorVersion===4&&Object.keys(localRef.current??stored).length&&
      (['width','height','pitch','layout','outline','seed','straightBoundary'] as const).some(k=>saved.parameters[k]!==definition.parameters[k])){
      if(!confirm(locale==='it'?'Eliminare le modifiche ai blocchi?':'Changing layout will clear individual block edits. Continue?')){apply(saved);return;}
      updateBlocks({});pickBlock('');
    }
    const candidate=withPalette(definition);
    if(saved&&definitionDigest(candidate)===definitionDigest(saved)&&snapshot.status==='ready'){client.current?.clearError();return;}
    client.current?.submit(candidate);
  }catch(error){report(error);}}
  async function load(file:File|undefined){if(!file)return;const sequence=++loadSequence.current;setLoadingFile(true);
    try{if(file.size>assetFileBytes)throw new DesignError('FILE_SIZE','Design files must be at most 16 MiB.');
      const bytes=new Uint8Array(await file.arrayBuffer());if(sequence!==loadSequence.current)return;
      const definition=parseSavedDesign(bytes);
      if(snapshot.accepted)await projects.flush();
      if(sequence!==loadSequence.current)return;
      pendingImport.current=bytes;client.current?.submit(definition,bytes);setInputError(null);
    }catch(error){if(sequence===loadSequence.current){pendingImport.current=null;report(error);}}
    finally{if(sequence===loadSequence.current)setLoadingFile(false);}}
  function revert(){loadSequence.current++;setLoadingFile(false);pendingImport.current=null;updateBlocks(null);pickBlock('');client.current?.cancelGeneration();apply(snapshot.accepted?.definition??initial);}
  let validDraft:DesignDefinition|null=null;try{validDraft=parseDefinitionDrafts(drafts,version);}catch{/* Keep invalid text editable. */}
  const dirty=!validDraft||!saved||definitionDigest(validDraft)!==definitionDigest(geometryDefinition(saved))||
    (local!==null&&JSON.stringify(blocks,Object.keys({...blocks,...stored}).sort().concat('family','height','topRatio','concavity','colour'))!==JSON.stringify(stored,Object.keys({...blocks,...stored}).sort().concat('family','height','topRatio','concavity','colour')));
  const live=dirty&&validDraft?.generatorVersion===4&&quickPalette&&!frameDesign&&!snapshot.upgrade&&!snapshot.error&&!inputError&&snapshot.status!=='failed'
    ?livePreview(validDraft.parameters,quickPalette,blocks):null;
  const ready=Boolean(snapshot.accepted&&snapshot.status==='ready'&&!snapshot.exporting&&!snapshot.error&&!inputError&&!dirty&&!loadingFile&&!snapshot.upgrade);
  const exportReady=ready&&!downloadHeld&&(!snapshot.accepted?.layout?.exclusionKey||snapshot.acknowledgedKey===snapshot.accepted.layout.exclusionKey);
  function save(ungenerated=false){try{
    const definition=ungenerated?withPalette(parseDefinitionDrafts(draftRef.current,versionRef.current)):snapshot.accepted?.definition;
    if(!definition||(!ungenerated&&!ready))return;
    const bytes=!ungenerated&&snapshot.accepted?.originalBytes?snapshot.accepted.originalBytes:serializeVersionedDesign(definition);
    downloadBytes(new Uint8Array(bytes),`wall-art${ungenerated?'-ungenerated':''}.json`,'application/json');
  }catch(error){report(error);}}
  async function releaseDownload(){const held=downloadRef.current;if(!held)return;
    try{await held.download.release();URL.revokeObjectURL(held.url);downloadRef.current=null;setDownloadHeld(false);}
    catch(error){report(error);}}
  function upgrade(){if(saved&&!frameDesign){try{client.current?.submit(saved.modelSchemaVersion===5?proposeUpgradeV6(saved):proposeUpgradeV5(saved),null,true);}catch(error){report(error);}}}
  const points:readonly Influence[]=JSON.parse(drafts.points??'[]');
  // Rapid gestures can supersede a candidate before it enters accepted history.
  const priorGesture=useRef<{after:string;before:readonly Influence[];index:number;id:string}|null>(null);
  function replacePoints(next:readonly Influence[],index:number){
    if(!validDraft||version!==4)return;
    priorGesture.current={after:JSON.stringify(next),before:points,index:selection,id:doc.projectId};
    change('points',JSON.stringify(next));commit();select(index);place(false);
  }
  function undoPending(){
    const gesture=priorGesture.current;
    if(!gesture||gesture.id!==doc.projectId||gesture.after!==drafts.points)return revert();
    client.current?.cancelGeneration();
    priorGesture.current=null;
    change('points',JSON.stringify(gesture.before));commit();select(gesture.index);
  }
  function addPoint(source?:Partial<Influence>){
    if(validDraft?.generatorVersion!==4||points.length>=8)return;
    let n=1;while(points.some(q=>q.id===`point-${n}`))n++;
    const id=`point-${n}`;
    replacePoints([...points,{...newInfluence(validDraft.parameters,id),...source,id}],points.length);setPlan(true);
  }
  function stage(p:Project,move:'edit'|'undo'|'redo'|'open',done=()=>{}){
    try{
      const target=project(p),design=designOf(target.design),bytes=encode(target.design);
      const accept=()=>{record(target,move);done();};
      if(move!=='open'&&palette&&'palette' in design&&definitionDigest(design)===snapshot.accepted?.result.digest){
        const before=history;
        client.current?.recolour(design.palette,design);client.current?.clearError();apply(design);
        remember(before);current.current=doc;accept();setFallback(null);return;
      }
      transaction.current={bytes,accept};pendingImport.current=bytes;
      setInputError(null);client.current?.submit(design,bytes);
    }catch(error){report(error);}
  }
  function replace({design,baseline:next}:Transaction){
    const keep=(d:ColourDesign)=>{
      const next=frameDesign?{...frameDesign,parameters:d.parameters,palette:d.palette}:d;
      if(next.modelSchemaVersion===8)next.bindings=emptyBindings();
      return source(next.generatorVersion===6?resizeOutline(next):next);
    };
    stage({...doc,design:keep(design),baseline:keep(next.design),name:next.name},'edit');
  }
  function preset(item:Baseline,original=false){
    if(!saved||!('palette' in saved))return;
    setFallback(original?null:item);
    try{const design=original?item.design:adaptPreset(item.design,saved.parameters);
      replace({design,baseline:{name:item.name,design}});
    }catch(error){report(error);}
  }
  const sections={Layout:['outline','layout','pitch','gap','seed','straightBoundary'],Shape:['baseThickness','minimumRelief','topRatio','concavity','plinthEnabled','planarTops','stepBlend'],Surface:['family','depth','density','rotation','phase','spiralArms','surfaceSeed'],Movement:['points'],Identification:['orientationMark','engravingDepth','numeralRatio']} as const;
  function resetSection(section:keyof typeof sections){
    if(!saved||!('palette' in saved))return;
    try{
      const defaults=section==='Movement'?adaptPreset(baseline.design,saved.parameters):baseline.design;
      const values=Object.fromEntries(sections[section].map(key=>[key,defaults.parameters[key]]));
      if(saved.modelSchemaVersion===8){
        stage({...doc,design:source({...saved,parameters:{...saved.parameters,...values}})},'edit');return;
      }
      replace({design:{...factory,palette:saved.palette,parameters:{...saved.parameters,...values}},baseline});
    }catch(error){report(error);}
  }
  function recolour(value:unknown,bindings?:Bindings){if(palette)try{
    if(saved?.modelSchemaVersion===8){
      const p=validatePalette(value);
      const updated=bindings??{frame:p.frameColour===palette.frameColour?saved.bindings.frame:null,
        bands:saved.bindings.bands.map((m,i)=>m?.hex===p.colours[i]&&m?.label===p.labels[i]?m:null)};
      if(!bindings)saved.bindings.bands.forEach((m,i)=>{if(m&&m.hex!==p.colours[i]&&m.label===p.labels[i])p.labels[i]='Custom';});
      const design=source({...saved,palette:p,bindings:updated});
      if(design!==doc.design)stage({...doc,design},'edit');return;
    }
    if(JSON.stringify(value)===JSON.stringify(palette))return;
    if(saved&&'blocks' in saved)definitionDigest({...saved,palette:validatePalette(value)});
    client.current?.recolour(value);setInputError(null);
  }catch(error){report(error);}}
  function confirmUpgrade(){const match=snapshot.upgrade?.correspondence.find(part=>part.sourceNumber===selectedPart);client.current?.confirmUpgrade();const accepted=client.current?.snapshot.accepted;if(accepted){apply(accepted.definition);if(match)setSelectedPart(match.targetNumber);}}
  const projects=useProjects(doc,ready,stage,record);
  function paint(colour:string){
    if(!quickPalette)return;
    const next={...quickPalette,bandCount:1,colours:[colour,...quickPalette.colours.slice(1)]};
    setPalette(next);
  }
  function setPalette(next:ReturnType<typeof starterPalette>){
    if(saved)recolour(next);
    else {setFirstPalette(next);client.current?.recolour(next);}
  }
  const selectable=!saved||saved.modelSchemaVersion===5||saved.modelSchemaVersion===9;
  const cells=selectable&&!snapshot.upgrade?(live??snapshot.accepted?.result)?.parts:undefined;
  return {setPalette,cells,blockId,pickBlock,blocks,editBlock,live,quickPalette,paint,locale,entry,projects,snapshot,drafts,version,inputError,loadingFile,dirty,ready,exportReady,validDraft,downloadHeld,change,commit,load,revert,save,releaseDownload,upgrade,confirmUpgrade,
    palette,recolour,baseline,preset,newDesign:()=>projects.run(async()=>{await projects.flush();projects.activate({...fresh(source(factory)),name:'Factory'});}),fallback:(inputError||snapshot.error)&&fallback?()=>preset(fallback,true):null,
    doc,stage,record,history,resetSection,sections,undoEdit:history.past.length?()=>stage(history.past.at(-1)!,'undo'):null,
    redo:history.future.length?()=>stage(history.future.at(-1)!,'redo'):null,
    downloadGroups:manifest?()=>downloadBytes(manifest.bytes,manifest.name,'application/json'):null,
    removeSelected:()=>{const selected=points[selection];if(selected&&validDraft)replacePoints(points.filter(p=>p.id!==selected.id),Math.max(0,selection-1));},
    points,selection,select,placing,place,addPoint,replacePoints,undo:dirty&&snapshot.accepted?undoPending:history.past.length?()=>stage(history.past.at(-1)!,'undo'):null,
    plan,setPlan,selectedPart,setSelectedPart,reviewMapOnly:()=>{const part=snapshot.accepted?.layout?.parts.find(item=>item.identification.status==='map-only');if(part){setSelectedPart(part.part.mapNumber);setPlan(true);requestAnimationFrame(()=>document.getElementById('lookup-number')?.focus());}},
    shortcut:(width:number,height:number)=>{change('width',String(width));change('height',String(height));commit();},
    upgradeAssets:()=>client.current?.submit(proposeUpgradeV7(saved),null,true),
    upgradeMaterials:()=>{
      const baseline=designOf(doc.baseline);
      if(saved?.modelSchemaVersion===7&&baseline.modelSchemaVersion===7)stage({...doc,
        design:source({...saved,modelSchemaVersion:8,bindings:emptyBindings()}),
        baseline:source({...baseline,modelSchemaVersion:8,bindings:emptyBindings()})},'edit');
    },
    frameDesign,frameView:saved?.modelSchemaVersion===8?{...frameView,colour:saved.palette.frameColour}:frameView,setFrameView,applyFrame:(design:NonNullable<typeof frameDesign>)=>stage({...doc,design:source(design)},'edit'),
    acknowledge:()=>client.current?.acknowledge(),exportModel:(format:'step'|'stl'|'3mf',frame:boolean|'coupon'=false)=>{if(exportReady)client.current?.export(format,frame);},
    retry:()=>client.current?.retry(),cancelExport:()=>client.current?.cancelExport()};
}
export type WallArtEditor=ReturnType<typeof useWallArt>;
