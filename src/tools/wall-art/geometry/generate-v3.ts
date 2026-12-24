/** Approved native generator-3 part path. The caller owns the returned final solid;
 * archived STEP and canonical preview/mesh exports all use this identified solid. */
import { deserializeShape, Face } from 'replicad';
import type { Kernel } from '../../../shared/geometry/kernel.ts';
import type { Bounds } from '../../../shared/geometry/types.ts';
import { DesignError } from '../model/budget.ts';
import { validateParametersV3 } from '../model/validation-v3.ts';
import { surfaceParameters, validateParametersV4 } from '../model/parameters-v4.ts';
import { prepareMovement } from './movement-native.ts';
import type {ImageField} from './image-moments.ts';
import { partTopologyKey } from '../model/part-identity.ts';
import type { BaseContour } from './layout-metadata.ts';
import type { CanonicalPartV2 } from './generate-v2.ts';
import type { GlyphTemplates } from './engraving.ts';
import { selectNativeAnchor } from './surface-anchor.ts';
import { nativeFootprintMoments } from './surface-footprint.ts';
import { buildPlanarFootprint } from './surface-planar-native.ts';
import { buildBoundarySurface } from './surface-boundary-native.ts';
import { identifyFootprintCandidate } from './surface-identification.ts';
import { surfaceErrorLedger } from './surface-error-ledger.ts';
import { meshBoundarySurface, type SurfaceMeshCandidate } from './surface-mesh.ts';
import { GENERATOR_3_SPIRAL_CENTER } from './spiral-center.ts';
import { nativeExtrude, nativeTranslate, requireSolid } from './native-operations.ts';

