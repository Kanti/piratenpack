// The chapters that the server directs. Each one runs with a clock of its own and with sailors that answer at random.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Evening, HELPS, type Station } from '../src/games/evening.ts';
import { LINES } from '../src/games/words.ts';
import { answerOf, movesOf } from '../src/games/show/bots.ts';
import { DEBATE, SETTLES, Show, callSeconds, type Mate } from '../src/games/show/engine.ts';
import { GOAL, START, SHIP, costOf, makeBay, readCourse, touches } from '../src/games/fog/bay.ts';
import { START_GOLD, byPlace, together } from '../src/games/show/purse.ts';
import { ENOUGH, PHOTO, TINTS, fits, isPhoto, shareOf, type TintName } from '../src/games/glitter/colors.ts';
import type { Find } from '../src/games/glitter/rules.ts';
import type { Ball, LiveDuel } from '../src/games/duel/rules.ts';
import { RIDDLES, asked } from '../src/games/oracle/riddles.ts';
import { DOOR, HOLD, PLACES, SKILLS, TOLL, hintOf, type PlaceId, type Skill } from '../src/games/cave/places.ts';
import { placesFor, shakenOf, successOf } from '../src/games/cave/rules.ts';
import { FLAT, isEnough, rollOf, throwFor, topOf, turned, unit, type Throw } from '../src/shared/dice.ts';
import { readFileSync, readdirSync } from 'node:fs';
import { Coins } from '../src/games/treasure/coins.ts';
import { recordingsFor, recordingsOf } from '../src/games/lines.ts';
import { KING, taleOf } from '../src/games/finale/rules.ts';
import { SPARE, TITLES, awards } from '../src/games/finale/titles.ts';
import { LEAST, MIDDLE, MOST, backFor, counted, peekFor, placesOf, pledges, worthOf } from '../src/games/treasure/rules.ts';
import { GOOD, SPOILED, drawPackers, letterOf, spiesFor, type Crate } from '../src/games/spy/rules.ts';
import { claimsFor, isBad, loadOf } from '../src/games/customs/rules.ts';
import type { LiveStorm } from '../src/games/storm/rules.ts';
import { TOOLS } from '../src/games/storm/things.ts';
import { Strokes } from '../src/phone/motion.ts';
import { NEEDS, roundsOf } from '../src/games/length.ts';
import { LENGTHS, LENGTH_NAMES, MINUTES } from '../src/shared/show.ts';
import { YARNS } from '../src/games/tavern/lines.ts';
import { bannerOf, bannerSays } from '../src/games/flight/rules.ts';
import { isTruth, plain } from '../src/games/tavern/rules.ts';
import type { GameId, Panel, ShowState } from '../src/shared/show.ts';

