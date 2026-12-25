/** Material slots use one-based IDs, independent of RGB and CAD order. */
import { DesignError } from './budget.ts';
import { exactObject } from './validation.ts';

export type Palette = {
  bandCount:number; assignment:'height'|'gradient'|'random'; gradientAngle:number;
  colours:string[]; labels:string[]; frameColour:string; colourSeed:number;
};
export function defaultPalette():Palette {
  return {bandCount:3, assignment:'height', gradientAngle:0, colourSeed:1, frameColour:'#808080',
    colours:['#245A81','#D9A45B','#E5E0D5',...Array(5).fill('#808080')],
    labels:Array.from({length:8},(_,i)=>`Colour ${i+1}`)};
}
export function starterPalette():Palette {
  const palette = defaultPalette();
  palette.bandCount = 1;
  palette.colours[0] = '#E5E0D5';
  return palette;
}
function invalid():never { throw new DesignError('PARAMETER','Check the colour settings, eight hex colours and labels.'); }
function hex(v:unknown) { return typeof v==='string' && /^#[0-9A-F]{6}$/.test(v) ? v : invalid(); }
function slots(value:unknown, read:(item:unknown)=>string) {
  if(!Array.isArray(value)||value.length!==8||Reflect.ownKeys(value).length!==9) invalid();
  return Array.from({length:8},(_,i)=>read(Object.getOwnPropertyDescriptor(value,i)?.value));
}
export function validatePalette(value:unknown):Palette {
  const keys=Object.keys(defaultPalette());
  if(value && typeof value==='object' && !Object.hasOwn(value,'labels')) keys.splice(keys.indexOf('labels'),1);
  const p=exactObject(value,keys);
  const {bandCount,assignment,gradientAngle,colourSeed}=p;
  if(typeof bandCount!=='number'||!Number.isInteger(bandCount)||bandCount<1||bandCount>8||
     typeof gradientAngle!=='number'||gradientAngle<0||gradientAngle>360||gradientAngle%5!==0||
     typeof colourSeed!=='number'||!Number.isInteger(colourSeed)||colourSeed<1||colourSeed>9999||
     (assignment!=='height'&&assignment!=='gradient'&&assignment!=='random')) invalid();
  return {bandCount,assignment,gradientAngle,colourSeed,frameColour:hex(p.frameColour),colours:slots(p.colours,hex),
    labels:!Object.hasOwn(p,'labels')?defaultPalette().labels:slots(p.labels,v=>{
      if(typeof v!=='string'||!v.trim()||Array.from(v.trim()).length>40||/[<>\p{Cc}\p{Cs}\uFFFE\uFFFF]/u.test(v)) invalid();
      return v.trim();
    })};
}
export function colourHash(key:string) {
  let h=2166136261;
  for(const byte of new TextEncoder().encode(key)) h=Math.imul(h^byte,16777619);
  return h>>>0;
}
export function bandFor(p:Palette,id:string,mean:number,[x,y]:readonly number[],width:number,height:number) {
  const n=p.bandCount;
  if(p.assignment==='random') {
    for(let attempt=0;attempt<16;attempt++) {
      const h=colourHash(`${p.colourSeed}:${id}:${attempt}`);
      if(h<Math.floor(2**32/n)*n) return 1+h%n;
    }
    throw new DesignError('PARAMETER','Choose a different colour seed.');
  }
  let t=mean;
  if(p.assignment==='gradient') {
    const a=p.gradientAngle%360*Math.PI/180;
    const u=p.gradientAngle%180===90?0:Math.cos(a),v=p.gradientAngle%180===0?0:Math.sin(a);
    t=.5+(x!*u+y!*v)/(width*Math.abs(u)+height*Math.abs(v));
  }
  return 1+Math.min(n-1,Math.floor(Math.max(0,t)*n));
}
