import assert from 'node:assert/strict';
import test from 'node:test';
import { ForwardTilt, slope, steerValue, tilt } from '../src/phone/tilt.ts';
import { PLANKS, SIGHT, ReefSlalom, edgeAt, reefFor } from '../src/games/reef-slalom/rules.ts';
import { ALONE } from '../src/games/reef-slalom/timing.ts';

const drive = (game: ReefSlalom, ids: string[], bot: boolean, max = 200) => { for (let t = 0; t < max * 60 && !game.finished; t++) { if (bot) for (const id of ids) { const { x, y } = game.botSteering(id); game.input(id, x, y); } game.step(1 / 60); } };

test('The boat that got furthest wins', () => {
  for (let s = 1; s <= 60; s++) {
    const ids = ['a', 'b', 'c', 'd', 'e'], g = new ReefSlalom(); g.start(ids, s); g.begin(); drive(g, ids, true);
    const L = g.ranking(); assert.equal(L.length, 5); assert.ok(g.finished);
    const way = (id: string) => g.way(id); for (let i = 1; i < L.length; i++) assert.ok(way(L[i]!.id) <= way(L[i - 1]!.id), `seed ${s}`);
    assert.deepEqual(L.map(p => p.place), [1, 2, 3, 4, 5]);
  }
});

test('Each hit costs one plank, and after a hit the boat is safe for a moment', () => {
  const g = new ReefSlalom(); g.start(['a', 'b'], 2); g.begin(); const hits: number[] = []; let left = PLANKS;
  while (!g.out('a')) { const q = g.botSteering('b'); g.input('b', q.x, q.y); g.step(1 / 60); const b = g.world().boats.find(q => q.id === 'a')!; if (b.planks < left) { assert.equal(b.planks, left - 1); left = b.planks; hits.push(g.world().time); assert.ok(g.out('a') || b.f < 0, 'it is thrown back'); } }
  assert.equal(hits.length, PLANKS); for (let i = 1; i < hits.length; i++) assert.ok(hits[i]! - hits[i - 1]! > 1.2);
});

test('One player alone can play: The reef has an end, and a crash is not the end of the story', () => {
  let through = 0, lost = 0;
  for (let s = 1; s <= 24; s++) { const g = new ReefSlalom(), helm = s % 2; g.start(['a'], s); g.begin(); while (!g.finished) { if (helm) { const q = g.botSteering('a'); g.input('a', q.x, q.y); } g.step(1 / 60); } const w = g.world(); if (w.last!.lost === null) { through++; assert.ok(w.time > 45 && w.time < 60); } else { lost++; assert.ok(w.last!.lost > ALONE.sail + 3 && w.last!.gaps.length > 3); } assert.equal(g.ranking()[0]!.place, 1); }
  assert.ok(through > 5 && lost > 5, `${through} through, ${lost} lost`);
});

test('The last boat must still get through the last piece, then the reef ends', () => {
  const ids = ['a', 'b', 'c']; let through = 0, lost = 0;
  for (let s = 1; s <= 30; s++) {
    const g = new ReefSlalom(); g.start(ids, s); g.begin(); let from = 0, crash = 0, before = Infinity;
    // Two of them are not good helmsmen: Now and then they do nothing.
    while (!g.finished) {
      ids.forEach((id, i) => { const q = Math.sin(g.world().time * 1.3 + i * 2 + s) > .1 + i * .3 ? { x: 0, y: 0 } : g.botSteering(id); g.input(id, q.x, q.y); }); g.step(1 / 60); const w = g.world(), left = w.boats.filter(b => b.out === null).length;
      if (!w.last) { assert.ok(left > 1, 'one boat alone is always in the last piece'); continue; }
      if (!from) { from = w.time; assert.ok(w.last.exit > SIGHT + 10, 'nobody sees the end of the reef jump'); }
      assert.ok(w.last.exit <= before); before = w.last.exit; if (w.last.lost !== null && !crash) crash = w.time;
      for (const h of w.obstacles) assert.ok(h.d < w.last.exit + 8, 'behind the exit is only water');
    }
    const w = g.world(), all = g.ranking(), long = w.time - from; assert.ok(long > 3 && long < (w.last!.lost === null ? 9 : 22), `last piece ${long} s`); assert.equal(all.filter(p => p.place === 1).length, 1, `one winner, seed ${s}`);
    if (w.last!.lost === null) { through++; assert.ok(w.obstacles.every(h => h.d < 1), 'all rocks are behind the boat'); assert.equal(g.out(all[0]!.id), false); }
    else { lost++; assert.equal(g.out(all[0]!.id), true); assert.ok(w.time - crash < 14, `nobody waits long for the ship: ${w.time - crash} s`); }
  }
  assert.ok(through > 3 && lost > 3, `${through} through, ${lost} lost`);
});

