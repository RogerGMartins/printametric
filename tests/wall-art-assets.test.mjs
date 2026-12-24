import test from 'node:test';
import assert from 'node:assert/strict';
import {assetId,imageGrid,validateImage} from '../src/tools/wall-art/assets/image.ts';
import {catalogue} from '../src/tools/wall-art/model/catalogue.ts';
import {proposeUpgradeV7} from '../src/tools/wall-art/model/migrate-v4.ts';
import {parseSavedDesign,serializeVersionedDesign} from '../src/tools/wall-art/model/design-file.ts';
import {cropRect,defaultImage,resizeOutline} from '../src/tools/wall-art/assets/settings.ts';
import {source as portable,fresh,encode,batch,share,shared,gallery} from '../src/tools/wall-art/projects/document.ts';
import {imageBand,imageSampler} from '../src/tools/wall-art/assets/image.ts';
import {imageMoments} from '../src/tools/wall-art/geometry/image-moments.ts';

test('AC-6: integrate a translucent red area and reassign against slot one',()=>{
  const field=imageSampler(imageGrid(Uint8Array.of(255,0,0,128),1,1),{...defaultImage,relief:true},500,500);
  const points=[[-10,-10],[10,-10],[10,10],[-10,10]];
  const m=imageMoments(field,points.map((a,i)=>({direction:1,points:[a,points[(i+1)%4]]})),[0,0],{area:400,scale:20,error:0,evaluations:0});
  assert(Math.abs(m.mean-.2126*128/255)<1e-7);
  assert(Math.abs(m.uMean)+Math.abs(m.vMean)<1e-12);
  const pick=colours=>imageBand(m.imageMean,{colours,bandCount:colours.length});
  assert.equal(pick(['#000000','#BC0000','#BC0000']),2);
  assert.equal(pick(['#FFFFFF','#BC0000','#FFBCBC']),3);
});
import {Budget,compose,identity,pathLoops} from '../src/tools/wall-art/assets/svg-path.ts';
import {parseSVG} from '../src/tools/wall-art/assets/svg.ts';
import {decodeImage} from '../src/tools/wall-art/assets/decode.ts';
import jpeg from 'jpeg-js';
import {loadKernel} from './support/wall-art-kernel.mjs';
import {importedOutline} from '../src/tools/wall-art/geometry/layouts/imported.ts';
import {partitionCell} from '../src/tools/wall-art/geometry/layouts/partition.ts';
import {buildAnchoredPlanarFootprint} from '../src/tools/wall-art/geometry/surface-planar-native.ts';
import {measureVolume} from 'replicad';
import {drawingComponents,insetComponent} from '../src/tools/wall-art/geometry/layouts/clip.ts';

test('WA-ASSET AC-1: native inset enlarges the void and shrinks the exterior',async()=>{
  const kernel=await loadKernel();
  const svg='<svg viewBox="0 0 100 100"><path fill-rule="evenodd" d="M0 0H100V100H0Z M40 40H60V60H40Z"/></svg>';
  const asset=outline(parseSVG(new TextEncoder().encode(svg)),100,100,'contain');
  const drawing=importedOutline(asset,100,100,'contain');
  const parts=drawingComponents(drawing.drawing);
  try{
    assert.equal(parts.length,1);
    assert(Math.abs(parts[0].area-9600)<1e-6);
    const inset=insetComponent(kernel,parts[0],1);
    try{assert.equal(inset.length,1);assert(Math.abs(inset[0].area-(98**2-22**2))<1e-6);}
    finally{for(const p of inset)p.face.delete();}
  }finally{drawing.delete();for(const p of parts)p.face.delete();}
  const clip=x=>partitionCell(kernel,{width:100,height:100,gap:2},{kind:'polygon',key:'test',center:[0,0],points:[[-60,-60],[x,-60],[x,60],[-60,60]]},{asset,fit:'contain'}).bases;
  assert(Math.abs(clip(60)[0].area-(98**2-22**2))<1e-6);
  assert(Math.abs(clip(0)[0].area-(48*98-10*22))<1e-6);
  const base=clip(60)[0],options={ratio:1,concavity:1,baseThickness:2,top:[8,0,0]};
  const {solid}=buildAnchoredPlanarFootprint(kernel,base,options);
  try{assert(Math.abs(measureVolume(solid)-base.area*8)<1e-5);}finally{solid.delete();}
  assert.throws(()=>buildAnchoredPlanarFootprint(kernel,base,{...options,ratio:.8}),/interior hole/);
});

