// The market at the quay in the morning: the ship in the water, a stranger behind a barrel, and the stall of the trader who is afraid of noise.
import * as THREE from 'three';
import { INK, TAU, barrel, beam, ell, form, lerp, reseed, sat, smooth, sp, type G2, type Point, type Tones } from '../../stage/paintbox.js';
import { piece, toColor, type Card } from '../../stage/cardboard.ts';
import { DAWN, SEA_LEVEL, buildQuay, buildShore } from '../../stage/harbor.ts';
import { paintIcon } from '../../stage/icons.ts';
import { ease, easeMore, longOf, walk, type V3, type Way } from '../../stage/path.ts';
import { buildOpenSea, buildSky, h1 } from '../../stage/reef.ts';
import { buildShip } from '../../stage/ship.ts';
import { TRIP } from '../../shared/show.ts';
import { buildLeg, tripping } from '../../stage/trip.ts';
import { ShowStage, rows, type Kit, type Perch, type Place, type Pose } from '../../stage/show-stage.ts';
import type { Mood as Music } from '../../stage/sound.ts';
import { VOICES } from '../lines.ts';
import { GEAR } from '../show/night.ts';

const STALL = { x: 15.0, z: -1.3 }, SHIP = { x: 39.6, z: -6.4, size: 1.12 }, HIDES = { x: 48.0, z: 1.2 }, FISH = { x: 5.8, z: .9 }, TOOTH = 10.4;
/** Here somebody waits behind the fish to trip him up. */
const HIDDEN = 7.0;
/** The way of IronTooth to the stall. The crate with the fish is in the middle, so he goes around it. */
const COMES: Way = [[4.0, 2.5], [8.0, 2.5], [TOOTH, .9]], RUNS = 4.7;
const cut = (g: G2, P: readonly Point[], c: Tones, ink = 5) => form(g, sp(P), { c, ink, n: 16 });
const box = (x: number, y: number, w: number, h: number): Point[] => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];
const WOOD: Tones = ['#b98258', '#a8704a', '#5a3450'], SKIN: Tones = ['#f4ead2', '#d9c8a8', '#8a7a9a'], NIGHT: Tones = ['#3a3a5e', '#28284a', '#15132c'];

const LOOKS: Record<string, Pose> = {
  arrive: { p: [35.8, 5.4, 19.4], b: [38.4, 4.7, -4], push: .10 }, stranger: { p: [45.2, 3.7, 11.2], b: [45.7, 3.35, 0], move: 0, push: .06 }, chase: { p: [46.2, 4.0, 13.4], b: [47.4, 3.4, 0], move: 1.1 }, watch: { p: [46.6, 3.3, 8.6], b: [47.0, 2.9, 0], move: 1.4 }, ignore: { p: [42.6, 4.6, 15.2], b: [42.6, 4.2, 0], move: 1.4 },
  quay: { p: [39.2, 5.2, 17.4], b: [39.6, 4.5, -1], move: 1.4 }, thirst: { p: [38.2, 5.0, 17.8], b: [37.8, 4.2, -1], move: 1.4 },
  stall: { p: [17.8, 5.0, 17.4], b: [17.8, 3.9, -.5], move: 2.4 }, shout: { p: [17.4, 4.7, 16.2], b: [17.4, 3.8, -.5], push: .05 }, shadow: { p: [14.2, 4.4, 14.6], b: [14.0, 4.0, -.5], move: 1.6 }, ironTooth: { p: [12.4, 2.5, 12.4], b: [11.7, 3.5, 0], move: 0, push: .05 },
  takes: { p: [13.0, 3.8, 13.6], b: [12.7, 3.6, -.5], move: .8 }, mocks: { p: [15.4, 4.2, 15.6], b: [15.4, 3.8, 0], move: .9 }, tooth: { p: [9.0, 3.9, 13.8], b: [8.9, 3.5, 0], move: .8 }, leave: { p: [12.4, 5.2, 18], b: [11.0, 4.2, 0], move: 2.2 },
};

