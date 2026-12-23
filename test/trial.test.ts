// The test mode: Each game starts alone, and all its runs together show everything.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { WebSocket } from 'ws';
import { Room } from '../src/server/room.ts';
import { TRIALS, TRIAL_GAMES, nextRun, runOf, type TrialState } from '../src/games/trial.ts';
import { HELPS, isStation } from '../src/games/evening.ts';
import { YARNS } from '../src/games/tavern/lines.ts';
import { isTruth } from '../src/games/tavern/rules.ts';

type M = Record<string, any>;
const socket = (L: M[]) => ({ readyState: 1, send: (t: string) => { if (!/^."t":"(live|world)"/.test(t)) L.push(JSON.parse(t)); }, close() { } }) as unknown as WebSocket;
const open = () => { const r = new Room(10), tv: M[] = [], a: M[] = []; r.tvJoins(socket(tv)); const id = r.phoneJoins(socket(a), 'device-of-player-a', 'Ada')!, q = r as unknown as { trial: TrialState | null; shows: number; players: { bot: boolean }[]; evening: { night: { choices: M; owner(g: string): string | null } } }; r.try(true); return { r, tv, a, id, q, state: () => a.filter(m => m.t === 'state').at(-1)!, now: () => tv.filter(m => m.t === 'phase').at(-1)!.trial as TrialState }; };
const RUNS = TRIAL_GAMES.flatMap(g => TRIALS[g].runs.map((run, i) => ({ key: `${g}/${i}`, game: g, run })));

test('All runs together show each choice, each thing from the market and each station that a crew can leave out', () => {
  assert.ok(TRIAL_GAMES.every(g => g === 'intro' || g === 'yard' || isStation(g))); assert.ok(RUNS.every(({ run }) => run.name && run.todo.length && run.todo.every(q => q.length < 90)));
  for (const [gear, station] of Object.entries(HELPS)) assert.ok(RUNS.some(q => q.game === station && q.run.gear === gear), gear); for (const s of ['market', 'yarn', 'wheel', 'reef', 'storm', 'customs', 'glitter', 'oracle'] as const) assert.ok(RUNS.some(q => q.run.short?.includes(s)), s);
  const seen = (k: string) => new Set(RUNS.map(q => (q.run.choices as M | undefined)?.[k]).filter(v => v !== undefined)); assert.deepEqual([seen('stranger').size, seen('telescope').size, seen('storm').size, seen('spyFound').size, seen('spyFate').size, seen('ironTooth').size], [3, 3, 3, 2, 2, 3]);
});
test('The run about the truth starts with the stories from its hint', () => {
  const run = TRIALS.yarn.runs.find(q => q.tales)!, words = [...run.todo.join(' ').matchAll(/„([^“]+)“/g)].map(m => m[1]!); assert.equal(words.length, run.tales!.length); run.tales!.forEach((k, i) => assert.ok(isTruth(YARNS.find(Y => Y.story === k)!, words[i]!), k));
  const { r } = open(); r.try(`yarn/${TRIALS.yarn.runs.indexOf(run)}`); const { needs } = (r as unknown as { show: { view(): { needs: string[] } } }).show.view(); r.shutDown(); assert.ok(run.tales!.every(k => needs.includes(k)), String(needs));
});
test('Each run starts at its game, goes to its end alone, and then the list comes back', { timeout: 120_000 }, () => {
  const { r, q, now, state } = open(); assert.deepEqual(now(), { done: [], now: null });
  for (const { key, game, run } of RUNS) {
    r.try(key); assert.equal(now().now, key); assert.equal(r.state, game === 'intro' ? 'intro' : game === 'yard' ? 'yard' : game === 'reef' ? 'film' : 'show', key); if (r.state === 'show') { assert.equal(state().game, game); for (const [k, v] of Object.entries(run.choices ?? {})) assert.equal(q.evening.night.choices[k], v); if (run.gear) assert.ok(q.evening.night.owner(run.gear)); }
    assert.equal(q.players.filter(p => p.bot).length, run.bots ?? 3); r.stands(q.shows); let k = 0; for (; k < 60 * 30 && !r.waiting; k++) { if (k % 40 === 39) r.forward(); r.advance(1 / 30); } if (!r.waiting) for (; k < 900 * 30 && !r.waiting; k++) r.advance(1 / 30); assert.ok(r.waiting, `${key} does not end`); assert.ok(now().done.includes(key), key); assert.equal(now().now, null);
  }
  assert.equal(now().done.length, RUNS.length); assert.equal(nextRun(now(), null), null); r.shutDown();
});
test('The phone starts the next run, going back does not count, and a normal evening knows nothing about it', () => {
  const { r, id, q, state, now } = open(); assert.equal(state().trial, 'intro/0'); r.go(id); assert.equal(r.state, 'intro'); r.skip(null); assert.equal(r.state, 'tavern'); assert.deepEqual(now().done, []); assert.equal(state().trial, 'intro/1');
  r.try('duel/1'); r.stands(q.shows); r.forward(); assert.equal(state().panel.kind, 'cannon'); r.halt(id, true); r.halt(id, false); r.skip(null); assert.equal(state().trial, 'duel/2'); assert.equal(state().held, null); for (const bad of ['duel/9', 'nothing/0', '__proto__/0', 7, null]) { r.try(bad); assert.equal(r.state, 'tavern'); } assert.equal(runOf('duel'), null);
  r.try(false); assert.equal(now(), null); r.try('duel/0'); assert.equal(r.state, 'tavern'); r.forward(); r.go(id); assert.equal(r.state, 'intro'); r.try(true); assert.equal(now(), null); r.shutDown();
});
test('After a restart of the server the list still knows what is done', () => {
  const { r, id } = open(); r.try('intro/1'); for (let i = 0; i < 9000 && !r.waiting; i++) r.advance(1 / 30); r.try('storm/0'); const again = new Room(10, '', undefined, JSON.parse(JSON.stringify({ ...r.save(), evening: null, yard: null }))), a: M[] = []; assert.equal(again.state, 'tavern'); again.phoneJoins(socket(a), 'device-of-player-a', 'Ada'); assert.equal(a.filter(m => m.t === 'state').at(-1)!.trial, 'intro/0'); assert.ok(id); r.shutDown(); again.shutDown();
});
