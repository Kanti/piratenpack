// The last bet of the evening. Coins rain into the chest, everybody guesses how many, and gives some fame as a pledge. Then the coins are counted.
import type { Script, Show } from '../show/engine.ts';
import { names } from '../calls.ts';
import type { Panel } from '../../shared/show.ts';
import { WEIGHT, byPlace } from '../show/purse.ts';

/** Seconds: the coins fall, the chest stays open, to look through the keyhole, to guess, to choose the pledge, and to count */
export const RAIN = 5, OPEN = 4, OPEN_SHORT = 1.4, PEEP = 14, GUESS = 40, PLEDGE = 35, COUNT = 11;
/** How many coins are possible, and what the slider can do */
export const LEAST = 300, MOST = 880, FROM = 100, TO = 1000, MIDDLE = 550;
const PEEK = 5, CURSED = 1.5, SCRAP = 5, HINT = 200;
/** So many Dublonen one coin of the ghost can be worth. These are easy to multiply. */
const WORTH = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100];
/** Players without much fame also need something to bet. */
const POOR = 20;

/** What one coin is worth: together the treasure is about so large as all the fame and gold of the crew. Thus it is large for a good crew too. */
export function worthOf(count: number, crew: number): number { const q = crew / count; return WORTH.reduce((a, b) => Math.abs(b - q) < Math.abs(a - q) ? b : a); }
/** So long this one can look through the keyhole */
export const peekFor = (curses: number, scrap: boolean): number => Math.max(PEEK - 2 * CURSED, PEEK - curses * CURSED) + (scrap ? SCRAP : 0);
/** The smallest and the largest pledge: 20 to 40 percent. In a large crew the last three can risk 60. */
export function pledges(fame: number, brave: boolean): { least: number; most: number } { const least = Math.max(POOR, Math.round(fame * .2)); return { least, most: Math.max(POOR * 2, Math.round(fame * (brave ? .6 : .4))) }; }
/** Place 1 is the nearest one. The same distance gives the same place. */
export function placesOf(tips: ReadonlyMap<string, number>, count: number): Map<string, number> { const d = (id: string) => Math.abs(tips.get(id)! - count), L = [...tips.keys()]; return new Map(L.map(id => [id, 1 + L.filter(q => d(q) < d(id)).length])); }
/** How many times the pledge comes back: 2, 1 or 0. One player alone plays against the ghost. */
export function backFor(place: number, n: number, off: number): 0 | 1 | 2 { if (n === 1) return off <= .1 ? 2 : off <= .25 ? 1 : 0; return place === 1 ? 2 : n > 2 && place <= (n >= 8 ? 3 : 2) ? 1 : 0; }
/** The coins that are counted after this part of the time. It goes faster and faster. k: from 0 to 1 */
export const counted = (count: number, k: number): number => k >= 1 ? count : Math.floor(count * (Math.exp(2.6 * Math.max(0, k)) - 1) / (Math.exp(2.6) - 1));

