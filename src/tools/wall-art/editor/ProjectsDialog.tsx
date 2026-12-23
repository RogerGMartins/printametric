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
    if(s.dirty&&!confirm('Keep a recovery draft and open this project? Cancel to save first.'))return;
    if(s.dirty)await s.flush();s.activate(p,row,()=>ref.current?.close());
  }
  async function load(input:File,backup:boolean){
    check(input.size<=(backup?128:16)*MiB,'File exceeds the size limit.');
    const bytes=new Uint8Array(await input.arrayBuffer());
    if(!backup){await open(copy(incoming(project(parse(bytes,16*MiB))),''));return;}
    const items=batch(bytes),plan=mergePlan(items,await s.commit());
    const controller=new AbortController();setJob(controller);
    try{
      for(const item of items){tell(`Checking ${item.title}`);await validateNative(item,controller.signal);}
      controller.signal.throwIfAborted();
      if(!confirm(`Import ${items.length} projects?\n${plan.actions.join('\n')}`))return;
      await s.commit(plan.writes);
    }finally{setJob(undefined);tell('');}
  }
  function portable(backup:boolean){return <label className="parameter-field">{backup?'Import backup':'Open project file'}
    <input type="file" accept=".json" disabled={disabled} onChange={e=>{
      const input=e.target.files?.[0];e.target.value='';if(input)void s.run(()=>load(input,backup));
    }}/></label>;}
  function change(row?:Row){
    const value=prompt('Project title',row?readRow(row).title:doc.title);if(value===null)return;
    void s.run(async()=>{const name=title(value);if(row)await s.rename(row,name);else if(name!==doc.title)editor.record({...doc,title:name});});
  }
  function backup(){void s.run(async()=>{
    check(visible.length>0&&visible.length<=20,'Search to select 1–20 projects.');
    const raw=JSON.stringify({format:'wall-art-backup',version:1,projects:visible.map(v=>v.p)});
    batch(encode(raw));file(raw,'backup');
  });}
  function shareLink(){void s.run(async()=>{
    const url=location.origin+location.pathname+share(doc.design);setLink(url);
    try{await navigator.clipboard.writeText(url);tell('Link copied.');}catch{tell('Select and copy the link below.');}
  });}
  const info=<p role="status">{doc.title} · {s.label} · {s.recovery} {s.notice}</p>;
  return <>
    <div className="model-actions"><button onClick={visit}>Projects</button>
      <button disabled={disabled||!editor.redo} onClick={()=>editor.redo?.()}>Redo edit</button>
      {!editor.palette&&<button disabled={disabled||!editor.undoEdit} onClick={()=>editor.undoEdit?.()}>Undo edit</button>}
    </div>{info}
    {editor.history.evicted&&<p>Older undo steps were removed to stay within memory limits.</p>}
    {s.error&&<p role="alert">{s.error}</p>}
    {openDialog&&<dialog ref={ref} className="support-dialog projects" aria-labelledby="projects-title" onClose={()=>{show(false);job?.abort();setLink('');tell('');}}>
      <h2 id="projects-title">Projects</h2>
      <button onClick={()=>ref.current?.close()}>Return to open panel</button>
      {info}{!s.saved&&<p>This panel is not in your library.</p>}
      {doc.credit&&<p>Based on {doc.credit.title} by {doc.credit.author}</p>}
      {s.error&&<p role="alert">{s.error}</p>}
      {editor.snapshot.error&&<p role="alert">{editor.snapshot.error.message}</p>}
      <div className="model-actions">
        <button disabled={disabled} onClick={()=>change()}>Edit title</button>
        <button disabled={disabled} onClick={()=>s.run(()=>s.save())}>Save project</button>
        <button disabled={disabled} onClick={()=>s.run(()=>s.save(true))}>Save as copy</button>
        <button disabled={!ready} onClick={()=>file(JSON.stringify(doc))}>Save project file</button>
        {s.conflict&&<><button disabled={disabled} onClick={()=>s.run(async()=>{
          const row=(await s.commit()).find(r=>r.key===keyOf(doc));check(row,'Saved project was deleted.');
          if(confirm('Discard local changes and reload?'))s.activate(readRow(row),row);
        })}>Reload saved version</button><button onClick={s.cancel}>Cancel</button></>}
        {s.undoSave&&<button disabled={disabled} onClick={()=>s.run(s.undoSave!)}>Undo saved update</button>}
        {(s.undoSave||s.notice)&&<button onClick={s.dismiss}>Dismiss</button>}
      </div>
      <label><input type="checkbox" checked={s.auto} onChange={e=>s.preference(e.target.checked)}/> Autosave existing projects on return or when hidden</label>
      <h3>Saved in this browser</h3>
      <label className="parameter-field">Search projects<input type="search" value={query} onChange={e=>search(e.target.value)}/></label>
      {!visible.length&&<p>{query?'No matching projects.':'No saved projects yet.'}</p>}
      <div className="model-actions"><span role="status">{visible.length} results</span>
        <button disabled={!query} onClick={()=>search('')}>Clear search</button>
        <button aria-pressed={grid} onClick={()=>setGrid(!grid)}>Grid view</button></div>
      <div className={grid?'project-grid':''}>{visible.map(({row,p,size,layout})=><article key={row.key}><h4>{p.title}</h4>
        <p>{size} · {layout}</p><small>{new Date(p.updatedAt).toLocaleString()}</small>
        <div className="model-actions">
          <button disabled={disabled} onClick={()=>s.run(()=>open(p,row))}>Open</button>
          <button disabled={disabled} onClick={()=>change(row)}>Rename</button>
          <button disabled={disabled} onClick={()=>s.run(async()=>{await s.commit([write(copy(p))]);})}>Duplicate</button>
          <button disabled={disabled} onClick={()=>{if(confirm(`Delete ${p.title} from this browser?`))void s.run(()=>s.remove(row));}}>Delete</button>
        </div></article>)}</div>
      {s.deleted>0&&<div className="model-actions"><button disabled={disabled} onClick={()=>s.run(()=>s.restore())}>Undo delete</button>
        <button disabled={disabled} onClick={()=>s.run(()=>s.restore(true))}>Restore as copy</button></div>}
      <details><summary>Recovery drafts</summary>
        {entries.filter(v=>v.row.key.startsWith('d:')).map(({p,row})=><button key={row.key} disabled={disabled} onClick={()=>s.run(()=>open(copy(p,'')))}>Recover {p.title} as copy</button>)}
      </details>
      {invalid.map(row=><button key={row.key} onClick={()=>file(row.raw,'recovery')}>Download unreadable record {row.key}</button>)}
      <h3>Files and sharing</h3>
      {portable(false)}{portable(true)}
      <div className="model-actions">
        {job&&<button onClick={()=>job.abort()}>Cancel import</button>}
        <button disabled={s.busy} onClick={backup}>Back up results ({visible.length})</button>
        <button disabled={disabled} onClick={shareLink}>Copy design link</button>
      </div><p role="status">{message}</p>
      {link&&<label className="parameter-field">Design link<textarea readOnly value={link} onFocus={e=>e.target.select()}/></label>}
      {failed&&<p>Community gallery unavailable.</p>}
      {!!catalogue.length&&<details><summary>Community gallery</summary>{catalogue.map(p=><button key={p.credit!.id} disabled={disabled} onClick={()=>s.run(()=>open(copy(p,'')))}>{p.title} by {p.credit!.author}</button>)}</details>}
    </dialog>}
  </>;
}
