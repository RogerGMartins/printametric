/** Preflight files without replacing the editor's accepted model. */
import {check,content,copy,designOf,gallery,MiB,now,type Project} from '../projects/document.ts';
import {keyOf,readRow,write} from '../projects/useProjects.ts';
import type {Change,Row} from '../projects/store.ts';
import {DesignClient} from './design-client.ts';
import {createLayoutHost} from './layout-host.ts';
import {exportLayout} from './layout-export.ts';

export async function cards(){
  const response=await fetch('/gallery.json',{redirect:'error',credentials:'omit'});
  check(response.ok&&response.body);
  const stream=response.body.getReader(),chunks:Uint8Array[]=[];let length=0;
  try{while(true){
    const {done,value}=await stream.read();if(done)break;
    length+=value.length;check(length<=32*MiB);chunks.push(value);
  }}finally{await stream.cancel();}
  const bytes=new Uint8Array(length);let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  return gallery(bytes);
}
export function incoming(p:Project){
  const {createdAt,updatedAt}=p;
  return {...p,createdAt:now(),updatedAt:now(),imported:{createdAt,updatedAt}};
}
export function mergePlan(projects:Project[],rows:Row[]){
  const writes:Change[]=[],actions:string[]=[];
  for(const p of projects){
    const key=keyOf(p),row=rows.find(r=>r.key===key);
    if(row)writes.push({key,expected:row.token});
    const skip=row&&content(readRow(row))===content(p);
    actions.push(`${skip?'Skip':row?'Copy':'Add'}: ${p.title}`);
    if(!skip)writes.push(write(incoming(row?copy(p,''):p)));
  }
  return {actions,writes};
}
export async function validateNative(p:Project,signal:AbortSignal){
  for(const text of new Set([p.design,p.baseline])){
    signal.throwIfAborted();
    let client:DesignClient|undefined;
    try{await new Promise<void>((resolve,reject)=>{
      signal.addEventListener('abort',()=>reject(Error('Import cancelled.')),{once:true});
      client=new DesignClient({...createLayoutHost(),createLegacy:()=>new Worker(new URL('../geometry/worker.ts',import.meta.url),{type:'module'}),exportLayout,download(){}},s=>{
        if(s.error)reject(Error(s.error.message));else if(s.accepted)resolve();
      });
      client.submit(designOf(text));
    });}finally{client?.dispose();}
  }
}