test('AC-4/5: decode actual JPEG and PNG, bake EXIF once, reject corrupt sources',()=>{
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
  assert.deepEqual(decodeImage(png),imageGrid(Uint8Array.of(0,0,0,255),1,1));
  const bytes=jpeg.encode({width:2,height:1,data:Buffer.from([255,0,0,255,0,0,255,255])},95).data;
  const source=decodeImage(bytes);
  assert.equal(assetId(source),'b06c6c9ee257f14799b5787df6c954e100c60ea89770771867479b464e597c9b');
  const tag=Buffer.from('ffe1002245786966000049492a0008000000010012010300010000000600000000000000','hex');
  const tagged=Buffer.concat([bytes.subarray(0,2),tag,bytes.subarray(2)]);
  const turned=decodeImage(tagged);
  assert.equal(turned.orientedSourceAspectRatio,.5);
  assert.deepEqual(Buffer.from(turned.rgba,'base64').subarray(255*256*4,255*256*4+4),Buffer.from(source.rgba,'base64').subarray(255*4,256*4));
  assert.throws(()=>decodeImage(Buffer.concat([bytes.subarray(0,2),tag,tag,bytes.subarray(2)])));
  assert.throws(()=>decodeImage(bytes.subarray(0,-2)));
  png[42]^=1;
  assert.throws(()=>decodeImage(png));
  assert.throws(()=>decodeImage(new Uint8Array(8*1024*1024+1)));
});
import {outline} from '../src/tools/wall-art/assets/outline.ts';

test('WA-ASSET AC-7: reconstruct saved rings from descriptors before accepting a digest',()=>{
  const d=proposeUpgradeV7(catalogue[0].definition);
  const source='<svg viewBox="0 0 20 10"><rect width="20" height="10" rx="2"/></svg>';
  const payload=outline(parseSVG(new TextEncoder().encode(source)),d.parameters.width,d.parameters.height,d.outlineFit);
  const id=assetId(payload);
  d.outlineAssetId=id;d.assets[id]=payload;
  const bytes=serializeVersionedDesign(d);
  assert.deepEqual(parseSavedDesign(bytes),d);
  assert.ok(!new TextDecoder().decode(bytes).includes('<svg'));
  const resized=resizeOutline({...d,parameters:{...d.parameters,width:100,height:100}});
  assert.deepEqual(parseSavedDesign(serializeVersionedDesign(resized)),resized);
  assert.equal(shared(share(portable(resized))).design,portable(resized));
  payload.rings[0].points[0][0]+=.01;
  const bad=assetId(payload);
  assert.throws(()=>serializeVersionedDesign({...d,assets:{[bad]:payload},outlineAssetId:bad}),/Inconsistent/);
});

test('WA-ASSET AC-2/3: inclusive ring and flattened vertex limits',()=>{
  const normalize=body=>outline(parseSVG(new TextEncoder().encode(`<svg viewBox="0 0 600 600">${body}</svg>`)),600,600,'contain');
  const squares=Array.from({length:257},(_,i)=>`<rect x="${2*i}" width="1" height="1"/>`);
  assert.equal(normalize(squares.slice(0,256).join('')).rings.length,256);
  assert.throws(()=>normalize(squares.join('')),/ring limit/);
  const polygon=n=>`<polygon points="${Array.from({length:n},(_,i)=>{
    const a=2*Math.PI*i/n;
    return `${300+290*Math.cos(a)},${300+290*Math.sin(a)}`;
  }).join(' ')}"/>`;
  assert.equal(normalize(polygon(2500)).rings[0].points.length,2500);
  assert.throws(()=>normalize(polygon(2501)),/vertex/);
});

