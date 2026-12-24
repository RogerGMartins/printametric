/** Source-space curves and assembly-up, unit-square rings. No XML survives import. */
import type {Shape} from './svg.ts';
import type {Curve,Point} from './svg-path.ts';
import {exactObject} from '../model/validation.ts';
import {assetId} from './image.ts';

function evaluate(start:Point,c:Curve,t:number):Point{
  if(t===1)return c.end;
  if(c.arc){
    const a=c.arc[0]+t*c.arc[1];
    return [0,1].map(i=>c.controls[0]![i]!+Math.cos(a)*c.controls[1]![i]!+Math.sin(a)*c.controls[2]![i]!) as Point;
  }
  const p=[start,...c.controls,c.end];
  for(let n=p.length-1;n>0;n--)for(let i=0;i<n;i++){
    const a=p[i]!,b=p[i+1]!;
    p[i]=[a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t];
  }
  return p[0]!;
}

// Maximum chord error is bounded by max |P''| / (8 * subdivisions²).
function curvature(start:Point,c:Curve){
  if(c.arc)return c.arc[1]**2*(Math.hypot(...c.controls[1]!)+Math.hypot(...c.controls[2]!));
  const p=[start,...c.controls,c.end],n=p.length-1;
  return n*(n-1)*Math.max(0,...c.controls.map(([x,y],i)=>Math.hypot(p[i]![0]-2*x+p[i+2]![0],p[i]![1]-2*y+p[i+2]![1])));
}

const cross=(a:Point,b:Point,c:Point)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function inside([x,y]:Point,points:Point[]){
  let hit=false;
  for(let i=0;i<points.length;i++){
    const [a,b]=points[i]!,[c,d]=points[(i+1)%points.length]!;
    if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b))hit=!hit;
  }
  return hit;
}

function topology(loops:{shape:Shape;points:Point[]}[]){
  const edges=loops.flatMap(({points})=>points.map((a,i)=>({a,b:points[(i+1)%points.length]!})));
  // At most 2500 edges, so fewer than 3.13 million comparisons.
  for(const [i,{a,b}] of edges.entries()){
    if(a[0]===b[0]&&a[1]===b[1])throw Error('Repeated SVG vertex.');
    for(let j=0;j<i;j++){
      const {a:c,b:d}=edges[j]!;
      if(b===c||d===a){
        const [p,q,r]=b===c?[a,b,d]:[c,d,b];
        if(!cross(p,q,r)&&(q[0]-p[0])*(r[0]-q[0])+(q[1]-p[1])*(r[1]-q[1])<0)throw Error('Overlapping SVG edges.');
        continue;
      }
      if(Math.max(a[0],b[0])<Math.min(c[0],d[0])||Math.max(c[0],d[0])<Math.min(a[0],b[0])||
        Math.max(a[1],b[1])<Math.min(c[1],d[1])||Math.max(c[1],d[1])<Math.min(a[1],b[1]))continue;
      if(cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0)throw Error('Touching or crossing SVG rings.');
    }
  }
  const all=loops.map(({shape,points})=>{
    const area=points.reduce((s,p,i)=>s+cross(points[0]!,p,points[(i+1)%points.length]!),0);
    if(!area)throw Error('Zero area SVG ring.');
    return {shape,points,area,top:Math.max(...points.map(p=>p[1])),left:Math.min(...points.map(p=>p[0])),hole:false};
  });
  const visible=all.filter(loop=>{
    const winding=new Map<Shape,number>();
    function add({shape,area}:typeof loop){
      const w=winding.get(shape)??0;
      const next=shape.evenodd?1-w:w+Math.sign(area);
      if(next)winding.set(shape,next);else winding.delete(shape);
    }
    for(const other of all)if(loop!==other&&inside(loop.points[0]!,other.points))add(other);
    loop.hole=winding.size>0;
    add(loop);
    return loop.hole!==(winding.size>0);
  }).sort((a,b)=>b.top-a.top||a.left-b.left||Math.abs(b.area)-Math.abs(a.area));
  return visible.map(({points,hole,area})=>{
    let parent:number|null=null;
    if(hole){
      visible.forEach((r,i)=>{
        if(!r.hole&&inside(points[0]!,r.points)&&(parent===null||Math.abs(r.area)<Math.abs(visible[parent]!.area)))parent=i;
      });
      if(parent===null)throw Error('Uncontained SVG hole.');
    }
    return {parent,points:hole===(area>0)?points.slice().reverse():points};
  });
}

