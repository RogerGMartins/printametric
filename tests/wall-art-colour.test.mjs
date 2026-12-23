import test from 'node:test';
import assert from 'node:assert/strict';
import {bandFor,colourHash,defaultPalette,validatePalette} from '../src/tools/wall-art/model/colour.ts';
import {definitionDigest,validateSavedDefinition} from '../src/tools/wall-art/model/definition.ts';
import {parseSavedDesign,serializeVersionedDesign} from '../src/tools/wall-art/model/design-file.ts';
import {proposeUpgradeV5} from '../src/tools/wall-art/model/migrate-v4.ts';
import {DEFAULT_PARAMETERS_V4} from '../src/tools/wall-art/model/parameters-v4.ts';
import {catalogue,adaptPreset,shortcuts} from '../src/tools/wall-art/model/catalogue.ts';

test('WA-EDIT AC-4: distinct round trips and size adaptation',()=>{
  assert.equal(new Set(catalogue.map(p=>p.id)).size,23);
  assert.equal(new Set(catalogue.map(p=>JSON.stringify(p.definition))).size,23);
  assert.deepEqual(catalogue.filter(p=>shortcuts.includes(p.id)).map(p=>p.id),['M1','M3','S1','S4','F1','F5']);
  for(const {definition} of catalogue)assert.deepEqual(parseSavedDesign(serializeVersionedDesign(definition)),definition);
  const d=catalogue[1].definition;
  assert.equal(adaptPreset(d,{width:1000,height:500}).parameters.points[0].x,-200);
  assert.throws(()=>adaptPreset(d,{width:100,height:100}));
  assert.equal(d.parameters.points[0].x,-100);
});

test('WA-EDIT AC-2/3: exact schema, geometry identity and eight retained slots',()=>{
  const old={modelSchemaVersion:4,generatorVersion:4,parameters:DEFAULT_PARAMETERS_V4};
  const d=proposeUpgradeV5(old);
  assert.deepEqual(d.parameters,old.parameters);
  for(let bandCount=1;bandCount<=8;bandCount++){
    const palette={...defaultPalette(),bandCount};
    palette.colours.fill('#ABCDEF');
    const saved={...d,palette};
    assert.equal(definitionDigest(saved),definitionDigest(old));
    assert.deepEqual(parseSavedDesign(serializeVersionedDesign(saved)),saved);
    for(let i=0;i<bandCount;i++) assert.equal(bandFor(palette,'A',(i+.5)/bandCount,[0,0],500,500),i+1);
    assert.equal(bandFor(palette,'A',1,[0,0],500,500),bandCount);
  }
  for(const bad of [{generatorVersion:3},{modelSchemaVersion:4},{selectedBand:2},{palette:null}]) assert.throws(()=>validateSavedDefinition({...d,...bad}));
  for(const bad of [{bandCount:0},{bandCount:9},{gradientAngle:NaN},{gradientAngle:7},{colourSeed:Infinity},{colourSeed:0},
    {assignment:'seed'},{frameColour:'#aabbcc'},{colours:Array(8)},{colours:[]},{labels:Array(8).fill('<b>')},{labels:Array(8).fill(' ')},{selectedBand:1}])
    assert.throws(()=>validatePalette({...defaultPalette(),...bad}));
});
test('WA-EDIT AC-3: hash vectors, axis projections and clipping',()=>{
  for(const [colourSeed,id,hash,band] of [[1,'A',1568978395,2],[1,'B',547930890,1],[9999,'A',1956209922,1]]){
    assert.equal(colourHash(`${colourSeed}:${id}:0`),hash);
    assert.equal(bandFor({...defaultPalette(),assignment:'random',colourSeed},id,0,[0,0],500,500),band);
  }
  for(const [gradientAngle,want] of [[0,1],[90,3],[180,3],[270,1],[360,1]])
    assert.equal(bandFor({...defaultPalette(),assignment:'gradient',gradientAngle},'A',0,[-200,100],400,200),want);
});
