/** Pure field evaluation at a certified assembly anchor (mm). */
import type { ParametersV4 } from './parameters-v4.ts';

function smooth(t: number) {
  return t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t);
}

function jitter(seed: number, key: string) {
  let state = 0x811c9dc5;
  for (const b of new TextEncoder().encode(`movement-v4|${seed}|${key}`)) state = Math.imul(state ^ b, 0x01000193);
  state = (state + 0x6d2b79f5) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (((t ^ (t >>> 14)) >>> 0) / 2 ** 31 - 1) * Math.PI / 6;
}

export function movementAt(p: ParametersV4, [x,y]: readonly [number,number], key: string) {
  let sx = 0, sy = 0, cx = 0, cy = 0, ring = 0;
  for (const q of [...p.points].sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)) {
    const dx = x - q.x, dy = y - q.y;
    let u: number, v: number, w: number;
    if (q.type === 'flow') {
      const angle = q.direction % 180 * Math.PI / 180;
      const sign = q.direction >= 180 && q.direction < 360 ? -1 : 1;
      u = angle === Math.PI/2 ? 0 : sign * Math.cos(angle);
      v = sign * Math.sin(angle);
      w = q.bandwidth === 0 ? 1 : 1 - smooth(2*Math.abs(dx*v-dy*u)/q.bandwidth);
    } else {
      const r = Math.hypot(dx,dy);
      if (!r) continue;
      const a = q.type === 'magnet' ? 1 : q.opening, b = 1-Math.abs(a);
      u = (-dy*b-a*dx)/r;
      v = (dx*b-a*dy)/r;
      w = 1 - smooth((r-q.radius)/q.fade);
      if (q.type === 'swirl' && p.calmRing) {
        w *= smooth(4*r/q.radius);
        ring = Math.max(ring, .15*(1-Math.abs(4*r/q.radius-2))*Math.min(1,Math.abs(q.strength)));
      }
    }
    const scale = w*q.strength*q.lean;
    const ax = u*scale-cx, ay = v*scale-cy;
    const nx = sx+ax, ny = sy+ay;
    cx = (nx-sx)-ax; cy = (ny-sy)-ay;
    sx = nx; sy = ny;
  }
  const length = Math.hypot(sx,sy), magnitude = Math.min(length,3);
  const angle = length && p.directionalJitter ? p.directionalJitter*jitter(p.movementSeed,key) : 0;
  const c = Math.cos(angle), s = Math.sin(angle);
  return { magnitude, ring, ux: length ? (sx*c-sy*s)/length : 0, uy: length ? (sy*c+sx*s)/length : 0,
    requestedRatio: p.topRatio*(p.sharpenStrongTips ? 1-.5*Math.min(1,magnitude) : 1) };
}

/** Lateral reach only; height is measured above the plinth at the anchor. */
export function tipReach(p: ParametersV4, magnitude: number, boundaryMm: number, heightMm: number) {
  const requested = magnitude * boundaryMm;
  const effective = p.shortenUnsupportedTips
    ? Math.min(requested, heightMm * Math.tan(p.maximumLeanAngle * Math.PI / 180)) : requested;
  return {requested, effective, requestedAngle: Math.atan2(requested,heightMm)*180/Math.PI,
    effectiveAngle: Math.atan2(effective,heightMm)*180/Math.PI};
}