const seeded = (seed: number) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const crew = (n: number, bot = true): Mate[] => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Pirat ${i}`, color: i, bot, here: true }));
const rgb = (c: string): [number, number, number] => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
interface Run { show: Show; evening: Evening; beats: string[]; states: ShowState[]; seconds: number }
/** Runs a whole chapter. players: real phones, they answer each panel once. look: sees each step. mine: this phone answers only in look */
function run(game: GameId, n: number, seed: number, o: { real?: boolean; silent?: boolean; before?: (e: Evening) => void; mine?: string; rounds?: number; evening?: Evening; /** the server has a voice */ voice?: boolean; look?: (s: Show) => void } = {}): Run {
  const evening = o.evening ?? new Evening(), random = seeded(seed), mates = crew(n, !o.real); evening.night.meet(mates); evening.night.captain = 'p0'; o.before?.(evening);
  const show = new Show(game, evening.script(game, o.rounds), evening.night, mates, random, () => 2.4, l => (LINES as Record<string, string>)[l] ?? l, o.voice ? (_, text) => callSeconds(text) : undefined), beats: string[] = [], states: ShowState[] = [], done = new Set<string>();
  for (let i = 0; i < 30 * 600 && !show.finished; i++) {
    show.update(1 / 30, mates); const v = show.view(); if (v !== states.at(-1)) states.push(v); if (v.beat !== beats.at(-1)) beats.push(v.beat); o.look?.(show);
    for (const m of mates) { const p = show.panel(m.id); if (p) checkPanel(p); if (o.real && !o.silent && m.id !== o.mine && p?.left !== undefined && p.left < (p.long ?? 9) - 2 && !done.has(m.id + p.key)) { done.add(m.id + p.key); show.act(m.id, p.key, answerOf(p, random)); } if (o.real && !o.silent && m.id !== o.mine && p) { const v = movesOf(p, 1 / 30, random); if (v !== undefined) show.act(m.id, p.key, v); } }
  }
  assert.ok(show.finished, `${game} with ${n} players does not end. It stays at ${show.beat}.`); return { show, evening, beats, states, seconds: show.clock };
}
function checkPanel(p: Panel): void {
  assert.ok(p.title && p.title.length < 60, `title: ${p.title}`); if (p.kind === 'choice') { assert.ok(p.options.length > 1, p.key); for (const i of p.chosen) assert.ok(p.options[i], p.key); } if (p.kind === 'number') assert.ok(p.max >= p.min, p.key);
}
/** Everything that a line says must exist as a recording. */
function checkLines(r: Run): void { const L = new Set(recordingsOf(r.show.view().game, r.show.view().needs)); for (const s of r.states) if (s.say?.line) assert.ok(L.has(s.say.line), `${r.show.view().game}: ${s.say.line}`); }

test('The market works with one player, with a few and with ten', () => {
  for (const n of [1, 2, 3, 6, 10]) for (let seed = 1; seed < 6; seed++) {
    const r = run('market', n, seed), { night } = r.evening; checkLines(r); assert.ok(r.seconds < 232, `${r.seconds} s`); assert.equal(r.beats.filter(b => b === 'offer').length, 5);
    assert.ok(night.owner('telescope'), 'Somebody always gets the dented telescope.'); assert.ok(r.states.some(s => s.closes !== null));
    for (const s of r.states) if (s.data.fear) for (const f of Object.values(s.data.fear as Record<string, number>)) assert.ok(f >= 100 && f <= 150);
  }
});
test('Before a decision is final, everybody can talk and think again', () => {
  let first = -1, last = -1, end = -1; run('market', 2, 4, { real: true, silent: true, look: s => { const p = s.panel('p0'); if (p?.key !== 'stranger') { if (last > 0 && end < 0) end = s.clock; return; } assert.match(p.small ?? '', /Redet/); if (first < 0) { first = last = s.clock; for (const id of s.ids) s.act(id, 'stranger', 0); } else if (s.clock > first + SETTLES - 1 && last === first) { last = s.clock; s.act('p1', 'stranger', 1); } } });
  assert.ok(end - last >= SETTLES && end - last < SETTLES + 3, `${first} ${last} ${end}`); assert.ok(DEBATE >= 40);
});
test('Phones that never answer do not stop the market', () => { const r = run('market', 3, 4, { real: true, silent: true }); assert.ok(r.seconds < 230 + 2 * DEBATE, `${r.seconds} s`); });
test('Each bid is gone, also when somebody else wins', () => {
  const most: number[] = []; let broke = false; const r = run('market', 3, 9, { real: true, mine: 'p1', look: s => { const p = s.panel('p1'); if (p?.kind === 'number' && p.done === null) { most.push(p.max); s.act('p1', p.key, most.length < 3 ? 30 : p.max); } if (p?.key === 'broke') broke = true; } });
  assert.deepEqual(most.map(n => most[0]! - n), [0, 30, 60], 'He pays each time.'); assert.ok(broke, 'Who has nothing any more cannot bid.'); assert.ok(r.beats.filter(b => b === 'offer').length > 3);
});
test('Real phones can bid, but never more than they have', () => {
  const r = run('market', 3, 9, { real: true, look: s => { const p = s.panel('p1'); if (p?.kind === 'number') { assert.ok(p.max <= 150); s.act('p1', p.key, 9999); s.act('p1', p.key, -5); s.act('p1', p.key, 1.5); } } }); checkLines(r);
});

test('The shares of the fame are fair', () => {
  const four = byPlace([{ id: 'a', score: 9 }, { id: 'b', score: 5 }, { id: 'c', score: 5 }, { id: 'd', score: 0 }], 1), sum = [...four.values()].reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - 400) < 6, `${sum}`); assert.equal(four.get('b'), four.get('c')); assert.ok(four.get('a')! > four.get('b')! && four.get('c')! > four.get('d')! && four.get('d')! >= 40);
  const pot = (how: 'done' | 'close' | 'failed') => [...together([{ id: 'a', score: 3 }, { id: 'b', score: 1 }], 1, how).values()].reduce((a, b) => a + b, 0); for (const [how, n] of [['done', 200], ['close', 150], ['failed', 100]] as const) assert.ok(Math.abs(pot(how) - n) < 3, `${how} ${pot(how)}`);
});

test('The stories in the tavern work with one player, with a few and with ten', () => {
  for (const n of [1, 2, 3, 6, 10]) for (let seed = 1; seed < 6; seed++) {
    const r = run('yarn', n, seed), { night } = r.evening; checkLines(r); assert.ok(r.seconds < 260, `${r.seconds} s`); assert.equal(r.beats.filter(b => b === 'choose').length, 3); assert.equal(r.show.view().guests.length, 0, 'The sailors go again.');
    const all = Array.from({ length: n }, (_, i) => night.fame.of(`p${i}`)); for (const g of all) assert.ok(g >= 35 && g <= 100 * 2.5 + 3, `${g}`); if (n > 2) assert.ok(Math.abs(all.reduce((a, b) => a + b, 0) - 100 * n) < 3 * n + 3, `${all}`);
    for (const s of r.states) if (s.beat === 'choose' && s.board?.slips) { const L = s.board.slips.map(q => q.text); assert.ok(L.length >= 4 && L.length <= 11); assert.equal(new Set(L).size, L.length); }
  }
});
test('Who writes the truth has the points at once, writes a lie too, and does not choose', () => {
  let tried = 0, waits = 0; const r = run('yarn', 3, 4, { real: true, mine: 'p1', look: s => {
    const p = s.panel('p1'), Y = YARNS.find(y => p && 'small' in p && p.small === y.text); if (p?.kind === 'text' && p.done === null) { if (!p.note) { s.act('p1', p.key, `  ${Y!.truth.toUpperCase()}! `); const q = s.panel('p1') as typeof p; assert.equal(q.done, null); assert.ok(q.note); tried++; } else s.act('p1', p.key, 'mein kleiner Trick'); }
    if (s.beat === 'choose') { assert.notEqual(p?.kind, 'choice'); waits++; }
  } }); assert.equal(tried, 3); assert.ok(waits > 0); checkLines(r); assert.ok(r.evening.night.medals.some(m => m.title === 'Wahrsager' && m.id === 'p1')); assert.ok(r.evening.night.fame.of('p1') > r.evening.night.fame.of('p0'));
});
test('Nobody can choose the own lie', () => {
  let own = 0; run('yarn', 3, 4, { real: true, mine: 'p1', look: s => {
    const p = s.panel('p1'); if (p?.kind === 'text' && p.done === null) s.act('p1', p.key, 'mein kleiner Trick');
    if (p?.kind === 'choice') { const i = p.options.findIndex(o => o.text === 'mein kleiner Trick'); assert.ok(i >= 0 && p.options[i]!.off); s.act('p1', p.key, i); assert.ok(!(s.panel('p1') as typeof p | null)?.chosen?.includes(i)); own++; }
  } }); assert.ok(own > 0);
});
test('The truth is found with a typing mistake too, but a lie stays a lie', () => {
  const of = (n: number) => YARNS.find(y => y.story === `p${n}`)!; for (const Y of YARNS) { assert.ok(isTruth(Y, Y.truth)); for (const q of Y.also ?? []) assert.ok(isTruth(Y, ` ${q}! `)); for (const l of Y.lies) assert.ok(!isTruth(Y, l), `${Y.truth}: ${l}`); }
  for (const [n, t] of [[310, 'ne Kiste Medizn'], [310, 'ganz viel Medizin'], [318, 'grüner Tee'], [328, 'Britny Spears'], [330, 'Saurkraut'], [334, 'nen Hahn'], [338, 'pfeiffen'], [340, 'eine Bannane'], [346, '1970']] as const) assert.ok(isTruth(of(n), t), t);
  for (const [n, t] of [[318, 'kein Tee'], [318, 'Tau'], [346, '1971'], [346, '1870'], [314, 'ihre Hütte'], [340, 'eine Ananas'], [334, 'einen Hai']] as const) assert.ok(!isTruth(of(n), t), t);
});
test('Phones that never answer do not stop the tavern', () => { for (const g of ['yarn', 'guess'] as const) for (const n of [1, 3]) { const r = run(g, n, 4, { real: true, silent: true }); assert.ok(r.seconds < 420, `${g} ${r.seconds} s`); } });
test('Berta asks with one player, with a few and with ten', () => {
  for (const n of [1, 2, 3, 5, 6, 10]) for (let seed = 1; seed < 6; seed++) {
    const r = run('guess', n, seed, { real: seed % 2 === 0, before: e => { e.night.liar = 'p0'; } }), { night } = r.evening; checkLines(r); assert.ok(r.seconds < 330, `${r.seconds} s`); assert.ok(r.beats.includes('water')); const all = Array.from({ length: n }, (_, i) => night.fame.of(`p${i}`)); for (const g of all) assert.ok(g >= 30 && g <= 278, `${n}: ${all}`);
    assert.equal(r.beats.filter(b => b === 'truth').length, n < 6 ? 3 : 2); if (n > 2) assert.ok(Math.abs(all.reduce((a, b) => a + b, 0) - 100 * n) < 3 * n + 3, `${all}`); for (let i = 0; i < n; i++) assert.equal(night.purse.of(`p${i}`), START_GOLD + (night.choices.berta === 'gold' ? 25 : 0));
  }
});
test('Only the one who is asked sees the secret question', () => { run('guess', 4, 7, { real: true, look: s => { if (s.beat !== 'question') return; const T = s.view().data.target; for (const m of s.crew) { const p = s.panel(m.id); if (p?.kind === 'number') assert.equal(p.title === 'Nur du siehst das!', m.id === T); } } }); });
test('Every story has six lies that are not true, and texts that fit', () => {
  for (const Y of YARNS) { const real = [Y.truth, ...Y.also ?? []].map(plain); assert.equal(new Set(Y.lies.map(plain)).size, 6, Y.truth); for (const l of Y.lies) { assert.ok(!real.includes(plain(l)), l); assert.ok(l.length <= 32, l); } }
});

test('The fight for the wheel makes one of the crew the captain, and the captain chooses the way', () => {
  const ways = new Set<string>(); for (const n of [1, 2, 3, 6, 10]) for (let seed = 1; seed < 6; seed++) {
    const r = run('wheel', n, seed, { before: e => { e.night.give('p0', 'compass'); e.night.give('p0', 'rum'); e.night.give('p0', 'telescope'); } }), { night } = r.evening; checkLines(r); assert.ok(r.seconds < 100, `${r.seconds} s`); ways.add(night.choices.route!);
    assert.match(night.crowned!, /^p\d$/); assert.equal(night.captain, night.crowned); assert.ok(!night.has('p0', 'compass')); assert.equal(night.has('p0', 'rum'), night.choices.route === 'south'); assert.equal(night.has('p0', 'telescope'), night.choices.route === 'north');
    r.evening.jump('wheel'); r.evening.next(); assert.equal(r.evening.next(), 'flight'); assert.equal(r.evening.next(), night.choices.route === 'north' ? 'fog' : 'reef');
  }
  assert.equal(ways.size, 2);
});
test('Who turns most wins the wheel, but nobody turns faster than a hand can', () => {
  let most = 0; const r = run('wheel', 3, 2, { real: true, mine: 'p2', look: s => { const p = s.panel('p2'); if (p?.kind === 'spin') { s.act('p2', p.key, p.go ? 99 : 5); s.act('p2', p.key, -3); } const L = s.live?.() as { turns: Record<string, number> } | undefined; if (L) most = Math.max(most, L.turns.p2!); } });
  assert.ok(most > 60 && most <= 8 * 20 + 9, `${most}`); assert.equal(r.evening.night.crowned, 'p2');
});
test('Phones that never answer do not stop the fight for the wheel', () => { for (const n of [1, 3]) { const r = run('wheel', n, 4, { real: true, silent: true }); assert.ok(r.seconds < 80 + DEBATE, `${r.seconds} s`); assert.ok(r.evening.night.choices.route); } });

test('A bay always has a free way, but the straight one is never free', () => {
  for (let seed = 1; seed < 300; seed++) { const { rocks, free } = makeBay(seeded(seed * 31)); assert.ok(rocks.length >= 9, `${rocks.length}`); assert.equal(touches(free, rocks).length, 0); assert.ok(touches([START, GOAL], rocks).length > 0, `${seed}`); for (const r of rocks) { assert.ok(Math.hypot(r.x - START[0], r.y - START[1]) > r.r + SHIP); assert.ok(Math.hypot(r.x - GOAL[0], r.y - GOAL[1]) > r.r + SHIP); } assert.ok(costOf(free, rocks) < costOf([START, GOAL], rocks)); }
});
test('Only a course from the ship to the gap counts', () => {
  assert.equal(readCourse([[50, 95], [50, 50]]), undefined); assert.equal(readCourse([[10, 20], [50, 3]]), undefined); assert.equal(readCourse([[50, 95], [NaN, 4], [50, 3]]), undefined); assert.equal(readCourse('no'), undefined); assert.equal(readCourse(Array.from({ length: 200 }, () => [50, 3])), undefined); assert.deepEqual(readCourse([[52, 92], [30, 50], [49, 5]]), [START, [30, 50], GOAL]);
});
test('The crew rows through the fog with one player, with a few and with ten', () => {
  for (const n of [1, 2, 3, 6, 10]) for (let seed = 1; seed < 6; seed++) {
    const r = run('fog', n, seed, { real: seed % 2 === 0, before: e => e.night.give('p0', 'telescope') }), { night } = r.evening; checkLines(r); assert.ok(r.seconds < 200, `${r.seconds} s`); assert.ok(!night.has('p0', 'telescope')); assert.ok(r.beats.includes('row') && r.beats.at(-1) !== 'row');
    const all = Array.from({ length: n }, (_, i) => night.fame.of(`p${i}`)); for (const g of all) assert.ok(g > 0 && g <= 251, `${n}: ${all}`); if (n > 1) assert.ok(night.medals.some(m => m.title === 'Adlerauge')); assert.ok(!all.some(Number.isNaN)); assert.ok(r.show.ids.every(k => !k.startsWith('guest-')));
  }
});
test('In the fog nobody needs a beat: many fast strokes are as good as some long ones', () => {
  const power = (every: number, v: number) => { let next = 0, n = 0, sum = 0, from = 0, to = 0; run('fog', 2, 3, { real: true, silent: true, look: s => { const p = s.panel('p0'); if (p?.kind !== 'row' || !p.go) return; from ||= s.clock; to = s.clock; if (p.n !== n) { n = p.n; sum += p.last; } if (s.clock >= next) { next = s.clock + every; s.act('p0', p.key, v); } } }); return sum / (to - from); };
  const fast = power(.4, 1), slow = power(1.4, 1), short = power(1.4, .2), lazy = power(5, 1); assert.ok(Math.abs(fast / slow - 1) < .15, `${fast} ${slow}`); assert.ok(short < slow * .75 && lazy < slow * .5, `${short} ${lazy} ${slow}`);
});
test('Phones that never answer do not stop the fog', () => { for (const n of [1, 3]) { const r = run('fog', n, 4, { real: true, silent: true }); assert.ok(r.seconds < 230, `${r.seconds} s`); } });

test('The storm works with one player, with a few and with ten, and everybody gets fame', () => {
  const ends = new Set<string>(); for (const n of [1, 2, 3, 6, 10]) for (let seed = 1; seed < 6; seed++) {
    const r = run('storm', n, seed, { real: seed % 2 === 0 }), { night } = r.evening; checkLines(r); assert.ok(r.seconds < 260, `${r.seconds} s`); assert.deepEqual(r.beats, ['', 'enter', 'throws', 'storm', 'calm', 'port'].filter(b => r.beats.includes(b))); assert.ok(night.choices.storm); ends.add(night.choices.storm!);
    const all = Array.from({ length: n }, (_, i) => night.fame.of(`p${i}`)); for (const g of all) assert.ok(g > 0 && g <= 252, `${n}: ${all}`); if (n > 1) assert.ok(night.medals.some(m => m.title === 'Sturmbezwinger')); assert.ok(r.show.ids.every(k => !k.startsWith('guest-')));
  }
  assert.ok(ends.has('done'), [...ends].join());
});
/** A crew that listens. react: seconds from the shout to the finger. wrong: so often somebody presses the wrong button first. hold: they hold on in the huge wave */
function sail(n: number, react: number, o: { wrong?: number; hold?: boolean; seed?: number; rounds?: number; before?: (e: Evening) => void; crew?: Mate[]; look?: (s: Show, called: string | null) => void } = {}) {
  let key = '', at = 0, erred = false; const random = seeded(77), max = { leaks: 0, slips: 0 }, callers = new Set<string>(), r = run('storm', n, o.seed ?? 7, { real: true, silent: true, rounds: o.rounds, before: o.before, look: s => {
    const L = s.live?.() as LiveStorm | undefined, P = s.ids.map(id => ({ id, p: s.panel(id) })).flatMap(q => q.p?.kind === 'deck' ? [{ id: q.id, p: q.p }] : []); if (L) { max.leaks = Math.max(max.leaks, L.leaks.length); max.slips = L.slips; } if (o.hold !== false) for (const q of P) if (q.p.role === 'hold') s.act(q.id, q.p.key, { hold: true });
    const who = P.find(q => q.p.role === 'call'), say = s.view().say, called = !P.length || P.some(q => q.p.wait) ? null : who ? who.p.tools[0]?.name ?? null : TOOLS.find(t => t.line === say?.line)?.name ?? null; if (who) callers.add(who.id); o.look?.(s, called); if (!called) return;
    const now = `${called} ${who ? '' : say!.n} ${L?.wave ? L.passed + L.lost : 'practice'} ${Object.values(L?.done ?? {}).join()}`; if (now !== key) { key = now; at = s.clock + react; erred = false; } if (s.clock < at) return;
    if (!erred && random() < (o.wrong ?? 0)) { const q = P.find(q => q.p.role === 'work' && q.p.tools.some(t => t.name !== called)); if (q) s.act(q.id, q.p.key, { did: q.p.tools.findIndex(t => t.name !== called) }); at = s.clock + 1.2; erred = true; return; } erred = true;
    const q = P.find(q => q.p.role === 'work' && q.p.tools.some(t => t.name === called)); if (q) s.act(q.id, q.p.key, { did: q.p.tools.findIndex(t => t.name === called) });
  } }); return { r, end: r.evening.night.choices.storm, ...max, callers };
}
test('A crew that listens gets through the storm, a slow one just so, and one that only looks does not', () => {
  for (const n of [1, 2, 3, 5, 10]) { const good = sail(n, 1.6), poor = sail(n, 3.4, { wrong: .2 }), none = sail(n, 999, { hold: false }); assert.equal(good.end, 'done', `${n}`); assert.equal(good.leaks, 0); assert.notEqual(poor.end, 'done', `${n}`); assert.equal(none.end, 'failed', `${n}`); assert.ok(none.leaks > 2 && none.r.seconds < 320, `${n}: ${none.leaks} ${none.r.seconds}`); assert.ok(good.r.seconds < 260, `${n}: ${good.r.seconds}`); }
});
test('In the storm everybody shouts once, the shouter has no tool, and each tool is with somebody', () => {
  for (const n of [2, 3, 5, 6]) { let looks = 0; const q = sail(n, 1.5, { look: (s, called) => {
    if (!called) return; looks++; const P = s.ids.map(id => s.panel(id)), work = P.flatMap(p => p?.kind === 'deck' && p.role === 'work' ? [p.tools.map(t => t.name)] : []), call = P.filter(p => p?.kind === 'deck' && p.role === 'call'); assert.equal(call.length, 1); assert.equal(work.length, n - 1); assert.equal(work.flat().filter(t => t === called).length, 1); assert.equal(new Set(work.flat()).size, work.flat().length); assert.ok(work.flat().length >= 4); if (n > 4) assert.ok(work.every(L => L.length === 1));
  } }); assert.ok(looks > 100); assert.equal(q.callers.size, n); checkLines(q.r); }
});
test('A wrong tool in the storm costs time, and nobody can do harm by tapping again and again', () => {
  let before = 0, after = 0, n = 0; sail(3, 1.6, { look: (s, called) => { if (!called || n || !(s.live!() as LiveStorm).wave) return; const L = () => s.live!() as LiveStorm, id = s.ids.find(k => { const p = s.panel(k); return p?.kind === 'deck' && p.role === 'work' && p.tools.every(t => t.name !== called); }); if (!id) return; const p = s.panel(id) as Panel & { kind: 'deck' }; before = p.left!; for (let i = 0; i < 20; i++) s.act(id, p.key, { did: 0 }); s.act(id, p.key, { did: 9 }); s.act(id, p.key, 'no'); s.act(id, p.key, null); after = (s.panel(id) as typeof p).left!; n = L().slips; assert.equal((s.panel(id) as typeof p).ok, false); } });
  assert.equal(n, 1); assert.ok(before - after > 1 && before - after < 2, `${before} ${after}`);
});
test('The oilskin saves the crew from one wave', () => { const q = sail(3, 999, { hold: false, before: e => e.night.give('p1', 'oilskin') }), without = sail(3, 999, { hold: false }); assert.ok(!q.r.evening.night.has('p1', 'oilskin')); assert.ok(q.r.states.some(s => s.say?.line === 'k635')); assert.ok(!without.r.states.some(s => s.say?.line === 'k635')); });
test('With practice pirates one player shouts and presses by turns, and they hear only a tap', () => {
  const mates: Mate[] = crew(4).map((m, i) => ({ ...m, bot: i > 1, test: i === 1 })); const evening = new Evening(), show = new Show('storm', evening.script('storm'), evening.night, mates, seeded(5), () => 1.6, l => l); evening.night.meet(mates); let taps = 0, press = 0, alone = 0, was = '';
  for (let i = 0; i < 30 * 400 && !show.finished; i++) { show.update(1 / 30, mates); const p = show.panel('p0'); if (p?.kind === 'choice') show.act('p0', p.key, 0); if (p?.kind !== 'deck' || p.wait) continue; if (p.role === 'hold') show.act('p0', p.key, { hold: true }); else if (p.role === 'call') { assert.ok(!show.view().say?.line || !TOOLS.some(t => t.line === show.view().say?.line) || show.clock - show.view().say!.at > .1); if (p.taps && show.clock % 1 < .04) { show.act('p0', p.key, { call: true }); taps++; } else alone++; } else { const t = TOOLS.find(q => q.line === show.view().say?.line), k = p.tools.findIndex(q => q.name === t?.name), key = `${show.view().say?.n}`; if (k >= 0 && key !== was && show.clock - show.view().say!.at > 1) { was = key; show.act('p0', p.key, { did: k }); press++; } } }
  assert.ok(show.finished); assert.ok(taps > 5 && press > 3 && alone > 100, `${taps} ${press} ${alone}`); assert.notEqual(evening.night.choices.storm, 'failed');
});
test('When the one who shouts goes away, Krakeel does it', () => {
  const evening = new Evening(), mates = crew(3, false), show = new Show('storm', evening.script('storm'), evening.night, mates, seeded(3), () => 1.6, l => l); evening.night.meet(mates); let gone = '', calls = 0;
  for (let i = 0; i < 30 * 500 && !show.finished; i++) { const now = mates.map(m => ({ ...m, here: m.id !== gone })); show.update(1 / 30, now); for (const m of mates) { const p = show.panel(m.id); if (!gone && p?.kind === 'deck' && p.role === 'call' && !p.wait && p.left !== undefined) gone = m.id; } if (gone && TOOLS.some(t => t.line === show.view().say?.line)) calls++; } assert.ok(show.finished && gone && calls > 0);
});
test('The phone counts strong moves, but not a still hand', () => {
  const at = (a: (t: number) => number) => { const S = new Strokes(); let n = 0; for (let t = 0; t < 3000; t += 16) if (S.feel(a(t), t)) n++; return n; }; assert.equal(at(() => 9.8), 0); assert.equal(at(t => 9.8 + Math.sin(t / 90) * 2), 0); const n = at(t => Math.abs(9.8 + Math.sin(t / 1000 * Math.PI * 2 * 3) * 14)); assert.ok(n >= 8 && n <= 10, `${n}`);
});

test('The customs works with one player, with a few and with ten, and everybody can become the customs', () => {
  for (const n of [1, 2, 3, 6, 7, 10]) for (let seed = 1; seed < 6; seed++) {
    const r = run('customs', n, seed, { real: seed % 2 === 0 }), { night } = r.evening, caps = r.states.map(s => s.data.officers as string[] ?? []).filter(L => L.length); checkLines(r); assert.ok(r.seconds < 260, `${r.seconds} s`); assert.equal(r.beats.filter(b => b === 'cap').length, n === 3 ? 3 : 2);
    for (const L of caps) assert.equal(L.length, n >= 7 ? 2 : 1); if (n === 3) assert.equal(new Set(caps.flat()).size, 3, 'each one wears the cap'); for (let i = 0; i < n; i++) assert.ok(night.purse.of(`p${i}`) >= 0);
  }
});
test('At the customs only the liar loses the goods, and nobody sees the crates of the others', () => {
  let stamps = 0; const r = run('customs', 4, 6, { real: true, before: e => { for (let i = 0; i < 4; i++) e.night.purse.add(`p${i}`, 300); }, look: s => {
    for (const id of s.ids) { const p = s.panel(id), o = (s.view().data.officers as string[] ?? []).includes(id); if (p?.kind === 'load') assert.ok(!o); if (p?.kind === 'stamp') { assert.ok(o); stamps++; if (p.done) continue; s.act(id, p.key, []); s.act(id, p.key, [0, 0]); s.act(id, p.key, [0, 1, 2]); s.act(id, p.key, [7]); assert.equal((s.panel(id) as { done: unknown }).done, null, 'wrong answers do not count'); } }
  } }); assert.ok(stamps);
  for (const s of r.states) { const open = s.data.crates as Record<string, string[]> | undefined ?? {}; if (['cap', 'load', 'bribe', 'check'].includes(s.beat)) assert.deepEqual(open, {}); for (const id of s.data.seized as string[] ?? []) assert.ok(open[id]!.some(w => ['rum', 'powder', 'beards', 'cards'].includes(w))); }
});
test('At the customs the truth is possible only for some loads, and often nothing fits', () => {
  let honest = 0, fits = 0; const N = 4000, s = new Show('customs', () => (function* () { })(), new Evening().night, [], seeded(5)); for (let i = 0; i < N; i++) {
    const L = loadOf(s), C = claimsFor(s, L), same = L.every(w => w === L[0]) && !isBad(L[0]!); assert.equal(L.length, 3); assert.equal(new Set(C).size, 3); assert.ok(C.every(w => !isBad(w))); if (same) { honest++; assert.ok(C.includes(L[0]!), 'the truth is there'); } if (C.some(w => L.includes(w))) fits++;
  } assert.ok(honest > N * .2 && honest < N * .3, `${honest}`); assert.ok(fits > N * .55 && fits < N * .75, `${fits}`);
});
test('The eyepatch makes its owner the first officer, and it shows one crate', () => {
  let seen = ''; const r = run('customs', 4, 3, { real: true, before: e => e.night.give('p2', 'eyepatch'), look: s => { const p = s.panel('p2'); if (p?.kind === 'secret') seen = p.text; if (p?.kind === 'stamp') assert.equal(p.note, seen); } });
  assert.deepEqual(r.states.find(s => s.beat === 'cap')!.data.officers, ['p2']); assert.match(seen, /^In einer Kiste von Pirat/); assert.ok(!r.evening.night.has('p2', 'eyepatch'));
});
test('Phones that never answer do not stop the customs', () => { for (const n of [1, 3]) { const r = run('customs', n, 4, { real: true, silent: true }); assert.ok(r.seconds < 380 + DEBATE + 10, `${r.seconds} s`); } });

test('The phone knows the colours of real things, but not skin, wood and walls', () => {
  const real: Record<TintName, string[]> = { red: ['#b3202a', '#e0483c', '#7a1a1e'], orange: ['#f07818', '#d86a20'], yellow: ['#f2d230', '#c8a82a', '#ffe45c'], green: ['#3f8a42', '#6b7d3a', '#1f5c48'], blue: ['#24468c', '#5a86b8', '#3aa0b4'], pink: ['#e58ab0', '#b04a90', '#8a5ab0'] };
  for (const [t, L] of Object.entries(real) as [TintName, string[]][]) for (const c of [...L, TINTS[t].css]) assert.ok(fits(t, ...rgb(c)), `${c} is ${t}`);
  const dull = ['#e8b89a', '#c68a66', '#8a5a3c', '#a87c50', '#f4f0e8', '#8c8c90', '#202024', '#d8cbb8']; for (const c of dull) for (const t of Object.keys(TINTS) as TintName[]) assert.ok(!fits(t, ...rgb(c)), `${c} is not ${t}`);
  const half = [...Array(40).fill([...rgb('#b3202a'), 255]), ...Array(60).fill([...rgb('#f4f0e8'), 255])].flat(); assert.ok(Math.abs(shareOf('red', half) - .4) < .001 && shareOf('red', half) > ENOUGH); assert.equal(shareOf('blue', half), 0);
});
test('Only a small JPEG is a photo', () => {
  const url = (n: number, type = 'jpeg') => `data:image/${type};base64,${'A'.repeat(n)}`; assert.ok(isPhoto(url(400))); for (const bad of [url(PHOTO.longest), url(4), url(400, 'svg+xml'), `${url(400)}"><script>`, 'https://example.com/a.jpg', 7, null, undefined, {}]) assert.ok(!isPhoto(bad), String(bad).slice(0, 40));
});
test('The glitter tribute works with one player, with a few and with ten', () => {
  for (const n of [1, 2, 3, 6, 10]) for (let seed = 1; seed < 6; seed++) {
    const lists = new Map<string, TintName[]>(), r = run('glitter', n, seed, { real: seed % 2 === 0, look: s => { for (const id of s.ids) { const p = s.panel(id); if (p?.kind === 'camera' && p.go) { const L = lists.get(id) ?? []; L[p.n] = p.tint; lists.set(id, L); assert.equal(p.of, Math.max(3, Math.min(6, n))); } } } }), { night } = r.evening; checkLines(r); assert.ok(r.seconds < 260, `${r.seconds} s`);
    const L = [...lists.values()].filter(q => q.length === Math.max(3, Math.min(6, n))).map(q => [...q].sort().join()); assert.equal(new Set(L).size, 1, 'All look for the same colours.'); if (n > 1) assert.ok(new Set([...lists.values()].map(q => q[0])).size > 1, 'The first colour is not the same for all.');
    for (let i = 0; i < n; i++) assert.ok(night.fame.of(`p${i}`) > 0); if (n > 1) assert.ok(night.medals.some(m => m.title === 'Spätzünder')); for (const s of r.states) assert.ok((s.data.carried as Find[] | undefined ?? []).length <= 12);
  }
});
test('Only the next colour counts, a photo goes to the TV, and parrot food skips one colour', () => {
  let fed = 0, false_ = 0; const photo = `data:image/jpeg;base64,${'B'.repeat(300)}`, r = run('glitter', 3, 4, { real: true, mine: 'p1', before: e => e.night.give('p1', 'parrotFood'), look: s => {
    const p = s.panel('p1'); if (p?.kind !== 'camera') return; if (!p.go) { s.act('p1', p.key, { n: 0, photo }); assert.equal((s.panel('p1') as { n: number }).n, 0, 'nothing counts before the start'); return; }
    const n = p.n; for (const bad of [null, 'no', { n: n + 1, photo }, { n: -1 }, {}]) { s.act('p1', p.key, bad); false_++; assert.equal((s.panel('p1') as { n?: number }).n, n); }
    if (n === 1) { assert.ok(p.skip); s.act('p1', p.key, { n, skip: true }); if ((s.panel('p1') as { n: number }).n === 2) fed++; } else s.act('p1', p.key, { n, photo: n ? 'data:text/html,no' : photo });
  } }); assert.equal(fed, 1); assert.ok(false_ > 10); assert.ok(!r.evening.night.has('p1', 'parrotFood')); assert.deepEqual([...r.show.pictures.keys()].filter(k => k.startsWith('p1')), ['p1 0']); assert.equal((r.states.at(-1)!.data.finds as Find[] ?? []).filter(f => f.id === 'p1').length, 3);
});
test('Phones that never answer do not stop the glitter tribute', () => { for (const n of [1, 3, 10]) { const r = run('glitter', n, 4, { real: true, silent: true }); assert.ok(r.seconds < 230, `${r.seconds} s`); assert.ok(r.evening.night.fame.of('p0') > 0); } });

