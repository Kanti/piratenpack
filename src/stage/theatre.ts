// What nobody sees until the end: the small theatre of paper in which everything happens. A frame, a curtain, and the sticks under the waves.
import * as THREE from 'three';
import { TAU, ell, form, keepTones, lerp, reseed, rr, sp, type G2, type Point, type Tones } from './paintbox.js';
import { Card, drawing, lambert, piece, textureOf, toColor } from './cardboard.ts';
import { h1 } from './reef.ts';

const cut = (g: G2, P: readonly (readonly number[])[], c: Tones, ink = 5, n = 14) => form(g, sp(P as readonly Point[]), { c, ink, n });
const box = (x: number, y: number, w: number, h: number): Point[] => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];
const RED: Tones = keepTones('#d8504a', '#b8343c', '#6a1c34'), GOLD: Tones = ['#ffe28a', '#ffd670', '#b07838'], WOOD: Tones = ['#b98258', '#96603f', '#4c2c48'];
/** The opening of the frame, and how far the frame is in front of the stage */
export const OPENING = { wide: 33, low: -5.8, high: 15.6, z: 20 };
/** So many drawing points are one unit. The frame is large, so its paper does not need more. */
const K = 26, WIDE = 92, LOW = -17, HIGH = 31;

/** The wall around the opening: dark paper with stars, a frame of gold, and shells at the corners */
function wall(g: G2): void {
  const X = (x: number) => (x + WIDE / 2) * K, Y = (y: number) => (HIGH - y) * K, L = X(-OPENING.wide / 2), R = X(OPENING.wide / 2), T = Y(OPENING.high), B = Y(OPENING.low);
  g.fillStyle = '#33204a'; g.fillRect(0, 0, WIDE * K, (HIGH - LOW) * K); reseed(12); for (let i = 0; i < 90; i++) { const x = rr(0, WIDE * K), y = rr(0, (HIGH - LOW) * K), r = rr(6, 17), a = rr(0, 1); g.fillStyle = i % 3 ? '#4a2f66' : '#6a4a80'; g.beginPath(); for (let k = 0; k < 10; k++) { const q = k % 2 ? r * .42 : r, b = a + k / 10 * TAU; g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } g.fill(); }
  cut(g, box(L - 74, T - 74, R - L + 148, B - T + 148), GOLD, 7, 60); cut(g, box(L - 46, T - 46, R - L + 92, B - T + 92), RED, 5, 60); cut(g, box(L - 20, T - 20, R - L + 40, B - T + 40), GOLD, 5, 60);
  // The board at the front of the stage, with small lamps
  cut(g, box(L - 100, B - 8, R - L + 200, 118), WOOD, 7, 40); cut(g, box(L - 112, B - 22, R - L + 224, 34), GOLD, 5, 40); for (let i = 0; i < 11; i++) { const x = lerp(L + 40, R - 40, i / 10); cut(g, [[x - 34, B - 18, 1], [x - 30, B - 46], [x, B - 60], [x + 30, B - 46], [x + 34, B - 18, 1]], ['#fffdf2', '#ffe9a8', '#ffd670'], 5); }
  // A large shell on top and four small ones
  const shell = (x: number, y: number, s: number) => { for (let i = 0; i < 7; i++) { const a = -Math.PI + (i + .5) / 7 * Math.PI, b = a - .24, c = a + .24; cut(g, [[x, y + 20 * s, 1], [x + Math.cos(b) * 120 * s, y + Math.sin(b) * 110 * s], [x + Math.cos(a) * 142 * s, y + Math.sin(a) * 130 * s], [x + Math.cos(c) * 120 * s, y + Math.sin(c) * 110 * s]], i % 2 ? GOLD : ['#fff5bc', '#ffe28a', '#e0913c'], 5); } form(g, ell(x, y + 14 * s, 34 * s, 28 * s), { c: RED, ink: 5, n: 6 }); };
  shell((L + R) / 2, T - 62, 1.3); for (const x of [L - 48, R + 48]) { shell(x, T - 34, .55); shell(x, B + 30, .5); }
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fillRect(L, T, R - L, B - T); g.restore();
}
/** Cloth with folds. A gold fringe is at the lower edge. */
function cloth(g: G2, w: number, h: number, seed: number): void {
  reseed(seed); cut(g, box(0, 0, w, h), RED, 6, 50); for (let x = 16; x < w; x += rr(40, 62)) { const a = rr(9, 18); g.fillStyle = 'rgba(74,16,40,.42)'; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + rr(-8, 8), h * .5, x + rr(-6, 6), h); g.lineTo(x + a, h); g.quadraticCurveTo(x + a + rr(-6, 6), h * .5, x + a, 0); g.fill(); g.fillStyle = 'rgba(255,150,130,.20)'; g.fillRect(x + a + 5, 0, 7, h); }
  for (let x = 0; x < w; x += 22) cut(g, box(x, h - 32, 20, 30), GOLD, 3, 2); cut(g, box(0, h - 48, w, 20), GOLD, 4, 20);
}
const stick = (r: number, h: number, m: THREE.Material): THREE.Mesh => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), m); q.castShadow = true; return q; };

