/** Keep the opened token separate from refreshed listings: refresh must never grant write access. */
import {useEffect,useRef,useState} from 'react';
import {check,content,copy,encode,now,project,shared,uid,type Project} from './document.ts';
import {Conflict,transact,type Change,type Row} from './store.ts';

const pointer='wall-art-active',preference='wall-art-autosave';
export const keyOf=(p:Project)=>'p:'+p.projectId;
export function readRow(row:Row){
  const p=project(JSON.parse(row.raw));
  check(row.key.startsWith('d:')||row.key===keyOf(p));return p;
}
export function write(p:Project,expected:string|null=null):Change{
  return {key:keyOf(p),expected,raw:JSON.stringify(project({...p,updatedAt:now()}))};
}
export function useProjects(doc:Project,ready:boolean,stage:(p:Project,move:'open',done:()=>void)=>void,record:(p:Project,move?:'open')=>void){
  const [rows,list]=useState<Row[]>([]),[opened,setOpened]=useState<Row>(),[undo,setUndo]=useState<Row>();
  const [error,report]=useState(''),[busy,setBusy]=useState(false),[recovery,status]=useState('');
  const [auto,toggle]=useState(true),[initialized,start]=useState(false),[deleted,retain]=useState<Row[]>([]);
  const [conflict,warn]=useState(false),[notice,tell]=useState('');
  const [nonce]=useState(uid),tokens=useRef(new Map<string,string>()),locked=useRef(false);
  const current=useRef(doc);current.current=doc;
  const saved=opened?.key===keyOf(doc)?opened:undefined;
  const dirty=!saved||content(readRow(saved))!==content(doc);
  const [saving,setSaving]=useState(false);
  const [failed,setFailed]=useState(false);
  const label=saving?'Saving':conflict||failed?'Save failed':!saved?'Unsaved project':dirty?'Unsaved changes':'Saved in this browser';
  const bytes=(items:Row[])=>items.reduce((sum,r)=>sum+encode(JSON.stringify(r)).length,0);
  async function commit(writes:Change[]=[],trash=deleted){
    const result=await transact(writes,bytes(trash));list(result);return result;
  }
  async function run(action:()=>Promise<void>){
    if(locked.current)return;
    locked.current=true;setBusy(true);report('');warn(false);
    try{await action();}catch(e){warn(e instanceof Conflict);report(e instanceof Error?e.message:'Storage unavailable. Save a project file.');}
    finally{locked.current=false;setBusy(false);}
  }
  // A duplicated tab inherits the session pointer but writes to a fresh namespace.
  const tail=useRef(Promise.resolve());
  function flush(p=doc,base:Row|null|undefined=saved){
    const key=`d:${nonce}:${p.projectId}`;
    const task=tail.current.then(async()=>{
      const result=await commit([{key,expected:tokens.current.get(key)??null,raw:JSON.stringify(project(p))}]);
      tokens.current.set(key,result.find(r=>r.key===key)!.token);
      if(current.current.projectId!==p.projectId)return;
      sessionStorage.setItem(pointer,JSON.stringify([key,base?.token??null]));status('Recovery draft available');
    });
    tail.current=task.catch(()=>status('Recovery draft failed. Save a project file.'));return task;
  }
  function activate(p:Project,row?:Row,done=()=>{}){
    stage(p,'open',()=>{setOpened(row);setFailed(false);setUndo(undefined);tell('');done();});
  }
  useEffect(()=>{
    let live=true;
    void transact().then(result=>{
      if(!live)return;list(result);toggle(localStorage.getItem(preference)!=='off');
      const [key,token]=JSON.parse(sessionStorage.getItem(pointer)??'[]');
      const draft=result.find(r=>r.key===key&&r.key.startsWith('d:'));
      if(!draft)return;
      if(location.hash.startsWith('#design?share=')){
        try{shared(location.hash);return;}catch{/* Recover the previous draft for invalid links. */}
      }
      const p=readRow(draft),row=result.find(r=>r.key===keyOf(p)&&r.token===token);
      if(row)readRow(row);
      activate(p,row,()=>tell(!row||content(readRow(row))!==content(p)?'Recovered unsaved changes':''));
    }).catch(()=>{if(live)status('Recovery draft failed. Check Projects for recovery files.');}).finally(()=>{if(live)start(true);});
    return()=>{live=false;};
  },[]);
  useEffect(()=>{
    if(!initialized||!ready)return;
    const timer=setTimeout(()=>void flush().catch(()=>{}),500);return()=>clearTimeout(timer);
  },[initialized,doc,ready,saved]);
  const handled=useRef('');
  useEffect(()=>{
    if(!initialized)return;
    function load(){
      const hash=location.hash;if(!hash.startsWith('#design?share=')){handled.current='';return;}
      if(hash===handled.current||locked.current)return;
      handled.current=hash;
      void run(async()=>{
        const p=shared(hash);if(ready)await flush();
        activate(p,undefined,()=>{void flush(p,null).then(()=>{
          if(location.hash===hash){handled.current='';history.replaceState(history.state,'','#design');}
        }).catch(()=>tell('Keep this link until recovery succeeds.'));});
      });
    }
    load();window.addEventListener('hashchange',load);return()=>window.removeEventListener('hashchange',load);
  },[initialized,ready,doc,busy,saved]);
  async function save(asCopy=false){
    check(ready,'Finish the current edit first.');setSaving(true);
    try{await persist(asCopy);setFailed(false);}catch(e){setFailed(true);throw e;}finally{setSaving(false);}
  }
  async function persist(asCopy:boolean){
    await flush();
    const p=asCopy?copy(doc):doc;
    const result=await commit([write(p,asCopy?null:saved?.token)]);
    const row=result.find(r=>r.key===keyOf(p))!;
    if(current.current.projectId!==doc.projectId)return;
    if(asCopy)record(p,'open');setOpened(row);setUndo(asCopy?undefined:saved);tell('');
    await flush(p,row).catch(()=>{});
  }
  function visit(){return run(async()=>{if(auto&&saved&&dirty&&ready)await save();else await commit();});}
  const hidden=useRef(false);
  useEffect(()=>{
    function hide(){if(hidden.current)return;hidden.current=true;if(auto&&saved&&dirty&&ready)void run(()=>save());else if(ready)void flush().catch(()=>{});}
    function show(){hidden.current=false;}
    function visibility(){if(document.hidden)hide();else show();}
    document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',hide);window.addEventListener('pageshow',show);
    return()=>{document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',hide);window.removeEventListener('pageshow',show);};
  },[doc,saved,auto,ready]);
  async function undoSave(){
    if(!saved||!undo)return;
    const result=await commit([{key:saved.key,expected:saved.token,raw:undo.raw}]);
    setOpened(result.find(r=>r.key===saved.key));setUndo(undefined);
  }
  async function remove(row:Row){
    const trash=[...deleted.slice(-19),row];await commit([{key:row.key,expected:row.token,raw:null}],trash);retain(trash);
    if(row.key===keyOf(doc)){record(copy(doc,''),'open');setOpened(undefined);setUndo(undefined);}
  }
  async function restore(asCopy=false){
    const row=deleted.at(-1)!;const rest=deleted.slice(0,-1);
    await commit([asCopy?write(copy(readRow(row))):{key:row.key,expected:null,raw:row.raw}],rest);retain(rest);
  }
  async function rename(row:Row,title:string){
    const active=row.key===keyOf(doc);
    if(active&&saved?.token!==row.token)throw new Conflict();
    const result=await commit([write({...readRow(row),title},row.token)]);
    if(active){record({...doc,title});setOpened(result.find(r=>r.key===row.key));setUndo(undefined);}
  }
  return {rows,saved,dirty,label,error,report,busy,recovery,notice,auto,conflict,run,save,visit,commit,flush,activate,remove,rename,restore,
    deleted:deleted.length,undoSave:saved&&undo?undoSave:null,dismiss:()=>{setUndo(undefined);tell('');},
    preference:(value:boolean)=>{toggle(value);try{localStorage.setItem(preference,value?'on':'off');}catch{tell('Preference applies to this session only.');}},
    cancel:()=>{warn(false);report('');}};
}
