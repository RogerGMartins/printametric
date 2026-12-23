/** Assembly mm. Rotate about the tile bounds centre, then move to the bed centre. */
import {makeBox,type Shape3D} from 'replicad';
import type {Kernel} from '../../../shared/geometry/kernel.ts';
import {DesignError} from '../model/budget.ts';
import {overlap,usableBed,type Bed} from '../model/frame-bed.ts';
import type {pocketBacking} from './frame-native.ts';
import {nativeBoolean} from './native-operations.ts';
import {surfaceErrorLedger} from './surface-error-ledger.ts';
import {measureBoundaryVolume} from './surface-mesh.ts';

export function* divisions(width:number,depth:number,bed:Bed){
  const usable=usableBed(bed),nx=Math.ceil(width/usable.width),ny=Math.ceil(depth/usable.depth);
  if(nx*ny>256)throw new DesignError('BED','Frame needs more than 256 grid cells. Increase the usable bed.');
  const shifts=[0,.05,-.05];
  for(let extra=0;extra<=4;extra++)for(let y=0;y<=2;y++){
    if(extra-y<0||extra-y>2)continue;
    const rows=ny+y,cols=nx+extra-y;
    if(rows*cols>256)continue;
    for(const sx of cols===1?[0]:shifts)for(const sy of rows===1?[0]:shifts)yield {rows,cols,sx,sy};
  }
}

function bounds(solid:Shape3D){
  const box=solid.boundingBox;
  try{return box.bounds;}finally{box.delete();}
}
function placement(solid:Shape3D,bed:Bed){
  const [[x,y,z],[u,v,w]]=bounds(solid),usable=usableBed(bed);
  const cx=usable.left+usable.width/2,cy=usable.front+usable.depth/2;
  if(w-z+.01>bed.buildHeight)return;
  // Conservative envelope includes bosses and overhangs even above a keepout.
  for(const angle of bed.rotations==='fixed'?[0]:[0,90,180,270]){
    const a=(angle%180?v-y:u-x)/2+.01,b=(angle%180?u-x:v-y)/2+.01;
    if(2*a>usable.width||2*b>usable.depth)continue;
    if(!bed.keepouts.some(r=>overlap(r,[[cx-a,cy-b],[cx+a,cy-b],[cx+a,cy+b],[cx-a,cy+b]])))
      return {angle,origin:[(x+u)/2,(y+v)/2,z],target:[cx,cy,0]};
  }
}
const id=(r:number,c:number)=>`frame-r${r}-c${c}`;
export function tileFrame(kernel:Kernel,frame:ReturnType<typeof pocketBacking>,bed:Bed,charge:()=>void,split=false){
  const [[x,y,z],[u,v,w]]=bounds(frame.solid);
  surfaceErrorLedger(kernel,frame,1);
  const volume=measureBoundaryVolume(frame.solid).nativeVolume;
  let conflict='Check bed dimensions, keepouts and build height.',attempts=0;
  for(const grid of divisions(u-x,v-y,bed)){
    charge();attempts++;
    const {rows,cols,sx,sy}=grid;
    if(split&&cols<2)continue;
    const xs=Array.from({length:cols-1},(_,i)=>x+(i+1+sx)*(u-x)/cols);
    const ys=Array.from({length:rows-1},(_,i)=>v-(i+1-sy)*(v-y)/rows);
    const hole=frame.centers.findIndex(([a,b])=>xs.some(t=>Math.abs(t-a)<=frame.radius+.01)||ys.some(t=>Math.abs(t-b)<=frame.radius+.01));
    if(hole>=0){conflict=`Seam conflicts with seat ${hole+1}.`;continue;}
    const tiles:{id:string;solid:Shape3D;print:NonNullable<ReturnType<typeof placement>>;neighbors:string[]}[]=[];
    let accepted=false,total=0,failed=false;
    try{
      cells:for(let r=1;r<=rows;r++)for(let c=1;c<=cols;c++){
        charge();
        const box=makeBox([xs[c-2]??x-1,ys[r-1]??y-1,z-1],[xs[c-1]??u+1,ys[r-2]??v+1,w+1]);
        try{
          const clip=nativeBoolean(kernel,'common',frame.solid,box);
          try{
            const parts=clip.solids;
            try{
              if(!parts.length)continue;
              const part=parts[0]!,print=placement(part,bed);
              if(parts.length!==1||!print){failed=true;conflict=`${id(r,c)} is disconnected or does not fit the usable bed.`;break cells;}
              surfaceErrorLedger(kernel,{solid:part},1);
              total+=measureBoundaryVolume(part).nativeVolume;
              tiles.push({id:id(r,c),solid:part.clone(),print,neighbors:[id(r-1,c),id(r,c+1),id(r+1,c),id(r,c-1)]});
            }finally{for(const part of parts)part.delete();}
          }finally{clip.delete();}
        }finally{box.delete();}
      }
      if(failed||!tiles.length||!(Math.abs(total-volume)<=1e-7*volume))continue;
      const ids=new Set(tiles.map(t=>t.id));
      for(const tile of tiles)tile.neighbors=tile.neighbors.filter(n=>ids.has(n));
      accepted=true;
      return {tiles,grid,attempts};
    }finally{if(!accepted)for(const tile of tiles)tile.solid.delete();}
  }
  throw new DesignError('BED',`No fit in ${attempts} frame grids. ${conflict}`);
}
