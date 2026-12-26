import {italianFailure,text} from './messages.ts';
/** Browser library and file actions. Opening a candidate never writes a library record. */
import {useEffect,useMemo,useRef,useState} from 'react';
import {downloadBytes} from '../../../shared/export/download.ts';
import {batch,check,copy,designOf,encode,matches,MiB,parse,project,share,title,type Project} from '../projects/document.ts';
import {keyOf,readRow,write} from '../projects/useProjects.ts';
import type {Row} from '../projects/store.ts';
import {cards,incoming,mergePlan,validateNative} from './project-files.ts';
import type {WallArtEditor} from './useWallArt.ts';

function file(raw:string,name='project'){
  downloadBytes(encode(raw),`wall-art-${name}.json`,'application/json');
}
export function ProjectsDialog({editor}:{editor:WallArtEditor}){
  const {doc,projects:s,ready}=editor;
  const it=editor.locale==='it';
  const [hiddenDeletion,hideDeletion]=useState<Row>(),[hiddenRecovery,hideRecovery]=useState('');
  const latest=s.deletions.at(-1);
  const ref=useRef<HTMLDialogElement>(null);
  const [query,search]=useState(''),[link,setLink]=useState(''),[message,tell]=useState('');
  const [catalogue,list]=useState<Project[]>([]),[failed,fail]=useState(false);
  const [job,setJob]=useState<AbortController>();
  const disabled=!ready||s.busy;
  const [grid,setGrid]=useState(false);
  const {entries,invalid}=useMemo(()=>{
    const invalid:Row[]=[];
    const entries=s.rows.flatMap(row=>{
      try{
        const p=readRow(row),params=designOf(p.design).parameters;
        const layout='layout' in params?params.layout:'square';
        return [{row,p,layout,size:`${params.width} × ${params.height} mm`}];
      }catch{invalid.push(row);return [];}
    }).sort((a,b)=>b.p.updatedAt.localeCompare(a.p.updatedAt)||a.row.key.localeCompare(b.row.key));
    return {entries,invalid};
  },[s.rows]);
  const visible=entries.filter(({row,p,layout})=>row.key.startsWith('p:')&&matches(`${p.title} ${layout}`,query));
  const [openDialog,show]=useState(false);
  useEffect(()=>{if(openDialog)ref.current?.showModal();},[openDialog]);
  function visit(){
    show(true);void s.visit();
    void cards().then(items=>{list(items);fail(false);}).catch(()=>{list([]);fail(true);});
  }
  async function open(p:Project,row?:Row){
    if(s.dirty&&!confirm(it?'Conservare una bozza di recupero e aprire il progetto? Annulla per salvare prima.':'Keep a recovery draft and open this project? Cancel to save first.'))return;
    if(s.dirty)await s.flush();s.activate(p,row,()=>ref.current?.close());
  }
  async function load(input:File,backup:boolean){
    check(input.size<=(backup?128:16)*MiB,'File exceeds the size limit.');
    const bytes=new Uint8Array(await input.arrayBuffer());
    if(!backup){await open(copy(incoming(project(parse(bytes,16*MiB))),''));return;}
    const items=batch(bytes),plan=mergePlan(items,await s.commit());
    const controller=new AbortController();setJob(controller);
    try{
      for(const item of items){tell(`${it?'Verifica':'Checking'} ${item.title}`);await validateNative(item,controller.signal);}
      controller.signal.throwIfAborted();
      if(!confirm(`${it?`Importare i progetti (${items.length})? Dettagli in inglese:`:`Import ${items.length} projects?`}\n${plan.actions.join('\n')}`))return;
      await s.commit(plan.writes);
    }finally{setJob(undefined);tell('');}
  }
  function portable(backup:boolean){return <label className="parameter-field">{it?(backup?'Importa backup':'Apri file di progetto'):(backup?'Import backup':'Open project file')}
    <input type="file" accept=".json" disabled={disabled} onChange={e=>{
      const input=e.target.files?.[0];e.target.value='';if(input)void s.run(()=>load(input,backup));
    }}/></label>;}
  function change(row?:Row){
    const value=prompt(editor.locale==='it'?'Titolo progetto':'Project title',row?readRow(row).title:doc.title);if(value===null)return;
    void s.run(async()=>{const name=title(value);if(row)await s.rename(row,name);else if(name!==doc.title)editor.record({...doc,title:name});});
  }
  function backup(){void s.run(async()=>{
    check(visible.length>0&&visible.length<=20,'Search to select 1–20 projects.');
    const raw=JSON.stringify({format:'wall-art-backup',version:1,projects:visible.map(v=>v.p)});
    batch(encode(raw));file(raw,'backup');
  });}
  function shareLink(){void s.run(async()=>{
    const url=location.origin+location.pathname+share(doc.design);setLink(url);
    try{await navigator.clipboard.writeText(url);tell(it?'Link copiato.':'Link copied.');}catch{tell(it?'Seleziona e copia il link qui sotto.':'Select and copy the link below.');}
  });}
  const recovery=hiddenRecovery===s.recovery?s.recovery.includes('failed')?'Recovery failed':'':s.recovery;
  const info=<p role="status">{doc.title} · {projectStatus(editor.locale,s.label)} · {projectStatus(editor.locale,recovery)} {projectStatus(editor.locale,s.notice)}</p>;
  const error=s.error&&<p role="alert">{it?italianFailure(s.error)??<>Errore del progetto (in inglese): <span lang="en">{s.error}</span></>:s.error}</p>;
  return <>
    <div className="model-actions"><button onClick={visit}>{text(editor.locale,"Projects")}</button>
      <button disabled={!editor.ready} onClick={()=>editor.save()}>{it?'Salva modello JSON':'Save design JSON'}</button>
      {editor.redo&&<button disabled={disabled} onClick={()=>editor.redo?.()}>{text(editor.locale,"Redo edit")}</button>}
      {!editor.palette&&editor.undoEdit&&<button disabled={disabled} onClick={()=>editor.undoEdit?.()}>{text(editor.locale,"Undo edit")}</button>}
    </div>{info}
    {editor.history.evicted&&<p>{text(editor.locale,"Older undo steps were removed to stay within memory limits.")}</p>}
    {error}
    {openDialog&&<dialog ref={ref} className="support-dialog projects" aria-labelledby="projects-title" onClose={()=>{show(false);job?.abort();setLink('');tell('');}}>
      <h2 id="projects-title">{text(editor.locale,"Projects")}</h2>
      <button disabled={!editor.snapshot.accepted} onClick={()=>ref.current?.close()}>{text(editor.locale,"Return to open panel")}</button>
      {!editor.snapshot.accepted&&<p>{text(editor.locale,"No accepted panel yet. Press Escape to close.")}</p>}
      {info}{!s.saved&&<p>{text(editor.locale,"This panel is not in your library.")}</p>}
      {doc.credit&&<p>{text(editor.locale,"Based on")} {doc.credit.title} by {doc.credit.author}</p>}
      {error}
      {editor.snapshot.error&&<p role="alert">{it?italianFailure(editor.snapshot.error.message)??<>Errore del modello (in inglese): <span lang="en">{editor.snapshot.error.message}</span></>:editor.snapshot.error.message}</p>}
      <div className="model-actions">
        <button disabled={disabled} onClick={()=>change()}>{text(editor.locale,"Edit title")}</button>
        <button disabled={disabled} onClick={()=>s.run(()=>s.save())}>{text(editor.locale,"Save project")}</button>
        <button disabled={disabled} onClick={()=>s.run(()=>s.save(true))}>{text(editor.locale,"Save as copy")}</button>
        <button disabled={!ready} onClick={()=>file(JSON.stringify(doc))}>{text(editor.locale,"Save project file")}</button>
        {s.conflict&&<><button disabled={disabled} onClick={()=>s.run(async()=>{
          const row=(await s.commit()).find(r=>r.key===keyOf(doc));check(row,'Saved project was deleted.');
          if(confirm(it?'Scartare le modifiche locali e ricaricare?':'Discard local changes and reload?'))s.activate(readRow(row),row);
        })}>{text(editor.locale,"Reload saved version")}</button><button onClick={s.cancel}>{text(editor.locale,"Cancel")}</button></>}
        {s.undoSave&&<button disabled={disabled} onClick={()=>s.run(s.undoSave!)}>{text(editor.locale,"Undo saved update")}</button>}
        {s.notice&&<button onClick={s.dismiss}>{text(editor.locale,"Dismiss project notice")}</button>}
        {s.recovery&&hiddenRecovery!==s.recovery&&<button onClick={()=>hideRecovery(s.recovery)}>{text(editor.locale,"Dismiss recovery notice")}</button>}
      </div>
      <label><input type="checkbox" checked={s.auto} onChange={e=>s.preference(e.target.checked)}/> {it?'Salva automaticamente i progetti esistenti al ritorno o quando la pagina è nascosta':'Autosave existing projects on return or when hidden'}</label>
      <h3>{text(editor.locale,"Saved in this browser")}</h3>
      <label className="parameter-field">{text(editor.locale,"Search projects")}<input type="search" value={query} onChange={e=>search(e.target.value)}/></label>
      {!visible.length&&<p>{it?(query?'Nessun progetto corrispondente.':'Nessun progetto salvato.'):(query?'No matching projects.':'No saved projects yet.')}</p>}
      <div className="model-actions"><span role="status">{visible.length} {it?(visible.length===1?'risultato':'risultati'):(visible.length===1?'result':'results')}</span>
        <button disabled={!query} onClick={()=>search('')}>{text(editor.locale,"Clear search")}</button>
        <button aria-pressed={grid} onClick={()=>setGrid(!grid)}>{text(editor.locale,"Grid view")}</button></div>
      <div className={grid?'project-grid':''}>{visible.map(({row,p,size,layout})=><article key={row.key}><h4>{p.title}</h4>
        <p>{size} · {layout}</p><small>{new Date(p.updatedAt).toLocaleString(editor.locale)}</small>
        <div className="model-actions">
          <button disabled={disabled} onClick={()=>s.run(()=>open(p,row))}>{text(editor.locale,"Open")}</button>
          <button disabled={disabled} onClick={()=>change(row)}>{text(editor.locale,"Rename")}</button>
          <button disabled={disabled} onClick={()=>s.run(async()=>{await s.commit([write(copy(p))]);})}>{text(editor.locale,"Duplicate")}</button>
          <button disabled={disabled} onClick={()=>{if(confirm(it?`Eliminare ${p.title} da questo browser?`:`Delete ${p.title} from this browser?`))void s.run(()=>s.remove(row));}}>{text(editor.locale,"Delete")}</button>
        </div></article>)}</div>
      {latest&&latest!==hiddenDeletion&&<div className="model-actions"><button disabled={disabled} onClick={()=>s.run(()=>s.restore())}>{text(editor.locale,"Undo delete")}</button>
        <button disabled={disabled} onClick={()=>s.run(()=>s.restore(true))}>{text(editor.locale,"Restore as copy")}</button>
        <p>{it?'Puoi recuperare gli ultimi 20 progetti eliminati durante questa sessione.':'Undo remains in Session deletions for the last 20 deletions in this session.'}</p>
        <button onClick={()=>hideDeletion(latest)}>{text(editor.locale,"Dismiss deletion notice")}</button></div>}
      {latest&&<details><summary>{text(editor.locale,"Session deletions")}</summary>{s.deletions.map((row,i)=><div className="model-actions" key={row.token}>
        <span>{i+1}. {readRow(row).title}</span><button disabled={disabled} onClick={()=>s.run(()=>s.restore(false,row))}>{text(editor.locale,"Restore project")}</button>
        <button disabled={disabled} onClick={()=>s.run(()=>s.restore(true,row))}>{text(editor.locale,"Recover a copy")}</button></div>)}</details>}
      <details><summary>{text(editor.locale,"Recovery drafts")}</summary>
        {entries.filter(v=>v.row.key.startsWith('d:')).map(({p,row})=><button key={row.key} disabled={disabled} onClick={()=>s.run(()=>open(copy(p,'')))}>{text(editor.locale,"Recover")} {p.title} {it?'come copia':'as copy'}</button>)}
      </details>
      {invalid.map(row=><button key={row.key} onClick={()=>file(row.raw,'recovery')}>{text(editor.locale,"Download unreadable record")} {row.key}</button>)}
      <h3>{text(editor.locale,"Files and sharing")}</h3>
      {portable(false)}{portable(true)}
      <div className="model-actions">
        {job&&<button onClick={()=>job.abort()}>{text(editor.locale,"Cancel import")}</button>}
        <button disabled={s.busy} onClick={backup}>{text(editor.locale,"Back up results (")}{visible.length})</button>
        <button disabled={disabled} onClick={shareLink}>{text(editor.locale,"Copy design link")}</button>
      </div><p role="status">{message}</p>
      {link&&<label className="parameter-field">{text(editor.locale,"Design link")}<textarea readOnly value={link} onFocus={e=>e.target.select()}/></label>}
      {failed&&<p>{text(editor.locale,"Community gallery unavailable.")}</p>}
      {!!catalogue.length&&<details><summary>{text(editor.locale,"Community gallery")}</summary>{catalogue.map(p=><button key={p.credit!.id} disabled={disabled} onClick={()=>s.run(()=>open(copy(p,'')))}>{p.title} by {p.credit!.author}</button>)}</details>}
    </dialog>}
  </>;
}

const states:Record<string,string>={
  'Saving':'Salvataggio in corso','Save failed':'Salvataggio non riuscito','Unsaved project':'Progetto non salvato',
  'Unsaved changes':'Modifiche non salvate','Saved in this browser':'Salvato in questo browser',
  'Recovery draft available':'Bozza di recupero disponibile','Recovery failed':'Recupero non riuscito',
  'Recovery draft failed. Save a project file.':'Bozza di recupero non salvata. Salva un file di progetto.',
  'Recovery draft failed. Check Projects for recovery files.':'Recupero non riuscito. Cerca i file di recupero in Progetti.',
  'Recovered unsaved changes':'Modifiche non salvate recuperate',
  'Keep this link until recovery succeeds.':'Conserva questo link fino al completamento del recupero.',
  'Preference applies to this session only.':'Preferenza valida solo per questa sessione.'
};
function projectStatus(locale:string,value:string){return locale==='it'&&value?states[value]??`Stato in inglese: ${value}`:value;}
