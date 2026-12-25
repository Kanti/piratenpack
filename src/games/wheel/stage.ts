// The afterdeck of the ship, seen from behind: the large wheel in the middle, and the fork of the way on the horizon. It comes nearer while the crew fights.
import * as THREE from 'three';
import { ART, TAU, beam, form, lerp, reseed, rr, sat, sp, type G2, type Point, type Tones } from '../../stage/paintbox.js';
import { cardboard, drawing, lambert, piece, textureOf, toColor, type Card } from '../../stage/cardboard.ts';
import { HAT_SIZE, captainsHat, seatOf, wearsHat } from '../../stage/crew.ts';
import type { PlayerInfo } from '../../shared/protocol.ts';
import { CAPTAINS_HAT, withCaptainsHat } from '../../shared/outfit.ts';
import { billow } from '../../stage/mist.ts';
import { paintPart } from '../../stage/drawing.ts';
import { DAWN } from '../../stage/harbor.ts';
import { lantern } from '../../stage/inn.ts';
import { paintIcon } from '../../stage/icons.ts';
import { ease, easeMore } from '../../stage/path.ts';
import { Rock, buildOpenSea, buildSky, h1 } from '../../stage/reef.ts';
import { surface } from '../../stage/ship.ts';
import { ShowStage, type Kit, type Perch, type Place, type Pose } from '../../stage/show-stage.ts';
import type { Mood as Music } from '../../stage/sound.ts';
import type { Drawing } from '../../shared/drawing.ts';
import type { LiveWheel } from './rules.ts';

const cut = (g: G2, P: readonly Point[], c: Tones, ink = 5) => form(g, sp(P), { c, ink, n: 14 });
const box = (x: number, y: number, w: number, h: number): Point[] => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];
const WOOD: Tones = ['#dcae80', '#b98258', '#7e4732'], DARK: Tones = ['#a8704a', '#8a5a4c', '#4c2c48'], SEA_Y = -4.2, FAR = -128, NEAR = -40, SIGN = 7.5;
/** The wheel, and the step on which the first one stands */
const HELM = { y: 1.8, z: 1.5, step: 1.62 }, SAIL = { w: 12.5, h: 7.4, y: 13.2, z: -9.6 };

const LOOKS: Record<string, Pose> = {
  drift: { p: [0, 3.3, 10.4], b: [0, 2.5, 0], push: .10 }, fork: { p: [0, 6.2, 9.0], b: [0, 4.4, -20], move: 1.7, push: .05 }, quarrel: { p: [0, 5.0, 15.6], b: [0, 3.7, 0], move: 1.7 },
  crank: { p: [0, 4.9, 14.6], b: [0, 3.9, 0], move: 1.2, push: .05 }, crown: { p: [0, 4.6, 10.6], b: [0, 4.0, 0], move: 1.1, push: .06 }, question: { p: [0, 5.3, 16.0], b: [0, 4.6, 0], move: 1.5 }, turn: { p: [0, 5.6, 17.4], b: [0, 5.0, 0], move: 1.7, push: .04 },
};
const VIEW: Record<string, string> = { grab: 'crank', stop: 'crank', north: 'turn', south: 'turn', around: 'turn' };

/** A bank of fog, cut from paper */
const puff = (g: G2, i: number): void => {
  reseed(300 + i * 9); const B = Array.from({ length: 7 }, (_, k) => { const u = k / 6 * 2 - 1; return [u * 205, 34 - Math.sqrt(1 - u * u * .8) * 74 + rr(-14, 14), 74 + (1 - u * u) * 34 + rr(-8, 14)] as const; });
  billow(g, B, ([['#dcccc0', '#b9a4ac', '#7d6f90'], ['#cbbcbf', '#a593a4', '#6c6285'], ['#e2d6c8', '#c4b2b4', '#8a7c9a']] as const)[i % 3]!, '#3a3444');
};
/** Two boards on a post. They point to both sides. */
const signpost = (g: G2): void => { beam(g, 0, 10, 0, -470, 24, WOOD); for (const [s, y, icon] of [[-1, -380, 'fogWay'], [1, -230, 'reefWay']] as const) { cut(g, ([[-60, -62, 1], [150, -70, 1], [226, 0, 1], [150, 66, 1], [-60, 60, 1]] as Point[]).map(q => [q[0]! * s, q[1]! + y, 1] as Point), ['#fffdf2', '#f3dfb4', '#b98a5c'], 7); g.save(); g.translate(s * 62, y); g.scale(.54, .54); paintIcon(g, icon); g.restore(); } };
const railing = (g: G2): void => { for (let x = -400; x < 440; x += 80) { cut(g, [[x - 12, 0, 1], [x - 17, -34], [x - 8, -56], [x - 16, -84], [x - 10, -104, 1], [x + 10, -104, 1], [x + 16, -84], [x + 8, -56], [x + 17, -34], [x + 12, 0, 1]], WOOD, 4); } cut(g, box(-446, -124, 892, 24), ['#e6bb8e', '#c89468', '#7e4732']); cut(g, box(-446, -12, 892, 16), DARK, 4); };

