/** Generator 4: assembly coordinates and distances in mm, angles in degrees. */
import { DesignError } from './budget.ts';
import { DEFAULT_PARAMETERS_V3, PARAMETER_NAMES_V3, type ParametersV3 } from './parameters-v3.ts';
import { exactObject } from './validation.ts';
import { validateParametersV3 } from './validation-v3.ts';

export type Influence = {
  id: string; type: 'swirl' | 'magnet' | 'flow'; x: number; y: number;
  strength: number; lean: number; radius: number; fade: number;
  opening: number; direction: number; bandwidth: number;
};
type Panel = Pick<ParametersV3, 'width' | 'height'>;
export function newInfluence({width, height}: Panel, id: string): Influence {
  const size = Math.min(width, height);
  return { id, type: 'swirl', x: 0, y: 0, strength: 1, lean: 1,
    radius: Math.max(20, size * .33), fade: Math.max(50, size * .17),
    opening: -.85, direction: 0, bandwidth: 0 };
}

export const DEFAULT_MOVEMENT = Object.freeze({ points: Object.freeze([]) as readonly Influence[],
  movementSeed: 1, directionalJitter: 0, calmRing: false, sharpenStrongTips: false,
  shortenUnsupportedTips: true, maximumLeanAngle: 30 } as {
    points: readonly Influence[]; movementSeed: number; directionalJitter: number;
    calmRing: boolean; sharpenStrongTips: boolean; shortenUnsupportedTips: boolean; maximumLeanAngle: number;
  });
export type ParametersV4 = ParametersV3 & typeof DEFAULT_MOVEMENT;
export const PARAMETER_NAMES_V4 = [...PARAMETER_NAMES_V3, ...Object.keys(DEFAULT_MOVEMENT)];
export const DEFAULT_PARAMETERS_V4 = Object.freeze({...DEFAULT_PARAMETERS_V3, ...DEFAULT_MOVEMENT});
// The editor starter is independent of versioned defaults used by presets and migrations.
export const STARTER_PARAMETERS = Object.freeze({
  ...DEFAULT_PARAMETERS_V4, width:250, height:250,
  family:'dome', minimumRelief:12, depth:43, plinthEnabled:false,
  concavity:1, topRatio:.1,
});

function number(p: Record<string, unknown>, key: string, min: number, max: number) {
  const value = p[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
    throw new DesignError('PARAMETER', `Set ${key} between ${min} and ${max}.`, key);
  return value;
}

export function surfaceParameters(p: ParametersV4) {
  return validateParametersV3(Object.fromEntries(PARAMETER_NAMES_V3.map(key => [key, p[key]])));
}

export function validateParametersV4(input: unknown): ParametersV4 {
  const p = exactObject(input, PARAMETER_NAMES_V4);
  const surface = surfaceParameters(p as ParametersV4);
  const {width, height} = surface;
  if (!Array.isArray(p.points) || p.points.length > 8 || Reflect.ownKeys(p.points).length !== p.points.length + 1)
    throw new DesignError('PARAMETER', 'Use a list of up to eight points.', 'points');
  const ids = new Set<string>();
  const points = Array.from({length: p.points.length}, (_, i): Influence => {
    const point = exactObject(Object.getOwnPropertyDescriptor(p.points, i)?.value, Object.keys(newInfluence(surface, '')));
    const {id, type} = point;
    if (typeof id !== 'string' || !/^[ -~]{1,64}$/.test(id) || ids.has(id))
      throw new DesignError('PARAMETER', 'Use unique printable ASCII point IDs of 1–64 characters.', 'points');
    ids.add(id);
    if (type !== 'swirl' && type !== 'magnet' && type !== 'flow') throw new DesignError('PARAMETER', 'Choose a movement type.', 'points');
    return {id, type, x: number(point,'x',-width/2,width/2), y: number(point,'y',-height/2,height/2),
      strength: number(point,'strength',-10,10), lean: number(point,'lean',0,3),
      radius: number(point,'radius',20,2000), fade: number(point,'fade',50,2000),
      opening: number(point,'opening',-1,1), direction: number(point,'direction',0,360),
      bandwidth: number(point,'bandwidth',0,Math.max(width,height))};
  });
  const movementSeed = number(p,'movementSeed',1,9999);
  if (!Number.isInteger(movementSeed)) throw new DesignError('PARAMETER','Use an integer movement seed.','movementSeed');
  const {calmRing, sharpenStrongTips, shortenUnsupportedTips} = p;
  if (typeof calmRing !== 'boolean' || typeof sharpenStrongTips !== 'boolean' || typeof shortenUnsupportedTips !== 'boolean')
    throw new DesignError('PARAMETER','Movement switches must be true or false.');
  return {...surface, points, movementSeed, calmRing, sharpenStrongTips, shortenUnsupportedTips,
    directionalJitter: number(p,'directionalJitter',0,1), maximumLeanAngle: number(p,'maximumLeanAngle',0,60)};
}

export function resizeMovement(p: ParametersV4, {width,height}: Panel) {
  const scale = Math.min(width,height) / Math.min(p.width,p.height);
  return validateParametersV4({...p, width, height, points: p.points.map(q => ({...q,
    x: q.x / p.width * width, y: q.y / p.height * height,
    radius: q.radius * scale, fade: q.fade * scale, bandwidth: q.bandwidth * scale}))});
}