/** A coat with a high collar, a hat over the eyes, and nobody knows who is in it */
function stranger(g: G2, writes: boolean): void {
  for (const x of [-24, 22]) cut(g, [[x - 20, 0, 1], [x - 16, -34, 1], [x + 14, -34, 1], [x + 30, -8], [x + 30, 0, 1]], ['#5a3440', '#3a2136', '#1b1836']);
  cut(g, [[-50, -20, 1], [-46, -130], [-30, -196, 1], [34, -196, 1], [50, -130], [58, -22, 1], [20, -12], [-20, -14]], NIGHT); g.strokeStyle = 'rgba(169,180,208,.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(4, -190); g.lineTo(8, -20); g.stroke();
  cut(g, ell(0, -214, 34, 36), SKIN); cut(g, [[-44, -186, 1], [-46, -232, 1], [-14, -204], [14, -204], [48, -236, 1], [46, -184, 1], [0, -172]], NIGHT); g.fillStyle = INK; for (const x of [-6, 16]) { g.beginPath(); g.ellipse(x, -222, 4.5, 6, 0, 0, TAU); g.fill(); }
  cut(g, [[-66, -230, 1], [-34, -246], [-30, -284], [28, -290], [36, -248], [72, -236, 1], [0, -224]], NIGHT); cut(g, box(-31, -256, 66, 12), ['#8a5a4c', '#6a3a44', '#3a1c2e'], 3);
  if (writes) { cut(g, [[24, -150, 1], [86, -158, 1], [92, -106, 1], [30, -98, 1]], ['#fffdf2', '#fbf0d6', '#d9c49c']); g.strokeStyle = '#6a6a88'; g.lineWidth = 4; for (const y of [-140, -128, -116]) { g.beginPath(); g.moveTo(38, y); g.lineTo(78, y - 6); g.stroke(); } beam(g, 74, -128, 108, -176, 7, ['#fbf0d6', '#e6bb8e', '#8a5a4c'], 3); cut(g, ell(80, -122, 14, 12), SKIN, 4); }
}
/** The hand of the trader. He counts down with his fingers. */
function hand(g: G2, n: number): void {
  const F: [number, number, number][] = [[-34, -58, -.22], [-12, -76, -.07], [12, -76, .06], [34, -62, .2]]; cut(g, [[-24, 190, 1], [-30, 34], [30, 34], [34, 190, 1]], ['#8a7a6c', '#6c5a5a', '#3a3040']);
  F.forEach(([x, y, a], i) => { g.save(); g.translate(x, -8); g.rotate(a); if (i < n) cut(g, [[-10, 14, 1], [-11, y + 14], [0, y], [11, y + 14], [10, 14, 1]], SKIN); g.restore(); }); if (n > 4) cut(g, [[34, 18, 1], [76, -20], [82, -4], [44, 42, 1]], SKIN);
  cut(g, [[-44, -8], [-20, -20], [22, -20], [46, -6], [42, 36], [0, 52], [-40, 36]], SKIN); F.forEach(([x], i) => { if (i >= n) cut(g, ell(x * .95, -4, 12, 15), SKIN, 4); });
}
const fish = (g: G2): void => { cut(g, [[-52, 0], [-20, -18], [22, -14], [44, 0], [70, -20, 1], [64, 0], [70, 22, 1], [44, 4], [20, 16], [-22, 18]], ['#c4e2d6', '#7cbcc4', '#3f82a8'], 4); g.fillStyle = INK; g.beginPath(); g.arc(-32, -4, 4, 0, TAU); g.fill(); };

