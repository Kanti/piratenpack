// Draws the shipyard on the quay: the crew at the workbench, the drafts on a line in front of the camera, the nails, and how the ship gets its parts.
// The stage of the harbour owns the scene. This part moves everything that happens after the intro. The server runs the clock.
import * as THREE from 'three';
import { HIGH, isWood, type Part, type ShipParts } from '../../shared/drawing.ts';
import { COLORS } from '../../shared/protocol.ts';
import { lerp, sat } from '../../stage/paintbox.js';
import { blinkAt, cardboard, lambert, mesh, parrotState, textureOf, toColor, type Card, type Parrot, type Pirate } from '../../stage/cardboard.ts';
import { SEA_LEVEL, type Wreck } from '../../stage/harbor.ts';
import { XA, onSheet, railY } from '../../stage/hull.ts';
import { ease, easeMore, type V3 } from '../../stage/path.ts';
import { buildRibbon, h1, splashPicture, spring } from '../../stage/reef.ts';
import { reachOf } from '../../stage/crew.ts';
import { AFTERDECK, DECK, FLAG } from '../../stage/ship.ts';
import type { Sound } from '../../stage/sound.ts';
import { Bench, Draft, buildBits, buildBottle, buildNail, buildPaper, buildVote, numberPlates } from '../../stage/yard.ts';
import { VOICES, type Voice } from '../lines.ts';
import { SPOTS, type ReefView } from '../reef-slalom/stage.ts';
import { COMMANDS } from './lines.ts';
import { yardMood, type YardState } from './rules.ts';
import { ASKS, BUILD, BURNS, CALLS, COIN, COMMAND, HANG, LAUNCH, NAIL, WARNING, revealAt, tieAt } from './timing.ts';

/** One of the crew at work. home: the place on the quay, [x, z] */
export interface Mate { id: string; color: number; name: string; pirate: Pirate; home: readonly [number, number] }
interface Look { p: V3; b: V3 }
const BENCH = { x: 40.2, z: 2.9 }, AT_THE_BOW: readonly [number, number] = [48.0, 1.3], D = 7;
const WORK: Look = { p: [39.8, 4.5, 16.4], b: [39.8, 3.45, -2] }, THANKS: Look = { p: [39.6, 4.3, 14.2], b: [39.6, 2.9, -1] };
/** Where the camera looks while a part goes on the ship */
const CLOSE: Record<Part, Look> = { hull: { p: [40.4, 4.6, 15.2], b: [40.4, 3.0, -4] }, sail: { p: [42.4, 7.4, 13.8], b: [41.4, 7.2, -6] }, flag: { p: [43.4, 11.4, 9.5], b: [42.8, 13.4, -6] }, figure: { p: [51.6, 4.9, 9.8], b: [50.6, 3.7, -6] }, cannon: { p: [41.8, 3.9, 13.6], b: [41.2, 2.7, -4] } };
const TADA: Look = { p: [41.4, 7.3, 25.6], b: [41.4, 7.8, -5] }, BAPTISM: Look = { p: [47.0, 4.7, 13.0], b: [47.0, 3.5, -3] }, BOARDING: Look = { p: [41.2, 6.4, 23.6], b: [41.2, 5.9, -4] };
/** A new part before it is on the ship: the middle of its upper edge, how wide it is, and how it is turned. In the ship. */
const PLACE: Record<Part, { at: V3; w: number; turn: number }> = (() => { const s = (onSheet(1, 0)[0] - onSheet(0, 0)[0]), left = -onSheet(0, 0)[0] / s, up = railY(XA) + .1; return { hull: { at: [left + 500 / s, up, 2.55], w: 1000 / s, turn: 0 }, sail: { at: [1.45, DECK + 6, .3], w: 4.9, turn: .95 }, flag: { at: [FLAG.x, FLAG.y + .9 - FLAG.climb, 1.0], w: 2.7, turn: 0 }, figure: { at: [10.05, 4.3, .1], w: 3.2, turn: 0 }, cannon: { at: [1.6, 2.1, 2.9], w: 2.1, turn: 0 } }; })();
/** Where Krakeel stands while he puts it on. He flies up with the flag. */
const WORKS_AT: Record<Part, V3> = { hull: [2.2, 3.0, 2.7], sail: [-.6, 6.4, 1.6], flag: [.9, 12.9, .3], figure: [7.6, 3.75, 1.2], cannon: [-.1, 2.72, 2.35] };
const RAIL: V3 = [-1.5, 2.72, 2.35], BOW: V3 = [6.4, railY(6.4) + .06, 1.35], HELM: V3 = [-3.35, railY(-3.6) + .06, 2.0], WHEEL: V3 = [-5.9, AFTERDECK, .3];

