// The market: The crew frightens the trader. Who shouts louder can bid more. Each thing helps in one later chapter.
import type { Script, Show } from '../show/engine.ts';
import { TRIP } from '../../shared/show.ts';
import { GEAR, type Gear } from '../show/night.ts';
import { GOODS, type Line } from './lines.ts';

/** Everybody has this much, and the shout adds up to LOUD. Each bid is gone, also when somebody else wins. What is left at the end is worth nothing. */
export const FEAR = 100, LOUD = 50;
/** So long the crew can shout, and so long it can bid */
export const SHOUTS = 14, BIDS = 11;
/** When the crew lets the stranger go, everybody finds this much gold. */
export const FOUND = 10;
/** Who does not go to the place where a thing helps gets this much for it. */
export const BUY_BACK = 25;
export interface Sale { good: Gear; bids: [id: string, bid: number][]; winner: string | null }

/** many: so many things are for sale, and the golden telescope is always the last one */
export function* market(s: Show, many = 5): Script {
  const { night } = s, fear = new Map<string, number>(), loud = new Map<string, number>(), rest = (id: string) => fear.get(id) ?? FEAR, sales: Sale[] = [];
  s.panel = () => ({ kind: 'look', key: 'watch', title: 'Schau nach vorn!' });

  // The ship is in the water, and somebody watches it.
  s.play('arrive'); s.mood('all', 'joy'); yield 2.2; yield* s.say('k201'); s.mood('all', 'calm'); yield* s.say('k202');
  const fame = { text: 'Ruhm', small: 'Für alles, was ihr schafft', icon: 'star', tone: 'fame' } as const, gold = { text: 'Dublonen', small: 'Nur für echte Beute', icon: 'coin', tone: 'gold' } as const;
  yield* s.say('k235'); s.board({ slips: [fame] }); yield* s.say('k237'); s.board({ slips: [fame, gold] }); yield* s.say('k236', 'k238'); s.board(null);
  s.play('stranger'); yield 1.2; yield* s.say('k203');
  const stranger = (['chase', 'watch', 'ignore'] as const)[yield* s.decide('stranger', 'Was machen wir mit dem Fremden?', [{ text: 'Verjagen' }, { text: 'Beobachten' }, { text: 'Ignorieren' }], { says: 'k239' })]!; night.choices.stranger = stranger;
  s.play(stranger); if (stranger === 'chase') { s.mood('all', 'joy'); yield .6; yield* s.say('k204'); } else if (stranger === 'watch') { yield .8; yield* s.say('k205'); s.play('slips'); yield 2; } else { yield .4; yield* s.say('k206'); yield* s.pay(new Map(s.ids.map(id => [id, FOUND])), 2); }
  s.mood('all', 'calm'); night.remember('Was habt ihr mit dem Fremden am Schiff gemacht?', { chase: 'Verjagt', watch: 'Beobachtet', ignore: 'Ignoriert' }[stranger], ['Verjagt', 'Beobachtet', 'Ignoriert', 'Zum Essen eingeladen']);

  // The trader is afraid of everything that is loud.
  s.play('stall'); yield 1.6; yield* s.say('k207', 't207', 'k232', 't201', 'k208'); s.play('shout', { loud: {} }); s.mood('all', 'grim');
  const roars = yield* s.ask<number>({ seconds: SHOUTS, once: true, least: 1.5, panel: (_, a) => ({ kind: 'shout', key: 'shout', title: 'Brüll ihn an!', small: 'Halt das Handy vor den Mund und brüll, so laut und so lange du kannst.', done: a ?? null }), read: v => typeof v === 'number' && v >= 0 && v <= 1 ? v : undefined, bot: () => .25 + s.random() * .7, onAnswer: (id, v) => { loud.set(id, v); s.set({ loud: Object.fromEntries(loud), last: id }); } });
  for (const m of s.crew) fear.set(m.id, FEAR + Math.round(LOUD * (roars.get(m.id) ?? 0)));
  s.play('scared', { fear: Object.fromEntries(fear) }); s.tags(Object.fromEntries([...fear].map(([id, n]) => [id, { text: String(n) }]))); s.mood('all', 'joy'); const best = Math.max(0, ...roars.values()); yield 1.4; yield* s.say(best > .45 ? 'k209' : 'k210'); s.mood('all', 'calm'); yield* s.say('k211', 'k218');
  if (roars.size) { const [first] = [...roars].sort((a, b) => b[1] - a[1])[0]!; night.medal('market', 'Lauteste Kehle', 'hat am lautesten gebrüllt', roars); if (best > 0) night.remember('Wer hat auf dem Markt am lautesten gebrüllt?', s.name(first), s.crew.map(m => m.name)); }

  // One thing after the other. All bids come at the same moment.
  const pays = (bids: ReadonlyMap<string, number>) => { for (const [id, n] of bids) fear.set(id, rest(id) - n); };
  const goods = s.mix(GEAR.filter(g => g !== 'telescope')).slice(0, many - 1); let said = 0; const thanks: Line[] = ['t202', 't203', 't204'];
  for (const [i, good] of goods.entries()) {
    const G = GOODS[good]; s.tags(null); s.play('offer', { good, i, sale: null }); s.board({ big: G.name, small: G.helps, icon: good }); yield .5; yield* s.say(G.line!);
    const bids = yield* bid(s, good, i, rest, goods.length + 1 - i), winner = top(s, bids, loud); sales.push({ good, bids: [...bids], winner });
    show(s, bids, winner); pays(bids); s.play('sold', { sale: { good, winner } }); if (winner) { night.give(winner, good); s.mood([winner], 'joy'); yield .3; yield* s.call(`${s.name(winner)} bekommt ${ARTICLE[good]} ${G.name}!`, 'krakeel', .7); yield* s.say(thanks[said++ % 3]!); s.mood([winner], 'calm'); } else { yield .9; yield* s.say('t205'); }
  }

  // The golden telescope. But somebody else wants it too.
  s.tags(null); s.play('offer', { good: 'golden', i: goods.length, sale: null }); s.board({ big: 'Goldenes Fernrohr', small: GOODS.telescope.helps, icon: 'golden' }); yield .4; yield* s.say('k212', 'k231');
  const bids = yield* bid(s, 'telescope', goods.length, rest, 1), winner = top(s, bids, loud) ?? s.one(s.active).id; show(s, bids, winner); pays(bids); yield .3; yield* s.call(`${s.name(winner)} bekommt das goldene Fernrohr!`, 'krakeel', .9);
  s.board(null); s.play('shadow'); s.mood('all', 'fear'); yield 1.9; s.tags(null); s.play('ironTooth'); yield 1.7; yield* s.say('e201'); s.play('takes', { good: null }); yield .8; yield* s.say('t208'); s.play('mocks', { mocked: winner }); yield* s.say('e202', 'e206', 'k233');
  const telescope = (['shout', 'trip', 'ignore'] as const)[yield* s.decide('telescope', 'Eisenzahn geht mit eurem Fernrohr!', [{ text: 'Hinterherrufen' }, { text: 'Bein stellen' }, { text: 'Ignorieren' }], { says: 'k240' })]!; night.choices.telescope = telescope;
  const did = telescope === 'ignore' ? 'laughs' : telescope === 'trip' ? 'trips' : 'answers'; s.play(did, { did, by: s.one(s.active).id }); s.mood('all', telescope === 'trip' ? 'joy' : telescope === 'shout' ? 'grim' : 'sad'); yield telescope === 'trip' ? TRIP.says : .7; yield* s.say(telescope === 'trip' ? 'e204' : telescope === 'shout' ? 'e203' : 'e205');
  s.play('gone'); s.mood('all', 'calm'); yield 2.6; yield* s.say('k213', 't209', 'k234', 'k214'); s.play('dented', { good: 'telescope', sale: null }); yield* s.say('t206'); night.give(winner, 'telescope'); s.play('sold', { sale: { good: 'telescope', winner } }); s.mood([winner], 'relief'); yield 1.3;

  // What the oracle can ask later
  const left = new Map(s.crew.map(m => [m.id, rest(m.id)])); night.medal('market', 'Geizhals', 'hat am wenigsten ausgegeben', left);
  for (const q of s.mix(sales.filter(q => q.winner)).slice(0, 2)) night.remember(`Wer hat ${ARTICLE[q.good]} ${GOODS[q.good].name} gekauft?`, s.name(q.winner), s.crew.map(m => m.name));
  // These answers are different in each evening.
  const dear = [{ good: 'telescope' as Gear, bid: Math.max(0, ...bids.values()) }, ...sales.filter(q => q.winner).map(q => ({ good: q.good, bid: new Map(q.bids).get(q.winner!)! }))].sort((a, b) => b.bid - a.bid); if (dear[0] && dear[0].bid > (dear[1]?.bid ?? 0)) night.remember('Wofür hat auf dem Markt jemand am meisten geboten?', named(dear[0].good), s.mix(GEAR.filter(g => g !== dear[0]!.good)).slice(0, 4).map(named));
  night.remember(...TOOTH(telescope));
  s.play('leave', { good: null }); s.mood('all', 'joy'); yield* s.say('k215'); yield* s.leave();
}
/** What the crew has done when IronTooth took the telescope. The oracle asks about it. */
export const TOOTH = (did: 'shout' | 'trip' | 'ignore'): [string, string, string[]] => { const D = { shout: 'Ihm hinterhergerufen', trip: 'Ihm ein Bein gestellt', ignore: 'Gar nichts' }; return ['Was habt ihr gemacht, als Eisenzahn das Fernrohr nahm?', D[did], [...Object.values(D), 'Ihm die Hand geschüttelt']]; };
const named = (g: Gear): string => { const a = ARTICLE[g]; return `${a[0]!.toUpperCase()}${a.slice(1)} ${GOODS[g].name}`; };
const ARTICLE: Record<Gear, string> = { compass: 'den', telescope: 'das', rum: 'die', oilskin: 'den', eyepatch: 'die', parrotFood: 'das', sabre: 'den', powder: 'das', amulet: 'das', lockpick: 'den', mapScrap: 'den' };

