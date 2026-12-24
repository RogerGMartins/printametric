/** Print placement and assembly share rows. Only explicit actions start writers. */
import {useEffect,useRef,useState} from 'react';
import {downloadBytes} from '../../../shared/export/download.ts';
import {defaultPrinter,generic,preset,printer,type Printer,type Plate} from '../kit/packing.ts';
import {assembly,assumptions,weight,type Rows} from '../kit/assembly.ts';
import {arrange,prepare,type Capture} from '../kit/prepare.ts';
import type {Job,Options} from '../kit/archive.ts';
import type {WallArtEditor} from './useWallArt.ts';

type Output=Job['output'];
type FileResult={key:string;revision:number;bytes:Uint8Array<ArrayBuffer>};
export function usePrintKit(e:WallArtEditor,view:string){
  const {accepted,acknowledgedKey}=e.snapshot,layout=accepted?.layout;
  const {density,width,depth}=e.doc.printer;
  const bed=e.frameDesign?.bed??{...defaultPrinter.bed,bedWidth:width,bedDepth:depth};
  const bedKey=JSON.stringify([e.doc.projectId,bed]);
  const [profile,setProfile]=useState<Printer>({...defaultPrinter,bed});
  const [zones,setZones]=useState(JSON.stringify(bed.keepouts));
  const [confirmed,confirm]=useState(false),[omitted,omit]=useState(false);
  const [options,setOptions]=useState<Options>({models:true,documents:true,editable:true,frame:false,format:'stl',paper:{paper:'A4',landscape:false,margin:10,overlap:10}});
  const [fit,setFit]=useState<{key:string;plates:Plate[];rows:Rows}>();
  const [status,message]=useState(''),[busy,setBusy]=useState(false);
  const [files,setFiles]=useState<Partial<Record<Output,FileResult>>>({});
  const [failed,setFailed]=useState<Partial<Record<Output,Capture>>>({});
  const controller=useRef<AbortController|null>(null),settings=useRef<HTMLSelectElement>(null);
  const hasFrame=!!layout?.frame,includeFrame=hasFrame&&!omitted;
  const source=JSON.stringify(e.doc),fitKey=JSON.stringify([source,layout?.result.revision,profile,zones]);
  const current=fit?.key===fitKey&&e.exportReady&&confirmed;
  const key=JSON.stringify([fitKey,options,includeFrame]);
  function invalidate(){confirm(false);setFit(previous=>previous&&{...previous,key:''});}
  function change(value:Printer){setProfile(value);invalidate();}
  useEffect(()=>{change({...defaultPrinter,bed});setZones(JSON.stringify(bed.keepouts));omit(false);},[bedKey]);
  useEffect(()=>()=>controller.current?.abort(),[]);
  async function run(task:(s:AbortSignal)=>Promise<void>){
    if(controller.current)return;
    const c=new AbortController();controller.current=c;setBusy(true);
    const timer=setTimeout(()=>c.abort(Error('Preparation exceeded 180 seconds.')),180000);
    try{await task(c.signal);}catch(error){message(String(c.signal.reason??error));}
    finally{clearTimeout(timer);controller.current=null;setBusy(false);}
  }
  function check(){void run(async signal=>{
    if(!layout)return;
    message('Checking fit…');
    const p=printer({...profile,bed:{...profile.bed,keepouts:JSON.parse(zones)}});
    if(e.frameDesign&&JSON.stringify(p.bed)!==JSON.stringify(bed)){
      e.applyFrame({...e.frameDesign,bed:p.bed});message('Bed sent for regeneration. Confirm the accepted limits and check fit again.');return;
    }
    const plates=await arrange(layout,p,signal);signal.throwIfAborted();
    setFit({plates,key:fitKey,rows:assembly(layout,plates)});message('Fit checked. Review plates before preparing files.');
  });}
  function start(output:Output,retry?:Capture){void run(async signal=>{
    if(!retry&&(!layout||!current||!fit))return;
    const shortened=layout?.parts.filter(p=>p.movement?.limits.includes('lean angle')).length;
    const warnings=['Check supports in your slicer.',...(shortened?[`${shortened} tips shortened by the lean limit.`]:[]),...(hasFrame?['Decorative only. Frame omitted.']:[]),...(!options.editable?['Editable project omitted.']:[])];
    const capture=retry??{layout:layout!,key,plates:fit!.plates,ack:acknowledgedKey,job:{output,options:{...options,frame:includeFrame},source,
      rows:fit!.rows,printer:{...profile,bed:{...profile.bed,keepouts:JSON.parse(zones)}},generator:accepted!.definition.generatorVersion,
      revision:layout!.result.revision,density,warnings,hasFrame,excluded:layout!.excluded}};
    message('Checking output…');setFiles(f=>({...f,[output]:undefined}));setFailed(f=>({...f,[output]:undefined}));
    try{
      const bytes=await prepare(capture,signal,message);signal.throwIfAborted();
      setFiles(f=>({...f,[output]:{bytes,key:capture.key,revision:capture.job.revision}}));message('Ready to download.');
    }catch(error){if(!signal.aborted)setFailed(f=>({...f,[output]:capture}));throw error;}
  });}
  if(!layout)return {};
  const b=profile.bed,paper=options.paper;
  const lookup=current&&fit?<Lookup rows={fit.rows} density={density} bed={{...b,keepouts:JSON.parse(zones)}}/>:null;
  const controls=<details className="kit"><summary>Print layout and assembly</summary>
    <h3>Printer limits</h3><p>Generic sizes are starting points. Check the actual bed and build height in mm.</p>
    <fieldset disabled={busy}><legend>Bed and clearance</legend>
      <label>Printer size<select ref={settings} value={profile.profile} onChange={ev=>{try{change(preset({...profile,bed:{...b,keepouts:JSON.parse(zones)}},ev.target.value as Printer['profile']));}catch(err){message(String(err));}}}>
        <option value="custom">Custom</option>{Object.entries(generic).map(([id,d])=><option key={id} value={id}>{d.join(' × ')} mm</option>)}</select></label>
      <label><input type="checkbox" checked={b.perEdgeMargins} onChange={ev=>change({...profile,bed:{...b,perEdgeMargins:ev.target.checked}})}/>Independent margins</label>
      <div className="parameter-grid">{(['bedWidth','bedDepth','buildHeight','margin','left','right','front','back'] as const).map(k=><label key={k} className="parameter-field">{k.replace(/([A-Z])/g,' $1')} (mm)<input type="number" step="any" value={b[k]} disabled={k==='margin'?b.perEdgeMargins:['left','right','front','back'].includes(k)&&!b.perEdgeMargins} onChange={ev=>change({...profile,profile:k.startsWith('bed')?'custom':profile.profile,bed:{...b,[k]:Number(ev.target.value)}})}/></label>)}
      <label className="parameter-field">Part clearance (mm)<input type="number" step="0.5" value={profile.partClearance} onChange={ev=>change({...profile,partClearance:Number(ev.target.value)})}/></label></div>
      <label><input type="checkbox" checked={b.rotations==='quarter-turns'} onChange={ev=>change({...profile,bed:{...b,rotations:ev.target.checked?'quarter-turns':'fixed'}})}/>Allow quarter turns</label>
      <label>Keepouts (counterclockwise XY rings, mm)<textarea maxLength={65536} value={zones} onChange={ev=>{invalidate();setZones(ev.target.value);}}/></label>
      <label><input type="checkbox" checked={confirmed} onChange={ev=>confirm(ev.target.checked)}/>Confirm actual printer limits</label>
      <button type="button" disabled={!confirmed||!e.exportReady} onClick={check}>Check fit</button>
    </fieldset>
    <p role="status">{status}</p>
    {busy&&<button type="button" onClick={()=>controller.current?.abort(Error('Preparation cancelled.'))}>{status.startsWith('Packaging')?'Stop ZIP':'Stop preparation'}</button>}
    {fit&&<p>{current?'Print layout':'Previous layout'} · {fit.plates.length} plates</p>}
    {current&&fit&&<><button type="button" disabled={busy} onClick={()=>{invalidate();settings.current?.focus();}}>Change printer</button>
      {view==='design'&&lookup}
      <fieldset disabled={busy}><legend>Kit contents</legend>
        {hasFrame&&<label><input type="checkbox" checked={includeFrame} onChange={ev=>omit(!ev.target.checked)}/>Include frame — evaluation only. Deselect for decorative-only output.</label>}
        {(['models','documents','editable'] as const).map((k,i)=><label key={k}><input type="checkbox" checked={options[k]} onChange={ev=>setOptions({...options,[k]:ev.target.checked})}/>{['Plate models','Assembly PDF','Editable project'][i]}</label>)}
        <label>Plate format<select value={options.format} onChange={ev=>setOptions({...options,format:ev.target.value as Options['format']})}>{['stl','3mf','step'].map(f=><option key={f} value={f}>{f.toUpperCase()}</option>)}</select></label>
        <label>Paper<select value={paper.paper} onChange={ev=>setOptions({...options,paper:{...paper,paper:ev.target.value as 'A4'|'Letter'}})}><option>A4</option><option>Letter</option></select></label>
        <label><input type="checkbox" checked={paper.landscape} onChange={ev=>setOptions({...options,paper:{...paper,landscape:ev.target.checked}})}/>Landscape</label>
        {(['margin','overlap'] as const).map(k=><label key={k}>Paper {k} (mm)<input type="number" value={paper[k]} onChange={ev=>setOptions({...options,paper:{...paper,[k]:Number(ev.target.value)}})}/></label>)}
        <p>PDFs are untagged. Use Assembly for keyboard lookup. Print at 100% and check the 100 mm line.</p>
        <div className="model-actions">{(['zip','sheet','map'] as const).map((k,i)=><button key={k} type="button" disabled={includeFrame||k==='zip'&&!options.models&&!options.documents} onClick={()=>start(k)}>{['Prepare kit','Download print sheet PDF','Download tiled map PDF'][i]}</button>)}</div>
      </fieldset></>}
    {(['zip','sheet','map'] as const).map(k=>{
      const f=files[k],retry=failed[k];
      return f?<button type="button" key={k} onClick={()=>downloadBytes(f.bytes,`wall-art-${k}-${f.revision}.${k==='zip'?'zip':'pdf'}`,k==='zip'?'application/zip':'application/pdf')}>Save {k} · {f.key===key&&current?'':'previous '}revision {f.revision}</button>:
        retry?<button key={k} type="button" disabled={busy} onClick={()=>start(k,retry)}>Retry {k} revision {retry.job.revision}</button>:null;
    })}
  </details>;
  return {controls,count:current?fit?.plates.length:undefined,preview:lookup?<div className="kit kit-view">{lookup}</div>:null};
}

