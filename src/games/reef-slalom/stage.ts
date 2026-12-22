// Draws this chapter: one single shot from the lobby to the wheel, into the boats, between the rocks and into the storm.
// The server decides everything that counts. This file gets the clock and the world and shows them.
import * as THREE from 'three';
import { TAU, form, lerp, sat, smooth, sp } from '../../stage/paintbox.js';
import { Card, Figure, Parrot, Pirate, blinkAt, cardboard, lambert, mesh, openPaintbox, parrotState, piece, textureOf, toColor } from '../../stage/cardboard.ts';
import { needParts } from '../../stage/crew.ts';
import { AFTERDECK, CATHEAD, DECK, buildShip } from '../../stage/ship.ts';
import { COAST_STEP, COAST_W, Q, REEF, Rock, beforeSea, buildBoat, buildCoast, buildOpenSea, buildRibbon, buildShark, buildSky, coinPicture, h1, splashPicture, spring, type Boat } from '../../stage/reef.ts';
import { moveSun, type Shot } from '../../stage/renderer.ts';
import type { Sound } from '../../stage/sound.ts';
import { COLORS, type Phase, type PlayerInfo } from '../../shared/protocol.ts';
import { PLANKS, edgeAt, type ReefWorld } from './rules.ts';
import { LINES, type Line, type Shout } from './lines.ts';
import { Feeling, moodOf } from './mood.ts';
import { Oars } from './oars.ts';
import { ALONE, ANCHOR_DOWN, ANCHOR_UP, CALL_EVERY, CUES, DARK, FILM_FROM, FIRST_CALL, LIGHTNING, LINE_UP, PUSH_OFF, THROUGH, filmTime } from './timing.ts';

/** clock: seconds of the chapter. at: the clock when the phase started. boats: the players in the race, from left to right. */
export interface ReefView { clock: number; phase: Phase; at: number; world: ReefWorld; boats: readonly string[]; waiting: readonly string[]; crew: readonly PlayerInfo[]; winner: string | null }

type V3 = readonly [number, number, number];
const ease = (k: number) => { k = sat(k); return k * k * (3 - 2 * k); }, easeMore = (k: number) => { k = sat(k); return k * k * k * (k * (k * 6 - 15) + 10); };
const V0 = 9 * Q, B0 = -44, THRUST = .5 * V0 * (LINE_UP - PUSH_OFF), AX = CATHEAD.z, AZ = -CATHEAD.x;

/** The same moments in the time of the film */
/** How high the voice of each pirate is, by colour */
const VOICES = [1.16, .84, 1.0, 1.34, .92, 1.24, .8, 1.08, 1.42, .88];
const PUSHED = filmTime(PUSH_OFF), LINED = filmTime(LINE_UP);
const WELCOME = [(n: string) => `Noch eine Landratte! Willkommen an Bord, ${n}!`, (n: string) => `${n}! Fass hier bloß nichts an.`, (n: string) => `Aha, ${n}. Kannst du wenigstens schwimmen?`, (n: string) => `${n} an Bord! Jetzt liegt die Möwe tiefer.`];
const CALLS = [(n: string) => `${n}! Links, rechts! Wir warten!`, (n: string) => `${n}! Schläfst du? Beweg dein Boot!`, (n: string) => `Ohne ${n} fahren wir nicht. Noch nicht.`];

// Camera path of the film: [time, position, look-at point]. The first entry is the lobby. Then the game camera takes over softly, without a cut.
const CAMERA_PATH: readonly (readonly [number, V3, V3])[] = [[0, [3.5, 5.9, 9.6], [.1, 4.95, 4.7]], [3.4, [3.0, 5.7, 9.1], [.1, 4.95, 4.6]], [6.6, [6.4, 8.4, 9.6], [1.6, 4.4, -8]], [9.4, [9.6, 7.6, 5.6], [2.6, 2.4, -9]], [12.2, [9.9, 7.2, 2.0], [3.2, -.4, -11]], [13.8, [9.4, 7.8, -7.5], [2.4, .0, -24]], [15.4, [6.6, 8.2, -20], [1.0, .4, -46]], [18, [2, 8, -44], [0, .2, -74]]];
const LOBBY: { p: V3; b: V3; fov: number; ry: number } = { p: [-2.7, 5.4, 22.6], b: [-2.7, 3.7, 0], fov: 38, ry: .16 };
function pathAt(j: 1 | 2, t: number): number[] {
  let i = 0; while (i < CAMERA_PATH.length - 2 && t > CAMERA_PATH[i + 1]![0]) i++; const P = (n: number) => CAMERA_PATH[Math.max(0, Math.min(CAMERA_PATH.length - 1, n))]!, a = P(i), b = P(i + 1), z = P(i - 1), c = P(i + 2), T = b[0] - a[0], u = sat((t - a[0]) / T), u2 = u * u, u3 = u2 * u;
  return [0, 1, 2].map(k => { const q = k as 0 | 1 | 2, m0 = (b[j][q] - z[j][q]) / Math.max(.01, b[0] - z[0]) * T, m1 = (c[j][q] - a[j][q]) / Math.max(.01, c[0] - a[0]) * T; return (2 * u3 - 3 * u2 + 1) * a[j][q] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[j][q] + (u3 - u2) * m1; });
}
/** Where and when the boats hit the water: [x, z, time]. The first ones are the best places. */
const LANDINGS: readonly V3[] = [[4.4, -6.8, 10.9], [-4.0, -.8, 10.7], [5.6, 2.2, 9.9], [-3.8, -5.4, 10.15], [5.0, -2.2, 10.4], [7.6, -4.6, 10.6], [-6.4, -3.2, 10.45], [7.4, -9.4, 11.0], [-6.2, -8.0, 10.95], [3.0, -11.4, 11.05]];
const SUN = new THREE.Vector3(-16, 34, 24);
/** Places of the crew on the deck, in the ship: [x, z] */
const SPOTS: readonly (readonly [number, number])[] = [4, 2, 6, 3, 5, 1, 7, 0, 8, 9].map(k => [-2.4 + k * .8, k % 2 ? .95 : .15]);

interface Player { id: string; color: number; name: string; pirate: Pirate; boat: Boat; ribbon: Card | null; ribbonWidth: number; joined: number; spot: number; x: number; feeling: Feeling; oars: Oars }
interface Wreck { t: number; d: number; x: number; driftX: number }
interface Splash { card: Card; t0: number; s: number }

