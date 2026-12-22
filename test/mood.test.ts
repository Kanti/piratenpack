import assert from 'node:assert/strict';
import test from 'node:test';
import { Feeling, moodOf, type Moment, type Mood } from '../src/games/reef-slalom/mood.ts';
import { Oars } from '../src/games/reef-slalom/oars.ts';
import { ReefSlalom } from '../src/games/reef-slalom/rules.ts';
import { ALONE, DARK, GOLD, THROUGH } from '../src/games/reef-slalom/timing.ts';

test('Each pirate has the face that fits: fear before a rock, sad in the water, joy for the winner', () => {
  const seen = new Set<Mood>(), ids = ['a', 'b', 'c'], g = new ReefSlalom(); g.start(ids, 4); g.begin(); let changes = 0; const face = new Feeling();
  const at = (phase: Moment['phase'], clock: number): Moment => ({ phase, clock, at: 0, world: g.world(), winner: 'a' });
  for (let i = 0; !g.finished; i++) {
    for (const b of ids) { const q = g.botSteering(b); g.input(b, q.x, q.y); } g.step(1 / 60);
    for (const b of ids) { const out = g.outSince(b), m = moodOf(b, at('race', 30), out); seen.add(m); if (out !== null && out > 1 && out < 4 && g.world().last?.lost == null) assert.equal(m, 'sad', 'nobody smiles in the water'); if (b === 'a' && face.set(m, i / 60)) changes++; }
  }
  for (const m of ['calm', 'grim', 'fear', 'relief', 'sad'] as const) assert.ok(seen.has(m), m);
  assert.ok(changes < g.world().time * 2.2, `the face flickers: ${changes} changes in ${g.world().time} s`);
  const through = g.world().last?.lost === null, E = through ? THROUGH : ALONE; assert.equal(moodOf('a', at('ending', E.storm + DARK + .5), null), 'fear', 'the sky gets dark');
  if (through) { assert.equal(moodOf('a', at('ending', GOLD + 1), null), 'joy'); assert.equal(moodOf('b', at('ending', GOLD + 1), 9), 'grim'); }
});

test('The oars do what the boat does', () => {
  const run = (side: number, ahead: number) => { const o = new Oars(), from = [...o.phase]; for (let i = 0; i < 60; i++) o.row(1 / 60, side, ahead); return [o.phase[0] - from[0]!, o.phase[1] - from[1]!] as const; };
  const [idle] = run(0, 0), [fast] = run(0, 1), [back] = run(0, -1), right = run(1, 0), left = run(-1, 0);
  assert.ok(idle > .5 && fast > idle * 2.5 && back < -1); assert.ok(right[0] > idle && right[1] < 0, 'to the right the left oar pulls and the right one pushes back'); assert.ok(left[1] > idle && left[0] < 0);
});
