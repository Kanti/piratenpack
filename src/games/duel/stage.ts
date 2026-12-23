// The fight: a row of cannons on the own deck, and the ship of IronTooth, which goes from side to side in front of the moon.
import * as THREE from 'three';
import { INK, ell, form, lerp, reseed, rr, sat, sp, type G2, type Point, type Tones } from '../../stage/paintbox.js';
import { drawing, lambert, piece, textureOf, toColor, type Card } from '../../stage/cardboard.ts';
import { buildEnemy, onEnemy } from '../../stage/enemy.ts';
import { eye, rock } from '../../stage/eye.ts';
import { NIGHT } from '../../stage/harbor.ts';
import { paintIcon } from '../../stage/icons.ts';
import { ease } from '../../stage/path.ts';
import { buildOpenSea, buildSky, h1, splashPicture, spring } from '../../stage/reef.ts';
import { ShowStage, type Kit, type Perch, type Place, type Pose } from '../../stage/show-stage.ts';
import type { Mood as Music } from '../../stage/sound.ts';
import { COLORS } from '../../shared/protocol.ts';
import { BACK, FLIGHT, type Ball, type LiveDuel } from './rules.ts';

const cut = (g: G2, P: readonly (readonly number[])[], c: Tones, ink = 5) => form(g, sp(P as readonly Point[]), { c, ink, n: 14 });
const box = (x: number, y: number, w: number, h: number): Point[] => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];
const WOOD: Tones = ['#b98258', '#96603f', '#4c2c48'], PALE: Tones = ['#dcae80', '#b98258', '#7e4732'], GOLD: Tones = ['#ffe28a', '#ffd670', '#b07838'], RED = new THREE.Color('#ff6a4a');
/** From the middle to the end of the way of his ship, and how far away it is */
const SPAN = 14, FAR = -26, SEA = -3.2, BIG = 1.7, WALL = 21, HOLE = 5.6, GUNS = 10, BOARDS = 15, DOTS = 6, BALLS = 22, END = ['mast', 'tangled', 'boast', 'threat'];

