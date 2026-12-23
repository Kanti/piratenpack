// The base of all stages that the server directs line by line. It moves the crew, Krakeel, everybody who speaks, the camera and the gold.
// A chapter only says where they are in each beat, and adds its own things.
import * as THREE from 'three';
import { lerp, sat } from './paintbox.js';
import { Figure, Talker, blinkAt, parrotState, textureOf, toColor, type Parrot, type Pirate } from './cardboard.ts';
import type { Cast } from './cast.ts';
import { ease, easeMore, type V3 } from './path.ts';
import { coinPicture, h1 } from './reef.ts';
import { moveSun, type Shot } from './renderer.ts';
import type { Mood as Music, Sound } from './sound.ts';
import { VOICES, type Voice } from '../games/lines.ts';
import type { Shout } from '../games/reef-slalom/lines.ts';
import type { ShipParts } from '../shared/drawing.ts';
import type { PlayerInfo } from '../shared/protocol.ts';
import type { ShowState, Who } from '../shared/show.ts';

export interface ShowView { clock: number; show: ShowState; live: unknown; crew: readonly PlayerInfo[]; ship: ShipParts }
export interface Kit { camera: THREE.PerspectiveCamera; sound: Sound; voice: Voice; cast: Cast; parrot: Parrot }
/** One place of the camera: position and point to look at. move: seconds to get there, 0 is a cut. push: so far it goes on to the point while it waits, from 0 to 1 */
export interface Pose { p: V3; b: V3; move?: number; fov?: number; push?: number; range?: number; focus?: number }
/** Where somebody stands. turn: 1 looks to the right, -1 to the left */
export interface Place { x: number; y?: number; z: number; turn?: number; gone?: boolean; cheer?: boolean; /** goes there without steps */ jump?: boolean; speed?: number; lean?: number; /** leans back, so a camera from above sees more than a hat */ tilt?: number; size?: number; row?: number }
export interface Perch { at: V3; tilt?: number; turn?: number; size?: number; gone?: boolean; fly?: boolean }
interface Actor { id: string; color: number; pirate: Pirate; slot: number; at: THREE.Vector3; way: number; hop: number; turn: number; seen: number }
interface Speaking { who: Talker; at: THREE.Vector3 }
const COINS = 70;
type P3 = [number, number, number];

