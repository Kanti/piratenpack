// Red Margarete, the ghost of a famous pirate. She is made of red smoke: a large hat with a feather, long wild hair, and no feet.
import { TAU, ell, form, keepTones as keep, sp, type G2, type Point, type Tones } from './paintbox.js';
import type { AuntPose } from './aunt.ts';

const HAIR = keep('#e8584a', '#c0343c', '#6a1c3a'), COAT = keep('#d04a50', '#98283e', '#4c1636'), HAT = keep('#8a2a44', '#5e1c3a', '#2e1030'), SKIN = keep('#ffe0d4', '#f4b4a8', '#b8606a'), LACE = keep('#fff2ea', '#f8d0c4', '#c07a80'), FEATHER = keep('#ffb09a', '#ee6a5c', '#98283e'), GOLD: Tones = ['#ffe9a8', '#ffd670', '#b07838'], INK = '#1b1836';
const cut = (g: G2, P: readonly (readonly number[])[], c: Tones, ink = 5, n = 14) => form(g, sp(P as readonly Point[]), { c, ink, n });
/** One arm with a wide sleeve. a: 0 hangs down, higher goes up */
function arm(g: G2, x: number, y: number, side: number, a: number, spread: boolean): void {
  g.save(); g.translate(x, y); g.scale(side, 1); g.rotate(-a);
  // The hand first, the sleeve lies over it.
  g.save(); g.translate(12, 88); cut(g, [[-11, -14], [11, -14], [15, 4], [8, 18], [-8, 18], [-15, 4]], SKIN, 4, 6); for (const [k, q] of [-.5, -.12, .26, .7].entries()) { g.save(); g.rotate(-(spread ? q : q * .35)); cut(g, [[-5, 8], [5, 8], [4, 34 - k], [0, 39 - k], [-4, 34 - k]], SKIN, 3.5, 4); g.restore(); } g.restore();
  cut(g, [[-22, -10], [14, -16], [34, 30], [46, 82, 1], [24, 74, 1], [10, 92, 1], [-6, 76, 1], [-22, 84, 1], [-20, 36]], COAT); cut(g, [[-20, 70, 1], [-6, 64], [22, 62], [44, 70, 1], [46, 82, 1], [24, 74, 1], [10, 92, 1], [-6, 76, 1], [-22, 84, 1]], LACE, 3, 6); g.restore();
}
export function paintGhost(g: G2, s: AuntPose): void {
  const lift = s.open * 4, w = s.sway; g.save(); g.lineCap = g.lineJoin = 'round'; g.translate(0, -6); g.scale(.88, .88);
  // Her body ends in a tail of smoke.
  cut(g, [[-8 + w * 10, 4, 1], [34, -10], [30, -34], [6, -44], [58, -62], [66, -104], [44, -150], [-44, -150], [-64, -104], [-50, -62], [-18, -40], [-34, -18]], COAT, 5, 20); cut(g, [[10, -30], [32, -46], [40, -92], [16, -120], [-12, -120], [-30, -92], [-22, -54], [-4, -44]], HAIR, 0, 8);
  // Hair behind the head
  cut(g, [[-30, -262], [-78, -236], [-92, -190], [-76, -160], [-98, -124], [-74, -104, 1], [-64, -132], [-40, -118, 1], [-34, -154], [34, -154], [42, -112, 1], [62, -134], [78, -98, 1], [94, -132], [78, -164], [92, -200], [74, -240], [30, -262]], HAIR, 5, 22);
  arm(g, -48, -146 - lift * .4, -1, s.up ? 2.2 : s.open > .2 ? .75 + w * .4 : .25, s.up || s.open > .2); arm(g, 48, -146 - lift * .4, 1, s.up ? 2.2 : s.open > .2 ? 1 - w * .4 : .25, s.up || s.open > .2);
  cut(g, [[-26, -156, 1], [26, -156, 1], [20, -122], [0, -96, 1], [-20, -122]], LACE, 4, 8); form(g, ell(0, -140, 9, 11), { c: GOLD, ink: 3, n: 3 });
  // The head
  g.translate(0, -204 - lift); g.rotate(w * .05); cut(g, [[-44, -24], [-46, 10], [-28, 42], [0, 54], [28, 42], [46, 10], [44, -24], [0, -44]], SKIN, 5, 14);
  for (const x of [-18, 18]) {
    if (s.shut) { g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(x, -4, 11, .25, Math.PI - .25); g.stroke(); } else { g.fillStyle = INK; g.beginPath(); g.ellipse(x, 0, 13, 15, 0, 0, TAU); g.fill(); g.fillStyle = '#ffe28a'; g.beginPath(); g.ellipse(x, 0, 9, 11, 0, 0, TAU); g.fill(); g.fillStyle = '#d8503c'; g.beginPath(); g.arc(x, 1, 5, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 2, -3, 2.4, 0, TAU); g.fill(); }
    // Eyelids and long lashes. When she is angry, the brows go down to the nose.
    const o = Math.sign(x); g.strokeStyle = INK; g.lineWidth = 4; for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(x + o * (7 + k * 2), -9 + k * 5); g.lineTo(x + o * (15 + k * 3), -16 + k * 6); g.stroke(); } g.strokeStyle = '#6a1c3a'; g.lineWidth = 7; g.beginPath(); if (s.wild) { g.moveTo(x + o * 17, -27); g.lineTo(x - o * 10, -15); } else { g.moveTo(x + o * 16, -22); g.quadraticCurveTo(x, -31 - s.open * 3, x - o * 10, -22); } g.stroke();
  }
  g.strokeStyle = '#b8606a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 2); g.quadraticCurveTo(7, 15, -1, 17); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(25, 25, 2.8, 0, TAU); g.fill();
  if (s.open > .1) { form(g, ell(0, 32 + s.open * 2, 12 + s.open * 3, 4 + s.open * 10), { c: ['#8a2a44', '#5e1c3a', '#2e1030'], ink: 0, n: 1 }); g.strokeStyle = '#a82c38'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, 32 + s.open * 2, 12 + s.open * 3, 4 + s.open * 10, 0, 0, TAU); g.stroke(); } else { g.strokeStyle = '#a82c38'; g.lineWidth = 7; g.beginPath(); g.moveTo(-14, s.wild ? 35 : 28); g.quadraticCurveTo(2, s.wild ? 26 : 39, 15, s.wild ? 35 : 27); g.stroke(); }
  // Two locks in front, then the hat
  for (const o of [-1, 1]) cut(g, [[o * 30, -36], [o * 50, -20], [o * 47, 12], [o * 58, 34], [o * 46, 58, 1], [o * 38, 30], [o * 34, 2]], HAIR, 4, 8);
  g.save(); g.translate(40, -62); g.rotate(.12 + w * .06); cut(g, [[-10, 12], [2, -34], [36, -62], [74, -58], [92, -30, 1], [70, -34], [76, -16, 1], [54, -22], [54, -4, 1], [34, -10], [14, 14]], FEATHER, 4, 12); g.restore();
  cut(g, [[-104, -34, 1], [-74, -72], [-42, -92], [0, -104], [42, -92], [74, -72], [104, -34, 1], [54, -30], [0, -22], [-54, -30]], HAT, 5, 20); g.strokeStyle = '#ffd670'; g.lineWidth = 5; g.beginPath(); g.moveTo(-92, -40); g.quadraticCurveTo(-50, -80, 0, -92); g.quadraticCurveTo(50, -80, 92, -40); g.stroke();
  // A heart with two bones on her hat
  g.save(); g.translate(0, -58); g.strokeStyle = '#ffe0d4'; g.lineWidth = 6; for (const o of [-1, 1]) { g.beginPath(); g.moveTo(-20 * o, 13); g.lineTo(20 * o, -11); g.stroke(); } cut(g, [[0, 16, 1], [-16, 0], [-14, -12], [-5, -14], [0, -7, 1], [5, -14], [14, -12], [16, 0]], ['#ff9a86', '#e8584a', '#98283e'], 3, 4); g.restore(); g.restore();
}
