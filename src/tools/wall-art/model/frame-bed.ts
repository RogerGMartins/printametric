/** Bed coordinates in mm from the front left. Keepouts extend through all Z. */
import {exactObject} from './validation.ts';
import {DesignError} from './budget.ts';

export type XY=[number,number];
export const defaultBed={bedWidth:256,bedDepth:256,buildHeight:256,margin:5,perEdgeMargins:false,
  left:5,right:5,front:5,back:5,rotations:'quarter-turns' as 'fixed'|'quarter-turns',keepouts:[] as XY[][]};
export type Bed=typeof defaultBed;

export function dimension(n:unknown,min:number,max:number,step:number,name:string){
  if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max||Math.abs(n/step-Math.round(n/step))>1e-8)
    throw new DesignError('RANGE',`Set ${name} between ${min} and ${max} in steps of ${step}.`,name);
}
export function usableBed(b:Bed){
  const {left,right,front,back}=b.perEdgeMargins?b:{left:b.margin,right:b.margin,front:b.margin,back:b.margin};
  return {left,front,width:b.bedWidth-left-right,depth:b.bedDepth-front-back};
}
function cross(a:XY,b:XY,c:XY){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function intersects(a:XY,b:XY,c:XY,d:XY){
  for(const i of [0,1] as const)if(Math.max(a[i],b[i])<Math.min(c[i],d[i])||Math.max(c[i],d[i])<Math.min(a[i],b[i]))return false;
  return cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0;
}
function inside(p:XY,r:XY[]){
  let hit=false;
  for(let i=0;i<r.length;i++){
    const a=r[i]!,b=r[(i+1)%r.length]!;
    if((a[1]>p[1])!==(b[1]>p[1])&&cross(a,b,p)/(b[1]-a[1])>0)hit=!hit;
  }
  return hit;
}
export function overlap(a:XY[],b:XY[]){
  return inside(a[0]!,b)||inside(b[0]!,a)||a.some((p,i)=>b.some((q,j)=>intersects(p,a[(i+1)%a.length]!,q,b[(j+1)%b.length]!)));
}
export function validateBed(value:unknown):Bed{
  const b=exactObject(value,Object.keys(defaultBed)) as Bed;
  for(const key of ['bedWidth','bedDepth','buildHeight'] as const)dimension(b[key],key==='buildHeight'?20:80,1000,1,key);
  for(const key of ['margin','left','right','front','back'] as const)dimension(b[key],0,50,.5,key);
  const {width,depth}=usableBed(b);
  if(typeof b.perEdgeMargins!=='boolean'||!['fixed','quarter-turns'].includes(b.rotations)||width<=0||depth<=0)
    throw new DesignError('BED','Check margins and allowed rotations.');
  const invalid=()=>new DesignError('BED','Use simple counterclockwise keepouts inside the bed without overlaps.');
  if(!Array.isArray(b.keepouts)||b.keepouts.length>32)throw invalid();
  let count=0;
  for(const [k,r] of b.keepouts.entries()){
    if(!Array.isArray(r)||r.length<3||r.length>128||(count+=r.length)>2048)throw invalid();
    for(const p of r)if(!Array.isArray(p)||p.length!==2||!Number.isFinite(p[0])||!Number.isFinite(p[1])||
      p[0]<0||p[1]<0||p[0]>b.bedWidth||p[1]>b.bedDepth)throw invalid();
    let area=0;
    for(const [i,p] of r.entries()){
      const q=r[(i+1)%r.length]!,s=r[(i+2)%r.length]!;
      if((q[0]===p[0]&&q[1]===p[1])||(cross(p,q,s)===0&&(p[0]-q[0])*(s[0]-q[0])+(p[1]-q[1])*(s[1]-q[1])>0))throw invalid();
      area+=cross([0,0],p,q);
      for(let j=i+2;j<r.length;j++)if((i||j!==r.length-1)&&intersects(p,q,r[j]!,r[(j+1)%r.length]!))throw invalid();
    }
    if(area<=0||b.keepouts.slice(0,k).some(other=>overlap(r,other)))throw invalid();
  }
  return structuredClone(b);
}
