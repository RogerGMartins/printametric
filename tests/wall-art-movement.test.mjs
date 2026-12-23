import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSavedDesign, serializeVersionedDesign } from '../src/tools/wall-art/model/design-file.ts';
import { definitionDigest } from '../src/tools/wall-art/model/definition.ts';
import { DEFAULT_PARAMETERS_V4 as base, newInfluence, resizeMovement, validateParametersV4 as validate } from '../src/tools/wall-art/model/parameters-v4.ts';
import { movementAt, tipReach } from '../src/tools/wall-art/model/movement.ts';
import { proposeUpgradeV4 } from '../src/tools/wall-art/model/migrate-v4.ts';
import { DEFAULT_PARAMETERS_V3 } from '../src/tools/wall-art/model/parameters-v3.ts';
import { DEFAULT_PARAMETERS_V2 } from '../src/tools/wall-art/model/parameters-v2.ts';
import { DEFAULT_PARAMETERS } from '../src/tools/wall-art/model/parameters.ts';
import { loadKernel } from './support/wall-art-kernel.mjs';
import { partitionLayout } from '../src/tools/wall-art/geometry/layouts/partition.ts';
import { buildPlanarFootprint } from '../src/tools/wall-art/geometry/surface-planar-native.ts';
import { meshBoundarySurface } from '../src/tools/wall-art/geometry/surface-mesh.ts';
import { buildBoundarySurface } from '../src/tools/wall-art/geometry/surface-boundary-native.ts';
import { makePolygon } from 'replicad';
import { prepareMovement } from '../src/tools/wall-art/geometry/movement-native.ts';
import { buildPartV3 } from '../src/tools/wall-art/geometry/generate-v3.ts';
import { movementPairs } from '../src/tools/wall-art/geometry/clearance.ts';

test('WA-MOVE-AC-6: sweep includes close tips and containment but skips separated heights',()=>{
  const box=(x,z=0)=>({id:String(x),bounds:{min:[x,0,z],max:[x+10,10,z+10]}});
  assert.deepEqual([...movementPairs([box(10.8),box(0),box(0,11),box(-11)])],[[1,0]]);
  assert.throws(()=>[...movementPairs([box(NaN)])],/Invalid native bounds/);
  assert.throws(()=>[...movementPairs(Array(640).fill(box(0)))],/candidate budget/);
});

const q = {...newInfluence(base,'a'),radius:20,fade:50};
test('WA-MOVE-AC-5/8: finished part matches v3 when neutral and reports actual travel', {timeout:30000}, async()=>{
  const kernel=await loadKernel();
  const cell=partitionLayout(kernel,{...DEFAULT_PARAMETERS_V2,width:100,height:100}).bases[0];
  const make=(version,p)=>{
    const part=buildPartV3(kernel,p,{...cell,id:cell.id.replace('g2',`g${version}`)},()=>{});
    try {return {mesh:part.part.mesh,movement:part.movement};} finally {part.solid.delete();}
  };
  const options={width:100,height:100,minimumRelief:10,depth:0,topRatio:.6};
  const upright=make(3,{...DEFAULT_PARAMETERS_V3,...options});
  assert.deepEqual(make(4,{...base,...options}),upright);
  const moved=make(4,{...base,...options,points:[{...q,type:'flow'}]});
  const cap=({mesh:{positions:v}})=>{
    const z=options.minimumRelief+(base.plinthEnabled?base.baseThickness:0);
    return Math.max(...v.filter((_,i)=>i%3===0 && Math.abs(v[i+2]-z)<.00001));
  };
  assert.ok(Math.abs(moved.movement.effective-10/Math.sqrt(3))<1e-6);
  assert.ok(Math.abs(cap(moved)-cap(upright)-moved.movement.effective)<.001);
  const curved=make(4,{...base,...options,minimumRelief:20,depth:2,stepBlend:0,planarTops:false,points:[{...q,type:'flow',strength:.1}]});
  assert.ok(curved.movement.displacement[0]>0);
  assert.deepEqual(curved.movement.requestedXY,curved.movement.displacement);
});
test('WA-MOVE-AC-4/5: first native exit across a notch, width and angle limits',async()=>{
  const kernel=await loadKernel();
  const face=makePolygon([[0,0,0],[30,0,0],[30,20,0],[20,20,0],[20,5,0],[14,5,0],[14,20,0],[0,20,0]]);
  const cell={id:'wa-g4-a:c0:i0',cellKey:'a',span:{lower:3,upper:3,neck:null}};
  const p={...base,topRatio:.6,sharpenStrongTips:true,points:[{...q,type:'flow'}]};
  try {
    const result=prepareMovement(kernel,face,cell,[4,10],p).resolve(10);
    assert.ok(Math.abs(result.requested-10)<1e-6);
    assert.ok(Math.abs(result.effective-10/Math.sqrt(3))<1e-6);
    assert.equal(result.requestedRatio,.3);
    assert.ok(Math.abs(result.effectiveRatio-.4)<1e-12);
    assert.throws(()=>prepareMovement(kernel,face,cell,[4,10],{...p,topRatio:.3}),/1.2 mm/);
  } finally {face.delete();}
});
const field = (point, x=10, y=0, settings={}) => movementAt(validate({...base,...settings,points:[{...q,...point}]}),[x,y],'cell');
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-12,`${a} vs ${b}`);