export class ReefStage {
  readonly scene = new THREE.Scene();
  /** The line of Krakeel, or nothing */
  caption = '';
  /** Place of Krakeel on the screen, from 0 (left) to 1 (right) */
  speakerX = .5;
  private gull = new THREE.Group(); private ship; private sea; private sky; private anchor; private chain; private captain; private parrot = new Parrot(1.1); private bird = parrotState(); private rocks: Rock[]; private sideRocks: Rock[]; private coast: THREE.Mesh[]; private sharks: Card[]; private splashes: Splash[]; private coins: Card[]; private amb; private sun;
  private players = new Map<string, Player>(); private wrecks = new Map<string, Wreck>(); private slots = new Map<number, { n: number; shark: boolean; w?: number }>(); private since = new Map<number, number>();
  private idle = 0; private lobbySince = 0; private t = FILM_FROM; private phase: Phase = 'lobby'; private cue = 0; private lightning = -9; private vE = 0; private winnerX = 0; private boatX = 0; private called = 0; private known = false; private lastSeen = -9; private hits = new Map<string, { hit: number; at: number }>(); private hitSaid = false; private passed = -Infinity; private shipX = 0; private shipTurn = 0; private shake = { at: -9, s: 0 };
  private saying: Line | null = null; private sayingSince = -9; private sayingFor = 0; private crashLine = 0; private nearLine = 0; private lastNear = -9; private strongCurrent = false; private nearSeen = 0;

  /** Paints and folds everything. It takes some seconds. */
  constructor(private camera: THREE.PerspectiveCamera, private sound: Sound) {
    openPaintbox(); const sc = this.scene, p = REEF; sc.fog = new THREE.Fog(toColor('#c4e2d6'), 58, 132);
    this.ship = buildShip(); this.gull.add(this.ship); this.sea = buildOpenSea(p); this.sky = buildSky(p); sc.add(this.gull, this.sea, this.sky);
    this.anchor = piece(150, 190, 75, 20, g => { form(g, sp([[-9, 0, 1], [9, 0, 1], [9, 104, 1], [46, 84], [66, 52, 1], [72, 96], [40, 140], [0, 156], [-40, 140], [-72, 96], [-66, 52, 1], [-46, 84], [-9, 104, 1]]), { c: ['#6a6a88', '#4a4468', '#1b1836'] }); form(g, sp([[-38, 18, 1], [38, 18, 1], [38, 32, 1], [-38, 32, 1]]), { c: ['#dcae80', '#b98258', '#7e4732'] }); }, { d: .16 });
    this.chain = mesh(new THREE.CylinderGeometry(.06, .06, 1, 6), lambert({ color: 0x4a4468 })); this.ship.add(this.anchor, this.chain);   // They are a part of the ship, so they roll with it.
    this.captain = new Pirate('captain', 0); sc.add(this.captain.G, this.parrot.G);
    this.rocks = Array.from({ length: 44 }, (_, i) => new Rock(i)); this.sideRocks = Array.from({ length: 26 }, (_, i) => new Rock(44 + i)); this.coast = buildCoast(24); this.sharks = Array.from({ length: 6 }, buildShark); sc.add(...this.coast, ...this.rocks, ...this.sideRocks, ...this.sharks);
    { const c = splashPicture(), map = textureOf(c); this.splashes = Array.from({ length: 16 }, () => ({ card: cardboard(c, 300, 260, 150, 236, { map, d: .08, n: 2, recv: false }), t0: -99, s: 1 })); sc.add(...this.splashes.map(s => s.card)); }
    { const c = coinPicture(), map = textureOf(c); this.coins = Array.from({ length: 18 }, () => cardboard(c, 70, 70, 35, 35, { map, d: .08, n: 3, glow: .25, edge: '#b07838', back: '#ffd670' })); sc.add(...this.coins); }
    { const spare = buildBoat(COLORS[0], 0); spare.visible = false; sc.add(spare); }   // Nobody sees this boat. With it the shaders of all boats are ready before the first player comes.
    this.amb = new THREE.HemisphereLight(0xeaf4f2, 0x3f6f90, 2.0); const S = this.sun = new THREE.DirectionalLight(0xfff0d8, 2.2); S.castShadow = true; Object.assign(S.shadow.camera, { left: -26, right: 26, top: 26, bottom: -34, near: 1, far: 110 }); S.shadow.mapSize.set(1536, 1536); S.shadow.bias = -.001; S.shadow.normalBias = .1; sc.add(this.amb, S, S.target);
  }

  // ---------------------------------------------------------------- What Krakeel says
  // One sentence after the other. Nothing breaks off a sentence: The next one waits, or it is left out when it comes too late.
  private queue: { line: Line | null; text: string; until: number }[] = [];
  private get quiet(): boolean { return !this.caption && !this.queue.length && this.idle >= this.shoutEnd; }
  private shoutEnd = 0; private lastShout = -9; private shouts = 0;
  /** A pirate shouts something, but only when nobody else speaks. Krakeel waits until it is over. */
  private shout(p: Player | undefined, words: readonly Shout[], pause = 0, inLobby = false): void {
    if (!p || !(inLobby ? this.idle >= this.shoutEnd : this.quiet) || this.idle - this.lastShout < pause) return; const k = words[this.shouts++ % words.length]!, rate = VOICES[p.color % VOICES.length]!;
    this.lastShout = this.idle; this.shoutEnd = this.idle + (this.sound.seconds(k) ?? .6) / rate + .15; this.sound.voice(k, rate);
  }
  /** wait: so many seconds this line may come later */
  private say(line: Line, wait = 0): void { if (!this.queue.some(q => q.line === line)) this.queue.push({ line, text: LINES[line], until: this.idle + wait }); this.nextLine(); }
  /** A line with a name. No recording can know the name, so he screeches, and the text shows it. */
  private call(text: string, wait = 0): void { this.queue.push({ line: null, text, until: this.idle + wait }); this.nextLine(); }
  private nextLine(): void {
    if (this.caption) { if (this.idle - this.sayingSince <= this.sayingFor) return; this.caption = ''; this.saying = null; }
    if (this.idle < this.shoutEnd) return;
    while (this.queue.length && this.queue[0]!.until < this.idle) this.queue.shift();
    const q = this.queue.shift(); if (!q) return; this.saying = q.line; this.caption = q.text; this.sayingSince = this.idle;
    if (q.line) { this.sayingFor = (this.sound.seconds(q.line) ?? .5 + q.text.length * .055) + .2; this.sound.voice(q.line); } else { this.sayingFor = 1.6 + q.text.length * .055; this.sound.squawk(); }
  }
  private beak(): number { const u = this.idle - this.sayingSince, E = this.saying && this.sound.loudness[this.saying]; if (!this.caption) return 0; if (E) return u < E.length / 30 ? sat(E[Math.floor(u * 30)]! * 3.4) : 0; return u < Math.min(1.8, this.sayingFor) ? .5 + .5 * Math.sin(u * 19) : 0; }

