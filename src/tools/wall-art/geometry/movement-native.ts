/** Resolve the field against the native footprint in assembly millimeters. */
import { makeLine, type Face } from 'replicad';
import type { Kernel } from '../../../shared/geometry/kernel.ts';
import { DesignError } from '../model/budget.ts';
import { movementAt, tipReach } from '../model/movement.ts';
import type { ParametersV4 } from '../model/parameters-v4.ts';
import { partTopologyKey } from '../model/part-identity.ts';
import type { BaseContour } from './layout-metadata.ts';
import { nativeBoolean } from './native-operations.ts';
import { nativeResources } from './native-resources.ts';

function firstExit(kernel: Kernel, face: Face, [x,y]: readonly [number,number], ux: number, uy: number, length: number) {
  const {own,dispose} = nativeResources();
  try {
    const ray = own(makeLine([x,y,0],[x+length*ux,y+length*uy,0]));
    const inside = own(nativeBoolean(kernel,'common',ray,face));
    const edges = inside.edges.map(own);
    // Concave footprints may have more than one interval on the same ray.
    const intervals = edges.map(edge => {
      const a = own(edge.startPoint), b = own(edge.endPoint);
      const u = (a.x-x)*ux+(a.y-y)*uy, v = (b.x-x)*ux+(b.y-y)*uy;
      return {start:Math.min(u,v),end:Math.max(u,v)};
    }).sort((a,b)=>a.start-b.start);
    const first = intervals[0];
    if (first && Math.abs(first.start)<1e-6 && first.end>1e-6 && first.end<length-1e-6 &&
        (!intervals[1] || intervals[1].start>first.end+1e-6)) return first.end;
    throw new DesignError('CONTOUR','Cannot certify the first movement boundary. Change the field direction.');
  } finally { dispose(); }
}

export function prepareMovement(kernel: Kernel, face: Face, base: BaseContour, anchor: readonly [number,number], p: ParametersV4) {
  const {ux,uy,magnitude,ring,requestedRatio} = movementAt(p,anchor,partTopologyKey(base));
  const span = Math.min(base.span.lower,base.span.neck ?? Infinity);
  const effectiveRatio = Math.max(requestedRatio,1.2/span);
  if (!(span>0 && effectiveRatio<=p.topRatio)) throw new DesignError('CONTOUR','Increase top ratio to keep at least 1.2 mm of material.');
  const boundary = magnitude ? firstExit(kernel,face,anchor,ux,uy,2*Math.hypot(p.width,p.height)) : 0;
  return {ring,effectiveRatio,resolve(height: number) {
    const reach = tipReach(p,magnitude,boundary,height);
    const displacement: [number,number] = [ux*reach.effective,uy*reach.effective];
    const requestedXY: [number,number] = [ux*reach.requested,uy*reach.requested];
    const limits:string[]=[];
    if(reach.effective<reach.requested)limits.push('lean angle');
    if(effectiveRatio>requestedRatio)limits.push('minimum width');
    return {...reach,anchor,requestedXY,displacement,requestedRatio,effectiveRatio,limits};
  }};
}
