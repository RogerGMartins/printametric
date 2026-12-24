/** Convert local artwork to bed coordinates without modifying the assembly. */
import type {Part,Vector3} from '../../../shared/geometry/types.ts';
import type {LayoutSnapshot} from '../geometry/batch-protocol.ts';
import type {Item,Placement,Plate} from './packing.ts';

export function envelopes(layout:LayoutSnapshot):Item[]{
  const colours=new Map(layout.result.parts.map(p=>[p.id,p.material?.slot??0]));
  return layout.parts.map(({part,assemblyBounds})=>{
    const {id,bounds,translation}=part;
    const min=bounds.min.map((v,i)=>Math.min(v,assemblyBounds.min[i]!-translation[i]!)) as Vector3;
    const max=bounds.max.map((v,i)=>Math.max(v,assemblyBounds.max[i]!-translation[i]!)) as Vector3;
    // CAD bounding boxes include modelling tolerance below the flat base.
    min[2]=bounds.min[2];
    return {id,group:colours.get(id)!,bounds:{min,max}};
  });
}

export function onBed(part:Part,p:Placement):Part{
  const {angle,translation}=p;
  if(![0,90,180,270].includes(angle)||part.id!==p.id)throw Error('Invalid plate placement.');
  const positions=part.mesh.positions.slice();
  const min:Vector3=[Infinity,Infinity,Infinity],max:Vector3=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<positions.length;i+=3){
    let x=positions[i]!,y=positions[i+1]!;
    for(let a=0;a<angle;a+=90)[x,y]=[-y,x];
    positions[i]=x;positions[i+1]=y;
    for(let j=0;j<3;j++){
      min[j]=Math.min(min[j]!,positions[i+j]!);max[j]=Math.max(max[j]!,positions[i+j]!);
    }
  }
  if(![...min,...max,...translation].every(Number.isFinite)||min[0]+translation[0]<p.x-1e-7||min[1]+translation[1]<p.y-1e-7||
    max[0]+translation[0]>p.x+p.width+1e-7||max[1]+translation[1]>p.y+p.depth+1e-7||Math.abs(min[2]+translation[2])>1e-7)
    throw Error(`${part.id} falls outside its print envelope.`);
  return {...part,bounds:{min,max},translation,mesh:{positions,indices:part.mesh.indices}};
}

export function plateSnapshot(layout:LayoutSnapshot,plate:Plate):LayoutSnapshot{
  const originals=new Map(layout.parts.map(a=>[a.part.id,a]));
  const coloured=new Map(layout.result.parts.map(p=>[p.id,p]));
  const parts=plate.items.map(p=>({...originals.get(p.id)!,part:onBed(coloured.get(p.id)!,p),printAngle:p.angle}));
  return {...layout,parts,result:{...layout.result,parts:parts.map(a=>a.part)}};
}
