import test from 'node:test';
import {packageKit,checkWorkingSet,verifyKit} from '../src/tools/wall-art/kit/archive.ts';
test('WA-KIT-AC-10 reserve verification copies before allocating ZIP',()=>{
  const max=Math.floor(640*1024**2/6);
  checkWorkingSet(max);
  assert.throws(()=>checkWorkingSet(max+1),/packaging memory/);
});
import {unzipSync,zipSync} from 'fflate';
test('WA-KIT-AC-5 reject inconsistent plates and altered payloads',async()=>{
  const row={id:'a',group:1,plate:1};
  const job={output:'zip',options:{models:true,editable:true,format:'stl'},source:'{"title":"../unsafe"}',rows:[row]};
  const models=[Uint8Array.of(1)];
  for(const rows of [[row,row],[{...row,plate:2}],[row,{...row,id:'b',group:2}]])await assert.rejects(packageKit({...job,rows},models),/references/);
  const entries=unzipSync(await packageKit(job,models));
  assert.deepEqual(Object.keys(entries).sort(),['manifest.json','models/colour-1/plate-001.stl','project.json']);
  const manifest=JSON.parse(new TextDecoder().decode(entries['manifest.json']));
  entries['project.json'][0]^=1;
  await assert.rejects(verifyKit(zipSync(entries),manifest),/Invalid payload/);
});
test('WA-KIT-AC-5/7 all selections, omitted evaluation frame and payload references',async()=>{
  const row={id:'a',group:1,plate:1,bounds:{min:[0,0,0],max:[20,20,5]},number:1,center:[10,10],volume:20,paths:[],print:{x:1,y:1,angle:0}};
  for(let mask=0;mask<16;mask++){
    const options={models:!!(mask&1),documents:!!(mask&2),editable:!!(mask&4),frame:!!(mask&8),format:'stl',paper:defaultPaper};
    const job={output:'zip',options,rows:[row],source:'{}',hasFrame:true,density:1.2,warnings:[]};
    const result=packageKit(job,options.models?[Uint8Array.of(1)]:[]);
    if(options.frame||!(mask&3)){await assert.rejects(result,/CAD evaluation|Select models/);continue;}
    const entries=unzipSync(await result),manifest=JSON.parse(new TextDecoder().decode(entries['manifest.json']));
    assert.equal('project.json' in entries,options.editable);
    assert.equal('documents/assembly.pdf' in entries,options.documents);
    assert.equal(!!entries[manifest.parts[0].file],options.models);
    assert.equal(manifest.files.length,Object.keys(entries).length-1);
    assert.match(manifest.snapshot,/^[0-9a-f]{64}$/);
  }
});
import {PDFDocument} from 'pdf-lib';
import {defaultPaper,documentPDF,pagePlan} from '../src/tools/wall-art/kit/document.ts';
test('WA-KIT-AC-6 paper, seam and separate overflow fallback',async()=>{
  const row={bounds:{min:[0,0,0],max:[200,20,5]},number:1,center:[100,10],volume:20,paths:['M0 0 L200 0 L200 -20 L0 -20 Z'],print:{x:1,y:1,angle:0}};
  for(const [paper,width,pages] of [[defaultPaper,210,4],[{...defaultPaper,paper:'Letter',landscape:true},279.4,3]]){
    const pdf=await PDFDocument.load(await documentPDF([row],paper,'both',1.2,[]));
    assert.equal(pdf.getPages().length,pages);
    assert.ok(Math.abs(pdf.getPages()[0].getWidth()*25.4/72-width)<1e-6);
  }
  row.bounds.max[0]=256*180+10;
  assert.equal(pagePlan([row],defaultPaper,'map').maps,256);
  row.bounds.max[0]++;
  await assert.rejects(documentPDF([row],defaultPaper,'map',1,[]),/Download print sheet/);
  assert.equal((await PDFDocument.load(await documentPDF([row],defaultPaper,'sheet',1,[]))).getPages().length,2);
  assert.throws(()=>pagePlan(Array(8000).fill(row),{...defaultPaper,landscape:true,margin:25},'sheet'),/256/);
});
import assert from 'node:assert/strict';
import {envelopes,plateSnapshot} from '../src/tools/wall-art/kit/plate.ts';
import {defaultPrinter as p,pack,printer,preset} from '../src/tools/wall-art/kit/packing.ts';

