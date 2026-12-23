/** Rim stations in assembly mm. Sample only for placement; check the native boundaries. */
import {draw,makeCylinder,makeVertex,measureDistanceBetween,type Face,type AnyShape} from 'replicad';
import type {Kernel} from '../../../shared/geometry/kernel.ts';
import {DesignError} from '../model/budget.ts';
import {bossHeight,seatDepth,type Frame} from '../model/frame.ts';
import type {XY} from '../model/frame-bed.ts';
import {assemblyDrawing} from './layouts/clip.ts';
import {nativeBoolean,nativeTranslate} from './native-operations.ts';
import type {OwnNative} from './native-resources.ts';

function stations(face:Face,own:OwnNative){
  const path=own(assemblyDrawing(face).blueprint).curves.flatMap(curve=>{
    const count=curve.geomType==='LINE'?1:2048;
    return Array.from({length:count},(_,i)=>curve.value(curve.firstParameter+(curve.lastParameter-curve.firstParameter)*i/count));
  });
  let start=0,area=0;
  for(const [i,[x,y]] of path.entries()){
    const [u,v]=path[(i+1)%path.length]!,[a,b]=path[start]!;
    if(y<b-1e-7||(Math.abs(y-b)<1e-7&&x<a))start=i;
    area+=x*v-y*u;
  }
  const points=Array.from({length:path.length+1},(_,i)=>path[(start+path.length+Math.sign(area)*i)%path.length]!);
  let length=0;
  const distances=points.map(([x,y],i)=>{
    const [u,v]=points[Math.max(0,i-1)]!;
    return length+=Math.hypot(x-u,y-v);
  });
  function at(s:number):XY{
    const d=(s%length+length)%length;
    const i=distances.findIndex(n=>n>d);
    const [x,y]=points[i-1]!,[u,v]=points[i]!;
    const t=(d-distances[i-1]!)/(distances[i]!-distances[i-1]!);
    return [x+t*(u-x),y+t*(v-y)];
  }
  return {length,at};
}

export function cutSeats(kernel:Kernel,body:AnyShape,f:Frame,inner:Face,mid:Face,outer:Face,own:OwnNative,charge:()=>void){
  const h=f.hardware!,rim=stations(mid,own),centers:XY[]=[];
  const head=h.headDiameter/2,hole=h.throughDiameter/2,radius=head+h.holeEdgeLigament;
  const edge=own(outer.clone().outerWire());
  let probes=0;
  for(let i=0;i<h.requestedHoleCount;i++){
    const s=i*rim.length/h.requestedHoleCount;
    for(let j=0;j*2<rim.length&&probes<2048;j++,probes++){
      charge();
      const [x,y]=rim.at(s+Math.ceil(j/2)*2*(j%2?1:-1));
      if(centers.some(([u,v])=>Math.hypot(x-u,y-v)<=2*radius))continue;
      const v=makeVertex([x,y,0]);
      try{
        if(measureDistanceBetween(v,outer)>1e-7||measureDistanceBetween(v,inner)<radius-1e-7||
          measureDistanceBetween(v,edge)<radius-1e-7)continue;
        centers.push([x,y]);probes++;break;
      }finally{v.delete();}
    }
    if(centers.length<=i)throw new DesignError('FRAME',`Hole ${i+1} near ${rim.at(s).map(n=>n.toFixed(1)).join(', ')} mm lacks edge clearance. Increase border width.`);
  }
  const boss=bossHeight(h,f.plateThickness),base=f.ribHeight+f.extraBorderHeight,top=base+boss;
  if(boss>1e-7)body=own(nativeBoolean(kernel,'fuse',body,centers.map(([x,y])=>own(makeCylinder(radius,boss+.1,[x,y,base-.1])))));
  const bottom=top-seatDepth(h);
  let profile=draw([0,-f.plateThickness-1]).hLine(hole).lineTo([hole,bottom]);
  if(h.headSeat==='counterbore')profile=profile.lineTo([head,bottom]);
  const tool=own(profile.lineTo([head,top]).vLine(1).hLine(-head).close().sketchOnPlane('XZ').revolve());
  const solid=nativeBoolean(kernel,'cut',body,centers.map(([x,y])=>own(nativeTranslate(kernel,tool,x,y,0))));
  return {solid,centers,radius,boss};
}
