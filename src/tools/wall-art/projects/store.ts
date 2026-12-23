/** Compare and commit the complete change set inside one browser transaction. */
import {check,encode,MiB,uid} from './document.ts';
export type Row={key:string;token:string;raw:string};
export type Change={key:string;expected:string|null;raw?:string|null};
export class Conflict extends Error{constructor(){super('This project changed in another tab');}}
export function changes(rows:Row[],writes:Change[],retained=0){
  const records=new Map(rows.map(r=>[r.key,r]));
  const updates:Row[]=[];
  for(const {key,expected,raw} of writes){
    const old=records.get(key);
    if((old?old.token:null)!==expected)throw new Conflict();
    if(raw===undefined)continue;
    if(raw===null){records.delete(key);continue;}
    const row={key,raw,token:uid()};records.set(key,row);updates.push(row);
  }
  let count=0,bytes=retained;
  for(const r of records.values()){
    if(r.key.startsWith('p:'))count++;
    bytes+=encode(JSON.stringify(r)).length;
  }
  check(count<=200&&bytes<=256*MiB,'Local storage limit reached. Save a project file.');
  return {updates,rows:Array.from(records.values())};
}
export function transact(writes:Change[]=[],retained=0,factory=indexedDB):Promise<Row[]>{
  return new Promise((resolve,reject)=>{
    const open=factory.open('printametric-wall-art',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('records',{keyPath:'key'});
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      try{
        const tx=db.transaction('records',writes.length?'readwrite':'readonly');
        const store=tx.objectStore('records'),read=store.getAll();let result:Row[];
        tx.onabort=()=>reject(tx.error??Error('Storage transaction interrupted.'));
        tx.oncomplete=()=>resolve(result);
        read.onsuccess=()=>{
          try{
            result=read.result;if(!writes.length)return;
            const next=changes(result,writes,retained);result=next.rows;
            for(const w of writes)if(w.raw===null)store.delete(w.key);
            for(const row of next.updates)store.put(row);
          }catch(error){
            reject(error);
            try{tx.abort();}catch{/* The browser already aborted the transaction. */}
          }
        };
      }catch(error){reject(error);}finally{db.close();}
    };
  });
}
