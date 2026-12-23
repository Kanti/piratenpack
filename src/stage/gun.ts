// The cannons that the crew has painted: a round barrel with the drawing on it. The ship carries a row of them, and the crew fires with them in the duel.
import * as THREE from 'three';
import { HIGH, type Drawing } from '../shared/drawing.ts';
import { BARREL, MUZZLE, paintPart } from './drawing.ts';
import { pictureOf } from './pictures.ts';

type V3 = readonly [number, number, number];
/** at: the back end of the barrel. turn: how far it turns to the left, seen from above; 0 is to +x. long: from end to end */
export interface Place { at: V3; turn: number; long: number }
const ROUND = 18;

/** Some barrels as one piece. The drawing comes from the side, so it is the same on the left and on the right. */
export function barrels(places: readonly Place[]): THREE.BufferGeometry {
  const V: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], P = [...BARREL.map(([x, r]) => [x / 1000, r / 1000] as const), [.992, MUZZLE / 1000] as const, [MUZZLE_DEEP, MUZZLE / 1000] as const];
  for (const { at, turn, long } of places) {
    const c = Math.cos(turn), s = Math.sin(turn);
    // Each piece between two points has its own corners. So the rings have sharp edges.
    for (let i = 0; i + 1 < P.length; i++) {
      const [x0, r0] = P[i]!, [x1, r1] = P[i + 1]!, d = Math.hypot(x1 - x0, r1 - r0) || 1, nx = (r0 - r1) / d, nr = (x1 - x0) / d, first = V.length / 3;
      for (let j = 0; j <= ROUND; j++) { const a = j / ROUND * Math.PI * 2, up = Math.cos(a), out = Math.sin(a); for (const [x, r] of [[x0, r0], [x1, r1]] as const) { const X = x * long, Z = out * r * long; V.push(at[0] + X * c + Z * s, at[1] + up * r * long, at[2] - X * s + Z * c); const nz = nr * out; N.push(nx * c + nz * s, nr * up, -nx * s + nz * c); U.push(x, .5 + up * r * 1000 / HIGH.cannon); } }
      for (let j = 0; j < ROUND; j++) { const q = first + j * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
/** So far back is the dark end of the muzzle. */
const MUZZLE_DEEP = .93;
/** The dark in the muzzles */
export function muzzles(places: readonly Place[]): THREE.BufferGeometry {
  const V: number[] = [], I: number[] = []; for (const { at, turn, long } of places) { const c = Math.cos(turn), s = Math.sin(turn), x = (MUZZLE_DEEP + .02) * long, first = V.length / 3; V.push(at[0] + x * c, at[1], at[2] - x * s); for (let j = 0; j <= ROUND; j++) { const a = j / ROUND * Math.PI * 2, r = MUZZLE / 1000 * long, Z = Math.sin(a) * r; V.push(at[0] + x * c + Z * s, at[1] + Math.cos(a) * r, at[2] - x * s + Z * c); if (j < ROUND) I.push(first, first + j + 1, first + j + 2, first, first + j + 2, first + j + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export const gunPicture = (d: Drawing): THREE.CanvasTexture => pictureOf(d, () => paintPart('cannon', d, .9, true));
