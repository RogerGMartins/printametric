import {writeOrca,type Project} from './orca.ts';
self.onmessage=({data}:{data:Project})=>{
  try{
    const bytes=writeOrca(data);
    self.postMessage({bytes},{transfer:[bytes.buffer]});
  }catch(error){self.postMessage({error:String(error)});}
};