export abstract class ShowStage {
  readonly scene = new THREE.Scene(); speakerX = .5;
  /** Real seconds since the start, for breath and waves */
  protected w = 0;
  /** Seconds since the beat started, and the same in the last picture */
  protected t = 0; protected before = 0; protected beat = '';
  protected v!: ShowView;
  protected actors = new Map<string, Actor>(); protected talkers: Partial<Record<Who, Talker>> = {};
  protected amb = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.9); protected sun = new THREE.DirectionalLight(0xffffff, 2);
  private bird = parrotState(); private birdAt = new THREE.Vector3(); private birdFrom = new THREE.Vector3(); private birdTo = new THREE.Vector3(NaN); private birdFlies = 9; private from: { p: P3; b: P3; fov: number } | null = null; private now: { p: P3; b: P3; fov: number } = { p: [0, 5, 15], b: [0, 3, 0], fov: 38 }; private pose: Pose | null = null; private posed = 0;
  private shakes = -9; private shakeSize = 1; private said = 0; private coins: THREE.InstancedMesh; private gold = 0; private goldAt = -99; private pays: { id: string; from: number; out: boolean }[] = []; private known = false; private aim = new THREE.Vector3();
  protected get cam(): THREE.PerspectiveCamera { return this.kit.camera; } protected get sound(): Sound { return this.kit.sound; } protected get voice(): Voice { return this.kit.voice; } protected get parrot(): Parrot { return this.kit.parrot; }

  constructor(protected kit: Kit) {
    const S = this.sun; S.castShadow = true; Object.assign(S.shadow.camera, { left: -24, right: 24, top: 22, bottom: -24, near: 1, far: 100 }); S.shadow.mapSize.set(1536, 1536); S.shadow.bias = -.001; S.shadow.normalBias = .1; this.scene.add(this.amb, S, S.target);
    const side = new THREE.MeshLambertMaterial({ color: toColor('#b07838') }), face = new THREE.MeshLambertMaterial({ map: textureOf(coinPicture()), emissive: toColor('#ffd670'), emissiveIntensity: .25 }), g = new THREE.CylinderGeometry(.33, .33, .07, 22); this.coins = new THREE.InstancedMesh(g, [side, face, face], COINS); this.coins.frustumCulled = false; this.coins.castShadow = true; this.coins.count = 0; this.scene.add(this.coins);
  }
  /** Somebody who speaks on this stage */
  protected add(who: Who, look: string, size = 1.2, k = 1.6): Talker { const T = this.talkers[who] = new Talker(look, k); T.G.scale.setScalar(size); T.prepare(); T.act(0, { op: 0 }); this.scene.add(T.G); return T; }

  // ---------------------------------------------------------------- What each chapter says
  protected abstract camera(beat: string): Pose;
  /** The place of player number i of n. Everybody walks there. */
  protected abstract place(i: number, n: number, id: string): Place;
  protected abstract perch(): Perch;
  /** Moves everything else. It runs before the figures. */
  protected abstract play(dt: number): void;
  protected abstract music(): Music;
  /** Turns the picture. Half a turn is upside down. */
  protected upside(): number { return 0; }
  protected sky = toColor('#16264e');
  /** 0 is dark */
  protected light(): number { return 1; }
  /** The place in the room where the sun shines */
  protected center(): THREE.Vector3 { return CENTER.set(this.now.b[0], 0, this.now.b[2]); }
  protected sunFrom = new THREE.Vector3(-12, 26, 22);

  // ---------------------------------------------------------------- Helpers
  /** The beat has just reached this moment. */
  protected once(at: number): boolean { return this.before < at && this.t >= at; }
  protected is(...beats: string[]): boolean { return beats.includes(this.beat); }
  protected shake(size = 1): void { this.shakes = this.w; this.shakeSize = size; }
  protected get data(): Record<string, unknown> { return this.v.show.data; }
  /** How much of the time for the players is left, from 1 to 0. Without a clock: null */
  protected get left(): number | null { const T = this.v.show.time; return T ? 1 - sat((this.v.clock - T.from) / Math.max(.1, T.to - T.from)) : null; }
  /** This one speaks now */
  protected speaks(who: Who): boolean { return !!this.voice.caption && this.v.show.say?.who === who; }
  protected actor(id: unknown): Actor | undefined { return typeof id === 'string' ? this.actors.get(id) : undefined; }
  protected cry(id: unknown, words: readonly Shout[], over = true): void { const a = this.actor(id) ?? [...this.actors.values()][0]; if (a) this.voice.shout(words, VOICES[a.color % VOICES.length]!, 0, over); }
  protected turnTo(G: THREE.Object3D, most = .5): void { G.rotation.y = Math.max(-most, Math.min(most, Math.atan2(this.cam.position.x - G.position.x, this.cam.position.z - G.position.z))) * .8; }
  /** Poses somebody who speaks. The mouth moves only while this one has the word. */
  protected speaker(who: Who, at: V3, o: { turn?: number; furious?: boolean; armsUp?: boolean; hop?: number; lean?: number } = {}): void {
    const T = this.talkers[who]; if (!T) return; const G = T.G, speaks = this.speaks(who); G.visible = true; T.act(this.w, { op: speaks ? this.voice.mouth : 0, furious: o.furious, armsUp: o.armsUp }); G.inner.scale.x = Math.abs(G.inner.scale.x) * (o.turn ?? 1);
    G.position.set(at[0], at[1] + (o.hop ?? 0) + (speaks ? Math.abs(Math.sin(this.w * 7)) * .04 : 0), at[2]); this.turnTo(G); G.rotation.z = (o.lean ?? 0) + Math.sin(this.w * 1.1 + at[0]) * .012 + (speaks && o.furious ? Math.sin(this.w * 9) * .03 : 0); if (speaks) this.speakerX = this.across(G.position.x, G.position.y + 2.4, G.position.z);
  }
  protected hide(who: Who): void { const T = this.talkers[who]; if (T) T.G.visible = false; }
  private across(x: number, y: number, z: number): number { return this.aim.set(x, y, z).project(this.cam).x / 2 + .5; }
  /** A place in the picture for each head, so that a paper can hang above it: x and y from 0 to 1 */
  heads(): { id: string; x: number; y: number }[] { return [...this.actors.values()].filter(a => a.pirate.G.visible).map(a => { const P = a.pirate.G; this.aim.set(P.position.x, P.position.y + 2.95 * P.scale.y, P.position.z).project(this.cam); return { id: a.id, x: this.aim.x / 2 + .5, y: .5 - this.aim.y / 2 }; }); }

  // ---------------------------------------------------------------- One picture
  update(v: ShowView, dt: number): Shot {
    this.v = v; this.w += dt; const s = v.show; if (s.beat !== this.beat) { this.beat = s.beat; const late = v.clock - s.at; this.t = this.before = late > 1.2 ? late : -.001; } this.before = this.t; this.t = Math.max(this.t, v.clock - s.at); Figure.budget = 1;
    if (this.parrot.G.parent !== this.scene) this.scene.add(this.parrot.G);
    if (s.say && s.say.n !== this.said) { const old = v.clock - s.say.at > 1.5; this.said = s.say.n; if (!old) { if (s.say.line) this.voice.say(s.say.line as Parameters<Voice['say']>[0], 4); else this.voice.call(s.say.text, 4, s.say.who === 'krakeel' || s.say.who === 'aunt'); } }
    this.moveCamera(dt); this.play(dt); this.poseCrew(dt); this.poseParrot(dt); this.poseCoins();
    moveSun(this.sun, this.sunFrom); this.sun.target.position.copy(this.center()); this.parrot.prepare(); for (const a of this.actors.values()) a.pirate.prepare(); for (const T of Object.values(this.talkers)) T.prepare();
    this.sound.music(this.music()); const d = Math.hypot(...this.now.p.map((q, i) => q - this.now.b[i]!)); return { focus: this.pose?.focus ?? d, range: this.pose?.range ?? 2.6, sky: this.sky, light: this.light() };
  }
  private moveCamera(dt: number): void {
    const to = this.camera(this.beat), key = JSON.stringify(to); if (JSON.stringify(this.pose) !== key) { this.from = this.known ? { p: [...this.now.p], b: [...this.now.b], fov: this.now.fov } : null; this.pose = to; this.posed = this.w; }
    const F = this.from, move = to.move ?? 1.6, k = !F || move <= 0 ? 1 : easeMore((this.w - this.posed) / move), push = (to.push ?? .03) * ease((this.w - this.posed) / 14), sway = Math.sin(this.w * .16) * .18, p = [0, 1, 2].map(i => lerp(to.p[i]!, to.b[i]!, push)) as P3; p[0] += sway;
    this.now = F ? { p: [0, 1, 2].map(i => lerp(F.p[i]!, p[i]!, k)) as P3, b: [0, 1, 2].map(i => lerp(F.b[i]!, to.b[i]!, k)) as P3, fov: lerp(F.fov, to.fov ?? 38, k) } : { p, b: [...to.b], fov: to.fov ?? 38 };
    const cam = this.cam, P = [...this.now.p] as P3, B = this.now.b; if (cam.aspect < 1.25) for (const i of [0, 1, 2]) P[i]! += (P[i]! - B[i]!) * .35;
    const u = this.w - this.shakes; if (u < .4) { const q = (1 - u / .4) * this.shakeSize; P[1] += Math.sin(this.w * 90) * .14 * q; P[0] += Math.cos(this.w * 77) * .10 * q; } void dt;
    cam.fov = this.now.fov; cam.position.set(...P); cam.lookAt(...B); { const a = this.upside(); if (a) cam.rotateZ(a); } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  private poseCrew(dt: number): void {
    const crew = this.v.crew, n = crew.length;
    for (const c of crew) { const pirate = this.kit.cast.get(c); let a = this.actors.get(c.id); if (!a) { const used = new Set([...this.actors.values()].map(q => q.slot)); let slot = 0; while (used.has(slot)) slot++; this.actors.set(c.id, a = { id: c.id, color: c.color, pirate, slot, at: new THREE.Vector3(NaN), way: 0, hop: -9, turn: 1, seen: this.w }); } a.pirate = pirate; if (pirate.G.parent !== this.scene) this.scene.add(pirate.G); }
    for (const [id, a] of this.actors) if (!crew.some(c => c.id === id)) { if (a.pirate.G.parent === this.scene) a.pirate.G.removeFromParent(); this.actors.delete(id); }
    // The slots stay the same when somebody leaves. The places go from 0 to n - 1.
    [...this.actors.values()].sort((a, b) => a.slot - b.slot).forEach((a, i) => {
      const G = a.pirate.G, to = this.place(i, n, a.id), goal = GOAL.set(to.x, to.y ?? 0, to.z), mood = this.v.show.moods[a.id] ?? 'calm', here = crew.find(c => c.id === a.id)?.here !== false; if (!this.known || Number.isNaN(a.at.x) || to.jump) a.at.copy(goal);
      const d = Math.hypot(goal.x - a.at.x, goal.z - a.at.z), speed = to.speed ?? Math.max(4.6, d * 1.5), step = Math.min(d, speed * dt), moves = d > .03; if (moves) { a.at.x += (goal.x - a.at.x) / d * step; a.at.z += (goal.z - a.at.z) / d * step; a.way += step; if (Math.abs(goal.x - a.at.x) > .15) a.turn = goal.x > a.at.x ? 1 : -1; } else { a.way = Math.ceil(a.way / 1.35 - .01) * 1.35; a.turn = to.turn ?? a.turn; } a.at.y += (goal.y - a.at.y) * (1 - Math.exp(-dt * 12));
      const joy = mood === 'joy' && !moves ? Math.abs(Math.sin(this.w * 6.5 + i)) * .16 : 0, hop = this.w - a.hop, jump = hop < .4 ? Math.sin(hop / .4 * Math.PI) * .6 : 0, foot = Math.sin(a.way / 1.35 * Math.PI);
      G.visible = !to.gone; G.position.set(a.at.x, a.at.y + (moves ? Math.abs(foot) * .42 : 0) + joy + jump, a.at.z); G.scale.setScalar(to.size ?? 1); a.pirate.act(this.w, { dir: a.turn, look: Math.sin(this.w * .8 + i * 1.9), cheer: to.cheer, mood, row: to.row }); this.turnTo(G); G.rotation.x = to.tilt ?? 0; G.rotation.z = (moves ? foot * -.09 : 0) + (to.lean ?? 0) + (here ? 0 : .14);
      if (moves && Math.floor(a.way / 1.35) !== Math.floor((a.way - step) / 1.35)) this.sound.step(.35);
    }); this.known = true;
  }
  /** A small jump */
  protected jump(id: unknown): void { const a = this.actor(id); if (a) a.hop = this.w; }

  /** He flies to each new perch on his own. */
  private poseParrot(dt: number): void {
    const S = this.bird, G = this.parrot.G, to = this.perch(), speaks = this.speaks('krakeel'), goal = GOAL.set(...to.at); G.visible = !to.gone; if (Number.isNaN(this.birdTo.x)) { this.birdAt.copy(goal); this.birdTo.copy(goal); }
    if (this.birdTo.distanceTo(goal) > .9) { this.birdFrom.copy(this.birdAt); this.birdFlies = 0; } this.birdTo.copy(goal); const far = this.birdFrom.distanceTo(goal), long = Math.min(2.2, .7 + far * .07), k = easeMore(this.birdFlies / long); this.birdFlies += dt; const flies = this.birdFlies < long; if (flies) { this.birdAt.copy(this.birdFrom).lerp(goal, k).y += Math.sin(k * Math.PI) * Math.min(2.6, far * .22); } else this.birdAt.copy(goal);
    S.t = this.w; S.op = speaks ? this.voice.mouth : 0; S.blink = blinkAt(this.w, 9); S.head = 0; S.flight = flies || to.fly ? 1 : 0; S.turn = flies ? .14 : 0; S.dir = flies ? (goal.x > this.birdFrom.x ? 1 : -1) : to.turn ?? -1; G.position.copy(this.birdAt); if (to.fly) G.position.y += Math.sin(this.w * 3) * .12; G.scale.setScalar(to.size ?? 1.35); G.rotation.z = 0; G.rotation.x = to.tilt ?? 0; this.turnTo(G); this.parrot.act(S); if (speaks) this.speakerX = this.across(G.position.x, G.position.y + .5, G.position.z);
  }
  /** Gold falls from above into the pockets. When somebody must pay, it flies away. */
  private poseCoins(): void {
    const g = this.v.show.gold; if (g && g.n !== this.gold) { this.gold = g.n; this.goldAt = this.w - Math.min(9, Math.max(0, this.v.clock - g.at)); this.pays = []; const most = Math.max(1, ...g.list.map(q => Math.abs(q[1]))), each = Math.max(1, Math.floor(COINS / Math.max(1, g.list.length))); g.list.forEach(([id, n], i) => { const k = Math.min(each, Math.max(1, Math.round(Math.abs(n) / most * 7))); for (let j = 0; j < k; j++) this.pays.push({ id, from: i * .07 + j * .13, out: n < 0 }); }); }
    const u = this.w - this.goldAt; let n = 0; if (u < 4) for (const [i, c] of this.pays.entries()) {
      const a = this.actors.get(c.id), q = (u - c.from) / .62; if (!a || q <= 0 || n >= COINS) continue; if (q >= 1) { if (q - .03 < 1 && i % 2 === 0) this.sound.coin(i); continue; }
      const P = a.pirate.G.position, side = (h1(i + 5) - .5) * 1.5, k = c.out ? 1 - q : q; DUMMY.position.set(P.x + side * (1 - k), P.y + 1.3 + (1 - k * k) * 6.4, P.z + .5); DUMMY.rotation.set(Math.PI / 2 + u * 9 + i, u * 5 + i, 0); DUMMY.scale.setScalar(1); DUMMY.updateMatrix(); this.coins.setMatrixAt(n++, DUMMY.matrix); if (q < .05) a.hop = this.w - .02;
    }
    this.coins.count = n; this.coins.instanceMatrix.needsUpdate = true;
  }
  /** Frees the memory. The figures of the players and the parrot go on in the next scene. */
  dispose(): void {
    for (const a of this.actors.values()) if (a.pirate.G.parent === this.scene) a.pirate.G.removeFromParent(); if (this.parrot.G.parent === this.scene) this.parrot.G.removeFromParent(); for (const T of Object.values(this.talkers)) T.dispose(); this.sun.shadow.map?.dispose(); this.coins.dispose();
    this.scene.traverse(o => { if (!(o instanceof THREE.Mesh)) return; o.geometry.dispose(); for (const m of [o.material, o.customDepthMaterial].flat() as (THREE.MeshLambertMaterial | undefined)[]) { m?.map?.dispose(); m?.dispose(); } }); this.scene.clear();
  }
}
const CENTER = new THREE.Vector3(), GOAL = new THREE.Vector3(), DUMMY = new THREE.Object3D();
/** Places side by side, in one or two rows. The middle is x, and nobody hides anybody. */
export function rows(i: number, n: number, x: number, z: number, wide: number, deep = 1.5, most = 2.0): { x: number; z: number } {
  const back = n > 6 ? Math.floor(n / 2) : 0, front = n - back, inBack = i >= front, k = inBack ? i - front : i, m = inBack ? back : front, step = Math.min(most, wide / Math.max(1, m)); return { x: x + (k - (m - 1) / 2) * step + (inBack && back === front ? step / 2 : 0), z: z - (inBack ? deep : 0) };
}