export function* treasure(s: Show): Script {
  const { night } = s, { fame, purse } = night, watch = (title = 'Schau nach vorn!', small?: string, glad?: boolean): Panel => ({ kind: 'look', key: `watch-${title}`, title, small, glad }), count = LEAST + Math.floor(s.random() * (MOST - LEAST + 1)), seed = 1 + Math.floor(s.random() * 9000), robbed = night.choices.ironTooth === 'rob', open = (robbed ? OPEN_SHORT : OPEN) + (night.choices.asked === 'gold' ? 2 : 0) + (night.choices.berta === 'promise' ? 1.5 : 0); s.panel = () => watch();
  const worth = worthOf(count, s.crew.reduce((a, m) => a + fame.of(m.id) + purse.of(m.id), 0)); s.set({ count, seed, worth, rain: RAIN, long: COUNT, tips: {}, places: {}, robbed });

  // The smoke gets a face.
  s.play('smoke'); s.mood('all', 'fear'); yield 2.6; s.play('ghost'); yield* s.say('k1301', 'g1302'); s.play('friends'); yield* s.say('g1303', 'k1304', 'k1327'); s.mood('all', 'calm'); const more = yield* truth(s); s.play('demand'); yield* s.say('g1305'); if (robbed) { s.mood('all', 'sad'); yield* s.say('g1306'); }

  // Look into the chest
  s.mood('all', 'joy'); s.play('lid'); s.start('g1307'); yield 1.9; s.play('rain'); yield RAIN + open; s.play('shut'); yield .7; yield* s.say('g1308');
  const long = new Map<string, number>(), small = new Map<string, string>(); for (const m of s.crew) { const n = night.cursed(m.id), scrap = night.use(m.id, 'mapScrap'); long.set(m.id, peekFor(n, scrap)); const text = scrap ? 'Dein Kartenfetzen hält es länger offen.' : n ? 'Dein Fluch schließt es schneller.' : ''; if (text) small.set(m.id, text); }
  const peep = (id: string, over = false): Panel => over ? watch('Zu! Wie viele waren das?') : { kind: 'peep', key: 'peep', title: 'Finger aufs Schlüsselloch!', small: small.get(id), n: count, seed, seconds: long.get(id) ?? PEEK };
  s.play('peep'); s.panel = id => peep(id); yield* s.say('k1309'); yield* s.ask<true>({ seconds: PEEP, once: true, read: v => v === true ? true : undefined, bot: () => true, panel: (id, a) => peep(id, a) }); s.panel = () => watch();

  // How many are there?
  let between: string | undefined; if (night.choices.ironTooth === 'save') { const lo = Math.max(FROM, Math.round((count - 30 - s.random() * (HINT - 60)) / 10) * 10); between = `Eisenzahn sagt: ${lo} bis ${lo + HINT}`; const knows = `Es sind ${lo} bis ${lo + HINT} Münzen!`; s.soon(knows, 'ironTooth'); s.play('friend'); s.mood('all', 'relief'); yield* s.say('e1311'); s.board({ big: knows }); yield* s.call(knows, 'ironTooth', 2.1); yield .5; s.board(null); }
  s.play('guess'); s.mood('all', 'calm'); const tip = (a?: number): Panel => ({ kind: 'number', key: 'tip', title: 'Wie viele Münzen?', small: between, min: FROM, max: TO, step: 10, start: MIDDLE, unit: 'Münzen', done: a ?? null, send: 'Das ist mein Tipp' }); s.panel = () => tip(); s.board({ big: 'Wie viele Münzen sind in der Truhe?', small: between }); yield* s.say('k1310');
  const said = yield* s.ask<number>({ seconds: GUESS, panel: (_, a) => tip(a), read: inside(FROM, TO), bot: () => Math.min(TO, Math.max(FROM, Math.round(count * (.7 + s.random() * .6) / 10) * 10)) }); s.board(null);

  // Who does not answer still takes part. Else the best one could just wait.
  const all = s.active.map(m => m.id), n = all.length, tips = new Map(all.map(id => [id, said.get(id) ?? MIDDLE])), last = new Set(fame.ranking(all).slice(-3)), limits = new Map(all.map(id => [id, pledges(fame.of(id), n >= 8 && last.has(id))]));
  s.panel = () => watch(); s.play('pledge'); yield* s.say('g1312', 'g1354', n === 1 ? 'k1316' : n === 2 ? 'k1315' : n >= 8 ? 'k1314' : 'k1313');
  const laid = yield* s.ask<number>({ seconds: PLEDGE, who: m => limits.has(m.id), read: (v, id) => { const q = limits.get(id); return q && inside(q.least, q.most)(v); }, panel: (id, a) => { const q = limits.get(id)!; return { kind: 'number', key: 'pledge', title: 'Wie viel Ruhm setzt du?', small: `Dein Tipp: ${tips.get(id)} Münzen`, min: q.least, max: q.most, step: q.most - q.least > 60 ? 5 : 1, start: q.least, unit: 'Ruhm', done: a ?? null, send: 'Pfand abgeben' }; } });
  const pledge = new Map(all.map(id => [id, laid.get(id) ?? limits.get(id)!.least])), mine = (id: string) => tips.has(id) ? watch(`Dein Tipp: ${tips.get(id)}`, `Dein Pfand: ${pledge.get(id)} Ruhm`) : watch(); s.panel = mine; s.play('give', { tips: Object.fromEntries(tips) }); yield* s.praise(new Map(all.map(id => [id, -pledge.get(id)!])), 2.4);

  // The coins come out again, one after the other.
  yield* s.say('g1317'); s.mood('all', 'fear'); s.play('count'); yield COUNT + .5; const places = placesOf(tips, count), off = Math.abs(tips.get(all[0]!)! - count) / count, back = new Map(all.map(id => [id, backFor(places.get(id)!, n, off)])), first = all.filter(id => places.get(id) === 1), won = all.filter(id => back.get(id) === 2);
  s.play('stop', { places: Object.fromEntries(places), back: Object.fromEntries(back) }); const nearest = first.length > 1 ? `${names(first.map(id => s.name(id)))} waren am nächsten dran!` : `${s.name(first[0])} war am nächsten dran!`; s.soon(`Es waren ${count} Münzen!`); if (n > 1) s.soon(nearest); yield* s.say('g1318'); s.board({ big: `Es waren ${count} Münzen!` }); s.panel = id => { const b = back.get(id); return b === undefined ? watch() : b === 2 ? watch(n > 1 ? 'Du warst am nächsten dran!' : 'Ganz nah dran!', `Es waren ${count}, dein Tipp war ${tips.get(id)}.`, true) : watch(b ? 'Dein Pfand kommt zurück!' : 'Leider daneben!', `Es waren ${count}, dein Tipp war ${tips.get(id)}.`); };
  s.mood('all', 'sad'); s.mood(all.filter(id => back.get(id) === 1), 'relief'); s.mood(won, 'joy'); yield* s.call(`Es waren ${count} Münzen!`, 'krakeel', 1.6); s.play('near'); if (n > 1) { s.board({ big: `Es waren ${count} Münzen!`, small: nearest }); yield* s.call(nearest, 'krakeel', 2.4); } s.board(null);
  yield* s.say(n > 1 || won.length ? 'g1319' : back.get(all[0]!) ? 'g1322' : 'g1321'); yield* s.praise(new Map(all.map(id => [id, back.get(id)! * pledge.get(id)!]))); if (all.some(id => !back.get(id)) && n > 1) yield* s.say('g1320');
  if (n > 1) { night.medal('treasure', 'Goldnase', 'hat die Münzen am besten geschätzt', first.map(id => [id, 1] as const)); night.medal('treasure', 'Margaretes Liebling', 'hat ihr das größte Pfand geschenkt', all.map(id => [id, back.get(id) ? 0 : pledge.get(id)!] as const), 0); night.remember('Wer hat die Münzen am besten geschätzt?', s.name(first[0]), all.map(id => s.name(id))); }

  // She opens her hand, and the treasure rains on everybody.
  s.panel = () => watch(); s.mood('all', 'calm'); s.play('share'); yield* s.say('g1323'); const part = Math.floor(count * worth / n * more); s.mood('all', 'joy'); s.board({ big: `${count} Münzen, jede ${worth} Dublonen wert!`, small: `Das sind ${dots(count * worth)} Dublonen.` }); const value = `Jede ist ${worth} Dublonen wert! Zusammen sind das ${dots(count * worth)} Dublonen!`, each = `${dots(part)} Dublonen für jeden!`; s.soon(value); if (n > 1) s.soon(each); yield* s.say('g1325'); yield* s.call(value, 'krakeel', 1.4); if (more !== 1) { s.board({ big: more > 1 ? 'Und ein Viertel mehr für die Wahrheit!' : 'Ein Fünftel bleibt hier.', small: `${count} Münzen, jede ${worth} Dublonen wert` }); s.mood('all', more > 1 ? 'joy' : 'sad'); yield* s.say(more > 1 ? 'g1350' : 'g1351'); s.mood('all', 'joy'); } if (n > 1) { s.board({ big: each }); yield* s.say('g1326'); yield* s.call(each, 'krakeel', .4); }
  s.play('gold'); s.panel = id => tips.has(id) ? watch(`${dots(part)} Dublonen!`, 'Dein Anteil am Schatz', true) : watch(); yield* s.pay(new Map(all.map(id => [id, part])), 3.4); s.board(null);

  // The loot of the whole evening brings some more fame. Everybody sees who has how much.
  s.panel = id => tips.has(id) ? watch(`${dots(purse.of(id))} Dublonen`, 'Deine ganze Beute') : watch(); s.play('loot'); s.mood('all', 'calm'); s.tags(Object.fromEntries(all.map(id => [id, { text: dots(purse.of(id)), mark: 'coin' as const }]))); yield* s.say(n > 1 ? 'k1353' : 'k1354'); yield .8; s.tags(null); s.mood('all', 'joy'); yield* s.praise(byPlace(all.map(id => ({ id, score: purse.of(id) })), WEIGHT.middle), 3.2);
  s.panel = () => watch(); s.play('bye'); yield* s.say(night.choices.berta === 'promise' ? 'g1352' : 'g1324'); yield 1.4; yield* s.leave();
}
/** The last question. What Krakeel does then depends on how much he trusts the crew. It gives back the factor for the gold. */
function* truth(s: Show): Script<number> {
  const { night } = s, C = night.choices, sure = night.clues.size > 0; if (C.berta === 'promise') yield* s.say('g1330', 'g1331'); if (C.overboard && C.overboard !== 'box') { yield* s.say('k1332', 'g1333', 'k1334'); night.trust += 1; }
  s.mood('all', 'fear'); yield* s.say('g1335', 'k1336', 'g1337');
  const said = (['tell', 'cover', 'self'] as const)[yield* s.decide('truth', 'Wer hat damals geschrien?', [{ text: 'Es war Krakeel', small: sure ? 'Ihr habt die Spuren gesehen' : 'Ihr habt da so einen Verdacht' }, { text: 'Das wissen wir nicht', small: 'Ihr beschützt ihn' }, { text: 'Krakeel, sag es ihr', small: 'Er muss es selbst tun' }], { says: 'g1355', hint: s.secrets(night.trust > 0 ? 'Krakeel sieht euch an. Er holt tief Luft.' : 'Krakeel sieht euch nicht an. Er sieht zum Ausgang.', 'Margarete sieht nicht wütend aus. Sie sieht müde aus.', night.trust > 0 ? 'Ihr wart heute oft auf seiner Seite. Das hat er gemerkt.' : 'Ihr wart heute nicht oft auf seiner Seite. Das hat er gemerkt.') })]!; C.truth = said;
  const brave = said === 'self' ? night.trust > 0 : said === 'cover' && night.trust > 1; s.mood('all', 'calm');
  if (brave) { yield* s.say(said === 'self' ? 'k1347' : 'k1342', 'k1340', 'g1341', 'k1343', 'k1344'); s.mood('all', 'relief'); yield* s.say('g1344'); C.krakeel = 'forgiven'; s.note('Margarete verzeiht Krakeel.', 'good'); return 1.25; }
  if (said === 'tell') { yield* s.say('k1338', 'k1340', 'g1341', 'g1339'); C.krakeel = 'exposed'; s.note('Margarete kennt jetzt die Wahrheit.'); return 1; }
  if (said === 'cover') { yield* s.say('g1345', 'g1346'); C.krakeel = 'silent'; s.note('Margarete glaubt euch nicht.', 'bad'); return .8; }
  yield* s.say('k1348', 'g1349'); C.krakeel = 'silent'; s.note('Krakeel vertraut euch nicht genug.', 'bad'); return 1;
}
const inside = (min: number, max: number) => (v: unknown): number | undefined => typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : undefined;
const dots = (n: number): string => n.toLocaleString('de-DE');
