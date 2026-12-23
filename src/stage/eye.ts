// The rock of the oracle: a huge head of stone in the sea, with one eye.
import * as THREE from 'three';
import { INK, TAU, ell, form, keepTones, reseed, rr, sp, type G2, type Point, type Tones } from './paintbox.js';
import { piece, type Card } from './cardboard.ts';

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
  g.save(); g.translate(500, 430); eyeHole(g); g.restore();
  // Plants from the sea
  for (const [x, y, n] of [[70, 700, 5], [860, 660, 6], [250, 150, 4], [720, 110, 4]] as const) for (let i = 0; i < n; i++) { g.strokeStyle = '#1f9486'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + i * 22, y); g.quadraticCurveTo(x + i * 22 + rr(-20, 20), y + 50, x + i * 22 + rr(-16, 16), y + rr(80, 150)); g.stroke(); }
  g.restore();
}
/** The hole for the large eye, 500 x 280, with its middle at 0 */
const almond = sp([[-250, 0, 1], [-140, -108], [0, -150], [140, -108], [250, 0, 1], [140, 96], [0, 130], [-140, 96]] as Point[]);
export function eyeHole(g: G2): void { form(g, sp([[-300, 4, 1], [-160, -146], [0, -196], [160, -146], [300, 4, 1], [160, 136], [0, 178], [-160, 136]] as Point[]), { c: DEEP, ink: 7, n: 12 }); g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); for (const [x, y] of almond) g.lineTo(x!, y!); g.fill(); g.restore(); g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); for (const [x, y] of almond) g.lineTo(x!, y!); g.closePath(); g.stroke(); }
/** A small eye in one drawing, with its middle at 0. open: from 0 to 1, how far the lids are open. look: to the side */
export function eye(g: G2, open: number, look = 0): void {
  const h = 128 * open, shape: Point[] = [[-250, 0, 1], [-140, -h], [0, -h * 1.22], [140, -h], [250, 0, 1], [140, h * .8], [0, h], [-140, h * .8]]; form(g, sp([[-280, 0, 1], [-150, -h - 34], [0, -h * 1.22 - 40], [150, -h - 34], [280, 0, 1], [150, h * .8 + 30], [0, h + 34], [-150, h * .8 + 30]]), { c: DEEP, ink: 6, n: 10 });
  if (open < .04) { g.strokeStyle = INK; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(-246, 0); g.quadraticCurveTo(0, 34, 246, 0); g.stroke(); return; }
  form(g, sp(shape), { c: ['#e6f6cc', '#c6f0a4', '#5a9a6c'], ink: 6, n: 10 }); g.save(); g.beginPath(); for (const [x, y] of sp(shape)) g.lineTo(x!, y!); g.clip(); form(g, ell(look * 90, 0, 104, 104), { c: GLOW, ink: 7, n: 20 }); form(g, ell(look * 96, 0, 34, 92), { c: ['#2c2140', '#1b1836', '#0e0c24'], ink: 0, n: 2 }); form(g, ell(look * 90 - 36, -40, 19, 22), { c: ['#fffdf2', '#fffdf2', '#fbf0d6'], ink: 0, n: 1 }); g.restore();
}

const BALL: Tones = ['#e6f6cc', '#c6f0a4', '#5a9a6c'];
/** The large eye behind its hole. Two lids of stone close it, and the pupil can look around. Its size is 5 x 2.8. */
export class Eye extends THREE.Group {
  private iris = new THREE.Group(); private pupil: Card; private lids: Card[];
  constructor() {
    super(); const at = <T extends THREE.Object3D>(m: T, z: number, into: THREE.Object3D = this): T => { m.position.z = z; into.add(m); return m; };
    at(piece(640, 420, 320, 210, g => form(g, ell(0, 0, 306, 196), { c: BALL, ink: 0, n: 16 }), { d: .05, n: 1, glow: .16, cast: false }), -.62); at(this.iris, -.5); at(piece(260, 260, 130, 130, g => { form(g, ell(0, 0, 118, 118), { c: GLOW, ink: 8, n: 16 }); g.strokeStyle = '#2f7a5c'; g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, r = i % 2 ? 98 : 84; g.beginPath(); g.moveTo(Math.cos(a) * 52, Math.sin(a) * 52); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); } }, { d: .05, n: 1, glow: .22, cast: false }), 0, this.iris);
    this.pupil = at(piece(120, 230, 60, 115, g => form(g, sp([[0, -104, 1], [38, -40], [38, 40], [0, 104, 1], [-38, 40], [-38, -40]] as Point[]), { c: ['#2c2140', '#1b1836', '#0e0c24'], ink: 0, n: 2 }), { d: .04, n: 1, cast: false }), .08, this.iris); at(piece(60, 60, 30, 30, g => form(g, ell(0, 0, 21, 24), { c: ['#fffdf2', '#fffdf2', '#fbf0d6'], ink: 0, n: 1 }), { d: .02, n: 1, glow: .8, cast: false }), .13, this.iris).position.set(-.42, .46, .13);
    const lid = (up: boolean) => piece(680, 460, 340, 230, g => { const e: Point[] = [[-330, up ? -6 : -26], [-160, up ? 20 : 0], [0, up ? 30 : 10], [160, up ? 20 : 0], [330, up ? -6 : -26]], P: Point[] = up ? [[-330, -220, 1], [330, -220, 1], ...[...e].reverse()] : [...e, [330, 220, 1], [-330, 220, 1]]; form(g, sp(P), { c: STONE, ink: 8, n: 30 }); g.strokeStyle = '#2c2140'; g.lineWidth = 6; for (const y of up ? [-40, -86] : [60]) { g.beginPath(); g.moveTo(-250, y - 24); g.quadraticCurveTo(0, y + 22, 250, y - 24); g.stroke(); } }, { d: .06, n: 1 }); this.lids = [at(lid(true), -.26), at(lid(false), -.32)]; this.set(1);
  }
  /** open: from 0 to 1. x and y: where it looks, from -1 to 1. wide: the size of the pupil */
  set(open: number, x = 0, y = 0, wide = 1): void { this.lids[0]!.position.y = open * 1.85; this.lids[1]!.position.y = -open * 1.5; this.iris.position.x = x * 1.15; this.iris.position.y = y * .35; this.pupil.scale.x = wide; }
}