test('The spy works with one player, with a few and with ten', () => {
  let found = 0, lost = 0; for (const n of [1, 2, 3, 4, 6, 8, 10]) for (let seed = 1; seed < 7; seed++) {
    const r = run('spy', n, seed, { real: seed % 2 === 0, before: e => { e.night.choices.stranger = (['chase', 'watch', 'ignore', undefined] as const)[seed % 4]!; if (seed > 3) e.night.give('p0', 'sabre'); } }), { night } = r.evening, C = night.choices, all = Math.max(3, n); checkLines(r); assert.ok(r.seconds < 265, `${r.seconds} s`);
    assert.equal(C.spies!.length, n >= 8 ? 2 : 1); assert.equal(r.beats.filter(b => b === 'open').length, all <= 7 ? 3 : 4); if (C.spyFound) { found++; assert.ok(C.spyFate); assert.ok(r.beats.includes('torn')); } else { lost++; assert.equal(C.spyFate, undefined); assert.ok(r.beats.includes('laugh')); assert.ok(r.beats.includes('splash')); }
    for (let i = 0; i < n; i++) assert.ok(night.fame.of(`p${i}`) >= 30, 'everybody gets some fame');
  } assert.ok(found > 3 && lost > 3, `${found} found, ${lost} not found`);
});
test('Only the spy knows the spy, and all phones look the same', () => {
  const texts = new Set<string>(), r = run('spy', 8, 5, { real: true, look: s => {
    const spies = s.night.choices.spies!; for (const id of s.ids) { const p = s.panel(id); if (p?.kind === 'card' && p.key === 'role') { assert.equal(p.text, spies.includes(id) ? 'Spitzel!' : 'Ehrlich'); if (spies.includes(id)) assert.ok(p.more.includes(s.name(spies.find(q => q !== id)))); } if (p?.kind === 'choice' && p.key.startsWith('pack')) { if (!p.small!.startsWith('Du bist ehrlich')) texts.add(p.title + p.small); assert.deepEqual(p.options.map(o => o.text).sort(), ['Fauler Fisch', 'Gutes Essen']); } }
  } }); assert.equal(texts.size, 1); for (const s of r.states) { if (s.beat === 'truth') break; assert.deepEqual(s.data.truth, {}); assert.deepEqual(s.data.laughs, []); assert.ok(!JSON.stringify(s.data).includes('spies')); }
});
test('Each spy packs often enough, and all pack about the same number of times', () => {
  const random = seeded(8); for (let n = 3; n <= 10; n++) for (let k = 0; k < 20; k++) { const ids = crew(n).map(m => m.id), spies = ids.slice(0, spiesFor(n)), P = drawPackers(ids, spies, random), times = ids.map(id => P.filter(L => L.includes(id)).length); assert.equal(P.length, n <= 7 ? 3 : 4); for (const L of P) assert.equal(new Set(L).size, L.length); assert.ok(Math.max(...times) - Math.min(...times) <= 1); for (const id of spies) assert.ok(P.filter(L => L.includes(id)).length >= 1); }
});
test('The letter of the spy is in the name, but not in all names', () => {
  assert.equal(letterOf('Anna', ['Ada', 'Otto', 'Nora']), 'N'); assert.equal(letterOf('Mia', ['Mia', 'Mia']), null); assert.equal(letterOf('Jörg', ['Jan', 'Jonas']), 'Ö');
});
test('The sabre shows its owner one of the packers, and the dark hides the names', () => {
  let seen = ''; for (let seed = 1; seed < 9 && !seen; seed++) run('spy', 4, seed, { real: true, before: e => e.night.give('p1', 'sabre'), look: s => { const p = s.panel('p1'); if (p?.kind === 'card' && p.icon === 'sabre') { seen = p.text; assert.ok(!s.night.has('p1', 'sabre')); } for (const id of s.ids) if (id !== 'p1') { const q = s.panel(id); assert.ok(!(q?.kind === 'card' && q.icon === 'sabre')); } } }); assert.match(seen, /^Pirat \d: (Fauler Fisch!|Gutes Essen)$/);
  const r = run('spy', 5, 3, { before: e => { e.night.choices.stranger = 'ignore'; } }), last = r.states.at(-1)!.data.crates as Crate[]; assert.deepEqual(last.map(c => c.packers === null), [false, true, false]); assert.ok(r.states.some(s => s.data.dark === true && (s.data.packers as string[]).length === 0));
});
test('Only a spy can spoil a crate, and each good crate brings fame for all', () => {
  let tried = 0; const r = run('spy', 5, 7, { real: true, look: s => { const spies = s.night.choices.spies!; for (const id of s.ids) { const p = s.panel(id); if (p?.kind === 'choice' && p.key.startsWith('pack') && !p.chosen.length && !spies.includes(id)) { s.act(id, p.key, p.options.findIndex(o => o.text === 'Fauler Fisch')); const q = s.panel(id) as typeof p; tried++; assert.deepEqual(q.chosen, []); assert.match(q.small!, /^Du bist ehrlich/); assert.ok(q.options.find(o => o.text === 'Fauler Fisch')!.off); s.act(id, p.key, p.options.findIndex(o => o.text === 'Gutes Essen')); assert.equal((s.panel(id) as typeof p).chosen.length, 1); } } } });
  assert.ok(tried > 3); const spy = r.evening.night.choices.spies![0]!, last = r.states.at(-1)!.data.crates as Crate[]; for (const c of last) if (c.fish) assert.ok(c.packers!.includes(spy)); const fine = last.filter(c => !c.fish).length, pays = new Set(r.states.filter(s => s.beat === 'open' && s.paid).map(s => s.paid!.n)); assert.equal(pays.size, fine);
});
test('A spy who is not caught gets fame for each spoiled crate', () => {
  let free = 0, caught = 0; for (let seed = 1; seed < 30; seed++) { const r = run('spy', 5, seed), { night } = r.evening, C = night.choices, bad = (r.states.at(-1)!.data.crates as Crate[]).filter(c => c.fish).length, good = GOOD / 3 * (3 - bad), of = night.fame.of(C.spies![0]!); if (C.spyFound) { caught++; assert.equal(of, 50 + good - (C.spyFate === 'plank' ? 20 : 0)); } else { free++; assert.equal(of, 50 + good + bad * SPOILED / 3); assert.ok(r.show.ids.every(id => id === C.spies![0] || night.fame.of(id) === 50 + good)); } } assert.ok(free > 3 && caught > 3);
});
test('A spy without any fish does not get famous', () => {
  const r = run('spy', 4, 3, { real: true, look: s => { const spy = s.night.choices.spies![0]!; for (const id of s.ids) { const p = s.panel(id); if (p?.kind === 'choice' && p.key.startsWith('pack')) s.act(id, p.key, p.options.findIndex(o => o.text === 'Gutes Essen')); if (p?.kind === 'choice' && p.key === 'vote' && id !== spy) { const L = p.options.map(o => o.text); s.act(id, p.key, [L.findIndex(t => t !== s.name(spy))]); } } } });
  if (!r.evening.night.choices.spyFound) for (let i = 0; i < 4; i++) assert.equal(r.evening.night.fame.of(`p${i}`), 50 + GOOD); assert.ok((r.states.at(-1)!.data.crates as Crate[]).every(c => c.fish === 0));
});
test('Phones that never answer do not stop the spy', () => { for (const n of [1, 3, 10]) { const r = run('spy', n, 4, { real: true, silent: true }); assert.ok(r.seconds < 350, `${r.seconds} s`); } });

