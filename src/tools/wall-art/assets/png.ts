/** Stream scanlines directly to the area filter, including Adam7 passes. */
import {gridAccumulator} from './image.ts';
import {Unzlib} from 'fflate';

function check(valid:unknown):asserts valid{
  if(!valid)throw Error('Invalid or unsupported PNG. Choose a still 8-bit sRGB image.');
}
const crcTable=Uint32Array.from({length:256},(_,i)=>{
  for(let bit=0;bit<8;bit++)i=(i>>>1)^((i&1)?0xedb88320:0);
  return i;
});
function paeth(a:number,b:number,c:number){
  const x=Math.abs(b-c),y=Math.abs(a-c),z=Math.abs(a+b-2*c);
  return x<=y&&x<=z?a:y<=z?b:c;
}
export function png(bytes:Uint8Array){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
  check(view.getUint32(0)===0x89504e47&&view.getUint32(4)===0x0d0a1a0a);
  const width=view.getUint32(16),height=view.getUint32(20),type=bytes[25]!;
  const channels=[1,0,3,1,2,0,4][type];
  check(width&&height&&width<=4096&&height<=4096&&channels&&bytes[24]===8&&bytes[26]===0&&bytes[27]===0&&bytes[28]!<=1);
  let palette:Uint8Array|undefined,alpha:Uint8Array|undefined,metadata:Uint8Array|undefined;
  const compressed=new Uint8Array(bytes.length);
  let length=0,closed=false,end=false;
  for(let p=8;p<bytes.length;){
    const size=view.getUint32(p),next=p+size+12;
    check(next<=bytes.length);
    const tag=String.fromCharCode(...bytes.subarray(p+4,p+8)),data=bytes.subarray(p+8,next-4);
    let crc=-1;
    for(let i=p+4;i<next-4;i++)crc=crcTable[(crc^bytes[i]!)&255]!^(crc>>>8);
    check((~crc>>>0)===view.getUint32(next-4));
    if(length&&tag!=='IDAT')closed=true;
    if(p===8)check(tag==='IHDR'&&size===13);
    else if(tag==='IDAT'){
      check(!closed&&(type!==3||palette));
      compressed.set(data,length);length+=size;
    }else if(tag==='PLTE'){
      check(!length&&!palette&&type!==0&&type!==4&&size&&size%3===0&&size<=768);palette=data;
    }else if(tag==='tRNS'){
      check(!length&&!alpha&&(type===3?palette&&size&&size<=palette.length/3:(type===0||type===2)&&size===channels*2));alpha=data;
    }else if(tag==='eXIf'){check(!metadata);metadata=data;}
    else if(tag==='IEND'){check(!size&&next===bytes.length);end=true;}
    else if(tag==='gAMA')check(size===4&&view.getUint32(p+8)===45455);
    else if(tag==='sRGB')check(size===1&&data[0]!<=3);
    else check(!!(bytes[p+4]!&32)&&!['acTL','fcTL','fdAT','iCCP','cICP'].includes(tag));
    p=next;
  }
  check(end&&length>=6);
  const grid=gridAccumulator(width,height);
  const passes=bytes[28]?[[0,0,8,8],[4,0,8,8],[0,4,4,8],[2,0,4,4],[0,2,2,4],[1,0,2,2],[0,1,1,2]]:[[0,0,1,1]];
  function* rows(){
    for(const [left,top,dx,dy] of passes as [number,number,number,number][]){
      if(left>=width)continue;
      for(let y=top;y<height;y+=dy)yield {left,dx,y,first:y===top};
    }
  }
  const lines=rows();let line=lines.next();
  let row=new Uint8Array(width*channels),prev=new Uint8Array(row.length),pos=-1,filter=0,a=1,b=0;
  const stream=new Unzlib(chunk=>{
    for(const byte of chunk){
      check(!line.done);
      a=(a+byte)%65521;b=(b+a)%65521;
      const {left,dx,y,first}=line.value;
      if(pos<0){check(byte<=4);filter=byte;pos=0;if(first)prev.fill(0);continue;}
      const l=row[pos-channels]??0,u=prev[pos]!,ul=prev[pos-channels]??0;
      row[pos++]=byte+(filter===0?0:filter===1?l:filter===2?u:filter===3?(l+u)>>>1:paeth(l,u,ul));
      if(pos!==Math.ceil((width-left)/dx)*channels)continue;
      for(let x=left,i=0;x<width;x+=dx,i+=channels){
        const index=row[i]!;
        if(type===3){
          check(palette&&index*3<palette.length);
          grid.add(x,y,palette[index*3]!,palette[index*3+1]!,palette[index*3+2]!,alpha?.[index]??255);
        }else{
          let transparent=!!alpha;
          if(alpha)for(let c=0;c<channels;c++)transparent&&=alpha[c*2]===0&&alpha[c*2+1]===row[i+c];
          grid.add(x,y,index,channels<3?index:row[i+1]!,channels<3?index:row[i+2]!,transparent?0:type===4||type===6?row[i+channels-1]!:255);
        }
      }
      [prev,row]=[row,prev];pos=-1;line=lines.next();
    }
  });
  for(let i=0;i<length;i+=1024)stream.push(compressed.subarray(i,Math.min(length,i+1024)),i+1024>=length);
  check(line.done&&new DataView(compressed.buffer).getUint32(length-4)===b*65536+a);
  return {grid,metadata};
}