export class YardStage {
  /** Place of Krakeel on the screen, from 0 (left) to 1 (right) */
  speakerX = .5;
  private bench = new Bench(); private papers = new Map<string, Card>(); private line = new THREE.Group(); private drafts: Draft[]; private ropes: THREE.Mesh[]; private nails: { G: THREE.Group; color: string }[] = []; private ribbon: Card | null = null; private ribbonName = ''; private ribbonWide = 1; private bottle = buildBottle(); private bits = buildBits(26); private splashes: Card[]; private bird = parrotState();
  private eye = new THREE.Vector3(...WORK.p); private look = new THREE.Vector3(...WORK.b); private seen = false; private key = ''; private before = 0; private burst = { at: -9, x: 0, y: 0, z: 0 }; private hit = { at: -9, s: 0 }; private plash = -9; private seat = new THREE.Vector3(); private flying = 0;

  constructor(private scene: THREE.Scene, private camera: THREE.PerspectiveCamera, private sound: Sound, private voice: Voice, private wreck: Wreck, private parrot: Parrot, private coin: Card, private stars: Card[], private lamp: THREE.PointLight, private berth: { x: number; y: number; z: number; turn: number; size: number }) {
    const plates = numberPlates(10); this.drafts = Array.from({ length: 10 }, () => new Draft(plates)); this.bench.position.set(BENCH.x, 0, BENCH.z);
    { const P = Array.from({ length: 13 }, (_, i) => new THREE.Vector3(i / 12 - .5, -.018 * (1 - (i / 6 - 1) ** 2), 0)), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 24, .0026, 5); this.ropes = Array.from({ length: 4 }, () => mesh(g, lambert({ color: toColor('#fbe0b4') }))); }
    { const c = splashPicture(), map = textureOf(c); this.splashes = Array.from({ length: 4 }, () => cardboard(c, 300, 260, 150, 236, { map, d: .08, n: 2, recv: false })); }
    this.line.add(...this.drafts, ...this.ropes); scene.add(this.bench, this.line, this.bottle, ...this.bits, ...this.splashes); this.hide();
  }
  /** Nobody sees the shipyard during the intro. Only the workbench is already there. */
  hide(): void { this.line.visible = this.bottle.visible = false; for (const m of [...this.bits, ...this.splashes, ...this.papers.values()]) m.visible = false; this.bench.burn(0, 1, false, false); this.seen = false; }

  // ---------------------------------------------------------------- Moments: things that happen once
  /** When the first candle began to burn */
  private lit = -1;
  private moments(v: ReefView, y: YardState, w: number, crew: readonly Mate[]): number {
    const key = `${y.round} ${y.step}`, t = v.clock - y.at; if (key !== this.key) { this.before = this.key || t < 1 ? -1 : t; this.key = key; } if (t - this.before > 3 && this.before >= 0) this.before = t;
    const b = this.before, now = (m: number) => b < m && t >= m, S = this.sound, V = this.voice, name = (id: string | null | undefined) => crew.find(c => c.id === id)?.name ?? 'der Crew', shout = (id: string | null | undefined, words: Parameters<Voice['shout']>[0], won = false) => { const c = crew.find(q => q.id === id); if (c) V.shout(words, VOICES[c.color % VOICES.length]!, 0, true, won ? c.id : undefined); }, hit = (s: number) => { this.hit = { at: w, s }; };
    if (y.step === 'draw') {
      if (now(COMMAND)) V.say(COMMANDS[y.part], 3); if (now(CALLS) && y.waiting.length && !y.round) V.call(`${name(y.waiting[0])}! Mal einfach drauflos!`, 2);
      if (y.out !== null && y.lit !== null) { const u = v.clock - y.out, q = u - (t - b); if (q < -WARNING && u >= -WARNING && crew.some(c => !y.done.includes(c.id))) V.say('w8', .5); if (y.round === 0 && y.lit !== this.lit && v.clock >= y.lit) { this.lit = y.lit; if (v.clock - y.lit < 2.5) { S.pop(); V.say('w22', 6); } } }
    } else if (y.step === 'vote') { if (now(ASKS)) V.say((['w5', 'w23', 'w7', 'w6', 'w20'] as const)[y.round]!, 3); for (let i = 0; i < y.drafts; i++) if (now(HANG.from + i * HANG.gap)) S.pop(); }
    else if (y.step === 'nails') {
      const R = revealAt(y.nails.length, !!y.tie), author = y.authors[y.winner ?? 0]; if (now(.2) && author === null) V.say('w11', 3); y.nails.forEach((_, i) => { if (now(NAIL.from + i * NAIL.gap)) { if (isWood(y.part)) { S.crash(.42); hit(.16); } else { S.pop(); S.step(.5); } } });
      if (y.tie && now(tieAt(y.nails.length))) V.say(y.tie === 'captain' ? 'w10' : 'w9', 3); if (y.tie === 'coin') { const T = tieAt(y.nails.length); if (now(T + COIN.from)) S.whoosh(); if (now(T + COIN.lands)) { S.coin(2); hit(.1); } } if (now(R)) { if (author) { S.win(); if (S.seconds(`cry ${author}`) !== null) shout(author, [], true); } else S.squawk(); } if (now(R + .25) && author && crew.length > 1) V.call(`Das ist von ${name(author)}!`, 2);
    } else if (y.step === 'build') {
      const author = y.authors[y.winner ?? 0]; if (now(BUILD.fly)) S.whoosh(); const puff = () => { const q = this.world(WORKS_AT[y.part]); this.burst = { at: w, x: q.x, y: q.y, z: q.z + .6 }; }, up = BUILD.there + BUILD.hoist;
      if (isWood(y.part)) { for (const [d, s] of [[0, 1], [.32, .7], [.62, .7]] as const) if (now(BUILD.there + d)) { S.crash(s); hit(s * .7); if (!d) puff(); } }
      else if (y.part === 'cannon') { if (now(BUILD.there)) { S.crash(1); hit(.7); puff(); } if (now(BUILD.there + .3)) S.creak(1.6, .8); if (now(up)) { S.crash(.6); hit(.4); } }
      else { if (now(BUILD.there)) S.creak(1.4, 1.5); if (y.part === 'flag') { for (let i = 0; i < 4; i++) if (now(BUILD.there + .1 + i * .24)) S.throws(); } else for (let i = 0; i < 4; i++) if (now(BUILD.there + .15 + i * .16)) S.whoosh(); if (now(up)) { S.crash(.35); hit(.18); puff(); } }
      if (now(BUILD.say) && author) V.say((['w12', 'w13', 'w14', 'w13', 'w21'] as const)[y.round]!, 3); if (author) for (let i = 0; i < this.stars.length; i++) if (now(BUILD.fame + .55 + i * .12)) S.star(i);
    } else if (y.step === 'launch') {
      if (now(LAUNCH.tada)) { V.say('w15', 3); S.win(); } if (now(LAUNCH.name)) { if (y.captain) V.call(`${name(y.captain)} tauft sie! Als Kapitän auf Probe.`, 3); else V.say('w17', 3); } if (now(LAUNCH.throws)) S.whoosh();
      if (now(LAUNCH.smash)) { S.crash(.9); S.coin(3); S.splash(.8); hit(.5); const q = this.world([8.3, 2.2, 1.0]); this.burst = { at: w, x: q.x, y: q.y, z: q.z }; } if (now(LAUNCH.say)) V.say('w16', 3); if (now(LAUNCH.call)) V.say('w18', 3);
      crew.forEach((_, i) => { if (now(LAUNCH.board + i * .12 + .9)) S.step(.8); }); if (now(LAUNCH.slide)) { S.creak(2.6, .7); S.creak(2, 1.1); } if (now(LAUNCH.plash)) { S.splash(1.8); S.crash(.7); hit(.9); this.plash = w; } if (now(LAUNCH.plash + .5)) shout(crew[0]?.id, ['s9']); if (now(LAUNCH.go)) S.creak(1.6);
    }
    this.before = t; return t;
  }
  private world(q: V3): THREE.Vector3 { const S = this.wreck.ship; S.updateMatrixWorld(); return S.localToWorld(new THREE.Vector3(...q)); }

  // ---------------------------------------------------------------- One picture
  /** Moves the camera and everything of the shipyard. Returns the focus. */
  update(v: ReefView, w: number, dt: number, crew: readonly Mate[], turn: (G: THREE.Object3D, m?: number) => void): void {
    const y = v.yard!, first = !this.seen, t = this.moments(v, y, w, crew), order = [...crew].sort((a, b) => Number(b.id === y.captain) - Number(a.id === y.captain)); this.seen = true; if (first) this.seat.copy(this.world(RAIL));
    this.wearParts(v.ship, y, t); this.poseShip(w, y, t); this.moveCamera(y, t, w, dt, crew, first); this.poseLine(v, y, t, w, crew); this.poseCrew(v, y, t, w, order, turn); this.poseParrot(y, t, w, dt, turn);
    const left = y.step !== 'draw' ? 0 : y.out === null ? 1 : sat((y.out - v.clock) / BURNS[y.part]); this.bench.burn(w, left, y.step === 'draw' && y.out !== null && left > 0, y.out !== null && y.out - v.clock < WARNING); { const G = this.bench, k = y.step === 'launch' ? 1 - ease((t - LAUNCH.name) / .8) : 1; G.visible = k > .02; G.scale.setScalar(Math.max(.02, k)); }
    { const L = this.lamp, near = y.step === 'draw' || y.step === 'build'; L.position.copy(this.bench.light); L.intensity = y.step === 'draw' && y.out !== null && left > 0 ? 15 * (1 + Math.sin(w * 9.1) * .05 + Math.sin(w * 5.3) * .07) : near ? 5 : 0; }
    this.bits.forEach((m, i) => { const u = w - this.burst.at, a = h1(i) * 6.28, s = 1.6 + h1(i + 40) * 3; m.visible = u >= 0 && u < 1.3; if (m.visible) { m.position.set(this.burst.x + Math.cos(a) * s * u, this.burst.y + (1.5 + h1(i + 80) * 3) * u - 5.5 * u * u, this.burst.z + .4 + Math.abs(Math.sin(a)) * s * u * .8); m.rotation.set(u * 9 + i, u * 7, i); } });
    this.splashes.forEach((m, i) => { const u = (w - this.plash - i * .07) / 1.2; m.visible = u >= 0 && u < 1; if (m.visible) { m.position.set(this.berth.x + (i - 1.3) * 5.2, SEA_LEVEL + 1.0, -3.25); m.scale.set(1.7 + u * .8, 2.6 * Math.max(.02, Math.sin(Math.min(1, u * 1.15) * Math.PI)), 1); } });
  }
  /** How far a new flag is up the mast, or the new sails are open. Before and after that: 1 */
  private climbs(y: YardState, t: number, wait = 0): number { return y.step === 'build' && !isWood(y.part) ? sat((t - BUILD.there - wait) / (BUILD.hoist - wait)) : 1; }
  /** A new part comes on the ship only when it is there. The old sails roll up first, and the new ones fall open. The new flag climbs up the mast. */
  private wearParts(ship: ShipParts, y: YardState, t: number): void {
    const { [y.part]: fresh, ...old } = ship, S = this.wreck.ship, builds = y.step === 'build', sails = builds && y.part === 'sail' && t < BUILD.there + 2; S.wear(builds && t < BUILD.there ? old : fresh ? { ...old, [y.part]: fresh } : old); S.roll(y.part === 'cannon' && builds ? spring((t - BUILD.there - .3) / .8) : 1);
    S.furl(!sails ? null : t < BUILD.there ? () => 1 - ease((t - BUILD.fly) / (BUILD.there - BUILD.fly - .15)) : i => spring((t - BUILD.there - .15 - i * .12) / .8)); S.hoist(y.part === 'flag' ? ease(this.climbs(y, t)) : 1);
  }

  private poseShip(w: number, y: YardState, t: number): void {
    const S = this.wreck.ship, B = this.berth, u = w - this.hit.at, q = u < .5 ? (1 - u / .5) * this.hit.s : 0, launch = y.step === 'launch' || y.step === 'leave' ? t : -1; this.wreck.loose.visible = false; S.visible = true; S.wave(w);
    const slide = y.step === 'launch' ? sat((launch - LAUNCH.slide) / (LAUNCH.plash - LAUNCH.slide)) ** 2 : 0, swims = y.step === 'launch' ? Math.max(0, launch - LAUNCH.plash) : 0, go = y.step === 'launch' ? Math.max(0, launch - LAUNCH.go) : 0, rock = swims ? Math.sin(swims * 3.4) * Math.exp(-swims * .8) : 0, tilt = y.round || y.step === 'build' ? .2 : 1;
    S.position.set(B.x + go * go * .72, lerp(B.y, SEA_LEVEL + .16, slide) + Math.sin(w * 1.1) * .05 - rock * .42 + Math.sin(w * 31) * .05 * q, B.z); S.rotation.set(Math.sin(w * .9) * .012 - .02 * tilt + rock * .05, B.turn * (1 - ease(go / 3)), Math.sin(w * .75 + 1) * .012 - .045 * tilt - slide * (1 - Math.min(1, swims)) * .05 + Math.sin(w * 27) * .008 * q + Math.min(.03, go * .01));
  }

  private moveCamera(y: YardState, t: number, w: number, dt: number, crew: readonly Mate[], first: boolean): void {
    const cam = this.camera, shows = y.step === 'vote' || y.step === 'nails', winner = y.step === 'build' ? crew.find(c => c.id === y.authors[y.winner ?? 0]) : undefined; let L: Look = WORK, speed = 1.5;
    if (y.step === 'build') { L = CLOSE[y.part]; speed = 3.2; if (y.part === 'flag') { const low = (1 - ease(this.climbs(y, t))) * FLAG.climb * .8; L = { p: [L.p[0], L.p[1] - low, L.p[2]], b: [L.b[0], L.b[1] - low, L.b[2]] }; } if (t > BUILD.fame - .5) { const x = winner ? lerp(THANKS.b[0], winner.home[0], .55) : THANKS.b[0]; L = { p: [x, 4.3, THANKS.p[2]], b: [x, THANKS.b[1], THANKS.b[2]] }; speed = 3; } }
    if (y.step === 'launch') { L = t < LAUNCH.name ? TADA : t < LAUNCH.call - .3 ? BAPTISM : BOARDING; speed = 1.9; if (t > LAUNCH.go) { const k = ease((t - LAUNCH.go) / 5) * 7; L = { p: [BOARDING.p[0] + k, BOARDING.p[1], BOARDING.p[2] + 1.5], b: [BOARDING.b[0] + k * 1.6, BOARDING.b[1], BOARDING.b[2]] }; } }
    if (y.step === 'leave') L = { p: this.eye.toArray() as unknown as V3, b: this.look.toArray() as unknown as V3 }; const e = 1 - Math.exp(-dt * speed), narrow = cam.aspect < 1.25 ? .35 : 0, sway = Math.sin(w * .16) * .3;
    const to = new THREE.Vector3(...L.p), at = new THREE.Vector3(...L.b); if (y.step !== 'leave') { to.x += sway; at.x += sway * .4; } if (first && t > 1.5) { this.eye.copy(to); this.look.copy(at); } else if (first) { this.eye.set(38.6, 4.9, 17.4); this.look.set(38.6, 3.6, -2); } else { this.eye.lerp(to, e); this.look.lerp(at, e); }
    const p = this.eye.clone().addScaledVector(this.eye.clone().sub(this.look), narrow), u = w - this.hit.at; if (u < .4 && !shows) { const q = (1 - u / .4) * this.hit.s; p.y += Math.sin(w * 90) * .10 * q; p.x += Math.cos(w * 77) * .07 * q; }
    cam.fov = 38; cam.position.copy(p); cam.lookAt(this.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }

  // ---------------------------------------------------------------- The line in front of the camera
  private poseLine(v: ReefView, y: YardState, t: number, w: number, crew: readonly Mate[]): void {
    const L = this.line, cam = this.camera, n = v.drafts.length, shows = y.step === 'vote' || y.step === 'nails' || (y.step === 'build' && t < BUILD.there); L.visible = shows && n > 0; if (!L.visible) { for (const d of this.drafts) d.visible = false; if (this.ribbon) this.ribbon.visible = false; return; }
    L.position.copy(cam.position); L.quaternion.copy(cam.quaternion); L.translateZ(-D); L.updateMatrixWorld(); const Y = Math.tan(cam.fov * Math.PI / 360) * D, X = Y * cam.aspect, tall = HIGH[y.part] / 1000, W = X * 1.86, top = Y * .60, H = top + Y * .95;
    // The size that fits best: n sheets in rows, each one with room for the rope and the nails
    let across = 1, size = 0; for (let c = 1; c <= n; c++) { const s = Math.min(W / c * .88, H / Math.ceil(n / c) * .82 / tall); if (s > size + .001) { size = s; across = c; } } size = Math.min(size, X * (n < 3 ? .86 : 1.2)); const rows = Math.ceil(n / across), row = Math.min(H / rows, size * tall / .82), start = top - (H - row * rows) * .4;
    const T = y.step === 'vote' || (y.step === 'nails' && n === 1) ? t : 99, R = y.step === 'nails' ? revealAt(y.nails.length, !!y.tie) : -9, out = y.step === 'build' ? 9 : y.step === 'nails' ? t - R : -9, fly = y.step === 'build' ? easeMore((t - BUILD.fly) / (BUILD.there - BUILD.fly)) : 0; let painted = 0;
    this.ropes.forEach((r, i) => { r.visible = i < rows && out < .5; if (r.visible) { r.position.set((1 - ease(T / .6)) * X * 2.4 * (i % 2 ? 1 : -1), start - i * row + .03, -.03 - Math.max(0, out) * 3); r.scale.set(X * 2.3, X * 2.3, 6); } });
    const best = y.winner === null ? [] : y.nails.length ? v.drafts.map((_, i) => i).filter(i => y.nails.filter(q => q.on === i).length === y.nails.filter(q => q.on === y.winner).length) : [];
    this.drafts.forEach((d, i) => {
      const D0 = v.drafts[i], wins = y.winner === i, come = T - HANG.from - i * HANG.gap; d.visible = !!D0 && come > 0 && (wins || out < 1.1); if (!D0) { d.shown = null; return; }
      const sharp = wins && y.step !== 'vote' ? 1.15 : Math.max(.45, Math.min(1.15, size / X * 1.05)); if ((d.shown !== D0 || (sharp > d.sharp + .2)) && !painted) { painted = 1; d.show(y.part, D0, i, sharp); } if (d.shown !== D0) { d.visible = false; return; } if (!d.visible) return;
      const r = Math.floor(i / across), inRow = r === rows - 1 ? n - r * across : across, c = i - r * across, x0 = (c - (inRow - 1) / 2) * Math.min(W / Math.max(1, across), size * 1.2), y0 = start - r * row, k = spring(come / .9), struck = y.step === 'nails' ? y.nails.reduce((a, q, j) => q.on === i ? Math.max(a, NAIL.from + j * NAIL.gap <= t ? NAIL.from + j * NAIL.gap : -9) : a, -9) : -9, sh = t - struck, shake = sh < .4 ? Math.sin(sh * 40) * .05 * (1 - sh / .4) : 0, tied = y.tie && best.includes(i) && t > tieAt(y.nails.length) && out < 0 ? Math.max(0, Math.sin((t - tieAt(y.nails.length)) * 7 - best.indexOf(i) * Math.PI * 2 / best.length)) : 0;
      d.position.set(x0, y0 + (1 - k) * Y * 1.4, tied * .25); d.rotation.set(0, 0, Math.sin(w * 1.2 + i * 1.7) * .012 + (1 - sat(come / 1.4)) * Math.sin(come * 9) * .12 + shake); d.scale.setScalar(size * (1 + tied * .05)); d.tag(.52 / size * (n > 6 ? .9 : 1), n > 1 && out < (wins ? .01 : 9)); d.pinned(out < (wins ? .01 : 9), .62 / size, y.part);
      if (out > 0 && !wins) { d.position.y -= 7 * out * out; d.position.x += (h1(i) - .5) * out * 1.6; d.rotation.z += (h1(i + 9) - .5) * out * 3; d.position.z -= out; }
      if (out > 0 && wins) {
        const g = ease(out / .7), big = Math.min(X * 1.15, Y * 1.18 / tall), mid = new THREE.Vector3(0, big * tall / 2 + Y * .02, .35), s = lerp(size, big, g); d.position.lerp(mid, g); d.scale.setScalar(s * (1 + Math.sin(Math.min(1, out / .7) * Math.PI) * .08)); d.rotation.z *= 1 - g;
        if (fly > 0) { const P = PLACE[y.part], S = this.wreck.ship, to = L.worldToLocal(this.world(P.at)), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, P.turn, 0)).premultiply(S.getWorldQuaternion(new THREE.Quaternion())).premultiply(L.quaternion.clone().invert()); d.position.lerp(to, fly); d.position.y += Math.sin(fly * Math.PI) * 1.2; d.quaternion.slerp(q, fly); d.scale.setScalar(lerp(big, P.w * this.berth.size, fly * fly)); }
      }
    });
    // Nails for wood, pegs for all else: each one comes from the front, and the sheet shakes. They stay in a row at the lower edge, so everybody can count them.
    while (this.nails.length < y.nails.length) { const G = new THREE.Group(); L.add(G); this.nails.push({ G, color: '' }); }
    this.nails.forEach((N, i) => {
      const q = y.step === 'vote' ? undefined : y.nails[i], d = q && this.drafts[q.on]; N.G.visible = false; if (!q || !d) return; const color = COLORS[crew.find(c => c.id === q.by)?.color ?? 0] ?? '#fffdf2'; if (N.color !== color + isWood(y.part)) { N.color = color + isWood(y.part); N.G.clear(); N.G.add(isWood(y.part) ? buildNail(color) : buildVote(color)); } if (N.G.parent !== d) d.add(N.G);
      const u = y.step === 'nails' ? t - NAIL.from - i * NAIL.gap : 9, same = y.nails.filter((m, j) => m.on === q.on && j < i).length, all = y.nails.filter(m => m.on === q.on).length, s = Math.min(1.5, size * .75) / size, k = u < 0 ? (u + .22) / .22 : 1; N.G.visible = k > 0 && fly < .4; const gap = Math.min(.235 * s, .8 / Math.max(1, all)), boss = y.tie === 'captain' && q.by === y.captain && t > tieAt(y.nails.length) && out < .5 ? 1 + Math.abs(Math.sin((t - tieAt(y.nails.length)) * 5)) * .7 : 1;
      N.G.position.set((same - (all - 1) / 2) * gap, -tall + (isWood(y.part) ? .11 : 0) * s + (h1(i + 3) - .5) * .03, .02 + (1 - k * k) * 1.6); N.G.rotation.set((1 - k) * -.5, 0, 0); N.G.scale.setScalar(s * boss);
    });
    // The same number of nails: A coin flies up, turns over and over, and lands on the part that it chooses.
    if (y.step === 'nails') {
      const m = this.coin, d = y.winner === null ? undefined : this.drafts[y.winner], u = t - tieAt(y.nails.length) - COIN.from, long = COIN.lands - COIN.from, q = sat(u / long); m.visible = y.tie === 'coin' && !!d && u > 0 && out < .25;
      if (m.visible && d) { const s = Math.min(1.5, Math.max(.55, size * .4)), on = new THREE.Vector3(d.position.x, d.position.y - size * tall / 2, .5), from = new THREE.Vector3(0, -Y * 1.1, 1.1); from.lerp(on, ease(q)); from.y += Math.sin(q * Math.PI) * Y * .75; m.position.copy(L.localToWorld(from)); m.quaternion.copy(L.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((1 - q) * long * 13, 0, 0))); m.scale.setScalar(s / .7 * (out > 0 ? 1 - out * 4 : 1 + Math.sin(sat((u - long) / .3) * Math.PI) * .2)); }
    }
    // The name of the painter
    const author = y.winner === null ? undefined : y.authors[y.winner], who = author === null ? { name: 'Krakeel', color: '#1f9486' } : (() => { const c = crew.find(q => q.id === author); return c && { name: c.name, color: COLORS[c.color] ?? '#fff' }; })();
    if (who && out > .35 && fly < .15) { if (this.ribbonName !== who.name + who.color) { this.ribbon?.removeFromParent(); this.ribbonName = who.name + who.color; this.ribbon = buildRibbon(who.name, who.color, 6); L.add(this.ribbon); } const big = Math.min(X * 1.15, Y * 1.18 / tall); this.ribbon!.visible = true; this.ribbon!.position.set(0, -big * tall / 2 - Y * .15, .5); this.ribbon!.scale.setScalar(Math.max(.01, spring((out - .35) / .7)) * .85); this.ribbon!.rotation.z = Math.sin(w * 1.5) * .015; } else if (this.ribbon) this.ribbon.visible = false;
  }

  // ---------------------------------------------------------------- The crew
  private poseCrew(v: ReefView, y: YardState, t: number, w: number, crew: readonly Mate[], turn: (G: THREE.Object3D, m?: number) => void): void {
    for (const [id, m] of this.papers) if (!crew.some(c => c.id === id)) { m.removeFromParent(); this.papers.delete(id); }
    const S = this.wreck.ship, launch = y.step === 'launch' ? t : -1, others = crew.filter(c => c.id !== y.captain);
    crew.forEach((c, i) => {
      const P = c.pirate.G, boss = c.id === y.captain, won = y.step === 'build' && y.authors[y.winner ?? 0] === c.id, done = y.step === 'draw' && y.done.includes(c.id), empty = y.waiting.includes(c.id), mood = yardMood(c.id, y, v.clock); let [x, z] = c.home, up = 0, dir = x < BENCH.x ? 1 : -1, look = Math.sin(w * .7 + i * 1.9), cheer = false; P.visible = true;
      if (mood === 'joy') up = Math.abs(Math.sin(w * 6.5 + i)) * (won ? .4 : .16); if (won && t > BUILD.fame) { cheer = true; look = 0; }
      if (launch >= 0) {
        // The captain goes to the bow and throws the bottle. Then all jump on board.
        if (boss) { const k = sat((launch - LAUNCH.name - .3) / 2.2), e = ease(k); x = lerp(x, AT_THE_BOW[0], e); z = lerp(z, AT_THE_BOW[1], e); if (k > 0 && k < 1) up = Math.abs(Math.sin(k * Math.PI * 8)) * .4; dir = 1; cheer = launch > LAUNCH.name + 2.6 && launch < LAUNCH.smash + .5; } else dir = launch < LAUNCH.name || x < AT_THE_BOW[0] ? 1 : -1;
        const j = boss ? 0 : 1 + others.indexOf(c), k = sat((launch - LAUNCH.board - j * .12) / .95); if (k > 0) { const spot = SPOTS[(j + 9) % 10]!, to = this.world(boss ? WHEEL : [spot[0] + .6, DECK, spot[1]]), e = ease(k); P.position.set(lerp(x, to.x, e), lerp(0, to.y, e) + Math.sin(k * Math.PI) * 3.2, lerp(z, to.z, e)); P.rotation.set(0, 0, k < 1 ? Math.sin(k * Math.PI * 2) * -.25 : S.rotation.z); if (k >= 1 && mood === 'joy') P.position.y += up * .7; c.pirate.act(w, { dir: 1, look, cheer: k >= 1 && launch > LAUNCH.plash + .4, mood: k < 1 ? 'joy' : mood }); turn(P); this.paperOf(c).visible = false; return; }
      }
      const m = this.paperOf(c), show = y.step === 'draw' && !empty, lifts = boss && launch > LAUNCH.name + 2.6 && launch < LAUNCH.throws + .25; P.position.set(x, up, z); P.rotation.set(0, 0, 0); c.pirate.act(w, { dir, look, cheer, mood, arms: show ? (done ? 'hold' : 'paint') : lifts ? 'raise' : undefined }); turn(P);
      // The sheet: before the body while the player paints, and over the head when it is ready. The hands are really there.
      m.visible = show; if (!show) return; const since = this.lifted.get(c.id), h = done ? 1 : 0; if (since === undefined) this.lifted.set(c.id, h); const lift = lerp(this.lifted.get(c.id)!, h, .14); this.lifted.set(c.id, lift);
      const scribble = 1 - lift, H = this.reachOf(c), big = lerp(.62, .92, lift); m.position.set(P.position.x + dir * H.paint[0] * scribble, P.position.y + lerp(H.paint[1], H.hold[1] + .42, lift), z + lerp(.34, -.14, sat(lift * 2.4))); m.rotation.set(-.12 * scribble, P.rotation.y, Math.sin(w * 13 + i * 2) * .02 * scribble + Math.sin(w * 2.1 + i) * .025 * lift); m.scale.setScalar(big);
    });
    // The fame for the winner
    const winner = y.step === 'build' ? crew.find(c => c.id === y.authors[y.winner ?? 0]) : undefined; if (y.step !== 'nails') this.coin.visible = false; this.stars.forEach((m, i) => { const u = t - BUILD.fame - i * .12, H = 6.4; m.visible = !!winner && u > 0 && u < .75; if (!m.visible || !winner) return; m.position.set(winner.home[0] + (h1(i + 3) - .5) * 1.1, H - u * u * 8.4, winner.home[1] + .55); m.rotation.set(0, u * 11 + i, 0); m.scale.setScalar(1.15); });
    { const m = this.bottle, boss = crew.find(c => c.id === y.captain), k = sat((launch - LAUNCH.throws) / (LAUNCH.smash - LAUNCH.throws)), from = boss ? boss.pirate.G.position : this.seat; m.visible = launch > LAUNCH.name + (boss ? 2.6 : .6) && k < 1; if (m.visible) { const R = boss && this.reachOf(boss).raise, hold = new THREE.Vector3(from.x + (R ? R[0] + .02 : .3), from.y + (R ? R[1] + .24 : .9), from.z + (R ? -.1 : .3)); m.position.copy(hold).lerp(this.world([8.3, 2.2, 1.0]), k); m.position.y += Math.sin(k * Math.PI) * 1.3; m.rotation.z = -.2 + Math.sin(w * 3) * .12 * (1 - k) - k * 9; m.scale.setScalar(.95); } }
  }
  private reaches = new Map<string, ReturnType<typeof reachOf>>(); private reachOf(c: Mate): ReturnType<typeof reachOf> { const k = c.pirate.id; let r = this.reaches.get(k); if (!r) this.reaches.set(k, r = reachOf(k)); return r; }
  private lifted = new Map<string, number>();
  private paperOf(c: Mate): Card { let m = this.papers.get(c.id); if (!m) { this.papers.set(c.id, m = buildPaper(COLORS[c.color] ?? '#fff')); this.scene.add(m); } return m; }

  // ---------------------------------------------------------------- Krakeel, the parrot
  /** He sits on the rail, on the line with the drafts, or at the part that he puts on. He flies from place to place. */
  private poseParrot(y: YardState, t: number, w: number, dt: number, turn: (G: THREE.Object3D, m?: number) => void): void {
    const S = this.bird, G = this.parrot.G, speaks = this.voice.line?.startsWith('w') || (!!this.voice.caption && !this.voice.line), shows = y.step === 'vote' || y.step === 'nails', cam = this.camera; let to: THREE.Vector3, size = 1.55;
    if (shows) { const Y = Math.tan(cam.fov * Math.PI / 360) * D; to = new THREE.Vector3(Y * cam.aspect * .84, Y * .645, -D - .05).applyMatrix4(cam.matrixWorld); size = .52; }
    else if (y.step === 'build' && t > BUILD.fly && t < BUILD.say) { const [X, Y, Z] = WORKS_AT[y.part], low = y.part === 'flag' ? (1 - ease(this.climbs(y, t))) * FLAG.climb : 0; to = this.world([X, Y - low, Z + Math.min(.8, low)]); } else if (y.step === 'launch') to = this.world(t < LAUNCH.name - .4 ? RAIL : t < LAUNCH.board ? BOW : HELM); else to = this.world(RAIL);
    const far = this.seat.distanceTo(to), k = 1 - Math.exp(-dt * (y.step === 'launch' && t > LAUNCH.slide ? 14 : 4.6)); this.seat.lerp(to, k); const flies = far > .5 && !(y.step === 'launch' && t > LAUNCH.slide); this.flying = lerp(this.flying, flies ? 1 : 0, 1 - Math.exp(-dt * 12));
    S.t = w; S.op = speaks ? this.voice.mouth : 0; S.blink = blinkAt(w, 9); S.head = S.turn = 0; S.flight = this.flying > .5 ? 1 : 0; if (S.flight) S.turn = .14; const nails = y.step === 'build' && isWood(y.part) && t > BUILD.there - .1 && t < BUILD.there + .8; if (nails) S.head = Math.sin((t - BUILD.there) * 20) * .5;
    S.dir = flies ? (to.x > this.seat.x ? 1 : -1) : shows ? -1 : y.step === 'launch' ? 1 : Math.sin(w * .31) > .2 ? 1 : -1; G.visible = true; G.position.copy(this.seat); G.position.y += this.flying * .35; const s = G.scale.x; G.scale.setScalar(this.key && s ? lerp(s, size, k) : size); G.rotation.z = shows ? Math.sin(w * 1.3) * .04 : 0; turn(G); this.parrot.act(S); if (speaks) this.speakerX = G.position.clone().project(cam).x / 2 + .5;
  }
}