test('The fight against IronTooth works with one player, with a few and with ten', () => {
  let won = 0; for (const n of [1, 2, 3, 6, 10]) for (let seed = 1; seed < 6; seed++) {
    const r = run('duel', n, seed, { real: seed % 2 === 0, before: e => { const C = e.night.choices; C.spyFound = seed % 3 > 0; C.telescope = (['shout', 'trip', 'ignore'] as const)[seed % 3]!; if (seed === 4) C.spyFate = 'double'; if (seed > 2) e.night.give('p0', 'powder'); } }), { night } = r.evening; checkLines(r); assert.ok(r.seconds < 240, `${r.seconds} s`);
    if (night.choices.duel === 'won') { won++; assert.ok(!r.beats.includes('boast')); } else assert.ok(r.beats.includes('boast')); assert.ok(!night.has('p0', 'powder')); assert.equal(r.beats.at(-1), 'rock'); for (let i = 0; i < n; i++) assert.ok(night.fame.of(`p${i}`) >= 30, `${night.fame.of(`p${i}`)}`);
  } assert.ok(won > 12, `${won}`);
});
/** Runs the fight. p1 does what hand says. */
function fight(before: (e: Evening) => void, hand: (p: Extract<Panel, { kind: 'cannon' }>, live: LiveDuel, act: (v: unknown) => void) => void): { r: Run; live: LiveDuel[] } {
  const live: LiveDuel[] = []; const r = run('duel', 4, 3, { before, look: s => { const L = s.live?.() as LiveDuel | undefined; if (L && s.beat === 'fight') live.push(L); const p = s.panel('p1'); if (p?.kind === 'cannon' && L) hand(p, L, v => s.act('p1', p.key, v)); }, mine: 'p1', real: true }); return { r, live };
}
test('A cannon fires only when it is loaded, and a good aim hits', () => {
  const { r, live } = fight(() => { }, (p, L, act) => { assert.ok(!('warned' in p)); act({ aim: 7 }); act({ aim: 'left' }); act({ fire: 'yes' }); act({ aim: L.x }); act({ fire: true }); act({ fire: true }); if (p.gun === 'empty') act({ loaded: true }); }), shots = new Map<number, Ball>(); for (const L of live) { for (const b of L.balls) if (b.by === 'p1') shots.set(b.n, b); assert.ok(Math.abs(L.aims.p1!) <= 1); }
  assert.ok(shots.size > 20 && shots.size < 140, `${shots.size} shots`); assert.ok([...shots.values()].filter(b => b.how > 1).length > shots.size * .4); assert.equal(r.evening.night.medals.find(m => m.title === 'Volltreffer')!.id, 'p1');
});
test('Who ducks is not hit, but a cannon that is hit does nothing for some seconds', () => {
  const low = fight(() => { }, (_, __, act) => act({ duck: true })), high = fight(() => { }, (p, _, act) => { if (p.gun !== 'out') act({ fire: true }); }); assert.ok(low.live.every(L => L.guns.p1 !== 'out')); assert.ok(low.live.some(L => L.balls.some(b => b.at === 'p1' && b.how === 1))); assert.ok(high.live.some(L => L.guns.p1 === 'out')); assert.ok(!low.live.some(L => L.balls.some(b => b.by === 'p1')), 'nobody can fire from below');
});
test('A spy who was not found lets IronTooth fire first, and a double agent shows where he aims', () => {
  const first = (e: (v: Evening) => void) => { const { live } = fight(e, () => { }); return live.find(L => L.balls.length)!.balls[0]!.by; }; assert.equal(first(e => { e.night.choices.spyFound = false; }), ''); assert.notEqual(first(e => { e.night.choices.spyFound = true; }), '');
  const seen = (fate: 'double' | 'mercy') => fight(e => { e.night.choices.spyFound = true; e.night.choices.spyFate = fate; }, () => { }).live.some(L => L.warned.length); assert.ok(seen('double')); assert.ok(!seen('mercy'));
});
test('Phones that never answer lose the fight, but the evening goes on', () => { for (const n of [1, 3]) { const r = run('duel', n, 4, { real: true, silent: true }); assert.ok(r.seconds < 230 + DEBATE, `${r.seconds} s`); } });

