import assert from 'node:assert/strict';
import test from 'node:test';
import { LEAST, Pace } from '../src/stage/pace.ts';

/** A computer that needs so many ms for a picture. fixed does not depend on the pixels, full is for the most pixels. */
const run = (p: Pace, seconds: number, o: { fixed: number; full: number; gpu?: boolean; quiet?: boolean; screen?: number }): { fps: number; changes: number } => {
  const step = 1000 / (o.screen ?? 60); let t = 0, n = 0, changes = 0;
  while (t < seconds * 1000) { const work = o.fixed + o.full * p.quality ** 2, dt = Math.ceil(work / step) * step; t += dt; n++; if (p.frame(dt / 1000, o.quiet ?? false, o.gpu ? work : null)) changes++; }
  return { fps: n / seconds, changes };
};
const at = (q: number) => new Pace({ q, limit: 1 });

test('A slow computer gets a smooth picture within a few seconds, with fewer pixels', () => {
  for (const gpu of [true, false]) for (const full of [30, 60, 120]) { const p = at(1); run(p, 6, { fixed: 3, full, gpu }); const { fps, changes } = run(p, 10, { fixed: 3, full, gpu }); assert.ok(fps > 58, `${full} ms: ${fps} pictures per second with ${p.quality}`); assert.equal(changes, 0, 'then nothing changes any more'); }
});

test('It never stays slow and sharp', () => { const p = at(1); run(p, 12, { fixed: 30, full: 40, gpu: true }); assert.equal(p.quality, LEAST); });

test('In a quiet moment a fast computer gets more pixels, but never in the race', () => {
  const p = at(.6); run(p, 20, { fixed: 1, full: 5, gpu: true }); assert.equal(p.quality, .6); run(p, 30, { fixed: 1, full: 5, gpu: true, quiet: true }); assert.ok(p.quality > .95, `${p.quality}`);
});

test('It does not go up and down again and again', () => { const p = at(.6); run(p, 60, { fixed: 2, full: 22, quiet: true }); const { changes, fps } = run(p, 600, { fixed: 2, full: 22, quiet: true }); assert.ok(changes <= 20, `${changes} changes in ten minutes`); assert.ok(fps > 59, `${fps}`); });

test('After some slow moments the picture gets sharp again', () => {
  const p = at(.75), fast = { fixed: 1, full: 6, quiet: true }; for (let i = 0; i < 12; i++) { run(p, 5, fast); run(p, 2, { fixed: 30, full: 20, quiet: true }); } assert.ok(p.quality < .7, `${p.quality}`); run(p, 300, fast); assert.ok(p.quality > .95, `${p.quality}`);
});

test('Without values from the card, a screen with 30 pictures per second does not make the picture ugly', () => { const p = at(.75); run(p, 30, { fixed: 2, full: 6, screen: 30 }); assert.ok(p.quality >= .5, `${p.quality}`); });

test('A single long picture changes nothing', () => { const p = at(.75); let n = 0; for (let i = 0; i < 1200; i++) if (p.frame(i % 90 === 0 ? .12 : 1 / 60, false, null)) n++; assert.equal(n, 0); });
