// The island of the treasure: hills, palms and the dark mouth of a cave.
import { INK, ell, form, keepTones, reseed, rr, sp, type G2, type Point, type Tones } from './paintbox.js';

const cut = (g: G2, P: readonly (readonly number[])[], c: Tones, ink = 5) => form(g, sp(P as readonly Point[]), { c, ink, n: 26 });
const FAR: Tones = ['#4a7a8c', '#3a6480', '#28406a'], NEAR = keepTones('#5aa884', '#3a8a70', '#1f5a5c'), LEAF = keepTones('#7cc08a', '#4aa074', '#23685c'), SAND: Tones = ['#ffe9b8', '#ecc78a', '#a8784c'], TRUNK: Tones = ['#b98258', '#96603f', '#4c2c48'];
/** A palm. (x, y) is its foot. */
export function palm(g: G2, x: number, y: number, h: number, lean = 0): void {
  const X = x + lean, Y = y - h, w = h * .055; cut(g, [[x - w, y, 1], [x + (X - x) * .3 - w * .8, y - h * .5], [X - w * .6, Y, 1], [X + w * .6, Y, 1], [x + (X - x) * .3 + w * .9, y - h * .5], [x + w, y, 1]], TRUNK, 4); for (let i = 1; i < 7; i++) { const k = i / 7, q = x + (X - x) * k * k; g.strokeStyle = '#4c2c48'; g.lineWidth = 3; g.beginPath(); g.moveTo(q - w, y - h * k); g.lineTo(q + w, y - h * k - 3); g.stroke(); }
  for (const a of [-2.9, -2.3, -1.2, -.7, -.1, .35, 2.8]) { const L = h * .46, ex = X + Math.cos(a) * L, ey = Y + Math.sin(a) * L * .7 + L * .28, mx = X + Math.cos(a) * L * .55, my = Y + Math.sin(a) * L * .75 - L * .08; cut(g, [[X, Y + 4, 1], [mx, my - L * .13], [ex, ey, 1], [mx, my + L * .13]], LEAF, 4); } for (const [a, b] of [[-7, 4], [8, 6], [0, 13]] as const) form(g, ell(X + a, Y + b, h * .035, h * .035), { c: TRUNK, ink: 3, n: 2 });
}
/** On a sheet of 1200 x 620, 0 is the middle of the water line. */
export function isle(g: G2): void {
  reseed(8); cut(g, [[-520, 20, 1], [-430, -130], [-300, -210], [-190, -330], [-90, -430, 1], [-20, -400], [40, -480, 1], [130, -380], [210, -290], [330, -220], [450, -120], [540, 20, 1]], FAR, 6); cut(g, [[-590, 30, 1], [-480, -70], [-340, -130], [-210, -110], [-60, -190], [80, -200], [220, -130], [370, -120], [500, -50], [590, 30, 1]], NEAR, 6);
  // The cave
  cut(g, [[-120, 10, 1], [-130, -90], [-86, -170], [0, -200], [86, -170], [130, -90], [120, 10, 1]], ['#8c96b0', '#6a6a88', '#4a4468'], 6); cut(g, [[-72, 10, 1], [-80, -66], [-40, -124], [0, -136], [40, -124], [80, -66], [72, 10, 1]], ['#1b1836', '#0e0c24', '#080616'], 5); for (const x of [-34, 0, 34]) cut(g, [[x - 13, -126 + Math.abs(x) * .3, 1], [x + 13, -126 + Math.abs(x) * .3, 1], [x, -86, 1]], ['#fbf0d6', '#e6ead2', '#8c96b0'], 3);
  for (const x of [-104, 104]) { g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(x, -10); g.lineTo(x, -70); g.stroke(); cut(g, [[x, -118, 1], [x + 15, -88], [x, -66], [x - 15, -88]], ['#ffd670', '#f6a54e', '#d8503c'], 3); }
  cut(g, [[-600, 40, 1], [-520, -6], [-300, -22], [0, -14], [300, -24], [520, -8], [600, 40, 1]], SAND, 5); for (const [x, h, l] of [[-430, 190, -30], [-330, 240, 34], [-220, 160, -20], [230, 200, 26], [330, 250, -36], [440, 180, 30]] as const) palm(g, x + rr(-8, 8), -8, h, l);
}
