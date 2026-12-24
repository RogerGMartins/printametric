/** Shared HTML/PDF checklist and manifest rows. Positions in assembly and bed mm. */
import type {LayoutSnapshot} from '../geometry/batch-protocol.ts';
import type {Plate} from './packing.ts';

export function assembly(layout:LayoutSnapshot,plates:Plate[]){
  const bases=new Map(layout.bases.map(b=>[b.id,b]));
  const archive=new Map(layout.parts.map(p=>[p.part.id,p]));
  const parts=new Map(layout.result.parts.map(p=>[p.id,p]));
  const rows=plates.flatMap(({group,items},i)=>items.map(print=>{
    const {id}=print,part=parts.get(id),base=bases.get(id),original=archive.get(id);
    if(!part||!original||!base||group!==(part.material?.slot??0)||base.mapNumber!==part.mapNumber)throw Error(`Invalid plate reference: ${id}`);
    parts.delete(id);
    return {id,group,number:part.mapNumber,plate:i+1,print,assembly:part.translation,bounds:original.assemblyBounds,
      volume:part.meshVolume??part.volume,material:part.material,mark:original.identification.status,limits:original.movement?.limits,
      paths:base.paths.flat(),center:base.centroid,quantity:1,role:'decorative'};
  }));
  if(!rows.length||parts.size||rows.length!==layout.parts.length)throw Error('Incomplete print layout.');
  return rows;
}
export type Rows=ReturnType<typeof assembly>;
export const assumptions='Solid volume only. Actual infill, support and waste excluded.';
export function weight(rows:Rows,density:number){return rows.reduce((s,p)=>s+p.volume,0)*density/1000;}