const bed=patch=>({...p,bed:{...p.bed,...patch}});
test('WA-KIT-AC-2/4 local overhang and assembly offset compose once on bed',()=>{
  const part={id:'a',translation:[500,200,0],bounds:{min:[-10,-20,0],max:[140,10,50]},mesh:{positions:new Float32Array([-10,-20,0,140,10,50])}};
  const layout={parts:[{part,assemblyBounds:{min:[485,180,-.000001],max:[640,210,50]}}],result:{parts:[{...part,material:{slot:3}}]}};
  const [plate]=pack(envelopes(layout),bed({bedWidth:100,bedDepth:200}));
  assert.equal(plate.group,3);
  assert.equal(plate.items[0].depth,155);
  const result=plateSnapshot(layout,plate).parts[0];
  assert.equal(result.printAngle,90);
  assert.deepEqual([...result.part.mesh.positions],[20,-10,0,-10,140,50]);
  assert.equal(part.mesh.positions[0],-10);
  assert.equal(result.part.translation[1],plate.items[0].y+15);
});
const item=(id,x,y,z=20,group=1)=>({id:String(id),group,bounds:{min:[0,0,0],max:[x,y,z]}});
test('WA-KIT-AC-1 retained margins and keepouts reject unsafe generic changes',()=>{
  const a=bed({buildHeight:99,keepouts:[[[190,0],[200,0],[200,10]]]});
  assert.throws(()=>preset(a,'generic180'));
  assert.equal(preset(a,'generic340x320').bed.buildHeight,99);
  assert.throws(()=>printer(bed({bedWidth:80,margin:40})));
  assert.throws(()=>printer(bed({keepouts:Array(33).fill([])})));
  assert.throws(()=>printer({...p,partClearance:NaN}));
  assert.throws(()=>printer({...p,profile:'generic180'}));
});
test('WA-KIT-AC-2 asymmetric beds, quarter turns, stable ties, separate slots and full Z',()=>{
  const a=bed({bedWidth:100,bedDepth:200,perEdgeMargins:true,left:10,front:20});
  const parts=[item('b',150,30),item('a',150,30),item('c',20,20,20,2)];
  const plates=pack(parts,a);
  assert.deepEqual(plates,pack(parts.reverse(),a));
  assert.deepEqual(plates.map(g=>g.items.map(i=>i.id)),[['a','b'],['c']]);
  assert.deepEqual(plates[0].items[0].translation,[40.01,20.01,-0]);
  assert.equal(plates[0].items[0].angle,90);
  assert.throws(()=>pack(parts,bed({...a.bed,rotations:'fixed'})),/cannot fit/);
  assert.throws(()=>pack([item('lean',20,20,256)],p),/lean.*height/);
  assert.throws(()=>pack([item('blocked',240,240)],bed({keepouts:[[[100,100],[120,100],[120,120]]]})),/blocked/);
});
test('WA-KIT-AC-3 plate and candidate boundaries fail atomically',()=>{
  const parts=Array.from({length:201},(_,i)=>item(i,240,240));
  assert.equal(pack(parts.slice(1),p).length,200);
  assert.throws(()=>pack(parts,p),/200 plates/);
  assert.throws(()=>pack([parts[0],parts[0]],p),/duplicate/);
  const keepouts=Array.from({length:32},(_,i)=>{const t=210+i;return [[t,t],[t+.8,t],[t+.8,t+.8]];});
  assert.throws(()=>pack(Array.from({length:6},(_,i)=>item(i,200,200)),bed({keepouts})),/5: candidate limit/);
});
