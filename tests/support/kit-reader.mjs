// Compare independently tessellated native plate solids against both mesh formats.
import {Worker} from 'node:worker_threads';
import {readFileSync} from 'node:fs';
import {once} from 'node:events';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {unzipSync,strFromU8} from 'fflate';
import assert from 'node:assert/strict';

function plate(format){
  const entries=unzipSync(readFileSync(`${process.argv[2]}/${format}.zip`));
  const {parts}=JSON.parse(strFromU8(entries['manifest.json']));
  assert.equal(parts.length,4);
  assert.equal(new Set(parts.map(p=>p.file)).size,1);
  return entries[parts[0].file];
}
const reader=new Worker(new URL('./layout-step-reader.mjs',import.meta.url),{workerData:{step:plate('step'),surface:true,count:4}});
const [solids]=await once(reader,'message');
const mesh=new STLLoader().parse(plate('stl').buffer);
mesh.computeBoundingBox();
const xml=strFromU8(unzipSync(plate('3mf'))['3D/3dmodel.model']);
assert.match(xml,/unit="millimeter"/);
const objects=[...xml.matchAll(/<object\b[^>]*>(.*?)<\/object>/gs)];
assert.equal(objects.length,4);
const offsets=[...xml.matchAll(/<item objectid="(\d+)" transform="1 0 0 0 1 0 0 0 1 ([^"]+)"/g)];
assert.equal(offsets.length,4);
const all=[];
for(const [i,[,object]] of objects.entries()){
  const t=offsets[i][2].split(' ').map(Number);
  const vertices=[...object.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"\/>/g)].map(m=>m.slice(1).map((v,j)=>Number(v)+t[j]));
  all.push(...vertices);
  // The 100 mm square fixture has two equal cells per axis and a 2.5 mm gap allowance per cell.
  for(const axis of [0,1]){
    const coords=vertices.map(v=>v[axis]);
    assert.ok(Math.abs(2*(Math.max(...coords)-Math.min(...coords)+2.5)-100)<.001,'100 mm reference');
  }
  const index=solids.findIndex(({bounds})=>['min','max'].every(k=>bounds[k].every((x,i)=>Math.abs(Math[k](...vertices.map(v=>v[i]))-x)<.01)));
  assert.ok(index>=0,'3MF object missing from STEP');
  solids.splice(index,1);
}
for(const k of ['min','max'])mesh.boundingBox[k].toArray().forEach((x,i)=>{
  const coords=all.map(v=>v[i]);
  assert.ok(Math.abs(Math[k](...coords)-x)<.001,'STL plate bounds');
});
