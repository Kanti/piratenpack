// The reef: endless sea, sky with the storm behind it, rocks that fold up, sharks, rowing boats.
// Forward is -z. Q changes units of the game rules (1 unit = half a boat width × 2) to scene units.
import * as THREE from 'three';
import { BW, HZ, PALETTES, SEA, TAU, cloudsS, ell, form, lerp, mix, reseed, rng, rr, sat, skyS, smooth, sp, type FormOptions, type Palette, type Point, type Tones } from './paintbox.js';
import { Card, EDGE, cardboard, depthMaterial, drawing, flatColor, lambert, piece, textureOf, toColor } from './cardboard.ts';
import { cover } from './renderer.ts';
import { FAME, starOf } from './icons.ts';
import { surface } from './ship.ts';

export const Q = 1.7;
const ROW_GAP = 2.2, ROWS = 56;
/** Always the same "random" number for the same n */
export const h1 = (n: number): number => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export const spring = (k: number): number => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.cos(k * 7.2) * Math.pow(1 - k, 2.2);
export const REEF: Palette = { ...PALETTES[1]!.night!, sky: ['#3f82a8', '#5a94b4', '#7cbcc4', '#9ccfca', '#c4e2d6', '#e6ead2', '#fbf0d6'], orb: ['#fffdf2', '#fbf0d6', '#ffe9a8'], spot: '#fbf0d6', halo: '#fbf0d6', cl: [['#c4e2d6', '#7cbcc4', '#5a94b4'], ['#fbf0d6', '#c4e2d6', '#7cbcc4']], sea: SEA(['#9ccfca', '#5a94b4', '#3f82a8', '#28508a', '#1c2f5c'], ['#9ccfca', '#5a94b4', '#3f82a8', '#28508a', '#1c2f5c']), crest: '#fbf0d6', star: 0 };
export class OpenSea extends THREE.Group { move: (t: number, cameraZ: number) => void = () => { }; }
export function buildOpenSea(p: Palette): OpenSea {
  const M = new OpenSea(), C = p.sea.map(a => toColor(a[0]!)), crestColor = toColor(p.crest), geo = (j: number) => { const V: number[] = [], I: number[] = [], n = 300, L = 170; for (let i = 0; i <= n; i++) { const x = (i / n - .5) * L, f = ((x / 7.4 + j * .37) % 1 + 1) % 1, y = .24 * (1 - Math.cos(Math.pow(f, 1.6) * TAU)) + .12 * Math.sin(x * .27 + j * 2); V.push(x, y, 0, x, -4.6, 0); if (i < n) { const a = i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } const g = surface(V, I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); return g; }, PER = ROWS / 4 * 2, F = [0, 1, 2, 3].map(j => { const m = new THREE.InstancedMesh(geo(j), lambert({ side: THREE.DoubleSide }), PER); m.receiveShadow = true; m.frustumCulled = false; M.add(m); return m; });
  // Each strip has two layers: the water and its light edge behind it. The near strips come first, so the graphics card skips the hidden part of the far ones.
  const tilt = -.92, m4 = new THREE.Matrix4().makeRotationX(tilt), low = new THREE.Color(), high = new THREE.Color(), up = .13 * Math.cos(tilt) + .06 * Math.sin(tilt), back = .13 * Math.sin(tilt) - .06 * Math.cos(tilt);
  M.move = (t, cz) => {
    const j0 = Math.ceil((cz + 9) / ROW_GAP);
    for (let n = 0; n < ROWS; n++) {
      const j = j0 - n, f = F[((j % 4) + 4) % 4]!, i = (n >> 2) * 2, z = j * ROW_GAP, k = sat((cz + 9 - z) / (ROWS * ROW_GAP * .92)), q = Math.pow(1 - k, 1.25) * 3.99, a = Math.floor(q), x = Math.sin(t * .55 + j * 1.3) * 1.1, y = Math.sin(t * 1.15 + j * .8) * .13 - .16;
      low.copy(C[a]!).lerp(C[Math.min(4, a + 1)]!, q - a); high.copy(low).lerp(crestColor, .5); m4.setPosition(x, y, z); f.setMatrixAt(i, m4); f.setColorAt(i, low); m4.setPosition(x, y + up, z + back); f.setMatrixAt(i + 1, m4); f.setColorAt(i + 1, high);
    }
    for (const f of F) { f.instanceMatrix.needsUpdate = true; f.instanceColor!.needsUpdate = true; }
  }; M.move(0, 0); return M;
}
type Flat = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
export class Sky extends THREE.Group {
  clouds: Flat[] = []; lightning: Flat[] = [];
  declare stormWall: Flat;
  /** The colour above the painted sky. The camera sees it when it looks up. */
  declare top: THREE.Color;
  /** 0 is the grey morning, 1 is the storm. */
  darken: (k: number) => void = () => { };
}
export function buildSky(p: Palette): Sky {
  const H = new Sky(), s = .105, M: THREE.MeshBasicMaterial[] = [], flat = (c: HTMLCanvasElement, w: number, h: number, a?: 1): Flat => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: textureOf(c), transparent: !!a, alphaTest: a ? .02 : 0, fog: false, depthWrite: !a })); M.push(m.material); return m; }; const w = flat(skyS(p), BW * s, (HZ + 60) * s); w.position.set(0, (HZ - (HZ + 60) / 2) * s - 3.4, -118); H.add(w); const o = new THREE.Mesh(new THREE.PlaneGeometry(BW * s * 2, 240), new THREE.MeshBasicMaterial({ color: toColor(p.sky[0]!), fog: false })); M.push(o.material); H.top = o.material.color; o.position.set(0, HZ * s + 116, -118.4); H.add(o);
  // The camera looks up here between two places. Then the painted sky must go softly into the plain colour above it.
  { const g = drawing(8, 128, q => { const G = q.createLinearGradient(0, 0, 0, 128); for (let i = 0; i <= 12; i++) G.addColorStop(i ? .26 + i / 12 * .74 : 0, `rgba(255,255,255,${1 - (i / 12) ** 2.2})`); G.addColorStop(.26, 'rgba(255,255,255,1)'); q.fillStyle = G; q.fillRect(0, 0, 8, 128); }, 1), soft = new THREE.Mesh(new THREE.PlaneGeometry(BW * s * 2, 60), new THREE.MeshBasicMaterial({ map: textureOf(g), transparent: true, depthWrite: false, fog: false, opacity: 0 })); soft.position.set(0, HZ * s - 20, -117); soft.onBeforeRender = () => { soft.material.opacity = Math.min(1, cover.up * 2.4); soft.material.color.copy(o.material.color); }; H.add(soft); }
  for (const x of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 160), M[1]!); m.position.set(x * (BW * s / 2 + 59), 40, -118.6); H.add(m); }
  // The clouds are behind the last wave, so no wave cuts them.
  H.clouds = cloudsS(p).map((c, i) => { const m = flat(c, BW * .092, 600 * .092, 1); m.position.set(i ? 24 : -18, 13 - i * 3, -116 + i); m.scale.setScalar(1.06); H.add(m); return m; });
  // Storm wall: moves into the picture from the top at the end
  const g = drawing(1500, 520, q => { reseed(17); for (const [y, c, n] of [[250, ['#4a4468', '#2c2140', '#1b1836'], 9], [330, ['#2c2140', '#1b1836', '#141028'], 7]] as const) { const P: number[][] = [[-40, -40, 1], [1540, -40, 1], [1540, y - 60, 1]]; for (let i = n; i >= 0; i--) { const x = i / n * 1500; P.push([x + 60, y - 30 + rr(-26, 26)], [x, y + rr(20, 90)], [x - 60, y - 20 + rr(-20, 20)]); } P.push([-40, y - 60, 1]); form(q, sp(P), { c }); } }, .9); H.stormWall = flat(g, 330, 72, 1); H.stormWall.renderOrder = 1; H.stormWall.position.set(0, 90, -100); H.stormWall.visible = false; H.add(H.stormWall);
  H.lightning = [0, 1].map(k => { const c = drawing(220, 520, q => { reseed(31 + k * 5); const L: [number, number][] = []; let x = 110, y = 6; while (y < 500) { L.push([x, y]); x = Math.max(34, Math.min(186, x + (L.length % 2 ? 1 : -1) * rr(14, 62))); y += rr(56, 92); } L.push([x, 512]); const n = L.length, b = (i: number) => 15 * (1 - i / n) + 1.5; form(q, sp([...L.map((p, i) => [p[0] - b(i), p[1], 1]), ...L.map((p, i) => [p[0] + b(i), p[1], 1]).reverse()]), { raw: 1, c: ['#fff5bc', '#fff5bc', '#ffd670'] }); }, 1), m = flat(c, 17, 42, 1); M.pop(); m.position.set(k ? -26 : 33, 19, -97 + k); m.visible = false; m.renderOrder = 2; H.add(m); return m; }); H.darken = k => { for (const m of M) if (m !== H.stormWall.material && m !== M[1]) m.color.setRGB(lerp(1, .17, k), lerp(1, .17, k), lerp(1, .33, k)); M[1]!.color.copy(toColor(p.sky[0]!)).lerp(toColor('#141028'), k * .85); H.stormWall.position.y = lerp(92, 27, k); H.stormWall.visible = k > .1; H.stormWall.material.opacity = sat((k - .1) / .3); }; return H;
}
// ---------------------------------------------------------------- Rocks
const ROCK_COLORS: Tones[] = [['#8a7a9a', '#5a4a78', '#2c2140'], ['#6a6a88', '#4a4468', '#1b1836'], ['#7c5a8a', '#4a2648', '#2c2140']];
function rockPicture(i: number) { return drawing(260, 330, g => { reseed(60 + i * 7); g.translate(130, 300); const n = 3 + i % 3, P: number[][] = [[-112, 6, 1]]; for (let k = 0; k < n; k++) { const x = lerp(-92, 92, (k + .5) / n), h = (150 + 110 * Math.sin((k + .6) / n * Math.PI)) * rr(.72, 1.08); P.push([x - 26, -h * .62 + rr(-10, 10), 1], [x + rr(-8, 8), -h, 1], [x + 20, -h * .70, 1]); if (k < n - 1) P.push([x + 92 / n, -h * .42, 1]); } P.push([112, 6, 1]); const c = ROCK_COLORS[i % 3]!; form(g, sp(P), { c, in: q => { for (let k = 0; k < 5; k++) { const x = rr(-80, 70), y = -rr(20, 170); form(q, sp([[x, y, 1], [x + rr(18, 40), y + rr(20, 46), 1], [x + rr(-6, 14), y + rr(50, 100), 1], [x - rr(8, 20), y + rr(16, 40), 1]]), { c: [c[0], mix(c[0], c[1], .5), c[1]] }); } } }); const S: number[][] = [[-124, 14, 1]]; for (let k = 0; k <= 8; k++) S.push([-118 + k * 29.5, k % 2 ? -4 : -24]); S.push([124, 14, 1]); form(g, sp(S), { raw: 1, c: ['#fbf0d6', '#fbf0d6', '#c4e2d6'] }); }, 1.1); }
interface RockPaper { front: THREE.Material; edge: THREE.Material; depth: THREE.MeshDepthMaterial }
let rockPapers: RockPaper[] | null = null;
const rockPaper = (i: number): RockPaper => (rockPapers ??= Array.from({ length: 6 }, (_, k) => { const map = textureOf(rockPicture(k)); return { front: lambert({ map, alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide }), edge: flatColor(map, EDGE), depth: depthMaterial(map) }; }))[i % 6]!;
// Cheap cardboard for rocks: one mesh holds all edge layers.
const ROCK_W = 2.6, ROCK_H = 3.3, ROCK_D = .22, ROCK_LAYERS = 4;
let rockShape: [THREE.BufferGeometry, THREE.BufferGeometry] | null = null;
function rockGeometry(): [THREE.BufferGeometry, THREE.BufferGeometry] {
  if (rockShape) return rockShape; const w = ROCK_W, h = ROCK_H, front = new THREE.PlaneGeometry(w, h); front.translate(0, h / 2 - .3, 0);
  const V: number[] = [], U: number[] = [], N: number[] = [], I: number[] = []; for (let k = 1; k <= ROCK_LAYERS; k++) { const z = -ROCK_D * k / ROCK_LAYERS, o = V.length / 3; V.push(-w / 2, -.3, z, w / 2, -.3, z, w / 2, h - .3, z, -w / 2, h - .3, z); U.push(0, 0, 1, 0, 1, 1, 0, 1); for (let q = 0; q < 4; q++) N.push(0, 0, 1); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const edge = surface(V, I, U); edge.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return rockShape = [front, edge];
}
function rockCard(i: number): THREE.Group { const f = rockPaper(i), [g, e] = rockGeometry(), G = new THREE.Group(), a = new THREE.Mesh(g, f.front), b = new THREE.Mesh(e, f.edge); a.castShadow = a.receiveShadow = b.receiveShadow = true; a.customDepthMaterial = f.depth; G.add(a, b); return G; }
/** A rock made of two cards. */
export class Rock extends THREE.Group {
  private fold = new THREE.Group();
  constructor(private i: number) { super(); this.add(this.fold); for (const [dz, s, dx, v] of [[-.42, 1.14, .16, i + 3], [0, 1, 0, i]] as const) { const m = rockCard(v); m.position.set(dx, 0, dz); m.scale.setScalar(s); this.fold.add(m); } }
  /** fold 0 is flat on the water, fold 1 stands. */
  pose(x: number, y: number, z: number, r: number, fold: number): void { this.position.set(x, y, z); this.scale.set(r / 1.12 * (this.i % 2 ? -1 : 1), r / 1.12 * lerp(.85, 1.15, h1(this.i)), Math.min(1.5, r / 1.12)); this.fold.rotation.x = (1 - fold) * -1.5; this.visible = fold > .01; }
}
// ---------------------------------------------------------------- The coast on both sides of the strait
/** Width of one piece, and the distance to the next one behind it */
export const COAST_W = 40, COAST_STEP = 10;
/** The side to the water is on the left of the picture. n: number of pieces, one for the left coast and one for the right coast by turns */
export function buildCoast(n: number): THREE.Mesh[] {
  const LAND: Tones[] = [['#6a6a88', '#5a4a78', '#2c2140'], ['#7c5a8a', '#4a3a68', '#2c2140'], ['#6a7a98', '#4a5a80', '#28305a']];
  const papers = LAND.map((c, i) => { const map = textureOf(drawing(COAST_W * 25, 260, g => {
    reseed(140 + i * 9); const W = COAST_W * 25; g.scale(1, 1); g.translate(0, 252); const P: number[][] = [[4, 6, 1], [16, -40, 1]]; let y = 70; for (let x = 40; x < W;) { y = Math.max(80, Math.min(232, y + rr(-34, 62) * (x < 260 ? 1 : .6))); P.push([x, -y, 1], [x + rr(14, 34), -y - rr(4, 18), 1], [x + rr(44, 60), -y + rr(18, 44), 1]); x += rr(62, 110); } P.push([W, -190, 1], [W, 6, 1]);
    form(g, sp(P), { c, n: 260, in: q => { for (let k = 0; k < 16; k++) { const x = rr(20, W - 60), h = rr(40, 130), b = rr(20, 90); form(q, sp([[x, -b - h, 1], [x + rr(22, 46), -b - h * .6, 1], [x + rr(4, 26), -b, 1], [x - rr(10, 26), -b - h * .4, 1]]), { c: [c[0], mix(c[0], c[1], .5), c[1]], ink: 3 }); } } });
    const S: number[][] = [[-4, 8, 1]]; for (let k = 0; k * 26 <= W; k++) S.push([k * 26, k % 2 ? -6 : -20]); S.push([W + 4, 8, 1]); form(g, sp(S), { raw: 1, c: ['#fbf0d6', '#fbf0d6', '#c4e2d6'] });
  }, .9)); return { front: lambert({ map, alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide }), edge: flatColor(map, EDGE) }; });
  const shape = new THREE.PlaneGeometry(COAST_W, 10.4); shape.translate(0, 5.2, 0);
  return Array.from({ length: n }, (_, i) => { const p = papers[(i >> 1) % 3]!, m = new THREE.Mesh(shape, p.front), e = new THREE.Mesh(shape, p.edge); e.position.set(0, .12, -.16); m.add(e); return m; });
}
/** A shark that swims to the right: tail, back fin, eye and teeth out of the water. The water starts at y 0. */
export function buildShark(): Card {
  const SKIN: Tones = ['#8fa0b8', '#5f7394', '#2f4066'];
  return piece(330, 200, 165, 165, g => {
    form(g, sp([[-96, 4, 1], [-112, -34], [-146, -72, 1], [-104, -58], [-74, -10, 1]]), { c: SKIN }); form(g, sp([[34, -50, 1], [14, -104], [-34, -150, 1], [-28, -96], [-40, -44, 1]]), { c: SKIN });
    form(g, sp([[-108, 30, 1], [-84, -18], [-30, -50], [40, -68], [92, -66], [128, -46, 1], [104, -22, 1], [92, 30, 1]]), { c: SKIN, in: G => { G.fillStyle = 'rgba(251,240,214,.5)'; G.beginPath(); G.ellipse(20, 40, 130, 44, -.12, 0, TAU); G.fill(); } });
    form(g, sp([[126, -45, 1], [98, -34], [66, -22, 1], [84, 2], [112, 4, 1], [100, -18]]), { c: ['#7c2c44', '#7c2c44', '#45203a'] });
    g.fillStyle = '#fbf0d6'; for (let i = 0; i < 5; i++) { const x = 74 + i * 11, y = -26 - i * 4.4; g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 6, y - 4); g.lineTo(x + 3, y + 13); g.fill(); }
    g.strokeStyle = 'rgba(27,24,54,.6)'; g.lineWidth = 4; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(8 + i * 13, -40); g.quadraticCurveTo(i * 13, -28, 8 + i * 13, -14); g.stroke(); }
    form(g, ell(72, -48, 10, 10, 0, 14), { raw: 1, c: ['#fbf0d6', '#fbf0d6', '#fbf0d6'] }); g.fillStyle = '#1b1836'; g.beginPath(); g.arc(75, -46, 4.6, 0, TAU); g.fill(); g.lineWidth = 6; g.beginPath(); g.moveTo(58, -62); g.lineTo(84, -54); g.stroke();
    const S = [[-158, 26, 1]]; for (let k = 0; k <= 10; k++) S.push([-152 + k * 30, k % 2 ? 8 : -10]); S.push([156, 26, 1]); form(g, sp(S), { raw: 1, c: ['#fbf0d6', '#fbf0d6', '#c4e2d6'] });
  }, { d: .1, n: 2 });
}
// ---------------------------------------------------------------- Rowing boats: real hull, oars, cardboard pirate
const PLANKS = ['#a8704a', '#b98258'], LENGTH = 3.3, BEAM = .86;
interface Oar extends THREE.Group { side: number }
const BEFORE_SEA = -2;
/** Draws this model before the sea. A crew member in a boat needs it, or the lid of the boat hides the legs. */
export function beforeSea(o: THREE.Object3D): void { o.traverse(m => { m.renderOrder = BEFORE_SEA; }); }
export class Boat extends THREE.Group {
  hull = new THREE.Group();
  oars: Oar[] = [];
  /** Pieces that fly away in a crash */
  debris: Card[] = [];
  /** The three planks at the stern. Each hit breaks one, from the top to the bottom. */
  planks: Card[] = [];
  flag: Card | null = null;
}
/** One colour stays exactly like on the phone. Three tones become paper like everything else. */
export function buildBoat(color: string | Tones, seed: number): Boat {
  const G = new Boat(), R3 = G.hull, L = LENGTH, B = BEAM, H: FormOptions = typeof color === 'string' ? { raw: 1, c: [color, color, color] } : { c: color }, st = textureOf(drawing(330, 100, g => { reseed(seed + 97); g.fillStyle = '#a8704a'; g.fillRect(0, 0, 330, 100); for (let y = 0; y < 3; y++) { const c = PLANKS[y % 2]!; form(g, sp([[-8, 34 + y * 24, 1], [340, 34 + y * 24, 1], [340, 60 + y * 24, 1], [-8, 60 + y * 24, 1]]), { raw: 1, c: [c, c, c] }); } form(g, sp([[-8, -4, 1], [340, -4, 1], [340, 34, 1], [-8, 34, 1]]), H); }, 1.4));
  const br = (u: number) => B * (1 - Math.pow(sat((u - .45) / .55), 2.4)) * (.84 + .16 * smooth(0, .3, u)), oh = (u: number) => .74 + .34 * Math.pow(sat((u - .55) / .45), 2) + .06 * (1 - smooth(0, .25, u)), NX = 26, NY = 5;
  for (const s of [1, -1]) { const V: number[] = [], U: number[] = [], I: number[] = []; for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) { const u = i / NX, v = j / NY, w = br(u) * (.55 + .45 * Math.sin(v * Math.PI / 2)); V.push(s * w, lerp(-.25, oh(u), v), L * (.42 - u) - (v * .3) * Math.pow(u, 6)); U.push(u, v); } for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const a = i * (NY + 1) + j, b = a + NY + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const m = new THREE.Mesh(surface(V, I, U), lambert({ map: st, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; R3.add(m); const P: THREE.Vector3[] = []; for (let i = 0; i <= 24; i++) { const u = i / 24; P.push(new THREE.Vector3(s * br(u), oh(u) + .02, L * (.42 - u) - .3 * Math.pow(u, 6))); } const h = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 40, .055, 5), lambert({ color: 0xf3cda6 })); h.castShadow = true; R3.add(h); }
  // The stern board has the same outline as the end of the hull
  { const b = br(0) * 100, top = oh(0) * 100, side = Array.from({ length: 9 }, (_, i): [number, number, number] => { const v = i / 8; return [b * (.55 + .45 * Math.sin(v * Math.PI / 2)) + 2, -lerp(-25, top, v), i % 8 ? 0 : 1]; }), m = piece(b * 2 + 16, 150, b + 8, 110, g => { form(g, sp([...side, [0, -top - 9], ...side.map(([x, y, c]): [number, number, number] => [-x, y, c]).reverse()]), H); form(g, sp([[-b * .74, -top + 4, 1], [-b * .2, -top - 1], [b * .3, -top + 3], [b * .74, -top + 2, 1], [b * .62, 8, 1], [-b * .64, 6, 1]]), { raw: 1, c: ['#45203a', '#2c2140', '#1b1836'] }); }, { d: .1 }); m.position.set(0, 0, L * .42 + .03); R3.add(m);
    G.planks = [0, 1, 2].map(i => { const m = piece(190, 40, 95, 20, g => { reseed(seed * 3 + i + 50); const w = 84 - i * 4; form(g, sp([[-w, -11, 1], [w, -12, 1], [w - 2, 11, 1], [-w - 1, 12, 1]]), { c: ['#ffe9c8', '#f3cda6', '#dcae80'] }); g.fillStyle = '#7e4732'; for (const x of [-w + 11, w - 11]) { g.beginPath(); g.arc(x, 0, 3.4, 0, TAU); g.fill(); } }, { d: .08, n: 2 }); m.position.set(0, .60 - i * .255, L * .42 + .12); m.rotation.z = (h1(seed + i * 3) - .5) * .06; R3.add(m); return m; }); }
  { const f = new THREE.Mesh(new THREE.BoxGeometry(1.36, .05, 2.3), lambert({ color: 0x7e4732 })); f.position.set(0, .12, .1); f.receiveShadow = true; R3.add(f); const q = new THREE.Mesh(new THREE.BoxGeometry(1.5, .07, .34), lambert({ color: 0xdcae80 })); q.position.set(0, .5, .55); q.castShadow = q.receiveShadow = true; R3.add(q); }
  G.oars = [1, -1].map(s => { const O = Object.assign(new THREE.Group(), { side: s }), a = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, 2.5, 6), lambert({ color: 0xdcae80 })); a.rotation.z = Math.PI / 2; a.position.x = s * .8; a.castShadow = true; const bl = new THREE.Mesh(new THREE.BoxGeometry(.62, .05, .26), lambert({ color: 0xf3cda6 })); bl.position.x = s * 2.1; bl.castShadow = true; O.add(a, bl); O.position.set(s * .82, .84, .1); R3.add(O); return O; });
  // Nothing of the sea shows inside the boat: An invisible lid is drawn after the boat and before the water, and the water behind it is left out.
  { const V: number[] = [], I: number[] = []; for (let i = 0; i <= NX; i++) { const u = i / NX, x = br(u) * .99, y = oh(u) - .05, z = L * (.42 - u) - .3 * Math.pow(u, 6); V.push(x, y, z, -x, y, z); if (i < NX) { const a = i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } const lid = new THREE.Mesh(surface(V, I), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); G.add(R3); beforeSea(G); lid.renderOrder = BEFORE_SEA + 1; R3.add(lid); }
  G.debris = Array.from({ length: 6 }, (_, i) => { const m = piece(120, 40, 60, 20, g => { reseed(i + 4); form(g, sp([[-54, -11, 1], [40, -13, 1], [54, -4, 1], [46, 12, 1], [-48, 13, 1], [-56, 2, 1]]), i % 2 ? H : { c: ['#dcae80', '#b98258', '#7e4732'] }); }, { d: .07, n: 2 }); m.visible = false; G.add(m); return m; }); return G;
}
export const splashPicture = () => drawing(300, 260, g => { g.translate(150, 236); reseed(6); for (const [n, h, c] of [[7, 190, ['#c4e2d6', '#9ccfca', '#5a94b4']], [6, 130, ['#fffdf2', '#fbf0d6', '#c4e2d6']]] as const) { const P: number[][] = [[-130, 12, 1]]; for (let i = 0; i < n; i++) { const x = lerp(-104, 104, i / (n - 1)), q = h * (1 - Math.abs(x) / 180) * rr(.75, 1.1); P.push([x - 9, -q * .5], [x, -q], [x + 9, -q * .5]); if (i < n - 1) P.push([x + 104 / (n - 1), -q * .16]); } P.push([130, 12, 1]); form(g, sp(P), { raw: c[0] === '#fffdf2', c }); } }, 1.1);
export const coinPicture = () => drawing(70, 70, g => { g.translate(35, 35); form(g, ell(0, 0, 28, 28, 0, 24), { c: ['#fff5bc', '#ffd670', '#f6a54e'] }); form(g, ell(0, 0, 19, 19, 0, 20), { c: ['#ffe28a', '#f6b84e', '#b07838'] }); }, 1.6);
export const starPicture = () => drawing(70, 70, g => { g.translate(35, 37); form(g, sp(starOf(31)), { c: FAME, ink: 3, n: 14 }); }, 1.6);
export const starCards = (n: number): Card[] => { const c = starPicture(), map = textureOf(c); return Array.from({ length: n }, () => cardboard(c, 70, 70, 35, 35, { map, d: .08, n: 3, glow: .35, edge: '#1f74ac', back: '#64c4ee' })); };
/** A thick star that can turn in the air. face: with the picture of the star, side: its edge */
export function starMesh(size: number, many: number): THREE.InstancedMesh {
  const L = starOf(size * 31 / 35), shape = new THREE.Shape(L.map(q => new THREE.Vector2(q[0]!, -q[1]!))), geo = new THREE.ExtrudeGeometry(shape, { depth: size * .2, bevelEnabled: false }).translate(0, 0, -size * .1), at = geo.attributes.position!, uv = geo.attributes.uv!; for (let i = 0; i < at.count; i++) uv.setXY(i, .5 + at.getX(i) / size / 2, .5 + (at.getY(i) - size * 2 / 35) / size / 2);
  const m = new THREE.InstancedMesh(geo, [lambert({ map: textureOf(starPicture()), emissive: 0x64c4ee, emissiveIntensity: .35 }), lambert({ color: 0x3f82a8 })], many); m.frustumCulled = false; m.castShadow = true; m.count = 0; return m;
}
/** A flag on a pole at the stern */
export function hoistFlag(boat: Boat, text: string): void {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 2.8, 6), lambert({ color: 0xdcae80 })); p.position.set(.62, 1.95, LENGTH * .42 - .1); p.castShadow = true;
  const f = piece(150, 92, 8, 46, g => { form(g, sp([[6, -36, 1], [140, -36, 1], [118, 0, 1], [140, 36, 1], [6, 36, 1]]), { c: ['#fffdf2', '#fbf0d6', '#dcae80'] }); g.fillStyle = '#1b1836'; g.font = '600 58px "Barlow Semi Condensed"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 60, 2); }, { d: .05, n: 2, k: 2 }); f.position.set(.64, 2.95, LENGTH * .42 - .1);
  boat.hull.add(p, f); boat.flag = f;
}
/** Paper ribbon with the name of the player. It floats behind the stern, so it covers no figure. */
export function buildRibbon(name: string, color: string, maxWidth: number): Card {
  const H = 74, test = document.createElement('canvas').getContext('2d')!, font = (s: number) => `600 ${s}px "Barlow Semi Condensed"`; test.font = font(50);
  const w = Math.min(maxWidth * 100, Math.max(120, test.measureText(name).width + 66)), size = Math.min(50, 50 * (w - 62) / Math.max(1, test.measureText(name).width));
  return piece(w + 24, H + 24, w / 2 + 12, H / 2 + 12, g => {
    const x = w / 2, y = H / 2; form(g, sp([[-x, -y, 1], [x, -y, 1], [x - 17, 0, 1], [x, y, 1], [-x, y, 1], [-x + 17, 0, 1]]), { raw: 1, c: [color, color, color] });
    form(g, sp([[-x + 19, -y + 8, 1], [x - 19, -y + 8, 1], [x - 19, y - 8, 1], [-x + 19, y - 8, 1]]), { raw: 1, c: ['#fbf0d6', '#fbf0d6', '#fbf0d6'] });
    g.fillStyle = '#1b1836'; g.font = font(size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 0, 3);
  }, { d: .05, n: 2, k: 2 });
}