  // ---------------------------------------------------------------- The crew
  private updateCrew(v: ReefView): void {
    for (const c of v.crew) {
      let p = this.players.get(c.id);
      if (!p) {
        const look = `player${c.color}`; needParts(look);
        const used = new Set([...this.players.values()].map(q => q.spot)); let spot = 0; while (used.has(spot)) spot++;
        p = { id: c.id, color: c.color, name: c.name, pirate: new Pirate(look, c.color + 1, 1.15), boat: buildBoat(COLORS[c.color] ?? COLORS[0], c.color), ribbon: null, ribbonWidth: 0, joined: this.known ? this.idle : -9, spot, x: 0, feeling: new Feeling(), oars: new Oars() }; beforeSea(p.pirate.G); if (this.known && v.phase === 'lobby') this.shout(p, ['s1'], 1.5, true);
        this.players.set(c.id, p); this.scene.add(p.pirate.G, p.boat); 
        if (this.known && v.phase === 'lobby') this.call(WELCOME[(this.players.size + c.name.length) % WELCOME.length]!(c.name), 4);
      }
      const w = Math.min(2.7, Math.min(2.4, 13 / Math.max(1, v.boats.length - 1)) * Q * .98);
      if (!p.ribbon || p.name !== c.name || (v.boats.includes(c.id) && Math.abs(p.ribbonWidth - w) > .01)) { p.name = c.name; p.ribbonWidth = w; if (p.ribbon) this.drop(p.ribbon); p.ribbon = buildRibbon(c.name, COLORS[c.color] ?? COLORS[0], w); p.ribbon.position.set(0, .38, 2.5); p.ribbon.rotation.x = -.62; p.boat.hull.add(p.ribbon); }
    }
    for (const [id, p] of this.players) if (!v.crew.some(c => c.id === id)) { p.pirate.dispose(); this.drop(p.pirate.G); this.drop(p.boat); this.players.delete(id); }
    if (v.crew.length) this.known = true;
  }
  private drop(o: THREE.Object3D): void { o.removeFromParent(); o.traverse(q => { if (!(q instanceof THREE.Mesh)) return; q.geometry.dispose(); for (const m of [q.material, q.customDepthMaterial] as (THREE.MeshLambertMaterial | undefined)[]) { m?.map?.dispose(); m?.dispose(); } }); }

  // ---------------------------------------------------------------- Moments: things that happen once
  private splash(x: number, z: number, s = 1, loud = 1): void { const q = this.splashes.reduce((a, b) => a.t0 < b.t0 ? a : b); q.t0 = this.idle; q.card.position.set(x, -.2, z); q.s = s; if (loud) this.sound.splash(s * loud); }
  private restart(): void { this.wrecks.clear(); this.slots.clear(); this.since.clear(); this.cue = 0; this.lightning = -9; this.called = 0; this.boatX = this.winnerX = 0; this.lastSeen = -9; this.hits.clear(); this.hitSaid = false; this.passed = -Infinity; this.shipX = this.shipTurn = 0; this.shake.at = -9; this.nearSeen = 0; this.strongCurrent = false; this.queue = []; for (const s of this.splashes) s.t0 = -99; }