test('WA-ASSET AC-1/2: nested islands, winding, containment and ambiguous edges',()=>{
  const normalize=(d,rule='evenodd')=>outline(parseSVG(new TextEncoder().encode(`<svg viewBox="0 0 200 100"><path fill-rule="${rule}" d="${d}"/></svg>`)),200,100,'contain');
  const outer='M0 0H200V100H0Z',inner='M10 10H50V50H10Z';
  const result=normalize(outer+inner+'M20 20H30V30H20Z');
  assert.equal(result.aspect,2);
  assert.deepEqual(result.rings.map(r=>r.parent),[null,0,null]);
  assert.deepEqual(result.rings[1].points[0],[.05,.9]);
  assert.equal(normalize(outer+inner,'nonzero').rings.length,1);
  assert.equal(normalize(outer+'M10 10V50H50V10Z','nonzero').rings.length,2);
  for(const path of [outer+'M0 5H10V10H0Z','M0 0L20 20H0L20 0Z','M0 0H20H10V10Z'])assert.throws(()=>normalize(path));
  const ellipse=normalize('M0 50A100 50 0 0 1 200 50A100 50 0 0 1 0 50Z');
  assert.ok(Math.abs(ellipse.aspect-2)<.001);
  assert.ok(outline(ellipse.shapes,800,400,'stretch').rings[0].points.length>ellipse.rings[0].points.length);
});

test('WA-ASSET AC-1/2: inert SVG allowlist rejects whole files, including unsafe siblings',()=>{
  const read=(s,viewport='viewBox="0 0 100 80"')=>parseSVG(new TextEncoder().encode(`<svg ${viewport}>${s}</svg>`));
  const rect='<rect width="10" height="5" rx="1"/>';
  const shapes=read(`<g fill-rule="evenodd" transform="translate(3,4) scale(2)">${rect}
    <circle r="2"/><ellipse rx="2" ry="1"/><polygon points="0,0 1,0 0,1"/>
    <path transform="rotate(90) matrix(1 0 0 1 0 0)" d="M0 0L1 1H0Z"/></g>`,'width="200px" height="150"');
  assert.equal(shapes.length,5);
  assert.ok(shapes.every(s=>s.evenodd));
  assert.deepEqual(shapes[0].loops[0].start,[5,4]);
  for(const sibling of ['<script/>','<style/>','<image/>','<use/>','<foreignObject/>','<text/>','<mask/>','<clipPath/>','<filter/>','<line/>','<polyline/>','<!DOCTYPE svg>','&input;','<g onclick="x"/>','<g fill="url(https://example.org)"/>','<g stroke="blue"/>','<g transform="scale(0)"/>','<g>'.repeat(16)+'</g>'.repeat(16),'<g/>'.repeat(10000)])assert.throws(()=>read(rect+sibling));
  for(const viewport of ['','width="1in" height="5"','width="100%" height="100%"','viewBox="0 0 0 2"'])assert.throws(()=>read(rect,viewport));
  assert.throws(()=>parseSVG(new Uint8Array(2*1024**2+1)),/2 MiB/);
});

test('WA-ASSET AC-1/2: absolute and relative curves retain reflections and transformed arc bases',()=>{
  const parse=d=>pathLoops(d,identity,new Budget());
  const relative='m1 2 1 1h3v2c0 1 1 2 2 2s2 1 3 0q1 1 2 0t2 0a2 2 0 0 1 4 0z';
  const absolute='M1 2L2 3H5V5C5 6 6 7 7 7S9 8 10 7Q11 8 12 7T14 7A2 2 0 0 1 18 7Z';
  assert.deepEqual(parse(relative),parse(absolute));
  const {curves}=parse(relative)[0];
  assert.deepEqual(curves[4].controls[0],[8,7]);
  assert.deepEqual(curves[6].controls[0],[13,6]);
  const m=compose([1,0,0,1,10,20],[2,0,1,-2,0,0]);
  assert.deepEqual(pathLoops(relative,m,new Budget())[0].curves.at(-1).controls,[[49,6],[4,0],[2,-4]]);
  for(const d of ['M0 0L1 1','M0 0L2Z','m0 0l1 2z3','M0 0A1 1 0 2 0 2 0Z','M0 0L1e309 0Z','M1 2P2 3z'])assert.throws(()=>parse(d));
  assert.throws(()=>compose(identity,[1,1,2,2,3,4]));
  assert.throws(()=>parse('M0 0'+'L1 2'.repeat(20000)+'Z'),/command limit/);
  assert.throws(()=>new Budget().list('1 '.repeat(100001)),/numeric limit/);
});

