// The end of the evening. The one with the most fame becomes the honorary captain, everybody else gets a medal, and the crew decides about the ship.
import type { Script, Show } from '../show/engine.ts';
import type { Panel, Slip } from '../../shared/show.ts';
import type { Choices } from '../show/night.ts';
import { LINES } from './lines.ts';
import { awards, titleOf, type Award } from './titles.ts';

/** Seconds: the numbers on the posters run up, the hat comes down, and the players look at their own poster */
export const WORTH = 4.4, HAT = 2.7, KEEP = 45;
export const KING = 'Ehrenkapitän';
/** Without the title, because that is already on the paper */
const rest = (line: string): string => { const t = (LINES as Record<string, string>)[line] ?? ''; return t.slice(t.indexOf('!') + 1).trim(); };

/** What becomes of the decisions of the crew, in the order of the evening */
export function taleOf(C: Choices): Slip[] {
  const L: (Slip | false | undefined)[] = [
    C.berta && { text: 'Berta', ...{ promise: { small: 'Ihr habt ihren Brief überbracht', tone: 'good' as const }, gold: { small: 'Ihr habt ihren letzten Lohn genommen' }, silent: { small: 'Sie ist noch immer sauer', tone: 'bad' as const } }[C.berta] },
    C.overboard && { text: 'Der Sturm', small: { rum: 'Ihr habt den Rum geopfert', balls: 'Ihr habt die Kanonenkugeln versenkt', box: 'Ihr habt Margaretes Stiefel versenkt' }[C.overboard], ...(C.overboard === 'box' && { tone: 'bad' as const }) },
    C.master && { text: 'Der Hafenmeister', ...{ truth: { small: 'Er liest wieder in alten Akten' }, invite: { small: 'Er hat endlich einmal geschossen', tone: 'good' as const }, circle: { small: 'Er wartet, dass ihr zurückkommt' } }[C.master] },
    C.spyFound !== undefined && { text: 'Der Spitzel', ...(C.spyFound ? { small: { plank: 'Er ist noch immer nass', mercy: 'Ihr habt ihm verziehen', double: 'Er hat für euch spioniert' }[C.spyFate ?? 'mercy'], tone: C.spyFate === 'plank' ? undefined : 'good' as const } : { small: 'Er ist euch entkommen', tone: 'bad' as const }) },
    C.ironTooth && { text: 'Eisenzahn', ...{ save: { small: 'Ihr habt ihn aus der Höhle geholt', tone: 'good' as const }, leave: { small: 'Ihr habt ihn liegen lassen', tone: 'bad' as const }, rob: { small: 'Ihr habt ihn ausgeraubt', tone: 'bad' as const } }[C.ironTooth] },
    C.krakeel && { text: 'Margarete', ...{ forgiven: { small: 'Sie hat Krakeel verziehen', tone: 'gold' as const }, exposed: { small: 'Sie kennt jetzt die Wahrheit' }, silent: { small: 'Sie wartet noch immer auf die Wahrheit', tone: 'bad' as const } }[C.krakeel] },
  ]; return L.filter(q => !!q);
}
export function* finale(s: Show): Script {
  const { night } = s, { fame, purse } = night, watch = (title = 'Schau nach vorn!', small?: string, glad?: boolean): Panel => ({ kind: 'look', key: `watch-${title}`, title, small, glad }), crew = s.crew.map(m => m.id), most = Math.max(...crew.map(id => fame.of(id)));
  // When two have the same fame, the hat falls on one of them.
  const king = s.one(crew.filter(id => fame.of(id) === most)), alone = crew.length === 1, others = alone ? crew : crew.filter(id => id !== king), won = awards(others, night.medals, L => s.mix(L)), all = new Map<string, Award>(won); if (!alone) all.set(king, { title: KING, why: 'hat den meisten Ruhm' });
  s.panel = () => watch(); s.set({ worth: Object.fromEntries(crew.map(id => [id, fame.of(id)])), awards: Object.fromEntries([...all].map(([id, a]) => [id, { title: a.title, icon: a.title === KING ? 'crown' : titleOf(a.title).icon }])), given: [], king: null, ironTooth: night.choices.ironTooth ?? null });

  // The sun comes up. Stars rain on the posters.
  s.play('dawn'); s.mood('all', 'joy'); yield 2.4; yield* s.say('k1401'); s.mood('all', 'calm'); s.play('posters'); yield 1.1; yield* s.say('k1402'); s.play('worth'); s.start('k1403'); if (!alone) s.soon(`${s.name(king)}!`); for (const id of others) s.soon(`${s.name(id)}!`); yield WORTH + 1;
  s.play('king', { king }); yield HAT; s.captain(king); s.mood('all', 'joy'); s.panel = id => id === king ? watch(`${KING}!`, alone ? undefined : 'Du hast den meisten Ruhm.', true) : watch(); s.play('crown'); yield 1; if (!alone) yield* s.call(`${s.name(king)}!`, 'krakeel', .2); yield* s.say(alone ? 'k1405' : 'k1404'); yield .6;

  // One medal after the other
  const given: string[] = []; s.mood('all', 'calm'); if (!alone) { s.play('craft'); yield* s.say('k1406'); }
  for (const id of others) {
    const { title } = won.get(id)!, { line } = titleOf(title); s.play('medal', { who: id }); yield crew.length > 6 ? 1.05 : 1.3; given.push(id); s.set({ given: [...given] }); s.mood([id], 'joy'); s.panel = q => given.includes(q) ? watch(`${won.get(q)!.title}!`, rest(titleOf(won.get(q)!.title).line), true) : q === king ? watch(`${KING}!`, undefined, true) : watch(); s.news = true; if (!alone) yield* s.call(`${s.name(id)}!`, 'krakeel', 0); yield* s.say(line); yield .25;
  }
  s.play('typical'); yield* s.say('k1407'); s.panel = () => watch();

  // The decisions of the crew and their results
  const tale = taleOf(night.choices); if (tale.length > 1) { s.mood('all', 'calm'); const told = tale.map(q => `${q.text}: ${q.small}.`); told.forEach(q => s.soon(q)); s.board({ big: 'Eure Geschichte' }); yield* s.say('k1484'); for (const [i, q] of told.entries()) { s.board({ big: 'Eure Geschichte', slips: tale.slice(0, i + 1), across: tale.length > 4 ? 3 : 2 }); yield* s.call(q, 'krakeel', i === told.length - 1 ? 2.8 : 1.5); } yield .8; s.board(null); }
  const { krakeel } = night.choices; if (krakeel) { s.mood('all', krakeel === 'forgiven' ? 'relief' : 'calm'); yield* s.say(krakeel === 'forgiven' ? 'k1480' : krakeel === 'exposed' ? 'k1481' : 'k1482'); if (krakeel !== 'silent' && night.choices.berta === 'promise') yield* s.say('k1483'); }

  // The ship
  s.mood('all', 'calm'); s.play('future'); const fate = (['sail', 'sell', 'sink'] as const)[yield* s.decide('future', 'Was wird aus der Rostigen Möwe?', [{ text: 'Weitersegeln', small: 'Es gibt noch viele Schätze', icon: 'sail' }, { text: 'Verkaufen', small: 'Vielleicht zahlt jemand etwas', icon: 'sign' }, { text: 'Versenken', small: 'Mit einem großen Knall', icon: 'sinks' }], { says: 'k1408' })]!; night.choices.future = fate;
  if (fate === 'sail') { s.play('sail'); s.mood('all', 'joy'); yield* s.say('k1409'); yield 1.6; }
  else if (fate === 'sell') { s.play('sell'); yield* s.say('k1410'); s.play('sold'); s.mood('all', 'grim'); yield 3.4; s.mood('all', 'relief'); yield* s.say('k1411'); }
  else { s.play('sink'); s.mood('all', 'fear'); yield 1; yield* s.say('k1412'); yield .5; s.play('float'); yield 1.7; s.mood('all', 'relief'); yield* s.say('k1413'); }

  // Ironteeth does not give up. And something comes with the waves.
  s.play('rival'); s.mood('all', 'calm'); yield 1.8; yield* s.say(({ save: 'e1414', leave: 'e1415', rob: 'e1416' } as const)[night.choices.ironTooth ?? 'rob']); if (night.choices.ironTooth === 'save') yield* s.say('e1418'); s.play('wave'); s.mood('all', 'joy'); yield* s.say('k1417'); yield .5;
  s.play('bottle'); s.mood('all', 'calm'); yield 1.9; yield* s.say('k1418'); s.play('letter'); yield 1; yield* s.say('k1419'); yield .8; s.play('shock'); s.mood('all', 'fear'); yield* s.say('k1420'); s.play('pack'); s.mood('all', 'grim'); yield* s.say('k1421');

  // The camera goes back until everybody sees how the theatre works. TV keeps what the crew has decided, for another evening.
  s.play('stage', { saved: { ...night.choices } }); s.mood('all', 'joy'); yield 4.6; yield* s.say('k1422'); yield 1.8; s.play('bow'); yield 2;
  const poster = (id: string, done = false): Panel => { const a = all.get(id); return a ? { kind: 'poster', key: 'poster', title: done ? 'Bis zum nächsten Mal!' : 'Dein Steckbrief', name: s.name(id), award: a.title, why: a.why, icon: a.title === KING ? 'crown' : titleOf(a.title).icon, fame: fame.of(id), gold: purse.of(id), done } : watch('Bis zum nächsten Mal!'); };
  yield* s.ask<true>({ seconds: KEEP, least: 9, once: true, read: v => v === true ? true : undefined, bot: () => true, panel: (id, a) => poster(id, a) }); s.panel = id => poster(id, true); yield .6; yield* s.leave();
}
