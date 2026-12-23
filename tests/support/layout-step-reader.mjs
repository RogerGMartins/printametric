// Verify independent STEP tessellation in its own heap. Only bounds cross back.
import assert from 'node:assert/strict';
import { parentPort, workerData } from 'node:worker_threads';
import initReader from 'occt-import-js';
import { removeCollapsedTriangles } from '../../src/tools/wall-art/geometry/surface-mesh.ts';
import { validateMesh, weldMesh } from '../../src/shared/geometry/validate-mesh.ts';

const {step,surface,count}=workerData;
const reader=await initReader();
const independent=reader.ReadStepFile(step,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:.01,angularDeflection:Math.PI/36});
assert.equal(independent.success,true);
assert.equal(independent.meshes.length,count);
const parts=independent.meshes.map(mesh=>{
  // The independent tessellation allowance does not apply to canonical exports.
  const imported=surface?removeCollapsedTriangles({vertices:mesh.attributes.position.array,triangles:mesh.index.array}).mesh
    :weldMesh(mesh.attributes.position.array,mesh.index.array);
  const checked=validateMesh(imported,surface?500_000:100_000);
  return {bounds:checked.bounds,translation:[0,0,0]};
});
parentPort.postMessage(parts);
