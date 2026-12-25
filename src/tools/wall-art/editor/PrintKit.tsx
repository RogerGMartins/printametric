import {envelopes} from '../kit/plate.ts';
import {text} from './messages.ts';
import {DecimalField} from './DecimalField.tsx';
function italianProgress(status:string){
  const messages:Record<string,string>={
    'Checking fit.':'Verifica degli ingombri.',
    'Bed sent for regeneration. Confirm the accepted limits and check fit again.':'Rigenerazione in corso. Conferma i limiti accettati e verifica di nuovo gli ingombri.',
    'Fit checked. Review plates before preparing files.':'Ingombri verificati. Controlla i piani prima di preparare i file.',
    'Checking output.':'Verifica dei file.', 'Ready to download.':'File pronti da scaricare.',
    'Preparing OrcaSlicer project.':'Preparazione del progetto OrcaSlicer.',
    'OrcaSlicer project prepared.':'Progetto OrcaSlicer pronto.',
    'Preparing payloads':'Preparazione dei file', 'Writing PDF':'Creazione del PDF',
    'Error: Preparation cancelled.':'Preparazione annullata.',
    'Error: Preparation exceeded 180 seconds.':'Preparazione interrotta dopo 180 secondi.',
    'Error: Language changed. Prepare the document again.':'Lingua cambiata. Prepara di nuovo il documento.'
  };
  const plate=/^Writing plate (\d+) of (\d+)$/.exec(status);
  if(plate)return `Preparazione del piano ${plate[1]} di ${plate[2]}`;
  if(status.startsWith('Packaging'))return 'Creazione dello ZIP';
  return messages[status]??<>Dettagli in inglese: <span lang="en">{status}</span></>;
}
/** Print placement and assembly share rows. Only explicit actions start writers. */
import {useEffect,useRef,useState} from 'react';
import {downloadBytes} from '../../../shared/export/download.ts';
import {machines,named} from '../integrations/printers.ts';
import {usableBed} from '../model/frame-bed.ts';
import {defaultPrinter,generic,preset,printer,type Printer,type Plate} from '../kit/packing.ts';
import {assembly,assumptions,weight,type Rows} from '../kit/assembly.ts';
import {arrange,prepare,projectFile,type Capture} from '../kit/prepare.ts';
import {mapping,target} from '../integrations/orca.ts';
import {fitIdentity,outputIdentity} from '../kit/identity.ts';
import type {Job,Options} from '../kit/archive.ts';
import type {WallArtEditor} from './useWallArt.ts';