test('The oracle works with one player, with a few and with ten', () => {
  for (const n of [1, 2, 3, 6, 10]) for (let seed = 1; seed < 6; seed++) {
    const r = run('oracle', n, seed, { real: seed % 2 === 0, before: e => { for (let i = 0; i < n; i++) e.night.fame.add(`p${i}`, 60); if (seed > 2) { e.night.remember('Wer war der Spitzel an Bord?', 'Bö', ['Mia', 'Jo']); e.night.remember('Was war in der Taverne wahr? Kühe haben ___ Mägen.', 'vier', ['neun', 'keine']); } } }), { night } = r.evening; checkLines(r); assert.ok(r.seconds < 420, `${r.seconds} s`);
    const v = r.states.at(-1)!; assert.equal(v.beat, 'rolls'); assert.ok(night.choices.offering); for (let i = 0; i < n; i++) { const g = night.fame.of(`p${i}`); assert.ok(g >= 90, `${g}`); }
    if (seed > 2) assert.ok(r.states.some(s => s.board?.big === LINES.o1201 && s.board.small?.includes('Kühe')), 'the story is on the board');
  }
});
/** The oracle asks four players. p1 does what hand says. offer: the number of the choice */
function asks(offer: number, hand: (s: Show, p: Panel, right: string | undefined, act: (v: unknown) => void) => void, before: (e: Evening) => void = () => { }): Run {
  const all = Object.values(RIDDLES).flat(); return run('oracle', 4, 5, { before, real: true, silent: true, look: s => { for (const id of s.ids) { const p = s.panel(id); if (p?.key === 'offering') s.act(id, p.key, offer); } const p = s.panel('p1'), q = all.find(r => r.text === s.view().board?.big); if (p) hand(s, p, q?.right, v => s.act('p1', p.key, v)); } });
}
test('Who knows the answer gets a point and gives a curse to somebody else. The challenge pays double', () => {
  let asked = 0; const r = asks(2, (_, p, right, act) => { if (p.kind === 'buzzer' && p.state === 'go') act(true); if (p.kind !== 'choice') return; const i = p.options.findIndex(o => o.text === right); if (i >= 0) { asked++; act(i); } else if (p.key.startsWith('curse')) act(p.options.findIndex(o => o.text !== 'p1')); }), { night } = r.evening;
  assert.ok(asked >= 6, `${asked}`); assert.equal(night.cursed('p1'), 0); assert.ok(['p0', 'p2', 'p3'].reduce((a, id) => a + night.cursed(id), 0) >= 6); assert.equal(night.medals.find(m => m.title === 'Rätselknacker')!.id, 'p1'); assert.equal(night.choices.offering, 'challenge'); assert.ok(night.fame.of('p1') > 300, `${night.fame.of('p1')}`);
});
test('A wrong answer is a curse for yourself, and the amulet stops the first one', () => {
  const r = asks(1, (_, p, right, act) => { if (p.kind === 'buzzer' && p.state === 'go') act(true); if (p.kind === 'choice' && p.key.startsWith('answer')) act(p.options.findIndex(o => o.text !== right)); }, e => e.night.give('p1', 'amulet')), { night } = r.evening; assert.equal(night.cursed('p1'), 5); assert.ok(!night.has('p1', 'amulet')); assert.ok(r.beats.includes('guard')); assert.equal(night.medals.find(m => m.title === 'Fluchmagnet')!.id, 'p1');
});
test('A finger that is too early has to wait', () => {
  let first = 0, from = -1; const r = asks(0, (s, p, _, act) => { if (p.kind !== 'buzzer') return; if (p.state === 'wait') act(true); if (s.beat !== 'buzz') return; if (from < 0) from = s.clock; if (p.state === 'early') act(true); if (p.state === 'go' && !first) first = s.clock - from; }); assert.ok(first > 1.4 && first < 2, `${first} s`); assert.ok(!r.beats.includes('answer'), 'nobody has answered'); for (const id of ['p0', 'p1']) assert.equal(r.evening.night.cursed(id), 0);
});
test('Every question about the evening has a recording, and every riddle has one right answer', () => {
  for (const L of Object.values(RIDDLES)) { assert.ok(L.length > 10); for (const q of L) { assert.ok(q.line && q.line in LINES); assert.equal(new Set([q.right, ...q.wrong]).size, 4); for (const t of [q.right, ...q.wrong]) assert.ok(t.length < 30, t); } }
  const seen = new Set<string>(); for (let seed = 1; seed < 9; seed++) for (const g of ['market', 'yarn', 'wheel', 'fog', 'storm', 'customs', 'glitter', 'spy', 'duel'] as const) for (const m of run(g, seed % 2 ? 5 : 9, seed, { before: e => { if (g === 'fog') e.night.choices.route = 'north'; } }).evening.night.moments) seen.add(m.question);
  const e = new Evening(); e.night.meet(crew(3)); e.leaveYard([0, 1, 2].map(i => ({ id: `p${i}`, wins: i, praise: 0 })), [['sail', 'p1'], ['flag', 'p2'], ['figure', 'p2'], ['hull', 'p2']]); e.payReef([0, 1, 2].map(i => ({ id: `p${i}`, place: i + 1 }))); for (const m of e.night.moments) seen.add(m.question); assert.ok(seen.size > 25); for (const question of seen) assert.ok(asked({ question, answer: 'a', wrong: ['b'] }).line, question);
});

test('The cave works with one player, with a few and with ten', () => {
  for (const n of [1, 2, 3, 6, 10]) for (let seed = 1; seed < 7; seed++) {
    const r = run('cave', n, seed, { real: seed % 2 === 0, silent: seed === 6, before: e => { for (let k = 0; k < seed % 4; k++) e.night.curse('p0'); } }), { night } = r.evening, v = r.states.at(-1)!; checkLines(r); assert.ok(r.seconds < 400 + (seed === 6 ? 4 * DEBATE : 0), `${r.seconds} s`);
    assert.equal(v.beat, 'smoke'); assert.ok(night.choices.ironTooth); assert.equal(r.beats.filter(b => b === 'win' || b === 'lose').length, placesFor(n) + 1); for (let i = 0; i < n; i++) assert.ok(night.fame.of(`p${i}`) >= 30, `${night.fame.of(`p${i}`)}`);
  }
});
test('Everybody in the cave knows something else, and together they know the best way', () => {
  for (const n of [1, 2, 3, 8]) for (let seed = 1; seed < 9; seed++) {
    const seen = new Map<number, Set<string>>(), people = new Map<string, string>(); run('cave', n, seed, { real: true, look: s => { const at = s.view().data.at as number; if (s.beat !== 'tells') return; for (const id of s.ids) { const p = s.panel(id); if (p?.kind !== 'secret') continue; people.set(id, p.more); (seen.get(at) ?? seen.set(at, new Set()).get(at)!).add(p.text); } } });
    assert.equal(new Set(people.values()).size, n, 'each one has an own skill'); assert.equal(seen.size, placesFor(n) + 1); if (n >= 3) for (const S of seen.values()) assert.equal(S.size, n);
  }
});
/** One player in the cave. ways: always this way */
const alone = (before: (e: Evening) => void, look: (s: Show, p: Panel, act: (v: unknown) => void) => void): Run => run('cave', 1, 3, { before, real: true, silent: true, look: s => { const p = s.panel('p0'); if (p) look(s, p, v => s.act('p0', p.key, v)); } });
test('A curse makes sides of the die red, but only once, and no throw is certain', () => {
  let cursed = 0; for (let seed = 1; seed < 12; seed++) { const seen: number[][] = []; const r = run('cave', 3, seed, { real: true, before: e => { for (const id of ['p0', 'p1', 'p2']) for (let k = 0; k < 5; k++) e.night.curse(id); } }); let row: number[] = []; for (const v of r.states) { const o = v.board?.odds; if (!o) { if (row.length) seen.push(row); row = []; } else if (o.hit === undefined && row.at(-1) !== o.sides) row.push(o.sides); } assert.equal(seen.length, 4); for (const L of seen) for (const n of L) assert.ok(n >= 1 && n <= 5, L.join()); const falls = seen.filter(L => L.some((n, i) => i > 0 && n < L[i - 1]!)).length; assert.ok(falls <= 3, 'once for each player'); cursed += falls; }
  assert.ok(cursed > 10, `${cursed}`);
});
test('The TV and the phone get the same throw, and the number on the die is the one that counts', () => {
  for (let seed = 1; seed < 7; seed++) { let throws = 0; const shown = new Map<string, Throw>(), r = run('cave', 1, seed, { real: true, look: s => { const p = s.panel('p0'), v = s.view(); if (p?.kind !== 'shake' || !p.roll) return; assert.equal(v.beat, 'dice'); assert.deepEqual(p.roll, v.data.throw); assert.ok(Math.abs(p.since! - (s.clock - v.at)) < .001); shown.set(p.key, p.roll); const R = rollOf(p.roll); if (p.odds.hit === undefined) { assert.equal(v.board?.odds?.hit, undefined, 'nobody knows the number before the die lies'); return; } assert.ok(p.since! >= R.seconds, 'the die lies'); assert.equal(R.top, p.odds.hit); assert.equal(v.board?.odds?.hit, p.odds.hit); assert.equal(v.data.won, isEnough(R.top, p.odds.sides)); throws++; } }); assert.equal(shown.size, placesFor(1) + 1); assert.ok(throws > 0); checkLines(r); }
});
test('The die falls like a real one: it never sinks into the floor, it comes to rest flat, and each number can come up', () => {
  for (let i = 0; i < 48; i++) { const face = 1 + i % 6, t = throwFor(face, i / 48, unit([i % 5 - 2, i % 3 - 1, i % 7 - 3, 1.5]), Math.random), R = rollOf(t); assert.equal(R.top, face); assert.ok(topOf(R.at(R.seconds).q).flat > .995); assert.ok(R.seconds > 1 && R.seconds < 4, `${R.seconds} s`); assert.ok(R.end[0] > .5 && R.end[0] < 6 && Math.abs(R.end[2]) < 2.5, R.end.join()); assert.deepEqual(rollOf(JSON.parse(JSON.stringify(t)) as Throw).end, R.end); for (let u = 0; u < R.seconds; u += 1 / 60) { const { p, q } = R.at(u); for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) assert.ok(p[1] + turned(q, [x * .66, y * .66, z * .66])[1] > -.06, `${u}`); } }
  assert.doesNotMatch(readFileSync(new URL('../src/shared/dice.ts', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''), /Math\.(sin|cos|tan|atan2?|hypot|exp|pow|random)|\w \*\* \w/, 'these can be different in each browser');
});
test('A phone cannot send nonsense instead of a shaken die', () => {
  for (const v of [null, 'x', {}, [], [1, 2, 3], [0, 1, 0, 0, 0, 0, NaN], [0, 1, 0, 0, 0, 0, 1e9], Array(9).fill(0), true]) assert.equal(shakenOf(v), null, JSON.stringify(v)); assert.deepEqual(shakenOf([0, 1, 0, 0, 0, 0, 1]), { pose: [0, 1, 0, 0, 0, 0, 1] }); assert.equal(shakenOf([0, 1, 0, 0, 0, 0, 1, 7])!.power, 1); assert.equal(shakenOf(.4)!.power, .4); assert.deepEqual(unit([0, 0, 0, 0]), FLAT);
});
test('The lockpick tells one more thing at the last door, and only once', () => {
  const words = new Map<number, string>(), r = alone(e => e.night.give('p0', 'lockpick'), (s, p) => { if (s.beat === 'tells' && p.kind === 'secret') words.set(s.view().data.at as number, p.text); }), long = (t: string) => t.split(/(?<=[.!])\s/).length; assert.ok(!r.evening.night.has('p0', 'lockpick')); const L = [...words.values()]; assert.equal(L.length, 4); assert.ok(long(L[3]!) > Math.max(...L.slice(0, 3).map(long)) || long(L[3]!) >= 3, L.join(' | '));
});
test('Who robs IronTooth has gold at once, and shaking ends the throw early', () => {
  let shaken = 0; const r = alone(() => { }, (s, p, act) => { if (p.key === 'ironTooth') act(2); if (p.kind === 'shake' && !p.roll) { shaken++; act(.7); } }); assert.equal(r.evening.night.choices.ironTooth, 'rob'); assert.ok(shaken >= 4 && shaken < 12, `${shaken}`); assert.ok(r.states.some(v => v.paid?.kind === 'gold' && v.paid.list[0]?.[1] === 20 && v.beat === 'rob'));
});
test('After a bad throw the way opens only when everybody has paid, and who has too little gold gets a curse', () => {
  let lost = 0, hit = 0; for (let seed = 1; seed < 9; seed++) {
    const poor = seed % 2 === 0, r = run('cave', 3, seed, { real: true, before: e => { if (poor) e.night.purse.add('p1', -999); } }), S = r.states, before = r.beats.filter(b => b === 'lose').length; lost += before; let paid = -1, at = -1;
    for (const v of S) { if (v.beat === 'win') assert.equal(v.data.toll, null); if (v.beat === 'lose' && v.paid?.kind === 'gold' && v.paid.n !== paid && v.paid.list.some(q => q[1] < 0)) { paid = v.paid.n; assert.notEqual(at, v.data.at, 'one time in each room'); at = v.data.at as number; assert.ok(Number(v.data.toll) > HOLD[(v.data.path as PlaceId[])[at]!], 'the room has stopped before'); assert.ok(v.paid.list.every(q => q[1] <= 0 && q[1] >= -TOLL)); before === 0 || lost--; } }
    if (poor) hit += r.evening.night.cursed('p1'); checkLines(r);
  }
  assert.equal(lost, 0, 'each bad throw costs gold'); assert.ok(hit > 0);
});
test('Every hint of the cave makes sense', () => {
  for (const p of [...PLACES, DOOR]) { assert.equal(new Set(p.ways.map(w => w.text)).size, 3); for (const w of p.ways) for (const k of Object.keys(SKILLS) as Skill[]) for (const how of ['good', 'fair', 'bad'] as const) { const t = hintOf(k, w, how); assert.ok(!t.includes('{') && t.length < 75, t); assert.match(t, /^[A-ZÄÖÜ].*[.!]$/); } } assert.equal(successOf(0, 4), 'done'); assert.equal(successOf(1, 5), 'done'); assert.equal(successOf(2, 4), 'close'); assert.equal(successOf(4, 5), 'failed');
});