function Lookup({rows,density,bed}:{rows:Rows;density:number;bed:Printer['bed']}){
  const [id,select]=useState('');
  const r=rows.find(x=>x.id===id)??rows[0]!;
  const min=(i:number)=>Math.min(...rows.map(x=>x.bounds.min[i]!)),max=(i:number)=>Math.max(...rows.map(x=>x.bounds.max[i]!));
  return <><h3>Assembly</h3><p>{rows.length} parts · {weight(rows,density).toFixed(1)} g at {density} g/cm³. {assumptions}</p>
    <label>Part and plate<select value={r.id} onChange={ev=>select(ev.target.value)}>{rows.map(x=><option key={x.id} value={x.id}>Plate {x.plate} · #{x.number} · {x.id}</option>)}</select></label>
    <h4>Plate {r.plate} · Front edge below</h4>
    <svg role="img" aria-label={`Plate ${r.plate} envelopes with part ${r.number} highlighted`} viewBox={`0 0 ${bed.bedWidth} ${bed.bedDepth}`}>
      <g transform={`translate(0 ${bed.bedDepth}) scale(1 -1)`} stroke="currentColor">
        {bed.keepouts.map((ring,i)=><polygon key={i} points={ring.map(p=>p.join(',')).join(' ')} fill="currentColor" fillOpacity=".3"/>)}
        {rows.filter(x=>x.plate===r.plate).map(x=><rect key={x.id} x={x.print.x} y={x.print.y} width={x.print.width} height={x.print.depth} fill={x===r?'currentColor':'transparent'} onClick={()=>select(x.id)}/>)}
      </g>
    </svg>
    <h4>Assembly · +Y up</h4>
    <svg role="img" aria-label={`Assembly with part ${r.number} highlighted, +Y up`} viewBox={`${min(0)-2} ${-max(1)-2} ${max(0)-min(0)+4} ${max(1)-min(1)+4}`}>
      {rows.map(x=><path key={x.id} d={x.paths.join(' ')} stroke="currentColor" fill={r===x?'currentColor':'transparent'} onClick={()=>select(x.id)}/>)}
    </svg>
    <p>#{r.number} · {r.mark} · {r.material?.label??'Uncoloured'} (group {r.group}). Assembly centre {r.center.map(x=>x.toFixed(2)).join(', ')} mm, +Y up. Plate {r.plate}: {r.print.x.toFixed(2)}, {r.print.y.toFixed(2)} mm from front left, {r.print.angle}°.</p>
    <details><summary>Plate checklist</summary><ol>{rows.map(x=><li key={x.id}><label><input type="checkbox"/>Plate {x.plate} · #{x.number} · {x.mark} · group {x.group} · {x.material?.label??'Uncoloured'}</label></li>)}</ol></details>
  </>;
}
