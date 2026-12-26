import assert from 'node:assert/strict';
import test from 'node:test';
import { PARTS, firstOutfit, packOutfit, randomOutfit, readOutfit, turnPart, withCaptainsHat, withCustomsCap, type Part } from '../src/shared/outfit.ts';
import { chinOf, lookName, tallOf } from '../src/stage/crew.ts';
import { SHEET } from '../src/stage/cutout.ts';

test('An outfit survives the way over the wire, and nothing else gets through', () => {
  for (let i = 0; i < 200; i++) { const o = randomOutfit(); assert.deepEqual(readOutfit(packOutfit(o)), o); }
  for (const bad of [undefined, null, 1, {}, '', '0', '000000', '00000000', '9999999', '-100000', '000000x', '<b>0000', ['0000000'], '０００００００']) assert.equal(readOutfit(bad), null, String(bad));
});

test('Each colour has an own first outfit', () => { assert.equal(new Set(Array.from({ length: 10 }, (_, i) => packOutfit(firstOutfit(i)))).size, 10); });

test('After the last piece of a drawer comes the first one again', () => {
  const o = firstOutfit(3); for (const p of Object.keys(PARTS) as Part[]) { let q = o; for (let i = 0; i < PARTS[p]; i++) q = turnPart(q, p, 1); assert.deepEqual(q, o); assert.deepEqual(turnPart(turnPart(o, p, -1), p, 1), o); assert.equal(turnPart({ ...o, [p]: 0 }, p, -1)[p], PARTS[p] - 1); }
});
test('Nobody can choose the hats of the game, and the customs cap also takes the place of the hat of the captain', () => {
  const own = packOutfit(firstOutfit(3)), captain = withCaptainsHat(own), cap = withCustomsCap(own); for (const w of [captain, cap]) { assert.equal(readOutfit(w), null); assert.equal(packOutfit(readOutfit(w, true)!), w); }
  assert.equal(withCustomsCap(captain), cap); assert.notEqual(cap, captain);
});

test('The sheet of a pirate has space for the tallest figure with each hat, also with the hat of the captain', () => {
  const free = SHEET.pirate[3] / 100; for (let body = 0; body < PARTS.body; body++) for (let hat = 0; hat < PARTS.hat; hat++) { const word = packOutfit({ ...firstOutfit(0), body, hat }); for (const w of [word, withCaptainsHat(word), withCustomsCap(word)]) { const look = lookName(0, w), top = tallOf(look); assert.ok(top > chinOf(look) + 1 && top < free, `${w}: ${top}`); } }
});