// ---------------------------------------------------------------- The bet on the treasure
test('The bet on the treasure works with every crew, also with silent phones', () => {
  for (const n of [1, 2, 3, 8, 10]) for (let seed = 1; seed < 7; seed++) {
    const gold = (i: number) => seed === 5 ? 0 : 300 + i * 50, r = run('treasure', n, seed, { real: seed % 2 === 0, silent: seed === 6, before: e => { e.night.choices.ironTooth = (['save', 'leave', 'rob'] as const)[seed % 3]; for (let i = 0; i < n; i++) e.night.fame.add(`p${i}`, gold(i)); } }), v = r.states.at(-1)!, { count, tips, places, back } = v.data as { count: number; tips: Record<string, number>; places: Record<string, number>; back: Record<string, number> }; checkLines(r);
    assert.ok(r.seconds < 245 + (seed === 6 ? DEBATE : 0), `${r.seconds} s`); assert.equal(v.beat, 'bye'); assert.ok(count >= LEAST && count <= MOST); assert.equal(Object.keys(tips).length, n); if (seed === 6) assert.ok(Object.values(tips).every(t => t === MIDDLE)); if (n > 1) assert.ok(Object.values(back).includes(2)); assert.equal(Math.min(...Object.values(places)), 1); for (let i = 0; i < n; i++) assert.ok(r.evening.night.purse.of(`p${i}`) > Math.floor(count * (v.data.worth as number) / n * .8) - 1);
  }
});
test('The nearest guess doubles the pledge, the second one gets it back, and the ghost keeps the rest', () => {
  const G = new Map([['a', 100], ['b', 210], ['c', 185], ['d', 210]]); assert.deepEqual([...placesOf(G, 200)], [['a', 4], ['b', 1], ['c', 3], ['d', 1]]);
  assert.deepEqual([1, 2, 3].map(p => backFor(p, 5, 0)), [2, 1, 0]); assert.deepEqual([1, 2, 3, 4].map(p => backFor(p, 8, 0)), [2, 1, 1, 0]); assert.deepEqual([1, 2].map(p => backFor(p, 2, 0)), [2, 0]); assert.deepEqual([.05, .2, .5].map(o => backFor(1, 1, o)), [2, 1, 0]);
  assert.deepEqual(pledges(1000, false), { least: 200, most: 400 }); assert.deepEqual(pledges(1000, true), { least: 200, most: 600 }); assert.deepEqual(pledges(0, false), { least: 20, most: 40 });
});
test('Fame comes from the games, and gold only from loot', () => {
  assert.ok(START_GOLD === 50 && LINES.k236.includes('Fünfzig'), 'Krakeel says how much gold everybody has at the start');
  for (const game of ['yarn', 'wheel', 'fog', 'storm', 'glitter', 'spy', 'duel', 'oracle', 'cave'] as const) for (const s of run(game, 3, 5, { real: true }).states) if (s.paid?.list.length) assert.ok(s.paid.kind === 'fame' || s.paid.list.every(q => Math.abs(q[1]) <= 25), `${game}: ${s.beat}`);
  const r = run('customs', 4, 6, { real: true }), { night } = r.evening; for (const id of r.show.ids) assert.equal(night.fame.of(id), 0); assert.ok(r.show.ids.some(id => night.purse.of(id) > START_GOLD));
});
test('At the end the loot brings some more fame, the most for the best loot', () => {
  const r = run('treasure', 4, 3, { real: true, before: e => { for (let i = 0; i < 4; i++) { e.night.fame.add(`p${i}`, 1000); e.night.purse.add(`p${i}`, i * 40); } } }), last = r.states.filter(s => s.beat === 'loot' && s.paid?.kind === 'fame').at(-1)!, L = new Map(last.paid!.list); assert.equal(L.size, 4);
  for (let i = 1; i < 4; i++) assert.ok(L.get(`p${i}`)! > L.get(`p${i - 1}`)!, `${[...L]}`); for (const id of r.show.ids) assert.ok(r.evening.night.purse.of(id) > 500, 'the treasure is large');
});
test('The treasure is about so large as all that the crew has, also for a good one', () => {
  for (const n of [1, 3, 5, 10]) for (const gold of [800, 1500, 3000]) for (const count of [LEAST, 590, MOST]) { const part = count * worthOf(count, gold * n) / n; assert.ok(part > gold * .7 && part < gold * (n === 1 ? 2.3 : 1.45), `${n} ${gold} ${count} ${part}`); } assert.equal(worthOf(500, 0), 2);
});
test('Curses close the keyhole early, and a piece of the map holds it open', () => {
  assert.ok(peekFor(0, false) > peekFor(1, false) && peekFor(1, false) > peekFor(2, false) && peekFor(2, false) === peekFor(7, false) && peekFor(0, true) > peekFor(0, false) + 3 && peekFor(9, false) >= 1.5);
  const seconds: Record<string, number> = {}, r = run('treasure', 3, 2, { real: true, before: e => { e.night.give('p0', 'mapScrap'); e.night.curse('p1'); }, look: s => { for (const id of s.ids) { const p = s.panel(id); if (p?.kind === 'peep') seconds[id] = p.seconds; } } }); assert.ok(seconds.p0! > seconds.p2! && seconds.p1! < seconds.p2!); assert.ok(!r.evening.night.has('p0', 'mapScrap'));
});
test('IronTooth tells the truth about the coins when the crew has saved him', () => {
  for (let seed = 1; seed < 20; seed++) { let small = ''; const r = run('treasure', 2, seed, { real: true, before: e => { e.night.choices.ironTooth = 'save'; }, look: s => { const p = s.panel('p0'); if (p?.kind === 'number' && p.key === 'tip') small = p.small ?? ''; } }), [lo, hi] = small.match(/\d+/g)!.map(Number) as [number, number], count = r.states.at(-1)!.data.count as number; assert.ok(lo <= count && count <= hi && hi - lo <= 200, `${small} ${count}`); }
});
test('The coins are counted faster and faster, and they all stay in the chest', () => {
  assert.equal(counted(300, 0), 0); assert.equal(counted(300, 1), 300); assert.ok(counted(300, .5) < 100); for (const n of [LEAST, MOST]) { const c = new Coins(n, { x: 2.28, z: 1.28, floor: .22 }, 5); c.settle(); for (let i = 0; i < n; i++) { const [x, y, z] = c.at.slice(i * 3, i * 3 + 3) as unknown as [number, number, number]; assert.ok(Math.abs(x) < 2.3 && Math.abs(z) < 1.3 && y > .2 && y < 2.6, `${x} ${y} ${z}`); } assert.equal(new Set(c.order()).size, n); }
});

