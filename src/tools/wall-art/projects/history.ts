/** Stage moves without mutating either stack until the candidate is accepted. */
import {encode,MiB,type Project} from './document.ts';
export type Timeline={past:Project[];future:Project[];evicted:boolean};
export function empty():Timeline{return {past:[],future:[],evicted:false};}
export function advance(h:Timeline,current:Project,move:'edit'|'undo'|'redo'):Timeline{
  const past=move==='undo'?h.past.slice(0,-1):[...h.past,current];
  const future=move==='undo'?[...h.future,current]:move==='redo'?h.future.slice(0,-1):[];
  let evicted=h.evicted;
  const size=(p:Project)=>encode(JSON.stringify(p)).length;
  let bytes=[...past,...future].reduce((n,p)=>n+size(p),0);
  while(past.length+future.length>100||bytes>64*MiB){
    bytes-=size((past.length?past:future).shift()!);evicted=true;
  }
  return {past,future,evicted};
}
