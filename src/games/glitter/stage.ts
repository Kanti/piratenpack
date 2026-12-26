// The island of the parrots. It opens like a pop-up book, some hundred parrots land on it, and the aunt of Krakeel sits in her nest and wants all colours.
import * as THREE from 'three';
import { tallOf } from '../../stage/crew.ts';
import { INK, TAU, ell, form, keepTones as keep, lerp, paperPalm, reseed, rr, sat, sp, type G2, type Point, type Tones } from '../../stage/paintbox.js';
import { drawing, lambert, palmPiece, piece, textureOf, toColor, type Card } from '../../stage/cardboard.ts';
import { DAWN } from '../../stage/harbor.ts';
import { ease, easeMore } from '../../stage/path.ts';
import { photos } from '../../stage/photos.ts';
import { buildOpenSea, buildSky, h1, spring } from '../../stage/reef.ts';
import { DECK, buildShip } from '../../stage/ship.ts';
import { ShowStage, rows, type Kit, type Perch, type Place, type Pose } from '../../stage/show-stage.ts';
import type { Mood as Music } from '../../stage/sound.ts';
import { TINTS, type TintName } from './colors.ts';
import type { Find } from './rules.ts';

const cut = (g: G2, P: readonly (readonly number[])[], c: Tones, ink = 5) => form(g, sp(P as readonly Point[]), { c, ink, n: 14 });
const LEAF = keep('#9ccc6a', '#6aa84e', '#2f5a3c'), DEEP = keep('#6fae62', '#458a52', '#254a3c'), SAND: Tones = ['#fbe6b0', '#ffd98a', '#c89468'], WOOD: Tones = ['#dcae80', '#b98258', '#7e4732'], TWIG: Tones = ['#c08a5e', '#8a5a3c', '#4a2e30'], PAPER: Tones = ['#fffdf2', '#f3dfb4', '#b98a5c'], RED: Tones = ['#ef7a5a', '#d8503c', '#7c2c44'];
const TINT = Object.fromEntries((Object.keys(TINTS) as TintName[]).map(t => { const c = new THREE.Color(TINTS[t].css), light = `#${c.clone().lerp(new THREE.Color('#ffffff'), .35).getHexString()}`, dark = `#${c.clone().multiplyScalar(.55).getHexString()}`; return [t, keep(light, TINTS[t].css, dark)]; })) as Record<TintName, Tones>;
const SEA = -1.3, NEST = { x: 5.4, y: 2.15, z: -1.5 }, SHIP = { x: -16.5, z: -7 }, BIRDS = 170;

