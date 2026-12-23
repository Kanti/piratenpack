// The spy on board. One of the crew works for IronTooth in secret, or two in a large crew. They pack crates, somebody puts bad fish in, and then all of them must talk.
import type { Script, Show } from '../show/engine.ts';
import { MOST, WEIGHT, baseShare } from '../show/purse.ts';
import type { Panel, Slip } from '../../shared/show.ts';

/** What the crew sees of one crate. packers: null when it was dark. fish: how many, or just 1 in a small crew */
export interface Crate { packers: string[] | null; fish: number }
export const spiesFor = (n: number): number => n >= 8 ? 2 : 1, packersFor = (n: number): number => n <= 4 ? 2 : n <= 7 ? 3 : 4, roundsFor = (n: number): number => n <= 7 ? 3 : 4;
/** From eight players on, the crew sees how many fish there are. */
export const counts = (n: number): boolean => n >= 8;
const PLANK = 20, PACKS = 32, TALKS = (n: number): number => n <= 4 ? 45 : n <= 7 ? 60 : 75;

/** Who packs in which round. All pack about the same number of times, and each spy packs often enough to do something. */
export function drawPackers(ids: readonly string[], spies: readonly string[], random: () => number, rounds = roundsFor(ids.length)): string[][] {
  const n = ids.length, each = packersFor(n), need = n <= 6 ? 2 : 1; let best: string[][] = [];
  for (let k = 0; k < 60; k++) {
    const done = new Map(ids.map(id => [id, 0])), P = Array.from({ length: rounds }, () => { const L = ids.map(id => ({ id, k: done.get(id)! + random() * .9 })).sort((a, b) => a.k - b.k).slice(0, each).map(q => q.id); for (const id of L) done.set(id, done.get(id)! + 1); return L; });
    best = P; if (spies.every(id => done.get(id)! >= need) && new Set(P.map(L => [...L].sort().join())).size >= Math.min(rounds, n)) break;
  } return best;
}
/** One letter from the name of the spy. It is in the names of some others too, but not of all. */
export function letterOf(name: string, others: readonly string[]): string | null {
  const own = [...new Set(name.toLocaleUpperCase('de'))].filter(c => /\p{L}/u.test(c)), n = others.length, count = (c: string) => others.filter(o => o.toLocaleUpperCase('de').includes(c)).length, L = own.map(c => ({ c, k: count(c) })).filter(q => q.k < n).sort((a, b) => Math.abs(a.k - n * .4) - Math.abs(b.k - n * .4)); return L[0]?.c ?? null;
}