type Movement = ReturnType<ReturnType<typeof prepareMovement>['resolve']>;
export function buildPartV3(kernel: Kernel, input: unknown, source: BaseContour, charge: (count: number) => void, templates?: GlyphTemplates,image?:ImageField): CanonicalPartV2 & {movement?: Movement} {
  const v4 = source.id.startsWith('wa-g4-') ? validateParametersV4(input) : undefined;
  let p = v4 ? surfaceParameters(v4) : validateParametersV3(input);
  let movement: Movement | undefined;
  let sample: number | undefined;
  let imageMean:CanonicalPartV2['part']['imageMean'];
  if ((!v4 && !source.id.startsWith('wa-g3-')) || !Number.isSafeInteger(source.mapNumber) || source.mapNumber < 1 || source.mapNumber > 4000)
    throw new DesignError('IDENTITY', 'Surface generation requires a numbered native contour.');
  partTopologyKey(source);
  let bare: (SurfaceMeshCandidate & { translation?: [number, number, number] }) | undefined;
  let final: ReturnType<typeof identifyFootprintCandidate> | undefined;
  try {
    let field: ReturnType<typeof prepareMovement> | undefined;
    if (v4?.points.length) {
      const face = deserializeShape(source.nativeFace);
      try {
        if (!(face instanceof Face)) throw new DesignError('CONTOUR', 'Expected a native footprint face.');
        const anchor = selectNativeAnchor(kernel,face,source.centroid);
        field = prepareMovement(kernel,face,source,anchor.point,v4);
        p = {...p,topRatio:field.effectiveRatio};
      } finally { face.delete(); }
    }
    if (p.depth === 0 && p.minimumRelief === 0) {
      if (field) throw new DesignError('CONTOUR','Add relief before moving tips.');
      const face = deserializeShape(source.nativeFace);
      try {
        const local = nativeTranslate(kernel, face, -source.centroid[0], -source.centroid[1], 0);
        try { bare = { solid: requireSolid(nativeExtrude(kernel, local, p.baseThickness)), translation: [...source.centroid, 0],
          physicalHeightErrorMm: 0, profilePositionErrorMm: 0 }; }
        finally { local.delete(); }
      } finally { face.delete(); }
    } else if (p.depth === 0 || p.stepBlend === 1 || p.planarTops) {
      const face = deserializeShape(source.nativeFace);
      let anchor;
      try {
        if (!(face instanceof Face)) throw new DesignError('CONTOUR', 'Expected a native footprint face.');
        anchor = selectNativeAnchor(kernel, face, source.centroid);
      } finally { face.delete(); }
      const mean = p.depth === 0 && !v4 ? { mean: 0, error: 0,imageMean:undefined } : nativeFootprintMoments(kernel, source, p,
        { image,anchor: anchor.point, spiralCenter: GENERATOR_3_SPIRAL_CENTER, tolerance: .0001 / Math.max(p.depth, 1), charge });
      imageMean=mean.imageMean;
      sample = mean.mean;
      const fitted = p.depth !== 0 && p.planarTops && p.stepBlend !== 1 ? nativeFootprintMoments(kernel, source, p,
        { image:image?.relief?image:undefined,anchor: anchor.point, ratio: p.topRatio, plane: true, spiralCenter: GENERATOR_3_SPIRAL_CENTER, charge }) : undefined;
      const coefficients = fitted?.fitted?.coefficients ?? [mean.mean, 0, 0], blend = p.stepBlend;
      const z = (p.plinthEnabled ? p.baseThickness : 0) + p.minimumRelief;
      const h = blend * mean.mean + (1 - blend) * coefficients[0]!;
      const normalized = field?.ring ? Math.min(1,h+field.ring) : h;
      movement = field?.resolve(p.minimumRelief+p.depth*normalized);
      bare = { ...buildPlanarFootprint(kernel, { ...source, centroid: anchor.point }, {
        ...(movement ? {displacement:movement.displacement} : {}),
        ratio: p.topRatio, concavity: p.concavity, baseThickness: p.plinthEnabled ? p.baseThickness : 0,
        top: [z + p.depth * normalized,
          p.depth * (1 - blend) * coefficients[1]! / (fitted?.scale ?? 1), p.depth * (1 - blend) * coefficients[2]! / (fitted?.scale ?? 1)],
      }), translation: [...anchor.point, 0], physicalHeightErrorMm: p.depth * (blend * mean.error + (1 - blend) * (fitted?.fitted?.error ?? mean.error)) };
    } else {
      const curved = field;
      const boundary = buildBoundarySurface(kernel, p, { ...(image?.relief?{image}:{}),footprint: source, spiralCenter: GENERATOR_3_SPIRAL_CENTER, charge,
        ...(curved ? {ring:curved.ring,resolveReach(height: number) {
          movement = curved.resolve(height);
          return movement.displacement;
        }} : {}) });
      bare = boundary;
      sample = boundary.surfaceMean;
    }
    final = identifyFootprintCandidate(kernel, p, source, bare, templates);
    surfaceErrorLedger(kernel, final, p.topRatio);
    const checked = meshBoundarySurface(final), translation = final.translation;
    const box = final.solid.boundingBox;
    let assemblyBounds: Bounds;
    try {
      const [min, max] = box.bounds;
      assemblyBounds = { min: [min[0] + translation[0], min[1] + translation[1], min[2]],
        max: [max[0] + translation[0], max[1] + translation[1], max[2]] };
    } finally { box.delete(); }
    if(v4 && (sample===undefined||image&&!imageMean)){
      const moments=nativeFootprintMoments(kernel,source,p,{image,anchor:source.centroid,spiralCenter:GENERATOR_3_SPIRAL_CENTER,charge});
      sample??=moments.mean;imageMean=moments.imageMean;
    }
    const result: CanonicalPartV2 = { solid: final.solid, identification: final.identification, assemblyBounds, clearanceHull: null,
      part: { id: source.id, mapNumber: source.mapNumber, translation, bounds: checked.bounds, volume: checked.nativeVolume, mesh: checked.mesh,
        ...(imageMean?{imageMean}:{}),...(v4 ? {meshVolume:checked.meshVolume,surfaceMean:Math.max(0,Math.min(1,sample!+(field?.ring??0)))} : {}) } };
    final = undefined; return movement ? {...result,movement} : result;
  } catch(error) {
    const message=error instanceof Error?error.message:'Native surface construction failed.';
    throw new DesignError(error instanceof DesignError?error.code:'CAD',`Part ${source.mapNumber} (${source.id}): ${message}`,
      error instanceof DesignError?error.field:!p.plinthEnabled&&/material|height bounds|planar footprint parameters/.test(message)?'plinthEnabled':undefined);
  } finally { final?.solid.delete(); bare?.solid.delete(); }
}
