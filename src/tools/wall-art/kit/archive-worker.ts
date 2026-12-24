import {packageKit} from './archive.ts';
self.onmessage=async({data})=>{
  try{
    const bytes=await packageKit(data.job,data.models,()=>self.postMessage({stage:'Packaging and checking ZIP'}));
    self.postMessage({bytes},{transfer:[bytes.buffer]});
  }catch(error){self.postMessage({error:String(error)});}
};