export function outline(shapes:Shape[],width:number,height:number,fit:'contain'|'stretch'){
  if(!Number.isFinite(width+height)||width<=0||height<=0)throw Error('Invalid outline dimensions.');
  let segments=0;
  function flatten(error:number){
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    const loops=shapes.flatMap(shape=>shape.loops.map(loop=>{
      const points=[loop.start];
      let start=loop.start;
      for(const c of loop.curves){
        const n=error===Infinity?(c.controls.length?4:1):Math.max(1,Math.ceil(Math.sqrt(curvature(start,c)/(8*error))));
        segments+=n;
        if(!Number.isFinite(segments)||segments>50000)throw Error('SVG flattening budget exceeded.');
        for(let i=1;i<=n;i++)points.push(evaluate(start,c,i/n));
        start=c.end;
      }
      if(start[0]===loop.start[0]&&start[1]===loop.start[1])points.pop();
      for(const [x,y] of points){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
      return {shape,points};
    }));
    const w=right-left,h=bottom-top;
    if(!(w>0&&h>0))throw Error('Empty SVG extent.');
    return {loops,left,bottom,w,h,scale:fit==='contain'?Math.min(width/w,height/h):Math.max(width/w,height/h)};
  }
  const rough=flatten(Infinity);
  const error=.025/rough.scale;
  const {loops,left,bottom,w,h,scale}=flatten(error);
  if(scale*error>.05||loops.some(l=>l.points.length<3)||loops.reduce((n,l)=>n+l.points.length,0)>2500)throw Error('SVG vertex or deviation limit exceeded.');
  for(const loop of loops)loop.points=loop.points.map(([x,y])=>[(x-left)/w,(bottom-y)/h]);
  return {kind:'outline' as const,version:1 as const,aspect:w/h,shapes,rings:topology(loops)};
}

export type OutlineAsset=ReturnType<typeof outline>;
export function validateOutline(value:unknown,id:string,panel:{width:number;height:number},fit:'contain'|'stretch'){
  const data=exactObject(value,['kind','version','aspect','shapes','rings']);
  function list(v:unknown,max:number,min=1):unknown[]{
    if(!Array.isArray(v)||v.length<min||v.length>max)throw Error('Invalid SVG list length.');
    return v;
  }
  function point(v:unknown):Point{
    const pair=list(v,2,2);
    if(!pair.every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1e6))throw Error('Invalid SVG point.');
    return pair as Point;
  }
  let loops=0,commands=0;
  const shapes=list(data.shapes,256).map(s=>{
    const shape=exactObject(s,['evenodd','loops']);
    if(typeof shape.evenodd!=='boolean')throw Error('Invalid SVG fill.');
    return {evenodd:shape.evenodd,loops:list(shape.loops,256).map(l=>{
      if(++loops>256)throw Error('SVG ring limit exceeded.');
      const loop=exactObject(l,['start','curves']);
      const start=point(loop.start);
      let previous=start;
      commands+=2;
      return {start,curves:list(loop.curves,20000).map(v=>{
        if(++commands>20000)throw Error('SVG command limit exceeded.');
        const arc=!!v&&typeof v==='object'&&Object.hasOwn(v,'arc');
        const c=exactObject(v,arc?['end','controls','arc']:['controls','end']);
        const end=point(c.end),controls=list(c.controls,arc?3:2,arc?3:0).map(point);
        if(!arc){previous=end;return {controls,end};}
        const angles=point(c.arc);
        const [center,u,w]=controls as [Point,Point,Point];
        if(!angles[1]||Math.abs(angles[0])>Math.PI||Math.abs(angles[1])>2*Math.PI||u[0]*w[1]===u[1]*w[0])throw Error('Invalid SVG arc.');
        for(const [t,p] of [previous,end].entries()){
          const a=angles[0]+t*angles[1];
          for(const k of [0,1] as const)if(Math.abs(center[k]+u[k]*Math.cos(a)+w[k]*Math.sin(a)-p[k])>1e-8)throw Error('Disconnected SVG arc.');
        }
        previous=end;
        return {end,controls,arc:angles};
      })};
    })};
  });
  const rebuilt=outline(shapes,panel.width,panel.height,fit);
  if(data.kind!=='outline'||data.version!==1||data.aspect!==rebuilt.aspect||assetId(rebuilt)!==id||JSON.stringify(data.rings)!==JSON.stringify(rebuilt.rings))throw Error('Inconsistent SVG outline.');
  return rebuilt;
}