  /** Goes to the clock of the server. After a break or a reload it jumps there, without the noises of the missed time. */
  private moments(v: ReefView, dt: number): void {
    if (v.phase !== this.phase) { if (v.phase === 'lobby') { this.lobbySince = this.idle; this.restart(); } if (v.phase === 'film' && !this.saying) this.caption = ''; if (v.phase === 'ending') this.sound.win(); this.phase = v.phase; }
    this.nextLine();
    if (v.phase === 'lobby') { this.t = FILM_FROM; return; }
    let before = this.t; const error = v.clock - before - dt; this.t = Math.abs(error) > .4 ? v.clock : before + Math.max(0, dt + error * Math.min(1, dt * 3)); if (this.t - before > 3 || this.t < before) { before = this.t; while (this.cue < CUES.length && CUES[this.cue]![0] <= this.t) this.cue++; }
    const t = this.t, now = (m: number) => before < m && t >= m, f = filmTime(t), fB = filmTime(before), nowInFilm = (m: number) => fB < m && f >= m, uE = v.phase === 'ending' ? t - v.at : -1, bE = before - v.at;
    while (this.cue < CUES.length && t >= CUES[this.cue]![0]) this.say(CUES[this.cue++]![1], 2);
    if (now(ANCHOR_DOWN + .3) || now(ANCHOR_UP)) this.sound.chain(); if (nowInFilm(8.85) || now(ANCHOR_UP + .75)) this.splash(AX + .3, AZ, 1.3);
    for (const [x, z, m] of this.landings(v.boats.length)) if (nowInFilm(m)) this.splash(x, z, 1.15, v.boats.length > 6 ? .5 : .8);
    if (v.phase === 'practice' && v.waiting.length && now(FIRST_CALL + this.called * CALL_EVERY)) { const c = v.crew.find(q => q.id === v.waiting[this.called % v.waiting.length]); if (c) this.call(CALLS[this.called % CALLS.length]!(c.name)); this.called++; }
    for (const h of v.world.obstacles) if (!this.since.has(h.id)) this.since.set(h.id, this.idle);
    // A hit costs a plank. The first time Krakeel tells what that means.
    if (v.phase === 'race') for (const b of v.world.boats) if (b.hit !== null && this.hits.get(b.id)?.hit !== b.hit) {
      this.hits.set(b.id, { hit: b.hit, at: this.idle - Math.max(0, v.world.time - b.hit) }); if (b.out !== null || v.world.time - b.hit > 1) continue; this.splash(b.x * Q, this.line(v) - b.d * Q, .8, .7); this.sound.crash(.5); this.shake = { at: this.idle, s: .5 };
      if (!this.hitSaid && !v.world.last) { this.hitSaid = true; this.say('r20', 2.5); } else this.shout(this.players.get(b.id), ['s7', 's3'], 2);
    }
    if (v.phase === 'race' || v.phase === 'ending') for (const b of v.world.boats) if (b.out !== null && !this.wrecks.has(b.id)) {
      const near = [...v.world.obstacles].sort((p, q) => Math.hypot(p.x - b.x, p.d - b.d) - Math.hypot(q.x - b.x, q.d - b.d))[0] ?? { x: b.x, r: .6 };
      this.wrecks.set(b.id, { t: this.idle, d: b.d, x: b.x * Q, driftX: near.x * Q + (b.x < near.x ? -1 : 1) * (near.r * Q * 1.2 + 1.5) }); this.splash(b.x * Q, this.line(v) - b.d * Q, 1.7); this.sound.crash(); this.shake = { at: this.idle, s: 1 };
      this.shout(this.players.get(b.id), ['s6', 's7']); if (!v.world.last) this.say((['r5', 'r19', 'r6'] as const)[this.crashLine++ % 3]!, 2.2);
    }
    // The last piece: One boat is left, or the open sea is near.
    const last = v.world.last, afloat = v.world.boats.filter(b => b.out === null); if (last && afloat.length) this.winnerX = (afloat.find(b => b.id === v.winner) ?? afloat[0]!).x * Q;
    if (last && this.lastSeen < 0) this.lastSeen = this.idle;
    if (last && v.phase === 'race' && last.lost === null && this.idle - this.lastSeen >= .5 && this.idle - this.lastSeen - dt < .5) this.say(afloat.length === 1 && v.boats.length > 1 ? 'r10' : 'r22', 3);
    if (v.phase === 'race' && !last) this.comments(v);
    if (v.phase !== 'ending') this.vE = v.world.speed * Q; else if (!this.vE) this.vE = 15;
    const lost = this.sinceTheCrash(v), lB = lost - (t - before), then = (m: number) => lB < m && lost >= m, soon = (m: number) => bE < m && uE >= m;
    const storm = (at: number) => { if (soon(at + LIGHTNING[1] + .5)) this.shout(this.someone(null), ['s2']); if (soon(at + DARK)) this.say('r8', 2); for (const m of LIGHTNING) if (soon(at + m)) { this.lightning = this.idle; this.sound.thunder(); } };
    const gold = (at: number) => { if (soon(at)) this.say('r11', 2); for (let i = 0; i < 6; i++) if (soon(at + .1 + i * .2)) this.sound.coin(i); };
    if (last?.lost == null) {                                   // One boat has found the way, and the ship is right behind it.
      if (soon(THROUGH.say)) this.say('r7', 2); gold(THROUGH.gold); if (soon(THROUGH.boarding + 1)) this.sound.splash(.4); if (soon(THROUGH.storm - .9)) this.shout(this.someone(v.winner), ['s8', 's9']); storm(THROUGH.storm); return;
    }
    // All boats are broken: silence. Then the ship must find its way alone. At each row of rocks it nearly gets stuck.
    if (then(ALONE.say)) this.say('r12', 2); if (then(ALONE.brave)) this.say('r23', 3);
    if (lost > ALONE.sail) for (const [d, x] of last.gaps) { const at = v.world.distance + d; if (at <= this.passed || (this.line(v) - this.gull.position.z) / Q < d - 3.4) continue; if (this.passed > 0) { const side = x > this.gull.position.x / Q ? 1 : -1; this.sound.creak(2.2, .7); this.sound.crash(.3); this.splash(x * Q + side * 3, this.gull.position.z - 5, 1.1, .5); this.shake = { at: this.idle, s: .35 }; } this.passed = at; }
    if (soon(ALONE.done)) this.say('r13', 2); gold(ALONE.gold); if (soon(ALONE.storm - 1.2)) this.shout(this.someone(null), ['s4']); storm(ALONE.storm);
  }
  /** Somebody else than this one */
  private someone(not: string | null): Player | undefined { const L = [...this.players.values()].filter(p => p.id !== not); return L[this.shouts % Math.max(1, L.length)]; }
  /** Seconds since the last boat has crashed. Below 0 while one is on its way, and also after one got through. */
  private sinceTheCrash(v: ReefView): number { const lost = v.world.last?.lost; return lost == null ? -1 : lost + Math.max(0, v.phase === 'ending' ? this.t - v.at : 0); }
  /** The way of the ship between the rocks: place to the right and direction, at a distance from the row of boats. All in units of the rules. */
  private wayAt(gaps: readonly (readonly [number, number])[], d: number): [number, number] {
    if (!gaps.length) return [0, 0]; const n = gaps.length, i = gaps.findIndex(g => g[0] > d); if (i < 0) return [gaps[n - 1]![1], 0]; if (i === 0) return [gaps[0]![1], 0];
    const [d0, x0] = gaps[i - 1]!, [d1, x1] = gaps[i]!, u = (d - d0) / (d1 - d0); return [lerp(x0, x1, u * u * (3 - 2 * u)), (x1 - x0) / (d1 - d0) * 6 * u * (1 - u)];
  }

  /** Now and then he says something about the race, but only when he has nothing else to say. */
  private comments(v: ReefView): void {
    if (!this.strongCurrent && v.world.time > 11 && this.quiet) { this.strongCurrent = true; this.say('r15'); }
    for (const b of v.world.boats) if (b.out === null && b.near !== null && b.near > this.nearSeen) {
      this.nearSeen = v.world.time; if (this.quiet && this.idle - this.lastNear > 7) { this.lastNear = this.idle; if (this.nearLine++ % 2) this.shout(this.players.get(b.id), ['s5', 's4']); else this.say((['r16', 'r17', 'r18'] as const)[(this.nearLine >> 1) % 3]!); }
    }
  }
  private landings(n: number): V3[] { return LANDINGS.slice(0, n).sort((a, b) => a[0] - b[0]); }
  /** z of the row of boats. After the race the last boat goes on and gets slower. */
  private line(v: ReefView): number {
    let z = B0 + THRUST - v.world.distance * Q; if (v.phase !== 'ending') return z; const u = this.t - v.at, k = sat(u / 2.6), slow = 2.6 * (k * k * k - k * k * k * k / 2) + Math.max(0, u - 2.6); z -= this.vE * u + (5.2 - this.vE) * slow; return z;
  }