export class Theatre extends THREE.Group {
  private halves: THREE.Group[]; private sticks: { all: THREE.Group; seed: number }[] = []; private threads: { line: THREE.Mesh; to: THREE.Object3D; up: number }[] = [];
  private white = new THREE.MeshBasicMaterial({ color: toColor('#f3ead2'), fog: false });
  constructor() {
    super(); const put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number, into: THREE.Object3D = this): T => { m.position.set(x, y, z); into.add(m); return m; }, { z, low, high, wide } = OPENING;
    const front = put(new THREE.Mesh(new THREE.PlaneGeometry(WIDE, HIGH - LOW), lambert({ map: textureOf(drawing(WIDE * K, (HIGH - LOW) * K, wall, .8)), alphaTest: .5, emissive: toColor('#ffffff'), emissiveIntensity: 0 })), 0, (HIGH + LOW) / 2, z); front.receiveShadow = true;
    // The edge of the cardboard, so that the frame looks thick
    const side = lambert({ color: toColor('#d9c49c') }); for (const s of [-1, 1]) put(new THREE.Mesh(new THREE.BoxGeometry(.1, high - low, .8), side), s * wide / 2, (high + low) / 2, z - .42); put(new THREE.Mesh(new THREE.BoxGeometry(wide, .1, .8), side), 0, high, z - .42);
    const floor = put(new THREE.Mesh(new THREE.PlaneGeometry(90, 70), lambert({ color: toColor('#5a3440') })), 0, low, z - 35); floor.rotation.x = -Math.PI / 2; const dark = put(new THREE.Mesh(new THREE.PlaneGeometry(120, 6), new THREE.MeshBasicMaterial({ color: toColor('#2c1a34'), fog: false })), 0, low + 1.8, 6); dark.renderOrder = -1;
    // The cloth on top hangs still. The two large halves close at the end.
    const top = piece(1000, 96, 500, 0, g => { g.translate(-500, 0); for (let i = 0; i < 8; i++) { g.save(); g.translate(i * 125, 0); cut(g, [[0, 0, 1], [125, 0, 1], [125, 50], [62, 88], [0, 50]], RED, 4); g.strokeStyle = '#ffd670'; g.lineWidth = 7; g.beginPath(); g.moveTo(2, 52); g.quadraticCurveTo(62, 122, 123, 52); g.stroke(); g.restore(); } }, { d: .1, n: 1, k: 1.6, cast: false }); put(top, 0, high + .3, z - .5).scale.setScalar(4.1);
    const half = piece(520, 640, 0, 0, g => cloth(g, 520, 640, 5), { d: .05, n: 1, k: 1.5, cast: false }); this.halves = [-1, 1].map(s => { const G = put(new THREE.Group(), 0, high + .2, z - 1.1 - (s + 1) * .1), c = s < 0 ? half : piece(520, 640, 0, 0, g => cloth(g, 520, 640, 9), { d: .05, n: 1, k: 1.5, cast: false }); G.add(c); c.scale.set(wide / 2 / 5.2 * 1.04, (high - low + .4) / 6.4, 1); return G; });
    // Under the waves
    const wood = lambert({ color: toColor('#c89468') }), tape = lambert({ color: toColor('#fbf0d6') }); for (let i = 0; i < 9; i++) { const all = put(new THREE.Group(), -15 + i * 3.7 + h1(i) * 1.2, 0, 16.9 + h1(i + 4) * .5); put(stick(.13, 9, wood), 0, -5.6, 0, all); put(new THREE.Mesh(new THREE.BoxGeometry(.75, .34, .08), tape), 0, -2.0, .12, all).rotation.z = (h1(i + 2) - .5) * .5; this.sticks.push({ all, seed: i }); }
    this.close(0);
  }
  /** Something on the stage hangs on a thread. up: where the thread starts above its feet */
  hang(to: THREE.Object3D, up: number): void { const line = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1, 5), this.white); this.add(line); this.threads.push({ line, to, up }); }
  /** 0: open, 1: closed */
  close(k: number): void { for (const [i, G] of this.halves.entries()) { const s = i ? 1 : -1, W = OPENING.wide / 2, w = lerp(.17, 1, k); G.scale.x = w; G.position.x = s < 0 ? -W - .2 : W + .2 - W * 1.04 * w; } }
  move(t: number): void {
    for (const q of this.sticks) q.all.position.set(-15 + q.seed * 3.7 + h1(q.seed) * 1.2 + Math.sin(t * .55 + q.seed * 1.3) * .8, Math.sin(t * 1.15 + q.seed * .8) * .22, q.all.position.z);
    for (const q of this.threads) { q.line.visible = q.to.visible; const P = q.to.position, y = P.y + q.up, high = 24; q.line.position.set(P.x, (y + high) / 2, P.z); q.line.scale.y = Math.max(.1, high - y); }
  }
}
export { Card };
