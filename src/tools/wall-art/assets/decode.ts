/** Inspect container metadata before allocating pixels. Only IFD0 orientation survives. */
import jpeg from 'jpeg-js';
import {imageGrid} from './image.ts';
import {png} from './png.ts';

function exif(bytes:Uint8Array){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
  const little=view.getUint16(0)===0x4949;
  const short=(i:number)=>view.getUint16(i,little),long=(i:number)=>view.getUint32(i,little);
  if((!little&&short(0)!==0x4d4d)||short(2)!==42)throw Error('Invalid EXIF.');
  const start=long(4),count=short(start);
  if(start<8||start+2+12*count>bytes.length)throw Error('Truncated EXIF.');
  let orientation:number|undefined;
  for(let i=start+2;i<start+2+12*count;i+=12){
    if(short(i)!==274)continue;
    if(orientation!==undefined||short(i+2)!==3||long(i+4)!==1)throw Error('Ambiguous orientation.');
    orientation=short(i+8);
    if(orientation<1||orientation>8)throw Error('Invalid orientation.');
  }
  return orientation??1;
}

function readJPEG(bytes:Uint8Array){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
  let width=0,height=0,orientation:number|undefined,scans=0,inScan=false;
  for(let p=2;p<bytes.length;){
    if(bytes[p++]!==255){if(inScan)continue;throw Error('Invalid JPEG marker.');}
    while(bytes[p]===255)p++;
    const marker=bytes[p++]!;
    if(inScan&&(marker===0||(marker>=208&&marker<=215)))continue;
    inScan=false;
    if(marker===217&&width&&scans&&p===bytes.length){
      const decoded=jpeg.decode(bytes,{useTArray:true,tolerantDecoding:false,maxResolutionInMP:17,maxMemoryUsageInMB:80});
      if(decoded.width!==width||decoded.height!==height)throw Error('JPEG dimensions changed.');
      return imageGrid(decoded.data,width,height,orientation);
    }
    const length=view.getUint16(p);
    if(length<2||p+length>bytes.length)throw Error('Truncated JPEG segment.');
    const body=bytes.subarray(p+2,p+length);
    if(marker===192||marker===194){
      if(width||body[0]!==8||![1,3].includes(body[5]!)||body.length!==6+3*body[5]!)throw Error('Use one 8-bit grayscale or YCbCr JPEG.');
      height=view.getUint16(p+3);width=view.getUint16(p+5);
      if(!height||!width||height>4096||width>4096)throw Error('Invalid JPEG dimensions.');
      // Reject before allocating coefficient arrays. The decoder cap omits JS block overhead.
      let maxH=0,maxV=0,blocks=0;
      for(let i=7;i<body.length;i+=3){
        const h=body[i]!>>4,v=body[i]!&15;
        if(!h||!v||h>4||v>4)throw Error('Invalid JPEG sampling factors.');
        maxH=Math.max(maxH,h);maxV=Math.max(maxV,v);blocks+=h*v;
      }
      const count=Math.ceil(width/(8*maxH))*Math.ceil(height/(8*maxV))*blocks;
      if(count*512+width*height*12+bytes.length>40*1024*1024)throw Error('JPEG exceeds the decode budget. Resize it or use PNG.');
      if(body[5]===3&&body[6]===82&&body[9]===71&&body[12]===66)throw Error('RGB JPEG is unsupported.');
    }else if(marker===218){
      if(!width||++scans>256)throw Error('Invalid JPEG scans.');
      inScan=true;
    }else if(marker===225&&String.fromCharCode(...body.subarray(0,6))==='Exif\0\0'){
      if(orientation!==undefined)throw Error('Multiple EXIF blocks.');
      orientation=exif(body.subarray(6));
    }else if(marker===226||(marker===238&&body[11]!==1)||![196,219,221,254].includes(marker)&&!(marker>=224&&marker<=239)){
      throw Error('Unsupported JPEG profile or marker.');
    }
    p+=length;
  }
  throw Error('Incomplete JPEG.');
}

export function decodeImage(bytes:Uint8Array){
  if(!bytes.length||bytes.length>8*1024*1024)throw Error('Choose an image up to 8 MiB.');
  if(bytes[0]===255&&bytes[1]===216)return readJPEG(bytes);
  const {grid,metadata}=png(bytes);
  return grid.finish(metadata&&exif(metadata));
}
