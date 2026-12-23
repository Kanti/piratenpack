// The chapters that the server directs. Each one runs with a clock of its own and with sailors that answer at random.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Evening } from '../src/games/evening.ts';
import { LINES } from '../src/games/words.ts';
import { answerOf } from '../src/games/show/bots.ts';
import { Show, type Mate } from '../src/games/show/engine.ts';
import { byPlace, together } from '../src/games/show/purse.ts';
import type { GameId, Panel, ShowState } from '../src/shared/show.ts';

const seeded = (seed: number) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const crew = (n: number, bot = true): Mate[] => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Pirat ${i}`, color: i, bot, here: true }));
interface Run { show: Show; evening: Evening; beats: string[]; states: ShowState[]; seconds: number }
/** Runs a whole chapter. players: real phones, they answer each panel once. look: sees each step */
function run(game: GameId, n: number, seed: number, o: { real?: boolean; silent?: boolean; before?: (e: Evening) => void; look?: (s: Show) => void } = {}): Run {
  const evening = new Evening(), random = seeded(seed), mates = crew(n, !o.real); evening.night.meet(mates); evening.night.captain = 'p0'; o.before?.(evening);
  const show = new Show(game, evening.script(game), evening.night, mates, random, () => 2.4, l => (LINES as Record<string, string>)[l] ?? l), beats: string[] = [], states: ShowState[] = [], done = new Set<string>();
  for (let i = 0; i < 30 * 600 && !show.finished; i++) {
    show.update(1 / 30, mates); const v = show.view(); if (v !== states.at(-1)) states.push(v); if (v.beat !== beats.at(-1)) beats.push(v.beat); o.look?.(show);
    for (const m of mates) { const p = show.panel(m.id); if (p) checkPanel(p); if (o.real && !o.silent && p?.left !== undefined && p.left < (p.long ?? 9) - 2 && !done.has(m.id + p.key)) { done.add(m.id + p.key); show.act(m.id, p.key, answerOf(p, random)); } }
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
