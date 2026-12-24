import { decodeImage } from './decode.ts';
import { outline } from './outline.ts';
import { parseSVG } from './svg.ts';
import type { Source } from './normalize.ts';

self.onmessage=async({data}:MessageEvent<Source>)=>{
  try{
    const bytes=new Uint8Array(await data.file.arrayBuffer());
    const asset=data.kind==='image'?decodeImage(bytes):outline(parseSVG(bytes),data.width,data.height,data.fit);
    self.postMessage({asset});
  }catch(error){self.postMessage({error:error instanceof Error?error.message:'Invalid local file.'})}
};
