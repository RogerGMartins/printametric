/** Crop is in the full, metadata-oriented source before rotation and fit. */
import {exactObject} from '../model/validation.ts';
import {assetId,validateImage,type ImageAsset} from './image.ts';
import {outline,validateOutline,type OutlineAsset} from './outline.ts';

export function cropRect(cropX:number,cropY:number,cropScale:number){
  const size=1/cropScale;
  const start=(v:number)=>Math.min(1-size,Math.max(0,v-size/2));
  return {x:start(cropX),y:start(cropY),width:size,height:size};
}
export const defaultImage={fit:'contain' as 'contain'|'cover'|'stretch',cropX:.5,cropY:.5,cropScale:1,
  crop:cropRect(.5,.5,1),imageRotation:0 as 0|90|180|270,flipX:false,flipY:false,invertRelief:false,
  relief:false,colour:false};
export type AssetFields={assets:Record<string,ImageAsset|OutlineAsset>;imageAssetId:string|null;outlineAssetId:string|null;
  outlineFit:'stretch'|'contain';image:typeof defaultImage};
export const assetKeys=['assets','imageAssetId','outlineAssetId','outlineFit','image'] as const;

/** Trusted edits only. File readers must verify the original rings before any resize. */
export function resizeOutline<T extends AssetFields & {parameters:{width:number;height:number}}>(design:T):T{
  const {outlineAssetId:id,parameters,outlineFit}=design;
  if(!id)return design;
  const original=design.assets[id];
  if(original?.kind!=='outline')throw Error('Missing outline.');
  const updated=outline(original.shapes,parameters.width,parameters.height,outlineFit);
  const key=assetId(updated),assets={...design.assets};
  delete assets[id];assets[key]=updated;
  return {...design,assets,outlineAssetId:key};
}

export function validateAssets(d:Record<string,unknown>,panel:{width:number;height:number}):AssetFields{
  const {imageAssetId:id,outlineAssetId,outlineFit}=d;
  if((outlineAssetId!==null&&(typeof outlineAssetId!=='string'||!/^[0-9a-f]{64}$/.test(outlineAssetId)||outlineAssetId===id))||(outlineFit!=='stretch'&&outlineFit!=='contain'))throw Error('Invalid outline reference.');
  if(id!==null&&(typeof id!=='string'||!/^[0-9a-f]{64}$/.test(id)))throw Error('Invalid image reference.');
  const data=exactObject(d.assets,[id,outlineAssetId].filter((key):key is string=>key!==null));
  const assets:AssetFields['assets']={};
  if(id)assets[id]=validateImage(data[id],id);
  if(outlineAssetId)assets[outlineAssetId]=validateOutline(data[outlineAssetId],outlineAssetId,panel,outlineFit);
  const v=exactObject(d.image,Object.keys(defaultImage));
  for(const key of ['flipX','flipY','invertRelief','relief','colour'])if(typeof v[key]!=='boolean')throw Error('Invalid image switch.');
  if(!id&&(v.relief||v.colour))throw Error('An image is required.');
  if(!['contain','cover','stretch'].includes(v.fit as string)||![0,90,180,270].includes(v.imageRotation as number))throw Error('Invalid image transform.');
  function number(key:string,min:number,max:number,units:number){
    const n=v[key];
    if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max||Math.round(n*units)/units!==n)throw Error(`Invalid ${key}.`);
    return n;
  }
  const crop=cropRect(number('cropX',0,1,100),number('cropY',0,1,100),number('cropScale',1,8,20));
  const actual=exactObject(v.crop,Object.keys(crop));
  for(const [k,n] of Object.entries(crop))if(actual[k]!==n)throw Error('Crop rectangle does not match the settings.');
  return {assets,imageAssetId:id,outlineAssetId,outlineFit,
    image:{...defaultImage,...v,crop}};
}