test('WA-MOVE-AC-1: exact 4/4 file round trip and point-sensitive digest',()=>{
  const design={modelSchemaVersion:4,generatorVersion:4,parameters:{...base,points:[q]}};
  const bytes=serializeVersionedDesign(design);
  const parsed=parseSavedDesign(bytes);
  assert.deepEqual(parsed,design);
  assert.deepEqual(serializeVersionedDesign(parsed),bytes);
  parsed.parameters.points[0].x=1;
  assert.notEqual(definitionDigest(parsed),definitionDigest(design));
  const envelope=JSON.parse(new TextDecoder().decode(bytes));
  const parse=changes=>parseSavedDesign(new TextEncoder().encode(JSON.stringify({...envelope,...changes})));
  assert.throws(()=>parse({generatorVersion:3}));
  assert.throws(()=>parse({parameters:{...envelope.parameters,points:[q,q]}}));
});

test('WA-MOVE-AC-1: upgrade proposals preserve old data and start neutral', () => {
  for (const [i,parameters] of [DEFAULT_PARAMETERS,DEFAULT_PARAMETERS_V2,DEFAULT_PARAMETERS_V3].entries()) {
    const original = structuredClone(parameters);
    const next = proposeUpgradeV4({modelSchemaVersion:i+1,generatorVersion:i+1,parameters});
    assert.equal(next.generatorVersion,4);
    assert.deepEqual(next.parameters.points,[]);
    assert.deepEqual(parameters,original);
    if(i===2) assert.deepEqual(next.parameters,base);
  }
});

test('WA-MOVE-AC-1/8: point limits, inactive values and atomic resize', () => {
  const points = Array.from({length:8},(_,i)=>newInfluence(base,String(i)));
  assert.deepEqual(validate({...base,points}).points,points);
  for(const bad of [[...points,q],[q,q],[{...q,id:''}],[{...q,direction:Infinity}],[{...q,x:NaN}],
    [{...q,bandwidth:-1}],[{...q,extra:0}],Array(2)]) assert.throws(()=>validate({...base,points:bad}));
  for(const movementSeed of [0,1.5,10000]) assert.throws(()=>validate({...base,movementSeed}));
  const p=validate({...base,width:500,height:500,points:[{...q,x:250,y:-250,bandwidth:100}]});
  assert.deepEqual(resizeMovement(p,{width:2000,height:1000}).points[0],{...q,x:1000,y:-500,bandwidth:200,radius:40,fade:100});
  assert.throws(()=>resizeMovement(p,{width:80,height:80}));
  assert.equal(p.points[0].radius,20);
});

test('WA-MOVE-AC-2: signed swirl, magnet fade and flow band',()=>{
  for(const [opening,x,y] of [[-1,1,0],[-.85,.85,.15],[0,0,1],[1,-1,0]]) {
    const f=field({opening}); near(f.ux*f.magnitude,x); near(f.uy*f.magnitude,y);
  }
  assert.equal(field({},0).magnitude,0);
  assert.equal(field({type:'magnet',strength:-10}).ux,1);
  for(const [x,w] of [[20,1],[45,.5],[70,0]]) near(field({type:'magnet'},x).magnitude,w);
  near(field({type:'flow',direction:360},0,200).ux,1);
  near(field({type:'flow',bandwidth:40},0,10).magnitude,.5);
  near(field({type:'flow',bandwidth:40},0,20).magnitude,0);
});

