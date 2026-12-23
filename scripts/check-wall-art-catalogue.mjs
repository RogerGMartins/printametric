// Local WA-EDIT AC-4 qualification. Bound each recipe in a fresh native heap.
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {catalogue} from '../src/tools/wall-art/model/catalogue.ts';
import {loadKernel} from '../tests/support/wall-art-kernel.mjs';
import {partitionLayout} from '../src/tools/wall-art/geometry/layouts/partition.ts';
import {layoutParametersV3} from '../src/tools/wall-art/model/validation-v3.ts';
import {surfaceParameters} from '../src/tools/wall-art/model/parameters-v4.ts';
import {surfaceContourIdentity} from '../src/tools/wall-art/model/part-identity.ts';
import {buildPartV3} from '../src/tools/wall-art/geometry/generate-v3.ts';
import {createGlyphTemplates} from '../src/tools/wall-art/geometry/engraving.ts';
import {movementPairs,checkNativeClearance} from '../src/tools/wall-art/geometry/clearance.ts';
import {nativeTranslate,requireSolid} from '../src/tools/wall-art/geometry/native-operations.ts';

if(!process.argv[2]) {
  for(const {id} of catalogue){
    const result=spawnSync(process.execPath,[process.argv[1],id],{timeout:120000,stdio:'inherit'});
    if(result.status!==0){console.error(id,'failed',result.error?.message);process.exitCode=1;}
  }
} else {
  const {id,definition:{parameters:p}}=catalogue.find(item=>item.id===process.argv[2]);
  const kernel=await loadKernel();
  const {bases}=partitionLayout(kernel,layoutParametersV3(surfaceParameters(p)));
  const templates=createGlyphTemplates(kernel,()=>{}),ids=new Set(),placed=[];
  try {
    for(const base of bases){
      const {solid,part,assemblyBounds}=buildPartV3(kernel,p,surfaceContourIdentity(base,4),()=>{},templates);
      try{
        assert.ok(part.volume>0 && part.meshVolume>0 && Number.isFinite(part.surfaceMean));
        ids.add(part.id);
        placed.push({id:part.id,bounds:assemblyBounds,shape:requireSolid(nativeTranslate(kernel,solid,...part.translation))});
      }finally{solid.delete();}
    }
    assert.ok(ids.size>0 && ids.size===bases.length);
    let pairs=0;
    for(const [a,b] of movementPairs(placed)){
      checkNativeClearance(placed[a].shape,placed[b].shape,placed[a].id,placed[b].id);
      pairs++;
    }
    console.log(id,ids.size,'parts',pairs,'native pairs');
  }finally{templates.dispose();placed.forEach(item=>item.shape.delete());}
}
