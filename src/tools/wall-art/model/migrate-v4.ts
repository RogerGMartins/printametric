/** Build a proposal without accepting the intermediate surface projection. */
import { validateDesignDefinition,validateSavedDefinition,type FrameDesign } from './definition.ts';
import {defaultBed} from './frame-bed.ts';
import {defaultFrame} from './frame.ts';
import {defaultImage} from '../assets/settings.ts';
import type {AssetDesign} from './definition.ts';

export function proposeUpgradeV7(input:unknown):AssetDesign {
  const previous=validateSavedDefinition(input);
  if(previous.modelSchemaVersion===7)throw Error('This design already supports assets.');
  const frame=previous.modelSchemaVersion===6?previous:proposeUpgradeV6(previous);
  return {...frame,modelSchemaVersion:7,generatorVersion:6,assets:{},outlineAssetId:null,imageAssetId:null,
    outlineFit:'stretch',image:structuredClone(defaultImage)};
}

export function proposeUpgradeV6(input:unknown):FrameDesign {
  const previous=validateSavedDefinition(input);
  if(previous.modelSchemaVersion>=6)throw Error('This design already supports frames.');
  const colour=previous.modelSchemaVersion===5?previous:proposeUpgradeV5(previous);
  return {...colour,modelSchemaVersion:6,generatorVersion:5,frame:{...defaultFrame},bed:structuredClone(defaultBed)};
}
import { proposeUpgradeV3 } from './migrate-v3.ts';
import { DEFAULT_MOVEMENT, validateParametersV4 } from './parameters-v4.ts';
import { defaultPalette } from './colour.ts';

export function proposeUpgradeV5(input:unknown) {
  const source=validateDesignDefinition(input);
  const {parameters}=source.generatorVersion===4?source:proposeUpgradeV4(source);
  return {modelSchemaVersion:5,generatorVersion:4,parameters,palette:defaultPalette()} as const;
}

export function proposeUpgradeV4(input: unknown) {
  const source = validateDesignDefinition(input);
  const surface = source.generatorVersion === 3 ? source : proposeUpgradeV3(source);
  return {modelSchemaVersion: 4, generatorVersion: 4,
    parameters: validateParametersV4({...surface.parameters, ...DEFAULT_MOVEMENT})} as const;
}