test('WA-MOVE-AC-3/4: cancellation, saturation, seeded rotation, ring and sharpening',()=>{
  const points=[q,{...q,id:'b',strength:-1}];
  const p={...base,points,directionalJitter:1};
  assert.equal(movementAt(p,[10,0],'a').magnitude,0);
  points.push({...q,id:'c',strength:10});
  const f=movementAt(p,[10,0],'a');
  assert.equal(f.magnitude,3);
  assert.deepEqual(f,movementAt({...p,points:[...points].reverse()},[10,0],'a'));
  assert.notDeepEqual(f,movementAt({...p,movementSeed:9999},[10,0],'a'));
  near(field({},10,0,{calmRing:true}).ring,.15);
  near(field({strength:0},10,0,{calmRing:true}).ring,0);
  near(field({lean:0}).magnitude,0);
  near(field({lean:3},10,0,{sharpenStrongTips:true}).requestedRatio,base.topRatio/2);
});

test('WA-MOVE-AC-5: zero degrees differs from disabled shortening',()=>{
  for(const maximumLeanAngle of [0,30,60]) {
    const p={...base,maximumLeanAngle};
    near(tipReach(p,3,10,10).effectiveAngle,maximumLeanAngle);
    near(tipReach({...p,shortenUnsupportedTips:false},3,10,10).effective,30);
  }
});

test('WA-MOVE-AC-5/6: native flat and tilted caps move with fixed roots; folded tilt rejects',{timeout:30000},async()=>{
  const kernel=await loadKernel();
  const cell=partitionLayout(kernel,{...DEFAULT_PARAMETERS_V2,width:100,height:100}).bases[0];
  const options={ratio:.6,concavity:2.2,baseThickness:3,top:[15,0,0]};
  const vertices=(top,displacement)=>{
    const candidate=buildPlanarFootprint(kernel,cell,{...options,top,displacement});
    try { return meshBoundarySurface(candidate).mesh.positions; }
    finally { candidate.solid.delete(); }
  };
  for(const top of [options.top,[15,.05,-.02]]) {
    const upright=vertices(top), moved=vertices(top,[5,-3]);
    assert.deepEqual(vertices(top,[0,0]),upright);
    for(const cap of [false,true]) {
      const extent=(v,axis,dx,dy)=>{
        const values=[];
        for(let i=0;i<v.length;i+=3) {
          const z=cap?top[0]+top[1]*(v[i]-dx)+top[2]*(v[i+1]-dy):0;
          if(Math.abs(v[i+2]-z)<.00001) values.push(v[i+axis]);
        }
        assert.ok(values.length>=4);
        return Math.max(...values);
      };
      for(const [axis,offset] of [5,-3].entries()) assert.ok(Math.abs(extent(moved,axis,5,-3)-extent(upright,axis,0,0)-(cap?offset:0))<.001);
    }
  }
  assert.throws(()=>vertices([15,.1,0],[200,0]),/unfolded flanks/);
});

test('WA-MOVE-AC-5: native curved cap keeps its height and shifts in XY',{timeout:30000},async()=>{
  const kernel=await loadKernel();
  const footprint=partitionLayout(kernel,{...DEFAULT_PARAMETERS_V2,width:100,height:100}).bases[0];
  const p={...DEFAULT_PARAMETERS_V3,width:100,height:100,planarTops:false,stepBlend:0,minimumRelief:20,depth:2,topRatio:.8};
  function peak(displacement){
    const candidate=buildBoundarySurface(kernel,p,{footprint,displacement});
    try {
      const v=meshBoundarySurface(candidate).mesh.positions;
      let best=0;
      for(let i=3;i<v.length;i+=3) if(v[i+2]>v[best+2]) best=i;
      return v.slice(best,best+3);
    } finally { candidate.solid.delete(); }
  }
  const upright=peak(), moved=peak([4,2]);
  for(const [i,offset] of [4,2,0].entries()) assert.ok(Math.abs(moved[i]-upright[i]-offset)<.001,`${upright} to ${moved}`);
});
