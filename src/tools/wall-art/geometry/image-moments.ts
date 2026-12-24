/** Integrate signed contour fans in assembly mm. Within one pixel interval the
 * field is bilinear, so degree-three quadrature also gives its first moments. */
import type {imageSampler} from '../assets/image.ts';
import type {ContourMoments,ContourSpan} from './surface-contour-moments.ts';
import type {XY} from './layouts/cells.ts';

export type ImageField=ReturnType<typeof imageSampler>;
function* strips(points:XY[],axis:0|1,cuts:number[]){
  const values=points.map(p=>p[axis]),min=Math.min(...values),max=Math.max(...values);
  for(const cut of cuts){
    if(cut<=min)continue;
    if(cut>=max)break;
    const low:XY[]=[],high:XY[]=[];
    let a=points.at(-1)!;
    for(const b of points){
      if((a[axis]-cut)*(b[axis]-cut)<0){
        const t=(cut-a[axis])/(b[axis]-a[axis]);
        const p:XY=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
        p[axis]=cut;low.push(p);high.push(p);
      }
      if(b[axis]<=cut)low.push(b);
      if(b[axis]>=cut)high.push(b);
      a=b;
    }
    yield low;points=high;
  }
  yield points;
}

export function imageMoments(field:ImageField,spans:ContourSpan[],anchor:XY,base:ContourMoments,charge?:(count:number)=>void){
  let area=0,mean=0,uMean=0,vMean=0,r=0,g=0,b=0,alpha=0,evaluations=base.evaluations;
  for(const span of spans){
    if(span.points.length!==2)throw Error('Use straight cell edges for image sampling.');
    for(const column of strips([anchor,[...span.points[0]!],[...span.points[1]!]],0,field.xs)){
      for(const poly of strips(column,1,field.ys))for(let i=2;i<poly.length;i++){
        const a=poly[0]!,p=poly[i-1]!,q=poly[i]!;
        const weight=span.direction*((p[0]-a[0])*(q[1]-a[1])-(q[0]-a[0])*(p[1]-a[1]))/2;
        if(!weight)continue;
        area+=weight;evaluations+=4;
        if(evaluations>65536)throw Error('Image integration exceeded the part sampling limit. Reduce pitch.');
        charge?.(4);
        for(const [u,v,k] of [[1/3,1/3,-27/48],[.6,.2,25/48],[.2,.6,25/48],[.2,.2,25/48]] as const){
          const x=a[0]+u*(p[0]-a[0])+v*(q[0]-a[0]),y=a[1]+u*(p[1]-a[1])+v*(q[1]-a[1]);
          const s=field(x,y),w=weight*k,z=w*s.height;
          mean+=z;uMean+=z*(x-anchor[0])/base.scale;vMean+=z*(y-anchor[1])/base.scale;
          r+=w*s.r;g+=w*s.g;b+=w*s.b;alpha+=w*s.alpha;
        }
      }
    }
  }
  if(!Number.isFinite(area)||Math.abs(Math.abs(area)-base.area)>1e-6)throw Error('Image sampling disagrees with native area.');
  return {...base,evaluations,imageMean:{r:r/area,g:g/area,b:b/area,alpha:alpha/area},
    ...(field.relief?{mean:Math.min(1,Math.max(0,mean/area)),uMean:uMean/area,vMean:vMean/area,error:base.error+1e-10}:{})};
}
