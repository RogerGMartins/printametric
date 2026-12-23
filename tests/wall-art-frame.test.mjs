import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runNativeBatch} from '../src/tools/wall-art/geometry/native-batch.ts';
import {surfaceContourIdentity} from '../src/tools/wall-art/model/part-identity.ts';
import {proposeUpgradeV6} from '../src/tools/wall-art/model/migrate-v4.ts';
import {catalogue} from '../src/tools/wall-art/model/catalogue.ts';
import {validateSavedDefinition,definitionDigest} from '../src/tools/wall-art/model/definition.ts';
import {bossHeight,validateFrame} from '../src/tools/wall-art/model/frame.ts';
import {usableBed} from '../src/tools/wall-art/model/frame-bed.ts';
import {source,share,shared,designOf} from '../src/tools/wall-art/projects/document.ts';
import {loadKernel} from './support/wall-art-kernel.mjs';
import {partitionLayout} from '../src/tools/wall-art/geometry/layouts/partition.ts';
import {layoutParametersV3} from '../src/tools/wall-art/model/validation-v3.ts';
import {surfaceParameters} from '../src/tools/wall-art/model/parameters-v4.ts';
import {pocketBacking} from '../src/tools/wall-art/geometry/frame-native.ts';
import {divisions,tileFrame} from '../src/tools/wall-art/geometry/frame-tiles.ts';
import {measureBoundaryVolume} from '../src/tools/wall-art/geometry/surface-mesh.ts';

const old=catalogue[0].definition;
const d=proposeUpgradeV6(old);
test('WA-FRAME AC-2/7: elevated rim checks restored artwork and archives canonical frame tiles',async()=>{
  const module=await WebAssembly.compile(await readFile(new URL(import.meta.resolve('replicad-opencascadejs/wasm'))));
  const parameters={...d.parameters,width:100,height:100,baseThickness:10,plinthEnabled:true,points:[]};
  const batch={module,parameters,generatorVersion:4,reservation:333333333};
  const kernel=await loadKernel();
  const bases=partitionLayout(kernel,layoutParametersV3(surfaceParameters(parameters))).bases.map(b=>surfaceContourIdentity(b,4));
  const {parts}=await runNativeBatch({...batch,stage:'parts',items:bases});
  const frame={...d.frame,frameEnabled:true,screwHoles:false,extraBorderHeight:8};
  const build=()=>runNativeBatch({...batch,stage:'frame',items:[{frame,bed:d.bed,bases,parts}]});
  const result=await build();
  assert.equal(result.frame.tiles.length,1);
  assert.equal(result.frame.coupon.length,2);
  assert.ok(result.frame.coupon.every(t=>Math.abs(t.part.bounds.max[0]-t.part.bounds.min[0]-90)<.001));
  assert.ok(result.frame.parts[0].snapshot.bytes.length>0&&result.triangles>0);
  parts[0].part.translation[0]=50;
  await assert.rejects(build(),/Lower the border/);
});
test('WA-FRAME AC-5/10: bounded grids, assembled volume and print positions',async()=>{
  const grids=[...divisions(520,520,d.bed)];
  assert.equal(grids.length,81);
  assert.deepEqual(grids[0],{rows:3,cols:3,sx:0,sy:0});
  assert.equal(divisions(246*256,20,d.bed).next().value.cols,256);
  assert.throws(()=>divisions(246*256+1,20,d.bed).next(),/256/);
  const kernel=await loadKernel(),p={...layoutParametersV3(surfaceParameters(d.parameters)),width:100,height:100};
  const {bases}=partitionLayout(kernel,p);
  const frame=pocketBacking(kernel,p,bases,{...d.frame,frameEnabled:true,screwHoles:false},()=>{});
  const bed={...d.bed,bedWidth:80,bedDepth:80};
  try{
    const {tiles}=tileFrame(kernel,frame,bed,()=>{});
    try{
      assert.equal(tiles.length,4);
      assert.deepEqual(tiles[0].neighbors,['frame-r1-c2','frame-r2-c1']);
      assert.deepEqual(tiles[0].print.target,[40,40,0]);
      assert.ok(Math.abs(tiles[0].print.origin[2]+3.8)<.001);
    }finally{for(const t of tiles)t.solid.delete();}
    assert.throws(()=>tileFrame(kernel,{...frame,centers:[[0,0]],radius:65},bed,()=>{}),/81 frame grids.*seat/);
  }finally{frame.solid.delete();}
});
for(const [layout,outline] of [['triangular','rectangle'],['hexagonal','rectangle'],['square','arch'],['square','hexagon'],['square','ellipse']]){
  test(`WA-FRAME AC-1–3: retained ${layout} ${outline} perimeter`,async()=>{
    const kernel=await loadKernel(),p={...layoutParametersV3(surfaceParameters(d.parameters)),width:100,height:100,layout,outline,straightBoundary:false};
    const {bases}=partitionLayout(kernel,p);
    const {solid}=pocketBacking(kernel,p,bases,{...d.frame,frameEnabled:true,screwHoles:false},()=>{});
    try{assert.ok(measureBoundaryVolume(solid).nativeVolume>0);}finally{solid.delete();}
  });
}
test('WA-FRAME AC-1–3: actual pocket, rib, border and continuous ledge volumes',async()=>{
  const kernel=await loadKernel(),p={...layoutParametersV3(surfaceParameters(d.parameters)),width:100,height:100};
  const {bases}=partitionLayout(kernel,p);
  assert.equal(bases.length,4);
  const build=(parts,patch)=>pocketBacking(kernel,p,parts,{...d.frame,frameEnabled:true,screwHoles:false,...patch},()=>{});
  for(const lightweightPockets of [false,true]){
    const {solid,exceptions}=build(bases,{lightweightPockets,extraBorderHeight:2});
    try{
      assert.deepEqual(exceptions,[]);
      const expected=120**2*6.8+(120**2-100**2)*2-4*48**2*3-(lightweightPockets?4*43.5**2*3.8:0);
      assert.ok(Math.abs(measureBoundaryVolume(solid).nativeVolume-expected)<1e-5);
    }finally{solid.delete();}
  }
  assert.throws(()=>build([bases[0],bases[0]],{}),/Thin rib/);
});
const hardware={shankDiameter:3,throughDiameter:3.4,headDiameter:6.4,headSeat:'countersink',countersinkAngle:90,
  headDepth:1.5,remainingSeatMaterial:2.3,holeEdgeLigament:1.2,requestedHoleCount:4};
