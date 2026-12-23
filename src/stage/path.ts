// How things move: soft starts and stops, and the way of the camera through its points.
import { sat } from './paintbox.js';

export type V3 = readonly [number, number, number];
/** A point of a camera path: [time, position, look-at point] */
export type Shots = readonly (readonly [number, V3, V3])[];
export const ease = (k: number): number => { k = sat(k); return k * k * (3 - 2 * k); };
/** Points on the floor: x and z */
export type Way = readonly (readonly [number, number])[];
export const longOf = (P: Way): number => P.reduce((a, p, i) => i ? a + Math.hypot(p[0] - P[i - 1]![0], p[1] - P[i - 1]![1]) : 0, 0);
/** Somebody walks from point to point, with a small hop for each step. gone: how far already. At the last point he stands. */
export function walk(P: Way, gone: number): { x: number; y: number; z: number } {
  let i = 0, rest = Math.max(0, gone); const long = (k: number) => longOf([P[k]!, P[k + 1]!]); while (i < P.length - 2 && rest > long(i)) rest -= long(i++);
  const a = P[i]!, b = P[i + 1]!, k = sat(rest / Math.max(.001, long(i))), ends = gone <= 0 || gone >= longOf(P); return { x: a[0] + (b[0] - a[0]) * k, y: ends ? 0 : Math.abs(Math.sin(gone * 1.15)) * .28, z: a[1] + (b[1] - a[1]) * k };
}
export const easeMore = (k: number): number => { k = sat(k); return k * k * k * (k * (k * 6 - 15) + 10); };
/** Position (j = 1) or look-at point (j = 2) at time t, as a smooth curve through all points */
export function pathAt(path: Shots, j: 1 | 2, t: number): number[] {
  let i = 0; while (i < path.length - 2 && t > path[i + 1]![0]) i++; const P = (n: number) => path[Math.max(0, Math.min(path.length - 1, n))]!, a = P(i), b = P(i + 1), z = P(i - 1), c = P(i + 2), T = b[0] - a[0], u = sat((t - a[0]) / T), u2 = u * u, u3 = u2 * u;
  return [0, 1, 2].map(k => { const q = k as 0 | 1 | 2, m0 = (b[j][q] - z[j][q]) / Math.max(.01, b[0] - z[0]) * T, m1 = (c[j][q] - a[j][q]) / Math.max(.01, c[0] - a[0]) * T; return (2 * u3 - 3 * u2 + 1) * a[j][q] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[j][q] + (u3 - u2) * m1; });
}