// ---------------------------------------------------------------- The end of the evening
test('Every player gets one medal, no title comes twice, and real titles come first', () => {
  const M = (title: string, id: string) => ({ game: 'yard' as const, title, why: 'hat etwas getan', id }), T = Object.keys(TITLES), ids = ['a', 'b', 'c', 'd'], mix = <V>(l: readonly V[]): V[] => [...l];
  const won = awards(ids, [M(T[0]!, 'a'), M(T[1]!, 'a'), M(T[0]!, 'b'), M(T[2]!, 'c')], mix); assert.deepEqual([...won.keys()].sort(), ids); assert.equal(won.get('a')!.title, T[1], 'the first title goes to the one who has no other'); assert.equal(won.get('b')!.title, T[0]); assert.equal(won.get('c')!.title, T[2]); assert.ok(won.get('d')!.title in SPARE);
  const random = seeded(3); for (let i = 0; i < 200; i++) { const n = 1 + Math.floor(random() * 10), who = Array.from({ length: n }, (_, k) => `p${k}`), L = Array.from({ length: Math.floor(random() * 25) }, () => M(T[Math.floor(random() * T.length)]!, who[Math.floor(random() * n)]!)), w = awards(who, L, mix); assert.equal(w.size, n); assert.equal(new Set([...w.values()].map(a => a.title)).size, n, 'no title twice'); for (const [id, a] of w) assert.ok(a.title in SPARE || L.some(m => m.id === id && m.title === a.title)); }
});
test('Each title that a chapter gives has its own line at the end', () => {
  for (const f of readdirSync(new URL('../src/games', import.meta.url), { recursive: true, encoding: 'utf8' }).filter(q => q.endsWith('.ts'))) for (const m of readFileSync(new URL(`../src/games/${f.replaceAll('\\', '/')}`, import.meta.url), 'utf8').matchAll(/\bmedal\('\w+', '([^']+)'/g)) assert.ok(m[1]! in TITLES, `${f}: ${m[1]}`);
});
test('The end works with every crew, with silent phones and with each choice for the ship', () => {
  const seen = new Set<string>(); for (const [n, seed] of [[1, 1], [2, 2], [3, 3], [5, 4], [8, 5], [10, 6], [3, 7], [3, 8], [3, 9]] as const) {
    const gold = (i: number) => seed === 5 ? 0 : 300 + (i * 37) % 90, r = run('finale', n, seed, { real: seed % 2 === 0, silent: seed === 8, before: e => { e.night.choices.ironTooth = (['save', 'leave', 'rob'] as const)[seed % 3]; for (let i = 0; i < n; i++) e.night.fame.add(`p${i}`, gold(i)); e.night.medal('yard', 'Meisterkritzler', 'hat gemalt', [['p0', 3], ['p1', 1]]); } }), { night } = r.evening, d = r.states.at(-1)!.data as { king: string; given: string[]; awards: Record<string, { title: string }>; saved: Record<string, unknown> };
    checkLines(r); assert.ok(r.seconds < 260, `${n}: ${r.seconds} s`); assert.equal(night.crowned, d.king); for (let i = 0; i < n; i++) assert.ok(gold(i) <= gold(+d.king.slice(1)), 'nobody has more than the honorary captain');
    assert.equal(Object.keys(d.awards).length, n, 'everybody goes home with something'); assert.equal(d.given.length, n === 1 ? 1 : n - 1); if (n > 1) { assert.equal(d.awards[d.king]!.title, KING); assert.ok(!d.given.includes(d.king)); } assert.equal(d.saved.future, night.choices.future); assert.ok(!JSON.stringify(d.saved).includes('data:'), 'no photo stays'); seen.add(night.choices.future!);
    const fate = { sail: ['sail'], sell: ['sell', 'sold'], sink: ['sink', 'float'] }[night.choices.future!]; for (const b of fate) assert.ok(r.beats.includes(b), b); assert.deepEqual(r.beats.slice(-2), ['stage', 'bow']);
  } assert.ok(seen.size > 1, [...seen].join());
});
test('At the end each phone shows its own poster, and the evening ends when all have seen it', () => {
  const last: Record<string, Panel> = {}, r = run('finale', 3, 4, { real: true, before: e => { for (let i = 0; i < 3; i++) e.night.fame.add(`p${i}`, 100 + i); }, look: s => { for (const id of s.ids) { const p = s.panel(id); if (p?.kind === 'poster') last[id] = p; } } }); assert.equal(r.show.finished, true);
  for (let i = 0; i < 3; i++) { const p = last[`p${i}`]; assert.ok(p?.kind === 'poster' && p.done && p.name === `Pirat ${i}` && p.fame === 100 + i && p.gold === START_GOLD && p.award && p.why); } assert.ok(last.p2?.kind === 'poster' && last.p2.award === KING);
});
test('The TV has the voices for now and for the next chapter, but never all of them', () => {
  const all = Object.keys(LINES).length; for (const phase of ['tavern', 'intro', 'yard', 'film', 'race', 'ending'] as const) { const L = recordingsFor(phase, null, 'market'); assert.ok(L.includes('s1') && L.length < all / 2, phase); for (const k of recordingsOf('market')) assert.ok(L.includes(k)); }
  const L = recordingsFor('show', 'cave', 'treasure'); for (const g of ['cave', 'treasure'] as const) for (const k of recordingsOf(g)) assert.ok(L.includes(k)); assert.ok(!L.some(k => recordingsOf('oracle').includes(k) && !/^.16\d\d$/.test(k)), 'only the answers to the crew are in each chapter'); assert.equal(new Set(L).size, L.length);
  for (const [game, most] of [['yarn', 10], ['guess', 5], ['oracle', 21]] as const) { const { needs } = run(game, 4, 3).show.view(); assert.ok(needs.length > 2 && needs.length <= most, `${game}: ${needs.length}`); const A = recordingsOf(game), B = recordingsOf(game, needs); for (const k of needs) assert.ok(!A.includes(k) && B.includes(k), k); }
});

// ---------------------------------------------------------------- The length of the evening
// ---------------------------------------------------------------- The decisions of the story
/** All real phones choose the same answer at this decision. */
const chooses = (key: string, n: number) => (s: Show): void => { for (const id of s.ids) { const p = s.panel(id); if (p?.kind === 'choice' && p.key === key && !p.chosen.includes(n)) s.act(id, key, n); } };
const talk = (game: GameId, key: string, n: number, before?: (e: Evening) => void): Run & { said: string[] } => { const r = run(game, 3, 5, { real: true, silent: true, before, look: chooses(key, n) }); checkLines(r); return { ...r, said: r.states.flatMap(v => v.say?.line ?? []).filter((l, i, L) => l !== L[i - 1]) }; };
test('Each decision of the story is remembered, and somebody answers to it', () => {
  const told = (game: GameId, key: string, field: keyof Evening['night']['choices'], want: readonly [value: string, line: string, trust: number, clue?: string][]) => want.forEach(([value, line, trust, clue], n) => {
    const r = talk(game, key, n), { night } = r.evening; assert.equal(night.choices[field], value, key); assert.ok(r.said.includes(line), `${key} ${value} without ${line}`); for (const [, other] of want) if (other !== line) assert.ok(!r.said.includes(other), `${key} ${value} with ${other}`); assert.equal(night.trust, trust, `${key} ${value}`); assert.deepEqual([...night.clues], clue ? [clue] : [], `${key} ${value}`);
  });
  told('guess', 'berta', 'berta', [['promise', 'b392', 0], ['gold', 'b393', 0], ['silent', 'b394', 1]]);
  told('storm', 'overboard', 'overboard', [['rum', 'k626', 0], ['balls', 'k627', 0], ['box', 'k628', -2, 'box']]);
  told('customs', 'master', 'master', [['truth', 'm717', 0, 'file'], ['invite', 'm719', 0], ['circle', 'm721', 1]]);
  told('glitter', 'aunt', 'aunt', [['hero', 'a811', 1], ['ours', 'a812', 2], ['liar', 'a813', -1, 'moon']]);
  told('duel', 'parley', 'parley', [['never', 'e1034', 2], ['why', 'e1036', 0, 'helm'], ['take', 'e1039', -2]]);
  told('oracle', 'asked', 'asked', [['krakeel', 'o1137', -1, 'moon'], ['ironTooth', 'o1138', 0, 'telescope'], ['gold', 'o1140', 0]]);
});
test('Krakeel tells the truth only when the crew was good to him, and then the chest gives more', () => {
  const gold = (n: number, trust: number) => { const r = talk('treasure', 'truth', n, e => { e.night.trust = trust; }), { night } = r.evening; return { end: night.choices.krakeel, said: r.said, all: r.show.ids.reduce((a, id) => a + night.purse.of(id), 0) }; };
  const told = gold(0, 3), cover = gold(1, 2), lie = gold(1, 1), self = gold(2, 1), shy = gold(2, 0); assert.deepEqual([told, cover, lie, self, shy].map(q => q.end), ['exposed', 'forgiven', 'silent', 'forgiven', 'silent']);
  assert.ok(cover.all > told.all && self.all > shy.all && lie.all < told.all, [told, cover, lie, self, shy].map(q => q.all).join()); for (const q of [cover, self]) assert.ok(q.said.includes('g1350') && q.said.includes('g1344')); assert.ok(lie.said.includes('g1351')); assert.ok(!told.said.includes('g1350') && !told.said.includes('g1351'));
});
test('What the crew has done comes back later', () => {
  const at = (game: GameId, before: (e: Evening) => void) => { const r = run(game, 3, 9, { before }); checkLines(r); return new Set(r.states.map(v => v.say?.line)); };
  const kept = at('treasure', e => Object.assign(e.night.choices, { berta: 'promise', overboard: 'rum' })), lost = at('treasure', e => Object.assign(e.night.choices, { berta: 'gold', overboard: 'box' })); assert.ok(kept.has('g1331') && kept.has('g1333') && kept.has('g1352') && !lost.has('g1331') && !lost.has('g1333') && lost.has('g1324'));
  assert.ok(at('duel', e => { e.night.choices.overboard = 'balls'; }).has('k1042')); assert.ok(at('duel', e => { e.night.choices.master = 'invite'; }).has('k1041')); assert.ok(!at('duel', () => { }).has('k1041'));
  for (const [krakeel, line] of [['forgiven', 'k1480'], ['exposed', 'k1481'], ['silent', 'k1482']] as const) assert.ok(at('finale', e => { e.night.choices.krakeel = krakeel; }).has(line)); assert.ok(at('finale', e => Object.assign(e.night.choices, { krakeel: 'forgiven', berta: 'promise', ironTooth: 'save' })).has('k1483'));
});
test('Before a decision each phone can know something else, and a note on the TV shows who will remember it', () => {
  const hints = new Map<string, string>(), r = run('glitter', 3, 4, { real: true, silent: true, look: s => { for (const id of s.ids) { const p = s.panel(id); if (p?.kind === 'choice' && p.key === 'aunt' && p.hint) hints.set(id, p.hint); } chooses('aunt', 1)(s); } }); assert.equal(new Set(hints.values()).size, 3); assert.ok(r.states.some(v => v.note?.tone === 'good'));
  const { krakeel: _, ...none } = r.evening.night.choices; assert.ok(taleOf(none).every(q => q.text && q.small && q.small.length < 45)); assert.equal(taleOf({}).length, 0);
});
test('Each chapter works with its smallest and its largest number of rounds', () => {
  for (const [game, q] of Object.entries(NEEDS)) if (game !== 'yard' && game !== 'reef' && q.each) for (const rounds of [Math.max(1, q.least), q.most]) for (const n of [1, 2, 3, 6, 10]) checkLines(run(game as GameId, n, n + rounds, { rounds, real: n % 2 === 0 }));
});
test('A crew that is late gets fewer rounds, but never fewer than possible', () => {
  let was = 99; for (const left of [5000, 3000, 2600, 2000, 1000, 0, -500]) { const k = roundsOf('oracle', ['cave', 'treasure', 'finale'], left / 3); assert.ok(k <= was && k >= NEEDS.oracle.least && k <= NEEDS.oracle.most); was = k; } assert.equal(was, NEEDS.oracle.least);
});
test('The evening is as long as the crew wants', () => {
  for (const n of [1, 4, 10]) {
    const minutes = LENGTHS.map(length => {
      const e = new Evening(length), seen: string[] = []; e.night.meet(crew(n)); e.clock = 35 + NEEDS.yard.around + NEEDS.yard.each * e.rounds('yard');
      for (let g = e.next(); g; g = e.next()) { seen.push(g); if (g === 'reef') { e.clock += NEEDS.reef.around; continue; } const r = run(g, n, n + seen.length, { evening: e, real: true }); checkLines(r); e.clock += r.seconds; }
      for (const g of ['spy', 'duel', 'cave', 'treasure', 'finale']) assert.ok(seen.includes(g), g); assert.equal(seen.includes('guess'), length !== 'short'); assert.equal(seen.filter(g => g === 'fog' || g === 'reef').length, 1); return e.clock / 60;
    }), [short, middle, long] = minutes as [number, number, number]; assert.ok(short < middle - 3 && middle < long, minutes.join()); LENGTHS.forEach((q, i) => { assert.ok(minutes[i]! < MINUTES[q] + 4, `${q} ${n} ${minutes[i]}`); assert.equal(LENGTH_NAMES[q][1], `${MINUTES[q]} Minuten`, 'The lobby shows the same time.'); });
  }
});
test('A jump into the evening does not give the crew too much time', () => { const e = new Evening('middle'), all = new Evening('middle'); e.jump('oracle'); all.jump('market'); assert.ok(e.clock > 30 * 60 && all.clock < 10 * 60); assert.ok(e.rounds('oracle') < NEEDS.oracle.most); });

/** All phones say the same to this question. */
const say = (key: string, v: number) => (s: Show) => { for (const id of s.ids) { const p = s.panel(id); if (p?.key === key) s.act(id, key, v); } };
test('Without the market Captain IronTooth comes to the tavern, and he remembers it later', () => {
  for (const [v, line] of [[0, 'e203'], [1, 'e301'], [2, 'e205']] as const) { const r = run('yarn', 3, v + 2, { real: true, before: e => { e.night.dropped.add('market'); }, look: say('telescope', v) }); checkLines(r); assert.equal(r.evening.night.choices.telescope, (['shout', 'trip', 'ignore'] as const)[v]); assert.ok(r.states.some(s => s.say?.line === line)); assert.ok(r.states.some(s => s.beat === 'arrive' && s.data.golden === true)); }
});

// ---------------------------------------------------------------- The chart
test('The chart comes before each station that the ship must sail to, and it shows the way and the fame', () => {
  for (const [route, n] of [['north', 1], ['south', 4], ['around', 10]] as const) {
    const e = new Evening(), legs: { to: string; way: string[] }[] = []; let fame: Record<string, number> = {}, was = ''; e.charts = true; e.night.meet(crew(n)); e.night.choices.route = route;
    for (let g = e.next(), after: GameId | null = null; g; g = e.next()) {
      if (g !== 'chart') { if (was === 'chart') assert.equal(g, legs.at(-1)!.to); if (after) assert.equal(g, after); was = g; after = e.after; for (const id of crew(n).map(c => c.id)) e.night.fame.add(id, 10 + (Number(id.slice(1)) * 7 + legs.length * 3) % 11); continue; }
      assert.notEqual(was, 'chart'); was = g; after = e.after; const r = run('chart', n, legs.length + 1, { evening: e }), D = r.show.view().data as unknown as { way: string[]; to: string; fame: Record<string, number>; was: Record<string, number> }; checkLines(r); assert.ok(r.seconds < (legs.length ? 13.5 : 20), `${r.seconds} s`); assert.ok(r.states.some(s => s.closes !== null));
      if (legs.length) for (const id in fame) assert.equal(D.was[id], fame[id]); else assert.ok(Object.values(D.was).every(q => q === 0)); for (const id in D.fame) assert.equal(D.fame[id], e.night.fame.of(id)); fame = D.fame; legs.push({ to: D.to, way: D.way }); assert.equal(r.states.filter(s => s.say?.line === 'k1701').length > 0, legs.length === 1);
    }
    assert.deepEqual(legs.map(l => l.to), ['wheel', ...{ north: ['fog'], south: ['reef'], around: ['storm'] }[route], 'customs', 'glitter', 'spy', 'cave']); for (const l of legs) { assert.ok(!l.way.includes(l.to)); assert.equal(l.way.includes('fog'), route === 'north' && l.to !== 'wheel' && l.to !== 'fog'); }
  }
});
test('Krakeel says who has the most fame now, but only when it is somebody new', () => {
  const e = new Evening(), names = (r: Run) => new Set(r.states.map(s => s.say).filter(s => s && !s.line).map(s => s!.text)); e.charts = true; e.jump('customs'); e.next(); e.night.meet(crew(3)); e.night.fame.add('p0', 50); assert.equal(e.next(), 'chart'); assert.equal(names(run('chart', 3, 1, { evening: e })).size, 0);
  e.night.fame.add('p2', 90); e.next(); assert.equal(e.next(), 'chart'); assert.deepEqual([...names(run('chart', 3, 1, { evening: e }))], [`${e.night.names.get('p2')} hat jetzt den meisten Ruhm!`]); e.next(); e.jump('oracle'); e.next(); assert.equal(e.next(), 'chart'); assert.equal(names(run('chart', 3, 1, { evening: e })).size, 0);
});

test('Without the chart Krakeel flies ahead to the same stations, and his banner shows who has the most fame', () => {
  for (const route of ['north', 'south', 'around'] as const) {
    const e = new Evening(), to: string[] = []; e.night.meet(crew(4)); e.night.choices.route = route; for (let g = e.next(), after: GameId | null = null; g; g = e.next()) { if (g !== 'flight') { if (after) assert.equal(g, after); after = null; continue; } after = e.after; e.night.fame.add('p2', 40); const r = run('flight', 4, to.length + 1, { evening: e, voice: to.length > 0 }); checkLines(r); assert.ok(r.seconds < 9, `${r.seconds} s`); assert.equal(r.states.filter(s => s.say?.line).length > 0, true); assert.equal(r.states.some(s => /^Pirat 2 führt mit .*Ruhm!$/.test(s.say?.text ?? '')), to.length > 0); assert.ok(r.states.some(s => s.closes !== null)); const D = r.show.view().data as { to: string; banner: string[] }; to.push(D.to); assert.equal(D.banner[0], 'Pirat 2 führt!'); }
    assert.deepEqual(to, ['wheel', ...{ north: ['fog'], south: ['reef'], around: ['storm'] }[route], 'customs', 'glitter', 'spy', 'cave']);
  }
  const all = new Map([['a', 'Ada'], ['b', 'Bo']]); assert.deepEqual(bannerOf(all, {}), ['Leinen los!', '']); assert.deepEqual(bannerOf(all, { a: 5, b: 5 }), ['Gleichstand!', '5 Ruhm']); assert.deepEqual(bannerOf(all, { a: 5, b: 1234 }), ['Bo führt!', '1.234 Ruhm']); assert.deepEqual(bannerOf(new Map([['a', 'Ada']]), { a: 7 }), ['Ada', '7 Ruhm']);
  assert.deepEqual([bannerSays(['Leinen los!', '']), bannerSays(['Gleichstand!', '5 Ruhm']), bannerSays(['Bo führt!', '1.234 Ruhm']), bannerSays(['Ada', '7 Ruhm'])], [null, 'Gleichstand mit 5 Ruhm!', 'Bo führt mit 1.234 Ruhm!', 'Ada, du hast 7 Ruhm!']);
});

// ---------------------------------------------------------------- What the crew throws
test('The figures answer to tomatoes and applause: after the sentence, once in an evening, and not too often', () => {
  const evening = new Evening(), told: { at: number; line: string | null; text: string }[] = []; let n = 0;
  const look = (s: Show) => { const say = s.view().say; if (say && say.n !== n) { n = say.n; told.push({ at: say.at, line: say.line, text: say.text }); s.react('p1', 'tomato', 'ironTooth'); s.react('p2', 'cheer', 'krakeel'); s.react('p0', 'rum', 'trader'); } };
  const r = run('market', 3, 4, { evening, look }); checkLines(r); const answers = told.filter(q => q.line && /^.16\d\d$/.test(q.line)); assert.ok(answers.length >= 1); assert.equal(new Set(answers.map(q => q.line)).size, answers.length); assert.equal(answers[0]!.line, 'e1601');
  told.forEach((q, i) => { const old = told[i - 1]; if (old?.line) assert.ok(q.at - old.at > 2.4 + .3, `${old.line} is cut`); }); answers.forEach((q, i) => { if (i) assert.ok(q.at - answers[i - 1]!.at > 45); });
  const told1 = told[told.indexOf(answers[0]!) + 1]!; assert.equal(told1.line, null); assert.match(told1.text, /Pirat 1/, 'the parrot tells who it was');
  const quiet = run('market', 3, 4); assert.ok(!quiet.states.some(s => /^.16\d\d$/.test(s.say?.line ?? ''))); n = 0; told.length = 0; run('market', 3, 4, { evening, look }); assert.ok(!told.some(q => q.line === 'e1601'));
});

test('In each station somebody comes later, falls asleep and wakes up, and the evening goes on', () => {
  const LIST: GameId[] = ['market', 'yarn', 'guess', 'wheel', 'chart', 'flight', 'fog', 'storm', 'customs', 'glitter', 'spy', 'duel', 'oracle', 'cave', 'treasure', 'finale'];
  for (const game of LIST) for (let seed = 1; seed < 5; seed++) {
    const evening = new Evening(), random = seeded(seed), all = crew(5, false); let mates = all.slice(0, 4); evening.night.meet(mates); evening.night.captain = 'p0'; const show = new Show(game, evening.script(game), evening.night, mates, random, () => 2.4, l => (LINES as Record<string, string>)[l] ?? l), done = new Set<string>(), said = new Set<string>();
    for (let i = 0; i < 30 * 700 && !show.finished; i++) {
      const t = i / 30; mates = all.slice(0, t > 8 * seed ? 5 : 4).map(m => ({ ...m, here: !(m.id === 'p1' && t > 5 * seed && t < 5 * seed + 45) && !(m.id === 'p0' && t > 50 && t < 60) })); show.update(1 / 30, mates); const line = show.view().say?.line; if (line) said.add(line);
      for (const m of mates) { const p = show.panel(m.id); if (!p || !m.here) continue; checkPanel(p); if (p.left !== undefined && p.left < (p.long ?? 9) - 2 && !done.has(m.id + p.key)) { done.add(m.id + p.key); show.act(m.id, p.key, answerOf(p, random)); } const v = movesOf(p, 1 / 30, random); if (v !== undefined) show.act(m.id, p.key, v); }
    }
    assert.ok(show.finished, `${game}, seed ${seed}, stays at ${show.beat}`); assert.ok(evening.night.fame.has('p4') || show.clock < 8 * seed, game); if (game === 'market') assert.ok(said.has('k1605') && said.has('k1606') && said.has('k1607'), [...said].join(' '));
  }
});
test('Krakeel greets nobody at the start of the evening, and each new pirate only once', () => {
  assert.ok(!run('market', 4, 2).states.some(s => /k160[567]/.test(s.say?.line ?? '')));
  const evening = new Evening(); evening.night.welcome([{ id: 'p0' }, { id: 'p1' }]); const r = run('market', 3, 2, { evening }), greets = new Set(r.states.filter(s => s.say?.line === 'k1605').map(s => s.say!.n)); assert.equal(greets.size, 1); assert.ok(r.states.some(s => s.say?.text === 'Willkommen an Bord, Pirat 2!')); assert.ok(!run('customs', 3, 2, { evening }).states.some(s => s.say?.line === 'k1605'));
});
test('Who wins a round alone cheers with the own cry, when the fame is there and nobody speaks', () => {
  const evening = new Evening(); evening.night.cries.add('p0').add('p1').add('p2'); const seen = new Map<number, { id: string; at: number; best: string[] }>();
  for (const game of ['yarn', 'customs', 'storm', 'glitter'] as const) { seen.clear(); for (const seed of [6, 7, 8]) for (const s of run(game, 3, seed, { evening }).states) if (s.cry && !seen.has(s.cry.n)) { const L = s.paid!.list, most = Math.max(...L.map(q => q[1])); seen.set(s.cry.n, { id: s.cry.id, at: s.cry.at, best: L.filter(q => q[1] === most).map(q => q[0]) }); if (s.say?.line) assert.ok(s.cry.at - s.say.at > 2.4, 'the sentence is over'); } assert.ok(seen.size, game); for (const c of seen.values()) assert.deepEqual(c.best, [c.id]); }
  assert.ok(!run('yarn', 3, 6).states.some(s => s.cry), 'without a recording nothing happens');
});
test('Without a voice on the server, names and numbers are only on the boards, and the recordings do not break off each other', () => {
  const only = /^(Das war |Willkommen an Bord|Guten Morgen)|weg vom Steuer|den meisten Ruhm!$/;
  for (const game of ['market', 'yarn', 'guess', 'wheel', 'storm', 'spy', 'oracle', 'cave', 'treasure', 'finale', 'flight'] as GameId[]) for (const n of [1, 5]) for (const seed of [2, 5]) {
    let n0 = 0, over = 0, was = ''; run(game, n, seed, { before: e => { if (seed === 5) e.night.choices.ironTooth = 'save'; }, look: s => { const { say } = s.view(); if (!say || say.n === n0) return; n0 = say.n; if (!say.line) assert.match(say.text, only, `${game}: this is already on the TV`); assert.ok(say.at > over - .05, `${game}: „${say.text}“ breaks off „${was}“`); over = say.at + (say.line ? 2.4 : callSeconds(say.text)); was = say.text; } });
  }
});
test('Somebody speaks to each board on the TV, and no sentence breaks off another one', () => {
  const LIST: GameId[] = ['market', 'yarn', 'guess', 'wheel', 'storm', 'customs', 'spy', 'oracle', 'cave', 'treasure', 'finale', 'glitter', 'duel', 'fog'], story = { ironTooth: 'save', stranger: 'watch', overboard: 'box', berta: 'promise', asked: 'gold', master: 'truth', krakeel: 'forgiven' } as const;
  for (const game of LIST) for (const n of [1, 5]) for (const seed of [2, 5]) {
    const said: { n: number; from: number; to: number; text: string }[] = [], boards: { key: string; from: number; to: number }[] = [];
    run(game, n, seed, { voice: true, before: e => { if (seed === 5) Object.assign(e.night.choices, story); }, look: s => {
      const v = s.view(), last = said.at(-1), B = v.board, key = B ? [B.big, B.small, ...(B.slips ?? []).flatMap(q => [q.text, q.small])].filter(q => q).join(' | ') : '', b = boards.at(-1); if (b?.key === key) b.to = s.clock; else boards.push({ key, from: s.clock, to: s.clock });
      if (v.say && v.say.n !== last?.n) { if (last) assert.ok(v.say.at > last.to - .05, `${game}: „${v.say.text}“ breaks off „${last.text}“`); said.push({ n: v.say.n, from: v.say.at, to: v.say.at + (v.say.line ? 2.4 : callSeconds(v.say.text)), text: v.say.text }); }
    } });
    for (const b of boards) if (b.key && b.to - b.from > 1.5) assert.ok(said.some(q => q.from < b.to && q.to > b.from), `${game}: nobody says „${b.key}“`);
  }
});
test('Krakeel reads the papers aloud while the crew chooses, each one to its end', () => {
  const read = new Set<string>(); let papers: string[] = [], rounds = 0; run('yarn', 4, 3, { voice: true, look: s => { const v = s.view(); if (s.beat === 'choose') { papers = v.board?.slips?.map(q => q.text) ?? papers; if (v.say && !v.say.line) read.add(v.say.text.replace(/\.$/, '')); } else if (s.beat === 'write' && papers.length) { for (const p of papers) assert.ok(read.has(p.replace(/\.$/, '')), p); papers = []; read.clear(); rounds++; } } }); assert.ok(rounds);
});
