// The row of lights that shows how loud the microphone hears a player.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { follow, lightsFor } from '../src/phone/level.ts';
import { loudness } from '../src/phone/shout.ts';

test('A quiet room is dark, a normal voice shows something, and only a roar fills the row', () => {
  assert.equal(lightsFor(loudness(.004), 18), 0); const voice = lightsFor(loudness(.04), 18), roar = lightsFor(loudness(.6), 18); assert.ok(voice >= 5 && voice <= 9, String(voice)); assert.equal(roar, 18);
  for (let v = 0; v < 1; v += .01) assert.ok(lightsFor(v + .01, 18) >= lightsFor(v, 18));
});
test('The row goes up at once and comes down slowly', () => { assert.equal(follow(.1, .9, .016), .9); const down = follow(.9, 0, .1); assert.ok(down > .6 && down < .9); assert.equal(follow(.05, 0, 1), 0); assert.equal(follow(0, 7, .1), 1); });