  // ---------------------------------------------------------------- One picture
  /** dt: real seconds since the last picture */
  update(v: ReefView, dt: number): Shot {
    this.idle += dt; const w = this.idle; this.updateCrew(v); this.moments(v, dt); const t = filmTime(this.t), cam = this.camera, lobby = v.phase === 'lobby', uE = v.phase === 'ending' ? this.t - v.at : -1, last = v.world.last, lost = this.sinceTheCrash(v), alone = lost >= 0, E = alone ? ALONE : THROUGH;
    /* The clock of the ship at the end: From 1.2 on it comes into the picture, at 7.4 it is there. It hurries when no boat is left. */ const uS = alone ? lost < ALONE.ship ? -1 : 1.2 + (lost - ALONE.ship) * 1.65 : uE < 0 ? -1 : .8 + uE * 1.25;
    const B = this.line(v), field = B0 + THRUST - v.world.distance * Q, inBoats = v.phase === 'practice' || v.phase === 'race' || uE >= 0;
    const A = cam.aspect, narrow = A < 1.25, f = narrow ? 56 : 42, D = (edgeAt(v.world.reef, v.world.distance) * Q + 4.6) / (Math.tan(f * Math.PI / 360) * A), boats = new Map(v.world.boats.map(b => [b.id, b]));
    // Without a boat the ship follows the gaps between the rocks. Its bow and its stern follow the same way.
    const shipZ = uS < 0 ? 0 : lerp(cam.position.z + 46, B + (alone ? lerp(-3, 1.5, ease(uE / 4)) : 1.5), easeMore((uS - 1.4) / 6.0)); if (alone && uS > 0) { const [x, turn] = this.wayAt(last!.gaps, (field - shipZ) / Q), soft = 1 - Math.exp(-dt * 7); this.shipX = lerp(this.shipX, x * Q, soft); this.shipTurn = lerp(this.shipTurn, uE > .5 ? 0 : Math.atan(turn), soft); this.winnerX = this.shipX + 1.2; }
    const sx = this.winnerX;
    // Camera
    { const left = v.world.boats.filter(b => b.out === null), mean = inBoats && left.length ? left.reduce((s, b) => s + b.x, 0) / left.length * Q : 0; this.boatX = lerp(this.boatX, mean, 1 - Math.exp(-dt * 3)); }
    const game = [[this.boatX * .22, D * .42, B + D], [this.boatX * .16, 1.1, B - 17]] as const, start = easeMore((t - FILM_FROM) / 5.3), course = ease((t - FILM_FROM) / 4.8); let p: number[], b: number[], fov: number;
    { const k = easeMore((t - 12.2) / 3.9), kx = easeMore((t - 13.1) / 3.5), fp = pathAt(1, Math.min(t, 18)), fb = pathAt(2, Math.min(t, 18)); p = fp.map((q, i) => lerp(lerp(LOBBY.p[i]!, q, start), game[0][i]!, i ? k : kx)); b = fb.map((q, i) => lerp(lerp(LOBBY.b[i]!, q, start), game[1][i]!, i ? k : kx)); fov = lerp(lerp(LOBBY.fov, narrow ? 54 : 40, start), f, k); if (narrow && k < 1) { const e = (1 - k) * .16; p = p.map((q, i) => q + (q - b[i]!) * e); } }
    if (alone && uS > 0) { const e = easeMore((uS - .6) / 5), x = this.shipX; p = p.map((q, i) => lerp(q, [x * .42, 14.5, B + 25][i]!, e)); b = b.map((q, i) => lerp(q, [x * .66, 1.6, B - 13][i]!, e)); }
    if (alone ? uE > 0 : uS > 0) { const u = alone ? uE + 1.4 : uS, e = easeMore((u - .8) / 5.2), s = sx > 2.5 ? -1 : 1, q = easeMore((u - 2.4) / 3.8) * (1 - easeMore((uE - E.storm + .4) / 4.6)) /* on the open sea it looks at the crew, in the storm ahead */, zp = [sx + s * lerp(10.5, 15.5, q), lerp(8.6, 7.9, q), B + lerp(21, 11.5, q)], zb = [sx + s * lerp(.6, -.8, q), lerp(4.6, 4.3, q), B - lerp(8, 3.4, q)]; p = p.map((q, i) => lerp(q, zp[i]!, e)); b = b.map((q, i) => lerp(q, zb[i]!, e)); }
    { const u = w - this.shake.at; if (u < .35) { const q = (1 - u / .35) * this.shake.s; p[1]! += Math.sin(w * 90) * .16 * q; p[0]! += Math.cos(w * 77) * .12 * q; } }
    const aim = new THREE.Vector3(b[0], b[1], b[2]); cam.fov = fov; cam.position.set(p[0]!, Math.max(1.2, p[1]!), p[2]!); cam.lookAt(aim); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const cz = cam.position.z, turn = (G: THREE.Object3D, m = 1.2) => { G.rotation.y = Math.max(-m, Math.min(m, Math.atan2(cam.position.x - G.position.x, cam.position.z - G.position.z))) * .8; };
    this.sea.move(w, cz); this.sky.position.set(cam.position.x * .92, 0, cz); this.sky.clouds.forEach((m, i) => { m.position.x = (i ? 24 : -18) + Math.sin(w * (i ? .012 : .009) + i) * 14; });
    // Light: grey morning, the storm comes at the end
    const dusk = Math.max(ease((uE - E.storm) / 4.0), alone ? .55 * ease(lost / 2.5) * (1 - ease(uE / 2.5)) : 0) /* It also gets a little dark when all boats are lost. */, flash = w - this.lightning < .28 ? 1 - (w - this.lightning) / .28 : 0; this.sky.darken(dusk * (1 - flash * .16)); this.sky.lightning.forEach((m, i) => { const u = uE - E.storm - LIGHTNING[i]!; m.visible = u > 0 && u < .34; m.position.x = (sx > 2.5 ? -1 : 1) * [-4, -26][i]!; m.material.opacity = 1 - sat((u - .16) / .18); });
    this.amb.intensity = lerp(2.0, .62, dusk) + flash * 1.7; this.sun.intensity = lerp(2.2, .30, dusk) + flash * 1.5; (this.scene.fog as THREE.Fog).color.copy(toColor('#c4e2d6')).lerp(toColor('#2c2c50'), dusk * (1 - flash * .3)); this.sun.target.position.set(cam.position.x * .5, 0, inBoats ? B - 4 : lerp(0, B, easeMore((t - 9) / 5))); moveSun(this.sun, SUN);
    // The ship: in the lobby it shows its side, then it turns to its course. At the end it catches up with the last boat.
    const behind = uS >= 0, swell = 1 + 2.4 * ease((uE - 1) / 6), ry = behind ? Math.PI / 2 - (alone ? this.shipTurn : 0) : lerp(LOBBY.ry, Math.PI / 2, course); this.gull.visible = behind ? uS > 1.2 : t < LINED + 3; this.gull.rotation.y = ry; this.gull.position.set(!behind ? 0 : alone ? this.shipX : lerp(0, sx - 1.2, ease((uS - 1.2) / 5)), Math.sin(w * 1.15) * .09 * swell, behind ? shipZ : -.7 * Math.max(0, Math.min(6, this.t - ANCHOR_UP - 1.4)) ** 2 /* the anchor is up, and it follows the boats */);
    { const curve = smooth(-4.6, -2.2, t) * (1 - smooth(-1.4, .6, t)) + (behind ? 0 : smooth(1.6, 3.6, t) * (1 - smooth(5.0, 8.0, t))); this.ship.rotation.set(Math.sin(w * .9) * .014 * swell + curve * .07 + (alone && behind ? this.shipTurn * .28 : 0), 0, Math.sin(w * .75 + 1) * .012 * swell); this.ship.wheel.inner.rotation.z = -(smooth(-4.6, -1, t) * 4.2 + smooth(1.5, 3.6, t) * 5.6) + Math.sin(w * .8) * .06; this.ship.wave(w); for (const m of this.ship.frontShrouds) m.visible = t > -1.6; this.gull.updateMatrixWorld(true); }
    const onShip = (x: number, y: number, z: number) => this.ship.localToWorld(new THREE.Vector3(x, y, z));
    { const up = easeMore((this.t - ANCHOR_UP) / 1.6), a = behind ? 0 : easeMore((t - 7.5) / 1.35) ** 1.5 * (1 - up), top = CATHEAD.y - .1, y = lerp(top - .12, -1.4, a), below = t > 9.1 && up < .12; this.anchor.visible = behind || !below; this.chain.visible = true; this.anchor.position.set(-AZ, y, AX); this.anchor.rotation.set(0, -ry, (Math.sin(w * .75 + .5) * .05 + Math.sin(w * 5) * .08 * sat(t + 5)) * (1 - a)); this.chain.scale.y = Math.max(.05, top - y); this.chain.position.set(-AZ, (top + y) / 2, AX); }
    Figure.budget = 1;
    { const C = this.captain, G = C.G, busy = t > 1.5 && t < 3.6; G.visible = this.gull.visible; if (G.visible) { C.act(w, { dir: 1, row: busy || (t > -4.6 && t < -1) ? w * 3 : undefined, look: Math.sin(w * .8), cheer: alone ? uE > ALONE.done && uE < ALONE.done + 2 : uS > 3.4 && uS < 7, mood: uE > E.storm + DARK || (alone && lost > ALONE.sail && uE < 0) ? 'fear' : v.phase === 'film' && t > 4.8 && t < 7.5 ? 'grim' : 'calm' }); G.position.copy(onShip(-5.62, AFTERDECK - .02, -.46)); turn(G); G.rotation.z = busy ? Math.sin(w * 7) * .05 : 0; } }
    this.poseCrew(v, w, dt, t, uE, uS, B, field, boats, turn, onShip);
    this.poseParrot(w, t, uS, D, A, turn, onShip);
    this.poseReef(v, w, t, cz, field);
    this.parrot.prepare(); this.captain.prepare(); for (const p of this.players.values()) p.pirate.prepare();
    for (const s of this.splashes) { const u = (w - s.t0) / .85, m = s.card; m.visible = u >= 0 && u < 1; if (m.visible) { const h = Math.sin(Math.min(1, u * 1.15) * Math.PI); m.scale.set(s.s * (.7 + u * .6), s.s * Math.max(.02, h), s.s); turn(m); } }
    { const W = v.winner ? this.players.get(v.winner) : undefined, G = alone ? W?.pirate.G.position : W?.boat.position; this.coins.forEach((m, i) => { const u = uE - E.gold - i * .075, h = .75; m.visible = !!G && uE > 0 && u > 0 && u < h; if (!m.visible || !G) return; m.position.set(G.x + Math.sin(i * 2.4) * .9 * (1 - u / h), G.y + .7 + 9 * (1 - (u / h) ** 2), G.z + .3); m.rotation.set(0, u * 14 + i, 0); m.scale.setScalar(1.3); }); }
    this.sound.music({ speed: v.world.speed, race: inBoats && uE < 0 && (!alone || lost > ALONE.sail), sad: alone && lost < ALONE.sail, ending: uE, storm: sat((uE - E.storm - 1) / 3), film: v.phase === 'film', wood: this.gull.visible ? 1 : .35 });
    const d = cam.position.distanceTo(aim); return { focus: inBoats ? lerp(d, D * 1.1, .6) : d, range: t < 12 ? 1.3 : 2.0, sky: toColor('#7cbcc4').lerp(toColor('#141028'), dusk), light: lobby ? ease((w - this.lobbySince) / 1.2) : 1 - ease((uE - E.end + 1.3) / 1.1) };
  }

