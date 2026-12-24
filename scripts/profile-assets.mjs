// Local decoder qualification. Fresh process for each cold run; exclude fixture creation.
import {crc32,deflateSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import jpeg from 'jpeg-js';
import {decodeImage} from '../src/tools/wall-art/assets/decode.ts';
import {assetId} from '../src/tools/wall-art/assets/image.ts';
import {parseSVG} from '../src/tools/wall-art/assets/svg.ts';
import {outline} from '../src/tools/wall-art/assets/outline.ts';

function chunk(name,data=Buffer.alloc(0)){
  const block=Buffer.alloc(data.length+12);
  block.writeUInt32BE(data.length);block.write(name,4);data.copy(block,8);
  block.writeUInt32BE(crc32(block.subarray(4,-4)),block.length-4);
  return block;
}
const [,script,kind,count]=process.argv;
if(!kind||kind==='opaque'){
  mkdirSync('artifacts',{recursive:true});
  const head=Buffer.from('00001000000010000806000000','hex');
  const prefix=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head)]);
  const raw=Buffer.alloc(4096*16385);
  if(kind)for(let i=0;i<4096;i++)raw.fill(255,i*16385+1,(i+1)*16385);
  const tail=Buffer.concat([chunk('IDAT',deflateSync(raw)),chunk('IEND')]);
  writeFileSync(kind?'artifacts/max.white':'artifacts/max.png',Buffer.concat([prefix,chunk('paDd',Buffer.alloc(8388608-prefix.length-tail.length-12)),tail]));
  if(kind)for(const width of [1024,4096])writeFileSync(`artifacts/max.jpg${width}`,jpeg.encode({width,height:width,data:Buffer.alloc(width*width*4,255)},90).data);
  writeFileSync('artifacts/max.svg','<svg viewBox="0 0 100 100"><rect width="100" height="100"/>'.padEnd(2097152-6)+'</svg>');
  for(const format of kind?['jpg1024','jpg4096','white']:['png','svg'])for(let i=0;i<5;i++){
    const result=spawnSync(process.execPath,['--expose-gc',script,format,i===4?'21':'1'],{stdio:'inherit',timeout:230000});
    assert.equal(result.status,0);
  }
}else{
  const base=process.memoryUsage().rss;
  let expected;
  for(let i=0;i<Number(count);i++){
    global.gc();
    const start=performance.now(),input=readFileSync(`artifacts/max.${kind}`);
    if(kind==='jpg4096'){
      assert.throws(()=>decodeImage(input),/decode budget/);
      const ms=performance.now()-start,delta=process.resourceUsage().maxRSS*1024-base;
      console.log(kind,i,'budget rejection',ms,delta);
      assert(ms<10000&&delta<128*1024*1024);
      continue;
    }
    const hash=assetId(kind==='svg'?outline(parseSVG(input),500,500,'contain'):decodeImage(input));
    const ms=Math.ceil(performance.now()-start),delta=process.resourceUsage().maxRSS*1024-base;
    console.log(kind,i,ms,delta,hash.slice(0,12));
    expected??=hash;assert.equal(hash,expected);assert(ms<10000);assert(delta<128*1024*1024);
  }
}