/** left: so many things are still for sale. The practice pirates keep something for each of them. */
function bid(s: Show, good: Gear, i: number, rest: (id: string) => number, left: number): Script<Map<string, number>> {
  const key = `bid${i}`; return s.ask<number>({
    seconds: BIDS, least: 2, who: m => rest(m.id) > 0, others: () => ({ kind: 'look', key: 'broke', title: 'Nichts mehr übrig!', small: 'Vor dir hat er keine Angst mehr.' }), read: (v, id) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= rest(id) ? v : undefined, bot: id => s.random() < .2 ? 0 : Math.round(rest(id) * Math.min(1, s.random() * 2 / left)),
    panel: (id, a) => ({ kind: 'number', key, title: GOODS[good].name, small: GOODS[good].helps, min: 0, max: rest(id), step: 1, start: 0, unit: `von ${rest(id)}`, done: a ?? null, send: 'Bieten' }),
  });
}
/** The highest bid wins. When two are equal, the louder one gets it. */
function top(s: Show, bids: ReadonlyMap<string, number>, loud: ReadonlyMap<string, number>): string | null { const L = [...bids].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || (loud.get(b[0]) ?? 0) - (loud.get(a[0]) ?? 0)); return L[0]?.[0] ?? null; }
function show(s: Show, bids: ReadonlyMap<string, number>, winner: string | null): void { s.tags(Object.fromEntries(s.crew.map(m => [m.id, { text: bids.get(m.id) ? `−${bids.get(m.id)}` : '0', tone: m.id === winner ? 'gold' as const : undefined }]))); }
