// The ship "Rostige Möwe" as a cardboard model: curved hull, deck to walk on, masts, sails. The bow is at +x.
import * as THREE from 'three';
import { ART, BW, CREAM, GOLD, HZ, INK, TAU, barrel, cloudsS, crate, ell, form, gullArt, lerp, mix, paperPalm, reseed, rgba, rr, sat, skyS, smooth, sp, trace, type G2, type Palette, type Tones } from './paintbox.js';
import { HIGH, type Drawing, type ShipParts } from '../shared/drawing.ts';
import { bucket, cutOut, paintPart } from './drawing.ts';
import { barrels, gunPicture, muzzles, type Place } from './gun.ts';
import { pictureOf } from './pictures.ts';
import { KEEL, XA, XB, along, halfWidth, lean, mainY, onSheet, railY } from './hull.ts';
import { Card, cardboard, depthMaterial, drawing, lambert, piece, textureOf, toColor, type CardOptions } from './cardboard.ts';

export const DECK = 1.95, AFTERDECK = 3.45, BULKHEAD = -2.9;
/** The flag at the top of the mast, and how far it climbs */
export const FLAG = { x: 2.72, y: DECK + 11.0, climb: 6.2 };
/** The beam that holds the anchor */
export const CATHEAD = { x: 6.35, y: 3.42, z: 1.72 };
// The paint of the hull goes by height, not by the rail: 0 is the keel, 1 the main rail, more is the storey under the afterdeck.
// So planks and strips run straight to the stern.
const paintAt = (x: number, y: number) => (y - KEEL) / (mainY(x) - KEEL), PAINT_TOP = paintAt(XA, railY(XA)), PAINT_H = 420, TOP_H = PAINT_H * PAINT_TOP, bulge = (v: number) => .70 + .30 * Math.sin(Math.min(1, v * 1.35) * Math.PI / 2);
interface ClothOptions { s?: number; c?: Tones; patches?: [number, number, number, string, number][] }
type Yard = [height: number, width: number, drop: number, belly: number, art: ((g: G2, x: number, y: number, h: number) => void) | null, o?: ClothOptions];
/** Geometry from flat lists of numbers */
export function surface(V: number[], I: number[], U?: number[]): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }

export class Ship extends THREE.Group {
  /** Rope ladders on the camera side. A film can hide them. */
  frontShrouds: THREE.Mesh[] = [];
  sails: Card[] = [];
  declare wheel: Card; declare pennant: Flag;
  /** What the crew has painted: the flag on its pole, and the figurehead. They are here from the start, but nobody sees them. */
  declare flag: Flag; declare pole: THREE.Mesh; declare figure: Card; declare gull: Card;
  /** The cannons, all with the same drawing, and what belongs to one side of the ship */
  guns = new THREE.Group(); private rows: THREE.Group[] = []; private barrels: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>[] = [];
  sides: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>[] = []; stern!: Card; paintStern!: (fill: string) => HTMLCanvasElement;
  /** What belongs to the wreck only. A new hull hides it. */
  damage: THREE.Object3D[] = [];
  /** What the crew has nailed on when it mended the ship itself */
  patches = new THREE.Group();
  private worn: ShipParts = {};
  /** The pennant and the flag fly in the wind. */
  wave(t: number): void { for (const f of [this.pennant, this.flag]) { if (!f.visible) continue; const W = f.geometry.attributes.position as THREE.BufferAttribute, half = f.geometry.parameters.width / 2; for (let i = 0; i < W.count; i++) { const u = W.getX(i) + half; W.setZ(i, Math.sin(u * 3.2 - t * 6) * .13 * u); } W.needsUpdate = true; } }

