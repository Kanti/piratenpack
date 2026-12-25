// How long the evening is. The player who enlisted first chooses it. All chapters that are left share the time that is left, and each one gets its rounds from that.
import type { Length } from '../shared/show.ts';
import type { Station } from './evening.ts';
import { sailsTo } from './chart/rules.ts';

/** So many minutes the crew wants to play */
export const MINUTES: Record<Length, number> = { short: 45, middle: 55, long: 75 };
/** around: seconds of a chapter without its rounds. each: seconds of one round. It never has fewer rounds than least, and never more than most. */
export interface Need { around: number; each: number; least: number; most: number }
const fixed = (around: number): Need => ({ around, each: 0, least: 1, most: 1 });
/** Measured with crews that answer at normal speed. A test compares them with the scripts. */
export const NEEDS: Record<Station | 'yard', Need> = {
  yard: { around: 45, each: 88, least: 3, most: 5 }, market: { around: 125, each: 18, least: 4, most: 9 }, yarn: { around: 30, each: 70, least: 2, most: 7 }, guess: { around: 75, each: 38, least: 0, most: 7 }, wheel: fixed(90),
  fog: fixed(120), reef: fixed(200), storm: { around: 110, each: 14, least: 3, most: 6 }, customs: { around: 105, each: 65, least: 2, most: 4 }, glitter: { around: 110, each: 16, least: 3, most: 6 },
  spy: { around: 100, each: 22, least: 3, most: 5 }, duel: { around: 110, each: 5, least: 10, most: 20 }, oracle: { around: 125, each: 41, least: 4, most: 12 }, cave: { around: 130, each: 52, least: 2, most: 6 }, treasure: fixed(210), finale: fixed(165),
};
/** The flight before a station takes some seconds too. The chart takes a little more, but the crew hardly feels it. */
const SAIL = 6;
const sails = (s: Station | 'yard'): number => s !== 'yard' && sailsTo(s, false) ? SAIL : 0;
const shortest = (s: Station | 'yard'): number => { const q = NEEDS[s]; return sails(s) + (q.least ? q.around + q.each * q.least : 0); }, longest = (s: Station | 'yard'): number => { const q = NEEDS[s]; return sails(s) + q.around + q.each * q.most; };
/** left: seconds until the evening should be over. The answer is at least the smallest number of rounds, also when the crew is late. */
export function roundsOf(now: Station | 'yard', later: readonly Station[], left: number): number {
  const q = NEEDS[now]; return Math.round(q.least + (q.most - q.least) * partOf([now, ...later], left));
}
const partOf = (way: readonly (Station | 'yard')[], left: number): number => { const few = way.reduce((n, s) => n + shortest(s), 0), many = way.reduce((n, s) => n + longest(s), 0); return Math.max(0, Math.min(1, (left - few) / Math.max(1, many - few))); };
/** So many seconds the rest of the way takes, when the whole way fits into the evening */
export function planned(rest: readonly Station[], whole: readonly Station[], seconds: number): number { const part = partOf(['yard', ...whole], seconds); return rest.reduce((n, s) => n + shortest(s) + (longest(s) - shortest(s)) * part, 0); }