/** What a practice pirate has found: a sock, a banana, a frog, a teapot, a carrot, a pig */
const THINGS: Record<TintName, (g: G2) => void> = {
  red: g => { cut(g, [[-26, -62, 1], [22, -62, 1], [24, 6], [58, 30], [50, 58], [-6, 56], [-28, 24]], TINT.red); g.fillStyle = '#fffdf2'; g.fillRect(-26, -46, 50, 12); g.fillRect(-26, -24, 50, 12); },
  yellow: g => cut(g, [[-52, -40], [-38, -48, 1], [-26, 2], [16, 26], [56, 14, 1], [60, 28, 1], [18, 58], [-34, 38]], TINT.yellow),
  green: g => { cut(g, [[-56, 20], [-44, -20], [0, -34], [44, -20], [56, 20], [34, 48], [-34, 48]], TINT.green); for (const x of [-26, 26]) { form(g, ell(x, -36, 17, 17), { c: TINT.green, ink: 4, n: 2 }); g.fillStyle = '#fffdf2'; g.beginPath(); g.arc(x, -36, 11, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(x + 2, -35, 5, 0, TAU); g.fill(); } g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(0, 6, 26, .3, Math.PI - .3); g.stroke(); },
  blue: g => { cut(g, [[34, -10], [70, -34, 1], [74, -22, 1], [40, 24]], TINT.blue, 4); g.strokeStyle = TINT.blue[2]; g.lineWidth = 11; g.beginPath(); g.arc(-44, 8, 20, 1, 5.2); g.stroke(); cut(g, [[-44, 8], [-30, -28], [30, -28], [44, 8], [28, 48], [-28, 48]], TINT.blue); cut(g, [[-22, -28], [0, -44], [22, -28]], TINT.blue, 4); form(g, ell(0, -48, 7, 7), { c: PAPER, ink: 3, n: 1 }); },
  orange: g => { for (const a of [-.5, 0, .5]) cut(g, [[-6, -28], [Math.sin(a) * 40 - 7, -66], [Math.sin(a) * 40 + 9, -64], [8, -28]], LEAF, 3); cut(g, [[-26, -30], [0, -38], [26, -30], [18, 14], [2, 64, 1], [-16, 14]], TINT.orange); g.strokeStyle = TINT.orange[2]; g.lineWidth = 4; for (const [x, y] of [[-14, -10], [4, 6], [-6, 24]] as const) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16, y + 2); g.stroke(); } },
  pink: g => { cut(g, [[-52, 4], [-34, -34], [28, -36], [54, 0], [36, 40], [-34, 40]], TINT.pink); for (const x of [-30, 22]) cut(g, [[x - 10, -30], [x - 6, -56, 1], [x + 16, -34]], TINT.pink, 4); cut(g, ell(18, 6, 20, 15), TINT.pink, 4); g.fillStyle = INK; for (const [x, y, r] of [[12, 6, 3.5], [24, 6, 3.5], [-6, -12, 5], [34, -14, 5]] as const) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } },
};
/** One parrot, seen from the side, and it looks to the right. fly: 0 sits, 1 has its wings up, 2 has them down */
const parrot = (g: G2, c: Tones, w: Tones, fly: number): void => {
  cut(g, [[-8, 8], [-34, 46, 1], [-22, 52, 1], [8, 18]], w, 3); if (fly === 1) cut(g, [[-4, -14], [-34, -62, 1], [-10, -58, 1], [2, -70, 1], [16, -14]], w, 3); cut(g, [[-14, 14], [-16, -16], [4, -34], [22, -20], [18, 10], [0, 24]], c, 4); cut(g, [[20, -30, 1], [40, -20], [30, -4, 1], [18, -12, 1]], PAPER, 3); cut(g, fly === 0 ? [[-14, -10], [6, -12], [4, 16], [-12, 32, 1]] : fly === 2 ? [[-8, -12], [16, -10], [4, 36, 1], [-10, 26, 1], [-24, 40, 1]] : [[-8, -10], [12, -12], [6, 4]], w, 3); g.fillStyle = '#fffdf2'; g.beginPath(); g.arc(12, -20, 6.5, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(14, -20, 3.4, 0, TAU); g.fill();
};
const FEATHERS: [Tones, Tones][] = [[TINT.red, TINT.blue], [TINT.green, TINT.yellow], [TINT.yellow, TINT.orange], [TINT.blue, TINT.pink], [TINT.pink, TINT.green]];
const nestBack = (g: G2): void => { reseed(7); cut(g, [[-250, 20], [-262, -50], [-150, -86], [0, -96], [150, -86], [262, -50], [250, 20]], ['#8a5a3c', '#6a4038', '#3a2430']); };
const nestFront = (g: G2): void => {
  cut(g, [[-268, -78], [-130, -48], [0, -40], [130, -48], [268, -78], [246, 30], [170, 98], [0, 122], [-170, 98], [-246, 30]], TWIG); reseed(14); g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const a = rr(-1, 1), x = a * 236, y = rr(-26 - a * a * 34, 92 - a * a * 66), l = rr(40, 100), t = rr(-.32, .32); g.strokeStyle = ['#dcae80', '#a8704a', '#5a3440', '#c08a5e'][Math.floor(rr(0, 4))]!; g.lineWidth = rr(6, 10); g.beginPath(); g.moveTo(x - l / 2, y - t * l); g.quadraticCurveTo(x, y + rr(-8, 8), x + l / 2, y + t * l); g.stroke(); }
  for (const [x, y, t] of [[-196, -46, -.5], [204, -40, .5], [-90, 100, .4], [120, 96, -.3]] as const) { g.save(); g.translate(x, y); g.rotate(t); cut(g, [[-6, 0], [-30, -34], [0, -58, 1], [18, -20]], LEAF, 3); g.restore(); }
};
/** All that shines: it comes up in the nest while the time goes by. */
const heap = (g: G2): void => {
  cut(g, [[-120, 44], [-226, 6], [-222, -18], [-150, -58], [-60, -96], [30, -106], [120, -74], [214, -20], [226, 4], [120, 46], [0, 58]], ['#ffe9a8', '#f6b84e', '#b07838']); reseed(31); const all = Object.values(TINT); for (let i = 0; i < 170; i++) { const x = rr(-206, 206), top = -96 + x * x * .0018, y = rr(top + 14, 50 - x * x * .0011), r = rr(7, 17), c = all[i % 6]!, a = rr(0, 3); if (i % 5 === 0) { form(g, ell(x, y, r, r), { c: ['#fff5bc', '#ffd670', '#c98a3a'], ink: 3, n: 2 }); continue; } g.save(); g.translate(x, y); g.rotate(a); cut(g, i % 3 ? [[-r, -r * .7, 1], [r, -r * .7, 1], [r, r * .7, 1], [-r, r * .7, 1]] : [[0, -r * 1.2, 1], [r, 0, 1], [0, r * 1.2, 1], [-r, 0, 1]], c, 3); g.restore(); }
};
/** The green mountain behind the beach. The birds sit on its edge. */
const RIDGE: [number, number][] = [[-1300, -60], [-1120, -300], [-860, -360], [-640, -560], [-380, -470], [-120, -650], [140, -540], [420, -720], [700, -520], [960, -430], [1180, -210], [1300, -60]];
const ridgeAt = (x: number): number => { const X = x * 100, i = Math.max(0, RIDGE.findIndex((q, k) => X < (RIDGE[k + 1]?.[0] ?? Infinity))), a = RIDGE[i]!, b = RIDGE[i + 1] ?? a; return -lerp(a[1], b[1], sat((X - a[0]) / (b[0] - a[0] || 1))) / 100; };
const mountain = (g: G2): void => { cut(g, [[-1360, 40, 1], ...RIDGE, [1360, 40, 1]], DEEP, 7); reseed(3); for (let i = 0; i < 60; i++) { const x = rr(-1150, 1150), y = rr(-ridgeAt(x / 100) * 100 + 70, -20), r = rr(26, 60); g.strokeStyle = i % 2 ? '#6fae62' : '#38744a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } };
const bush = (seed: number, c: Tones) => (g: G2): void => { reseed(seed); const P: number[][] = [[-430, 30, 1]]; for (let i = 0; i <= 14; i++) { const x = -420 + i * 60; P.push([x, -rr(90, 190) * (1 - Math.pow(Math.abs(x) / 520, 3)) - (i % 2) * 34]); } cut(g, [...P, [430, 30, 1]], c); for (let i = 0; i < 7; i++) { const x = rr(-330, 330), y = rr(-100, -30); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; form(g, ell(x + Math.cos(a) * 13, y + Math.sin(a) * 13, 10, 10), { c: seed % 2 ? TINT.pink : TINT.orange, ink: 2, n: 1 }); } form(g, ell(x, y, 7, 7), { c: TINT.yellow, ink: 2, n: 1 }); } };
const stump = (g: G2): void => { cut(g, [[-190, 0, 1], [-150, -90], [-140, -236, 1], [140, -236, 1], [152, -90], [196, 0, 1], [70, -20], [0, 0], [-80, -18]], WOOD); reseed(6); g.strokeStyle = 'rgba(94,52,64,.5)'; g.lineWidth = 7; for (let i = 0; i < 9; i++) { const x = -116 + i * 29; g.beginPath(); g.moveTo(x, -220); g.quadraticCurveTo(x + rr(-10, 10), -120, x * 1.15, -34); g.stroke(); } cut(g, [[-30, -110], [0, -136], [30, -110], [26, -70], [-26, -70]], ['#5a3440', '#3a2440', '#1b1836'], 4); };
/** The way to the rock. The stage draws the red line on it. */
const WAY: [number, number][] = [[-210, 96], [-150, 60], [-86, 78], [-30, 40], [-20, -16], [40, -40], [96, -16], [150, -56], [196, -96]];
const chart = (g: G2): void => {
  cut(g, [[-290, -180, 1], [-150, -188], [0, -176], [160, -190], [292, -178, 1], [284, 0], [294, 176, 1], [120, 186], [-60, 178], [-292, 188, 1], [-284, 20]], PAPER); g.strokeStyle = 'rgba(63,130,168,.5)'; g.lineWidth = 5; for (const [x, y] of [[-180, -90], [70, 110], [170, 60], [-60, -110]] as const) { g.beginPath(); g.moveTo(x - 34, y); g.quadraticCurveTo(x - 17, y - 16, x, y); g.quadraticCurveTo(x + 17, y + 16, x + 34, y); g.stroke(); }
  cut(g, [[-262, 126], [-236, 92], [-196, 100], [-176, 128], [-212, 146]], LEAF, 4); g.save(); g.translate(-222, 108); g.scale(.3, .3); paperPalm(g, 0, 0, 190, 20); g.restore(); g.strokeStyle = '#3f82a8'; g.lineWidth = 7; g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * .42, r = i * 1.05; g.lineTo(38 + Math.cos(a) * r, 30 + Math.sin(a) * r * .7); } g.stroke();
  form(g, ell(214, -130, 26, 26), { c: ['#ffe9a8', '#ffd670', '#e8693f'], ink: 4, n: 3 }); cut(g, [[166, -70, 1], [180, -132], [214, -152], [250, -126], [262, -70, 1]], ['#a89cc0', '#7a7298', '#3a3460']); cut(g, [[186, -98], [214, -118], [242, -98], [214, -82]], ['#d8f0b0', '#8fb84a', '#3f6a34'], 4); g.fillStyle = INK; g.beginPath(); g.ellipse(214, -100, 6, 13, 0, 0, TAU); g.fill();
};