const floor = (g: G2): void => { reseed(8); for (let y = 0, i = 0; y < 700; y += 100, i++) { g.fillStyle = ['#a8704a', '#b07a52', '#9c6644', '#ab7550'][i % 4]!; g.fillRect(0, y, 2600, 101); g.fillStyle = '#5a3440'; g.fillRect(0, y, 2600, 6); for (let k = 0; k < 5; k++) g.fillRect(rr(0, 2600), y, 6, 100); } };
/** One part of the own rail, and the same part after a ball has hit it */
const part = (broken: number) => (g: G2): void => {
  if (!broken) { cut(g, box(-92, -118, 184, 118), ['#4cb89c', '#1f9486', '#126068']); g.fillStyle = '#126068'; g.fillRect(-88, -62, 176, 6); cut(g, box(-96, -142, 192, 28), GOLD); cut(g, box(-92, -22, 184, 22), WOOD, 4); return; }
  reseed(broken * 9); const P: number[][] = [[-92, 0, 1]]; for (let i = 0; i <= 9; i++) P.push([-92 + i * 20.4, -(i % 2 ? rr(12, 40) : rr(34, i === 0 || i === 9 ? 112 : 72)), 1]); P.push([92, 0, 1]); cut(g, P, ['#4cb89c', '#1f9486', '#126068']); g.strokeStyle = '#dcae80'; g.lineWidth = 7; g.lineJoin = 'miter'; g.beginPath(); for (const [x, y] of P.slice(1, -1)) g.lineTo(x!, y! + 5); g.stroke(); cut(g, box(-92, -18, 184, 18), WOOD, 4);
};
/** A star of torn paper */
const bang = (g: G2): void => { reseed(4); for (const [r, c] of [[124, ['#ef7a5a', '#d8503c', '#8a2a3c']], [92, ['#ffd670', '#f6a54e', '#d8703c']], [52, ['#fffdf2', '#fff5bc', '#ffe28a']]] as [number, Tones][]) { const P: Point[] = []; for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, q = r * (i % 2 ? .62 : rr(.86, 1.08)); P.push([Math.cos(a) * q, Math.sin(a) * q, 1]); } form(g, sp(P), { c, ink: 0, n: 3 }); } };
/** Smoke made of cotton */
const puff = (g: G2): void => { reseed(6); for (const [x, y, r] of [[-52, 16, 54], [44, 22, 58], [-6, -34, 64], [0, 34, 60], [66, -20, 38], [-72, -22, 36]] as const) form(g, ell(x, y, r, r * .92, 0, 30), { c: ['#e6ead2', '#c4c8d0', '#8c96b0'], ink: 0, n: 6 }); };
const cross = (g: G2): void => { for (const a of [-1, 1]) { g.save(); g.rotate(a * Math.PI / 4); cut(g, box(-74, -17, 148, 34), ['#ef7a5a', '#d8503c', '#8a2a3c'], 6); g.restore(); } };
const hole = (g: G2): void => { reseed(3); const P: Point[] = []; for (let i = 0; i < 15; i++) { const a = i / 15 * Math.PI * 2, q = i % 2 ? 23 : 37; P.push([Math.cos(a) * q * rr(.85, 1.1), Math.sin(a) * q * rr(.7, 1), 1]); } form(g, sp(P), { c: ['#2c1a34', '#1b1026', '#0e0818'], ink: 5, n: 2 }); };
/** The rope around the captain */
const rope = (g: G2): void => { for (let i = 0; i < 6; i++) { const y = -170 + i * 40; for (const [c, w] of [[INK, 25], ['#e6c388', 17]] as const) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(-88, y + (i % 2 ? 20 : -6)); g.quadraticCurveTo(0, y + 34, 88, y + (i % 2 ? -8 : 18)); g.stroke(); } } };
/** The dark wall below the deck. With the hole, the crew can look through it. */
function wall(open: boolean): THREE.CanvasTexture {
  return textureOf(drawing(1600, 1000, g => { reseed(9); for (let y = 0, i = 0; y < 1000; y += 84, i++) { g.fillStyle = ['#5a3440', '#66403f', '#54303f', '#603a42'][i % 4]!; g.fillRect(0, y, 1600, 85); g.fillStyle = '#2c1a34'; g.fillRect(0, y, 1600, 6); for (let k = 0; k < 5; k++) g.fillRect(rr(0, 1600), y, 5, 84); } for (const x of [170, 520, 1080, 1430]) cut(g, box(x - 32, -10, 64, 1020), WOOD);
    if (!open) return; const P: Point[] = [], Q: Point[] = []; for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2, q = i % 2 ? rr(.80, .9) : rr(1.02, 1.2), x = 800 + Math.cos(a) * 232 * q, y = 500 + Math.sin(a) * 190 * q; P.push([x, y, 1]); Q.push([800 + (x - 800) * .9, 500 + (y - 500) * .9, 1]); } form(g, sp(P), { c: ['#ffe28a', '#dcae80', '#b98258'], ink: 7, n: 10 }); g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); for (const q of Q) g.lineTo(q[0]!, q[1]!); g.fill(); g.restore(); }, .9));
}
/** A second card with the same picture */
const twin = (c: Card): THREE.Group => { const G = new THREE.Group(), i = new THREE.Group(); i.position.copy(c.inner.position); for (const m of c.inner.children) i.add(m.clone()); G.add(i); return G; };