export function* spy(s: Show, least = 3): Script {
  const { night } = s, watch = (): Panel => ({ kind: 'look', key: 'watch', title: 'Schau nach vorn!' }), real = s.ids; s.panel = watch; s.invite(3);
  const n = s.crew.length, many = spiesFor(n), rounds = Math.max(least, roundsFor(n)), spies = s.mix(s.active.map(m => m.id)).slice(0, many), isSpy = (id: string) => spies.includes(id), sees = counts(n), warned = night.choices.stranger; night.choices.spies = [...spies];
  const plan = drawPackers(s.ids, spies, s.random, rounds), dark = warned === 'ignore' ? 1 : -1, crates: Crate[] = [], fishBy = new Map<string, number>(); s.set({ crates, packers: [], accused: [], truth: {}, two: many > 1, fate: null, laughs: [] });

  // The picture is upside down, and it turns while it comes nearer.
  s.play('hold'); s.mood('all', 'calm'); yield 1.2; yield* s.say('k937', 'k938', 'k901'); s.play('note'); yield .6; yield* s.say('k902'); s.play('read'); yield 1.8; yield* s.say(many > 1 ? 'k904' : 'k903');
  s.play('apart'); s.mood('all', 'fear'); yield 2.4;

  // Now the spy learns it too. All phones look the same, and the card opens only under a finger.
  s.play('cards'); const says = s.start('k905'); s.mood('all', 'grim');
  yield* s.ask<true>({ seconds: 24, least: says + 1, read: v => v === true ? true : undefined, panel: (id, a) => { const mate = spies.find(q => q !== id && isSpy(id)); return { kind: 'card', key: 'role', title: 'Wer bist du?', small: 'Halte den Finger auf die Karte.', seen: !!a, icon: isSpy(id) ? 'spy' : 'honest', text: isSpy(id) ? 'Spitzel!' : 'Ehrlich', more: isSpy(id) ? `${mate ? `${s.name(mate)} hilft dir. ` : ''}Leg faulen Fisch in eine Kiste, mindestens einen. Und lass dich nicht erwischen!` : many > 1 ? 'Finde die beiden Spitzel!' : 'Finde den Spitzel!' }; } });

  // From now on everybody must know who is who.
  s.names(true);
  for (let k = 0; k < rounds; k++) {
    const packers = plan[k]!.filter(id => s.ids.includes(id)), hidden = k === dark, put = new Map<string, number>(), order = new Map(packers.map(id => [id, s.random() < .5])); s.play('pack', { packers: hidden ? [] : packers, k, dark: hidden }); s.mood('all', 'grim');
    // The sabre opens the lid a little: Its owner sees what one of them takes.
    const look = night.owner('sabre'), peeks = (id: string) => id === look && !packers.includes(id) && (night.has(id, 'sabre') || put.has(id)), last = !plan.slice(k + 1).some(L => look !== null && !L.includes(look)); let seen: string | null = null; const tells = hidden ? s.start('k912') : s.start(k ? 'k907' : 'k906');
    if (!hidden) s.tags(Object.fromEntries(packers.map(id => [id, { text: 'packt' }])));
    yield* s.ask<number>({ seconds: PACKS + tells * .6, least: Math.max(3, tells), who: m => packers.includes(m.id) || peeks(m.id), read: (v, id) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && (packers.includes(id) ? v < 2 : v < packers.length + (last ? 0 : 1)) ? v : undefined,
      // A spy without a phone must do it once.
      bot: id => { if (!packers.includes(id)) return Math.floor(s.random() * packers.length); const more = plan.slice(k + 1).some(L => L.includes(id)), bad = isSpy(id) && (s.random() < .6 || (!more && !fishBy.get(id))); return bad === order.get(id) ? 0 : 1; },
      onAnswer: (id, v) => put.set(id, v),
      panel: (id, a) => { const good = { text: 'Gutes Essen', icon: 'ham' }, bad = { text: 'Fauler Fisch', icon: 'fish' }; return packers.includes(id) ? { kind: 'choice', key: `pack${k}`, title: 'Was legst du hinein?', small: 'Keiner sieht es.', options: order.get(id) ? [bad, good] : [good, bad], chosen: a === undefined ? [] : [a] }
        : { kind: 'choice', key: `peek${k}`, title: 'Dein Säbel hebt den Deckel', small: 'Von wem willst du sehen, was er nimmt?', options: [...packers.map(q => (hidden ? { text: `Pirat ${packers.indexOf(q) + 1}` } : { text: s.name(q), who: q })), ...(last ? [] : [{ text: 'Später' }])], chosen: a === undefined ? [] : [a] }; } });
    const took = (id: string) => put.has(id) && (put.get(id) === 0) === order.get(id); if (look && peeks(look) && put.has(look) && packers[put.get(look)!]) { const who = packers[put.get(look)!]!; night.use(look, 'sabre'); seen = `${hidden ? 'Es war dunkel, aber das war' : ''} ${s.name(who)}: ${took(who) ? 'Fauler Fisch!' : 'Gutes Essen'}`.trim(); }
    let fish = 0; for (const id of packers) if (took(id)) { fish++; fishBy.set(id, (fishBy.get(id) ?? 0) + 1); }
    s.panel = id => id === look && seen ? { kind: 'card', key: `seen${k}`, title: 'Gesehen!', small: 'Halte den Finger auf die Karte.', seen: true, icon: 'sabre', text: seen, more: 'Das weißt nur du.' } : watch();
    s.tags(null); s.play('lid', { dark: false }); if (k) yield .9; else yield* s.say('k908'); crates.push({ packers: hidden ? null : packers, fish: sees ? fish : Math.min(1, fish) }); s.play('open', { crates: [...crates] }); s.mood('all', fish ? 'fear' : 'calm'); yield 1.1; yield* s.say(fish > 1 && sees ? 'k910' : fish ? 'k909' : 'k911'); yield fish ? .4 : .2;
  }

  // What the crew did in the harbour helps them now.
  const innocent = s.ids.filter(id => !isSpy(id)), name = s.name(spies[0]), letter = warned === 'watch' ? letterOf(name, innocent.map(id => s.name(id))) : null; let clear: string | null = null; s.panel = watch;
  if (letter) { s.play('clue'); s.board({ big: letter, small: 'Ein Buchstabe aus dem Namen' }); yield* s.say('k913'); yield 1; s.board(null); }
  // With only three on board, one honest name would give the answer away.
  else if (n > 3 && (warned === 'chase' || warned === 'watch')) { const near = innocent.filter(id => crates.some(c => c.fish && c.packers?.includes(id))); clear = s.one(near.length ? near : innocent); s.play('clue', { clear }); s.mood([clear], 'relief'); yield .3; yield* s.say('k914'); yield .4; }

  // They talk, and the lantern burns down. The papers show who has packed which crate.
  const slips = crates.map((c, k): Slip => ({ text: c.fish > 1 ? `${c.fish} Fische` : c.fish ? 'Fisch!' : 'Alles gut', small: c.packers ? `Kiste ${k + 1}` : `Kiste ${k + 1}, im Dunkeln`, by: c.packers ?? [], tone: c.fish ? 'bad' : 'good' })), tags = () => s.tags(clear ? { [clear]: { text: 'ehrlich', tone: 'good' } } : null), people = (id: string) => s.ids.filter(q => q !== id && q !== clear), long = TALKS(n);
  s.play('talk'); s.board({ slips, across: slips.length }); tags(); s.mood('all', 'grim'); s.start(many > 1 ? 'k916' : 'k915');
  const guess = (id: string): number[] => { const L = people(id).map((q, i) => ({ i, k: (isSpy(id) && isSpy(q) ? -9 : 0) + s.random() * .8 + crates.reduce((a, c) => a + (!c.packers?.includes(q) ? 0 : c.fish ? c.fish / (c.packers.length - (c.packers.includes(id) && !isSpy(id) ? 1 : 0)) : -.25), 0) })); return L.sort((a, b) => b.k - a.k).slice(0, many).map(q => q.i); };
  const votes = yield* s.ask<number[]>({ seconds: long, least: Math.min(long, 14), read: (v, id) => { const L = Array.isArray(v) ? v : [v]; return L.length > 0 && L.length <= many && new Set(L).size === L.length && L.every(i => typeof i === 'number' && people(id)[i]) ? L as number[] : undefined; }, bot: guess, panel: (id, a) => ({ kind: 'choice', key: 'vote', title: many > 1 ? 'Wer sind die zwei?' : 'Wer ist der Spitzel?', small: 'Keiner sieht deine Stimme.', options: people(id).map(q => ({ text: s.name(q), who: q })), chosen: a ?? [], ...(many > 1 && { picks: many }) }) });

  const got = new Map(s.ids.map(id => [id, 0])), chosen = new Map([...votes].map(([id, L]) => [id, L.map(i => people(id)[i]!)])), boss = chosen.get(night.captain ?? '') ?? []; for (const L of chosen.values()) for (const id of L) got.set(id, (got.get(id) ?? 0) + 1);
  const accused = s.ids.filter(id => id !== clear).map(id => ({ id, k: got.get(id)! + (boss.includes(id) ? .5 : 0) + s.random() * .4 })).sort((a, b) => b.k - a.k).slice(0, many).map(q => q.id), right = accused.filter(isSpy), found = right.length === many, wrong = accused.filter(id => !isSpy(id)); night.choices.spyFound = found;
  s.board(null); s.tags(null); s.panel = watch; s.play('point', { accused }); s.mood('all', 'grim'); s.mood(accused, 'fear'); yield .5; yield* s.say(many > 1 ? 'k918' : 'k917'); yield 1.6;
  const pot = 100 * n * WEIGHT.middle, base = Math.round(pot * baseShare(n) / n); s.play('truth', { truth: Object.fromEntries(accused.map(id => [id, isSpy(id)])) }); yield .7; let dived: string[] = [];
  const dive = function* (L: string[]): Script { dived = L; s.play('walk', { divers: L }); s.mood(L, 'fear'); yield .5; yield* s.say('k925'); yield .9; s.play('splash'); s.mood(s.ids.filter(id => !L.includes(id)), 'joy'); yield 1.5; yield* s.say('k926'); s.play('fished'); s.mood(L, 'sad'); yield 1.4; };

  if (found) {
    s.mood(spies, 'sad'); s.mood(innocent, 'joy'); yield* s.say(many > 1 ? 'k920' : 'k919'); s.play('debt'); yield .4; s.mood(innocent, 'calm'); yield* s.say(many > 1 ? 'k922' : 'k921'); s.play('torn'); s.mood(spies, 'relief'); yield 1.5;
    s.play('judge'); s.start(many > 1 ? 'k924' : 'k923'); const fate = (['plank', 'mercy', 'double'] as const)[yield* s.decide('fate', many > 1 ? 'Was passiert mit den beiden?' : 'Was passiert mit dem Spitzel?', [{ text: 'Über die Planke', small: `Kostet ${PLANK} Ruhm` }, { text: 'Verzeihen', small: 'Alles ist vergessen' }, { text: 'Doppelagent', small: 'Spioniert jetzt für uns' }])]!; night.choices.spyFate = fate; s.set({ fate });
    if (fate === 'plank') { yield* dive(spies); s.play('back'); yield* s.say('k939'); s.trust(-1); } else { s.play(fate); s.mood(spies, 'joy'); if (fate === 'mercy') s.mood(innocent, 'calm'); yield .5; yield* s.say(fate === 'mercy' ? 'k927' : 'k928'); if (fate === 'mercy') s.trust(1); s.play('back'); }
    // The crew shares the pot. Whoever has known it gets more.
    const points = innocent.map(id => ({ id, k: 1 + (chosen.get(id) ?? []).filter(isSpy).length / many })), all = points.reduce((a, q) => a + q.k, 0), rest = pot - base * n, most = MOST * pot / n; const says = s.start('k933'); s.mood('all', 'relief');
    yield* s.praise(new Map([...points.map(q => [q.id, Math.min(most, base + rest * q.k / all)] as const), ...spies.map(id => [id, base - (fate === 'plank' ? PLANK : 0)] as const)]), Math.max(3, says));
  } else {
    if (right.length) { s.mood(right, 'sad'); yield* s.say('k930'); } else { s.mood(wrong, 'sad'); yield* s.say('k929'); }
    yield* dive(wrong); const laughs = spies.filter(id => !right.includes(id)); s.play('laugh', { laughs }); s.mood('all', 'fear'); s.mood(laughs, 'joy'); yield .8; yield* s.say('k931'); s.play('shown'); yield .4; yield* s.say('k932'); s.play('back');
    // Only fish makes a spy famous. The double of the average goes to a spy who has worked for it.
    const worked = spies.filter(id => fishBy.get(id)), says = s.start(worked.length ? 'k934' : 'k935'); yield* s.praise(new Map(s.ids.map(id => [id, worked.includes(id) ? 2 * pot / n : base])), Math.max(3, says));
  }

  const names = real.map(id => s.name(id)), mine = (id: string) => real.includes(id); if (real.length > 1) {
    night.medal('spy', 'Spürnase', many > 1 ? 'hat die Spitzel richtig erkannt' : 'hat den Spitzel richtig erkannt', innocent.filter(mine).map(id => [id, (chosen.get(id) ?? []).filter(isSpy).length] as const), 0);
    if (dived.length) night.medal('spy', 'Plankentaucher', 'ist über die Planke gegangen', dived.map(id => [id, 1] as const)); else night.medal('spy', 'Sündenbock', 'wurde am häufigsten verdächtigt', [...got].filter(([id]) => mine(id)), 0);
    if (spies.some(mine) && real.length > 2) night.remember(many > 1 ? 'Wer war einer der beiden Spitzel?' : 'Wer war der Spitzel an Bord?', s.name(spies.find(mine)), names.filter(q => !spies.some(id => s.name(id) === q)));
  }
  const bad = crates.filter(c => c.fish).length; night.remember('In wie vielen Kisten lag fauler Fisch?', String(bad), [0, 1, 2, 3, 4].map(String).filter(q => q !== String(bad)));
  s.dismiss(); s.play('horn'); s.mood('all', 'fear'); yield 1.5; yield* s.say('k936'); yield* s.leave();
}