interface Medal { card: THREE.Mesh<THREE.CircleGeometry, THREE.MeshLambertMaterial>; find: Find; at: number; order: number }
interface Popup { m: THREE.Object3D; at: number }
export class GlitterStage extends ShowStage {
  private sea = buildOpenSea(DAWN); private skyModel = buildSky(DAWN); private shipModel = buildShip(); private pages: Popup[] = []; private heap: Card; private front: Card; private fill = 0; private birds: THREE.InstancedMesh[][]; private homes: { x: number; y: number; z: number; turn: number }[] = []; private sparks: THREE.InstancedMesh; private rings: THREE.InstancedMesh; private dots: THREE.InstancedMesh; private medals = new Map<string, Medal>(); private disc = new THREE.CircleGeometry(.66, 30); private carriers: Card[][]; private chart: Card; private dashes: THREE.InstancedMesh; private thread: THREE.Mesh;
  constructor(kit: Kit) {
    super(kit); const sc = this.scene, put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number, into: THREE.Object3D = sc): T => { m.position.set(x, y, z); into.add(m); return m; }; sc.fog = new THREE.Fog(toColor('#f0c090'), 60, 190); this.sky = toColor('#8c7ca0'); this.sunFrom.set(-9, 24, 24);
    this.amb.color.set('#fff2e4'); this.amb.groundColor.set('#8a8aa0'); this.amb.intensity = 2.0; this.sun.color.set('#ffe8c0'); this.sun.intensity = 2.1; this.sea.position.y = SEA; this.skyModel.position.y = SEA - 4; sc.add(this.sea, this.skyModel); put(this.shipModel, SHIP.x, SEA + .16, SHIP.z).scale.setScalar(1.05);
    // The page: sand, like a sheet of paper on the water
    { const c = drawing(1500, 700, g => { g.translate(750, 350); cut(g, [[-700, 30], [-620, -190], [-330, -300], [60, -320], [440, -280], [690, -110], [716, 90], [520, 260], [160, 316], [-260, 300], [-590, 210]], SAND, 8); reseed(9); g.fillStyle = 'rgba(176,120,56,.35)'; for (let i = 0; i < 150; i++) { g.beginPath(); g.arc(rr(-600, 600), rr(-240, 240), rr(2, 6), 0, TAU); g.fill(); } }, 1), m = put(new THREE.Mesh(new THREE.PlaneGeometry(33, 15.4), lambert({ map: textureOf(c), alphaTest: .5 })), 1.5, 0, -.8); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; const under = put(m.clone(), 1.5, -.35, -.8); under.scale.setScalar(1.035); under.material = lambert({ map: m.material.map, alphaTest: .5, color: toColor('#c89468') }); }
    // Each part lies flat on the page, and then it stands up.
    const page = (m: THREE.Object3D, x: number, y: number, z: number, at: number): void => { const G = put(new THREE.Group(), x, y, z); G.add(m); this.pages.push({ m: G, at }); };
    page(piece(2780, 860, 1390, 790, mountain, { d: .3, k: .7 }), 2, 0, -8.6, .1); page(piece(920, 300, 460, 250, bush(4, LEAF), { d: .2, k: 1 }), -6.6, 0, -5.4, .55); page(piece(920, 300, 460, 250, bush(9, DEEP), { d: .2, k: 1 }), 11.4, 0, -4.8, .7); page(piece(920, 300, 460, 250, bush(12, LEAF), { d: .2, k: 1 }), 1.6, 0, -6.4, .4);
    for (const [x, z, h, lean, at] of [[-10.6, -3.6, 520, 60, .8], [-3.6, -4.8, 640, -50, .95], [1.2, -4.2, 560, 40, 1.05], [12.2, -3.2, 600, -70, 1.15], [15.2, -1.2, 460, 60, 1.3]] as const) page(palmPiece(h, lean, { d: .2, k: .9 }), x, 0, z, at);
    const N = put(new THREE.Group(), NEST.x, 0, NEST.z); this.pages.push({ m: N, at: 1.45 }); put(piece(420, 260, 210, 245, stump, { d: .9 }), 0, 0, -.1, N); put(piece(600, 150, 300, 110, nestBack, { d: .2 }), 0, NEST.y + .5, -.75, N); this.heap = put(piece(480, 310, 240, 110, heap, { d: .3, glow: .22 }), 0, NEST.y, .05, N); this.front = put(piece(600, 260, 300, 100, nestFront, { d: .35 }), 0, NEST.y + .12, .55, N);
    this.add('aunt', 'aunt', 1.5);

