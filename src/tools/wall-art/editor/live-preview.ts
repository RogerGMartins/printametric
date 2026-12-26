/** Display-only draft in assembly mm. Precise clipping and clearance stay in CAD. */
import type {ModelResult,Part} from '../../../shared/geometry/types.ts';
import {createSurfaceField} from '../geometry/surface-fields.ts';
import {surfaceParameters,type ParametersV4} from '../model/parameters-v4.ts';
import {bandFor,type Palette} from '../model/colour.ts';
import {blockParameters,type Blocks} from '../model/blocks.ts';
import {movementAt,tipReach} from '../model/movement.ts';
import {enumerateCells,type Cell,type XY} from '../geometry/layouts/cells.ts';
import {layoutParametersV3} from '../model/validation-v3.ts';

export type DisplayModel=Pick<ModelResult,'bounds'|'revision'> & {
  parts:Pick<Part,'id'|'translation'|'mesh'|'material'>[];
};

function polygon(cell:Cell):XY[]{
  if(cell.kind==='polygon')return cell.points;
  const arc=(radius:number,start:number,end:number,n:number)=>Array.from({length:n+1},(_,i):XY=>{
    const a=start+(end-start)*i/n;return [radius*Math.cos(a),radius*Math.sin(a)];
  });
  return cell.kind==='disk'?arc(cell.radius,0,2*Math.PI,24).slice(1):
    [...arc(cell.outer,cell.start,cell.end,5),...arc(cell.inner,cell.end,cell.start,5)];
}

function inside(p:ParametersV4,x:number,y:number){
  const u=Math.abs(2*x/p.width),v=2*y/p.height;
  if(u>1||Math.abs(v)>1)return false;
  if(p.outline==='ellipse')return u*u+v*v<=1;
  if(p.outline==='hexagon')return u+.5*Math.abs(v)<=1;
  return p.outline!=='arch'||v<=0||u*u+v*v<=1;
}

export function livePreview(p:ParametersV4,palette:Palette,blocks:Blocks={}):DisplayModel|null {
  const {width,height,pitch,gap}=p;
  if(width*height/pitch**2>400)return null;
  const parts:DisplayModel['parts']=[];
  let max=0;
  try{
    const surface=surfaceParameters(p),field=createSurfaceField(surface);
    for(const cell of enumerateCells(layoutParametersV3(surface))){
      const [x,y]=cell.center;
      if(!inside(p,x,y))continue;
      if(parts.length>=400)return null;
      const key=`${cell.key}:c0:i0`,id=`wa-g4-${key}`,edit=blocks[id],q=blockParameters(p,edit);
      const mean=(edit?.family?createSurfaceField(surfaceParameters(q)):field).evaluate(x,y);
      const relief=q.minimumRelief+q.depth*mean,z=(p.plinthEnabled?p.baseThickness:0)+relief;
      max=Math.max(max,z);
      const m=movementAt(q,[x,y],key),reach=tipReach(q,m.magnitude,(pitch-gap)/2,relief).effective;
      const points=polygon(cell),n=points.length,vertices:number[]=[],faces:number[]=[];
      const steps=q.concavity===1?1:6;
      for(let j=0;j<=steps;j++){
        const t=j/steps,s=(1-gap/pitch)*(m.requestedRatio+(1-m.requestedRatio)*(1-t)**q.concavity);
        points.forEach(([a,b],i)=>{
          vertices.push((a-x)*s+t*reach*m.ux,(b-y)*s+t*reach*m.uy,z*t);
          const k=j*n+i,l=j*n+(i+1)%n;
          if(j<steps)faces.push(k,l,l+n,k,l+n,k+n);
          else if(i>=2)faces.push(0,i,i-1,j*n,k-1,k);
        });
      }
      const slot=bandFor(palette,id,mean,[x,y],width,height);
      parts.push({id,translation:[x,y,0],mesh:{positions:new Float32Array(vertices),indices:new Uint32Array(faces)},
        material:{slot,colour:edit?.colour??palette.colours[slot-1]!,label:palette.labels[slot-1]!}});
    }
  }catch{return null;}
  return parts.length?{revision:-1,parts,bounds:{min:[-width/2,-height/2,0],max:[width/2,height/2,max]}}:null;
}
