/** A new fit invalidates both outputs. A new mapping invalidates only the slicer project. */
import type {Printer} from './packing.ts';
import type {Options} from './archive.ts';

export function fitIdentity(source:string,revision:number|undefined,printer:Printer,zones:string){
  return JSON.stringify([source,revision,printer,zones]);
}

export function outputIdentity(fit:string,options:Options,frame:boolean,locale:string,adapter:string,bands:string,ack:string|null|undefined){
  const key=JSON.stringify([fit,options,frame,'portable-v1',locale]);
  return {key,projectKey:JSON.stringify([adapter,key,bands,ack])};
}
