import assert from 'node:assert/strict';
import test from 'node:test';
import { LEAST, Pace } from '../src/stage/pace.ts';
import { random } from '../src/games/reef-slalom/rules.ts';

/** A computer that needs so many ms for a picture. fixed does not depend on the pixels, full is for the most pixels. gpu: the browser tells the time of the card. mark: only an upper limit. stutter: so often something else makes a picture late. */
interface Computer { fixed: number; full: number; gpu?: boolean; mark?: boolean; quiet?: boolean; screen?: number; stutter?: number }
const run = (p: Pace, seconds: number, o: Computer, r = random(3)): { fps: number; changes: number; quality: number } => {
  const step = 1000 / (o.screen ?? 60); let t = 0, n = 0, changes = 0, sum = 0;
  while (t < seconds * 1000) { const work = o.fixed + o.full * p.quality ** 2, dt = (Math.ceil(work / step) + (r() < (o.stutter ?? 0) ? 1 : 0)) * step; t += dt; n++; sum += p.quality * dt; if (p.frame(dt / 1000, o.quiet ?? false, { exact: o.gpu ? work : null, atMost: o.mark ? work + 5 : null })) changes++; }
  return { fps: n / seconds, changes, quality: sum / t };
};
const at = (q: number) => new Pace({ q }, null);

test('A slow computer gets a smooth picture within a few seconds, with fewer pixels', () => {
  for (const gpu of [true, false]) for (const full of [30, 60, 120]) { const p = at(1); run(p, 6, { fixed: 3, full, gpu }); const { fps, changes } = run(p, 10, { fixed: 3, full, gpu }); assert.ok(fps > 58, `${full} ms: ${fps} pictures per second with ${p.quality}`); assert.equal(changes, 0, 'then nothing changes any more'); }
});

test('It never stays slow and sharp', () => { const p = at(1); run(p, 12, { fixed: 30, full: 40, gpu: true }); assert.equal(p.quality, LEAST); });

test('In a quiet moment a fast computer gets more pixels, but never in the race', () => {
  const p = at(.6); run(p, 20, { fixed: 1, full: 5, gpu: true }); assert.equal(p.quality, .6); run(p, 30, { fixed: 1, full: 5, gpu: true, quiet: true }); assert.ok(p.quality > .95, `${p.quality}`);
});

test('It does not go up and down again and again', () => { const p = at(.6); run(p, 60, { fixed: 2, full: 22, quiet: true }); const { changes, fps } = run(p, 600, { fixed: 2, full: 22, quiet: true }); assert.ok(changes <= 20, `${changes} changes in ten minutes`); assert.ok(fps > 59, `${fps}`); });

test('After some slow moments the picture gets sharp again', () => {
  const p = at(.75), fast = { fixed: 1, full: 6, quiet: true }; for (let i = 0; i < 12; i++) { run(p, 5, fast); run(p, 2, { fixed: 30, full: 20, quiet: true }); } run(p, 20, fast); assert.ok(p.quality > .95, `${p.quality}`);
});

test('Without values from the card, a screen with 30 pictures per second does not make the picture ugly', () => { const p = at(.75); run(p, 30, { fixed: 2, full: 6, screen: 30 }); assert.ok(p.quality >= .5, `${p.quality}`); });

test('A single long picture changes nothing', () => { const p = at(.75); let n = 0; for (let i = 0; i < 1200; i++) if (p.frame(i % 90 === 0 ? .12 : 1 / 60, false)) n++; assert.equal(n, 0); });

test('When something else makes the picture stutter, a card with time left keeps all pixels', () => {
  for (const seed of [1, 2, 3, 4, 5]) for (const o of [{ gpu: true }, { mark: true }]) { const p = at(1), r = random(seed), c = { fixed: 1, full: 1.8, quiet: true, ...o }, bad = run(p, 45, { ...c, stutter: .2 }, r); assert.ok(bad.quality > .9, `${seed} ${JSON.stringify(o)}: ${bad.quality}`); run(p, 5, c, r); assert.equal(p.quality, 1); }
});

test('When nobody knows the time of the card, the picture is sharp again soon after the stutter', () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) { const p = at(1), r = random(seed), c = { fixed: 1, full: 6, quiet: true }; run(p, 8, { ...c, stutter: .25 }, r); run(p, 14, c); assert.equal(p.quality, 1, `${seed}`); }
});

test('Fewer pixels that do not help come back, and it does not try that again all the time', () => {
  const p = at(1), c = { fixed: 20, full: 4, quiet: true }, first = run(p, 60, c); assert.ok(first.quality > .85, `${first.quality}`); assert.equal(p.quality, 1); const { changes } = run(p, 600, c); assert.ok(changes <= 12, `${changes} changes in ten minutes`);
});

test('A new scene does not wait because of the old one', () => {
  const p = at(.6), heavy = { fixed: 2, full: 40, quiet: true }, easy = { fixed: 2, full: 8, quiet: true }; run(p, 120, heavy); assert.ok(p.quality < .7, `${p.quality}`); p.newScene(); run(p, 14, easy); assert.equal(p.quality, 1);
});

test('A weak card with some stutter stays smooth', () => {
  const p = at(.6), r = random(7), c = { fixed: 2, full: 22, quiet: true }; let sum = 0; for (let i = 0; i < 5; i++) sum += run(p, 8, { ...c, stutter: .2 }, r).fps * 8 + run(p, 52, c, r).fps * 52; assert.ok(sum / 300 > 55, `${sum / 300}`);
});