    // The birds: two pictures while they fly and one while they sit, for each kind of feathers
    const flock = (size: number, n: number) => FEATHERS.map(([c, w]) => [0, 1, 2].map(k => { const card = piece(110, 150, 55, 80, g => parrot(g, c, w, k), { d: .02, n: 1, k: size }), m = new THREE.InstancedMesh(card.front.geometry, card.front.material, n); m.frustumCulled = false; m.count = 0; sc.add(m); return m; })); this.birds = flock(1.1, BIRDS);
    // Each bird has its own depth. Two of them in the same plane flicker.
    for (let i = 0; i < BIRDS; i++) { const a = h1(i + 1), b = h1(i * 3.7 + 9), kind = i % 10; let x: number, y: number, z: number; if (kind < 5) { x = -10 + a * 24; y = ridgeAt(x - 2) + .12; z = -8.4; } else if (kind < 7) { x = SHIP.x - 5 + a * 12; y = 1.35 + b * .1; z = SHIP.z + 2.0; } else if (kind < 9) { x = -11 + a * 26; y = .3; z = -3.4 + b * 1.2; } else { x = NEST.x + (a < .5 ? -1 : 1) * (2.2 + b * .5); y = NEST.y + 1.05; z = NEST.z + .5; } this.homes.push({ x, y, z: z + i * .618 % 1 * .6, turn: h1(i * 1.9) < .5 ? -1 : 1 }); }
    this.carriers = FEATHERS.map(([c, w]) => [1, 2].map(k => { const m = put(piece(110, 150, 55, 80, g => parrot(g, c, w, k), { d: .06, k: 3 }), 0, 0, 0); m.scale.setScalar(2.1); m.visible = false; return m; }));

