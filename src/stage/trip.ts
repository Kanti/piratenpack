// Somebody of the crew sticks out a leg, and Captain IronTooth falls over it. It happens at the market, or in the tavern.
import { form, sat, sp, type Point } from './paintbox.js';
import { piece, type Card } from './cardboard.ts';
import { ease, easeMore } from './path.ts';
import { TRIP } from '../shared/show.ts';

/** How far he has walked and fallen, and how far the leg is out: from 0 to 1 */
export const tripping = (t: number): { walk: number; fall: number; leg: number } => ({ walk: ease(sat((t - TRIP.walks) / (TRIP.falls - TRIP.walks))), fall: sat((t - TRIP.falls) / (TRIP.lands - TRIP.falls)), leg: easeMore(sat((t - TRIP.foot) / .2)) * (1 - ease(sat((t - TRIP.back) / .3))) });
/** The leg with the boot. It starts at the hip and shows to the right. */
export function buildLeg(): Card {
  const cut = (g: CanvasRenderingContext2D, P: readonly (readonly number[])[], c: [string, string, string]) => form(g, sp(P as readonly Point[]), { c, ink: 5, n: 10 });
  return piece(216, 120, 24, 58, g => { cut(g, [[-14, -18], [60, -15], [112, -13, 1], [112, 15, 1], [56, 18], [-14, 18]], ['#6a6a88', '#4a4468', '#2c2140']); cut(g, [[100, -19, 1], [140, -20], [146, -44], [170, -46], [176, -12], [170, 21], [100, 21, 1]], ['#a8704a', '#7e4732', '#4c2c48']); }, { d: .14, n: 2 });
}
