// The button for a break: Everybody can stop the game, and nothing moves until somebody lets it go on.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { WebSocket } from 'ws';
import { Room } from '../src/server/room.ts';
import { packCry } from '../src/shared/keepsake.ts';
import { packOutfit, readOutfit } from '../src/shared/outfit.ts';

type M = Record<string, any>;
const socket = (L: M[]) => ({ readyState: 1, send: (t: string) => { L.push(JSON.parse(t)); }, close() { } }) as unknown as WebSocket;
const forward = (r: Room, s: number): void => { for (let i = 0; i < s * 60; i++) r.advance(1 / 60); };
const party = (from?: string) => { const r = new Room(10), tv: M[] = [], a: M[] = [], b: M[] = []; r.tvJoins(socket(tv)); const ids = [r.phoneJoins(socket(a), 'device-of-player-a', 'Ada')!, r.phoneJoins(socket(b), 'device-of-player-b', 'Bo')!] as const; const q = r as unknown as { time: number; shows: number; evening: { clock: number } }; if (from) { r.go(null, from); r.stands(q.shows); } return { r, tv, a, b, ids, q, state: (L: M[]) => L.filter(m => m.t === 'state').at(-1)! }; };

test('Each phone can stop the game, and each other phone can let it go on', () => {
  const { r, tv, a, b, ids, q, state } = party('market'); forward(r, 3); const { time } = q, { clock } = q.evening; assert.ok(time > 2.5);
  r.halt(ids[1], true); assert.deepEqual(state(a).held, { by: 'Bo', back: null }); assert.deepEqual(tv.at(-1), { t: 'hold', held: { by: 'Bo', back: null }, clock: time }); const n = tv.length; forward(r, 600); assert.equal(q.time, time); assert.equal(q.evening.clock, clock, 'A break makes the evening not shorter'); assert.equal(tv.length, n, 'Nobody gets anything new');
  r.halt(ids[0], true); assert.equal(state(b).held.by, 'Bo'); r.halt(ids[0], false); assert.deepEqual(state(b).held, { by: 'Ada', back: 3 }); forward(r, 2.5); assert.equal(q.time, time, 'First everybody picks up the phone again'); r.halt(ids[0], false); forward(r, .6); assert.ok(q.time > time); assert.equal(state(a).held, null); assert.equal(tv.filter(m => m.t === 'hold').at(-1)!.held, null); r.shutDown();
});

test('While it counts down, somebody can still stop it again', () => {
  const { r, ids, q, a, state } = party('market'); forward(r, 1); const { time } = q; r.halt(null, true); assert.equal(state(a).held.by, ''); r.halt(ids[0], false); forward(r, 1); r.halt(ids[1], true); forward(r, 30); assert.equal(q.time, time); r.halt(null, false); forward(r, 3.2); assert.ok(q.time > time); r.shutDown();
});

test('The time that is left for an answer, and the race, wait too', () => {
  const { r, ids, a, q, state } = party('reef'); forward(r, 20); r.halt(ids[0], true); const { phase } = state(a), { time } = q; forward(r, 300); r.steer(ids[0], 1, .5, 0); assert.equal(state(a).phase, phase); assert.equal(q.time, time); r.shutDown();
  const m = party('market'); let left = NaN; for (let i = 0; i < 3000 && Number.isNaN(left); i++) { m.r.advance(1 / 60); const p = m.state(m.a).panel; if (p?.left !== undefined) left = p.left; } assert.ok(left > 0); m.r.halt(m.ids[0], true); const before = m.state(m.a).panel.left; forward(m.r, 100); m.r.halt(m.ids[1], false); assert.ok(Math.abs(m.state(m.a).panel.left - before) < .05); m.r.shutDown();
});

test('In the tavern there is nothing to stop, and nonsense changes nothing', () => {
  const { r, ids, a, state } = party(); r.halt(ids[0], true); assert.equal(state(a).held, null); r.go(null); r.halt(ids[0], 'yes'); r.halt('stranger', true); r.halt(ids[0], false); assert.equal(state(a).held, null); r.halt(ids[0], true); assert.ok(state(a).held); r.skip(ids[0]); r.skip(null); forward(r, 5); assert.equal(r.state, 'intro'); r.shutDown();
});

test('Who comes back during the break sees it too', () => {
  const { r, ids } = party('market'); r.halt(ids[0], true); const tv: M[] = [], b: M[] = []; r.tvJoins(socket(tv)); assert.equal(tv.at(-1)!.t, 'hold'); r.phoneJoins(socket(b), 'device-of-player-b', 'Bo'); assert.equal(b.filter(m => m.t === 'state').at(-1)!.held.by, 'Ada'); r.shutDown();
});

test('In a break everybody can change the own poster, also in the race, and the TV shows it at once', () => {
  const { r, tv, a, ids, q, state } = party('reef'); for (let i = 0; i < 4000 && r.state !== 'race'; i++) { r.steer(ids[0], i, Math.sin(i / 9), 0); r.steer(ids[1], i, Math.sin(i / 9), 0); r.advance(1 / 60); } assert.equal(r.state, 'race'); const crew = () => tv.filter(m => m.t === 'crew').at(-1)!.players.find((p: M) => p.id === ids[0]), old = crew().outfit, next = packOutfit({ ...readOutfit(old)!, body: 2, hat: 3 }); assert.notEqual(old, next);
  r.dress(ids[0], next, true); forward(r, .1); assert.equal(crew().outfit, old, 'Nobody changes the clothes in a boat');
  r.halt(ids[0], true); const { time } = q; r.dress(ids[0], next, true); r.rename(ids[0], '  Adele   die Erste und Letzte '); forward(r, 1); assert.equal(crew().outfit, next); assert.equal(crew().name, 'Adele die Erst'); assert.equal(q.time, time, 'The game still waits');
  assert.equal(a.filter(m => m.t === 'welcome').at(-1)!.name, 'Adele die Erst', 'The phone knows what is left of the name'); assert.equal(state(a).held.by, 'Adele die Erst', 'It still knows who has stopped the game');
  r.rename(ids[0], '   '); r.rename(ids[0], 7); r.rename('stranger', 'Bo'); forward(r, .1); assert.equal(crew().name, 'Adele die Erst'); r.shutDown();
});

test('A new cry in a break waits quietly on the TV', () => {
  const { r, tv, ids } = party('market'), cry = packCry(Float32Array.from({ length: 48000 }, (_, i) => Math.sin(i / 20) * .8), 48000)!; assert.ok(cry); r.halt(ids[0], true); r.keep(ids[0], 'cry', cry); const m = tv.filter(m => m.t === 'keep').at(-1)!; assert.equal(m.data, cry); assert.equal(m.fresh, false); r.shutDown();
});