  /** Puts the parts on the ship that the crew has painted. It paints only what is new. */
  wear(parts: ShipParts, patched = false): void {
    this.patches.visible = patched;
    const { hull, sail, flag, figure, cannon } = parts, was = this.worn; if (hull === was.hull && sail === was.sail && flag === was.flag && figure === was.figure && cannon === was.cannon) return; this.worn = { hull, sail, flag, figure, cannon };
    if (hull && hull !== was.hull) {
      const map = pictureOf(hull, () => paintPart('hull', hull, 1.6, true)); for (const m of this.sides) { m.material.map = map; const P = m.geometry.attributes.position!, U = m.geometry.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const [x, y] = onSheet(P.getX(i), P.getY(i)); U.setXY(i, x / 1000, 1 - y / HIGH.hull); } U.needsUpdate = true; }
      const fill = bucket(hull); if (fill) this.stern.show(textureOf(this.paintStern(fill))); for (const m of this.damage) m.visible = false;
    }
    // The two large sails show the drawing. The small ones have its colour.
    if (sail && sail !== was.sail) { const big = pictureOf(sail, () => paintPart('sail', sail, 1)), fill = bucket(sail), plain = this.sails.map((s, i) => i === 1 || i === 3 ? big : textureOf(this.plainSail(s, fill))); this.sails.forEach((s, i) => { s.show(plain[i]!); s.visible = true; s.rotation.z = 0; s.scale.y = 1; }); this.long = null; }
    if (flag && flag !== was.flag) { const m = this.flag.material, map = pictureOf(flag, () => paintPart('flag', flag, .8)); m.map = m.emissiveMap = map; this.flag.visible = this.pole.visible = true; this.pennant.visible = false; }
    if (figure && figure !== was.figure) { const c = cutOut(figure, .8); if (c) { const F = this.figure, s = Math.min(3.0 / c.w, 3.4 / c.h); F.show(textureOf(c.canvas)); F.scale.set(s * c.w, s * c.h, 1); F.position.set(FIGURE.x + s * c.w * .5, FIGURE.y, 0); F.visible = true; this.gull.visible = false; } }
    if (cannon && cannon !== was.cannon) { const map = gunPicture(cannon); for (const m of this.barrels) m.material.map = map; this.guns.visible = true; }
  }
  /** Rolls the sails up to their yards. open: how far each one hangs down, from 0 to 1. null: all are as before. */
  furl(open: ((i: number) => number) | null): void { if (!open && !this.long) return; const L = this.long ??= this.sails.map(s => s.scale.y); this.sails.forEach((s, i) => { s.scale.y = L[i]! * (open ? Math.max(.05, open(i)) : 1); }); if (!open) this.long = null; }
  private long: number[] | null = null;
  /** Pulls the flag up on its rope. 0: low at the mast, 1: at the top */
  hoist(k: number): void { const low = (1 - k) * FLAG.climb, r = this.rope; this.flag.position.set(FLAG.x, FLAG.y - low, Math.min(.9, low * .5)); r.visible = this.flag.visible && k < .995; if (r.visible) { r.position.set(FLAG.x - 1.38, FLAG.y + .9 - low / 2, this.flag.position.z * .6); r.scale.y = low + 1.8; } }
  declare rope: THREE.Mesh;
  /** Rolls the cannons out of their holes. 0: inside, 1: ready to fire */
  roll(k: number): void { this.rows.forEach((G, i) => { const in_ = (1 - k) * -1.5; G.position.set(Math.cos(GUN.turn) * in_, 0, Math.sin(GUN.turn) * in_ * (i ? -1 : 1)); }); }
  /** The holes in the hull with their frames, and the cannons on both sides. They are here from the start, but nobody sees them. */
  arm(map: THREE.Texture): void {
    const frame = lambert({ color: toColor('#dcae80') }), dark = lambert({ color: toColor('#1b1836') }), box = (w: number, d: number) => new THREE.BoxGeometry(w, w * .94, d);
    for (const s of [1, -1]) {
      const at = GUN.at.map(x => { const v = paintAt(x, GUN.y), z = (q: number) => halfWidth(q) * bulge(v); return { x, z: z(x), turn: Math.atan2(z(x - .3) - z(x + .3), .6) }; }), turn = -GUN.turn * s, P: Place[] = at.map(q => ({ at: [q.x - Math.cos(GUN.turn) * GUN.inside, GUN.y, (q.z - Math.sin(GUN.turn) * GUN.inside) * s], turn, long: GUN.long })), G = new THREE.Group();
      for (const q of at) for (const [w, d, m] of [[.88, .12, frame], [.70, .16, dark]] as const) { const b = new THREE.Mesh(box(w, d), m); b.position.set(q.x, GUN.y, q.z * s); b.rotation.set(0, q.turn * s, 0); b.receiveShadow = true; this.guns.add(b); }
      const skin = new THREE.Mesh(barrels(P), lambert({ map })), hole = new THREE.Mesh(muzzles(P), dark); skin.castShadow = skin.receiveShadow = true; G.add(skin, hole); this.barrels.push(skin); this.rows.push(G); this.guns.add(G);
    }
    this.guns.visible = false; this.add(this.guns);
  }
  /** A sail as before, but in one colour, and without the holes of the wreck */
  private plainSail(s: Card, fill: string | null): HTMLCanvasElement {
    const old = this.cloths[this.sails.indexOf(s)] ??= s.map.image as HTMLCanvasElement, c = document.createElement('canvas'); c.width = old.width; c.height = old.height; const g = c.getContext('2d')!; g.drawImage(old, 0, 0); if (fill) { g.globalCompositeOperation = 'multiply'; g.fillStyle = fill; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(old, 0, 0); } return c;
  }
  /** The sails without holes */
  cloths: HTMLCanvasElement[] = [];
}
/** The back of a sail: The paint shows through the cloth. */
const seenThrough = (map: THREE.Texture) => lambert({ map, color: 0xd9cfc6, alphaTest: .5, alphaToCoverage: true, side: THREE.BackSide });
export type Flag = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial>;
/** The cannons: their places along the hull, and their height. They point to the side and forward. turn: from the bow to the side */
export const GUN = { at: [-5.5, -3.35, -1.2, .95, 3.1], y: 1.62, turn: .72, long: 1.95, inside: .42 } as const;
/** Where the figurehead starts, at the bow and under the bowsprit */
const FIGURE = { x: 8.55, y: 2.55 };
export function buildShip(): Ship {
  const S = new Ship(), add = <T extends THREE.Object3D>(m: T, x = 0, y = 0, z = 0, P: THREE.Object3D = S): T => { m.position.set(x, y, z); P.add(m); return m; }, W: Tones = ['#dcae80', '#b98258', '#7e4732'], TEAL: Tones = ['#4cb89c', '#1f9486', '#126068'];
  // Side of the hull, from the bottom: planks, green band, golden strip, and at the stern one more storey with windows
  const board = (g: G2, x0: number, y0: number, x1: number, y1: number, c: Tones, raw = false) => form(g, sp([[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]]), { c, raw }), window = (g: G2, x: number, y: number) => { form(g, sp([[x - 32, y - 36, 1], [x, y - 50], [x + 32, y - 36, 1], [x + 32, y + 36, 1], [x - 32, y + 36, 1]]), { c: GOLD }); form(g, sp([[x - 22, y - 28, 1], [x, y - 38], [x + 22, y - 28, 1], [x + 22, y + 28, 1], [x - 22, y + 28, 1]]), { c: ['#fff5bc', '#ffd670', '#f6a54e'] }); g.strokeStyle = '#7e4732'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 36); g.lineTo(x, y + 28); g.moveTo(x - 22, y - 2); g.lineTo(x + 22, y - 2); g.stroke(); };
  const hullPaint = (g: G2, windows: number[], ports: number[], band = TEAL) => {
    const M = TOP_H - PAINT_H; g.fillStyle = '#7e4732'; g.fillRect(0, 0, 1500, TOP_H); for (let r = 0; r < 7; r++) { const y = M + 396 - r * 36; for (let x = -rr(0, 160); x < 1500;) { const w = rr(150, 300); form(g, sp([[x, y - 36 + rr(-2, 2), 1], [x + w - 3, y - 36 + rr(-2, 2), 1], [x + w - 2, y + 6, 1], [x, y + 6, 1]]), { raw: 1, c: ['', ['#b98258', '#a8704a', '#c08a5e', '#a87850'][Math.floor(rr(0, 4))]!, ''].map(q => q || '#b98258') }); x += w; } }
    board(g, -10, 26, 1510, M + 30, band); board(g, -10, M + 26, 1510, M + 150, band); for (const y of [20, M + 20, M + 146]) board(g, -10, y, 1510, y + 16, GOLD);
    for (const x of ports) { board(g, x - 30, M + 58, x + 30, M + 118, W); board(g, x - 21, M + 67, x + 21, M + 109, ['#2c2140', '#1b1836', '#0d0b20']); } for (const x of windows) window(g, x, (36 + M + 20) / 2 + 6);
  };
  const st = textureOf(drawing(1500, Math.ceil(TOP_H), g => { reseed(11); hullPaint(g, [100, 210, 320], Array.from({ length: 9 }, (_, i) => 84 + i * 132)); }, 1.2));
  const NX = 60, NY = 8, hullSide = (s: number) => { const V: number[] = [], U: number[] = [], I: number[] = []; for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) { const x = lerp(XA, XB, i / NX), v = j / NY, y = lerp(KEEL, railY(x), v), h = paintAt(x, y), z = halfWidth(x) * bulge(h); V.push(lean(x, v), y, z * s); U.push(i / NX, h / PAINT_TOP); } for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const a = i * (NY + 1) + j, b = a + NY + 1; if (s > 0) I.push(a, b, a + 1, b, b + 1, a + 1); else I.push(a, a + 1, b, b, a + 1, b + 1); } return surface(V, I, U); };
  for (const s of [1, -1]) { const m = add(new THREE.Mesh(hullSide(s), lambert({ map: st, side: THREE.DoubleSide }))); m.castShadow = m.receiveShadow = true; S.sides.push(m); const P: THREE.Vector3[] = []; for (let i = 0; i <= 80; i++) { const x = lerp(XA, XB, i / 80); P.push(new THREE.Vector3(lean(x, 1), railY(x) + .03, halfWidth(x) * s)); } const h = add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 120, .085, 6), lambert({ color: 0xdcae80 }))); h.castShadow = true; }
  // Decks
  const dt = textureOf(drawing(1100, 420, g => { reseed(5); for (let r = 0; r < 10; r++) for (let x = -rr(0, 200); x < 1100;) { const w = rr(160, 320); form(g, sp([[x, r * 42, 1], [x + w - 3, r * 42, 1], [x + w - 3, r * 42 + 43, 1], [x, r * 42 + 43, 1]]), { raw: 1, c: ['#dcae80', ['#dcae80', '#cf9f70', '#e6bb8e', '#d4a678'][Math.floor(rr(0, 4))]!, '#b98258'] }); x += w; } }, 1.1));
  const deck = (x0: number, x1: number, y: number) => { const V: number[] = [], U: number[] = [], I: number[] = [], n = 40; for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), b = halfWidth(x) * .985, X = x + 1.05 * Math.pow(sat((along(x) - .72) / .28), 1.5); V.push(X, y, b, X, y, -b); U.push(i / n * (x1 - x0) / 11, .5 + b / 5, i / n * (x1 - x0) / 11, .5 - b / 5); if (i < n) { const a = i * 2; I.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); } } const m = add(new THREE.Mesh(surface(V, I, U), lambert({ map: dt, side: THREE.DoubleSide }))); m.receiveShadow = m.castShadow = true; return m; }; dt.wrapS = dt.wrapT = THREE.RepeatWrapping;
  deck(BULKHEAD - .02, XB - .1, DECK); deck(XA + .1, BULKHEAD, AFTERDECK);
  // Bulkhead with door and windows, stairs, stern board
  { const b = halfWidth(BULKHEAD) * 95, h = (AFTERDECK - DECK) * 100, m = piece(b * 2, h + 26, b, h + 26, g => { reseed(3); for (let x = -b; x < b; x += 52) form(g, sp([[x, -h - 24, 1], [x + 53, -h - 24, 1], [x + 53, 0, 1], [x, 0, 1]]), { raw: 1, c: ['#b98258', x / 52 & 1 ? '#b98258' : '#a8704a', '#7e4732'] }); form(g, sp([[-b, -h - 24, 1], [b, -h - 24, 1], [b, -h - 4, 1], [-b, -h - 4, 1]]), { c: GOLD }); form(g, sp([[-34, 0, 1], [-34, -98], [0, -118], [34, -98], [34, 0, 1]]), { c: TEAL }); form(g, ell(20, -50, 5, 5), { c: GOLD }); for (const x of [-118, 118]) { form(g, ell(x, -78, 32, 32), { c: GOLD }); form(g, ell(x, -78, 23, 23), { c: ['#fff5bc', '#ffd670', '#f6a54e'] }); } }, { d: .1 }); m.rotation.y = Math.PI / 2; add(m, BULKHEAD, DECK, 0); }
  for (let i = 0; i < 5; i++) { const m = add(new THREE.Mesh(new THREE.BoxGeometry(.34, .09, .95), lambert({ color: 0xc08a5e })), BULKHEAD + 1.5 - i * .32, DECK + .27 + i * .29, 1.35); m.castShadow = m.receiveShadow = true; }
  // The stern board closes the hull: same outline, same paint, and it leans like the end of the hull
  { const b = halfWidth(XA) * 100, H = (railY(XA) - KEEL) * 100, lean = .5, n = 24, side = Array.from({ length: n + 1 }, (_, i): [number, number, number] => [b * bulge(i / n * PAINT_TOP), -H * i / n, i % n ? 0 : 1]);
    const w = b * 2 + 20, paint = (g: G2, band = TEAL) => {
      reseed(8); const P = [...side, ...side.map(([x, y, c]) => [-x, y, c]).reverse()]; g.save(); trace(g, sp(P)); g.clip(); g.translate(-b, -H); g.scale((XB - XA) / 15, H / TOP_H); const u = 100 / ((XB - XA) / 15), mid = b / 100 * u; hullPaint(g, [mid - 112, mid, mid + 112], [], band);
      g.font = '600 62px "Barlow Semi Condensed"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fbf0d6'; g.fillText('Rostige Möwe', mid, TOP_H - PAINT_H + 93); g.restore();
    }, m = S.stern = piece(w, H + 20, b + 10, H + 8, paint); S.paintStern = fill => drawing(w, H + 20, g => { g.translate(b + 10, H + 8); paint(g, [fill, fill, mix(fill, '#1b1836', .3)]); }); m.rotation.order = 'YXZ'; m.rotation.set(Math.atan(lean * 100 / H), -Math.PI / 2, 0); add(m, XA + lean - .02, KEEL, 0);
    const r = add(new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, b / 50, 6), lambert({ color: 0xdcae80 })), XA, railY(XA) + .03, 0); r.rotation.x = Math.PI / 2; r.castShadow = true;
    for (const z of [b / 100, -b / 100]) add(new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), r.material), XA, railY(XA) + .03, z); }
  // Masts, yards, sails
  const timber = lambert({ map: textureOf(drawing(64, 400, g => { reseed(2); g.fillStyle = '#a8704a'; g.fillRect(0, 0, 64, 400); for (let i = 0; i < 30; i++) { g.fillStyle = rgba(['#7e4732', '#dcae80'][i & 1]!, .25); g.fillRect(rr(0, 60), rr(0, 380), rr(2, 6), rr(40, 160)); } }, 1)) }), pole = (r0: number, r1: number, h: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 10), timber); m.castShadow = m.receiveShadow = true; return m; };
  const sails = S.sails, cloth = (w: number, h: number, belly: number, art: Yard[4], o: ClothOptions = {}) => {
    const c = drawing(w * 100, h * 100 + 20, g => { reseed(o.s || 4); const W0 = w * 100, H0 = h * 100, P: number[][] = [[4, 6, 1], [W0 - 4, 6, 1], [W0 - 14, H0 * .5], [W0 - 4, H0 - 4, 1]]; for (let i = 5; i >= 0; i--) P.push([W0 * (i + .5) / 6, H0 - (i % 2 ? 18 : 6)]); P.push([4, H0 - 4, 1], [14, H0 * .5]); form(g, sp(P), { c: o.c || CREAM, in: G => { G.strokeStyle = 'rgba(138,122,154,.35)'; G.lineWidth = 3; for (let i = 1; i < 6; i++) { G.beginPath(); G.moveTo(W0 * i / 6, 0); G.lineTo(W0 * i / 6, H0); G.stroke(); } if (o.patches) for (const [u, v, s, col, a] of o.patches) { G.save(); G.translate(W0 * u, H0 * v); G.rotate(a); form(G, [[-s, -s * .8], [s, -s * .8], [s, s * .8], [-s, s * .8]], { c: [col, col, col] }); G.strokeStyle = '#8a7a9a'; G.setLineDash([7, 6]); G.lineWidth = 2.5; G.strokeRect(-s + 6, -s * .8 + 6, s * 2 - 12, s * 1.6 - 12); G.restore(); } if (art) art(G, W0 / 2, H0 * .5, H0 * .95); const S = G.createLinearGradient(0, 0, 0, H0 * .3); S.addColorStop(0, 'rgba(74,68,104,.34)'); S.addColorStop(1, 'rgba(74,68,104,0)'); G.fillStyle = S; G.fillRect(0, 0, W0, H0 * .3); } }); }, 1);
    const geo = new THREE.PlaneGeometry(w, h + .2, 14, 10), A = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < A.count; i++) { const u = A.getX(i) / w * 2, v = A.getY(i) / (h + .2) + .5; A.setZ(i, belly * (1 - u * u * .75) * Math.sin(Math.PI * (.12 + (1 - v) * .8))); } geo.computeVertexNormals(); const G = cardboard(c, w * 100, h * 100 + 20, w * 50, 0, { geo, d: .05, n: 2, edge: 0xe8d6b0, back: 0xe9d9b6, recv: false }); (G.inner.children[2] as THREE.Mesh).material = seenThrough(G.map); sails.push(G); return G;
  };
  const YARD_TURN = .95, mast = (x: number, y0: number, h: number, L: Yard[]) => { const M = new THREE.Group(); add(M, x, y0, 0); add(pole(.17, .10, h), 0, h / 2, 0, M); for (const [y, w, hh, b, art, o] of L) { const r = new THREE.Group(); r.rotation.y = YARD_TURN; add(r, 0, y, 0, M); const s = pole(.075, .075, w + .5); s.rotation.z = Math.PI / 2; add(s, 0, 0, .12, r); const q = cloth(w, hh, b, art, o); add(q, 0, 0, .16, r); } return M; };
  mast(1.3, DECK, 10.2, [[8.9, 3.5, 2.3, .7, null, { s: 7, patches: [[.62, .6, 26, '#c98a6a', .1]] }], [5.95, 4.9, 3.35, 1.05, gullArt, { s: 9, patches: [[.18, .28, 28, '#d9c0a0', .16]] }]]); mast(4.9, DECK + .2, 8.4, [[7.3, 3.0, 2.0, .6, null, { s: 5 }], [4.75, 4.0, 2.9, .9, null, { s: 6, patches: [[.7, .7, 30, '#f6a54e', -.12]] }]]); mast(-4.4, AFTERDECK, 6.6, [[5.7, 3.2, 3.1, .8, null, { s: 12, patches: [[.3, .7, 24, '#7cbcc4', .2]] }]]);
  { const n = piece(170, 110, 85, 95, g => { form(g, sp([[-70, -70, 1], [70, -70, 1], [52, 0, 1], [-52, 0, 1]]), { c: W, in: G => { G.fillStyle = '#f6b84e'; G.fillRect(-90, -56, 180, 12); } }); }); add(n, 1.3, DECK + 9.15, .24); }
  // Bowsprit, jib, figurehead
  { const b = pole(.13, .08, 4.6); b.rotation.z = -1.16; add(b, 9.9, 4.5, 0); const k = piece(430, 470, 20, 460, g => { form(g, sp([[0, 0, 1], [400, -96, 1], [10, -440, 1], [70, -200]]), { c: CREAM, in: G => { G.strokeStyle = 'rgba(138,122,154,.35)'; G.lineWidth = 3; for (let i = 1; i < 5; i++) { G.beginPath(); G.moveTo(i * 20, -i * 30); G.lineTo(20 + i * 70, -430 + i * 70); G.stroke(); } } }); }, { back: 0xe9d9b6, k: 1, recv: false }); k.rotation.y = -.12; add(k, 6.5, 4.0, 0); sails.push(k); const m = piece(210, 190, 60, 120, g => { form(g, sp([[-50, 30], [-44, -30], [0, -64], [54, -58], [76, -24], [50, 14], [6, 44]]), { c: CREAM }); form(g, sp([[66, -40, 1], [132, -24], [118, 0, 1], [66, -10, 1]]), { c: GOLD }); g.fillStyle = INK; g.beginPath(); g.arc(44, -32, 7, 0, TAU); g.fill(); }); add(m, 9.05, 2.35, .06); S.gull = m;
    const f = S.figure = cardboard(drawing(100, 100, g => { g.fillStyle = CREAM[0]!; g.fillRect(0, 0, 100, 100); }, 1), 100, 100, 50, 50, { d: .12, n: 3 }); f.visible = false; add(f); }
  // Shrouds: rope ladders on the left and right of the masts
  const shroud = textureOf(drawing(200, 500, g => { g.strokeStyle = '#4c2c48'; g.lineWidth = 6; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(100 + (i - 2) * 6, 0); g.lineTo(100 + (i - 2) * 46, 500); g.stroke(); } g.lineWidth = 4; for (let k = 1; k < 13; k++) { const y = k * 38, w = 12 + y * .184; g.beginPath(); g.moveTo(100 - w, y); g.lineTo(100 + w, y); g.stroke(); } }, 1.4)); for (const [x, h] of [[1.3, 6.4], [4.9, 5.0], [-4.4, 4.3]] as const) for (const s of [1, -1]) { const b = halfWidth(x), y0 = railY(x), g = new THREE.PlaneGeometry(1.9, 1, 1, 1), A = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < 4; i++) { const t = A.getY(i) > 0; A.setXYZ(i, A.getX(i), t ? y0 + h : y0, t ? s * .1 : s * b); } g.computeVertexNormals(); const m = add(new THREE.Mesh(g, lambert({ map: shroud, alphaTest: .4, alphaToCoverage: true, side: THREE.DoubleSide })), x, 0, 0); m.customDepthMaterial = depthMaterial(shroud); m.castShadow = true; if (s > 0) S.frontShrouds.push(m); }
  S.arm(st);
  // Two short beams at the bow. The anchor hangs from the right one.
  for (const s of [1, -1]) { const m = add(new THREE.Mesh(new THREE.BoxGeometry(.2, .2, 1.25), lambert({ color: 0xa8704a })), CATHEAD.x, CATHEAD.y, s * (CATHEAD.z - .5)); m.castShadow = m.receiveShadow = true; const c = add(new THREE.Mesh(new THREE.BoxGeometry(.26, .26, .1), lambert({ color: 0xffd670 })), CATHEAD.x, CATHEAD.y, s * (CATHEAD.z + .16)); c.castShadow = true; }
  // Wheel, lantern, barrels, crates
  const O = ART.places; { const r = O.wheel, k = cardboard(r, r.w, r.h, r.ox, r.oy); k.inner.scale.setScalar(.62); k.inner.position.multiplyScalar(.62); k.rotation.y = -Math.PI / 2; add(k, -5.04, AFTERDECK + 1.1, 0); S.wheel = k; add(pole(.09, .13, 1.2), -4.88, AFTERDECK + .6, 0); }
  const pennant = new THREE.PlaneGeometry(1.9, .8, 14, 1); { const c = drawing(196, 84, g => { g.translate(3, 2); form(g, sp([[2, 4, 1], [186, 26], [160, 40, 1], [188, 58], [2, 76, 1]]), { c: ['#e8693f', '#bd3b3a', '#7c2c44'] }); }), m = new THREE.Mesh(pennant, lambert({ map: textureOf(c), alphaTest: .5, side: THREE.DoubleSide })); add(m, 2.3, DECK + 10.35, 0); S.pennant = m;
    const f = S.flag = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.8, 14, 3), lambert({ map: m.material.map, emissive: 0xffffff, emissiveMap: m.material.map, emissiveIntensity: .28, alphaTest: .5, side: THREE.DoubleSide })); f.castShadow = true; add(f, FLAG.x, FLAG.y, 0); S.pole = add(pole(.10, .06, 2.4), 1.3, DECK + 10.9, 0); S.rope = add(new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1, 5), lambert({ color: 0xdcae80 })), FLAG.x, FLAG.y, 0); f.visible = S.pole.visible = S.rope.visible = false; }
  for (const [x, z, w, h] of [[2.75, 1.15, 62, 78], [-1.9, -1.3, 60, 76], [6.2, .4, 54, 70]] as const) add(piece(w + 40, h + 40, w / 2 + 20, h + 24, g => { reseed(x * 7 + 9); barrel(g, 0, 0, w, h); }, { d: .16, n: 4 }), x, DECK, z); for (const [x, z, w, h] of [[-1.1, -1.4, 84, 74], [3.7, -1.2, 78, 70]] as const) add(piece(w + 40, h + 40, w / 2 + 20, h + 24, g => { reseed(x * 5 + 20); crate(g, -w / 2, 0, w, h); }, { d: .3, n: 5 }), x, DECK, z);
  // Patches on both sides of the hull, on a sail and around the mast
  { const P = S.patches; P.visible = false; S.add(P); for (const s of [1, -1]) for (const [x, y, kind, k] of [[-3.4, 1.9, 1, .52], [.6, 1.15, 2, .5], [4.2, 1.7, 3, .5], [6.6, 1.5, 1, .42]] as const) { const m = patchCard(kind); m.scale.setScalar(k); m.rotation.set(0, s > 0 ? 0 : Math.PI, (kind - 2) * .16); add(m, x, y, s * (halfWidth(x) * bulge(paintAt(x, y)) + .1), P); } for (const [x, y, z, kind] of [[1.95, DECK + 5.6, 1.15, 0], [5.4, DECK + 4.6, 1.0, 3]] as const) { const m = patchCard(kind); m.scale.setScalar(.6); m.rotation.y = .95 - Math.PI / 2 + .62; add(m, x, y, z, P); } }
  return S;
}
/** What a crew finds to close a hole. 0: cloth with a pattern, 1: two planks, 2: a sock, 3: a piece of a shirt */
export function patchCard(kind: number): Card {
  const cloth = (g: G2, c: Tones, w: number, h: number, inside: (g: G2) => void) => { form(g, sp([[-w, -h * .8, 1], [-w * .3, -h, 1], [w * .9, -h * .9, 1], [w, h * .7, 1], [w * .2, h, 1], [-w * .9, h * .85, 1]]), { c, ink: 6, in: inside }); g.strokeStyle = '#fffdf2'; g.lineWidth = 7; g.lineCap = 'round'; for (let i = -2; i <= 2; i++) { const x = i * w * .36; for (const y of [-h * .82, h * .82]) { g.beginPath(); g.moveTo(x - 5, y - 13); g.lineTo(x + 5, y + 13); g.stroke(); } } };
  return piece(300, 300, 150, 150, g => {
    if (kind === 0) cloth(g, ['#e8693f', '#d8503c', '#7c2c44'], 116, 104, q => { q.fillStyle = 'rgba(255,253,242,.8)'; for (let y = -90; y < 120; y += 46) for (let x = -110; x < 130; x += 46) { q.beginPath(); q.arc(x + (y / 46 & 1) * 22, y, 9, 0, TAU); q.fill(); } });
    else if (kind === 3) cloth(g, ['#7fc0d8', '#5a9cc0', '#33588e'], 96, 84, q => { q.fillStyle = 'rgba(255,253,242,.75)'; for (let x = -100; x < 110; x += 40) q.fillRect(x, -100, 16, 200); });
    else if (kind === 1) for (const a of [-.5, .42]) { g.save(); g.rotate(a); form(g, sp([[-130, -24, 1], [126, -28, 1], [132, 20, 1], [-124, 26, 1]]), { c: ['#f0c890', '#dcae80', '#8a5a4c'], ink: 6 }); g.fillStyle = '#4a4468'; for (const x of [-106, 106]) { g.beginPath(); g.arc(x, 0, 8, 0, TAU); g.fill(); } g.restore(); }
    else { form(g, sp([[-46, -128, 1], [40, -128, 1], [44, 8], [112, 52], [118, 96], [70, 116], [-20, 96], [-50, 48]]), { c: ['#fffdf2', '#f0e4d0', '#a9a0c0'], ink: 6, in: q => { q.fillStyle = '#bd3b3a'; for (const y of [-112, -74, -36]) q.fillRect(-60, y, 120, 18); } }); g.fillStyle = '#4a4468'; for (const [x, y] of [[-28, -110], [24, -110], [80, 78]] as const) { g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); } }
  }, { d: .07, k: 1.1, n: 2 });
}
// ---------------------------------------------------------------- Sea made of paper strips, sky, island
class Strip extends THREE.Group { constructor(readonly i: number, readonly z0: number) { super(); } }
export class Sea extends THREE.Group { move: (t: number) => void = () => { }; }
export function buildSea(p: Palette): Sea {
  const M = new Sea(), Z: Strip[] = [], C = p.sea.map(a => a[0]!), geo = (j: number) => { const V: number[] = [], I: number[] = [], n = 240, L = 110; for (let i = 0; i <= n; i++) { const x = (i / n - .5) * L, f = ((x / 5.2 + j * .37) % 1 + 1) % 1, y = .30 * (1 - Math.cos(Math.pow(f, 1.6) * TAU)) * .5 + .10 * Math.sin(x * .37 + j * 2); V.push(x, y, 0, x, -2.6, 0); if (i < n) { const a = i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } return surface(V, I); }, GEO = [0, 1, 2, 3].map(geo);
  for (let i = 0; i < 46; i++) { const z = 15 - i * 1.02, k = sat((15 - z) / 44), q = (1 - k) * 3.99, a = Math.floor(q), c = mix(C[a]!, C[Math.min(4, a + 1)]!, q - a), G = new Strip(i, z); for (const [dy, dz, col] of [[0, 0, c], [.09, -.05, mix(c, p.crest, .55)]] as const) { const m = new THREE.Mesh(GEO[i % 4], lambert({ color: toColor(col), side: THREE.DoubleSide })); m.position.set(0, dy, dz); m.receiveShadow = true; m.castShadow = !dy; G.add(m); } G.rotation.x = -.92; G.position.set(0, 0, z); M.add(G); Z.push(G); }
  M.move = t => { for (const G of Z) { const s = G.i % 2 ? 1 : -1; G.position.x = Math.sin(t * .55 + G.i * 1.3) * .9 + s * t * .10; G.position.y = Math.sin(t * 1.15 + G.i * .8) * .10 - .12; } }; return M;
}
export class Backdrop extends THREE.Group { clouds: THREE.Mesh[] = []; }
export function buildBackdrop(p: Palette): Backdrop {
  const K3 = new Backdrop(), flat = (c: HTMLCanvasElement, w: number, h: number, o: { a?: 1 } = {}) => { const t = textureOf(c), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: !!o.a, alphaTest: o.a ? .02 : 0, fog: false, depthWrite: !o.a })); return m; }; const s = .066, H = flat(skyS(p), BW * s, (HZ + 60) * s); H.position.set(0, (HZ - (HZ + 60) / 2) * s - 1.2, -62); K3.add(H); const o = new THREE.Mesh(new THREE.PlaneGeometry(BW * s * 1.6, 60), new THREE.MeshBasicMaterial({ color: toColor(p.sky[0]!), fog: false })); o.position.set(0, HZ * s + 28.6, -62.2); K3.add(o);
  const L = cloudsS(p).map((c, i) => { const m = flat(c, BW * .056, 600 * .056, { a: 1 }); m.position.set(i ? 12 : -10, 16.2 - i * 2.5, -54 + i * 5); K3.add(m); return m; }); K3.clouds = L;
  // Parrot island: cardboard layers, one behind the other
  reseed(41); const I = new THREE.Group(), GR: Tones = ['#4cb89c', '#1f9486', '#126068'], layer = (w: number, h: number, z: number, x: number, fn: (g: G2) => void, d = .18) => { const m = piece(w, h, w / 2, h - 10, fn, { d, n: 3, k: .8 }); m.position.set(x, -.25, z); I.add(m); return m; }; layer(2600, 760, -5, -1, g => form(g, sp([[-1260, 0, 1], [-900, -170], [-620, -260], [-300, -480], [60, -640], [380, -520], [640, -300], [940, -190], [1260, 0, 1]]), { c: ['#1f9486', '#126068', '#0d4a54'] })); layer(2300, 520, -3.4, 2, g => { form(g, sp([[-1100, 0, 1], [-820, -130], [-480, -180], [-200, -330], [120, -390], [480, -250], [760, -190], [1100, 0, 1]]), { c: GR }); for (const [x, y, h, l] of [[-700, -120, 190, -40], [560, -190, 210, 46], [860, -100, 170, 30]] as const) paperPalm(g, x, y, h, l); }); layer(1900, 230, -1.6, 0, g => form(g, sp([[-900, 0, 1], [-600, -80], [-200, -120], [260, -104], [620, -70], [900, 0, 1]]), { c: ['#fbe0b4', '#f3cda6', '#c89a6c'] })); { const b = (ART.places[8] || ART.places[7])!, m = cardboard(b, b.w, b.h, b.ox, b.oy, { d: .1 }); m.inner.scale.setScalar(1.5); m.inner.position.multiplyScalar(1.5); m.position.set(-3.2, .7, -.9); I.add(m); } I.position.set(-7, 0, -21); K3.add(I); return K3;
}
