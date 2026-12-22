// Cardboard: turns a drawing into a part with thickness, back and shadow.
// 1 unit in the scene = 100 drawing points. The figures are drawn again and stand in the room as paper puppets.
import * as THREE from 'three';
import { ART, CREW, INK, PART, Puppet, TAU, lerp, paintParts, parrotParts, placePictures, sat, setScale, sheet, useStyle, type G2, type Sheet } from './paintbox.js';

export const EDGE_COLOR = 0xd9c49c, BACK_COLOR = 0xb79f78;
export type Color = string | number;
export const toColor = (c: Color) => new THREE.Color(c);
export function textureOf(c: HTMLCanvasElement): THREE.CanvasTexture { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
export const lambert = (o: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial(o);
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, cast = false, receive = cast): THREE.Mesh => { const q = new THREE.Mesh(g, m); q.castShadow = cast; q.receiveShadow = receive; return q; };
export const depthMaterial = (map: THREE.Texture) => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .5 });
/** One colour in the shape of the drawing: for the cut edge and the back. */
export function flatColor(map: THREE.Texture, col: Color, side: THREE.Side = THREE.DoubleSide): THREE.MeshLambertMaterial {
  const m = lambert({ map, alphaTest: .5, side }), u = { value: toColor(col) };
  m.onBeforeCompile = s => { s.uniforms.uFlat = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFlat;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = uFlat;'); };
  m.customProgramCacheKey = () => 'flat'; return m;
}

/** d: thickness, n: number of layers, k: canvas pixels per drawing point, glow: 0 to 1 */
export interface CardOptions { d?: number; n?: number; k?: number; map?: THREE.CanvasTexture; geo?: THREE.BufferGeometry; edge?: Color; back?: Color; glow?: number; cast?: boolean; recv?: boolean }
export class Card extends THREE.Group {
  declare map: THREE.CanvasTexture; declare front: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  /** Inside the card. Its scale changes the size around the pivot. */
  inner = new THREE.Group();
  /** Another drawing on the same card */
  show(map: THREE.CanvasTexture): void { if (map === this.map) return; this.map = map; for (const m of this.inner.children) if (m instanceof THREE.Mesh) { m.material.map = map; if (m.customDepthMaterial) (m.customDepthMaterial as THREE.MeshDepthMaterial).map = map; } }
}
/** Cardboard part from a canvas. (ax, ay) is the pivot in drawing points. */
export function cardboard(c: HTMLCanvasElement, w: number, h: number, ax: number, ay: number, o: CardOptions = {}): Card {
  const G = new Card(), map = o.map ?? textureOf(c), geo = o.geo ?? new THREE.PlaneGeometry(w / 100, h / 100), d = o.d ?? .055, n = o.n ?? 3, inner = G.inner; inner.position.set((w / 2 - ax) / 100, (ay - h / 2) / 100, 0); G.add(inner);
  const front = new THREE.Mesh(geo, lambert({ map, alphaTest: .5, alphaToCoverage: true, side: THREE.FrontSide, emissive: o.glow ? 0xffffff : 0, emissiveMap: o.glow ? map : null, emissiveIntensity: o.glow || 0 })); front.castShadow = o.cast !== false; front.receiveShadow = o.recv !== false; front.customDepthMaterial = depthMaterial(map); inner.add(front);
  const em = flatColor(map, o.edge || EDGE_COLOR); for (let i = 1; i <= n; i++) { const m = new THREE.Mesh(geo, i === n ? flatColor(map, o.back || BACK_COLOR) : em); m.position.z = -d * i / n; m.receiveShadow = true; inner.add(m); }
  G.map = map; G.front = front; return G;
}
export const drawing = (w: number, h: number, fn: (g: G2) => void, k = 1.4): Sheet => { const [c, g] = sheet(w, h, k); fn(g); return c; };
export const piece = (w: number, h: number, ax: number, ay: number, fn: (g: G2) => void, o: CardOptions = {}): Card => cardboard(drawing(w, h, g => { g.translate(ax, ay); fn(g); }, o.k || 1.4), w, h, ax, ay, o);

/** Paints the crew in the paper style. Everything else needs this first. */
export function openPaintbox(): void { useStyle(1); setScale(1.5); for (const id in CREW) PART[id] = paintParts(CREW[id]!); ART.places = placePictures(); }

// ---------------------------------------------------------------- Moving puppets
export class Figure {
  readonly G: Card;
  private k: number; private border: number;
  private c = document.createElement('canvas'); private t = document.createElement('canvas'); private g: G2; private q: G2;
  constructor(w: number, h: number, private ax: number, private ay: number, private paint: (g: G2) => void, o: { k?: number; border?: number } = {}) {
    this.k = o.k || 1.45; this.border = o.border ?? 4.2; this.c.width = this.t.width = Math.ceil(w * this.k); this.c.height = this.t.height = Math.ceil(h * this.k); this.g = this.c.getContext('2d')!; this.q = this.t.getContext('2d')!; this.G = cardboard(this.c, w, h, ax, ay, { d: .06, n: 3 });
  }
  // A game shows many figures at once. To paint a figure takes the main part of a frame, to change to a ready drawing takes nothing.
  // So a figure can have a fixed number of drawings. It paints each one only once. That also looks like real paper animation.
  private ready: (THREE.CanvasTexture | undefined)[] = [];
  protected drawings = 0;
  /** So many drawings can be painted now. The stage fills it up in each frame, so no frame gets slow. */
  static budget = Infinity;
  /** New drawings, still without a place in the graphics memory */
  static fresh: THREE.CanvasTexture[] = [];
  /** Sets the figure up for drawing n. */
  protected setUp(_n: number): void { }
  private paintReady(n: number): THREE.CanvasTexture {
    Figure.budget--; this.setUp(n); this.redraw(); const c = document.createElement('canvas'); c.width = this.c.width; c.height = this.c.height; c.getContext('2d')!.drawImage(this.c, 0, 0);
    const map = this.ready[n] = textureOf(c); map.onUpdate = () => { c.width = c.height = 0; }; Figure.fresh.push(map); return map;   // After the upload the canvas is not necessary any more.
  }
  /** Shows drawing n. Without budget the old one stays for this moment. */
  protected turnTo(n: number): void { const map = this.ready[n] ?? (Figure.budget >= 1 || !this.ready.length ? this.paintReady(n) : null); if (map) this.G.show(map); }
  /** Paints the next missing drawing, before somebody needs it. */
  prepare(): void { for (let n = 0; n < this.drawings && Figure.budget >= 1; n++) if (!this.ready[n]) this.paintReady(n); }
  /** Frees the memory of the ready drawings. */
  dispose(): void { for (const m of this.ready) m?.dispose(); this.ready = []; }
  redraw(): void {
    const { g, q, k, c, t } = this; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, t.width, t.height); q.setTransform(k, 0, 0, k, this.ax * k, this.ay * k); q.lineCap = q.lineJoin = 'round'; this.paint(q);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height); const r = this.border * k; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.drawImage(t, Math.cos(a) * r, Math.sin(a) * r); } g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fbf0d6'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.drawImage(t, 0, 0); this.G.map.needsUpdate = true;
  }
}
export const blinkAt = (t: number, s: number): number => { const q = (t + s * 1.7) % (3.1 + s * .37); return q < .13 ? -.05 : 1; };