  /** The players: first on the deck, then with a jump into the boats */
  private poseCrew(v: ReefView, w: number, dt: number, t: number, uE: number, uS: number, B: number, field: number, boats: Map<string, ReefWorld['boats'][number]>, turn: (G: THREE.Object3D, m?: number) => void, onShip: (x: number, y: number, z: number) => THREE.Vector3): void {
    const lost = this.sinceTheCrash(v), L = this.landings(v.boats.length), n = v.boats.length, sx = this.winnerX, side = sx > 2.5 ? -1 : 1;
    const moment = { phase: v.phase, clock: this.t, at: v.at, world: v.world, winner: v.winner };
    for (const p of this.players.values()) {
      const hit = this.wrecks.get(p.id); if (p.feeling.set(moodOf(p.id, moment, hit ? w - hit.t : null), w) && p.feeling.mood === 'fear' && v.phase === 'race' && !hit && !v.world.last) this.shout(p, ['s3', 's2'], 9); const mood = p.feeling.mood;
      const G = p.boat, P = p.pirate, i = v.boats.indexOf(p.id), s = L[i], here = v.crew.find(c => c.id === p.id)?.here !== false, k = p.spot, crash = this.wrecks.get(p.id), swims = crash && lost >= 0 && w - crash.t < lost + 1.5 ? uS < 2.4 : !!crash && w - crash.t < 2.6 /* After the last crash the pirate waits in the water for the ship. */, aboard = uS > 1.2 && (uE >= THROUGH.boarding + 1 || (!!crash && !swims) || (!boats.has(p.id) && !swims));
      if (!s || t < s[2] - 1.5 || aboard) {                    // on the deck. At the end the ship picks up everybody.
        const spot = aboard && p.id === v.winner && !crash ? [5.3, side * .95] as const : SPOTS[k % SPOTS.length]!, u = w - p.joined, drop = u < 1.4 ? 5.5 * Math.max(0, 1 - u / .5) ** 1.5 + Math.abs(Math.sin(sat((u - .5) / .9) * TAU)) * .28 * (1 - sat((u - .5) / .9)) : 0, home = onShip(spot[0], DECK, spot[1]), jump = s && !aboard ? sat((t - s[2] + 2.2) / .7) : 0;
        if (!aboard || uE < THROUGH.boarding || p.id !== v.winner || crash) G.visible = false; else this.tow(G, w, uE, B, sx, side); P.G.visible = this.gull.visible && (uS >= 0 || !!s || t < 8); if (!P.G.visible) continue;
        P.act(w, { dir: k % 2 ? 1 : -1, look: Math.sin(w * .9 + k), cheer: u < 1.6 || jump > 0 || (aboard && mood === 'joy') || (aboard && !!crash && mood === 'relief' && k % 2 === 0), mood }); P.G.position.set(lerp(home.x, s?.[0] ?? 0, jump), lerp(home.y, 4.1, jump) + drop + Math.sin(jump * Math.PI) * 1.5, lerp(home.z, s?.[1] ?? 0, jump)); if (jump === 0 && (s === undefined || aboard)) P.G.position.copy(home).y += drop; turn(P.G); P.G.rotation.z = here ? 0 : .12; continue;
      }
      const b0 = boats.get(p.id), wreck = crash, wins = uE >= 0 && p.id === v.winner && !wreck, bob = Math.sin(w * 2.1 + i * 1.7) * .07; let x: number, y = bob, z: number, yaw = 0, roll = 0, shown = true, row = 1; const planks = b0?.planks ?? PLANKS, hitFor = w - (this.hits.get(p.id)?.at ?? -99), jolt = hitFor < .9 && !wreck ? (1 - hitFor / .9) ** 2 : 0; const push = b0 && !wreck && uE < 0 ? b0.f / 7 : 0;
      const l = s[2], arrive = easeMore((t - l - .5) / (LINED - l - .7)), start = (b0?.x ?? 0) * Q;
      if (t < LINED) {                                     // from the ship to the line. The steering already works and slowly takes over.
        const fall = sat((t - l + 1.5) / 1.5) ** 2, zx = b0 ? b0.x * Q : start, z0 = lerp(s[1], B0 + THRUST, arrive); y = t < l ? lerp(4.4, 0, fall) : bob * ease((t - l) / .6) - Math.exp(-(t - l) * 5) * Math.cos((t - l) * 13) * .34; x = lerp(s[0], zx, arrive);
        z = t < PUSHED - .6 ? z0 : lerp(z0, B - (b0?.d ?? 0) * Q, ease((t - PUSHED + .6) / 1.4)); yaw = -(zx - s[0]) * .06 * Math.sin(Math.PI * arrive) - (b0?.v ?? 0) * .052 * arrive; row = t > l + .6 ? 1 : 0; roll = t < l ? Math.sin(t * 6 + i) * .10 : -(b0?.v ?? 0) * .034 * arrive;
      } else {
        x = wreck ? wreck.x : (b0?.x ?? 0) * Q; z = (uE > 0 && !wins ? field : B) - (wreck?.d ?? b0?.d ?? -9) * Q; const vx = wreck ? 0 : b0?.v ?? 0; yaw = -vx * .052; roll = -vx * .034;
        if (wreck) { const u = w - wreck.t; x = lerp(wreck.x, wreck.driftX, ease(u / .55)); z = B - wreck.d * Q + ease(u / .3) * 1.3 + (lost >= 0 && u < lost + 1.5 ? .5 * u : 2.2 * u + 3.2 * u * u); }
        if (uE > 0 && !wins && Math.abs(x - sx) < 5) x += (x < sx ? -1 : 1) * ease(uE / 3) * (5 - Math.abs(x - sx)); if (wins) { const e = ease((uE - THROUGH.boarding + 3) / 2.6); z = lerp(z - ease(uE / 4) * 5, B - 3.4, e); x = lerp(x, sx + side * 4.5, e); } if (wreck ? !swims : !b0) shown = false;
      }
      G.visible = P.G.visible = shown; if (!shown) continue; const up = wins ? sat(uE - THROUGH.boarding) : 0; p.x = x; const kl = wreck ? w - wreck.t : -1; G.hull.visible = kl < 0; G.position.set(x, y - (PLANKS - planks) * .06 + jolt * Math.abs(Math.sin(hitFor * 9)) * .5, z); G.rotation.set(Math.sin(w * 2.1 + i) * .03 + push * .09 - jolt * .16, yaw + jolt * Math.sin(hitFor * 14) * .28, roll + jolt * Math.sin(hitFor * 17) * .34);
      G.planks.forEach((m, j) => { const left = j >= PLANKS - planks, off = j === PLANKS - planks - 1 && hitFor < 1.0; m.visible = left || off; const f = off ? hitFor : 0; m.position.set(off ? (i % 2 ? 1 : -1) * f * 2.6 : 0, .60 - j * .255 + (off ? 4.6 * f - 6.4 * f * f : 0), 1.51 + f * 2.4); m.rotation.set(f * 8, 0, off ? f * 7 : (h1(i + j * 3) - .5) * .06); }); p.oars.row(dt, (b0 && !wreck ? b0.v : 0) / 10, push + (t < LINED ? .55 : wins ? .2 : 0)); for (const o of G.oars) { const q = o.side > 0 ? 1 : 0, hu = p.oars.phase[q], far = p.oars.reach(q) * row; o.rotation.y = o.side * Math.sin(hu) * far; o.rotation.z = o.side * (-.40 + Math.max(0, Math.cos(hu)) * .75 * far); o.scale.x = n > 6 ? .72 : 1; }
      G.debris.forEach((m, j) => { m.visible = kl >= 0; if (kl < 0) return; const a = j / 6 * TAU + i, r = (1 - Math.exp(-kl * 2.2)) * (1.2 + h1(j + i * 7) * 1.5), rise = Math.max(-.02, 3.4 * kl * (1 + h1(j)) - 8.5 * kl * kl); m.position.set(Math.cos(a) * r, rise + .1, Math.sin(a) * r * .8); m.rotation.set(rise > 0 ? kl * 7 + j : -1.35, 0, a + (rise > 0 ? kl * 6 : 0)); });
      const hop = kl >= 0 ? Math.max(0, 5.4 * kl - 11 * kl * kl) : 0; P.act(w, { dir: yaw > .02 ? -1 : yaw < -.02 ? 1 : i % 2 ? 1 : -1, cheer: t < l && t > l - 1.3, row: wreck ? undefined : p.oars.body, mood });
      P.G.position.set(x, y + (kl >= 0 ? (hop > 0 ? hop : -1.15 + Math.sin(w * 3 + i) * .08) : -.30 + (wins ? Math.abs(Math.sin(w * 6)) * .25 : 0)), z + .12); if (up > 0) { P.G.position.lerp(onShip(5.3, DECK, side * .95), ease(up)).y += Math.sin(up * Math.PI) * 2.6; } turn(P.G, .6); P.G.rotation.z = roll * 1.6 + (kl >= 0 ? Math.sin(kl * 5) * .14 : 0);
    }
  }

