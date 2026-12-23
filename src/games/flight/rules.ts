// The way between two stations without the chart: the picture goes up into the sky, and Krakeel flies ahead. He says where the ship goes and pulls a banner behind him: who has the most fame.
import type { Script, Show } from '../show/engine.ts';
import { ON_THE_WAY } from '../chart/lines.ts';
import { ranked, type Leg } from '../chart/rules.ts';

/** What stands on the banner: the one with the most fame. With the same fame there is no best one. */
export function bannerOf(names: ReadonlyMap<string, string>, fame: Record<string, number>): [string, string] {
  const [a, b] = ranked([...names.keys()], fame), n = fame[a!] ?? 0, dots = String(n).replace(/\B(?=(\d{3})+$)/g, '.'); return !a || !n ? ['Leinen los!', ''] : b && fame[b] === n ? ['Gleichstand!', `${dots} Ruhm`] : [b ? `${names.get(a)} führt!` : names.get(a)!, `${dots} Ruhm`];
}
export function* flight(s: Show, leg: Leg): Script {
  const fame = Object.fromEntries(s.ids.map(id => [id, s.night.fame.of(id)])), line = ON_THE_WAY[leg.to]; s.play('fly', { to: leg.to, banner: bannerOf(new Map(s.ids.map(id => [id, s.name(id)])), fame) }); yield 1; if (line) yield* s.say(line); yield .2; yield* s.leave();
}
