// What a practice pirate or a simulated phone answers when a chapter has no better idea for it.
import type { Panel } from '../../shared/show.ts';
import { GOAL, START } from '../fog/bay.ts';

const WORDS = ['ein Fass voll Rum', 'sein Holzbein', 'den Schiffskoch', 'seine Schulden', 'drei Witwen', 'das Finanzamt', 'einen Bestatter', 'die Schwiegermutter'];
/** The answer to this panel, or undefined when there is nothing to answer */
export function answerOf(p: Panel, random: () => number): unknown {
  if (p.kind === 'choice') { const L = p.options.flatMap((o, i) => o.off ? [] : [i]); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [L[i], L[j]] = [L[j]!, L[i]!]; } return p.picks ? L.slice(0, p.picks) : L[0]; }
  if (p.kind === 'number') return numberAt(p, random());
  if (p.kind === 'text') return WORDS[Math.floor(random() * WORDS.length)]!.slice(0, p.most);
  if (p.kind === 'path') return [START, ...[74, 50, 26].map(y => [28 + random() * 44, y]), GOAL];
  if (p.kind === 'load') return Math.floor(random() * p.options.length);
  if (p.kind === 'stamp') return [Math.floor(random() * p.people.length)];
  if (p.kind === 'card') return p.seen ? undefined : true;
  if (p.kind === 'peep' || p.kind === 'poster') return true;
  if (p.kind === 'shout' || p.kind === 'shake') return .3 + random() * .7;
  return undefined;
}
/** For games in real time: what a simulated phone sends again and again. dt: seconds since the last time */
export function movesOf(p: Panel, dt: number, random: () => number): unknown {
  if (p.kind === 'spin') return p.go ? dt * (1.5 + random() * 2) : undefined;
  if (p.kind === 'deck') return p.role === 'hold' ? { hold: true } : p.wait ? undefined : p.role === 'call' ? p.taps && random() < dt ? { call: true } : undefined : random() < dt * .5 ? { did: Math.floor(random() * p.tools.length) } : undefined;
  if (p.kind === 'cannon') return random() < dt * 2 ? { aim: random() * 1.6 - .8 } : p.warn ? { duck: true } : random() < dt * .8 ? { duck: false } : p.gun === 'empty' ? random() < dt * .6 ? { loaded: true } : undefined : random() < dt * .6 ? { fire: true } : undefined;
  if (p.kind === 'buzzer') return p.state === 'go' && random() < dt * .15 ? true : undefined;
  if (p.kind === 'camera') return p.go && random() < dt * .1 ? { n: p.n } : undefined;
  if (p.kind === 'row') return p.go && random() < dt * .9 ? .6 + random() * .4 : undefined;
  return undefined;
}
/** The number at this place of the slider. k: from 0 to 1 */
export function numberAt(p: { min: number; max: number; step: number; curved?: boolean }, k: number): number {
  const q = p.curved ? k ** 2.4 : k, step = p.curved ? Math.max(p.step, niceStep(p.min + q * (p.max - p.min)) * p.step) : p.step; return Math.min(p.max, Math.max(p.min, Math.round((p.min + q * (p.max - p.min)) / step) * step));
}
/** The other way round */
export const placeOf = (p: { min: number; max: number; curved?: boolean }, n: number): number => { const q = Math.min(1, Math.max(0, (n - p.min) / (p.max - p.min || 1))); return p.curved ? q ** (1 / 2.4) : q; };
const niceStep = (n: number): number => n < 30 ? 1 : n < 100 ? 5 : n < 500 ? 10 : n < 2000 ? 50 : 100;