export class WheelStage extends ShowStage {
  private outside = new THREE.Group(); private sea = buildOpenSea(DAWN); private skyModel = buildSky(DAWN); private fork = new THREE.Group(); private puffs: Card[]; private rocks: Rock[]; private helm: Card; private hat: Card; private lamps: Card[]; private sail: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>; private cloth: Drawing | null | undefined = null; private furled: Card;
  private turned = 0; private speed = 0; private went = 0; private travel = 0; private lean = 0; private clicks = 0; private boss = ''; private spun = new Map<string, number>();
  constructor(kit: Kit) {
    super(kit); const sc = this.scene, put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number, into: THREE.Object3D = sc): T => { m.position.set(x, y, z); into.add(m); return m; }; sc.fog = new THREE.Fog(toColor('#e8b0a0'), 60, 210); this.sky = toColor('#8c7ca0');
    this.amb.color.set('#ffeedd'); this.amb.groundColor.set('#8a7090'); this.amb.intensity = 1.9; this.sun.color.set('#ffe2b4'); this.sun.intensity = 1.9; this.sunFrom.set(-14, 24, 20);
    put(this.outside, 0, 0, 0); put(this.sea, 0, SEA_Y, 0, this.outside); put(this.skyModel, 0, SEA_Y - 2, 0, this.outside);
    // The deck: The boards run to the bow.
    const planks = textureOf(drawing(1200, 700, g => { reseed(5); for (let r = 0, x = 0; x < 1200; r++, x += 60) for (let y = -rr(0, 240); y < 700;) { const w = rr(200, 380); form(g, sp(box(x, y, 61, w - 3)), { raw: 1, c: ['#dcae80', ['#d4a678', '#cf9f70', '#e0b488', '#c8966a'][Math.floor(rr(0, 4))]!, '#b98258'] }); g.fillStyle = 'rgba(74,38,72,.5)'; g.fillRect(x, y, 3, w); g.fillRect(x, y + w - 4, 61, 4); y += w; } }, 1));
    const floor = (w: number, d: number, z: number, y: number, u: number) => { const geo = new THREE.PlaneGeometry(w, d); const U = geo.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < U.count; i++) U.setX(i, .5 + (U.getX(i) - .5) * u); const m = put(new THREE.Mesh(geo, lambert({ map: planks })), 0, y, z); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; }; planks.wrapS = THREE.RepeatWrapping; floor(26, 13, 2.4, 0, 1.6);
    // The main deck is lower, and it ends in the bow.
    { const V: number[] = [], U: number[] = [], I: number[] = [], n = 14; for (let i = 0; i <= n; i++) { const k = i / n, b = 9.2 * Math.sqrt(Math.max(0, 1 - k ** 2.4)), z = lerp(-4, -25, k); V.push(-b, -1.7 + k * k * 1.5, z, b, -1.7 + k * k * 1.5, z); U.push(.5 - b / 14, k * 2, .5 + b / 14, k * 2); if (i < n) { const a = i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } planks.wrapT = THREE.RepeatWrapping; const m = put(new THREE.Mesh(surface(V, I, U), lambert({ map: planks, side: THREE.DoubleSide })), 0, 0, 0); m.receiveShadow = true;
      for (const s of [-1, 1]) { const P = Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return new THREE.Vector3(s * 9.2 * Math.sqrt(Math.max(0, 1 - k ** 2.4)), -.55 + k * k * 1.6, lerp(-4, -25, k)); }), r = put(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 40, .2, 6), lambert({ color: toColor('#1f9486') })), 0, 0, 0); r.castShadow = true; } }
    const bow = put(new THREE.Mesh(new THREE.CylinderGeometry(.12, .3, 9, 8), lambert({ color: toColor('#a8704a') })), 0, 1.9, -28); bow.rotation.x = -1.15;
    // Mast, yard, ropes, and the sail that waits for a course
    const pole = (r: number, R: number, h: number) => new THREE.Mesh(new THREE.CylinderGeometry(r, R, h, 12), lambert({ color: toColor('#b98258') })); put(pole(.34, .44, 26), 0, 10, -10).castShadow = true; const yard = put(pole(.17, .17, 14.6), 0, SAIL.y, -9.8); yard.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) for (const [k, z] of [[0, -7.4], [1, -9.8], [2, -12.2]] as const) { const from = new THREE.Vector3(s * (9.0 - k * .3), -1, z), to = new THREE.Vector3(s * .3, 21, -10), m = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, from.distanceTo(to), 5), lambert({ color: toColor('#7e4732') })); m.position.copy(from).add(to).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP, to.sub(from).normalize()); sc.add(m); }
    this.furled = put(piece(1330, 130, 665, 60, g => { reseed(8); const P: Point[] = []; for (let i = 0; i <= 12; i++) P.push([-630 + i * 105, -34 + (i % 2) * 9]); for (let i = 12; i >= 0; i--) P.push([-630 + i * 105, i % 2 ? 40 : 12]); cut(g, P, ['#fffdf2', '#fbf0d6', '#c9b8a0']); for (let i = 0; i < 12; i += 2) cut(g, box(-636 + i * 105, -40, 12, 58), DARK, 3); }, { d: .4, k: 1 }), 0, SAIL.y - .2, -9.45);
    { const V: number[] = [], U: number[] = [], I: number[] = [], nx = 12, ny = 8; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx - .5, v = j / ny; V.push(u * SAIL.w * (1 + v * .1), -v * SAIL.h - .25 * Math.cos(u * Math.PI) * v, -Math.sin(v * Math.PI * .85) * Math.cos(u * 2.6) * 2.1); U.push(1 - i / nx, 1 - v); if (i < nx && j < ny) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } } this.sail = put(new THREE.Mesh(surface(V, I, U), lambert({ side: THREE.DoubleSide, alphaTest: .5 })), 0, SAIL.y, SAIL.z); this.sail.castShadow = true; }
    const R = piece(900, 150, 450, 134, railing, { d: .2, k: 1 }); for (const x of [-9, 0, 9]) { const m = x ? piece(900, 150, 450, 134, railing, { d: .2, k: 1 }) : R; put(m, x, 0, -4); } for (const s of [-1, 1]) { const m = put(piece(900, 150, 450, 134, railing, { d: .2, k: 1 }), s * 11.4, 0, 1.6); m.rotation.y = s * -1.35; }
    this.lamps = [-1, 1].map(s => { put(piece(80, 420, 40, 404, g => { beam(g, 0, 0, 0, -390, 20, WOOD); cut(g, box(-30, -20, 60, 22), DARK, 4); }, { d: .24 }), s * 8.3, 0, -3.5); return put(piece(120, 190, 60, 10, g => lantern(g, 0, 0, 26), { d: .1, glow: .55 }), s * 7.75, 3.75, -3.3); });
    // The wheel with its foot, and the step behind it
    put(piece(300, 150, 150, 134, g => { cut(g, box(-120, -115, 240, 115), DARK); cut(g, box(-134, -126, 268, 22), WOOD); }, { d: 1.3 }), 0, 0, HELM.z - .7).scale.y = 1.32; put(piece(120, 230, 60, 214, g => { cut(g, [[-44, 0, 1], [-20, -46], [-15, -176, 1], [15, -176, 1], [20, -46], [44, 0, 1]], WOOD); }, { d: .3 }), 0, 0, HELM.z + .02);
    { const r = ART.places.wheel; this.helm = put(cardboard(r, r.w, r.h, r.ox, r.oy), 0, HELM.y, HELM.z + .28); this.helm.inner.scale.setScalar(1.36); this.helm.inner.position.multiplyScalar(1.36); }
    this.hat = put(piece(260, 170, 118, 164, g => captainsHat(g, 0, 0, ...HAT_SIZE), { d: .1, k: 1.7, glow: .1 }), 0, 9, 0); this.hat.visible = false;
    // The fork: a rock with a signpost, the fog on the left, the teeth of the reef on the right
    put(this.fork, 0, SEA_Y, FAR, this.outside); const S = put(piece(500, 520, 250, 490, signpost, { d: .5, k: 1.3, glow: .25 }), SIGN, 2.6, .5, this.fork); S.scale.setScalar(2.4);
    this.rocks = Array.from({ length: 13 }, (_, i) => { const m = new Rock(i); this.fork.add(m); if (i < 3) m.pose(SIGN + [0, -4.2, 4.4][i]!, 0, [0, 1.4, 1.2][i]!, [5.2, 3.2, 3.4][i]!, 1); else m.pose(24 + (i - 3) * 4.2 + h1(i) * 3, 0, -9 + ((i * 7) % 10 + h1(i + 4) * .6) * 2, 3.4 + h1(i + 9) * 3.6, 1); return m; });
    this.puffs = Array.from({ length: 13 }, (_, i) => put(piece(640, 330, 320, 226, g => puff(g, i), { d: .3, k: .7, n: 1, glow: .3, cast: false }), -15 - i * 3.6 - h1(i) * 4, 1.4 + h1(i + 3) * 6.4 * Math.min(1, i / 3), -8 + h1(i + 7) * 20, this.fork)); this.puffs.forEach((m, i) => m.scale.setScalar(2.1 + h1(i + 2) * 1.3));
  }

  protected camera(beat: string): Pose { const L = LOOKS[VIEW[beat] ?? beat] ?? LOOKS.crank!, n = this.v.crew.length; return n > 7 && L.p[2] > 14 ? { ...L, p: [0, L.p[1] + .4, L.p[2] + 2.4] } : L; }
  private get live(): LiveWheel | null { return this.v.live as LiveWheel | null; }
  protected place(i: number, n: number, id: string): Place {
    const side = i % 2 ? 1 : -1, k = i >> 1; if (this.is('drift', 'fork', 'quarrel', '')) return { x: side * (3.5 + k * 1.55), z: 1.3 + (k % 2) * 1.2, turn: this.is('fork') ? undefined : -side, cheer: this.is('quarrel') && Math.sin(this.w * 3 + i * 2.2) > .5 };
    const L = this.live, q = L ? L.order.indexOf(id) : i, race = this.is('grab', 'crank'), row = race ? (this.spun.get(id) ?? 0) * TAU : undefined; if (q <= 0) return { x: 0, y: HELM.step, z: HELM.z - .75, turn: 1, row: race ? row : this.is('north', 'south', 'around') ? this.turned : undefined, speed: 11, cheer: this.is('crown') && this.t > 1.2 && this.t < 3.4 };
    // The nearer to the wheel, the more circles
    const s = q % 2 ? -1 : 1, j = (q - 1) >> 1, wide = n > 7 ? 1.42 : 1.62; return { x: s * (2.75 + j * wide), z: 2.1 - (j % 2) * 1.0, turn: -s, row, speed: 7.5, lean: race ? s * .07 : 0, cheer: this.is('north', 'south', 'around') || (this.is('question') && Math.sin(this.w * 2.6 + q * 1.7) > .35) };
  }
  /** The hat of the captain is ready before the loose one lands. */
  protected override wearsLater(c: PlayerInfo): PlayerInfo { return this.is('crown') && c.id === this.data.captain ? { ...c, outfit: withCaptainsHat(c.outfit) } : c; }
  protected perch(): Perch { return this.is('drift') && this.t < 9 ? { at: [2.6, 1.32, -3.9], turn: -1, size: 1.45 } : { at: [-8.3, 4.0, -3.4], turn: 1, size: 1.5 }; }
  protected music(): Music { const left = this.left, race = this.is('crank'); return { speed: race ? lerp(13, 22, 1 - (left ?? 0)) : 9, race, ending: -1, storm: 0, film: true, wood: .55 }; }

  protected play(dt: number): void {
    const w = this.w, t = this.t, S = this.sound, L = this.live, beat = this.beat, leaves = this.is('north', 'south', 'around'), dir = this.is('north') ? -1 : 1, after = this.is('stop', 'crown', 'question') || leaves, k = this.is('crank') ? 1 - (this.left ?? 0) : after ? 1 : 0;
    for (const [id, n] of Object.entries(L?.turns ?? {})) { const a = this.spun.get(id) ?? 0; this.spun.set(id, a + (n - a) * (1 - Math.exp(-dt * 9))); }

    // The wheel: first the sea turns it, then the one who stands there
    const boss = L?.order[0] ?? '', now = this.spun.get(boss) ?? 0, alone = this.is('drift', 'fork', 'quarrel') ? 1.5 + Math.sin(w * .7) * 1.1 : 0; if (boss !== this.boss) { if (this.is('crank') && this.boss) { S.step(1); this.jump(this.boss); } this.boss = boss; this.speed *= .4; } const want = this.is('crank') ? Math.max(0, (now - (this.went || now)) / Math.max(.001, dt)) * TAU : leaves ? -dir * 5.5 * (1 - sat((t - .8) / 1.4)) * (t > .15 ? 1 : 0) : alone; this.went = now; this.speed += (want - this.speed) * (1 - Math.exp(-dt * (this.is('stop') ? 14 : 5))); this.turned += Math.max(-16, Math.min(16, this.speed)) * dt; this.helm.inner.rotation.z = -this.turned;
    { const c = Math.floor(this.turned / (TAU / 8)); if (c !== this.clicks) { this.clicks = c; if (this.is('crank', 'drift', 'fork') || leaves) S.step(this.is('crank') ? .5 : .28); } } if (this.is('stop') && this.once(.02)) { S.crash(.5); this.shake(.7); } if (this.is('grab') && this.once(.05)) S.whoosh();

    // The sea goes past. The fork comes nearer, and at the end it slides to the side.
    const flow = beat === '' ? 0 : lerp(1.2, 3.4, k), away = leaves ? easeMore((t - .5) / 5.5) : 0; this.travel += (flow + away * 5) * dt; this.sea.position.z = this.travel; this.sea.move(w, this.cam.position.z - this.travel); this.fork.position.set(-dir * away * (this.is('around') ? 120 : 46), SEA_Y, lerp(FAR, NEAR, lerp(ease(k), k, .6)) + away * 9); this.fork.rotation.y = dir * away * .25;
    this.lean += ((leaves ? dir * .11 * Math.sin(sat((t - .4) / 6) * Math.PI) : 0) - this.lean) * (1 - Math.exp(-dt * 3)); this.outside.rotation.z = this.lean + Math.sin(w * .72) * .013; this.outside.position.y = Math.sin(w * .55) * .12; this.outside.position.x = 0; this.skyModel.position.x = -dir * away * 5; this.skyModel.clouds.forEach((m, i) => { m.position.x = (i ? 24 : -18) + Math.sin(w * .012 + i) * 12 - dir * away * (this.is('around') ? 30 : 14); });
    this.puffs.forEach((m, i) => { m.position.x = -15 - i * 3.6 - h1(i) * 4 + Math.sin(w * .22 + i * 1.7) * 1.4; }); this.lamps.forEach((m, i) => { m.rotation.z = Math.sin(w * 1.1 + i * 2) * .06 - this.lean * 1.4; });

    // The sail opens when the course is clear.
    const drops = leaves ? ease((t - 1.0) / .7) : 0; this.sail.visible = drops > .01; this.sail.scale.set(1, Math.max(.02, drops), Math.max(.05, drops * (1 + Math.sin(w * 2.3) * .05))); this.furled.visible = drops < .5; if (leaves && this.once(1.0)) S.whoosh(); if (leaves && this.once(1.55)) { S.crash(.3); this.shake(.35); }
    const sail = this.v.ship.sail; if (this.cloth !== sail) { this.cloth = sail; const m = this.sail.material; m.map?.dispose(); m.map = textureOf(sail ? paintPart('sail', sail, 1) : drawing(600, 380, g => { reseed(7); g.fillStyle = '#f3e6c8'; g.fillRect(0, 0, 600, 380); for (let x = 60; x < 600; x += 60) { g.fillStyle = 'rgba(140,110,100,.25)'; g.fillRect(x, 0, 3, 380); } cut(g, [[120, 90, 1], [200, 84, 1], [206, 160, 1], [126, 166, 1]], ['#c98a6a', '#b9785a', '#7e4732'], 3); }, 1)); m.needsUpdate = true; }

    // The hat falls from the sky. When the figure of the captain has it on, the loose one goes.
    const H = this.hat, a = this.actor(this.data.captain); H.visible = false; if (this.is('crown', 'question') && a) {
      const G = a.pirate.G, seat = seatOf(a.pirate.id), land = G.position.y + seat.up * G.scale.y, u = t / 1.05, y = u < 1 ? lerp(land + 7, land, u * u) : land + Math.abs(Math.sin((u - 1) * 7)) * .35 * Math.exp(-(u - 1) * 4); if (this.once(1.05)) { S.step(1.4); S.win(); this.jump(a.id); this.shake(.3); } if (this.is('crown') && (t < 1.05 || !wearsHat(a.pirate.id, CAPTAINS_HAT)) && t < 5) { H.visible = t > .05; H.position.set(G.position.x, y, G.position.z + .12); H.scale.set(seat.wide * G.scale.y * a.turn, seat.high * G.scale.y, 1); H.rotation.set(0, G.rotation.y, u < 1 ? (1 - u) * 2.2 : 0); }
    }
    if (leaves && this.once(2.2)) for (const c of this.v.crew.slice(0, 3)) this.cry(c.id, ['s9'], false);
  }
}
const UP = new THREE.Vector3(0, 1, 0);
