/** Asset v1 stores the complete oriented source, never a cropped preview. */
import {sha256} from '@noble/hashes/sha2.js';
import {exactObject} from '../model/validation.ts';
import type {AssetFields} from './settings.ts';

const size=256, bytes=size*size*4;
const linear=Array.from({length:256},(_,i)=>{
  const v=i/255;
  return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;
});
function srgb(v:number){return Math.round(255*(v<=0.0031308?12.92*v:1.055*v**(1/2.4)-0.055));}
export function assetId(payload:object){
  return Array.from(sha256(new TextEncoder().encode(JSON.stringify(payload))),b=>b.toString(16).padStart(2,'0')).join('');
}
function encode(data:Uint8Array){
  let s='';
  for(let i=0;i<data.length;i+=8192)s+=String.fromCharCode(...data.subarray(i,i+8192));
  return btoa(s);
}
function heights(grid:Uint8Array){
  const out=new DataView(new ArrayBuffer(bytes));
  for(let i=0;i<bytes;i+=4){
    const y=.2126*linear[grid[i]!]!+.7152*linear[grid[i+1]!]!+.0722*linear[grid[i+2]!]!;
    out.setFloat32(i,y*grid[i+3]!/255,true);
  }
  return encode(new Uint8Array(out.buffer));
}
export function imageGrid(rgba:Uint8Array,width:number,height:number,orientation=1){
  if(!Number.isInteger(orientation)||orientation<1||orientation>8)throw Error('Invalid image orientation.');
  if(![width,height].every(n=>Number.isInteger(n)&&n>=1&&n<=4096)||rgba.length!==width*height*4)throw Error('Invalid image dimensions.');
  const result=gridAccumulator(width,height);
  for(let y=0,p=0;y<height;y++)for(let x=0;x<width;x++,p+=4)result.add(x,y,rgba[p]!,rgba[p+1]!,rgba[p+2]!,rgba[p+3]!);
  return result.finish(orientation);
}

/** Scatter scanlines directly into 2 MiB of sums, including interlaced passes. */
export function gridAccumulator(width:number,height:number){
  const sums=new Float64Array(bytes);
  function add(x:number,y:number,r:number,g:number,b:number,a:number){
    if(!a)return;
    const left=x*size,top=y*size,right=left+size,bottom=top+size;
    for(let j=Math.floor(top/height);j*height<bottom;j++){
      const dy=Math.min(bottom,(j+1)*height)-Math.max(top,j*height);
      for(let i=Math.floor(left/width);i*width<right;i++){
        const p=(j*size+i)*4,w=dy*(Math.min(right,(i+1)*width)-Math.max(left,i*width))*a;
        sums[p]!+=linear[r]!*w;sums[p+1]!+=linear[g]!*w;sums[p+2]!+=linear[b]!*w;sums[p+3]!+=w;
      }
    }
  }
  return {add,finish:(orientation=1)=>finishGrid(sums,width,height,orientation)};
}
function finishGrid(sums:Float64Array,width:number,height:number,orientation:number){
  const grid=new Uint8Array(bytes);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const p=(j*size+i)*4,r=sums[p]!,g=sums[p+1]!,b=sums[p+2]!,a=sums[p+3]!;
    // The square box filter commutes with EXIF reflections and quarter turns.
    const u=orientation>=5?j:i,v=orientation>=5?i:j;
    const x=orientation===2||orientation===3||orientation===6||orientation===7?size-1-u:u;
    const y=orientation===3||orientation===4||orientation>=7?size-1-v:v;
    const offset=(y*size+x)*4;
    grid[offset+3]=Math.round(a/(width*height));
    if(grid[offset+3]){grid[offset]=srgb(r/a);grid[offset+1]=srgb(g/a);grid[offset+2]=srgb(b/a);}
  }
  return {kind:'image',version:1,width:size,height:size,space:'sRGB',orientedSourceAspectRatio:orientation>=5?height/width:width/height,
    rgba:encode(grid),heights:heights(grid)} as const;
}
export type ImageAsset=ReturnType<typeof imageGrid>;

export function imageBand(mean:{r:number;g:number;b:number;alpha:number},palette:{colours:string[];bandCount:number}){
  const slots=palette.colours.slice(0,palette.bandCount).map(hex=>[1,3,5].map(i=>linear[parseInt(hex.slice(i,i+2),16)]!));
  const rgb=[mean.r,mean.g,mean.b].map((v,i)=>v+(1-mean.alpha)*slots[0]![i]!);
  let best=Infinity,slot=1;
  slots.forEach((colour,index)=>{
    const distance=colour.reduce((sum,v,i)=>sum+(v-rgb[i]!)**2,0);
    if(distance<best){best=distance;slot=index+1;}
  });
  return slot;
}