  /** The empty boat falls behind the ship. */
  private tow(G: Boat, w: number, uE: number, B: number, sx: number, side: number): void { const u = uE - THROUGH.boarding - 1; G.visible = u < 6; G.position.set(sx + side * (4.5 + u * .5), Math.sin(w * 2.1) * .07, B - 3.4 + u * u * .9); G.rotation.set(Math.sin(w * 2.1) * .03, -side * Math.min(.5, u * .15), Math.sin(w * 1.7) * .05); }

  private poseParrot(w: number, t: number, uS: number, D: number, A: number, turn: (G: THREE.Object3D, m?: number) => void, onShip: (x: number, y: number, z: number) => THREE.Vector3): void {
    const S = this.bird, G = this.parrot.G, cam = this.camera, op = this.beak(); S.t = w; S.op = op; S.blink = blinkAt(w, 9); S.head = S.turn = S.flight = 0; S.dir = t < -2.5 ? 1 : -1;
    // From the rail at the stern to the wheel, then next to the camera, at the end back to the ship
    const rail = onShip(-6.95, 4.28, 1.2), wheel = onShip(-6.45, 4.28, -1.5), first = easeMore((t + 4) / 2.6), P = rail.lerp(wheel, first); P.y += Math.sin(first * Math.PI) * 1.4; if (first > 0 && first < 1) S.flight = 1;
    const reach = lerp(16, D * 1.12, sat((t - 9) / 6)), hh = Math.tan(cam.fov * Math.PI / 360) * reach, a = easeMore((t - 7.4) / 4.6), air = new THREE.Vector3((A < 1.25 ? .60 : .70) * A * hh + Math.sin(w * .9) * .4, .40 * hh + Math.sin(w * 1.7) * .3, -reach).applyMatrix4(cam.matrixWorld); P.lerp(air, a); P.y += Math.sin(a * Math.PI) * 2.0; if (a > 0) { S.flight = 1; S.turn = .16 * Math.sin(a * Math.PI); }
    let size = lerp(1, reach * .062, a);
    if (uS > 0) { const e = easeMore((uS - 2.4) / 3.4), right = this.winnerX > 2.5; P.copy(air).lerp(right ? onShip(-6.95, 4.28, 1.2) : onShip(-5.5, 4.42, 1.62), e); P.y += Math.sin(e * Math.PI) * 1.5; S.flight = e < .98 ? 1 : 0; S.dir = right && e > .5 ? 1 : -1; size = lerp(size, 1.1, e); }
    G.position.copy(P); G.scale.setScalar(size); turn(G); this.parrot.act(S); this.speakerX = G.position.clone().project(cam).x / 2 + .5;
  }