    const star = drawing(60, 60, g => { g.translate(30, 30); g.fillStyle = '#fffdf2'; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 7 : 27, a = i / 8 * TAU; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }, 1.5); this.sparks = new THREE.InstancedMesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: textureOf(star), transparent: true, depthWrite: false }), 34);
    const flat = (r: number, color: string) => new THREE.InstancedMesh(new THREE.CircleGeometry(r, 18), new THREE.MeshBasicMaterial({ color: toColor(color) }), 64); this.rings = flat(.165, '#fbf0d6'); this.dots = flat(.118, '#ffffff'); for (const m of [this.sparks, this.rings, this.dots]) { m.frustumCulled = false; m.count = 0; sc.add(m); }
    this.chart = put(piece(600, 390, 300, 195, chart, { d: .06, k: 1.7 }), NEST.x, 5.4, 1.6); this.dashes = new THREE.InstancedMesh(new THREE.PlaneGeometry(.2, .07), new THREE.MeshBasicMaterial({ color: toColor('#d8503c') }), 40); this.dashes.frustumCulled = false; this.dashes.position.z = .03; this.chart.add(this.dashes);
    this.thread = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1, 5), new THREE.MeshBasicMaterial({ color: toColor('#fffdf2') })); sc.add(this.thread);
  }
  /** The aunt takes the colours out of the picture, and at the end they come back. */
  private faded = 0; private gone = false;
  protected override grey(): number { return ease(this.faded); }
  private get finds(): Find[] { return this.data.finds as Find[] ?? []; }
  private get crewWide(): number { return this.v.crew.length > 6 ? 10.4 : 9.4; }
  protected camera(beat: string): Pose {
    if (beat === 'sail' || beat === '') return { p: [-9, 7.2, 23], b: [-7.5, 2.4, -4], push: .08 }; if (beat === 'island') return { p: [-.5, 8.4, 24], b: [1.2, 3.0, -3.5], move: 1.5, push: .08 };
    if (beat === 'aunt') return { p: [3.6, 5.3, 9.6], b: [4.4, 4.5, -1.5], move: 0, push: .07 }; if (beat === 'shy') return { p: [1.2, 5.6, 7.0], b: [1.7, 5.15, 0], move: 0, push: .05 }; if (beat === 'wish') return { p: [3.4, 5.2, 12.2], b: [3.9, 4.2, -1.2], move: 0, push: .06 }; if (beat === 'pretty') return { p: [3.2, 4.7, 11.8], b: [3.6, 3.8, 0], move: 1.2, push: .06 };
    if (beat === 'asks') return { p: [3.6, 5.8, 12.4], b: [3.8, 5.2, -1], move: 1.1, push: .04 }; if (beat === 'full') return { p: [4.8, 5.4, 9.4], b: [5.2, 4.1, -1.5], move: .9, push: .05 }; if (beat === 'parade') return { p: [0, 5.4, 16.5], b: [0, 4.7, 0], move: 1.1, push: .02 }; if (beat === 'map') return { p: [3.7, 5.4, 13.2], b: [3.9, 4.7, 1.2], move: 1.3, push: .05 }; if (beat === 'off') return { p: [-10, 5.2, 17], b: [-10.5, 3.4, -5], move: 0, push: .03 };
    const far = this.v.crew.length > 6; return { p: [-.2, 5.4, far ? 17.8 : 16.6], b: [-.2, 3.4, -.6], move: 1.4, push: .03 };
  }
  protected place(i: number, n: number, id: string): Place {
    const w = this.w; if (this.is('', 'sail', 'island', 'off')) { const P = this.shipModel.localToWorld(AT.set(-.8 + (i - (n - 1) / 2) * Math.min(1.4, 7 / n), DECK, .55 + (i % 2) * .5)); return { x: P.x, y: P.y, z: P.z, jump: true, turn: this.is('off') ? -1 : 1, size: .84, cheer: this.is('island') && this.t > 1.8 && Math.sin(w * 2.4 + i * 1.7) > 0 }; }
    const L = rows(i, n, -4.6, 1.9, this.crewWide, 1.7, 1.9); if (this.is('pretty') && this.data.who === id) return { x: 2.3, z: 1.9, turn: 1, lean: Math.sin(w * 3) * .04 }; const glad = [...this.medals.values()].some(m => m.find.id === id && w - m.at < 1.1);
    // While somebody looks for the next colour, the figure on the TV looks around too.
    const done = this.finds.filter(f => f.id === id).length >= Number(this.data.count ?? 9); return { x: L.x, z: L.z, jump: this.is('aunt') && this.t < .1, turn: this.is('hunt') && !done ? (Math.sin(w * .9 + i * 2.1) > -.2 ? 1 : -1) : 1, cheer: glad || (this.is('hunt', 'parade', 'thanks') && (done || !this.is('hunt')) && Math.sin(w * 2.6 + i * 1.9) > .1), lean: this.is('hunt') && !done && !glad ? Math.sin(w * 2.6 + i) * .07 : 0, size: n > 6 ? 1.05 : 1.15 };
  }
  protected perch(): Perch {
    if (this.is('', 'sail', 'island')) { const P = this.shipModel.localToWorld(AT.set(2.6, 2.75, 2.35)); return { at: [P.x, P.y, P.z], turn: 1, size: 1.45 }; } if (this.is('off')) { const P = this.shipModel.localToWorld(AT.set(2.6, 2.75, 2.35)); return { at: [P.x, P.y, P.z], turn: -1, size: 1.45 }; }
    // He hangs on his thread, and everybody can see it.
    if (this.is('aunt', 'shy', 'wish')) { const a = Math.sin(this.w * 1.7) * (this.is('shy') ? .3 : .16); return { at: [1.75 + a, 3.9, .2], turn: this.is('shy') ? -1 : 1, size: 1.3 }; } if (this.is('full', 'asks', 'map')) return { at: [2.1, 3.2, -.2], fly: true, turn: 1, size: 1.25 };
    return { at: [1.55, 3.0, .4], turn: 1, size: 1.25, fly: true };
  }
  protected music(): Music { const left = this.left; return { speed: this.is('hunt') ? 15 : 10, race: this.is('hunt'), ending: -1, storm: 0, film: false, hurry: left !== null ? 1 - left : .1, wood: .1 }; }

  protected play(dt: number): void {
    { const gone = !!this.data.grey; if (gone !== this.gone) { this.gone = gone; if (gone) this.sound.whoosh(); else this.sound.win(); } this.faded = sat(this.faded + (gone ? dt / 1.5 : -dt / 1.2)); }
    const w = this.w, t = this.t, S = this.sound, X = this.cam.position.x, opened = !this.is('', 'sail'), off = this.is('off'); this.sea.move(w, this.cam.position.z); this.skyModel.position.x = X * .9; this.skyModel.clouds.forEach((m, i) => { m.position.x = (i ? 24 : -18) + Math.sin(w * (i ? .012 : .009) + i) * 14; });
    { const M = this.shipModel; M.wear(this.v.ship, this.v.show.patched); M.wave(w); M.position.set(SHIP.x + (this.is('', 'sail') ? -7 + Math.min(7, t * 1.5) : off ? 2.5 - t * .9 : 0), SEA + .16 + Math.sin(w * 1.1) * .07, SHIP.z + (off ? 1.5 : 0)); M.rotation.set(0, .08, Math.sin(w * .75) * .014); M.updateMatrixWorld(true); }
    // A pop-up book: each part comes up, one after the other, and it swings a little.
    for (const [i, q] of this.pages.entries()) { const k = this.is('island') ? spring(sat((t - q.at) / 1.1)) : opened ? 1 : 0; q.m.rotation.x = -(1 - k) * (Math.PI / 2 - .02); q.m.visible = k > .001 || !opened; if (this.is('island') && this.once(q.at + .28)) { S.pop(); if (i % 3 === 0) S.crash(.25); } q.m.rotation.z = Math.sin(w * .7 + i * 1.3) * .008; }

    const left = this.left, hunts = this.is('hunt'), after = this.is('full', 'parade', 'thanks', 'asks', 'map', 'off'), full = after ? (this.is('full') || (this.is('parade') && t < 1.5) ? 1.06 : .16) : hunts && left !== null ? 1 - left : .02; this.fill += (full - this.fill) * (1 - Math.exp(-dt * (after ? 2.4 : 1.2))); this.heap.position.y = NEST.y - .62 + this.fill * 1.25; this.heap.visible = opened;
    this.sparkle(opened); this.speaker('aunt', [NEST.x + .1, NEST.y + .5 + this.fill * .55, NEST.z - .45], { turn: this.is('map') ? -1 : -1, furious: this.is('aunt', 'pretty') || (hunts && this.speaks('aunt')), armsUp: (this.is('full') && !this.speaks('aunt')) || (this.is('aunt') && t < .7), hop: this.is('full') ? Math.abs(Math.sin(w * 6)) * .14 : 0 }); if (!opened) this.hide('aunt'); else if (this.is('island')) { const k = spring(sat((t - 1.9) / .8)); this.talkers.aunt!.G.scale.setScalar(Math.max(.001, 1.5 * k)); }
    { const P = this.parrot.G.position, on = this.is('aunt', 'shy', 'wish'); this.thread.visible = on; if (on) { this.thread.position.set(lerp(P.x, 1.75, .5), P.y + 6, P.z); this.thread.scale.y = 7; this.thread.rotation.z = (P.x - 1.75) / 7; } }
    this.moveBirds(opened); this.moveFinds(); this.drawDots(); this.parade(); this.drawWay();
  }
  private sparkle(opened: boolean): void { let n = 0; const w = this.w, top = this.heap.position.y; if (opened) for (let i = 0; i < 34; i++) { const a = h1(i + 3) * 2 - 1, u = (w * (.5 + h1(i) * .5) + h1(i * 7)) % 1, k = Math.sin(u * Math.PI); if (this.fill < .08 && !this.is('full')) break; D.position.set(NEST.x + a * 2.0, Math.max(NEST.y + .35, top + .95 - a * a * .9 + h1(Math.floor(w * .7 + h1(i * 7)) + i) * .3), NEST.z + .42); D.rotation.set(0, 0, u * 1.6); D.scale.setScalar(k * (.5 + h1(i * 5) * .8)); D.updateMatrix(); this.sparks.setMatrixAt(n++, D.matrix); } this.sparks.count = n; this.sparks.instanceMatrix.needsUpdate = true; }
  /** All birds come out of the trees, fly around the island, and land. In the hunt they always look what is new in the nest. */
  private moveBirds(opened: boolean): void {
    const w = this.w, t = this.t, count = this.birds.map(() => [0, 0, 0]); if (opened) for (const [i, H] of this.homes.entries()) {
      const a = h1(i + .5), b = h1(i * 2.3 + 4), up = this.is('island') ? ease((t - .5 - a * .9) / .5) : 1, land = this.is('island') ? 0 : this.is('aunt') ? easeMore((t - b * 1.8) / 1.3) : 1; if (up <= 0) continue; let away = 1 - land; const trip = (w * (.05 + a * .03) + b) % 1, wild = this.is('full') || (this.is('parade') && t < 1.4); if (land >= 1 && this.is('hunt', 'rules') && trip < .16) away = Math.sin(trip / .16 * Math.PI); if (wild) away = Math.max(away, .8 * Math.min(1, t * 2));
      const c = w * (1.1 + a * .7) + i * 2.4, R = 3.5 + b * 7.5, X = 2.5 + Math.cos(c) * R, Y = 4.2 + a * 5.2 + Math.sin(c * 1.7) * .8, Z = -3.5 + Math.sin(c) * 3.4 + i * .004, fly = away > .03, sits = Math.max(0, Math.sin(w * 3 + i * 1.7) - .9) * 2; D.position.set(lerp(H.x, X, away), lerp(H.y + sits, Y, away) - (1 - up) * 5, lerp(H.z, Z, away)); const turn = fly ? (Math.sin(c) > 0 ? -1 : 1) : H.turn; D.rotation.set(0, 0, fly ? Math.cos(c) * .15 : 0); D.scale.set(turn * (.78 + b * .3), .78 + b * .3, 1); D.updateMatrix(); const kind = i % 5, frame = fly ? (Math.sin(w * 17 + i * 2) > 0 ? 1 : 2) : 0; this.birds[kind]![frame]!.setMatrixAt(count[kind]![frame]!++, D.matrix);
    }
    this.birds.forEach((K, k) => K.forEach((m, f) => { m.count = count[k]![f]!; m.instanceMatrix.needsUpdate = true; }));
  }
  /** What somebody has found: a round piece of paper with the photo. It flies from the head into the nest. */
  private medal(f: Find, order: number): Medal {
    const c = document.createElement('canvas'); c.width = c.height = 176; const g = c.getContext('2d')! as unknown as G2, map = textureOf(c as Parameters<typeof textureOf>[0]), base = (paint: () => void) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 176, 176); g.fillStyle = '#fffdf2'; g.beginPath(); g.arc(88, 88, 87, 0, TAU); g.fill(); g.fillStyle = TINTS[f.tint].css; g.beginPath(); g.arc(88, 88, 79, 0, TAU); g.fill(); g.save(); g.beginPath(); g.arc(88, 88, 69, 0, TAU); g.clip(); g.fillStyle = '#fbf0d6'; g.fillRect(0, 0, 176, 176); paint(); g.restore(); map.needsUpdate = true; };
    base(() => { g.translate(88, 88); g.scale(.92, .92); g.lineCap = g.lineJoin = 'round'; THINGS[f.tint](g); }); const url = photos.get(f.key); if (url) { const i = new Image(); i.onload = () => base(() => g.drawImage(i, 14, 14, 148, 148)); i.src = url; }
    const card = new THREE.Mesh(this.disc, lambert({ map, alphaTest: .5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .25 })); card.castShadow = true; this.scene.add(card); return { card, find: f, at: this.w, order };
  }
  private moveFinds(): void {
    const w = this.w, L = this.finds; for (const [i, f] of L.entries()) if (!this.medals.has(f.key)) { const late = this.t > 2 && this.medals.size === 0 && L.length > 3; this.medals.set(f.key, { ...this.medal(f, i), at: late ? -9 : w }); if (!late) { this.jump(f.id); this.sound.pop(); } }
    const n = L.length; for (const m of this.medals.values()) {
      const u = (w - m.at) / 1.25, deep = n - 1 - m.order, C = m.card, a = this.actor(m.find.id), k = easeMore(u), side = (h1(m.order * 3 + 1) * 2 - 1) * 1.65, x = NEST.x + side, y = Math.max(NEST.y + .5, this.heap.position.y + 1.0 - side * side * .2 + h1(m.order + 8) * .3), z = NEST.z + .22 + (m.order % 9) * .025; C.visible = !this.is('parade', 'thanks', 'asks', 'map', 'off') && (u < 1 || deep < 14); if (!C.visible) continue;
      if (u < 1 && a) { const P = a.pirate.G.position; C.position.set(lerp(P.x, x, k), lerp(P.y + 3.4 * a.pirate.G.scale.y, y, k) + Math.sin(k * Math.PI) * 1.5, lerp(P.z + .4, z + .5, k)); C.scale.setScalar(ease(u / .16) * (1.15 + Math.sin(k * Math.PI) * .7) * (1 - k * .15)); C.rotation.z = (1 - k) * Math.sin(u * 14) * .3; } else { C.position.set(x, y, z); C.scale.setScalar(1); C.rotation.z = (h1(m.order) - .5) * .9; if (u - 1 < .03 && u >= 1 && w - m.at < 1.3) this.sound.coin(m.order); }
    }
  }
  /** Above each head: one dot for each colour. It is full when the colour is in the nest. */
  private drawDots(): void {
    let n = 0; const count = Number(this.data.count ?? 0), many = this.actors.size > 5, wide = many ? 3 : count, step = many ? .27 : .33, size = many ? .82 : 1; if (this.is('rules', 'hunt')) for (const a of this.actors.values()) { const L = this.finds.filter(f => f.id === a.id), G = a.pirate.G; for (let i = 0; i < count && n < 64; i++, n++) { const f = L[i], b = f ? this.w - (this.medals.get(f.key)?.at ?? -9) : 9, big = b < .4 ? 1 + Math.sin(b / .4 * Math.PI) * .8 : 1; const c = i % wide - (wide - 1) / 2; D.position.set(G.position.x + c * step, G.position.y + (tallOf(a.pirate.id) + .06) * G.scale.y - (many ? Math.floor(i / 3) * step - .12 : c * c * .025), G.position.z + .15); D.rotation.set(0, 0, 0); D.scale.setScalar(big * size); D.updateMatrix(); this.rings.setMatrixAt(n, D.matrix); D.position.z += .02; D.updateMatrix(); this.dots.setMatrixAt(n, D.matrix); this.dots.setColorAt(n, f ? COLOR.set(TINTS[f.tint].css) : COLOR.set('#8a7a8c')); } }
    this.rings.count = this.dots.count = n; this.rings.instanceMatrix.needsUpdate = this.dots.instanceMatrix.needsUpdate = true; if (this.dots.instanceColor) this.dots.instanceColor.needsUpdate = true;
  }
  /** The birds carry the finds past the camera, slowly, so that everybody can see them. */
  private parade(): void {
    const on = this.is('parade'), L = this.data.carried as Find[] | undefined ?? [], t = this.t; for (const K of this.carriers) for (const m of K) m.visible = false; if (!on) return; const free = this.carriers.map(() => true);
    for (const [i, f] of L.entries()) { const u = (t - 1.0 - i * .75) / 4.6, m = this.medals.get(f.key); if (u <= 0 || u >= 1 || !m) continue; const x = lerp(-13.5, 13.5, u), y = 5.9 + (i % 2 ? 1.15 : -1.5) + Math.sin(this.w * 2.4 + i) * .22, z = 4.5; m.card.visible = true; m.card.position.set(x, y - 1.35, z + .1); m.card.scale.setScalar(1.75); m.card.rotation.z = Math.sin(this.w * 3 + i) * .1; const kind = [0, 1, 2, 3, 4].map(q => (q + i) % 5).find(q => free[q]); if (kind === undefined) continue; free[kind] = false; const c = this.carriers[kind]![Math.sin(this.w * 15 + i) > 0 ? 0 : 1]!; c.visible = true; c.position.set(x, y + .55, z + .2); c.rotation.z = .1; }
  }
  private drawWay(): void {
    const on = this.is('map'), t = this.t, C = this.chart; C.visible = on; if (!on) return; const k = spring(sat(t / .8)); C.scale.set(1, Math.max(.01, k), 1); C.position.set(NEST.x - 3.6, 4.7, 2.0); C.rotation.z = Math.sin(this.w) * .015 - .03; if (this.once(.1)) this.sound.pop(); const n = Math.floor(sat((t - 1.0) / 3.6) * 40); let i = 0; for (; i < n; i++) { const p = i / 40 * (WAY.length - 1), a = Math.floor(p), q = WAY[a]!, r = WAY[a + 1]!, f = p - a; D.position.set(lerp(q[0], r[0], f) / 100, -lerp(q[1], r[1], f) / 100, 0); D.rotation.set(0, 0, -Math.atan2(r[1] - q[1], r[0] - q[0])); D.scale.setScalar(i % 2 ? 1 : .8); D.updateMatrix(); this.dashes.setMatrixAt(i, D.matrix); } this.dashes.count = i; this.dashes.instanceMatrix.needsUpdate = true;
  }
}
const AT = new THREE.Vector3(), D = new THREE.Object3D(), COLOR = new THREE.Color();
