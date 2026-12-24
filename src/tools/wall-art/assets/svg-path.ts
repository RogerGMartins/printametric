/** Absolute SVG segments. Arcs use center plus two basis vectors so skew survives. */
export type Point=[number,number];
export type Curve={end:Point;controls:Point[];arc?:[number,number]};
export type Loop={start:Point;curves:Curve[]};
export type Matrix=[number,number,number,number,number,number];
export const identity:Matrix=[1,0,0,1,0,0];
export function bounded(n:number){
  if(!Number.isFinite(n)||Math.abs(n)>1e6)throw Error('Unsafe SVG coordinate.');
  return n;
}
export function transform([a,b,c,d,e,f]:Matrix,[x,y]:Point,vector=false):Point{
  return [bounded(a*x+c*y+(vector?0:e)),bounded(b*x+d*y+(vector?0:f))];
}
export function compose(m:Matrix,n:Matrix):Matrix{
  const [a,b,c,d,e,f]=n;
  const result:Matrix=[...transform(m,[a,b],true),...transform(m,[c,d],true),...transform(m,[e,f])];
  const [i,j,k,l]=result;
  if(i*l===j*k||Math.max(Math.hypot(i,j),Math.hypot(k,l))>10000)throw Error('Invalid SVG transform.');
  return result;
}
export class Budget {
  numbers=0;
  commands=0;
  tokens(text:string,path=false){
    const tokens:(string|number)[]=[];
    const pattern=/[\t\n\r ]+|,|[a-zA-Z]|[+-]?(?:\d+\.?\d*|\.\d+)(?:[Ee][+-]?\d+)?/gy;
    let comma=false;
    while(pattern.lastIndex<text.length){
      const t=pattern.exec(text)?.[0];
      if(!t)throw Error('Invalid SVG number.');
      if(!t.trim())continue;
      if(t===','){
        if(comma||typeof tokens.at(-1)!=='number')throw Error('Invalid SVG separator.');
        comma=true;continue;
      }
      if(/^[a-zA-Z]/.test(t)){
        if(comma||!path||!/[mlhvcsqtaz]/i.test(t))throw Error('Unsupported SVG command.');
        tokens.push(t);
      }else{
        if(++this.numbers>100000)throw Error('SVG numeric limit exceeded.');
        tokens.push(bounded(Number(t)));
      }
      comma=false;
    }
    if(comma)throw Error('Trailing SVG separator.');
    return tokens;
  }
  list(text:string){return this.tokens(text) as number[];}
}

function arc(start:Point,end:Point,rx:number,ry:number,angle:number,large:number,sweep:number):Curve{
  if(rx<0||ry<0||![0,1].includes(large)||![0,1].includes(sweep))throw Error('Invalid SVG arc.');
  if(!rx||!ry)return {controls:[],end};
  const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180);
  const dx=(start[0]-end[0])/2,dy=(start[1]-end[1])/2;
  const x=(c*dx+s*dy)/rx,y=(c*dy-s*dx)/ry;
  const r=Math.hypot(x,y);
  if(!r)throw Error('Ambiguous SVG arc.');
  const scale=Math.max(1,r),k=(large===sweep?-1:1)*Math.sqrt(Math.max(0,1-r*r))/r;
  const u=k*y,v=-k*x;
  const center:Point=[(start[0]+end[0])/2+c*rx*u-s*ry*v,(start[1]+end[1])/2+s*rx*u+c*ry*v];
  const from=Math.atan2(y-v,x-u),to=Math.atan2(-y-v,-x-u);
  let delta=to-from;
  if(sweep&&delta<0)delta+=2*Math.PI;
  if(!sweep&&delta>0)delta-=2*Math.PI;
  return {end,controls:[center,[rx*c*scale,rx*s*scale],[-ry*s*scale,ry*c*scale]],arc:[from,delta]};
}

export function pathLoops(text:string,m:Matrix,budget:Budget){
  const tokens=budget.tokens(text,true),loops:Loop[]=[];
  let i=0,cmd='',previous='',current:Point=[0,0],start:Point=[0,0],last:Point=[0,0];
  let curves:Curve[]|undefined;
  function read(){const n=tokens[i++];if(typeof n!=='number')throw Error('Missing SVG coordinate.');return n;}
  while(i<tokens.length){
    if(++budget.commands>20000)throw Error('SVG command limit exceeded.');
    if(typeof tokens[i]==='string')cmd=tokens[i++] as string;
    const op=cmd.toUpperCase(),relative=op!==cmd;
    const x=relative?current[0]:0,y=relative?current[1]:0;
    const point=():Point=>[bounded(read()+x),bounded(read()+y)];
    if(op==='M'){
      if(curves)throw Error('Open SVG path.');
      current=start=point();curves=[];cmd=relative?'l':'L';
    }else if(!curves||!op)throw Error('Expected SVG move.');
    else if(op==='Z'){
      if(!curves.length||loops.length>=256)throw Error('Invalid SVG ring count.');
      loops.push({start:transform(m,start),curves});
      curves=undefined;current=start;cmd='';
    }else{
      const controls:Point[]=[];
      if(op==='S'||op==='T')controls.push((op==='S'?'CS':'QT').includes(previous)?[2*current[0]-last[0],2*current[1]-last[1]]:current);
      if(op==='C'||op==='Q')controls.push(point());
      if(op==='C'||op==='S')controls.push(point());
      last=controls.at(-1)??current;
      const segment:Curve=op==='A'?readArc():{controls,end:op==='H'?[bounded(x+read()),current[1]]:op==='V'?[current[0],bounded(y+read())]:point()};
      function readArc(){const rx=read(),ry=read(),angle=read(),large=read(),sweep=read();return arc(current,point(),rx,ry,angle,large,sweep);}
      current=segment.end;
      curves.push({...segment,end:transform(m,current),controls:segment.controls.map((p,j)=>transform(m,p,!!segment.arc&&j>0))});
    }
    previous=op;
  }
  if(curves||!loops.length)throw Error('Expected closed SVG path.');
  return loops;
}