test('WA-FRAME AC-4: through seats, raised bosses and rejected edge clearance',async()=>{
  const kernel=await loadKernel(),p={...layoutParametersV3(surfaceParameters(d.parameters)),width:100,height:100};
  const {bases}=partitionLayout(kernel,p);
  const build=(patch,plateThickness)=>pocketBacking(kernel,p,bases,{...d.frame,frameEnabled:true,hardware:{...hardware,...patch},hardwareProfileId:'custom-v1',plateThickness},()=>{});
  for(const headSeat of ['countersink','counterbore'])for(const thickness of [1.2,3.8]){
    const {solid,boss,centers}=build({headSeat},thickness);
    try{
      assert.equal(centers.length,4);
      assert.ok(Math.abs(boss+thickness-3.8)<1e-7);
      const blank=120**2*(thickness+3)-4*48**2*3-4*43.5**2*thickness;
      const seat=1.5*(headSeat==='counterbore'?3.2**2:(3.2**2+3.2*1.7+1.7**2)/3);
      const expected=blank+4*Math.PI*(boss*4.4**2-5.3*1.7**2-seat);
      assert.ok(Math.abs(measureBoundaryVolume(solid).nativeVolume-expected)<1e-4);
    }finally{solid.delete();}
  }
  assert.throws(()=>build({holeEdgeLigament:5},3.8),/edge clearance/);
});
test('WA-FRAME AC-1/6: explicit upgrade and portable design preserve decoration',()=>{
  assert.equal(d.frame.frameEnabled,false);
  assert.deepEqual(d.parameters,old.parameters);
  assert.deepEqual(d.palette,old.palette);
  for(const value of [old,d])assert.deepEqual(designOf(shared(share(source(value))).design),value);
  assert.throws(()=>validateSavedDefinition({...d,generatorVersion:4}));
  assert.throws(()=>validateSavedDefinition({...d,frame:{...d.frame,qualified:true}}));
  assert.notEqual(definitionDigest(d),definitionDigest({...d,bed:{...d.bed,margin:6}}));
});
test('WA-FRAME AC-4: reject missing or incompatible seats and thin ribs',()=>{
  const frame={...d.frame,frameEnabled:true,hardware,hardwareProfileId:'custom-v1',plateThickness:1.2};
  const validate=(patch,gap=2.5)=>validateSavedDefinition({...d,parameters:{...d.parameters,plinthEnabled:true,baseThickness:10,gap},frame:{...frame,...patch}});
  assert.throws(()=>validate({pocketClearance:.6},2),/Gap/);
  assert.throws(()=>validateFrame({...frame,pocketClearance:.6},{...d.parameters,plinthEnabled:true,gap:2}),/ribs/);
  validate({pocketClearance:.6});
  assert.ok(Math.abs(bossHeight(validate({}).frame.hardware,1.2)-2.6)<1e-10);
  for(const patch of [{hardware:null,hardwareProfileId:null},{hardware:{...hardware,headDepth:2}},{hardware:{...hardware,throughDiameter:3}},
    {ribHeight:9},{pocketClearance:NaN},{hardware:{...hardware,requestedHoleCount:17}}])assert.throws(()=>validate(patch));
});
test('WA-FRAME AC-5: validate inactive bed, winding, intersections and margins',()=>{
  assert.equal(usableBed(d.bed).width,246);
  const r=[[0,0],[20,0],[20,20],[0,20]];
  const validate=patch=>validateSavedDefinition({...d,bed:{...d.bed,...patch}});
  validate({keepouts:[r]});
  for(const patch of [{margin:Infinity},{bedWidth:80,margin:40},{keepouts:[r,r]},{keepouts:[r.toReversed()]},
    {keepouts:[[[0,0],[20,20],[0,20],[10,0]]]},{keepouts:[[[0,0],[300,0],[0,20]]]}])assert.throws(()=>validate(patch));
});
