// The chart between two stations: the posters show the new gold, and the ship sails on. Nobody has to do anything.
import type { Station } from '../evening.ts';
import type { Script, Show } from '../show/engine.ts';
import { ON_THE_WAY } from './lines.ts';

/** One piece of the journey. way: all stations so far, and the last one is where the ship is. was: the gold on the chart before this one */
export interface Leg { way: readonly Station[]; to: Station; around: boolean; first: boolean; was: ReadonlyMap<string, number> }
/** Before these stations the crew sees the chart. All others begin where the one before has ended. */
const SAILS: ReadonlySet<Station> = new Set(['wheel', 'fog', 'reef', 'customs', 'glitter', 'spy', 'cave']);
export const sailsTo = (s: Station, around: boolean): boolean => SAILS.has(s) || (s === 'storm' && around);
/** Seconds of a chart without a word about the gold */
export const SAIL = 11;
/** Seconds until all coins are counted, and at least so long the ship sails */
export const COUNT = 1.5, LONG = 4.6;

/** The first one has the most gold. With the same gold the order stays. */
export const ranked = (ids: readonly string[], gold: Record<string, number>): string[] => [...ids].sort((a, b) => (gold[b] ?? 0) - (gold[a] ?? 0));

export function* chart(s: Show, leg: Leg): Script {
  const { purse } = s.night, gold = Object.fromEntries(s.ids.map(id => [id, purse.of(id)])), was = Object.fromEntries(s.ids.map(id => [id, leg.first ? 0 : leg.was.get(id) ?? purse.of(id)])), old = ranked(s.ids, was)[0], best = ranked(ranked(s.ids, was), gold)[0];
  s.play('open', { way: leg.way, to: leg.to, around: leg.around, gold, was }); yield 1.2; if (leg.first) { yield* s.say('k1701'); s.play('posters'); yield .5; yield* s.say('k1702'); }
  const news = !leg.first && s.ids.length > 1 && !!best && best !== old && gold[best]! > (gold[old!] ?? 0); s.play('worth'); yield COUNT + (news ? .3 : .7); if (news) yield* s.call(`${s.name(best)} hat jetzt die meisten Dublonen!`);
  const line = ON_THE_WAY[leg.to], long = Math.max(LONG, line ? s.start(line) : 0); s.play('sail', { long }); yield long; yield* s.leave();
}
