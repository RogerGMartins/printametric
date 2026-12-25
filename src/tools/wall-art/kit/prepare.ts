/** One accepted revision per job. Release temporary plate files before starting the next. */
import {createLayoutHost} from '../editor/layout-host.ts';
import {exportLayout} from '../editor/layout-export.ts';
import type {LayoutSnapshot} from '../geometry/batch-protocol.ts';
import {envelopes,plateSnapshot} from './plate.ts';
import type {Plate,Printer} from './packing.ts';
import type {Job} from './archive.ts';

function request<T>(worker:Worker,input:unknown,signal:AbortSignal,transfer:Transferable[]=[],progress?:(message:string)=>void){
  return new Promise<T>((resolve,reject)=>{
    signal.throwIfAborted();
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
    worker.onerror=e=>reject(Error(e.message||'Worker stopped.'));
    worker.onmessage=({data})=>data.stage?progress?.(data.stage):data.error?reject(Error(data.error)):resolve(data);
    worker.postMessage(input,transfer);
  }).finally(()=>worker.terminate());
}
import type {Project} from '../integrations/orca.ts';
export function projectFile(project:Project,signal:AbortSignal){
  return request<{bytes:Uint8Array<ArrayBuffer>}>(new Worker(new URL('../integrations/orca-worker.ts',import.meta.url),{type:'module'}),project,signal);
}
export async function arrange(layout:LayoutSnapshot,printer:Printer,signal:AbortSignal){
  const items=envelopes(layout);
  const result=await request<{plates:Plate[]}>(new Worker(new URL('./packing-worker.ts',import.meta.url),{type:'module'}),{items,printer},signal);
  return result.plates;
}
export type Capture={job:Job;layout:LayoutSnapshot;plates:Plate[];ack:string;key:string};
export async function prepare({job,layout,plates,ack}:Capture,signal:AbortSignal,progress:(message:string)=>void){
  if(ack!==layout.exclusionKey)throw Error('Acknowledge excluded fragments first.');
  const models:Uint8Array<ArrayBuffer>[]=[];
  if(job.output==='zip'){
    const {validateSelection,checkWorkingSet}=await import('./archive.ts');
    validateSelection(job.options);
    const host=createLayoutHost();
    let size=0;
    if(job.options.models)for(const plate of plates){
      signal.throwIfAborted();
      progress(`Writing plate ${models.length+1} of ${plates.length}`);
      const download=await exportLayout(plateSnapshot(layout,plate),job.options.format,ack,host,signal);
      try{
        size+=download.file.size;
        checkWorkingSet(size);
        models.push(new Uint8Array(await download.file.arrayBuffer()));
      }finally{await download.release();}
    }
  }
  signal.throwIfAborted();
  progress(job.output==='zip'&&!job.options.documents?'Preparing payloads':'Writing PDF');
  const result=await request<{bytes:Uint8Array<ArrayBuffer>}>(new Worker(new URL('./archive-worker.ts',import.meta.url),{type:'module'}),
    {job,models},signal,models.map(m=>m.buffer),progress);
  return result.bytes;
}
