/** Exact supported version pairs. This tool-local tag does not enter shared exporters. */
import { parameterDigest, type Parameters } from './parameters.ts';
import { PARAMETER_NAMES_V2, type ParametersV2 } from './parameters-v2.ts';
import { PARAMETER_NAMES_V3, type ParametersV3 } from './parameters-v3.ts';
import { validateParametersV3 } from './validation-v3.ts';
import { validateParameters } from './validation.ts';
import { validateParametersV2 } from './validation-v2.ts';
import { DesignError } from './budget.ts';
import { exactObject } from './validation.ts';
import { validateParametersV4, type ParametersV4 } from './parameters-v4.ts';

export type DesignDefinition = { modelSchemaVersion: 1; generatorVersion: 1; parameters: Parameters }
  | { modelSchemaVersion: 2; generatorVersion: 2; parameters: ParametersV2 }
  | { modelSchemaVersion: 3; generatorVersion: 3; parameters: ParametersV3 }
  | { modelSchemaVersion: 4; generatorVersion: 4; parameters: ParametersV4 };
import { validatePalette, type Palette } from './colour.ts';
export type ColourDesign = {modelSchemaVersion:5; generatorVersion:4; parameters:ParametersV4; palette:Palette};
import {validateFrame,type Frame} from './frame.ts';
import {validateBed,type Bed} from './frame-bed.ts';
export type FrameDesign={modelSchemaVersion:6;generatorVersion:5;parameters:ParametersV4;palette:Palette;frame:Frame;bed:Bed};
import {assetKeys,validateAssets,type AssetFields} from '../assets/settings.ts';
import {validateBindings,type Bindings} from '../integrations/materials.ts';
export type AssetDesign=Omit<FrameDesign,'modelSchemaVersion'|'generatorVersion'>&AssetFields&{generatorVersion:6}&({modelSchemaVersion:7}|{modelSchemaVersion:8;bindings:Bindings});
import {validateBlocks,type Blocks} from './blocks.ts';
export type BlockDesign=Omit<ColourDesign,'modelSchemaVersion'>&{modelSchemaVersion:9;blocks:Blocks};
export type SavedDefinition = DesignDefinition | ColourDesign | FrameDesign | AssetDesign | BlockDesign;

export function validateSavedDefinition(value: unknown): SavedDefinition {
  const schema=value && typeof value==='object' && Object.getOwnPropertyDescriptor(value,'modelSchemaVersion')?.value;
  if(schema===9){
    const d=exactObject(value,['modelSchemaVersion','generatorVersion','parameters','palette','blocks']);
    if(d.generatorVersion!==4)throw new DesignError('VERSION','Schema 9 requires generator 4.');
    const parameters=validateParametersV4(d.parameters),palette=validatePalette(d.palette),blocks=validateBlocks(d.blocks,parameters);
    const local=new Set(Object.values(blocks).flatMap(b=>b.colour?[b.colour]:[]));
    if(local.size+palette.bandCount>8)throw new DesignError('PARAMETER','Use at most eight palette bands and individual block colours combined.');
    return {modelSchemaVersion:9,generatorVersion:4,parameters,palette,blocks};
  }
  if(schema===7||schema===8){
    const d=exactObject(value,['modelSchemaVersion','generatorVersion','parameters','palette','frame','bed',...assetKeys,...(schema===8?['bindings']:[])]);
    if(d.generatorVersion!==6)throw new DesignError('VERSION',`Schema ${schema} requires generator 6.`);
    const parameters=validateParametersV4(d.parameters);
    const palette=validatePalette(d.palette);
    return {generatorVersion:6,parameters,palette,frame:validateFrame(d.frame,parameters),bed:validateBed(d.bed),...validateAssets(d,parameters),
      ...(schema===8?{modelSchemaVersion:8 as const,bindings:validateBindings(d.bindings,palette)}:{modelSchemaVersion:7 as const})};
  }
  if(value && typeof value==='object' && Object.getOwnPropertyDescriptor(value,'modelSchemaVersion')?.value===6){
    const d=exactObject(value,['modelSchemaVersion','generatorVersion','parameters','palette','frame','bed']);
    if(d.generatorVersion!==5)throw new DesignError('VERSION','Schema 6 requires generator 5.');
    const parameters=validateParametersV4(d.parameters);
    return {modelSchemaVersion:6,generatorVersion:5,parameters,palette:validatePalette(d.palette),frame:validateFrame(d.frame,parameters),bed:validateBed(d.bed)};
  }
  if(value && typeof value==='object' && Object.getOwnPropertyDescriptor(value,'modelSchemaVersion')?.value===5){
    const d=exactObject(value,['modelSchemaVersion','generatorVersion','parameters','palette']);
    if(d.generatorVersion!==4) throw new DesignError('VERSION','Schema 5 requires generator 4.');
    return {modelSchemaVersion:5,generatorVersion:4,parameters:validateParametersV4(d.parameters),palette:validatePalette(d.palette)};
  }
  return validateDesignDefinition(value);
}

export function validateDesignDefinition(value: unknown): DesignDefinition {
  const d = exactObject(value, ['modelSchemaVersion', 'generatorVersion', 'parameters']);
  if (d.modelSchemaVersion === 1 && d.generatorVersion === 1) return { modelSchemaVersion: 1, generatorVersion: 1, parameters: validateParameters(d.parameters) };
  if (d.modelSchemaVersion === 2 && d.generatorVersion === 2) return { modelSchemaVersion: 2, generatorVersion: 2, parameters: validateParametersV2(d.parameters) };
  if (d.modelSchemaVersion === 3 && d.generatorVersion === 3) {
    const parameters = validateParametersV3(d.parameters);
    return { modelSchemaVersion: 3, generatorVersion: 3, parameters };
  }
  if (d.modelSchemaVersion === 4 && d.generatorVersion === 4) return { modelSchemaVersion: 4, generatorVersion: 4, parameters: validateParametersV4(d.parameters) };
  throw new DesignError('VERSION', 'Only wall-art model/generator pairs 1/1, 2/2, 3/3 and 4/4 are supported.');
}

export function geometryDefinition(d:SavedDefinition):DesignDefinition {
  return 'palette' in d?{modelSchemaVersion:4,generatorVersion:4,parameters:d.parameters}:d;
}

export function definitionDigest(definition: SavedDefinition): string {
  const d = validateSavedDefinition(definition);
  // Image colour uses retained footprint means, just like a palette change.
  if(d.generatorVersion===6)return `wa-7-6:${JSON.stringify([d.parameters,d.frame,d.bed,d.outlineAssetId,d.outlineFit,d.imageAssetId,{...d.image,colour:false}])}`;
  if(d.generatorVersion===5)return `wa-6-5:${JSON.stringify([d.parameters,d.frame,d.bed])}`;
  if('blocks' in d)return `wa-9-4:${JSON.stringify([d.parameters,d.blocks])}`;
  if (d.generatorVersion === 4) return `wa-4-4:${JSON.stringify(d.parameters)}`;
  if (d.generatorVersion === 1) return parameterDigest(d.parameters);
  if (d.generatorVersion === 2) return `wa-2-2:${PARAMETER_NAMES_V2.map(name => d.parameters[name]).join(',')}`;
  return `wa-3-3:${PARAMETER_NAMES_V3.map(name => d.parameters[name]).join(',')}`;
}