interface Gun { all: THREE.Group; barrel: THREE.Group; band: THREE.MeshLambertMaterial[]; kick: number; x: number; yaw: number; cross: THREE.Object3D; powder: Card | null }
interface Effect { m: THREE.Object3D; from: number; long: number; size: number; kind: 'bang' | 'splash' | 'puff'; vx: number; vy: number }
interface Flying { n: number; m: THREE.Mesh; t: number; how: number; by: string; a: THREE.Vector3; b: THREE.Vector3; high: number }
export class DuelStage extends ShowStage {
  private sea = buildOpenSea(NIGHT); private skyModel = buildSky(NIGHT); private enemy = buildEnemy(); private guns: Gun[] = []; private boards: { whole: THREE.Object3D; broken: THREE.Object3D }[]; private holes: THREE.Object3D[]; private walls: THREE.Mesh[]; private pool: Record<Effect['kind'], THREE.Object3D[]>; private effects: Effect[] = []; private ballMeshes: THREE.Mesh[]; private flying = new Map<number, Flying>(); private seen = 0;
  private dots: THREE.InstancedMesh; private rings: THREE.InstancedMesh; private rope: Card; private rock: THREE.Group; private flash = 0; private x = 0; private hp = 1; private hull = 1; private list = 0; private fell = [-99, -99]; private smoked = 0; private flares = new THREE.PointLight(0xffb060, 0, 40, 1);
  constructor(kit: Kit) {
    super(kit); const sc = this.scene, put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number, into: THREE.Object3D = sc): T => { m.position.set(x, y, z); into.add(m); return m; }; this.sky = toColor('#16264e'); sc.fog = new THREE.Fog(toColor('#28508a'), 60, 190); this.sunFrom.set(-10, 24, 20);
    this.amb.color.set('#b4bce4'); this.amb.groundColor.set('#3a3a70'); this.amb.intensity = 1.6; this.sun.color.set('#ffe9c4'); this.sun.intensity = 1.8; put(this.sea, 0, SEA, 0); put(this.skyModel, 0, -1.5, 4); put(this.enemy, 0, SEA, FAR).scale.setScalar(BIG); put(this.flares, 0, 3, 2);
    { const deck = put(new THREE.Mesh(new THREE.PlaneGeometry(40, 14), lambert({ map: textureOf(drawing(2600, 700, floor, .6)) })), 0, 0, 5.8); deck.rotation.x = -Math.PI / 2; deck.receiveShadow = true; const side = put(new THREE.Mesh(new THREE.BoxGeometry(40, 4, .5), lambert({ color: toColor('#7e4732') })), 0, -2.04, -1.35); side.receiveShadow = true; }
    { const whole = piece(200, 160, 100, 150, part(0), { d: .16 }), bad = [1, 2, 3].map(i => piece(200, 160, 100, 150, part(i), { d: .16 })); this.boards = Array.from({ length: BOARDS }, (_, i) => { const x = (i - (BOARDS - 1) / 2) * 1.84, a = put(twin(whole), x, 0, -1.15), b = put(twin(bad[i % 3]!), x, 0, -1.15); b.visible = false; return { whole: a, broken: b }; }); }

