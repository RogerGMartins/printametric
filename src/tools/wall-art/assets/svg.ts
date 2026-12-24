/** Inert SVG subset. Input never reaches a DOM, stylesheet or URL resolver. */
import {Budget,compose,identity,pathLoops,type Loop,type Matrix} from './svg-path.ts';

export type Shape={evenodd:boolean;loops:Loop[]};
type Group={tag:string;matrix:Matrix;evenodd:boolean};
const fields:Record<string,string[]>={
  svg:['viewBox','width','height','xmlns'],g:[],path:['d'],polygon:['points'],
  rect:['x','y','width','height','rx','ry'],circle:['cx','cy','r'],ellipse:['cx','cy','rx','ry'],
};
function matrices(text:string,parent:Matrix,budget:Budget){
  const pattern=/\s*(translate|scale|rotate|matrix)\s*\(([^()]*)\)\s*,?\s*/gy;
  let m=parent;
  while(pattern.lastIndex<text.length){
    const match=pattern.exec(text);
    if(!match)throw Error('Unsupported SVG transform.');
    const args=budget.list(match[2]!);
    const [a=0,b=0,c=0]=args;
    if(match[1]==='matrix'&&args.length===6)m=compose(m,args as Matrix);
    else if(match[1]==='translate'&&[1,2].includes(args.length))m=compose(m,[1,0,0,1,a,b]);
    else if(match[1]==='scale'&&[1,2].includes(args.length))m=compose(m,[a,0,0,args[1]??a,0,0]);
    else if(match[1]==='rotate'&&[1,3].includes(args.length)){
      const s=Math.sin(a*Math.PI/180),t=Math.cos(a*Math.PI/180);
      m=compose(m,[t,s,-s,t,b-b*t+c*s,c-b*s-c*t]);
    }else throw Error('Invalid SVG transform.');
  }
  return m;
}

function geometry(tag:string,attrs:Record<string,string>,budget:Budget){
  function value(name:string,fallback?:number){
    const raw=attrs[name];
    if(raw===undefined&&fallback!==undefined)return fallback;
    const numbers=budget.list(raw?.trim().replace(/px$/,'')??'');
    if(numbers.length!==1)throw Error('Expected SVG length in pixels.');
    return numbers[0]!;
  }
  if(tag==='svg'){
    if(attrs.viewBox!==undefined){
      const box=budget.list(attrs.viewBox);
      if(box.length!==4||box[2]!<=0||box[3]!<=0)throw Error('Invalid SVG viewBox.');
    }
    for(const key of ['width','height'])if((!attrs.viewBox||attrs[key]!==undefined)&&value(key)<=0)throw Error('Invalid SVG viewport.');
    return '';
  }
  if(tag==='g')return '';
  if(tag==='path')return attrs.d??'';
  if(tag==='polygon'){
    const points=budget.list(attrs.points??'');
    if(points.length<6||points.length%2)throw Error('Invalid polygon.');
    return `M${points.join(' ')}Z`;
  }
  if(tag==='rect'){
    const x=value('x',0),y=value('y',0),w=value('width'),h=value('height');
    const a=value('rx',attrs.ry===undefined?0:value('ry')),b=value('ry',a);
    if(w<=0||h<=0||a<0||b<0)throw Error('Invalid rectangle.');
    if(!a||!b)return `M${x} ${y}h${w}v${h}H${x}Z`;
    const rx=Math.min(w/2,a),ry=Math.min(h/2,b),arc=`A${rx} ${ry} 0 0 1 `;
    return `M${x+rx} ${y}H${x+w-rx}${arc}${x+w} ${y+ry}V${y+h-ry}${arc}${x+w-rx} ${y+h}H${x+rx}${arc}${x} ${y+h-ry}V${y+ry}${arc}${x+rx} ${y}Z`;
  }
  const x=value('cx',0),y=value('cy',0),rx=value(tag==='circle'?'r':'rx'),ry=tag==='circle'?rx:value('ry');
  if(rx<=0||ry<=0)throw Error('Invalid SVG radius.');
  const arc=`A${rx} ${ry} 0 0 1 `;
  return `M${x-rx} ${y}${arc}${x+rx} ${y}${arc}${x-rx} ${y}Z`;
}

export function parseSVG(bytes:Uint8Array){
  if(bytes.length>2*1024**2)throw Error('SVG exceeds 2 MiB.');
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/^<\?xml\s+version=["']1\.0["'](?:\s+encoding=["']UTF-8["'])?\s*\?>/i,'').trim();
  if(/[&\x00-\x08\x0b\x0c\x0e-\x1f]|<!|<\?/.test(text))throw Error('Unsupported SVG declaration or entity.');
  const tags=/<(\/?)([a-zA-Z]+)([^<>]*)>\s*/gy;
  const attribute=/\s+([a-zA-Z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gy;
  const stack:Group[]=[],shapes:Shape[]=[],budget=new Budget();
  let elements=0,rings=0;
  while(tags.lastIndex<text.length){
    const match=tags.exec(text);
    if(!match)throw Error('Unsupported SVG text or markup.');
    const tag=match[2]!,tail=match[3]!;
    if(match[1]){
      if(tail.trim()||stack.pop()?.tag!==tag)throw Error('Mismatched SVG closing tag.');
      continue;
    }
    const parent=stack.at(-1);
    if(!Object.hasOwn(fields,tag)||(!elements)!==(tag==='svg')||(elements&&parent?.tag!=='svg'&&parent?.tag!=='g'))throw Error('Unsupported SVG element.');
    if(++elements>10000||stack.length>=16)throw Error('SVG element or depth limit exceeded.');
    const attrs:Record<string,string>=Object.create(null),raw=tail.replace(/\/$/,'').trimEnd();
    attribute.lastIndex=0;
    while(attribute.lastIndex<raw.length){
      const entry=attribute.exec(raw);
      if(!entry)throw Error('Invalid SVG attribute.');
      const key=entry[1]!,value=entry[2]??entry[3]!;
      if(key in attrs||(!fields[tag]!.includes(key)&&!['transform','id','fill','stroke','fill-rule'].includes(key)))throw Error('Unsupported SVG attribute.');
      attrs[key]=value;
    }
    if(attrs.xmlns!==undefined&&attrs.xmlns!=='http://www.w3.org/2000/svg')throw Error('Unsupported SVG namespace.');
    if(attrs.stroke!==undefined&&attrs.stroke!=='none')throw Error('Unsupported SVG stroke.');
    if(attrs.fill!==undefined&&(!/^(?:#[a-f\d]{3,4}|#[a-f\d]{6}|#[a-f\d]{8}|[a-z]+)$/i.test(attrs.fill)||/^(none|transparent)$/i.test(attrs.fill)))throw Error('Unsupported SVG fill.');
    const rule=attrs['fill-rule'];
    if(rule!==undefined&&rule!=='nonzero'&&rule!=='evenodd')throw Error('Invalid SVG fill rule.');
    const evenodd=rule===undefined?parent?.evenodd??false:rule==='evenodd';
    const matrix=matrices(attrs.transform??'',parent?.matrix??identity,budget);
    const d=geometry(tag,attrs,budget);
    if(tag!=='g'&&tag!=='svg'){
      const loops=pathLoops(d,matrix,budget);
      rings+=loops.length;
      if(rings>256)throw Error('SVG ring limit exceeded.');
      shapes.push({evenodd,loops});
    }
    if(!tail.endsWith('/'))stack.push({tag,matrix,evenodd});
  }
  if(stack.length||!shapes.length)throw Error('Incomplete or empty SVG.');
  return shapes;
}
