import assert from 'node:assert/strict';
import test from 'node:test';
import { PARTS, firstOutfit, packOutfit, randomOutfit, readOutfit, turnPart, type Part } from '../src/shared/outfit.ts';

test('An outfit survives the way over the wire, and nothing else gets through', () => {
  for (let i = 0; i < 200; i++) { const o = randomOutfit(); assert.deepEqual(readOutfit(packOutfit(o)), o); }
  for (const bad of [undefined, null, 1, {}, '', '0', '000000', '00000000', '9999999', '-100000', '000000x', '<b>0000', ['0000000'], '０００００００']) assert.equal(readOutfit(bad), null, String(bad));
});

test('Each colour has an own first outfit', () => { assert.equal(new Set(Array.from({ length: 10 }, (_, i) => packOutfit(firstOutfit(i)))).size, 10); });

test('After the last piece of a drawer comes the first one again', () => {
  const o = firstOutfit(3); for (const p of Object.keys(PARTS) as Part[]) { let q = o; for (let i = 0; i < PARTS[p]; i++) q = turnPart(q, p, 1); assert.deepEqual(q, o); assert.deepEqual(turnPart(turnPart(o, p, -1), p, 1), o); assert.equal(turnPart({ ...o, [p]: 0 }, p, -1)[p], PARTS[p] - 1); }
});