  /** Rocks at the sides, the rocks of the rules in the water ahead. They fold up like a pop-up book. */
  private poseReef(v: ReefView, w: number, t: number, cz: number, field: number): void {
    const last = v.world.last, open = last ? field - last.exit * Q - 4 : -Infinity;   // The reef ends at open. Behind it is only water.
    // Each rock at the side stays the same picture until it is behind the camera
    const j0 = Math.floor((cz + 4) / 8), rows = this.sideRocks.length / 2; this.sideRocks.forEach((f, n) => { const s = n % 2 ? 1 : -1, j = j0 - (((j0 - (n >> 1)) % rows) + rows) % rows, z = j * 8 + h1(j * 3 + n % 2) * 4, r = 2.6 + h1(j * 7.3 + s) * 3.4, x = s * ((edgeAt(v.world.reef, (B0 + THRUST - z) / Q) + .95) * Q + r * 1.05 + h1(j * 5.1 + s * 2) * 2.4), k = z > -27 || z < open ? 0 : t < LINED ? 1 : spring((102 - cz + z) / 13); f.pose(x, -.6, z, r, Math.min(k, 1.12)); });
    // Behind them the high coast on both sides. It closes the view, so between the rocks nobody sees the open sea.
    const i0 = Math.floor((cz + 14) / COAST_STEP), many = this.coast.length / 2; this.coast.forEach((m, n) => {
      const s = n % 2 ? 1 : -1, i = i0 - (((i0 - (n >> 1)) % many) + many) % many, z = i * COAST_STEP + h1(i * 7 + s) * 3, x = s * ((edgeAt(v.world.reef, (B0 + THRUST - z) / Q) + .95) * Q + 6.5 + h1(i * 3.7 + s) * 3 + COAST_W / 2), k = z > -34 || z < open ? 0 : t < LINED ? 1 : spring((118 - cz + z) / 13);
      m.visible = k > .01; m.position.set(x, -.7, z); m.scale.set(s * (1 + h1(i * 5.3) * .15), .8 + h1(i * 2.9 + s) * .5, 1); m.rotation.set((1 - Math.min(1, k)) * -1.5, 0, 0);
    });
    const H = v.world.obstacles, M = this.slots, ids = new Set(H.map(h => h.id)); for (const id of M.keys()) if (!ids.has(id)) M.delete(id);
    const free = (shark: boolean, max: number) => { const used = new Set([...M.values()].filter(s => s.shark === shark).map(s => s.n)); for (let n = 0; n < max; n++) if (!used.has(n)) return n; return -1; };
    for (const h of H) if (!M.has(h.id)) { const shark = h.kind === 'shark', n = free(shark, shark ? this.sharks.length : this.rocks.length); if (n >= 0) M.set(h.id, { n, shark }); }
    for (const f of this.rocks) f.visible = false; for (const f of this.sharks) f.visible = false;
    // A shark turns around like a paper figure
    for (const h of H) { const s = M.get(h.id); if (!s) continue; const x = h.x * Q, z = field - h.d * Q; if (s.shark) { const G = this.sharks[s.n]!; G.visible = true; const under = last?.lost != null && this.gull.visible ? sat(1.6 - Math.hypot((x - this.gull.position.x) / 5, (z - this.gull.position.z) / 11)) : 0; /* It dives before the ship comes. */ G.position.set(x, Math.sin(w * 2.4 + s.n) * .12 - .1 - ease(under * 1.6) * 3, z); const to = h.v > 0 ? 1.1 : -1.1, now = s.w === undefined ? to : G.scale.x + Math.max(-(w - s.w) * 7, Math.min((w - s.w) * 7, to - G.scale.x)); s.w = w; G.scale.set(Math.abs(now) < .1 ? Math.sign(to) * .1 : now, 1.1, 1.1); G.rotation.z = Math.sin(w * 3 + s.n) * .05; } else this.rocks[s.n]!.pose(x, -.42, z, h.r * Q, Math.min(1.12, spring((w - (this.since.get(h.id) ?? w)) / .9)) ); }
  }
}
