/** Versioned editable definitions only. Geometry is always regenerated and validated. */
import { PARAMETER_NAMES, type Parameters } from './parameters.ts';
import { DesignError, LIMITS } from './budget.ts';
import { exactObject, validateParameters } from './validation.ts';
import { validateDesignDefinition, validateSavedDefinition, type SavedDefinition, type DesignDefinition } from './definition.ts';
import { PARAMETER_NAMES_V2 } from './parameters-v2.ts';
import { PARAMETER_NAMES_V3 } from './parameters-v3.ts';
import { PARAMETER_NAMES_V4 } from './parameters-v4.ts';
import {assetKeys} from '../assets/settings.ts';
export const assetFileBytes=16*1024*1024;

const envelopeKeys = ['format', 'formatVersion', 'modelSchemaVersion', 'generatorVersion', 'seed', 'parameters'];
const geometryKeys = PARAMETER_NAMES.filter(name => name !== 'seed');

export function validateDefinition(value: unknown): Parameters {
  const object = exactObject(value, envelopeKeys);
  if (object.format !== 'printametric-wall-art' || object.formatVersion !== 1 ||
      object.modelSchemaVersion !== 1 || object.generatorVersion !== 1) {
    throw new DesignError('VERSION', 'Only wall-art format 1, model schema 1 and generator 1 are supported.');
  }
  const parameters = exactObject(object.parameters, geometryKeys);
  return validateParameters({ ...parameters, seed: object.seed });
}

function decodeDesign(bytes: Uint8Array,allowAssets=false): unknown {
  if(bytes.length>assetFileBytes)throw new DesignError('FILE_SIZE','The design file exceeds 16 MiB.');
  if(bytes.length>LIMITS.fileBytes && (!allowAssets||!/^\s*\{\s*"format"\s*:\s*"printametric-wall-art"\s*,\s*"formatVersion"\s*:\s*1\s*,\s*"modelSchemaVersion"\s*:\s*[78]\s*,/.test(new TextDecoder().decode(bytes.subarray(0,512)))))
    throw new DesignError('FILE_SIZE','Only embedded asset designs can exceed 1 MiB.');
  let value: unknown;
  try { value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch { throw new DesignError('JSON', 'The file must contain complete UTF-8 JSON.'); }
  const inspect = (node: unknown, depth: number): void => {
    if (depth > LIMITS.depth) throw new DesignError('DEPTH', 'The file exceeds the nesting limit of 16.');
    if (!node || typeof node !== 'object') return;
    for (const [key, child] of Object.entries(node)) {
      if (['__proto__', 'constructor', 'prototype'].includes(key)) throw new DesignError('UNSAFE_KEY', 'The file contains an unsupported object key.');
      inspect(child, depth + 1);
    }
  };
  inspect(value, 0);
  return value;
}

/** Strict generator-1 entry point retained for compatibility callers. */
export function parseDesign(bytes: Uint8Array): Parameters { return validateDefinition(decodeDesign(bytes)); }

export function parseVersionedDesign(bytes: Uint8Array): DesignDefinition {
  return validateDesignDefinition(parseSavedDesign(bytes));
}

export function parseSavedDesign(bytes: Uint8Array): SavedDefinition {
  const decoded=decodeDesign(bytes,true);
  const schema=decoded && typeof decoded==='object' && 'modelSchemaVersion' in decoded && decoded.modelSchemaVersion;
  const assets=schema===7||schema===8;
  if(bytes.length>LIMITS.fileBytes&&!assets)throw new DesignError('FILE_SIZE','The design file exceeds 1 MiB.');
  const colour=schema===5||schema===6||assets||schema===9;
  if(colour&&Object.getOwnPropertyDescriptor(decoded,'generatorVersion')?.value!==(assets?6:schema===9?4:schema-1))throw new DesignError('VERSION','Unsupported generator for this schema.');
  const object = exactObject(decoded, schema===6||assets?[...envelopeKeys,'palette','frame','bed',...(assets?assetKeys:[]),...(schema===8?['bindings']:[])]:colour?[...envelopeKeys,'palette',...(schema===9?['blocks']:[])]:envelopeKeys);
  if (object.format !== 'printametric-wall-art' || object.formatVersion !== 1) throw new DesignError('VERSION', 'Only wall-art format 1 is supported.');
  if (!colour && (object.modelSchemaVersion !== object.generatorVersion || ![1, 2, 3, 4].includes(object.generatorVersion as number)))
    throw new DesignError('VERSION', 'Choose an exact supported wall-art model/generator pair: 1/1, 2/2, 3/3, 4/4, 5/4, 6/5 or 7/6.');
  const keys = colour || object.generatorVersion === 4 ? PARAMETER_NAMES_V4 : object.generatorVersion === 3 ? PARAMETER_NAMES_V3 : object.generatorVersion === 2 ? PARAMETER_NAMES_V2 : PARAMETER_NAMES;
  const parameters = exactObject(object.parameters, keys.filter(name => name !== 'seed'));
  return validateSavedDefinition({ modelSchemaVersion: object.modelSchemaVersion, generatorVersion: object.generatorVersion,
    parameters: { ...parameters, seed: object.seed }, ...(schema===9?{blocks:object.blocks}:{}),...(colour?{palette:object.palette}:{}),...(schema===6||assets?{frame:object.frame,bed:object.bed}:{}),
    ...(schema===8?{bindings:object.bindings}:{}),...(assets?Object.fromEntries(assetKeys.map(k=>[k,object[k]])):{}) });
}

export function serializeVersionedDesign(value: SavedDefinition): Uint8Array<ArrayBuffer> {
  const definition = validateSavedDefinition(value);
  if (definition.generatorVersion === 1) return serializeDesign(definition.parameters);
  if (definition.generatorVersion === 3) {
    const parameters = Object.fromEntries(PARAMETER_NAMES_V3.filter(name => name !== 'seed').map(name => [name, definition.parameters[name]]));
    return new TextEncoder().encode(JSON.stringify({ format: 'printametric-wall-art', formatVersion: 1,
      modelSchemaVersion: 3, generatorVersion: 3, seed: definition.parameters.seed, parameters }, null, 2) + '\n');
  }
  const { seed, ...parameters } = definition.parameters;
  return new TextEncoder().encode(JSON.stringify({ format: 'printametric-wall-art', formatVersion: 1,
    modelSchemaVersion: definition.modelSchemaVersion, generatorVersion: definition.generatorVersion, seed, parameters,
    ...('blocks' in definition?{blocks:definition.blocks}:{}),
    ...('palette' in definition?{palette:definition.palette}:{}),...('frame' in definition?{frame:definition.frame,bed:definition.bed}:{}),
    ...('bindings' in definition?{bindings:definition.bindings}:{}),...('assets' in definition?Object.fromEntries(assetKeys.map(k=>[k,definition[k]])):{}) }, null, 2) + '\n');
}

export function serializeDesign(value: Parameters): Uint8Array<ArrayBuffer> {
  const { seed, ...parameters } = validateParameters(value);
  return new TextEncoder().encode(JSON.stringify({ format: 'printametric-wall-art', formatVersion: 1,
    modelSchemaVersion: 1, generatorVersion: 1, seed, parameters }, null, 2) + '\n');
}
