import assert from 'node:assert/strict';
import test from 'node:test';
import { ForwardTilt, slope, steerValue, tilt } from '../src/phone/tilt.ts';
import { WIDTH, ReefSlalom } from '../src/games/reef-slalom/rules.ts';

const drive = (game: ReefSlalom, ids: string[], bot: boolean, max = 200) => { for (let t = 0; t < max * 60 && !game.finished; t++) { if (bot) for (const id of ids) { const { x, y } = game.botSteering(id); game.input(id, x, y); } game.step(1 / 60); } };

test('Exactly one boat stays, and the places match the times', () => {
  for (let s = 1; s <= 60; s++) {
    const ids = ['a', 'b', 'c', 'd', 'e'], g = new ReefSlalom(); g.start(ids, s); g.begin(); drive(g, ids, true);
    const L = g.ranking(); assert.equal(L.length, 5); assert.ok(g.finished);
    for (let i = 1; i < L.length; i++) assert.ok(L[i]!.time <= L[i - 1]!.time, `seed ${s}`);
    assert.equal(L[0]!.place, 1);
  }
});

test('Same seed, same race', () => {
  const run = () => { const g = new ReefSlalom(); g.start(['a', 'b'], 7); g.begin(); drive(g, ['a', 'b'], true); return JSON.stringify(g.ranking()); };
  assert.equal(run(), run());
});

test('No boat leaves the water, also not with bad inputs', () => {
  const g = new ReefSlalom(); g.start(['a'], 3); g.begin(); g.input('a', NaN); g.input('a', 99); g.input('unknown', 1);
  for (let i = 0; i < 90; i++) { g.step(1 / 60); for (const b of g.world().boats) assert.ok(Math.abs(b.x) <= WIDTH / 2); }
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