type Output=Job['output'];
type FileResult={key:string;revision:number;bytes:Uint8Array<ArrayBuffer>};
export function usePrintKit(e:WallArtEditor,view:string,locale:'en'|'it'){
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
  const [project,setProject]=useState<FileResult>(),[review,setReview]=useState('');
  const [failed,setFailed]=useState<Partial<Record<Output,Capture>>>({});
  const controller=useRef<AbortController|null>(null),settings=useRef<HTMLSelectElement>(null);
  const returnToPrinter=useRef(false);
  useEffect(()=>{if(!busy&&returnToPrinter.current){returnToPrinter.current=false;settings.current?.focus();}},[busy,confirmed]);
  const hasFrame=!!layout?.frame,includeFrame=hasFrame&&!omitted;
  const source=JSON.stringify(e.doc),fitKey=fitIdentity(source,layout?.result.revision,profile,zones);
  const current=fit?.key===fitKey&&e.exportReady&&confirmed;
  const bands=current&&profile.profile==='A1'&&!includeFrame&&fit.plates.length<=2?mapping(layout!.result.parts):'';
  const {key,projectKey}=outputIdentity(fitKey,options,includeFrame,locale,target,bands,acknowledgedKey);
  const preparingDocument=useRef(false);
  useEffect(()=>{
    if(preparingDocument.current)controller.current?.abort(Error('Language changed. Prepare the document again.'));
    setFiles({});setFailed({});
  },[locale]);
  useEffect(()=>{setReview('');setProject(undefined);},[projectKey,current]);
  function invalidate(){confirm(false);setFit(previous=>previous&&{...previous,key:''});}
  function change(value:Printer){controller.current?.abort();setProfile(value);invalidate();setFailed({});setFiles({});message('');}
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
    if(e.frameDesign?.frame.frameEnabled&&JSON.stringify(p.bed)!==JSON.stringify(bed)){
      e.applyFrame({...e.frameDesign,bed:p.bed});message('Bed sent for regeneration. Confirm the accepted limits and check fit again.');return;
    }
    const plates=await arrange(layout,p,signal);signal.throwIfAborted();
    setFit({plates,key:fitKey,rows:assembly(layout,plates)});message('Fit checked. Review plates before preparing files.');
  });}
  function start(output:Output,retry?:Capture){void run(async signal=>{
    if(!retry&&(!layout||!current||!fit))return;
    const shortened=layout?.parts.filter(p=>p.movement?.limits.includes('lean angle')).length;
    const warnings=locale==='it'?['Verifica i supporti nello slicer.',...(shortened?[`Punte accorciate dal limite di inclinazione: ${shortened}.`]:[]),...(hasFrame?['Solo elementi decorativi. Telaio escluso.']:[]),...(!options.editable?['Progetto modificabile escluso.']:[])]:
      ['Check supports in your slicer.',...(shortened?[`${shortened} tips shortened by the lean limit.`]:[]),...(hasFrame?['Decorative only. Frame omitted.']:[]),...(!options.editable?['Editable project omitted.']:[])];
    const capture=retry??{layout:layout!,key,plates:fit!.plates,ack:acknowledgedKey,job:{output,options:{...options,locale,frame:includeFrame},source,
      rows:fit!.rows,printer:{...profile,bed:{...profile.bed,keepouts:JSON.parse(zones)}},generator:accepted!.definition.generatorVersion,
      revision:layout!.result.revision,density,warnings,hasFrame,excluded:layout!.excluded}};
    message('Checking output…');setFiles(f=>({...f,[output]:undefined}));setFailed(f=>({...f,[output]:undefined}));
    preparingDocument.current=true;
    try{
      const bytes=await prepare(capture,signal,message);signal.throwIfAborted();
      setFiles(f=>({...f,[output]:{bytes,key:capture.key,revision:capture.job.revision}}));message('Ready to download.');
    }catch(error){if(!signal.aborted)setFailed(f=>({...f,[output]:capture}));throw error;}
    finally{preparingDocument.current=false;}
  });}
  if(!layout)return {};
  const it=locale==='it',b=profile.bed,paper=options.paper,locked=named(profile.profile),usable=usableBed(b);
  const lookup=current&&fit?<Lookup locale={locale} rows={fit.rows} density={density} bed={{...b,keepouts:JSON.parse(zones)}}/>:null;
  const controls=<details className="kit"><summary>{text(locale,"Print layout and assembly")}</summary>
    <h3>{text(locale,"Printer limits")}</h3><p>{it?'Le misure generiche sono indicative. Verifica piano e altezza di stampa in mm.':'Generic sizes are starting points. Check the actual bed and build height in mm.'}</p>
    <fieldset disabled={busy}><legend>{text(locale,"Bed and clearance")}</legend>
      <label>{text(locale,"Printer size")}<select ref={settings} value={profile.profile} onChange={ev=>{try{
        const id=ev.target.value as Printer['profile'];
        const next=preset(named(id)?profile:{...profile,bed:{...b,keepouts:JSON.parse(zones)}},id);
        change(next);setZones(JSON.stringify(next.bed.keepouts));
      }catch(err){message(String(err));}}}>
        <option value="custom">{text(locale,"Custom")}</option>{Object.entries(generic).map(([id,d])=><option key={id} value={id}>{d.join(' × ')} mm</option>)}
        <optgroup label="Bambu Lab · 0.4 mm nozzle">{Object.keys(machines).map(id=><option key={id}>{id}</option>)}</optgroup></select></label>
      {locked&&<p>{it?`Profilo v1 · Dati del produttore verificati il 24 dicembre 2026. Stampa simultanea. Area utile ${usable.width} × ${usable.depth} mm prima delle esclusioni. Seleziona Personalizzato per modificare.`:`Profile v1 · Manufacturer data checked 24 Dec 2026. Simultaneous printing. Usable ${usable.width} × ${usable.depth} mm before keepouts. Select Custom to edit.`}</p>}
      <fieldset disabled={locked}><legend>{text(locale,"Build area")}</legend>
      <label><input type="checkbox" checked={b.perEdgeMargins} onChange={ev=>change({...profile,bed:{...b,perEdgeMargins:ev.target.checked}})}/>{text(locale,"Independent margins")}</label>
      <div className="parameter-grid">{(['bedWidth','bedDepth','buildHeight','margin','left','right','front','back'] as const).map(k=><label key={k} className="parameter-field">{it?{bedWidth:'Larghezza piano',bedDepth:'Profondità piano',buildHeight:'Altezza di stampa',margin:'Margine',left:'Sinistra',right:'Destra',front:'Davanti',back:'Dietro'}[k]:k.replace(/([A-Z])/g,' $1')} (mm)<DecimalField locale={locale} step="any" value={b[k]} disabled={k==='margin'?b.perEdgeMargins:['left','right','front','back'].includes(k)&&!b.perEdgeMargins} change={n=>change({...profile,profile:k.startsWith('bed')?'custom':profile.profile,bed:{...b,[k]:n}})}/></label>)}
      </div>
      <label><input type="checkbox" checked={b.rotations==='quarter-turns'} onChange={ev=>change({...profile,bed:{...b,rotations:ev.target.checked?'quarter-turns':'fixed'}})}/>{text(locale,"Allow quarter turns")}</label>
      <label>{text(locale,"Keepouts (counterclockwise XY rings, mm)")}<textarea maxLength={65536} value={zones} onChange={ev=>{change(profile);setZones(ev.target.value);}}/></label>
      </fieldset>
      <label className="parameter-field">{text(locale,"Part clearance (mm)")}<DecimalField locale={locale} step={0.5} value={profile.partClearance} change={n=>change({...profile,partClearance:n})}/></label>
      <label><input type="checkbox" checked={confirmed} onChange={ev=>confirm(ev.target.checked)}/>{text(locale,"Confirm actual printer limits")}</label>
      <button type="button" disabled={!confirmed||!e.exportReady} onClick={check}>{text(locale,"Check fit")}</button>
    </fieldset>
    <p role="status">{it&&status?italianProgress(status):status}</p>
    {busy&&<button type="button" onClick={()=>controller.current?.abort(Error('Preparation cancelled.'))}>{status.startsWith('Packaging')?(it?'Interrompi ZIP':'Stop ZIP'):(it?'Interrompi preparazione':'Stop preparation')}</button>}
    {fit&&<p>{current?'Print layout':'Previous layout'} · {fit.plates.length} plates</p>}
    {current&&fit&&<><button type="button" onClick={()=>{
      returnToPrinter.current=true;controller.current?.abort(Error('Preparation cancelled.'));invalidate();setFailed({});
    }}>{text(locale,"Change printer")}</button>
      {view==='design'&&lookup}
      <fieldset disabled={busy}><legend>{text(locale,"Kit contents")}</legend>
        <p>{it?'Scarica il file e aprilo sul computer. Trasferimento diretto non disponibile.':'Download and open locally. Direct desktop transfer unavailable.'}</p>
        {bands?<fieldset><legend>OrcaSlicer 2.3.2-dev · Windows · A1 0.4 mm</legend>
          <p>{fit.plates.length} plates · {layout.result.parts.length} parts. {hasFrame?'Frame omitted. ':''}Check supports before slicing.</p>
          <label><input type="checkbox" checked={review===projectKey} onChange={ev=>setReview(ev.target.checked?projectKey:'')}/>{text(locale,"Confirm filament mapping:")} {bands}</label>
          {review===projectKey&&project?.key===projectKey?<button type="button" onClick={()=>downloadBytes(project.bytes,`wall-art-orca-${project.revision}.3mf`,'model/3mf')}>{text(locale,"Save OrcaSlicer project")}</button>:
          <button type="button" disabled={review!==projectKey} onClick={()=>run(async signal=>{
            if(acknowledgedKey!==layout.exclusionKey)throw Error('Acknowledge excluded fragments first.');
            message('Preparing OrcaSlicer project…');
            const {bytes}=await projectFile({printer:profile,plates:fit.plates,items:envelopes(layout),parts:layout.result.parts,mapping:bands},signal);
            signal.throwIfAborted();setProject({bytes,key:projectKey,revision:layout.result.revision});message('OrcaSlicer project prepared.');
          })}>{text(locale,"Prepare OrcaSlicer project")}</button>}
        </fieldset>:<p>{it?'Per OrcaSlicer servono A1, uno o due piani e colori assegnati. I file portabili sono disponibili qui sotto.':'OrcaSlicer projects require A1, one or two artwork plates and assigned colours. Portable files are available below.'}</p>}
        {hasFrame&&<label><input type="checkbox" checked={includeFrame} onChange={ev=>omit(!ev.target.checked)}/>{it?'Includi telaio solo per valutazione. Deseleziona per esportare solo la decorazione.':'Include frame - evaluation only. Deselect for decorative-only output.'}</label>}
        {(['models','documents','editable'] as const).map((k,i)=><label key={k}><input type="checkbox" checked={options[k]} onChange={ev=>setOptions({...options,[k]:ev.target.checked})}/>{(it?['Modelli dei piani','PDF di montaggio','Progetto modificabile']:['Plate models','Assembly PDF','Editable project'])[i]}</label>)}
        <label>{text(locale,"Plate format")}<select value={options.format} onChange={ev=>setOptions({...options,format:ev.target.value as Options['format']})}>{['stl','3mf','step'].map(f=><option key={f} value={f}>{f.toUpperCase()}</option>)}</select></label>
        <label>{text(locale,"Paper")}<select value={paper.paper} onChange={ev=>setOptions({...options,paper:{...paper,paper:ev.target.value as 'A4'|'Letter'}})}><option>A4</option><option>Letter</option></select></label>
        <label><input type="checkbox" checked={paper.landscape} onChange={ev=>setOptions({...options,paper:{...paper,landscape:ev.target.checked}})}/>{text(locale,"Landscape")}</label>
        {(['margin','overlap'] as const).map(k=><label key={k}>{it?(k==='margin'?'Margine del foglio':'Sovrapposizione dei fogli'):`Paper ${k}`} (mm)<DecimalField locale={locale} value={paper[k]} change={n=>setOptions({...options,paper:{...paper,[k]:n}})}/></label>)}
        <p>{it?'PDF senza tag. Per la ricerca da tastiera usa Montaggio. Stampa al 100% e verifica la linea di 100 mm.':'PDFs are untagged. Use Assembly for keyboard lookup. Print at 100% and check the 100 mm line.'}</p>
        <div className="model-actions">{(['zip','sheet','map'] as const).map((k,i)=><button key={k} type="button" disabled={includeFrame||k==='zip'&&!options.models&&!options.documents} onClick={()=>start(k)}>{(it?['Prepara kit','Scarica scheda di stampa PDF','Scarica mappa a pagine PDF']:['Prepare kit','Download print sheet PDF','Download tiled map PDF'])[i]}</button>)}</div>
      </fieldset></>}
    {(['zip','sheet','map'] as const).map(k=>{
      const f=files[k],retry=failed[k];
      return f?<button type="button" key={k} onClick={()=>downloadBytes(f.bytes,`wall-art-${k}-${f.revision}.${k==='zip'?'zip':'pdf'}`,k==='zip'?'application/zip':'application/pdf')}>{text(locale,"Save")} {k} · {f.key===key&&current?'':'previous '}revision {f.revision}</button>:
        retry?<button key={k} type="button" disabled={busy} onClick={()=>start(k,retry)}>{text(locale,"Retry")} {k} revision {retry.job.revision}</button>:null;
    })}
  </details>;
  return {controls,count:current?fit?.plates.length:undefined,preview:lookup?<div className="kit kit-view">{lookup}</div>:null};
}