test('The ship fits through the gaps between the rocks', () => {
  for (let s = 1; s <= 12; s++) { const g = new ReefSlalom(); g.start(['a', 'b'], s); g.begin(); while (!g.finished && !g.world().last?.lost) g.step(1 / 60); while (!g.finished) { g.step(1 / 60); const w = g.world(); for (const [d, x] of w.last!.gaps) for (const h of w.obstacles) if (h.kind === 'rock' && Math.abs(h.d - d) < 1.2) assert.ok(Math.abs(h.x - x) - h.r > 1.05, `seed ${s}: ${Math.abs(h.x - x) - h.r}`); } }
});

test('Same seed, same race', () => {
  const run = () => { const g = new ReefSlalom(); g.start(['a', 'b'], 7); g.begin(); drive(g, ['a', 'b'], true); return JSON.stringify(g.ranking()); };
  assert.equal(run(), run());
});

test('No boat leaves the water, also not with bad inputs', () => {
  const g = new ReefSlalom(); g.start(['a'], 3); g.begin(); g.input('a', NaN); g.input('a', 99); g.input('unknown', 1);
  for (let i = 0; i < 90; i++) { g.step(1 / 60); for (const b of g.world().boats) assert.ok(Math.abs(b.x) <= reefFor(1).wide); }
});

test('The reef is wider for more players, and it gets narrower on the way', () => {
  const three = reefFor(3), ten = reefFor(10); assert.ok(ten.wide > three.wide + 2 && ten.narrow > three.narrow + 1);
  const L = [0, 200, 400, 600, 800, 1000].map(d => edgeAt({ ...three, origin: 0 }, d)); assert.equal(L[0], three.wide); assert.ok(Math.abs(L[5]! - three.narrow) < 1e-9); for (let i = 1; i < 5; i++) assert.ok(L[i]! < L[i - 1]!);
  const g = new ReefSlalom(); g.start(['a', 'b', 'c'], 3); g.begin(); g.input('a', 1);
  for (let i = 0; i < 60 * 60 && !g.finished; i++) { g.input('a', 1); for (const b of ['b', 'c']) { const q = g.botSteering(b); g.input(b, q.x, q.y); } g.step(1 / 60); const w = g.world(); for (const b of w.boats) if (b.out === null) assert.ok(Math.abs(b.x) <= edgeAt(w.reef, w.distance + b.d) + .01); }
});

test('Boats go forward and back between two limits, and nobody drives through another boat', () => {
  const g = new ReefSlalom(); g.start(['a', 'b'], 5); const run = (s: number) => { for (let i = 0; i < s * 60; i++) g.step(1 / 60); return g.world().boats; }, [a0] = g.world().boats;
  g.input('a', 0, 1); let [a, b] = run(.5); assert.ok(a!.d > a0!.d + 2 && a!.f > 5, 'forward'); assert.equal(a!.x, a0!.x); assert.equal(b!.f, 0);
  [a] = run(5); const front = a!.d; assert.ok(front > 6); g.input('a', 0, NaN); [a] = run(1); assert.equal(a!.d, front, 'a bad input changes nothing');
  g.input('a', 0, -1); [a] = run(5); assert.ok(a!.d < 0 && a!.d > -2);
  g.input('a', 0, 1); run(5); g.input('b', -1, 1); g.input('a', 1, 0); for (let i = 0; i < 600; i++) { [a, b] = run(1 / 60); assert.ok(Math.hypot(a!.x - b!.x, (a!.d - b!.d) / 2.4) > .9); }
});

