// Draws the start of the evening: the tavern, where everybody comes in and chooses a figure, and the intro that leads to the ship.
// One single shot: along the counter, through the door, over the quay to the wreck. The server runs the clock.
import * as THREE from 'three';
import { lerp, sat, smooth } from '../../stage/paintbox.js';
import { Figure, Innkeeper, blinkAt, cardboard, parrotState, textureOf, toColor, type Card, type Parrot, type Pirate } from '../../stage/cardboard.ts';
import { headsOf, type Cast } from '../../stage/cast.ts';
import { tallOf } from '../../stage/crew.ts';
import { DOORWAY, LAMPS, NIGHT, PILE, POST, ROOM, SEA_LEVEL, buildPlanks, buildQuay, buildShore, buildTavern, buildWreck } from '../../stage/harbor.ts';
import { ease, easeMore, pathAt, type Shots } from '../../stage/path.ts';
import { buildOpenSea, buildSky, coinPicture, h1, splashPicture, starCards } from '../../stage/reef.ts';
import { moveSun, type Shot } from '../../stage/renderer.ts';
import type { Sound } from '../../stage/sound.ts';
import type { PlayerInfo } from '../../shared/protocol.ts';
import type { ReefView } from '../reef-slalom/stage.ts';
import { VOICES, type Voice } from '../lines.ts';
import { YardStage, type Mate } from '../shipyard/stage.ts';
import { AT_THE_SHIP, BANG, CATCH, CRACK, CUES, CURTAIN, DOOR, END, DROP, KRAKEEL, LANDS, PLANKS, PLASH, RUN, RUN_FOR, RUN_GAP, SLAM, THROW, TO_THE_SHIP, moodAt } from './timing.ts';

type Spot = readonly [x: number, z: number];
/** Places in the tavern. The first ones are near the counter, and nobody hides Berta. */
const TABLES: readonly Spot[] = [[-1.1, .7], [4.1, .7], [-2.9, .8], [4.7, 2.3], [-2.0, 2.3], [3.3, 2.4], [-.2, 2.4], [5.6, .5], [1.0, 2.5], [2.15, 2.3]];
const ON_THE_QUAY: readonly Spot[] = [[15.6, 1.0], [13.6, 1.1], [16.7, 2.7], [11.8, 1.0], [14.6, 2.8], [12.7, 2.8], [19.6, 2.2], [18.3, 3.2], [10.9, 2.7], [21.2, 1.2]];
const AT_THE_WRECK: readonly Spot[] = [[37.0, 1.6], [42.2, 1.8], [35.2, 1.9], [43.9, 1.9], [36.2, 3.4], [43.1, 3.4], [34.3, 3.5], [38.2, 3.4], [45.0, 3.5], [33.3, 2.1]];
const DOOR_AT: Spot = [ROOM.right + .1, (DOORWAY.back + DOORWAY.front) / 2], STEP: Spot = [ROOM.right + 1.6, .9], OUTSIDE: Spot = [ROOM.right + 3.2, -.4];
const SHIP = { x: 39.6, y: .1, z: -6.4, turn: .13, size: 1.12 };
const COMES_IN = 1.9, TADA = CUES.find(c => c[1] === 'h5')![0], GOLD = CUES.find(c => c[1] === 'h3')![0];
const TAVERN = { p: [-1.5, 4.45, 14.2], b: [-1.5, 3.0, 0] } as const;
const CAMERA: Shots = [
  [0, TAVERN.p, TAVERN.b], [1.5, [.6, 4.3, 10.6], [1.0, 3.3, -1]], [5.6, [1.2, 4.1, 8.8], [1.45, 3.35, -1.4]], [9.2, [1.8, 4.2, 9.6], [2.2, 3.2, -1]], [11.0, [5.6, 5.0, 16.4], [6.2, 3.4, 0]], [13.0, [10.4, 6.6, 25.6], [9.6, 5.1, 0]], [14.0, [11.2, 6.4, 25.2], [10.2, 5.0, 0]],
  [16.4, [16.0, 4.7, 14.4], [15.7, 3.8, -1]], [22.4, [16.8, 4.6, 12.0], [16.2, 3.8, -1]], [28.6, [17.0, 4.6, 12.4], [16.4, 3.7, -1]], [31.6, [37.6, 5.6, 19.6], [38.6, 4.9, -4]], [35.0, [38.6, 5.3, 18.0], [39.2, 4.6, -4]], [37.8, [39.4, 4.4, 13.8], [39.2, 2.9, -4]], [40.2, [39.0, 4.4, 14.4], [38.8, 3.0, -3]], [44.4, [38.6, 4.6, 16.6], [38.6, 3.0, -2]], [51, [38.6, 4.9, 17.4], [38.6, 3.6, -2]]];

