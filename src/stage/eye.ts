// The rock of the oracle: a huge head of stone in the sea, with one eye.
import { INK, ell, form, keepTones, reseed, rr, sp, type G2, type Point, type Tones } from './paintbox.js';

const STONE: Tones = ['#6a6a88', '#4a4468', '#2c2140'], DEEP: Tones = ['#4a4468', '#2c2140', '#1b1836'];
export const GLOW = keepTones('#c6f0a4', '#86cf7a', '#2f7a5c');
const cut = (g: G2, P: readonly (readonly number[])[], c: Tones, ink = 6) => form(g, sp(P as readonly Point[]), { c, ink, n: 40 });
/** The rock, 1000 x 1000 large. 0 is the middle of the water line, and the eye is at y = -510. */
export function rock(g: G2): void {
  g.save(); g.translate(-500, -940);
  cut(g, [[-10, 1010, 1], [30, 820], [16, 690], [80, 560], [64, 420, 1], [150, 300], [170, 170, 1], [260, 120], [330, 30, 1], [420, 84], [500, 12, 1], [600, 90], [690, 44, 1], [760, 160], [850, 210, 1], [880, 360], [950, 470, 1], [930, 610], [990, 760], [1010, 1010, 1]], STONE, 9);
  reseed(12); for (let i = 0; i < 26; i++) { const x = rr(110, 880), y = rr(620, 940); cut(g, [[x, y, 1], [x + rr(26, 60), y + rr(-10, 20), 1], [x + rr(10, 40), y + rr(30, 70), 1]], DEEP, 0); }
  // The brow, the nose and the mouth: old stone, or a face?
  cut(g, [[150, 330, 1], [300, 226], [500, 196], [700, 226], [850, 330, 1], [800, 350], [680, 288], [500, 262], [320, 288], [200, 350]], DEEP); cut(g, [[452, 610, 1], [500, 560], [548, 610, 1], [580, 700], [500, 736], [420, 700]], ['#7c7a9c', '#5a5478', '#2c2140']);
  cut(g, [[280, 800, 1], [420, 776], [580, 776], [720, 800, 1], [600, 850], [400, 850]], ['#2c2140', '#1b1836', '#0e0c24']); for (let i = 0; i < 6; i++) cut(g, [[322 + i * 62, 786, 1], [368 + i * 62, 784, 1], [360 + i * 62, 822, 1], [330 + i * 62, 824, 1]], STONE, 4);
  // Plants from the sea
  for (const [x, y, n] of [[70, 700, 5], [860, 660, 6], [250, 150, 4], [720, 110, 4]] as const) for (let i = 0; i < n; i++) { g.strokeStyle = '#1f9486'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + i * 22, y); g.quadraticCurveTo(x + i * 22 + rr(-20, 20), y + 50, x + i * 22 + rr(-16, 16), y + rr(80, 150)); g.stroke(); }
  g.restore();
}
/** The eye, with its middle at 0. open: from 0 to 1, how far the lids are open. look: to the side */
export function eye(g: G2, open: number, look = 0): void {
  const h = 128 * open, shape: Point[] = [[-250, 0, 1], [-140, -h], [0, -h * 1.22], [140, -h], [250, 0, 1], [140, h * .8], [0, h], [-140, h * .8]]; form(g, sp([[-280, 0, 1], [-150, -h - 34], [0, -h * 1.22 - 40], [150, -h - 34], [280, 0, 1], [150, h * .8 + 30], [0, h + 34], [-150, h * .8 + 30]]), { c: DEEP, ink: 6, n: 10 });
  if (open < .04) { g.strokeStyle = INK; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(-246, 0); g.quadraticCurveTo(0, 34, 246, 0); g.stroke(); return; }
  form(g, sp(shape), { c: ['#e6f6cc', '#c6f0a4', '#5a9a6c'], ink: 6, n: 10 }); g.save(); g.beginPath(); for (const [x, y] of sp(shape)) g.lineTo(x!, y!); g.clip(); form(g, ell(look * 90, 0, 104, 104), { c: GLOW, ink: 7, n: 20 }); form(g, ell(look * 96, 0, 34, 92), { c: ['#2c2140', '#1b1836', '#0e0c24'], ink: 0, n: 2 }); form(g, ell(look * 90 - 36, -40, 19, 22), { c: ['#fffdf2', '#fffdf2', '#fbf0d6'], ink: 0, n: 1 }); g.restore();
}