/** Centered assembly coordinates in mm. RGB is premultiplied so the palette
 * can change its background without resampling the native surface. */
export function imageSampler(asset:ImageAsset,settings:AssetFields['image'],width:number,height:number){
  const decode=(value:string)=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
  const pixels=decode(asset.rgba),field=new DataView(decode(asset.heights).buffer);
  const {imageRotation:turn,crop,fit}=settings;
  const aspect=asset.orientedSourceAspectRatio*crop.width/crop.height;
  const ratio=(turn%180?1/aspect:aspect)/(width/height);
  let w=width,h=height;
  if(fit!=='stretch'){
    if((fit==='contain')===(ratio>1))h/=ratio;
    else w*=ratio;
  }
  function cuts(horizontal:boolean){
    const span=horizontal?w:h;
    const swapped=turn%180!==0;
    const x=horizontal!==swapped, start=x?crop.x:crop.y, length=x?crop.width:crop.height;
    const reversed=(horizontal?settings.flipX:!settings.flipY)!==(turn===180||turn===(horizontal?270:90));
    const values=[-span/2,span/2];
    for(let k=0;k<size;k++){
      const t=((k+.5)/size-start)/length;
      if(t>0&&t<1)values.push((t-.5)*span*(reversed?-1:1));
    }
    return values.sort((a,b)=>a-b);
  }
  const sample=(x:number,y:number)=>{
    let u=.5+x/w,v=.5-y/h;
    if(u<0||u>1||v<0||v>1)return {height:0,r:0,g:0,b:0,alpha:0};
    if(settings.flipX)u=1-u;
    if(settings.flipY)v=1-v;
    if(turn===90)[u,v]=[1-v,u];
    if(turn===180)[u,v]=[1-u,1-v];
    if(turn===270)[u,v]=[v,1-u];
    const index=(t:number)=>Math.max(0,Math.min(size-1,t*size-.5));
    const i=index(crop.x+u*crop.width),j=index(crop.y+v*crop.height);
    const left=Math.floor(i),top=Math.floor(j);
    let z=0,r=0,g=0,b=0,alpha=0;
    for(let dy=0;dy<=1;dy++)for(let dx=0;dx<=1;dx++){
      const weight=(dx?i-left:1-(i-left))*(dy?j-top:1-(j-top));
      if(!weight)continue;
      const p=((top+dy)*size+left+dx)*4;
      const a=weight*pixels[p+3]!/255;
      alpha+=a;z+=weight*field.getFloat32(p,true);
      r+=a*linear[pixels[p]!]!;g+=a*linear[pixels[p+1]!]!;b+=a*linear[pixels[p+2]!]!;
    }
    return {height:settings.invertRelief?1-z:z,r,g,b,alpha};
  };
  return Object.assign(sample,{xs:cuts(true),ys:cuts(false),relief:settings.relief});
}
export function validateImage(value:unknown,id:unknown):ImageAsset{
  const v=exactObject(value,['kind','version','width','height','space','orientedSourceAspectRatio','rgba','heights']);
  const ratio=v.orientedSourceAspectRatio;
  if(v.kind!=='image'||v.version!==1||v.width!==size||v.height!==size||v.space!=='sRGB'||
    typeof ratio!=='number'||!(ratio>=1/4096&&ratio<=4096)||typeof v.rgba!=='string'||typeof v.heights!=='string'||
    v.rgba.length!==4*Math.ceil(bytes/3)||v.heights.length!==v.rgba.length)throw Error('Invalid image grid.');
  const data=Uint8Array.from(atob(v.rgba),c=>c.charCodeAt(0));
  if(data.length!==bytes||encode(data)!==v.rgba||heights(data)!==v.heights)throw Error('Inconsistent image data.');
  for(let i=0;i<bytes;i+=4)if(!data[i+3]&&(data[i]||data[i+1]||data[i+2]))throw Error('Invalid transparent pixel.');
  const image={kind:'image',version:1,width:size,height:size,space:'sRGB',orientedSourceAspectRatio:ratio,rgba:v.rgba,heights:v.heights} as const;
  if(assetId(image)!==id)throw Error('Image digest mismatch.');
  return image;
}