interface Guest { id: string; color: number; pirate: Pirate; table: number; joined: number; changed: number; outfit: string }

/** The light of the two places */
const lights = (amb: string, ground: string, sun: string) => ({ amb: new THREE.Color(amb), ground: new THREE.Color(ground), sun: new THREE.Color(sun) }), ROOM_LIGHT = lights('#b8c0d4', '#4a3c48', '#ffe0c0'), MOONLIGHT = lights('#98b4ea', '#2c3660', '#cfe0ff');
export class HarborStage {
  readonly scene = new THREE.Scene();
  /** Place of the speaker on the screen, from 0 (left) to 1 (right) */
  speakerX = .6;
  private tavern = buildTavern(); private quay = buildQuay(); private shore = buildShore(); private wreck = buildWreck(); private sea = buildOpenSea(NIGHT); private sky = buildSky(NIGHT); private berta = new Innkeeper(1.8); private planks = buildPlanks(10); private splash: Card; private coins: Card[]; private stars = starCards(7);
  /** After the intro, everything that moves at the quay belongs to the shipyard. */
  private yard: YardStage;
  private amb; private sun; private fire; private lamp; private bird = parrotState(); private guests = new Map<string, Guest>(); private known = false; private greeted = 0; private lastGreeting = -99; private lastToast = 0; private toasts = 0; private heard = 0;
  heads(): { id: string; x: number; y: number }[] { return headsOf([...this.guests].map(([id, g]) => [id, g.pirate.G, undefined, tallOf(g.pirate.id) - .1]), this.camera); }
  private idle = 0; private t = -1; private phase = ''; private cue = 0; private skipped = false; private shake = -9; private shakeSize = 1; private doorOpen = 0; private splashed = -9; private began = 0;

