/** Packer v1. Inputs are local full-solid envelopes, including tessellation. Units: mm. */
import type {Bounds,Vector3} from '../../../shared/geometry/types.ts';
import {defaultBed,dimension,usableBed,validateBed,type Bed} from '../model/frame-bed.ts';
import {exactObject} from '../model/validation.ts';
import {machines,named} from '../integrations/printers.ts';

export const generic={generic180:[180,180],generic256:[256,256],generic340x320:[340,320],generic350x320:[350,320]} as const;
export type Printer={version:1;profile:'custom'|keyof typeof generic|keyof typeof machines;bed:Bed;partClearance:number};
export const defaultPrinter:Printer={version:1,profile:'custom',bed:defaultBed,partClearance:2};
export function printer(value:unknown):Printer{
  const p=exactObject(value,Object.keys(defaultPrinter)) as Printer;
  const bed=validateBed(p.bed);
  dimension(p.partClearance,.5,20,.5,'part clearance');
  if(p.version!==1||typeof p.profile!=='string')throw Error('Unknown printer profile version.');
  if(named(p.profile)){
    const expected=machines[p.profile];
    if(Object.keys(defaultBed).some(k=>JSON.stringify(bed[k as keyof Bed])!==JSON.stringify(expected[k as keyof Bed])))throw Error('Named printer limits changed. Choose Custom to edit.');
  }else if(p.profile!=='custom'&&(!Object.hasOwn(generic,p.profile)||
    generic[p.profile][0]!==bed.bedWidth||generic[p.profile][1]!==bed.bedDepth))throw Error('Check printer profile and dimensions.');
  return {...p,bed};
}
export function preset(p:Printer,profile:Printer['profile']){
  if(named(profile))return printer({...p,profile,bed:machines[profile]});
  if(named(p.profile)&&profile!=='custom')p={...p,bed:defaultBed};
  const [bedWidth,bedDepth]=profile==='custom'?[p.bed.bedWidth,p.bed.bedDepth]:generic[profile];
  return printer({...p,profile,bed:{...p.bed,bedWidth,bedDepth}});
}
export type Item={id:string;group:number;bounds:Bounds};
export type Placement={id:string;x:number;y:number;width:number;depth:number;angle:number;translation:Vector3};
export type Plate={group:number;items:Placement[]};
const safety=.01;
function ordered(values:number[]){return [...new Set(values)].sort((a,b)=>a-b);}

export function pack(source:Item[],input:Printer):Plate[]{
  const {bed,partClearance}=printer(input),gap=partClearance+safety;
  const usable=usableBed(bed),plates:Plate[]=[];
  const obstacles=bed.keepouts.map(r=>{
    const xs=r.map(p=>p[0]),ys=r.map(p=>p[1]);
    return {left:Math.min(...xs),right:Math.max(...xs),front:Math.min(...ys),back:Math.max(...ys)};
  });
  if(!source.length||source.length>4256||new Set(source.map(p=>p.id)).size!==source.length)throw Error('Missing, duplicate or excessive kit parts.');
  const parts=source.map(({id,group,bounds:{min,max}})=>{
    const w=max[0]-min[0],d=max[1]-min[1],h=max[2]-min[2];
    if(!id||!Number.isInteger(group)||![...min,...max].every(Number.isFinite)||Math.min(w,d,h)<=0)throw Error(`Invalid envelope: ${id}`);
    const size=`${id}: ${w.toFixed(2)} × ${d.toFixed(2)} × ${h.toFixed(2)} mm`;
    if(h+safety>bed.buildHeight)throw Error(`${size} exceeds build height.`);
    return {id,group,min,max,w,d,size,area:w*d,long:Math.max(w,d)};
  }).sort((a,b)=>a.group-b.group||b.area-a.area||b.long-a.long||(a.id<b.id?-1:1));
  let total=0;
  part:for(const {id,group,min,max,w,d,size} of parts){
    let checks=0;
    for(const plate of [...plates,{group,items:[] as Placement[]}]){
      if(plate.group!==group)continue;
      const placed=plate.items;
      const xs=ordered([usable.left+safety,...obstacles.map(o=>o.right+safety),...placed.map(p=>p.x+p.width+gap)]);
      const ys=ordered([usable.front+safety,...obstacles.map(o=>o.back+safety),...placed.map(p=>p.y+p.depth+gap)]);
      for(const y of ys)for(const x of xs)for(const angle of bed.rotations==='fixed'?[0]:[0,90,180,270]){
        if(++checks>20000||++total>2000000)throw Error(`${id}: candidate limit exceeded.`);
        const [width,depth]=angle%180?[d,w]:[w,d];
        if(x<usable.left+safety||y<usable.front+safety||x+width+safety>usable.left+usable.width||y+depth+safety>usable.front+usable.depth)continue;
        if(obstacles.some(o=>x<o.right+safety&&x+width+safety>o.left&&y<o.back+safety&&y+depth+safety>o.front))continue;
        if(placed.some(p=>x<p.x+p.width+gap&&x+width+gap>p.x&&y<p.y+p.depth+gap&&y+depth+gap>p.y))continue;
        if(!placed.length){if(plates.length===200)throw Error(`${id}: exceeds 200 plates.`);plates.push(plate);}
        const tx=angle===0?-min[0]:angle===90?max[1]:angle===180?max[0]:-min[1];
        const ty=angle===0?-min[1]:angle===90?-min[0]:angle===180?max[1]:max[0];
        placed.push({id,x,y,width,depth,angle,translation:[x+tx,y+ty,-min[2]]});
        continue part;
      }
    }
    throw Error(`${size} cannot fit the usable bed. Check margins, rotations and keepouts.`);
  }
  return plates;
}
