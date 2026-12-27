import test from 'node:test';
import assert from 'node:assert/strict';
import { PHONE, places, type Place } from '../src/both/places.ts';

/** The corners on the screen, also after a quarter turn */
const box = ({ x, y, w, h, turned }: Place) => turned ? { l: x, t: y, r: x + h, b: y + w } : { l: x, t: y, r: x + w, b: y + h };
const meet = (a: Place, b: Place) => { const p = box(a), q = box(b), E = .01; return p.l < q.r - E && q.l < p.r - E && p.t < q.b - E && q.t < p.b - E; };

test('On all screens the TV, the phone and the buttons have their own place', () => {
  for (const [W, H] of [[320, 568], [360, 600], [390, 780], [412, 915], [430, 700], [568, 320], [780, 360], [915, 412], [768, 1024], [1024, 768], [1920, 1080]] as const) for (const look of ['both', 'tv', 'phone'] as const) {
    const p = places(W, H, look), name = `${W}x${H} ${look}`; for (const q of [p.tv, p.phone, p.bar]) { const b = box(q); assert.ok(b.l >= -.01 && b.t >= -.01 && b.r <= W + .01 && b.b <= H + .01 && q.w > 0 && q.h > 0, name); }
    assert.ok(Math.abs(p.tv.w / p.tv.h - 16 / 9) < .01, name); assert.ok(p.phone.w / p.phone.scale >= PHONE.w - .01 && p.phone.h / p.phone.scale >= PHONE.h - .01, `${name}: the phone page has enough pixels`);
    if (look !== 'phone') assert.ok(!meet(p.tv, p.bar), name); if (look !== 'tv') assert.ok(!meet(p.phone, p.bar), name); if (look === 'both') { assert.ok(!meet(p.tv, p.phone), name); assert.ok(p.phone.scale > .45, `${name}: ${p.phone.scale}`); assert.ok(p.tv.w * p.tv.h > W * H * .2, name); } else if (look === 'tv') assert.ok(p.tv.w >= places(W, H, 'both').tv.w, name);
  }
});
test('While somebody types, the phone page has the complete screen', () => { for (const look of ['both', 'tv', 'phone'] as const) assert.deepEqual(places(390, 780, look, true).phone, { x: 0, y: 0, w: 390, h: 780, scale: 1 }); });