export class MarketStage extends ShowStage {
  private leg = buildLeg();
  private shipModel = buildShip(); private sea = buildOpenSea(DAWN); private skyModel = buildSky(DAWN); private shore = buildShore(true); private stranger: Card; private writer: Card; private hands: Card[]; private goods = new Map<string, Card>(); private awning: Card; private shade: THREE.Mesh; private fishes: Card[]; private stall = new THREE.Group(); private heard = ''; private fright = -9; private frightSize = 0; private goal = new THREE.Vector3();
  constructor(kit: Kit) {
    super(kit); const sc = this.scene, put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number, into: THREE.Object3D = sc): T => { m.position.set(x, y, z); into.add(m); return m; }; sc.fog = new THREE.Fog(toColor('#f0c090'), 46, 150); this.sky = toColor('#8c7ca0');
    this.amb.color.set('#ffeedd'); this.amb.groundColor.set('#8a7090'); this.amb.intensity = 1.9; this.sun.color.set('#ffe2b4'); this.sun.intensity = 2.0;
    this.sea.position.y = SEA_LEVEL; sc.add(this.sea, this.skyModel, this.shore.all, buildQuay().all); put(this.shipModel, SHIP.x, SEA_LEVEL + .16, SHIP.z).scale.setScalar(SHIP.size); this.shipModel.rotation.y = .13;
    // The stall: posts, a counter, a shelf with things that nobody knows, and a roof with stripes
    const S = put(this.stall, STALL.x, 0, STALL.z);
    put(piece(560, 330, 280, 320, g => { cut(g, box(-240, -300, 480, 290), ['#7a4c3c', '#6a3f3c', '#3a2136']); for (const y of [-232, -150]) { cut(g, box(-232, y, 464, 14), WOOD, 4); } const L = GEAR.filter(q => q !== 'telescope'); L.slice(0, 10).forEach((q, i) => { g.save(); g.translate(-190 + (i % 5) * 95, i < 5 ? -262 : -180); g.scale(.30, .30); paintIcon(g, q); g.restore(); }); }, { d: .12, k: 1.6 }), 0, 1.15, -1.5, S);
    for (const x of [-2.75, 2.75]) put(piece(60, 560, 30, 550, g => beam(g, 0, 0, 0, -540, 22, WOOD), { d: .22 }), x, 0, .2, S);
    put(piece(620, 190, 310, 180, g => { reseed(4); cut(g, box(-290, -160, 580, 160), WOOD); for (let x = -282, i = 0; x < 270; x += 94, i++) cut(g, box(x + 4, -142, 84, 128), i % 2 ? ['#a8704a', '#96603f', '#4c2c48'] : ['#c89468', '#a8704a', '#5a3450'], 3); cut(g, box(-300, -176, 600, 20), ['#dcae80', '#c89468', '#7e4732']); }, { d: .5 }), 0, 0, .55, S);
    this.awning = put(piece(720, 190, 360, 30, g => { const n = 9, w = 660 / n; for (let i = 0; i < n; i++) { const x = -330 + i * w; cut(g, [[x + w * .06, -14, 1], [x + w * .94, -14, 1], [x + w, 92, 1], [x + w * .5, 136], [x, 92, 1]], i % 2 ? ['#fffdf2', '#fbf0d6', '#d9c49c'] : ['#d8503c', '#bd3b3a', '#7c2c44'], 4); } cut(g, box(-338, -26, 676, 20), WOOD, 4); }, { d: .1 }), 0, 6.15, .75, S); this.awning.rotation.x = -.35;
    put(piece(720, 170, 360, 150, g => { cut(g, [[-330, 0, 1], [-296, -118, 1], [296, -118, 1], [330, 0, 1]], ['#c8503c', '#a83a3a', '#6a2440']); }, { d: .08, n: 1 }), 0, 6.1, -.7, S);
    for (const [x, y, z, w, h] of [[-3.5, 0, .5, 96, 116], [-4.5, 0, -.1, 84, 100]] as const) put(piece(w + 50, h + 40, w / 2 + 25, h + 24, g => { reseed(x * 9 + 70); barrel(g, 0, 0, w, h); }, { d: .16 }), x, y, z, S);
    this.hands = [0, 1, 2, 3, 4, 5].map(n => put(piece(200, 310, 100, 110, g => hand(g, n), { d: .06, k: 1.6 }), -1.45, 3.35, .15, S));
    // The stranger behind his barrel
    put(piece(180, 210, 90, 194, g => { reseed(31); barrel(g, 0, 0, 122, 158); }, { d: .3 }), HIDES.x, 0, HIDES.z); put(piece(150, 160, 75, 144, g => { reseed(12); barrel(g, 0, 0, 92, 112); }, { d: .3 }), HIDES.x + 1.5, 0, HIDES.z - .2);
    this.stranger = put(piece(260, 320, 130, 306, g => stranger(g, false), { d: .1 }), HIDES.x, 0, HIDES.z - .9); this.writer = put(piece(260, 320, 130, 306, g => stranger(g, true), { d: .1 }), HIDES.x, 0, HIDES.z - .9);
    // Ironteeth throws his shadow before he comes. And there is a crate with fish.
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowMap(), transparent: true, depthWrite: false, depthTest: false, fog: false })); this.shade.visible = false; this.shade.renderOrder = 5; sc.add(this.shade);
    put(piece(260, 130, 130, 116, g => { cut(g, box(-104, -78, 208, 78), WOOD); for (const x of [-70, -20, 34, 74]) { g.save(); g.translate(x, -86 + Math.abs(x) * .06); g.rotate(x * .02 - .3); g.scale(.62, .62); fish(g); g.restore(); } cut(g, box(-110, -60, 220, 22), ['#c89468', '#a8704a', '#5a3450'], 4); cut(g, box(-110, -26, 220, 22), ['#c89468', '#a8704a', '#5a3450'], 4); }, { d: .6 }), FISH.x, 0, FISH.z);
    this.fishes = Array.from({ length: 6 }, (_, i) => put(piece(150, 60, 75, 30, fish, { d: .05, n: 2, k: 1 }), i, 0, 0));
    for (const m of [...this.hands, ...this.fishes, this.stranger, this.writer]) m.visible = false; this.add('trader', 'trader', 1.36); this.add('ironTooth', 'ironTooth', 1.12); this.leg.visible = false; this.scene.add(this.leg);
  }
  private good(name: string): Card { let m = this.goods.get(name); if (!m) { m = piece(230, 230, 115, 115, g => paintIcon(g, name), { d: .1, k: 1.7, glow: .12 }); this.scene.add(m); this.goods.set(name, m); } return m; }

  protected camera(beat: string): Pose { const L = this.look(beat), n = this.v.crew.length, more = this.atShip || beat === 'leave' ? 0 : Math.max(0, (n > 6 ? Math.ceil(n / 2) + .5 : n) - 4) * .55; return more && L.p[2] > 15 ? { ...L, p: [L.p[0] + more, L.p[1] + more * .1, L.p[2] + more * 1.7], b: [L.b[0] + more, L.b[1], L.b[2]] } : L; }
  private look(beat: string): Pose { return LOOKS[{ scared: 'shout', offer: 'stall', sold: 'stall', dented: 'stall', laughs: 'tooth', trips: 'tooth', answers: 'tooth', gone: this.t < 2.1 ? 'tooth' : 'stall', slips: 'watch' }[beat] ?? beat] ?? LOOKS.stall!; }
  private get atShip(): boolean { return this.is('', 'arrive', 'stranger', 'chase', 'watch', 'slips', 'ignore', 'quay', 'thirst'); }
  /** Captain IronTooth is here: 1. The light gets red, and the trader goes down behind his counter. */
  private get gloom(): number { const t = this.t; return this.is('shadow') ? ease(t / 1.6) : this.is('ironTooth', 'takes', 'mocks', 'laughs', 'answers') ? 1 : this.is('trips') ? 1 - ease((t - TRIP.falls) / .5) : this.is('gone') && this.data.did !== 'trips' ? 1 - ease((t - 1.5) / .9) : 0; }
  protected place(i: number, n: number, id: string): Place {
    // This one runs behind his back to the fish, and waits there.
    if (this.is('trips') && id === this.data.by) return { x: (this.actor(id)?.at.x ?? 0) > 14 ? 13.4 : HIDDEN, z: .1, turn: 1, speed: n > 4 ? 12 : 8.5, cheer: this.t > TRIP.back, lean: tripping(this.t).leg * .16 };
    if (this.atShip) { const q = rows(i, n, 39.4, 2.6, 11, 1.5); return { ...q, x: q.x + (this.is('chase') ? Math.min(9, this.t * 4.4) : this.is('thirst') ? -Math.max(0, this.t - .8) * 3 : 0), turn: this.is('thirst') ? -1 : 1, cheer: this.is('arrive') && Math.sin(this.w * 1.7 + i * 2) > .3 }; }
    const m = n > 6 ? Math.ceil(n / 2) : n, q = rows(i, n, 18.6 + (m - 1) * .84, 2.2, 1.68 * m, 1.4); if (this.is('leave')) return { x: q.x - this.t * 3.4 - 1.5, z: q.z + 1.2, turn: -1, speed: 3.4 };   // They go past the crate with the fish.
    return { ...q, x: q.x + (this.is('ironTooth', 'takes') ? .5 : 0), turn: -1, cheer: this.is('trips') && this.t > 1 };
  }
  protected perch(): Perch {
    if (this.atShip) { const S = this.shipModel, P = S.localToWorld(PERCH.set(-1.5, 2.72, 2.35)); return { at: [P.x, P.y, P.z], turn: this.is('arrive', 'quay', 'thirst') ? -1 : 1, size: 1.5 }; }
    if (this.is('leave')) return { at: [15.5 - this.t * 3.4, 5.4, 1.5], fly: true, turn: -1 }; if (this.gloom > .5) return { at: [STALL.x + .3, .9, STALL.z - 2.3], size: 1.4 };   // The hero hides behind the stall.
    return { at: [STALL.x - 3.5, 1.26, STALL.z + .5], turn: this.is('shadow') ? -1 : 1, size: 1.4 };
  }
  protected override light(): number { return 1 - .2 * this.gloom - .22 * (this.is('shadow') ? this.gloom : this.is('ironTooth') ? 1 - ease(this.t / .6) : 0); }
  protected music(): Music { const left = this.left, dark = this.is('shadow', 'ironTooth', 'takes', 'mocks', 'laughs', 'answers', 'gone'); return { speed: 9, race: false, ending: -1, storm: 0, film: false, scene: dark ? 'quiet' : 'work', hurry: this.is('offer', 'shout') && left !== null ? 1 - left : .2, wood: .5 }; }

  protected play(): void {
    const w = this.w, t = this.t, X = this.cam.position.x, S = this.sound; this.sea.move(w, this.cam.position.z); this.skyModel.position.set(X * .92 + 1, SEA_LEVEL - 5.5, this.cam.position.z); this.skyModel.clouds.forEach((m, i) => { m.position.x = (i ? 24 : -18) + Math.sin(w * (i ? .012 : .009) + i) * 14; }); this.shore.all.position.x = X * .62;
    this.shipModel.wear(this.v.ship); this.shipModel.wave(w); this.shipModel.position.y = SEA_LEVEL + .16 + Math.sin(w * 1.1) * .07; this.shipModel.rotation.z = Math.sin(w * .75) * .014;
    { const red = this.gloom; this.sun.color.set('#ffe2b4').lerp(RED, red * .75); this.amb.color.set('#ffeedd').lerp(RED, red * .38); }
    if (this.is('arrive')) { if (this.once(.3)) this.cry(this.v.crew[0]?.id, ['s9']); if (this.once(.05)) S.win(); }

    // The stranger comes from the right and looks over his barrel. Then he runs, or writes and goes away with his book, or goes away quietly.
    { const A = this.stranger, B = this.writer, peek = this.is('stranger') ? ease(t / .8) * .55 + Math.sin(w * 1.3) * .08 : this.is('watch') ? .75 : 0; const comes = this.is('arrive') ? Math.max(0, 7.2 - Math.max(0, t - 1.4) * 2.4) : 0, slips = this.is('slips') ? 1 : 0; A.visible = this.is('arrive', 'stranger', 'chase', 'ignore'); B.visible = this.is('watch', 'slips'); const run = this.is('chase') ? Math.max(0, t - .25) : 0, sneak = this.is('ignore') ? Math.max(0, t - .2) : 0, go = run * run * 2.4 + run * 2 + sneak * 1.9 + comes; A.scale.x = comes ? -1 : 1;
      A.position.set(HIDES.x + .1 + go, -.5 + peek + Math.min(.5, go) + Math.abs(Math.sin(go * 1.5)) * .34 * (run ? 1 : .3), HIDES.z - .9 - Math.min(.6, go * .2)); A.rotation.z = run ? -.16 + Math.sin(go * 1.5) * .06 : 0; const out = slips ? 1 : ease(t / .5), far = slips * t * 2.7; B.position.set(HIDES.x + lerp(.1, 1.0, out) + far, lerp(-.5, .02, out) + Math.abs(Math.sin(far * 1.5)) * .14, HIDES.z - lerp(.9, .5, out) - Math.min(.3, far * .3)); B.rotation.z = Math.sin(w * 9) * .008 - slips * .07; if (slips) for (let k = 0; k < 4; k++) if (this.once(.2 + k * .5)) S.step(.4); if (this.is('chase')) { if (this.once(.1)) this.cry(this.v.crew[0]?.id, ['s7', 's1']); for (let k = 0; k < 6; k++) if (this.once(.3 + k * .16)) S.step(.5); } }

    // The trader and what he holds up
    const d = this.data, loud = d.loud as Record<string, number> | undefined, last = d.last as string | undefined, said = this.is('shout') && last ? `${last} ${loud?.[last]}` : ''; if (said && said !== this.heard) { const v = loud![last!]!, a = this.actor(last); this.jump(last); this.fright = w; this.frightSize = .4 + v; S.roar(v, a ? VOICES[a.color % VOICES.length]! : 1); if (v > .5) this.shake(v * .7); } this.heard = said;
    const u = w - this.fright, fear = u < 1.1 ? (1 - u / 1.1) * this.frightSize : 0, market = !this.atShip, dark = this.gloom, near = this.is('ironTooth', 'takes', 'mocks', 'laughs', 'answers', 'trips') || (this.is('gone') && d.did !== 'trips'); this.awning.rotation.z = Math.sin(w * 40) * .02 * fear + Math.sin(w * .9) * .004; this.stall.position.y = Math.abs(Math.sin(w * 33)) * .05 * fear;
    if (market) this.speaker('trader', [STALL.x - .1 - dark * .6 + Math.sin(w * 37) * .05 * (.25 + fear), .52 - dark * .95 + (u < .5 ? Math.sin(u / .5 * Math.PI) * 1.1 * this.frightSize : 0), STALL.z - .55], { furious: true, armsUp: fear > .3 || (this.is('trips', 'gone') && dark < .5) || (this.is('shadow') && t < 1.4), lean: Math.sin(w * 21) * .012 }); else this.hide('trader');
    const good = typeof d.good === 'string' ? d.good : null, sale = d.sale as { good: string; winner: string | null } | null | undefined, name = near ? 'golden' : good; this.poseTooth(t, w); for (const [k, m] of this.goods) m.visible = k === name;
    if (name && market) this.poseGood(this.good(name), name, sale ?? null);
    { const left = this.left, n = left === null || !this.is('shout', 'offer') ? -1 : Math.min(5, Math.ceil(left * 5 - .02)); this.hands.forEach((m, i) => { m.visible = i === n && fear < .3; m.rotation.z = Math.sin(w * 24) * .05; }); if (n >= 0) for (let k = 1; k < 5; k++) { const at = this.v.show.time!; if (this.v.clock >= at.from + (at.to - at.from) * k / 5 && this.v.clock - .02 < at.from + (at.to - at.from) * k / 5) S.pop(); } }
  }
  /** Lies on the counter, and flies to the one who has bought it */
  private poseGood(m: Card, name: string, sale: { good: string; winner: string | null } | null): void {
    const t = this.t, w = this.w, show: V3 = [STALL.x + 1.65, 3.0 + Math.sin(w * 2) * .06, STALL.z + 1.35], a = this.actor(sale?.winner); m.visible = true; m.rotation.set(0, 0, Math.sin(w * 1.3) * .05);
    if (this.is('sold') && sale) { m.visible = !!sale.winner || t < .7; const k = easeMore((t - .25) / .8), gone = sat((t - 1.5) / .3), to = a ? this.goal.copy(a.pirate.G.position).setY(a.pirate.G.position.y + 3.5) : this.goal.set(show[0], show[1] - 2, show[2]); m.position.set(...show).lerp(to, k); m.position.y += Math.sin(k * Math.PI) * 1.6; m.scale.setScalar(Math.max(.01, lerp(.85, .6, k) * (1 - gone))); if (this.once(1)) { this.jump(sale.winner); this.sound.pop(); } return; }
    if (name === 'golden' && this.is('takes', 'mocks', 'laughs', 'trips', 'answers', 'gone')) { const G = this.talkers.ironTooth!.G.position, k = this.is('takes') ? easeMore(t / .6) : 1; m.position.set(...show).lerp(this.goal.set(G.x + (this.is('trips', 'gone') ? -.85 : .85), G.y + 1.9, G.z + .3), k); m.position.y += Math.sin(k * Math.PI) * .8; m.scale.setScalar(.62); if (this.is('trips') && t > TRIP.falls) { const u = t - TRIP.falls; m.position.y += u * 5; m.position.x -= u * 3; m.rotation.z = u * 9; m.visible = u < .8; } if (this.is('gone')) m.visible = this.talkers.ironTooth!.G.visible; if (this.is('takes') && this.once(.55)) this.sound.coin(2); return; }
    m.position.set(...show); m.scale.setScalar(.85 * (this.is('offer', 'dented') ? .3 + .7 * ease(t / .35) : 1)); if (this.is('offer', 'dented') && this.once(.02)) this.sound.pop();
  }
  /** First only his shadow comes. Then he stands there, takes what he wants, and walks out of the picture. When somebody trips him up, he lands in the fish. */
  private poseTooth(t: number, w: number): void {
    const S = this.sound, k = this.is('shadow') ? ease(t / 1.7) : this.is('ironTooth') ? 1 - ease(t / .8) : 0, m = this.shade; m.visible = k > .01; if (m.visible) { m.position.set(lerp(2, 10.2, k), 2.6, 2); m.scale.set(9.5, 13, 1); (m.material as THREE.MeshBasicMaterial).opacity = .62 * k; }
    const there = this.is('ironTooth', 'takes', 'mocks', 'laughs', 'trips', 'answers') || (this.is('gone') && t < 3.4); if (!there) { this.hide('ironTooth'); this.fishes.forEach(q => { q.visible = false; }); return; }
    let x = TOOTH, y = 0, z = .9, lean = 0, turn = 1; if (this.is('ironTooth')) { ({ x, y, z } = walk(COMES, longOf(COMES) * ease(t / 1.6))); for (const q of [.3, .9, 1.45]) if (this.once(q)) { S.step(1.6); this.shake(.4); } }
    if (this.is('gone')) { const fell = this.data.did === 'trips', up = fell ? 1 - ease(t / .5) : 0; ({ x, y, z } = walk(fell ? [[FISH.x + .5, FISH.z + .5], [4.6, 2.5], [-9, 2.5]] : [[TOOTH, .9], [7.7, 2.5], [-9, 2.5]], (t - (fell ? .5 : 0)) * RUNS)); y += up * .5; lean = up * 1.35; turn = -1; for (const q of [.7, 1.2, 1.7, 2.2]) if (this.once(q)) S.step(1.3); }
    this.leg.visible = false; if (this.is('trips')) { const { walk: u, fall: f, leg } = tripping(t), L = this.leg; x = lerp(lerp(TOOTH, HIDDEN + 1.75, u), FISH.x + .5, f); turn = -1; lean = f * f * 1.35; y = Math.abs(Math.sin(u * 9)) * .25 * (1 - f) + Math.sin(f * Math.PI) * .7 + f * .5; z = lerp(.9, FISH.z + .5, f); L.visible = leg > .02; L.position.set(HIDDEN + .2, .72, .98); L.rotation.z = -.28; L.scale.set(.9 * leg + .01, .9, 1); if (this.once(TRIP.foot)) S.whoosh(); if (this.once(TRIP.falls)) { S.pop(); this.jump(this.data.by as string); } if (this.once(TRIP.lands)) { S.crash(1.1); S.splash(1); this.shake(1); } if (this.once(TRIP.back)) this.cry(this.data.by as string, ['s7']); }
    this.fishes.forEach((q, i) => { const u = this.is('trips') ? t - TRIP.lands + .03 - i * .03 : -1; q.visible = u > 0 && u < 1.6; if (q.visible) { q.position.set(FISH.x + (h1(i) - .5) * 6 * u, 1.2 + (4.2 + h1(i + 9) * 3) * u - 7.2 * u * u, FISH.z + .8 + h1(i + 4) * u); q.rotation.z = u * 7 * (i % 2 ? 1 : -1); } });
    this.speaker('ironTooth', [x, y, z], { turn, lean, furious: this.is('answers', 'trips') || (this.is('gone') && this.data.did !== 'laughs'), armsUp: this.is('trips') && t > TRIP.falls && t < TRIP.back }); void smooth; void w;
  }
}
const RED = toColor('#e8503c'), PERCH = new THREE.Vector3();
/** The shadow of a man with a large hat, soft at its edge */
function shadowMap(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 280; const g = c.getContext('2d')! as G2; g.filter = 'blur(5px)'; g.fillStyle = '#0d0b20'; g.beginPath(); sp([[40, 290, 1], [46, 190], [70, 130], [100, 112], [98, 84], [30, 78, 1], [76, 56], [92, 22], [128, 34], [164, 20], [180, 56], [226, 78, 1], [160, 86], [158, 112], [190, 130], [212, 190], [218, 290, 1]]).forEach((q, i) => i ? g.lineTo(q[0]!, q[1]!) : g.moveTo(q[0]!, q[1]!)); g.fill(); return new THREE.CanvasTexture(c);
}