/** [time, x, y, z] */
export type Waypoint = readonly [number, number, number, number];
/** still: keep the old drawing in this frame. A new drawing is the most expensive part of a figure. */
export interface PoseOptions { cheer?: boolean; look?: number; duck?: number; dir?: number; still?: boolean }
/** A pirate. Everything is a function of time, so the film can jump to any point. */
export class Pirate extends Figure {
  readonly p: Puppet;
  constructor(id: string, readonly i: number, k?: number) { const p = new Puppet(id, 0, { S: 1, t: 0, ph: 0, blink: 1 }); super(330, 330, 165, 312, g => p.draw(g), { k }); this.p = p; }
  protected override drawings = 15;
  /** 0 to 8 stand (three directions to look, three steps of a breath), 9 blinks, 10 to 13 cheer, 14 ducks. */
  protected override setUp(n: number): void {
    const cheer = n >= 10 && n < 14, stands = n < 9; Object.assign(this.p, { v: 0, ph: this.i * .3, op: 0, text: '', dir: 1, blink: n === 9 ? -.05 : 1, cheer: cheer ? 1 : 0, duck: n === 14 ? 1 : 0, look: stands ? Math.floor(n / 3) - 1 : 0, t: cheer ? (n - 10) / 4 * TAU / 17 : stands ? Math.asin((n % 3 - 1) * .8) / 2.3 : 0 });
  }
  /** Like pose, but with ready drawings, and it stays where it is. */
  act(t: number, o: PoseOptions = {}): void {
    const u = t + this.i * 2.3; this.G.inner.scale.x = o.dir ?? 1;
    this.turnTo(o.duck ? 14 : o.cheer ? 10 + Math.floor(u * 17 / TAU * 4) % 4 : blinkAt(t, this.i) < 0 ? 9 : (Math.round((o.look ?? 0) * 1.2) + 1) * 3 + Math.round(Math.sin(u * 2.3) * 1.2) + 1);
  }
  pose(t: number, path: readonly Waypoint[], extra: PoseOptions = {}): void {
    const p = this.p; let i = 0; while (i < path.length - 2 && t > path[i + 1]![0]) i++; const a = path[i]!, b = path[Math.min(i + 1, path.length - 1)]!, k = b === a ? 1 : sat((t - a[0]) / (b[0] - a[0])), e = k * k * (3 - 2 * k), dx = b[1] - a[1], dz = b[3] - a[3], len = Math.hypot(dx, dz), T = b[0] - a[0] || 1, v = k > 0 && k < 1 ? len / T * 6 * k * (1 - k) : 0; let s = 0; for (let j = 0; j < i; j++) s += Math.hypot(path[j + 1]![1] - path[j]![1], path[j + 1]![3] - path[j]![3]); s += len * e;
    p.t = t + this.i * 2.3; p.v = v * 100; p.ph = s * 100 / 132 + this.i * .3; p.blink = blinkAt(t, this.i); p.cheer = extra.cheer ? 1 : 0; p.duck = extra.duck || 0; p.look = extra.look || 0; p.op = 0; p.text = ''; if (v > .05 && Math.abs(dx) > .1) p.dir = Math.sign(dx); else if (extra.dir) p.dir = extra.dir;
    this.G.position.set(lerp(a[1], b[1], e), lerp(a[2], b[2], e), lerp(a[3], b[3], e)); if (!extra.still) this.redraw();
  }
}
export const parrotState = () => ({ t: 0, op: 0, flight: 0, turn: 0, blink: 1, dir: 1, head: 0 });
/** Captain Krakeel. The loudness of the voice track opens the beak (op). */
export class Parrot extends Figure {
  readonly s: ReturnType<typeof parrotState>;
  protected override drawings = 24;
  /** 0 to 2 sit, 3 blinks, 4 to 11 talk (two sizes of the open beak, four steps), 12 to 23 fly (closed or open beak, six steps). */
  protected override setUp(n: number): void {
    const fly = n >= 12, talk = n >= 4 && !fly; Object.assign(this.s, { dir: 1, turn: 0, head: 0, flight: fly ? 1 : 0, blink: n === 3 ? -.05 : 1, op: fly ? (n >= 18 ? .8 : 0) : talk ? (n >= 8 ? 1 : .4) : 0, t: fly ? n % 6 / 6 * TAU / 26 : talk ? n % 4 / 4 * TAU / 7 : n < 3 ? Math.asin((n - 1) * .8) / 2.1 : 0 });
  }
  /** Like redraw, but with ready drawings. */
  act(o: Parrot['s']): void {
    const open = o.op > .55, inner = this.G.inner, step = (speed: number, n: number) => Math.floor(o.t * speed / TAU * n) % n; inner.scale.x = Math.abs(inner.scale.x) * o.dir; inner.rotation.z = -o.turn * o.dir;
    this.turnTo(o.flight > .02 ? (open ? 18 : 12) + step(26, 6) : o.op > .05 ? (open ? 8 : 4) + step(7, 4) : o.blink < 0 ? 3 : Math.round(Math.sin(o.t * 2.1) * 1.2) + 1);
  }
  constructor(k?: number) { const Q = parrotParts(), s = parrotState(); super(400, 430, 200, 380, g => Parrot.paint(g, Q, s), { border: 5, k }); this.s = s; this.G.inner.scale.setScalar(.44); this.G.inner.position.multiplyScalar(.44); }
  private static paint(g: G2, Q: ReturnType<typeof parrotParts>, s: Parrot['s']): void {
    const im = (b: Sheet, a: number, c: number, r = 0, sx = 1) => { g.save(); g.translate(a, c); g.rotate(r); g.scale(sx, 1); g.drawImage(b, -b.ox, -b.oy, b.w, b.h); g.restore(); }, t = s.t, hp = s.op > .05 ? Math.abs(Math.sin(t * 7)) * 5 : 0, fl = Math.sin(t * 26) * s.flight;
    g.save(); g.scale(s.dir, 1); g.rotate(s.turn); if (s.flight > .02) im(Q.wing, 30, -150 - hp, -.5 - fl * 1.3, -1); im(Q.body, 0, -hp - 6, Math.sin(t * 1.6) * .015); g.save(); g.translate(8, -196 - hp + Math.sin(t * 2.1) * 2); g.rotate((s.op > .05 ? Math.sin(t * 6.3) * .07 : Math.sin(t * .9) * .05) - s.op * .05 + s.head); im(Q.lower, 46, 16, s.op * .42); im(Q.head, 0, 0); im(Q.upper, 50, -8, -s.op * .20);
    g.fillStyle = INK; g.beginPath(); g.arc(24, -16, 15, 0, TAU); g.fill(); g.fillStyle = s.blink < 0 ? '#d84a34' : '#fffdf2'; g.beginPath(); g.arc(24, -16, 12, 0, TAU); g.fill(); if (s.blink >= 0) { g.fillStyle = INK; g.beginPath(); g.arc(28, -15, 6, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(30, -18, 2.2, 0, TAU); g.fill(); } g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(6, -38 - s.op * 5); g.lineTo(38, -32 - s.op * 7); g.stroke(); g.restore(); im(Q.wing, -34, -138 - hp, .12 + (s.flight > .02 ? .9 + fl * 1.3 : s.op > .05 ? Math.sin(t * 9) * .22 + .2 : Math.sin(t * 1.6) * .04)); g.restore();
  }
}