test('WA-ASSET AC-4/5: sampling preserves aspect, top, crop, quarter turns and letterboxes',()=>{
  const image=imageGrid(Uint8Array.of(255,0,0,255,0,0,255,255),2,1);
  const sample=options=>imageSampler(image,{...defaultImage,...options},100,100);
  assert.equal(sample({invertRelief:true})(0,40).height,0);
  assert.equal(sample({})(0,0).r,.5);
  assert.equal(sample({imageRotation:90})(0,50).b,1);
  assert.equal(sample({imageRotation:270})(0,50).r,1);
  assert.equal(sample({imageRotation:180,flipX:true})(-50,0).r,1);
  assert.equal(sample({fit:'stretch',crop:cropRect(1,0,2)})(-25,50).b,1);
  assert.equal(sample({fit:'cover'})(50,50).b,1);
  assert.equal(sample({invertRelief:true})(50,0).height,1-Math.fround(.0722));
});

test('WA-ASSET AC-7: offline grid and clamped crop survive re-edit without changing source bytes',()=>{
  const old=catalogue[0].definition,bytes=serializeVersionedDesign(old);
  const d=proposeUpgradeV7(old);
  const image=imageGrid(Uint8Array.of(255,0,0,255),1,1),id=assetId(image);
  d.assets[id]=image;d.imageAssetId=id;
  Object.assign(d.image,{colour:true,cropX:1,cropY:0,cropScale:2,crop:cropRect(1,0,2)});
  assert.deepEqual(d.image.crop,{x:.5,y:0,width:.5,height:.5});
  assert.deepEqual(parseSavedDesign(serializeVersionedDesign(d)),d);
  assert.deepEqual(serializeVersionedDesign(old),bytes);
  const project=fresh(portable(d));
  assert.throws(()=>share(project.design),/Save a project file/);
  const backup=encode(JSON.stringify({format:'wall-art-backup',version:1,projects:[project]}));
  assert.equal(batch(backup)[0].design,project.design);
  const card={id:'sample',author:'Test',title:'Grid',rights:'owner-cleared',design:project.design};
  assert.equal(gallery(encode(JSON.stringify([card])))[0].design,project.design);
  for(const change of [{cropScale:3},{cropX:Infinity},{imageRotation:45},{flipX:1}])assert.throws(()=>serializeVersionedDesign({...d,image:{...d.image,...change}}));
  assert.throws(()=>serializeVersionedDesign({...d,assets:{}}));
  assert.throws(()=>parseSavedDesign(new Uint8Array(16*1024*1024+1)),/16 MiB/);
});

test('WA-ASSET AC-4: box filter uses premultiplied linear light and top-first source aspect',()=>{
  const pixels=new Uint8Array(512*4);
  pixels.set([255,255,255,255,0,0,0,255,255,0,0,0,0,255,0,255]);
  const image=imageGrid(pixels,512,1);
  assert.equal(image.orientedSourceAspectRatio,512);
  assert.deepEqual([...Buffer.from(image.rgba,'base64').subarray(0,8)],[188,188,188,255,0,255,0,128]);
  assert.equal(Buffer.from(image.heights,'base64').readFloatLE(4),Math.fround(.7152*128/255));
});
test('WA-ASSET AC-5/7: reject inconsistent heights even with a matching digest',()=>{
  const image=imageGrid(Uint8Array.of(255,255,255,255),1,1);
  const id=assetId(image);
  assert.equal(assetId(validateImage(JSON.parse(JSON.stringify(image)),id)),id);
  const bad={...image,heights:image.rgba};
  assert.throws(()=>validateImage(bad,assetId(bad)),/Inconsistent/);
  for(const change of [{version:2},{orientedSourceAspectRatio:0},{rgba:''},{orientedSourceAspectRatio:2}])assert.throws(()=>validateImage({...image,...change},id));
  assert.throws(()=>imageGrid(new Uint8Array(),4097,1));
});
