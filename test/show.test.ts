// The chapters that the server directs. Each one runs with a clock of its own and with sailors that answer at random.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Evening } from '../src/games/evening.ts';
import { LINES } from '../src/games/words.ts';
import { answerOf, movesOf } from '../src/games/show/bots.ts';
import { Show, type Mate } from '../src/games/show/engine.ts';
import { GOAL, START, SHIP, costOf, makeBay, readCourse, touches } from '../src/games/fog/bay.ts';
import { byPlace, together } from '../src/games/show/purse.ts';
import { THINGS } from '../src/games/storm/things.ts';
import { Strokes } from '../src/phone/motion.ts';
import { YARNS } from '../src/games/tavern/lines.ts';
import { plain } from '../src/games/tavern/rules.ts';
import type { GameId, Panel, ShowState } from '../src/shared/show.ts';

const seeded = (seed: number) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const crew = (n: number, bot = true): Mate[] => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Pirat ${i}`, color: i, bot, here: true }));
interface Run { show: Show; evening: Evening; beats: string[]; states: ShowState[]; seconds: number }
/** Runs a whole chapter. players: real phones, they answer each panel once. look: sees each step. mine: this phone answers only in look */
function run(game: GameId, n: number, seed: number, o: { real?: boolean; silent?: boolean; before?: (e: Evening) => void; mine?: string; look?: (s: Show) => void } = {}): Run {
  const evening = new Evening(), random = seeded(seed), mates = crew(n, !o.real); evening.night.meet(mates); evening.night.captain = 'p0'; o.before?.(evening);
  const show = new Show(game, evening.script(game), evening.night, mates, random, () => 2.4, l => (LINES as Record<string, string>)[l] ?? l), beats: string[] = [], states: ShowState[] = [], done = new Set<string>();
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
function checkLines(r: Run): void { for (const s of r.states) if (s.say?.line) assert.ok(s.say.line in LINES, s.say.line); }

test('The market works with one player, with a few and with ten', () => {
  for (const n of [1, 2, 3, 6, 10]) for (let seed = 1; seed < 6; seed++) {
    const r = run('market', n, seed), { night } = r.evening; checkLines(r); assert.ok(r.seconds < 200, `${r.seconds} s`); assert.equal(r.beats.filter(b => b === 'offer').length, 5);
    assert.ok(night.owner('telescope'), 'Somebody always gets the dented telescope.'); assert.ok(r.states.some(s => s.closes !== null));
    for (const s of r.states) if (s.data.fear) for (const f of Object.values(s.data.fear as Record<string, number>)) assert.ok(f >= 100 && f <= 150);
  }
});
test('Phones that never answer do not stop the market', () => { const r = run('market', 3, 4, { real: true, silent: true }); assert.ok(r.seconds < 230, `${r.seconds} s`); });
test('Real phones can bid, but never more than they have', () => {
  const r = run('market', 3, 9, { real: true, look: s => { const p = s.panel('p1'); if (p?.kind === 'number') { assert.ok(p.max <= 150); s.act('p1', p.key, 9999); s.act('p1', p.key, -5); s.act('p1', p.key, 1.5); } } }); checkLines(r);
});

test('The shares of the gold are fair', () => {
  const four = byPlace([{ id: 'a', score: 9 }, { id: 'b', score: 5 }, { id: 'c', score: 5 }, { id: 'd', score: 0 }], 1), sum = [...four.values()].reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - 400) < 6, `${sum}`); assert.equal(four.get('b'), four.get('c')); assert.ok(four.get('a')! > four.get('b')! && four.get('c')! > four.get('d')! && four.get('d')! >= 40);
  const pot = (how: 'done' | 'close' | 'failed') => [...together([{ id: 'a', score: 3 }, { id: 'b', score: 1 }], 1, how).values()].reduce((a, b) => a + b, 0); for (const [how, n] of [['done', 200], ['close', 150], ['failed', 100]] as const) assert.ok(Math.abs(pot(how) - n) < 3, `${how} ${pot(how)}`);
});

test('The stories in the tavern work with one player, with a few and with ten', () => {
  for (const n of [1, 2, 3, 6, 10]) for (let seed = 1; seed < 6; seed++) {
    const r = run('yarn', n, seed), { night } = r.evening; checkLines(r); assert.ok(r.seconds < 260, `${r.seconds} s`); assert.equal(r.beats.filter(b => b === 'choose').length, 3); assert.equal(r.show.view().guests.length, 0, 'The sailors go again.');
    const all = Array.from({ length: n }, (_, i) => night.purse.of(`p${i}`)); for (const g of all) assert.ok(g >= 35 && g <= 100 * 2.5 + 3, `${g}`); if (n > 2) assert.ok(Math.abs(all.reduce((a, b) => a + b, 0) - 100 * n) < 3 * n + 3, `${all}`);
    for (const s of r.states) if (s.beat === 'choose' && s.board?.slips) { const L = s.board.slips.map(q => q.text); assert.ok(L.length >= 4 && L.length <= 11); assert.equal(new Set(L).size, L.length); }
  }
});
test('Nobody can hand in the truth, and nobody can choose the own lie', () => {
  let tried = 0, own = 0; run('yarn', 3, 4, { real: true, mine: 'p1', look: s => {
    const p = s.panel('p1'), Y = YARNS.find(y => p?.small === y.text); if (p?.kind === 'text' && p.done === null) { if (!p.note) { s.act('p1', p.key, `  ${Y!.truth.toUpperCase()}! `); assert.equal((s.panel('p1') as typeof p).done, null); assert.ok((s.panel('p1') as typeof p).note); tried++; } else s.act('p1', p.key, 'mein kleiner Trick'); }
    if (p?.kind === 'choice') { const i = p.options.findIndex(o => o.text === 'mein kleiner Trick'); assert.ok(i >= 0 && p.options[i]!.off); s.act('p1', p.key, i); assert.ok(!(s.panel('p1') as typeof p | null)?.chosen?.includes(i)); own++; }
  } }); assert.ok(tried >= 3 && own > 0);
});
test('Phones that never answer do not stop the tavern', () => { for (const g of ['yarn', 'guess'] as const) for (const n of [1, 3]) { const r = run(g, n, 4, { real: true, silent: true }); assert.ok(r.seconds < 420, `${g} ${r.seconds} s`); } });
test('Berta asks with one player, with a few and with ten', () => {
  for (const n of [1, 2, 3, 5, 6, 10]) for (let seed = 1; seed < 6; seed++) {
    const r = run('guess', n, seed, { real: seed % 2 === 0, before: e => { e.night.liar = 'p0'; } }), { night } = r.evening; checkLines(r); assert.ok(r.seconds < 330, `${r.seconds} s`); assert.ok(r.beats.includes('water')); const all = Array.from({ length: n }, (_, i) => night.purse.of(`p${i}`)); for (const g of all) assert.ok(g >= 30 && g <= 253, `${n}: ${all}`);
    assert.equal(r.beats.filter(b => b === 'truth').length, n < 6 ? 3 : 2); if (n > 2) assert.ok(Math.abs(all.reduce((a, b) => a + b, 0) - 100 * n) < 3 * n + 3, `${all}`);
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
    r.evening.jump('wheel'); r.evening.next(); assert.equal(r.evening.next(), night.choices.route === 'north' ? 'fog' : 'reef');
  }
  assert.equal(ways.size, 2);
});
test('Who turns most wins the wheel, but nobody turns faster than a hand can', () => {
  let most = 0; const r = run('wheel', 3, 2, { real: true, mine: 'p2', look: s => { const p = s.panel('p2'); if (p?.kind === 'spin') { s.act('p2', p.key, p.go ? 99 : 5); s.act('p2', p.key, -3); } const L = s.live?.() as { turns: Record<string, number> } | undefined; if (L) most = Math.max(most, L.turns.p2!); } });
  assert.ok(most > 60 && most <= 8 * 20 + 9, `${most}`); assert.equal(r.evening.night.crowned, 'p2');
});
test('Phones that never answer do not stop the fight for the wheel', () => { for (const n of [1, 3]) { const r = run('wheel', n, 4, { real: true, silent: true }); assert.ok(r.seconds < 110, `${r.seconds} s`); assert.ok(r.evening.night.choices.route); } });

test('A bay always has a free way, but the straight one is never free', () => {
  for (let seed = 1; seed < 300; seed++) { const { rocks, free } = makeBay(seeded(seed * 31)); assert.ok(rocks.length >= 9, `${rocks.length}`); assert.equal(touches(free, rocks).length, 0); assert.ok(touches([START, GOAL], rocks).length > 0, `${seed}`); for (const r of rocks) { assert.ok(Math.hypot(r.x - START[0], r.y - START[1]) > r.r + SHIP); assert.ok(Math.hypot(r.x - GOAL[0], r.y - GOAL[1]) > r.r + SHIP); } assert.ok(costOf(free, rocks) < costOf([START, GOAL], rocks)); }
});
test('Only a course from the ship to the gap counts', () => {
  assert.equal(readCourse([[50, 95], [50, 50]]), undefined); assert.equal(readCourse([[10, 20], [50, 3]]), undefined); assert.equal(readCourse([[50, 95], [NaN, 4], [50, 3]]), undefined); assert.equal(readCourse('no'), undefined); assert.equal(readCourse(Array.from({ length: 200 }, () => [50, 3])), undefined); assert.deepEqual(readCourse([[52, 92], [30, 50], [49, 5]]), [START, [30, 50], GOAL]);
});
test('The crew rows through the fog with one player, with a few and with ten', () => {
  for (const n of [1, 2, 3, 6, 10]) for (let seed = 1; seed < 6; seed++) {
    const r = run('fog', n, seed, { real: seed % 2 === 0, before: e => e.night.give('p0', 'telescope') }), { night } = r.evening; checkLines(r); assert.ok(r.seconds < 200, `${r.seconds} s`); assert.ok(!night.has('p0', 'telescope')); assert.ok(r.beats.includes('row') && r.beats.at(-1) !== 'row');
    const all = Array.from({ length: n }, (_, i) => night.purse.of(`p${i}`)); for (const g of all) assert.ok(g > 0 && g <= 251, `${n}: ${all}`); if (n > 1) assert.ok(night.medals.some(m => m.title === 'Adlerauge')); assert.ok(!all.some(Number.isNaN)); assert.ok(r.show.ids.every(k => !k.startsWith('guest-')));
  }
});
test('Phones that never answer do not stop the fog', () => { for (const n of [1, 3]) { const r = run('fog', n, 4, { real: true, silent: true }); assert.ok(r.seconds < 230, `${r.seconds} s`); } });

test('The storm works with one player, with a few and with ten, and everybody gets gold', () => {
  const ends = new Set<string>(); for (const n of [1, 2, 3, 6, 10]) for (let seed = 1; seed < 6; seed++) {
    const r = run('storm', n, seed, { real: seed % 2 === 0 }), { night } = r.evening; checkLines(r); assert.ok(r.seconds < 220, `${r.seconds} s`); assert.deepEqual(r.beats, ['', 'enter', 'storm', 'calm', 'port'].filter(b => r.beats.includes(b))); assert.ok(night.choices.storm); ends.add(night.choices.storm!);
    const all = Array.from({ length: n }, (_, i) => night.purse.of(`p${i}`)); for (const g of all) assert.ok(g > 0 && g <= 252, `${n}: ${all}`); if (n > 1) assert.ok(night.medals.some(m => m.title === 'Sturmbezwinger')); assert.ok(r.show.ids.every(k => !k.startsWith('guest-')));
  }
  assert.ok(ends.has('done'), [...ends].join());
});
test('An order in the storm is always for somebody else, and only the right one can do it', () => {
  let orders = 0, waves = 0; const r = run('storm', 4, 5, { real: true, mine: 'p1', look: s => {
    const P = s.crew.map(m => ({ id: m.id, p: s.panel(m.id) })), me = P.find(q => q.id === 'p1')!.p; for (const { p } of P) if (p?.kind === 'deck' && p.left !== undefined) { orders++; assert.ok(!p.things.some(t => THINGS.find(q => q.name === t.name)!.call === p.title), p.title); }
    if (me?.kind !== 'deck') return; if (me.lean) { waves++; s.act('p1', me.key, { tilt: me.lean }); s.act('p1', me.key, { tilt: 7 }); return; }
    for (const [i, t] of me.things.entries()) { const call = THINGS.find(q => q.name === t.name)!.call, wanted: boolean = P.some(({ id, p }) => id !== 'p1' && p?.kind === 'deck' && p.left !== undefined && p.title === call), n: number = me.n + i + 1; s.act('p1', me.key, { did: i }); const now = s.panel('p1') as Panel & { kind: 'deck' }; assert.equal(now.n, n); assert.equal(now.ok, wanted, call); }
    s.act('p1', me.key, { did: 5 }); s.act('p1', me.key, 'no'); s.act('p1', me.key, null);
  } }); assert.ok(orders > 100 && waves > 10); checkLines(r);
});
test('Phones that never answer sink the ship, but the evening goes on', () => { for (const n of [1, 3]) { const r = run('storm', n, 4, { real: true, silent: true, before: e => e.night.give('p0', 'oilskin') }), { night } = r.evening; assert.ok(r.seconds < 190, `${r.seconds} s`); if (n === 3) { assert.equal(night.choices.storm, 'failed'); assert.ok(!night.has('p0', 'oilskin'), 'The oilskin has done one order.'); } assert.ok(night.purse.of('p0') > 0); } });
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
test('The eyepatch makes its owner the first officer, and it shows one crate', () => {
  let seen = ''; const r = run('customs', 4, 3, { real: true, before: e => e.night.give('p2', 'eyepatch'), look: s => { const p = s.panel('p2'); if (p?.kind === 'secret') seen = p.text; if (p?.kind === 'stamp') assert.equal(p.note, seen); } });
  assert.deepEqual(r.states.find(s => s.beat === 'cap')!.data.officers, ['p2']); assert.match(seen, /^In einer Kiste von Pirat/); assert.ok(!r.evening.night.has('p2', 'eyepatch'));
});
test('Phones that never answer do not stop the customs', () => { for (const n of [1, 3]) { const r = run('customs', n, 4, { real: true, silent: true }); assert.ok(r.seconds < 330, `${r.seconds} s`); } });
