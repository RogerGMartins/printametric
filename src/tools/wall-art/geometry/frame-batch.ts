/** Archive frame tiles in assembly coordinates. Print transforms live on the map. */
import {makeBox,measureDistanceBetween} from 'replicad';
import type {Kernel} from '../../../shared/geometry/kernel.ts';
import {archiveNative,restoreNative} from '../../../shared/geometry/native-snapshot.ts';
import {DesignError} from '../model/budget.ts';
import {validateFrame} from '../model/frame.ts';
import {validateBed} from '../model/frame-bed.ts';
import {surfaceParameters,type ParametersV4} from '../model/parameters-v4.ts';
import {layoutParametersV3} from '../model/validation-v3.ts';
import type {BatchResult,FrameJob,FrameResult} from './batch-protocol.ts';
import {nativeBoolean,nativeTranslate} from './native-operations.ts';
import {pocketBacking} from './frame-native.ts';
import {tileFrame} from './frame-tiles.ts';
import {partitionLayout} from './layouts/partition.ts';
import {DEFAULT_PARAMETERS_V2} from '../model/parameters-v2.ts';
import {meshBoundarySurface} from './surface-mesh.ts';

export async function buildFrameBatch(kernel:Kernel,p:ParametersV4,job:FrameJob,result:BatchResult,check:()=>void){
  const f=validateFrame(job.frame,p),bed=validateBed(job.bed);
  if(!f.frameEnabled||job.parts.length!==job.bases.length||job.parts.some((a,i)=>a.part.id!==job.bases[i]?.id))
    throw new DesignError('FRAME','Expected matching accepted artwork and contours.');
  const backing=pocketBacking(kernel,layoutParametersV3(surfaceParameters(p)),job.bases,f,check,job.custom);
  try{
    // Plinths below the relief fit by construction. Only a raised rim or boss can reach the moving body.
    if(f.ribHeight+f.extraBorderHeight+backing.boss>=p.baseThickness){
      const box=backing.solid.boundingBox;
      const [[x,y],[u,v,w]]=box.bounds;box.delete();
      const mask=makeBox([x-1,y-1,p.baseThickness-.01],[u+1,v+1,w+1]);
      try{
        const rim=nativeBoolean(kernel,'common',backing.solid,mask);
        try{
          for(const {part,snapshot} of job.parts){
            check();
            const local=await restoreNative(kernel,snapshot,part.id);
            try{
              const placed=nativeTranslate(kernel,local,...part.translation);
              try{if(!(measureDistanceBetween(placed,rim)>.01))throw new DesignError('FRAME',`Lower the border or reduce movement at ${part.id}.`);}
              finally{placed.delete();}
            }finally{local.delete();}
          }
        }finally{rim.delete();}
      }finally{mask.delete();}
    }
    const {centers,exceptions,boss}=backing;
    const frame:FrameResult={centers,exceptions,boss,tiles:[],parts:[],coupon:[]};
    async function archive(tiles:ReturnType<typeof tileFrame>['tiles'],coupon:boolean){
    const target=coupon?frame.coupon:frame.parts;
    try{
      for(const {solid,...tile} of tiles){
        check();
        if(coupon)tile.id='coupon-'+tile.id;
        const {mesh,bounds,nativeVolume,meshVolume}=meshBoundarySurface({solid,physicalHeightErrorMm:0,profilePositionErrorMm:0});
        const snapshot=await archiveNative(kernel,solid,tile.id);
        if(!coupon)frame.tiles.push(tile);
        target.push({snapshot,assemblyBounds:bounds,clearanceHull:null,identification:{status:'map-only'},
          part:{id:tile.id,mapNumber:target.length+1,translation:[0,0,0],bounds,volume:nativeVolume,meshVolume,mesh}});
        result.triangles+=mesh.indices.length/3;
        result.retainedBytes+=snapshot.bytes.length+mesh.positions.byteLength+mesh.indices.byteLength+JSON.stringify(tile).length*2;
      }
    }finally{for(const t of tiles)t.solid.delete();}
    }
    await archive(tileFrame(kernel,backing,bed,check).tiles,false);
    // Two standard pockets isolate the selected gap, seat profile and plain seam.
    const fixture={...DEFAULT_PARAMETERS_V2,width:160,height:80,pitch:80,gap:p.gap};
    const {bases}=partitionLayout(kernel,fixture);
    if(bases.length!==2)throw new DesignError('FRAME','Expected two coupon pockets.');
    const coupon=pocketBacking(kernel,fixture,bases,{...f,hardware:f.hardware&&{...f.hardware,requestedHoleCount:2}},check);
    try{await archive(tileFrame(kernel,coupon,bed,check,true).tiles,true);}
    finally{coupon.solid.delete();}
    result.retainedBytes+=JSON.stringify([centers,exceptions]).length*2;
    result.frame=frame;check();
  }finally{backing.solid.delete();}
}