  constructor(private camera: THREE.PerspectiveCamera, private sound: Sound, private voice: Voice, private cast: Cast, private parrot: Parrot) {
    const sc = this.scene; sc.fog = new THREE.Fog(toColor('#28508a'), 46, 150); this.sea.position.y = SEA_LEVEL; this.sky.position.y = SEA_LEVEL; this.wreck.ship.position.set(SHIP.x, SHIP.y, SHIP.z); this.wreck.ship.scale.setScalar(SHIP.size); this.berta.G.scale.setScalar(1.22); this.berta.prepare(); this.berta.act(0, { op: 0 });
    { const c = splashPicture(); this.splash = cardboard(c, 300, 260, 150, 236, { d: .08, n: 2, recv: false }); this.splash.visible = false; }
    { const c = coinPicture(), map = textureOf(c); this.coins = Array.from({ length: 7 }, () => cardboard(c, 70, 70, 35, 35, { map, d: .08, n: 3, glow: .4, edge: '#b07838', back: '#ffd670' })); for (const m of [...this.coins, ...this.stars]) m.visible = false; }
    for (const m of this.planks) m.visible = false; sc.add(this.tavern, this.quay.all, this.shore.all, this.wreck.ship, this.sea, this.sky, this.berta.G, this.splash, ...this.planks, ...this.coins, ...this.stars);
    this.amb = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); const S = this.sun = new THREE.DirectionalLight(0xffffff, 2); S.castShadow = true; Object.assign(S.shadow.camera, { left: -24, right: 24, top: 22, bottom: -24, near: 1, far: 90 }); S.shadow.mapSize.set(1536, 1536); S.shadow.bias = -.001; S.shadow.normalBias = .1;
    this.fire = new THREE.PointLight(0xffb060, 9, 15, 1.1); this.fire.position.set(1.4, 4.9, 1.9); this.lamp = new THREE.PointLight(0xffb868, 9, 13, 1.2); this.lamp.position.set(LAMPS[0]! + 1, 4.2, -.4); sc.add(this.amb, S, S.target, this.fire, this.lamp);
    this.yard = new YardStage(sc, camera, sound, voice, this.wreck, parrot, this.coins[0]!, this.stars, this.fire, SHIP);
  }
  /** Frees the memory. The figures of the players and the parrot go on in the next scene. */
  dispose(): void {
    for (const g of this.guests.values()) if (g.pirate.G.parent === this.scene) g.pirate.G.removeFromParent(); if (this.parrot.G.parent === this.scene) this.parrot.G.removeFromParent(); this.berta.dispose(); this.sun.shadow.map?.dispose();
    this.scene.traverse(o => { if (!(o instanceof THREE.Mesh)) return; o.geometry.dispose(); for (const m of [o.material, o.customDepthMaterial] as (THREE.MeshLambertMaterial | undefined)[]) { m?.map?.dispose(); m?.dispose(); } }); this.scene.clear();
  }

  // ---------------------------------------------------------------- Who is there
  private updateGuests(crew: readonly PlayerInfo[], tavern: boolean): void {
    for (const c of crew) {
      let g = this.guests.get(c.id); const pirate = this.cast.get(c);
      if (!g) {
        const used = new Set([...this.guests.values()].map(q => q.table)); let table = 0; while (used.has(table)) table++; this.guests.set(c.id, g = { id: c.id, color: c.color, pirate, table, joined: this.known ? this.idle : -99, changed: -9, outfit: c.outfit });
        if (this.known && tavern) { this.voice.shout(['s1'], VOICES[c.color % VOICES.length]!, 1.5, true); if (this.voice.quiet || this.idle - this.lastGreeting > 6) { this.lastGreeting = this.idle; this.voice.say((['b2', 'b1', 'b3', 'b4'] as const)[this.greeted++ % 4]!, 3); } }
      }
      if (g.pirate !== pirate || pirate.G.parent !== this.scene) { if (g.pirate !== pirate) g.changed = this.idle; g.pirate = pirate; this.scene.add(pirate.G); }
    }
    for (const id of this.guests.keys()) if (!crew.some(c => c.id === id)) this.guests.delete(id); this.known = true;   // Who is there in the first picture came in before. That happens after a reload of the page.
  }

  // ---------------------------------------------------------------- Moments: things that happen once
  /** Goes to the clock of the server. After a break or a reload it jumps there, without the noises of the missed time. When somebody ends the intro, the picture stays where it is and the clouds hide it. */
  private moments(v: ReefView, dt: number): void {
    if (v.phase !== this.phase) { this.phase = v.phase; this.began = this.idle; if (v.phase === 'tavern') { this.t = -1; this.cue = 0; this.skipped = false; } }
    if (v.phase !== 'intro') return; let before = this.t; if (before < 0) { before = this.t = 0; this.voice.clear(); } const error = v.clock - before - dt; if (error > 1 && v.clock >= CURTAIN && before > 0 && before < CURTAIN) { this.skipped = true; this.voice.clear(); }
    this.t = this.skipped ? before + dt * .35 : Math.abs(error) > .4 ? v.clock : before + Math.max(0, dt + error * Math.min(1, dt * 3)); if (this.skipped) return; if (this.t - before > 3 || this.t < before) { before = this.t; while (this.cue < CUES.length && CUES[this.cue]![0] <= this.t) this.cue++; }
    const t = this.t, now = (m: number) => before < m && t >= m, S = this.sound, bump = (s: number) => { this.shake = this.idle; this.shakeSize = s; }, guests = [...this.guests.values()], shout = (i: number, words: Parameters<Voice['shout']>[0]) => { const g = guests[i % Math.max(1, guests.length)]; if (g) this.voice.shout(words, VOICES[g.color % VOICES.length]!, 0, true); };
    while (this.cue < CUES.length && t >= CUES[this.cue]![0]) this.voice.say(CUES[this.cue++]![1], 2);
    if (now(.05)) shout(0, ['s1']); if (now(BANG)) { S.crash(1.1); bump(.9); } if (now(DOOR)) { S.crash(.8); S.creak(1.4); bump(.5); } if (now(RUN + .5)) shout(1, ['s2']); if (now(SLAM)) { S.crash(1.2); bump(1); }
    guests.forEach((_, i) => { for (const [from, gap, many, long] of [[RUN, RUN_GAP, 7, RUN_FOR], [TO_THE_SHIP, .07, 7, AT_THE_SHIP - TO_THE_SHIP]] as const) for (let k = 0; k < many; k++) if (now(from + i * gap + (k + .5) / many * long)) S.step(.5); });
    if (now(LANDS)) { S.creak(2.2, .8); S.squawk(); } if (now(LANDS + .7)) S.creak(1.6, 1.2); for (let i = 0; i < 5; i++) if (now(GOLD + .5 + i * .28)) S.coin(i); if (now(TADA + .1)) S.win();
    if (now(CRACK - .5)) S.creak(2.6, .7); if (now(CRACK)) { S.crash(.6); bump(.25); } if (now(CRACK + .5)) S.creak(2); if (now(DROP)) S.creak(1.4, 1.5); if (now(PLASH)) { S.splash(1.5); this.splashed = this.idle; }
    for (let i = 0; i < Math.min(5, guests.length); i++) { if (now(CATCH + i * .09)) S.crash(.22); if (now(PLANKS + i * .1)) S.creak(.7, 1.6); }
  }

  // ---------------------------------------------------------------- One picture
  /** dt: real seconds since the last picture */
  update(v: ReefView, dt: number): Shot {
    this.idle += dt; const w = this.idle, tavern = v.phase === 'tavern', yard = v.phase === 'yard' && !!v.yard; if (this.parrot.G.parent !== this.scene) this.scene.add(this.parrot.G); this.updateGuests(v.crew, tavern); this.moments(v, dt); const t = yard ? END + 9 : Math.max(0, this.t), cam = this.camera, turn = (G: THREE.Object3D, m = .5) => { G.rotation.y = Math.max(-m, Math.min(m, Math.atan2(cam.position.x - G.position.x, cam.position.z - G.position.z))) * .8; };
    // Camera
    const narrow = cam.aspect < 1.25, drift = tavern ? 1 : 1 - ease(t / 2), p = pathAt(CAMERA, 1, t), b = pathAt(CAMERA, 2, t); p[0]! += Math.sin(w * .16) * .5 * drift; b[0]! += Math.sin(w * .16) * .2 * drift; if (narrow) for (const i of [0, 1, 2]) p[i]! += (p[i]! - b[i]!) * .35;
    { const u = w - this.shake; if (u < .4) { const q = (1 - u / .4) * this.shakeSize; p[1]! += Math.sin(w * 90) * .14 * q; p[0]! += Math.cos(w * 77) * .10 * q; } }
    const aim = new THREE.Vector3(b[0], b[1], b[2]); cam.fov = 38; cam.position.set(p[0]!, p[1]!, p[2]!); cam.lookAt(aim); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); Figure.budget = 1;
    if (yard) this.yard.update(v, w, dt, this.mates(v), turn); const X = cam.position.x; if (!yard) this.yard.hide();
    // Light: warm in the tavern, moonlight outside
    const out = smooth(5, 11, X), flicker = 1 + Math.sin(w * 9.1) * .03 + Math.sin(w * 5.3 + 1) * .05; this.amb.color.copy(ROOM_LIGHT.amb).lerp(MOONLIGHT.amb, out); this.amb.groundColor.copy(ROOM_LIGHT.ground).lerp(MOONLIGHT.ground, out); this.amb.intensity = lerp(1.0, 1.75, out);
    this.sun.color.copy(ROOM_LIGHT.sun).lerp(MOONLIGHT.sun, out); this.sun.intensity = lerp(1.2, 1.9, out); this.sun.target.position.set(X * .92 + 1, 0, 0); moveSun(this.sun, SUN.set(lerp(-6, -15, out), lerp(17, 26, out), 26)); if (!yard) { this.fire.position.set(1.4, 4.9, 1.9); this.fire.intensity = lerp(17, 15, out) * flicker; } this.lamp.position.x = (X > 28 ? LAMPS[2]! - 2 : LAMPS[0]!) + 1; this.lamp.intensity = 10 * flicker;
    const outside = t > DOOR - .5; this.sea.visible = this.sky.visible = this.shore.all.visible = outside; this.wreck.ship.visible = X > 17; if (outside) { this.sea.move(w, cam.position.z); this.sky.position.set(X * .92 + lerp(2.5, -1.5, smooth(18, 36, X)), SEA_LEVEL - 5.5 + (v.phase === 'yard' ? Math.max(0, (cam.position.y - 7.4) * 5.6, -cam.matrixWorld.elements[9]! * 130) : 0), cam.position.z); this.sky.clouds.forEach((m, i) => { m.position.x = (i ? 24 : -18) + Math.sin(w * (i ? .012 : .009) + i) * 14; }); this.shore.all.position.x = X * .62; const a = w * .55; this.shore.beam.scale.set(Math.cos(a), 1, 1); this.shore.beam.visible = Math.abs(Math.cos(a)) > .06; }
    this.poseTavern(v, w, dt, t, tavern); if (!yard) { this.poseWreck(w, t); this.poseGuests(w, t, tavern, turn); this.poseParrot(w, t, turn); } this.posePlanks(w, t); this.parrot.prepare(); for (const g of this.guests.values()) g.pirate.prepare();
    { const u = (w - this.splashed) / .9, m = this.splash; m.visible = u >= 0 && u < 1; if (m.visible) { m.position.set(SHIP.x + 1.6, -.7, -3.1); m.scale.set(1.2 + u * .6, 1.7 * Math.max(.02, Math.sin(Math.min(1, u * 1.15) * Math.PI)), 1); } }
    if (yard) this.speakerX = this.yard.speakerX; const y = v.yard;
    if (yard) this.sound.music({ speed: 9, race: false, ending: -1, storm: 0, film: false, scene: 'work', hurry: y!.step === 'draw' && y!.out !== null ? sat(1 - (y!.out - v.clock) / 15) : y!.step === 'launch' ? .4 : 0, wood: .6 });
    else this.sound.music({ speed: 9, race: false, ending: -1, storm: 0, film: false, scene: tavern || t < BANG ? 'tavern' : t < SLAM + .5 ? 'quiet' : 'night', wood: t > TO_THE_SHIP ? 1 : 0 });
    return { sky: toColor('#16264e'), above: tavern ? undefined : this.sky.top, light: ease((w - this.began) / 1.2) * (tavern ? 1 : 0) + (tavern ? 0 : 1) };
  }

  /** The crew at the quay. The names are for Krakeel. */
  private mates(v: ReefView): Mate[] { return [...this.guests.values()].map(g => ({ id: g.id, color: g.color, name: v.crew.find(c => c.id === g.id)?.name ?? '', pirate: g.pirate, home: AT_THE_WRECK[g.table % 10]! })); }

  private poseTavern(v: ReefView, w: number, dt: number, t: number, tavern: boolean): void {
    // The door opens for each new guest. In the intro it flies open, and Berta slams it.
    const T = this.tavern, comes = [...this.guests.values()].some(g => w - g.joined < COMES_IN * .5), to = tavern ? comes ? 1 : 0 : t > DOOR && t < SLAM - .12 ? 1 : 0, k = 1 - Math.exp(-dt * (tavern ? 7 : 24)); this.doorOpen = Math.abs(this.doorOpen - to) < .002 ? to : lerp(this.doorOpen, to, k); T.open(this.doorOpen + (t > DOOR && t < DOOR + .8 ? Math.sin((t - DOOR) * 22) * .10 * (1 - (t - DOOR) / .8) : 0));
    T.lanterns.forEach((L, i) => { const hit = w - this.shake, q = hit < 2.5 ? this.shakeSize * (1 - hit / 2.5) * .22 : 0; L.rotation.z = Math.sin(w * 1.3 + i * 2) * .035 + Math.sin(w * 6 + i) * q; });
    T.smoke.forEach((m, i) => { const u = (w * .16 + i / 4) % 1; m.position.set(4.0 + Math.sin(u * 4 + i) * .4 + u * 1.7, 13.2 + u * 4.2, 3.4); m.scale.setScalar(.35 + u * 1.05); m.visible = t > DOOR && u > .02; m.rotation.z = u * 1.2 + i; });
    // Berta: she polishes her mugs, and then she has enough. At the door she looks at them once more.
    const G = this.berta.G, speaks = this.voice.line?.startsWith('b') ?? false, op = speaks ? this.voice.mouth : 0, angry = t > BANG - .25, bang = t - BANG, up = bang > -.35 && bang < 0 ? ease((bang + .35) / .2) : 0, atDoor = easeMore((t - 11.9) / .9), hop = Math.abs(Math.sin(atDoor * Math.PI * 3)) * .22 * (atDoor < 1 ? 1 : 0);
    this.berta.act(w, { op, furious: angry, armsUp: up > .2 || (t > DOOR && t < DOOR + 1.6) }); G.position.set(lerp(1.5, 6.0, atDoor), lerp(.62, .1, sat(atDoor * 3)) + hop + up * .28 + (speaks && angry ? Math.abs(Math.sin(w * 9)) * .06 : 0), lerp(-2.15, -.2, sat(atDoor * 1.6))); G.rotation.z = angry && speaks ? Math.sin(w * 9) * .035 : Math.sin(w * 1.1) * .012; G.visible = t < SLAM + 9;
    if (speaks) this.speakerX = G.position.clone().setY(3).project(this.camera).x / 2 + .5;
    // As soon as the TV has a sound, she tells how to come along. Later she reminds everybody of the notice.
    if (!this.sound.on) this.heard = w; else if (tavern && v.crew.length < 3 && w - this.heard > 2 && w - this.lastGreeting > 38 && w - this.lastToast > (this.toasts ? 38 : 0) && this.voice.quiet) { this.lastToast = w; this.voice.say(this.toasts++ % 2 ? 'b5' : 'b8'); }
  }

  /** From point to point with small hops. k: 0 is the start, 1 is the end */
  private walk(P: THREE.Object3D, way: readonly Spot[], k: number): boolean {
    const L = way.slice(1).map((q, i) => Math.hypot(q[0] - way[i]![0], q[1] - way[i]![1])), all = L.reduce((a, b) => a + b, 0), done = ease(k) * all; let s = done, i = 0; while (i < L.length - 1 && s > L[i]!) s -= L[i++]!; const a = way[i]!, b = way[i + 1]!, u = sat(s / (L[i]! || 1)), n = Math.max(2, Math.round(all / 1.35)), step = done / all * n;
    P.position.set(lerp(a[0], b[0], u), k > 0 && k < 1 ? Math.abs(Math.sin(step * Math.PI)) * .42 : 0, lerp(a[1], b[1], u)); P.rotation.z = k > 0 && k < 1 ? Math.sin(step * Math.PI) * -.09 : 0; return k > 0 && k < 1;
  }
  private poseGuests(w: number, t: number, tavern: boolean, turn: (G: THREE.Object3D, m?: number) => void): void {
    // Who is next to the door runs first.
    const all = [...this.guests.values()], order = [...all].sort((a, b) => TABLES[b.table % 10]![0] - TABLES[a.table % 10]![0]);
    for (const g of all) {
      const P = g.pirate.G, n = order.indexOf(g), k = g.table % 10, table = TABLES[k]!, quay = ON_THE_QUAY[k]!, wreck = AT_THE_WRECK[k]!, u = w - g.joined, run = sat((t - RUN - n * RUN_GAP) / RUN_FOR), move = sat((t - TO_THE_SHIP - .1 - n * .07) / (AT_THE_SHIP - TO_THE_SHIP)); let dir = k % 2 ? 1 : -1, moves = false, jump = 0;
      if (move > 0) moves = this.walk(P, [quay, [lerp(quay[0], wreck[0], .5), lerp(quay[1], wreck[1], .5)], wreck], move); else if (run > 0) moves = this.walk(P, [table, [table[0] < 1.5 ? 2.2 : table[0], Math.max(.6, table[1])], DOOR_AT, STEP, quay], run); else if (u < COMES_IN) { moves = this.walk(P, [OUTSIDE, DOOR_AT, [Math.max(table[0], 4.6), Math.max(.8, table[1] * .7)], table], u / COMES_IN); if (moves) dir = -1; } else this.walk(P, [table, table], 0);
      if ((run > 0 || move > 0) && moves) dir = 1; else if (t > RUN) dir = P.position.x < (t < TO_THE_SHIP ? POST.x : SHIP.x) ? 1 : -1; else if (!moves) dir = table[0] < 1.5 ? 1 : -1;
      // Berta hits the counter: all jump. New clothes: a small jump too.
      const bang = t - BANG - .04; if (bang > 0 && bang < .42) jump = Math.sin(bang / .42 * Math.PI) * .55; const c = w - g.changed; if (c < .34) jump = Math.sin(c / .34 * Math.PI) * .3; const crack = t - CRACK - .05; if (crack > 0 && crack < .3) jump = Math.sin(crack / .3 * Math.PI) * .22; const cries = this.voice.cheers === g.id; if (cries) jump = Math.max(jump, Math.abs(Math.sin(w * 7)) * .4); const glad = cries || (u >= COMES_IN && u < COMES_IN + 1.3), toast = tavern && !moves && Math.sin(w * .43 + k * 2.4) > .955;
      const mood = tavern ? 'calm' : moodAt(t); if (mood === 'joy' && !moves) jump = Math.max(jump, Math.abs(Math.sin(w * 6.5 + k)) * .16); P.position.y += jump; P.visible = u > .05 || t > 0;
      g.pirate.act(w, { dir, look: tavern ? Math.sin(w * .8 + k * 1.9) : 0, cheer: glad || toast || (t > CATCH - .5 && t < THROW + .5), mood: moves && t > 0 && t < SLAM ? 'fear' : mood }); turn(P);
    }
  }

  private poseWreck(w: number, t: number): void {
    const { ship, loose } = this.wreck; if (!ship.visible) return; ship.rotation.set(Math.sin(w * .9) * .012 - .02, SHIP.turn, Math.sin(w * .75 + 1) * .012 - .045); ship.position.y = SHIP.y + Math.sin(w * 1.1) * .06; ship.wave(w);
    const u = t - CRACK, f = Math.max(0, t - DROP), swing = u > 0 ? -1.42 * (1 - Math.cos(Math.min(u, 1.1) * 4.2) * Math.exp(-u * 1.9)) * sat(u * 9) : 0; loose.visible = f < 1.2; loose.rotation.z = swing - f * 1.2; loose.position.y = 2.15 - 5.2 * f * f; loose.position.z = 2.46 + f * .5;
  }
  /** The old post does not like it when somebody lands on it. */
  private lean(t: number): number { const u = t - LANDS; return u < 0 ? .03 : .03 + .06 * (1 - Math.exp(-u * 3)) + Math.sin(u * 8) * .13 * Math.exp(-u * 1.5); }

  private poseParrot(w: number, t: number, turn: (G: THREE.Object3D, m?: number) => void): void {
    const S = this.bird, G = this.parrot.G, speaks = this.voice.line?.startsWith('h') ?? false; G.visible = t > KRAKEEL; S.t = w; S.op = speaks ? this.voice.mouth : 0; S.blink = blinkAt(w, 9); S.head = S.turn = S.flight = 0; if (!G.visible) return;
    // His claws stand on the cap, and his tail hangs behind the post.
    const lean = this.quay.post.rotation.z = this.lean(t), top = new THREE.Vector3(POST.x - Math.sin(lean) * (POST.high + .16), Math.cos(lean) * (POST.high + .16), POST.z + .06), from = new THREE.Vector3(27, 11, 4), rail = this.wreck.ship.localToWorld(new THREE.Vector3(-1.5, 2.72, 2.35)), a = easeMore((t - KRAKEEL) / (LANDS - KRAKEEL)), c = easeMore((t - TO_THE_SHIP) / (AT_THE_SHIP - TO_THE_SHIP));
    G.position.copy(from).lerp(top, a).lerp(rail, c); G.position.y -= Math.sin(a * Math.PI) * 1.2; G.position.y += Math.sin(c * Math.PI) * 2.6; if (a < .97 || (c > .02 && c < .97)) { S.flight = 1; S.turn = .14; } S.dir = a < 1 ? -1 : t < TO_THE_SHIP ? -1 : c < .98 ? 1 : t > CRACK + .2 && t < PLASH + 1.6 ? 1 : t > TADA && t < TADA + 3.6 && Math.sin(t * 1.7) > 0 ? 1 : -1;
    G.scale.setScalar(lerp(1.35, 1.55, c)); G.rotation.z = -lean * (1 - c) * a; turn(G); this.parrot.act(S); if (speaks) this.speakerX = G.position.clone().project(this.camera).x / 2 + .5;
    // The gold that he dreams of
    this.coins.forEach((m, i) => { const u = t - GOLD - .5 - i * .2, long = 1.5; m.visible = u > 0 && u < long; if (!m.visible) return; const q = u / long, x = (h1(i + 3) - .5) * 5 - 1.2; m.position.set(top.x + x * q, top.y + .9 + 3.4 * u - 4.6 * u * u, POST.z + 1.2 + q * 2.4); m.rotation.set(0, u * 11 + i, 0); m.scale.setScalar(1.15); });
  }

  /** Each player gets a plank from the pile, holds it up, and it flies out of the picture to the phone. */
  private posePlanks(w: number, t: number): void {
    const all = [...this.guests.values()]; this.planks.forEach((m, i) => {
      const g = all[i], from = t - PLANKS - i * .07; m.visible = !!g && from > 0; if (!m.visible || !g) return; const P = g.pirate.G.position, k = ease(from / (CATCH - PLANKS)), fly = sat((t - THROW - i * .045) / .75), hold = new THREE.Vector3(P.x, P.y + 2.95, P.z + .15), at = new THREE.Vector3(PILE.x, .6, PILE.z).lerp(hold, k); at.y += Math.sin(k * Math.PI) * 2.4;
      if (fly > 0) { const n = all.length, to = new THREE.Vector3(((i + .5) / n - .5) * 2.1, -.95, -1.7).applyMatrix4(this.camera.matrixWorld); at.lerp(to, fly * fly); at.y += Math.sin(fly * Math.PI) * 1.5; m.visible = fly < 1; }
      m.position.copy(at); m.rotation.set(fly * 3.2, 0, (1 - k) * -6.3 + Math.sin(w * 6 + i) * .05 * k + fly * (i % 2 ? 2 : -2)); m.scale.setScalar(.72);
    });
  }
}
const SUN = new THREE.Vector3();
