import type { ImageAsset } from './image.ts';
import type { OutlineAsset } from './outline.ts';

export type Source = {file:Blob;kind:'image'|'outline';width:number;height:number;fit:'contain'|'stretch'};

/** One disposable worker per file, including its read time. */
export async function normalize(source:Source,signal:AbortSignal){
  signal.throwIfAborted();
  const limit=source.kind==='image'?8:2;
  if(!source.file.size||source.file.size>limit*1024*1024)throw Error(`Choose a non-empty file up to ${limit} MiB.`);
  const worker=new Worker(new URL('./normalize-worker.ts',import.meta.url),{type:'module'});
  let timer:ReturnType<typeof setTimeout>|undefined;
  let cancel:()=>void=()=>{};
  try{
    return await new Promise<ImageAsset|OutlineAsset>((resolve,reject)=>{
      timer=setTimeout(()=>reject(Error('Import exceeded 10 seconds. Choose a smaller file.')),10000);
      cancel=()=>reject(signal.reason);
      signal.addEventListener('abort',cancel,{once:true});
      worker.onerror=worker.onmessageerror=()=>reject(Error('Could not read the local file.'));
      worker.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data.asset);
      worker.postMessage(source);
    });
  }finally{clearTimeout(timer);signal.removeEventListener('abort',cancel);worker.terminate()}
}