test('The course is possible: a good helmsman lasts long', () => {
  const z: number[] = []; for (let s = 1; s <= 40; s++) { const g = new ReefSlalom(); g.start(['a'], s); g.begin(); drive(g, ['a'], true); z.push(g.ranking()[0]!.time); }
  z.sort((a, b) => a - b); console.log(`  Practice boat alone: median ${z[20]} s, shortest ${z[0]} s, longest ${z[39]} s`); assert.ok(z[20]! > 25);
});

test('Practice has no rocks and no end, and the boats already react', () => {
  const g = new ReefSlalom(); g.start(['a', 'b'], 5); g.input('a', -1); let d = 0;
  for (let i = 0; i < 30 * 60; i++) { g.step(1 / 60); const w = g.world(); assert.ok(w.distance >= d); d = w.distance; assert.equal(w.obstacles.length, 0); }
  assert.equal(g.finished, false); assert.equal(g.world().time, 0); assert.ok(g.world().boats[0]!.x < -6); assert.equal(g.world().speed, 9);
  g.begin(); g.step(1 / 60); assert.ok(g.world().speed - 9 < .01, 'no jump in the speed');
  while (!g.world().obstacles.length) g.step(1 / 60); assert.ok(Math.min(...g.world().obstacles.map(h => h.d)) > 40, 'the first rocks are far away');
});

test('A long practice does not make the race harder', () => {
  const rows = (practice: number) => { const g = new ReefSlalom(); g.start(['a'], 9); for (let i = 0; i < practice * 60; i++) g.step(1 / 60); g.begin(); for (let i = 0; i < 240; i++) g.step(1 / 60); return g.world().obstacles.length; };
  assert.equal(rows(0), rows(40));
});

test('The top edge away from the player goes forward, from each position of the hand', () => {
  for (const hold of [10, 45, 75]) {
    const f = new ForwardTilt(); let t = 0; const hand = (to: number, s: number) => { let v = 0; for (let i = 0; i < s * 60; i++) v = f.value(slope(to, 0), t += 1000 / 60); return v; };
    assert.equal(hand(hold, 1), 0); assert.ok(hand(hold - 18, .1) > .7, `forward from ${hold}`); assert.equal(hand(hold, .1), 0); assert.ok(hand(hold + 14, .1) < -.5, `back from ${hold}`); hand(hold, 1);
    assert.equal(hand(hold - 20, 60), 0, 'a new way to hold the phone becomes the middle');
  }
  assert.ok(Math.abs(slope(70, 0) - 70) < .001); assert.ok(Math.abs(slope(45, 25) - slope(45, 0)) < 4, 'a tilt to the side is not a tilt forward');
  assert.ok(Math.abs(slope(0, -40, 90) - 40) < .001); assert.ok(Math.abs(slope(0, 40, 270) - 40) < .001);   // sideways, both ways
});

test('A tilt to the right steers to the right, in each position', () => {
  assert.ok(tilt(0, 20) > 19);                       // flat on the hand
  assert.ok(tilt(45, 20) > 10);                      // held at an angle
  assert.ok(tilt(70, 90) > 19);                      // upright like a steering wheel, 20 degrees to the right
  assert.ok(tilt(20, 0, 90) > 19);                   // sideways, top edge left
  assert.ok(tilt(-20, 0, 270) > 19);                 // sideways, top edge right
  assert.ok(Math.abs(tilt(50, 0)) < .001); assert.ok(tilt(30, -20) < -10);
  assert.equal(steerValue(1), 0); assert.equal(steerValue(40), 1); assert.equal(steerValue(-40), -1);
});
