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
  // The head: narrow, with high cheeks, and eyes that glow in dark hollows
  g.translate(0, -204 - lift); g.rotate(w * .05); cut(g, [[-38, -26], [-40, 2], [-31, 24], [-15, 47], [0, 54], [15, 47], [31, 24], [40, 2], [38, -26], [0, -44]], SKIN, 5, 14);
  g.fillStyle = 'rgba(122,48,72,.30)'; for (const o of [-1, 1]) { g.beginPath(); g.moveTo(o * 37, 6); g.quadraticCurveTo(o * 24, 16, o * 15, 40); g.quadraticCurveTo(o * 30, 30, o * 37, 6); g.fill(); }
  for (const x of [-17, 17]) {
    const o = Math.sign(x), almond = (k: number): void => { g.beginPath(); g.moveTo(x - o * 12 * k, 3 * k); g.quadraticCurveTo(x - o, -10 * k, x + o * 14 * k, -5 * k); g.quadraticCurveTo(x + o * 3, 9 * k, x - o * 12 * k, 3 * k); }; g.fillStyle = 'rgba(82,28,58,.55)'; almond(1.45); g.fill();
    if (s.shut) { g.strokeStyle = INK; g.lineWidth = 4.5; g.beginPath(); g.moveTo(x - o * 12, 3); g.quadraticCurveTo(x, 8, x + o * 14, -2); g.stroke(); } else { g.fillStyle = INK; almond(1.12); g.fill(); g.save(); almond(.92); g.clip(); g.fillStyle = '#ffdc7a'; g.fillRect(x - 20, -14, 40, 28); g.fillStyle = '#d8502c'; g.beginPath(); g.arc(x + o, -1, 6, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(x + o, -1, 2.1, 5.6, 0, 0, TAU); g.fill(); g.restore(); }
    // The brows go down to the nose when she is angry.
    g.fillStyle = '#4a1430'; g.beginPath(); if (s.wild) { g.moveTo(x - o * 13, -9); g.lineTo(x + o * 18, -25); g.lineTo(x + o * 16, -18); g.lineTo(x - o * 12, -3); } else { const up = s.open * 3; g.moveTo(x - o * 12, -14 - up); g.quadraticCurveTo(x + o * 4, -27 - up, x + o * 19, -16); g.quadraticCurveTo(x + o * 4, -20 - up, x - o * 12, -10 - up); } g.fill();
  }
  g.strokeStyle = '#a8566a'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(-3, 2); g.lineTo(-6, 19); g.lineTo(2, 21); g.stroke(); g.strokeStyle = '#a03a50'; g.lineWidth = 3; g.beginPath(); g.moveTo(24, 6); g.lineTo(19, 33); g.stroke();   // the nose, and an old scar
  if (s.open > .1) { const W = 11 + s.open * 3, H = 3 + s.open * 8, y = 34 + s.open; g.fillStyle = '#7a1c30'; g.beginPath(); g.ellipse(0, y, W + 3.5, H + 3.5, 0, 0, TAU); g.fill(); g.fillStyle = '#260a18'; g.beginPath(); g.ellipse(0, y, W, H, 0, 0, TAU); g.fill(); g.save(); g.beginPath(); g.ellipse(0, y, W, H, 0, 0, TAU); g.clip(); g.fillStyle = '#efe0c4'; g.fillRect(-W, y - H, W * 2, Math.min(4.5, H * .6)); g.restore(); }
  else { const d = s.wild ? -4 : 2; g.fillStyle = '#7a1c30'; g.beginPath(); g.moveTo(-14, 33 - d); g.quadraticCurveTo(-5, 28, 0, 31); g.quadraticCurveTo(5, 28, 14, 33 - d); g.quadraticCurveTo(0, 42 + d, -14, 33 - d); g.fill(); g.strokeStyle = '#2a0c1a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-14, 33 - d); g.quadraticCurveTo(0, 34 + d, 14, 33 - d); g.stroke(); }
  // Two locks in front, then the hat
  for (const o of [-1, 1]) cut(g, [[o * 30, -36], [o * 50, -20], [o * 47, 12], [o * 58, 34], [o * 46, 58, 1], [o * 38, 30], [o * 34, 2]], HAIR, 4, 8);
  g.translate(0, -9);
  g.save(); g.translate(40, -62); g.rotate(.12 + w * .06); cut(g, [[-10, 12], [2, -34], [36, -62], [74, -58], [92, -30, 1], [70, -34], [76, -16, 1], [54, -22], [54, -4, 1], [34, -10], [14, 14]], FEATHER, 4, 12); g.restore();
  cut(g, [[-104, -34, 1], [-74, -72], [-42, -92], [0, -104], [42, -92], [74, -72], [104, -34, 1], [54, -30], [0, -22], [-54, -30]], HAT, 5, 20); g.strokeStyle = '#ffd670'; g.lineWidth = 5; g.beginPath(); g.moveTo(-92, -40); g.quadraticCurveTo(-50, -80, 0, -92); g.quadraticCurveTo(50, -80, 92, -40); g.stroke();
  // A skull with two bones on her hat
  g.save(); g.translate(0, -58); g.strokeStyle = '#ffe0d4'; g.lineCap = 'round'; g.lineWidth = 5.5; for (const o of [-1, 1]) { g.beginPath(); g.moveTo(-23 * o, 15); g.lineTo(23 * o, -9); g.stroke(); } g.fillStyle = '#ffe0d4'; g.beginPath(); g.arc(0, -4, 13, 0, TAU); g.fill(); g.fillRect(-7, 4, 14, 10); g.fillStyle = '#5e1c3a'; for (const o of [-1, 1]) { g.beginPath(); g.ellipse(o * 5, -3, 3.6, 4.2, 0, 0, TAU); g.fill(); g.fillRect(o * 2.4 - .7, 9, 1.4, 5); } g.beginPath(); g.moveTo(0, 2); g.lineTo(-2.2, 6); g.lineTo(2.2, 6); g.fill(); g.restore(); g.restore();
}
