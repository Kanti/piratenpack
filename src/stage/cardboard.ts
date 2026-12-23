// Cardboard: turns a drawing into a part with thickness, a dark back and a shadow.
// 1 unit in the scene = 100 drawing points. The figures are drawn again and stand in the room as paper puppets.
import * as THREE from 'three';
import { ART, CREW, PART, Puppet, lerp, paintParts, paperPalm, placePictures, sat, setScale, sheet, useStyle, type G2, type Sheet } from './paintbox.js';
import { needParts } from './crew.ts';
import { INKED, tone } from './tone.ts';
import { PARROT_DRAWINGS, PIRATE_DRAWINGS, TALKERS, TALKER_DRAWINGS, blinkAt, parrotCutout, parrotDrawing, parrotState, pirateCutout, pirateDrawing, setUpParrot, setUpPirate, talker, talkerCutout, talkerDrawing, type Cutout, type Drawn, type Order, type ParrotState, type Pose, type Temper } from './cutout.ts';
export { blinkAt, parrotState };

/** The cut edge and the back of all parts are dark ink. */
export const EDGE = new THREE.Color(INKED);
export type Color = string | number;
/** A colour for a material or a lamp. Text gets the colours of the graphic novel, a number stays as it is. */
export const toColor = (c: Color) => new THREE.Color(typeof c === 'string' ? tone(c) : c);
export function textureOf(c: HTMLCanvasElement): THREE.CanvasTexture { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
export const lambert = (o: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial(o);
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, cast = false, receive = cast): THREE.Mesh => { const q = new THREE.Mesh(g, m); q.castShadow = cast; q.receiveShadow = receive; return q; };
export const depthMaterial = (map: THREE.Texture) => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .5 });
/** One colour in the shape of the drawing: for the cut edge and the back. */
export function flatColor(map: THREE.Texture, col: Color | THREE.Color, side: THREE.Side = THREE.DoubleSide): THREE.MeshLambertMaterial {
  const m = lambert({ map, alphaTest: .5, side }), u = { value: col instanceof THREE.Color ? col : toColor(col) };
  m.onBeforeCompile = s => { s.uniforms.uFlat = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFlat;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = uFlat;'); };
  m.customProgramCacheKey = () => 'flat'; return m;
}

/** d: thickness, n: number of layers, k: canvas pixels per drawing point, glow: 0 to 1 */
export interface CardOptions { d?: number; n?: number; k?: number; map?: THREE.CanvasTexture; geo?: THREE.BufferGeometry; edge?: Color; back?: Color; glow?: number; cast?: boolean; recv?: boolean }
export class Card extends THREE.Group {
  declare map: THREE.Texture; declare front: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  /** Inside the card. Its scale changes the size around the pivot. */
  inner = new THREE.Group();
  /** Another drawing on the same card */
  show(map: THREE.Texture): void { if (map === this.map) return; this.map = map; for (const m of this.inner.children) if (m instanceof THREE.Mesh) { m.material.map = map; if (m.material.emissiveMap) m.material.emissiveMap = map; if (m.customDepthMaterial) (m.customDepthMaterial as THREE.MeshDepthMaterial).map = map; } }
}
/** Cardboard part from a canvas. (ax, ay) is the pivot in drawing points. */
export function cardboard(c: HTMLCanvasElement, w: number, h: number, ax: number, ay: number, o: CardOptions = {}): Card {
  const G = new Card(), map = o.map ?? textureOf(c), geo = o.geo ?? new THREE.PlaneGeometry(w / 100, h / 100), d = o.d ?? .055, n = o.n ?? 3, inner = G.inner; inner.position.set((w / 2 - ax) / 100, (ay - h / 2) / 100, 0); G.add(inner);
  const front = new THREE.Mesh(geo, lambert({ map, alphaTest: .5, alphaToCoverage: true, side: THREE.FrontSide, emissive: o.glow ? 0xffffff : 0, emissiveMap: o.glow ? map : null, emissiveIntensity: o.glow || 0 })); front.castShadow = o.cast !== false; front.receiveShadow = o.recv !== false; front.customDepthMaterial = depthMaterial(map); inner.add(front);
  const em = flatColor(map, o.edge ?? EDGE); for (let i = 1; i <= n; i++) { const m = new THREE.Mesh(geo, i === n ? flatColor(map, o.back ?? EDGE) : em); m.position.z = -d * i / n; m.receiveShadow = o.recv !== false; inner.add(m); }
  G.map = map; G.front = front; return G;
}
export const drawing = (w: number, h: number, fn: (g: G2) => void, k = 1.4): Sheet => { const [c, g] = sheet(w, h, k); fn(g); return c; };
export const piece = (w: number, h: number, ax: number, ay: number, fn: (g: G2) => void, o: CardOptions = {}): Card => cardboard(drawing(w, h, g => { g.translate(ax, ay); fn(g); }, o.k || 1.4), w, h, ax, ay, o);
/** A palm on its own sheet. The sheet has room for all leaves. */
export const palmPiece = (h: number, lean: number, o: CardOptions = {}): Card => { const half = h * .68 + Math.abs(lean) + 10, up = h * 1.52 + 10; return piece(half * 2, up + 24, half, up, g => paperPalm(g, 0, 0, h, lean), o); };

/** Paints the crew. Everything else needs this first. */
export function openPaintbox(): void { useStyle(5); setScale(1.5); for (const id in CREW) if (id === 'berta' || id === 'ironTooth' || !(id in TALKERS || Object.values(TALKERS).includes(id))) PART[id] = paintParts(CREW[id]!); ART.places = placePictures(); }

// ---------------------------------------------------------------- Moving puppets
/** Somebody who paints the drawings of a figure in the background. take gets each one when it is ready. The answer stops the work. */
export type Helper = (order: Order, take: (n: number, map: THREE.Texture) => void) => () => void;
/** A figure shines a little, so nobody gets lost in a dark corner. */
export class Figure {
  readonly G: Card;
  /** Without a helper the stage paints all drawings itself. */
  static helper: Helper | null = null;
  constructor(readonly cut: Cutout, private order: Order) { this.G = cardboard(cut.canvas, cut.w, cut.h, cut.ax, cut.ay, { d: .06, n: 3, glow: .26 }); }
  // A game shows many figures at once. To paint a figure takes the main part of a frame, to change to a ready drawing takes nothing.
  // So a figure can have a fixed number of drawings. It paints each one only once. That also looks like real paper animation.
  private ready: (THREE.Texture | undefined)[] = []; private stopHelper: (() => void) | null = null;
  protected drawings = 0;
  /** So many drawings can be painted now. The stage fills it up in each frame, so no frame gets slow. */
  static budget = Infinity;
  /** New drawings, still without a place in the graphics memory */
  static fresh: THREE.Texture[] = [];
  /** Sets the figure up for drawing n. */
  protected setUp(_n: number): void { }
  private paintReady(n: number): THREE.Texture {
    Figure.budget--; this.setUp(n); this.cut.redraw(); const c = document.createElement('canvas'); c.width = this.cut.canvas.width; c.height = this.cut.canvas.height; c.getContext('2d')!.drawImage(this.cut.canvas, 0, 0);
    const map = this.ready[n] = textureOf(c); map.onUpdate = () => { c.width = c.height = 0; }; Figure.fresh.push(map); return map;   // After the upload the canvas is not necessary any more.
  }
  /** Shows drawing n. Until it is ready the old one stays. */
  protected turnTo(n: number): void { const map = this.ready[n] ?? ((Figure.budget >= 1 && !this.stopHelper) || !this.ready.length ? this.paintReady(n) : this.shown ? null : this.ready.find(m => m)); if (map) { this.G.show(map); this.shown = true; } }
  private shown = false;
  /** At least one drawing is ready. */
  get painted(): boolean { return this.ready.some(m => m); }
  /** Paints the next missing drawing, before somebody needs it. */
  prepare(): void {
    if (Figure.helper) { this.stopHelper ??= Figure.helper(this.order, (n, map) => { if (this.ready[n]) { map.dispose(); return; } this.ready[n] = map; Figure.fresh.push(map); }); return; }
    this.stopHelper = null; for (let n = 0; n < this.drawings && Figure.budget >= 1; n++) if (!this.ready[n]) this.paintReady(n);
  }
  /** Frees the memory of the ready drawings. */
  dispose(): void { this.stopHelper?.(); Figure.fresh = Figure.fresh.filter(m => !this.ready.includes(m)); for (const m of this.ready) m?.dispose(); this.ready = []; }
  redraw(): void { this.cut.redraw(); this.G.map.needsUpdate = true; }
}

/** [time, x, y, z] */
export type Waypoint = readonly [number, number, number, number];
/** still: keep the old drawing in this frame. A new drawing is the most expensive part of a figure. */
export interface PoseOptions extends Pose { dir?: number; still?: boolean }
/** A pirate. Everything is a function of time, so the film can jump to any point. */
export class Pirate extends Figure {
  readonly p: Puppet;
  constructor(readonly id: string, readonly i: number, k?: number) { const p = new Puppet(id, 0, { S: 1, t: 0, ph: 0, blink: 1 }); super(pirateCutout(p, k), { look: id, i, k }); this.p = p; }
  protected override drawings = PIRATE_DRAWINGS;
  protected override setUp(n: number): void { needParts(this.id); this.p.p = PART[this.id]!; setUpPirate(this.p, n, this.i); }   // Only the first drawing needs the parts here. The second thread has its own.
  /** Like pose, but with ready drawings, and it stays where it is. */
  act(t: number, o: PoseOptions = {}): void { this.G.inner.scale.x = o.dir ?? 1; this.turnTo(pirateDrawing(t, this.i, o)); }
  pose(t: number, path: readonly Waypoint[], extra: PoseOptions = {}): void {
    const p = this.p; let i = 0; while (i < path.length - 2 && t > path[i + 1]![0]) i++; const a = path[i]!, b = path[Math.min(i + 1, path.length - 1)]!, k = b === a ? 1 : sat((t - a[0]) / (b[0] - a[0])), e = k * k * (3 - 2 * k), dx = b[1] - a[1], dz = b[3] - a[3], len = Math.hypot(dx, dz), T = b[0] - a[0] || 1, v = k > 0 && k < 1 ? len / T * 6 * k * (1 - k) : 0; let s = 0; for (let j = 0; j < i; j++) s += Math.hypot(path[j + 1]![1] - path[j]![1], path[j + 1]![3] - path[j]![3]); s += len * e;
    p.t = t + this.i * 2.3; p.v = v * 100; p.ph = s * 100 / 132 + this.i * .3; p.blink = blinkAt(t, this.i); p.cheer = extra.cheer ? 1 : 0; p.duck = extra.duck || 0; p.look = extra.look || 0; p.op = 0; p.text = ''; if (v > .05 && Math.abs(dx) > .1) p.dir = Math.sign(dx); else if (extra.dir) p.dir = extra.dir;
    this.G.position.set(lerp(a[1], b[1], e), lerp(a[2], b[2], e), lerp(a[3], b[3], e)); if (!extra.still) this.redraw();
  }
}
/** Krakeel, the parrot. The loudness of the voice track opens the beak (op). */
export class Parrot extends Figure {
  readonly s: ParrotState;
  protected override drawings = PARROT_DRAWINGS;
  protected override setUp(n: number): void { setUpParrot(this.s, n); }
  /** Like redraw, but with ready drawings. */
  act(o: ParrotState): void { const inner = this.G.inner; inner.scale.x = Math.abs(inner.scale.x) * o.dir; inner.rotation.z = -o.turn * o.dir; this.turnTo(parrotDrawing(o)); }
  constructor(k?: number) { const s = parrotState(); super(parrotCutout(s, k), { look: 'parrot', i: 0, k }); this.s = s; this.G.inner.scale.setScalar(.44); this.G.inner.position.multiplyScalar(.44); }
}
/** Somebody who speaks: Berta behind her counter, the trader, Ironteeth. look: a name in TALKERS */
export class Talker extends Figure {
  private who: { p: Drawn };
  protected override drawings = TALKER_DRAWINGS;
  constructor(readonly look: string, k?: number) { const who = { p: talker(look, 0) }; super(talkerCutout(() => who.p, k), { look, i: 0, k }); this.who = who; }
  protected override setUp(n: number): void { this.who.p = talker(this.look, n); }
  act(t: number, o: Temper): void { this.turnTo(talkerDrawing(t, o)); }
}
/** Berta has only few drawings, and she is there from the first moment. So the stage paints them itself before the curtain opens. */
export class Innkeeper extends Talker { constructor(k?: number) { super('berta', k); } override prepare(): void { for (let n = 0; n < this.drawings; n++) this.turnTo(n); } }