    // The cannons: a barrel that turns, on a cart with four wheels
    const iron = textureOf(drawing(256, 256, g => { g.fillStyle = '#4a4468'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#6a6a88'; g.fillRect(50, 0, 36, 256); g.fillStyle = '#2c2140'; g.fillRect(150, 0, 60, 256); g.fillStyle = INK; for (const y of [0, 62, 66, 190, 194, 250]) g.fillRect(0, y, 256, 5); }, 1)), plank = textureOf(drawing(200, 120, g => { cut(g, box(2, 2, 196, 116), WOOD); g.fillStyle = '#4c2c48'; g.fillRect(0, 58, 200, 5); }, 1)), tube = new THREE.CylinderGeometry(.24, .37, 2.2, 18), ring = new THREE.CylinderGeometry(.42, .42, .24, 18), lip = new THREE.CylinderGeometry(.31, .31, .2, 18), knob = new THREE.SphereGeometry(.17, 12, 10), cart = new THREE.BoxGeometry(.8, .46, 1.35), wheel = new THREE.CylinderGeometry(.27, .27, .16, 16), metal = lambert({ map: iron }), dark = lambert({ color: toColor('#2c2140') }), wood = lambert({ map: plank }), wheels = lambert({ color: toColor('#7e4732') }), sign = piece(180, 180, 90, 90, cross, { d: .05, glow: .5 });
    for (let i = 0; i < GUNS; i++) {
      const all = new THREE.Group(), barrel = new THREE.Group(), band = [lambert({}), lambert({})], add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, into: THREE.Object3D, turn = true) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); if (turn) q.rotation.x = -Math.PI / 2; q.castShadow = q.receiveShadow = true; into.add(q); return q; }; add(tube, metal, 0, 0, -.72, barrel); add(ring, band[0]!, 0, 0, .22, barrel); add(ring, band[1]!, 0, 0, -.72, barrel).scale.setScalar(.84); add(lip, metal, 0, 0, -1.8, barrel); add(knob, dark, 0, 0, .52, barrel); barrel.position.set(0, .86, .1); all.add(barrel); add(cart, wood, 0, .42, .15, all, false); for (const x of [-.48, .48]) for (const z of [-.3, .58]) add(wheel, wheels, x, .27, z, all, false).rotation.z = Math.PI / 2; const c = twin(sign); c.visible = false; sc.add(all, c); this.guns.push({ all, barrel, band, kick: -9, x: 0, yaw: 0, cross: c, powder: null });
    }
    // Everybody sees by the colour where the own cannon aims.
    this.dots = new THREE.InstancedMesh(new THREE.CircleGeometry(.15, 14), new THREE.MeshBasicMaterial({ fog: false }), GUNS * DOTS); this.rings = new THREE.InstancedMesh(new THREE.RingGeometry(.46, .74, 26), new THREE.MeshBasicMaterial({ fog: false }), GUNS); for (const m of [this.dots, this.rings]) { m.frustumCulled = false; m.count = 0; sc.add(m); }
    { const g = new THREE.SphereGeometry(.26, 14, 12), m = lambert({ color: toColor('#1b1836'), emissive: toColor('#4a4468'), emissiveIntensity: .4 }); this.ballMeshes = Array.from({ length: BALLS }, () => { const q = new THREE.Mesh(g, m); q.visible = false; q.castShadow = true; sc.add(q); return q; }); }
    { const a = piece(280, 280, 140, 140, bang, { d: .03, n: 1, glow: .9, cast: false }), b = piece(300, 260, 150, 236, () => { }, { d: .04, n: 1 }), c = piece(260, 240, 130, 120, puff, { d: .08, n: 2, glow: .16, cast: false }); b.show(textureOf(splashPicture())); const many = (m: Card, n: number) => Array.from({ length: n }, () => { const q = twin(m); q.visible = false; sc.add(q); return q; }); this.pool = { bang: many(a, 12), splash: many(b, 8), puff: many(c, 26) }; }
    { const h = piece(100, 90, 50, 45, hole, { d: .02, n: 1, cast: false }); this.holes = Array.from({ length: 12 }, (_, i) => { const m = twin(h), [x, y] = onEnemy(170 + h1(i + 3) * 660, 720 + h1(i + 40) * 150); m.position.set(x, y, .06 + i * .004); m.rotation.z = h1(i) * 6; m.visible = false; this.enemy.side.add(m); return m; }); }
    this.walls = [false, true].map(open => { const m = put(new THREE.Mesh(new THREE.PlaneGeometry(24, 15), lambert({ map: wall(open), alphaTest: .5 })), 0, HOLE, WALL); m.visible = false; return m; }); this.rope = put(piece(220, 300, 110, 270, rope, { d: .05 }), 0, 0, 0); this.rope.visible = false;
    this.rock = put(new THREE.Group(), 0, SEA, -62); { const R = piece(1000, 1000, 500, 940, rock, { d: 1.2, n: 4, k: 1 }), e = piece(620, 420, 310, 210, g => eye(g, 0), { d: .1, k: 1 }); e.position.set(0, 5.1, .2); this.rock.add(R, e); this.rock.scale.setScalar(3.1); this.rock.visible = false; }
    this.add('ironTooth', 'ironTooth', 2.1);
  }
  private get live(): LiveDuel | null { return this.v.live as LiveDuel | null; }
  private get X(): number { return this.x * SPAN; }
  /** The cannon of this player, and how large everything is */
  private spot(i: number, n: number): { x: number; s: number } { const step = Math.min(3.7, 18.4 / n), s = n > 7 ? .8 : n > 5 ? .92 : 1; return { x: (i - (n - 1) / 2) * step, s }; }

  protected camera(beat: string): Pose {
    const X = Math.round(this.X * 2) / 2; if (beat === 'dark' || beat === '' || beat === 'hole') return { p: [0, HOLE, 30.5], b: [0, HOLE - .2, 0], move: 0, push: .02, range: 40, focus: 30 }; const near: Pose = { p: [X - 1.2, 3.4, FAR + 15.5], b: [X - .3, 2.4, FAR], move: 1.6, push: .1, range: 6 };
    if (beat === 'tooth') return { ...near, move: 2.6 }; if (beat === 'mast') return { p: [X * .7, 3.8, 0], b: [X, 3.2, FAR], move: this.data.won ? .9 : 0, push: .06, range: 8 }; if (beat === 'tangled' || beat === 'boast') return near; if (beat === 'threat') return { p: [X - .6, 3.0, FAR + 12.5], b: [X - .2, 2.7, FAR], move: 1.4, push: .12, range: 5 };
    if (beat === 'beaten') return { p: [0, 5.2, 13], b: [0, 1.7, -1], move: 1.2, push: .05, range: 6 }; if (beat === 'gold') return { p: [0, 5.8, 17], b: [0, 2.7, -3], move: 0, push: .03, range: 7 }; if (beat === 'rock') return { p: [0, 5.8, 17.5], b: [0, 4.6, -40], move: 2.4, push: .12, range: 60, focus: 50 };
    return { p: [0, 6.3, 16.8], b: [0, 2.3, -8], move: 2.2, push: .02, range: 26, focus: 30 };
  }
  protected place(i: number, n: number, id: string): Place {
    const { x, s } = this.spot(i, n), L = this.live, out = L?.guns[id] === 'out' && this.is('fight'), w = this.w, side = Math.min(.95, 9.2 / n); if (this.is('gold', 'rock')) return { x: x * .92, z: 2.2 + (i % 2) * .8, turn: this.is('rock') ? (x > 0 ? -1 : 1) : 1, size: s, cheer: this.is('gold') && Math.sin(w * 5 + i * 2) > .2 };
    const duck = this.is('fight') && !!L?.ducks.includes(id); return { x: x - side, z: 1.05, turn: 1, size: s, y: duck ? -1.35 * s : 0, lean: out ? Math.sin(w * 13 + i) * .09 : 0, cheer: this.is('mast') };
  }
  protected perch(): Perch {
    const t = this.t, X = this.X; if (this.is('', 'dark', 'hole')) return { at: this.is('hole') ? [2.6, HOLE - 1.1, WALL + 1.2] : [3.1, HOLE - 1.5, WALL + 1], turn: -1, size: .8, fly: this.is('hole') }; if (this.is('tangled', 'threat') && !this.speaks('ironTooth')) return { at: [X + 2.7, 3.2, FAR + 1.6], turn: -1, size: 1.4, fly: true }; if (this.is('tooth', 'tangled', 'threat', 'boast', 'mast')) return { at: [-9, 4, 2], size: 1.3, gone: t > .2 };
    if (this.is('gold', 'beaten')) return { at: [0, 4.5, -.4], turn: 1, size: 1.3, fly: true }; if (this.is('rock')) return { at: [3.6, 4.6, .8], turn: -1, size: 1.3, fly: true }; return { at: [-8.6, 5.5, -3], turn: 1, size: 1.35, fly: true };
  }
  protected override light(): number { return this.is('', 'dark') ? .8 : 1; }
  protected music(): Music { const L = this.live, fight = this.is('fight'); return { speed: fight ? 17 + (L?.level ?? 0) * 2 : 11, race: fight, ending: -1, storm: 0, film: !fight, scene: this.is('rock') ? 'quiet' : undefined, wood: fight ? .4 : .1 }; }

  /** Starts an effect at this place. When none is free, the oldest one gives up its card. */
  private effect(kind: Effect['kind'], x: number, y: number, z: number, size = 1, vx = 0, vy = 0): void { const L = this.pool[kind], m = L.find(q => !q.visible) ?? this.effects.find(e => e.kind === kind)!.m; this.effects = this.effects.filter(e => e.m !== m); m.visible = true; m.position.set(x, y, z); m.rotation.z = kind === 'splash' ? 0 : h1(x * 7 + this.w) * 6; m.scale.setScalar(.01); this.effects.push({ m, from: this.w, long: kind === 'bang' ? .42 : kind === 'splash' ? .95 : 2.1, size, kind, vx, vy }); }
  private poseEffects(dt: number): void {
    this.effects = this.effects.filter(e => { const u = (this.w - e.from) / e.long, m = e.m; if (u >= 1) { m.visible = false; return false; } if (e.kind === 'bang') m.scale.setScalar(e.size * (u < .3 ? spring(u / .3) : 1 - ((u - .3) / .7) ** 2) + .01); else if (e.kind === 'splash') { const s = spring(sat(u / .55)); m.scale.set(e.size, Math.max(.01, e.size * s), 1); if (u > .6) m.position.y -= dt * 5; } else { m.scale.setScalar(e.size * (.35 + Math.sqrt(u) * .8) * (u > .7 ? 1 - (u - .7) / .3 : 1) + .01); m.position.x += e.vx * dt; m.position.y += (e.vy + .8) * dt; m.rotation.z += dt * .3; } return true; });
  }
  private smoke(x: number, y: number, z: number, n: number, size: number, wide = 1): void { for (let i = 0; i < n; i++) this.effect('puff', x + (h1(i + this.w) - .5) * wide, y + h1(i * 3 + this.w) * .5, z + .1 * i, size * (.7 + h1(i + 9) * .6), (h1(i * 5 + this.w) - .5) * 2.4, h1(i + 2) * .8); }
  private muzzle(i: number): THREE.Vector3 { const G = this.guns[i]!, s = G.all.scale.x; return new THREE.Vector3(G.x - Math.sin(G.yaw) * 1.9 * s, 1.06 * s, -1.9 * s); }

  protected play(dt: number): void {
    const w = this.w, t = this.t, S = this.sound, L = this.live, soft = (k: number) => 1 - Math.exp(-dt * k), crew = [...this.actors.values()].sort((a, b) => a.slot - b.slot), n = crew.length, slot = new Map(crew.map((a, i) => [a.id, i])); if (L) { this.x += (L.x - this.x) * (Math.abs(L.x - this.x) > .5 ? 1 : soft(14)); this.hp = L.hp; }
    const X = this.X, c = this.cam.position; this.sea.move(w, Math.max(c.z, 4)); this.sea.position.x = c.x * .5; this.skyModel.position.x = c.x * .9; this.skyModel.position.z = Math.min(4, c.z - 12);
    // The wall with the hole
    const inside = this.is('', 'dark', 'hole') || this.is('tooth') && t < 1.6; this.walls[0]!.visible = inside && this.is('', 'dark'); this.walls[1]!.visible = inside && !this.is('', 'dark'); if (this.is('hole') && this.once(.01)) { S.boom(1.2); S.crash(1); this.shake(2.4); this.flash = 1; this.effect('bang', 0, HOLE, WALL + .5, 2.6); this.smoke(0, HOLE - .4, WALL + .8, 7, 1.5, 3); }
    if (this.is('tooth') && this.once(1)) S.whoosh();

    // His ship
    const E = this.enemy, over = this.is(...END, 'gold', 'rock'), down = L?.level ?? 0; this.list += (((1 - this.hp) * .10 + (over && this.is('tangled', 'threat', 'gold') ? .05 : 0)) - this.list) * soft(1.5); E.position.x = this.is('rock') ? X - ease(t / 5) * 26 : X; E.visible = !this.is('rock') || t < 5; E.rock(w, this.list); const holes = Math.round((1 - this.hp) * this.holes.length); this.holes.forEach((m, i) => { m.visible = i < holes; });
    if (down > 0 && this.fell[0]! < 0) { this.fell[0] = this.is('fight') && this.v.live ? w : 0; if (this.is('fight')) { S.crash(1); S.creak(1, .7); } } const falls = this.is('mast') && t > (this.data.won ? .5 : 1.5), gone = falls || this.is('tangled', 'threat', 'gold', 'rock'); if (gone && this.fell[1]! < 0) this.fell[1] = this.is('mast') ? w : 0;
    E.fall(0, this.fell[0]! < 0 ? 0 : sat((w - this.fell[0]!) / 1.5), w); E.fall(1, this.fell[1]! < 0 ? 0 : sat((w - this.fell[1]!) / 2.2) * .999 + (w - this.fell[1]! > 2.2 ? 1 : 0), w);
    if (this.is('mast')) { const at = this.data.won ? .5 : 1.5; if (!this.data.won && this.once(.7)) { S.boom(1); this.effect('bang', X - 3, 1.2, FAR + .8, 1.6); this.smoke(X - 3, 1.2, FAR + 1, 4, 1.3); } if (this.once(at)) { S.boom(.9); S.crash(1); this.shake(1.4); this.effect('bang', X - .8, 2.6, FAR + .8, 2.4); this.flash = .7; this.smoke(X - .6, 2.4, FAR + 1, 6, 1.7, 3); } if (this.once(at + .4)) S.creak(1, .6); if (this.once(at + 1.7)) { S.splash(1); this.effect('splash', X + 8.5, SEA, FAR + 1, 2.6); this.effect('splash', X + 6, SEA, FAR + 1.4, 2); } }
    if ((over || this.hp < .5) && w > this.smoked) { this.smoked = w + (over ? .3 : .8); if (E.visible && !this.is('gold')) this.effect('puff', E.position.x + (h1(w) - .5) * 7, .4, FAR - .5, 1.6 + h1(w * 3), -1.2, 1.4); }
    this.poseTooth(t, w);

    // The own rail breaks part by part.
    if (L && L.hull !== this.hull) this.hull = L.hull; const lost = Math.floor((1 - this.hull) * BOARDS * .95 + .2); this.boards.forEach((b, i) => { const rank = Math.floor(((i * 7 + 3) % BOARDS)), bad = rank < lost; if (bad && !b.broken.visible) { const P = b.whole.position; if (this.is('fight')) { this.effect('bang', P.x, 1, P.z + .3, .8); this.smoke(P.x, .7, P.z + .4, 2, .7); } } b.broken.visible = bad; b.whole.visible = !bad; });

    // The cannons
    let dots = 0, rings = 0; const show = this.is('fight'), powder = this.data.powder as string | null; this.guns.forEach((G, i) => {
      const a = crew[i]; G.all.visible = !!a; G.cross.visible = false; if (!a) return; const { x, s } = this.spot(i, n), side = Math.min(.42, 4 / n), gx = x + side, aim = L?.aims[a.id] ?? 0, gun = L?.guns[a.id] ?? 'ready', yaw = Math.atan2(aim * SPAN - gx, -FAR), color = COLORS[a.color % COLORS.length]!, kick = Math.max(0, 1 - (w - G.kick) / .35); G.x = gx; G.yaw += (-yaw - G.yaw) * soft(16); G.all.position.set(gx, 0, kick * .5); G.all.scale.setScalar(s); G.barrel.rotation.set(.13 + kick * .1 - (gun === 'out' ? .42 : 0), G.yaw, 0); for (const m of G.band) m.color.copy(toColor(color));
      if (a.id === powder && !G.powder) { const m = G.powder = piece(200, 200, 100, 178, g => { g.translate(0, -84); paintIcon(g, 'powder'); }, { d: .2 }); this.scene.add(m); } if (G.powder) { G.powder.visible = a.id === powder; G.powder.position.set(gx + .35, 0, 1.6); G.powder.scale.setScalar(.62 * s); }
      if (gun === 'out' && show && Math.floor(w * 2.2 + i) !== Math.floor((w - dt) * 2.2 + i)) this.effect('puff', gx, 1.1, .1, .62, 0, 1);
      if (L?.warned.includes(a.id) && show) { G.cross.visible = true; G.cross.position.set(gx - side, 4.1 * s + .2, .9); G.cross.scale.setScalar((.8 + Math.sin(w * 11) * .1) * s); }
      if (!show || gun === 'out') return; const m = this.muzzle(i), to = AIM.set(aim * SPAN, -1.3, FAR + 1.6), high = 3.4; C.copy(toColor(color)); for (let k = 0; k < DOTS; k++) { const u = ((k + .4 + (gun === 'ready' ? (w * 1.6) % 1 : 0)) / (DOTS + .8)) ** 2.1; arc(P, m, to, u, high); D.position.copy(P); D.quaternion.copy(this.cam.quaternion); D.scale.setScalar(gun === 'ready' ? .55 + u * 1.25 : .32 + u * .7); D.updateMatrix(); this.dots.setMatrixAt(dots, D.matrix); this.dots.setColorAt(dots++, C); }
      D.position.copy(to); D.position.y += Math.sin(i * 2.4) * .3; D.quaternion.copy(this.cam.quaternion); D.scale.setScalar(gun === 'ready' ? 1.25 + Math.sin(w * 6 + i) * .1 : .8); D.updateMatrix(); this.rings.setMatrixAt(rings, D.matrix); this.rings.setColorAt(rings++, C);
    }); this.dots.count = dots; this.rings.count = rings; for (const m of [this.dots, this.rings]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    this.poseBalls(dt, L?.balls ?? [], slot); this.poseEffects(dt);
    this.flash = Math.max(0, this.flash - dt * 3.4); this.flares.intensity = this.flash * 40; this.amb.intensity = 1.6 + this.flash * .5; this.sun.color.set('#ffe9c4').lerp(RED, this.is('rock') ? 0 : .22);
    const R = this.rock; R.visible = this.is('rock'); if (this.is('rock')) { if (this.once(.02)) { for (let i = 0; i < 16; i++) this.effect('puff', (i % 8 - 3.5) * 3.4, 1 + Math.floor(i / 8) * 4.4, -9 - i * .3, 4.4 + h1(i) * 1.6, (i % 8 - 3.5) * 1.5, .5); } if (this.once(1.4)) S.creak(1, .5); if (this.once(2.2)) S.thunder(); }
  }
  /** He stands on his deck between the masts. At the end he is a parcel. */
  private poseTooth(t: number, w: number): void {
    const S = this.sound, tied = this.is('tangled', 'threat'), here = this.enemy.visible && !this.is('gold', 'rock'), x = this.X + .5, y = SEA + 2.35 * BIG + this.enemy.body.position.y; this.rope.visible = here && tied; if (!here) return this.hide('ironTooth'); const k = this.is('tangled') ? spring(sat(t / .7)) : 1, hop = tied ? Math.abs(Math.sin(w * 6)) * .12 : 0; if (this.is('tangled') && this.once(.05)) { S.whoosh(); S.pop(); }
    this.speaker('ironTooth', [x, y + hop, FAR - .15], { turn: -1, furious: !this.is('boast') || tied, armsUp: this.is('boast', 'tooth') && this.speaks('ironTooth') && Math.sin(w * 3) > 0, lean: tied ? Math.sin(w * 5) * .09 : 0 }); this.rope.position.set(x, y + hop - .25, FAR + .45); this.rope.rotation.z = Math.sin(w * 5) * .09; this.rope.scale.set(2.3 * k, 1.75, 1);
    if (this.is('boast') && this.once(1.6)) S.roar(.6, .8);
  }
  private poseBalls(dt: number, L: readonly Ball[], slot: ReadonlyMap<string, number>): void {
    const S = this.sound, late = this.seen === 0 && L.length > 2; for (const b of L) {
      if (b.n > this.seen) {
        this.seen = b.n; if (b.how || late) continue; const m = this.ballMeshes.find(q => !q.visible); if (!m) continue; const i = slot.get(b.by || b.at) ?? 0, G = this.guns[i]!, ours = !!b.by; const a = ours ? this.muzzle(i) : new THREE.Vector3(this.X + (h1(b.n) - .5) * 7, -.6, FAR + .7), to = ours ? new THREE.Vector3(b.to * SPAN, -1.4, FAR + .4) : new THREE.Vector3(G.x - .2, .9, .2);
        m.visible = true; this.flying.set(b.n, { n: b.n, m, t: b.t, how: 0, by: b.by, a, b: to, high: ours ? 3.4 : 6.5 }); if (ours) { G.kick = this.w; S.boom(.42); this.effect('bang', a.x, a.y + .1, a.z - .2, .62); this.effect('puff', a.x, a.y + .2, a.z, .6, 0, .8); this.flash = Math.max(this.flash, .3); } else { S.boom(.75); this.effect('bang', a.x, a.y, a.z + .3, 1.3); this.effect('puff', a.x, a.y, a.z + .4, 1.4); }
      }
      const f = this.flying.get(b.n); if (!f) continue; f.t += (b.t - f.t) * .15; if (b.how && !f.how) f.how = b.how;
    }
    for (const [n, f] of this.flying) {
      f.t += dt; const long = f.by ? FLIGHT : BACK, u = f.t / long, wrong = f.by ? f.how === 1 : f.how === 1; arc(f.m.position, f.a, f.b, Math.min(u, wrong ? 1.35 : 1), f.high); f.m.scale.setScalar(f.by ? 1 + u * .9 : 1.5 - u * .3); if (u < 1 || !f.how && u < 1.3) continue; if (wrong && u < (f.by ? 1.06 : 1.3)) continue;
      const P = f.m.position; if (f.how === 1) { if (f.by) { S.splash(.45); this.effect('splash', P.x, SEA, P.z + 1.6, 1.5); } else S.whoosh(); } else if (f.by) { S.crash(f.how === 3 ? .9 : .5); this.effect('bang', P.x, P.y, FAR + .9, f.how === 3 ? 2.3 : 1.25); this.smoke(P.x, P.y, FAR + 1, f.how === 3 ? 3 : 1, 1.2, 2); if (f.how === 3) { this.flash = Math.max(this.flash, .5); this.shake(.5); } } else if (f.how) { S.boom(1); S.crash(.8); this.effect('bang', P.x, 1.2, .8, 1.35); this.smoke(P.x, 1, .9, 3, .9, 1.4); this.shake(1.3); this.flash = Math.max(this.flash, .7); }
      f.m.visible = false; this.flying.delete(n);
    }
  }
}
const D = new THREE.Object3D(), P = new THREE.Vector3(), AIM = new THREE.Vector3(), C = new THREE.Color();
/** The way of a ball: k from 0 to 1. Later it falls on. */
function arc(out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, k: number, high: number): THREE.Vector3 { out.copy(a).lerp(b, k); out.y += 4 * high * k * (1 - k); return out; }
