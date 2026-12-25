import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogue} from '../src/tools/wall-art/model/catalogue.ts';
import {proposeUpgradeV7} from '../src/tools/wall-art/model/migrate-v4.ts';
import {definitionDigest} from '../src/tools/wall-art/model/definition.ts';
import {source,designOf,batch,encode,shared,share} from '../src/tools/wall-art/projects/document.ts';
import {materials,binding,emptyBindings} from '../src/tools/wall-art/integrations/materials.ts';
import {machines} from '../src/tools/wall-art/integrations/printers.ts';
import {defaultPrinter,preset,printer,pack} from '../src/tools/wall-art/kit/packing.ts';
import {mapping,writeOrca} from '../src/tools/wall-art/integrations/orca.ts';
import {unzipSync,strFromU8} from 'fflate';
import {fitIdentity,outputIdentity} from '../src/tools/wall-art/kit/identity.ts';

test('WA-INTEGRATE AC-8: each captured field invalidates the correct reviewed output',()=>{
  const doc={revision:1,bindings:emptyBindings(),frame:{enabled:true},printer:{density:1.24}};
  const profile=preset(defaultPrinter,'A1');
  const options={models:true,documents:true,editable:true,frame:false,format:'stl',paper:{paper:'A4',landscape:false,margin:10,overlap:10}};
  const inputs=[doc,1,profile,'[]',options,false,'en','orca-v1','PLA 1','accepted'];
  function keys([design,revision,p,z,...rest]){return outputIdentity(fitIdentity(JSON.stringify(design),revision,p,z),...rest);}
  const current=keys(inputs);
  assert.deepEqual(keys(structuredClone(inputs)),current);
  function check(value,path){
    if(value&&typeof value==='object'&&Object.keys(value).length){
      for(const k of Object.keys(value))check(value[k],[...path,k]);
      return;
    }
    const copy=structuredClone(inputs);
    const parent=path.slice(0,-1).reduce((v,k)=>v[k],copy);
    parent[path.at(-1)]=value===null?'bound':typeof value==='boolean'?!value:typeof value==='number'?value+1:Array.isArray(value)?[[1,2]]:value+'2';
    const next=keys(copy);
    assert.notEqual(next.projectKey,current.projectKey,path.join('.'));
    assert.equal(next.key===current.key,Number(path[0])>=7,path.join('.'));
  }
  check(inputs,[]);
});

test('WA-INTEGRATE AC-5: bed offsets, material identity and rejected projects',()=>{
  const mesh={positions:new Float32Array([0,0,0,10,0,0,0,10,0,0,0,10]),indices:new Uint32Array([0,2,1,0,1,3,0,3,2,1,2,3])};
  const parts=[2,7].map(slot=>({id:`part-${slot}`,mapNumber:slot,mesh,material:{slot,label:'PLA',colour:'#123456'}}));
  const printer=preset(defaultPrinter,'A1');
  const items=parts.map(p=>({id:p.id,group:p.material.slot,bounds:{min:[0,0,0],max:[10,10,10]}}));
  const plates=pack(items,printer);
  const input={parts,plates,printer,items,mapping:mapping(parts)};
  const files=unzipSync(writeOrca(input));
  const xml=strFromU8(files['3D/3dmodel.model']);
  assert.match(xml,/unit="millimeter"/);
  for(const [i,plate] of plates.entries()){
    const [x,y,z]=plate.items[0].translation;
    assert.ok(xml.includes(`partnumber="${parts[i].id}"`));
    assert.ok(xml.includes(`1 ${x+i*307.2} ${y} ${z}"`));
  }
  assert.deepEqual(JSON.parse(strFromU8(files['Metadata/project_settings.config'])).filament_diameter,['1.75','1.75']);
  for(const change of [{plates:[...plates,plates[1]]},{mapping:''},{printer:preset(printer,'P1S')},{plates:plates.slice(1)}])assert.throws(()=>writeOrca({...input,...change}));
  const sameBand=parts.map(p=>({...p,material:parts[0].material}));
  const sameItems=items.map(item=>({...item,group:2}));
  const [plate]=pack(sameItems,printer);
  const overlap={...plate.items[0],id:plate.items[1].id};
  assert.throws(()=>writeOrca({printer,parts:sameBand,items:sameItems,mapping:mapping(sameBand),
    plates:[{group:2,items:[plate.items[0],overlap]}]}),/Check fit/);
});

test('WA-INTEGRATE AC-1/2: both bindings survive offline replay without changing geometry',()=>{
  const d=proposeUpgradeV7(catalogue[0].definition),v={...d,modelSchemaVersion:8,bindings:emptyBindings()};
  assert.equal(new Set(materials.map(m=>m.materialId)).size,55);
  assert.equal(materials.filter(m=>m.family==='standard-pla').length,30);
  const digest=definitionDigest(d);
  for(const m of materials){
    v.bindings.bands[0]=binding(m);v.palette.colours[0]=m.previewColour;v.palette.labels[0]=m.displayName;
    assert.deepEqual(designOf(source(v)).bindings,v.bindings);
    v.bindings.frame=binding(m);v.palette.frameColour=m.previewColour;
    assert.deepEqual(designOf(source(v)).bindings,v.bindings);
    assert.equal(definitionDigest(v),digest);
  }
  v.bindings.frame.materialId='unknown';assert.throws(()=>source(v));
  v.bindings.frame.catalogueVersion='offline';assert.deepEqual(designOf(source(v)).bindings,v.bindings);
  const linked=shared(share(source(v)));
  const [restored]=batch(encode(JSON.stringify({format:'wall-art-backup',version:1,projects:[linked]})));
  assert.deepEqual(designOf(restored.design).bindings,v.bindings);
  assert.throws(()=>source({...v,bindings:{...v.bindings,frame:{...v.bindings.frame,slicerMaterialKey:'untrusted'}}}));
  v.bindings.frame.density=Infinity;assert.throws(()=>source(v));
  assert.throws(()=>source({...v,generatorVersion:7}));
});
test('WA-INTEGRATE AC-3/4: pinned profiles exclude unreachable space and reject overrides',()=>{
  assert.equal(Object.keys(machines).length,9);
  for(const name of Object.keys(machines)){
    const p=preset(defaultPrinter,name),item={id:'a',group:1,bounds:{min:[0,0,0],max:[10,10,p.bed.buildHeight-.01]}};
    const [a]=pack([item],p)[0].items;
    if(p.bed.keepouts.length)assert.ok(a.x>=18||a.y>=28);
    if(name==='H2D')assert.ok(a.x>=30);
    item.bounds.max[2]+=.01;assert.throws(()=>pack([item],p));
    assert.throws(()=>printer({...p,version:2}));
    assert.throws(()=>printer({...p,bed:{...p.bed,buildHeight:180.5}}));
  }
});