function Lookup({rows,density,bed,locale}:{locale:'en'|'it';rows:Rows;density:number;bed:Printer['bed']}){
  const [id,select]=useState('');
  const r=rows.find(x=>x.id===id)??rows[0]!;
  const min=(i:number)=>Math.min(...rows.map(x=>x.bounds.min[i]!)),max=(i:number)=>Math.max(...rows.map(x=>x.bounds.max[i]!));
  const it=locale==='it',group=it?'gruppo':'group',plain=it?'Senza colore':'Uncoloured';
  const mm=(n:number)=>it?n.toFixed(2).replace('.',','):n.toFixed(2);
  return <><h3>{text(locale,"Assembly")}</h3><p>{rows.length} {it?'pezzi':'parts'} · {weight(rows,density).toFixed(1).replace('.',it?',':'.')} g {it?'a':'at'} {String(density).replace('.',it?',':'.')} g/cm³. {it?'Solo volume pieno. Riempimento effettivo, supporti e scarti esclusi.':assumptions}</p>
    <label>{text(locale,"Part and plate")}<select value={r.id} onChange={ev=>select(ev.target.value)}>{rows.map(x=><option key={x.id} value={x.id}>{text(locale,"Plate")} {x.plate} · #{x.number} · {x.id}</option>)}</select></label>
    <h4>{text(locale,"Plate")} {r.plate} · {it?'Bordo anteriore in basso':'Front edge below'}</h4>
    <svg role="img" aria-label={it?`Ingombri sul piano ${r.plate}, pezzo ${r.number} evidenziato`:`Plate ${r.plate} envelopes with part ${r.number} highlighted`} viewBox={`0 0 ${bed.bedWidth} ${bed.bedDepth}`}>
      <g transform={`translate(0 ${bed.bedDepth}) scale(1 -1)`} stroke="currentColor">
        {bed.keepouts.map((ring,i)=><polygon key={i} points={ring.map(p=>p.join(',')).join(' ')} fill="currentColor" fillOpacity=".3"/>)}
        {rows.filter(x=>x.plate===r.plate).map(x=><rect key={x.id} x={x.print.x} y={x.print.y} width={x.print.width} height={x.print.depth} fill={x===r?'currentColor':'transparent'} onClick={()=>select(x.id)}/>)}
      </g>
    </svg>
    <h4>{text(locale,"Assembly · +Y up")}</h4>
    <svg role="img" aria-label={it?`Montaggio con pezzo ${r.number} evidenziato, +Y verso l’alto`:`Assembly with part ${r.number} highlighted, +Y up`} viewBox={`${min(0)-2} ${-max(1)-2} ${max(0)-min(0)+4} ${max(1)-min(1)+4}`}>
      {rows.map(x=><path key={x.id} d={x.paths.join(' ')} stroke="currentColor" fill={r===x?'currentColor':'transparent'} onClick={()=>select(x.id)}/>)}
    </svg>
    <p>#{r.number} · {r.mark} · {r.material?.label??plain} ({group} {r.group}). {it?'Centro di montaggio':'Assembly centre'} {r.center.map(mm).join(it?'; ':', ')} mm, {it?'+Y verso l’alto. Piano':'+Y up. Plate'} {r.plate}: {mm(r.print.x)}{it?'; ':', '}{mm(r.print.y)} mm {it?'dall’angolo anteriore sinistro':'from front left'}, {r.print.angle}°.</p>
    <details><summary>{text(locale,"Plate checklist")}</summary><ol>{rows.map(x=><li key={x.id}><label><input type="checkbox"/>{text(locale,"Plate")} {x.plate} · #{x.number} · {x.mark} · {group} {x.group} · {x.material?.label??plain}</label></li>)}</ol></details>
  </>;
}
