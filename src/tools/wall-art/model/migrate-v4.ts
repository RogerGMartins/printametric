/** Build a proposal without accepting the intermediate surface projection. */
import { validateDesignDefinition } from './definition.ts';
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
