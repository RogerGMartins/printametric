import {pack} from './packing.ts';
self.onmessage=({data})=>{
  try{self.postMessage({plates:pack(data.items,data.printer)});}
  catch(error){self.postMessage({error:String(error)});}
};
