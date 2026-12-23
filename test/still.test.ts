import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Still } from '../src/stage/digits.ts';

test('A text stands still while its figure only breathes, and glides when it goes away', () => {
  const s = new Still(); let now = 0; const next = (x: number) => s.next(x, 10, now += 16); assert.equal(next(200), 200);
  for (let i = 0; i < 300; i++) assert.equal(next(200 + Math.sin(i * .3) * 8), 200, 'It does not move with each breath.');
  let last = 200; for (let i = 0; i < 200; i++) { const x = next(500 + Math.sin(i * .3) * 8); assert.ok(x >= last - .001 && x - last < 60, `${last} ${x}`); last = x; } assert.ok(Math.abs(last - 500) <= 19, `${last}`);
  s.reset(); assert.equal(next(900), 900);
});
