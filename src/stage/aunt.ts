// The aunt of Krakeel, the oldest parrot of the island: curlers, a feather boa, pearls and glasses. She has the same drawings as everybody who speaks.
import { TAU, ell, form, keepTones as keep, sp, type G2, type Point, type Tones } from './paintbox.js';

const PLUM = keep('#b48ad0', '#8a5cae', '#4c2c6a'), LILAC = keep('#e4cdf0', '#cfaee2', '#8f68ae'), PINK = keep('#ffc2da', '#f48ab4', '#b04a80'), TEAL: Tones = ['#7cbcc4', '#1f9486', '#126068'], GOLD: Tones = ['#ffe9a8', '#ffd670', '#b07838'], BEAK: Tones = ['#ffd670', '#f6a54e', '#a8603a'], PEARL: Tones = ['#fffdf2', '#fbf0d6', '#b9a8c0'], INK = '#1b1836';
const cut = (g: G2, P: readonly (readonly number[])[], c: Tones, ink = 5) => form(g, sp(P as readonly Point[]), { c, ink, n: 14 });
/** open: the beak, from 0 to 1. wild: strong feelings. up: the wings are up */
export interface AuntPose { open: number; shut: boolean; wild: boolean; up: boolean; sway: number }
function wing(g: G2, x: number, y: number, side: number, a: number): void {
  g.save(); g.translate(x, y); g.scale(side, 1); g.rotate(a); cut(g, [[-14, -12], [22, -16], [46, 24], [52, 78, 1], [36, 66, 1], [32, 104, 1], [16, 82, 1], [4, 112, 1], [-8, 74], [-22, 30]], TEAL); cut(g, [[-12, -10], [20, -12], [38, 20], [14, 40], [-16, 24]], GOLD, 4); g.restore();
}
export function paintAunt(g: G2, s: AuntPose): void {
  const hop = s.open * 4, lean = s.sway * .05 + (s.wild ? .05 : 0); g.save(); g.lineCap = g.lineJoin = 'round';
  // Tail and feet
  for (const [x, c] of [[-74, PINK], [-52, GOLD], [-30, TEAL]] as const) cut(g, [[x + 26, -70], [x - 26, -4, 1], [x + 2, 0, 1], [x + 52, -56]], c, 4); g.strokeStyle = '#a8603a'; g.lineWidth = 8; for (const x of [-22, 26]) for (const d of [-13, 0, 13]) { g.beginPath(); g.moveTo(x, -14); g.lineTo(x + d, 2); g.stroke(); }
  g.rotate(lean); wing(g, -52, -132 - hop, -1, s.up ? -2.35 : s.open > .2 ? -.75 - s.sway * .5 : -.16);
  cut(g, [[-66, -44], [-72, -104], [-46, -160], [44, -160], [72, -104], [68, -44], [36, -10], [-34, -10]], PLUM); cut(g, [[-42, -38], [-46, -96], [-14, -134], [38, -132], [56, -92], [52, -40], [26, -18], [-20, -18]], LILAC, 0);
  g.strokeStyle = '#8f68ae'; g.lineWidth = 4; for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r % 2; i++) { g.beginPath(); g.arc(-20 + i * 20 + (r % 2) * 10, -106 + r * 21, 8, .2, Math.PI - .2); g.stroke(); }
  wing(g, 54, -132 - hop, 1, s.up ? -2.35 : s.open > .2 ? -.9 + s.sway * .5 : -.16);
  // The boa and the pearls
  for (let i = 0; i < 9; i++) { const a = Math.PI * (.04 + i / 8 * .92), x = 6 + Math.cos(a) * 66, y = -160 + Math.sin(a) * 34; cut(g, Array.from({ length: 9 }, (_, k): Point => { const b = k / 9 * TAU, r = k % 2 ? 23 : 15; return [x + Math.cos(b) * r, y + Math.sin(b) * r]; }), PINK, 4); }
  for (let i = 0; i < 7; i++) { const a = Math.PI * (.18 + i / 6 * .64); form(g, ell(8 + Math.cos(a) * 44, -140 + Math.sin(a) * 34, 7, 7), { c: PEARL, ink: 3, n: 1 }); }
  // The head
  g.translate(6, -170 - hop); g.rotate(s.sway * .06 - s.open * .05);
  for (const [x, y, a] of [[-44, -76, -.5], [-6, -96, -.05], [34, -82, .42]] as const) { g.save(); g.translate(x, y); g.rotate(a); cut(g, [[-26, -14, 1], [26, -14, 1], [26, 14, 1], [-26, 14, 1]], PINK); g.strokeStyle = '#b04a80'; g.lineWidth = 3.5; for (const q of [-12, 0, 12]) { g.beginPath(); g.moveTo(q, -12); g.lineTo(q, 12); g.stroke(); } cut(g, [[-20, 10], [0, -22], [20, 10], [0, 20]], PLUM, 0); g.restore(); }
  cut(g, [[-62, -6], [-60, -54], [-20, -84], [34, -80], [62, -44], [58, 4], [26, 32], [-30, 30]], PLUM); cut(g, [[-14, 14], [-20, -36], [16, -60], [54, -40], [56, 2], [24, 24]], PEARL, 0);
  cut(g, [[30, 6 + s.open * 6], [64, 8 + s.open * 14], [58, 26 + s.open * 26], [34, 24 + s.open * 14]], BEAK, 4); cut(g, [[26, -22, 1], [66, -30], [96, 0], [90, 34, 1], [70, 14], [28, 12, 1]], BEAK);
  for (const [x, r] of [[-6, 17], [40, 15]] as const) {
    g.fillStyle = INK; g.beginPath(); g.ellipse(x, -28, r + 3, r + 4, 0, 0, TAU); g.fill(); g.fillStyle = s.shut ? '#7cbcc4' : '#fffdf2'; g.beginPath(); g.ellipse(x, -28, r, r + 1, 0, 0, TAU); g.fill();
    if (!s.shut) { const k = s.wild ? 5 : 7; g.fillStyle = INK; g.beginPath(); g.arc(x + 4, -26, k, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 6, -29, 2.4, 0, TAU); g.fill(); g.fillStyle = '#7cbcc4'; g.beginPath(); g.ellipse(x, -28, r, r + 1, 0, Math.PI * 1.08, Math.PI * 1.92); g.fill(); }
    g.strokeStyle = INK; g.lineWidth = 4; for (const a of [-2.5, -2.1, -1.7]) { g.beginPath(); g.moveTo(x + Math.cos(a) * r, -28 + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r + 10), -28 + Math.sin(a) * (r + 10)); g.stroke(); }
  }
  // Her glasses have the shape of a cat's eye.
  g.strokeStyle = '#d8503c'; g.lineWidth = 6; for (const x of [-6, 40]) { g.beginPath(); g.moveTo(x - 23, -42); g.quadraticCurveTo(x, -54, x + 25, -44); g.quadraticCurveTo(x + 26, -8, x, -7); g.quadraticCurveTo(x - 24, -8, x - 23, -42); g.stroke(); } g.beginPath(); g.moveTo(-28, -42); g.lineTo(-44, -56); g.stroke(); form(g, ell(-52, 18, 8, 12), { c: GOLD, ink: 3, n: 2 });
  if (s.wild) { g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(-26, -64); g.lineTo(6, -58); g.moveTo(58, -64); g.lineTo(34, -57); g.stroke(); } g.restore();
}
