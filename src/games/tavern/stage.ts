// The tavern on the second evening: a guest at the round table whose mug gets empty, then Berta with her lantern that shines on one of the crew.
import * as THREE from 'three';
import { INK, beam, ell, form, lerp, sat, sp, type G2, type Point, type Tones } from '../../stage/paintbox.js';
import { drawing, piece, textureOf, toColor, type Card } from '../../stage/cardboard.ts';
import { DOORWAY, ROOM, buildTavern } from '../../stage/harbor.ts';
import { mug } from '../../stage/inn.ts';
import { paintIcon } from '../../stage/icons.ts';
import { ease, easeMore, longOf, walk, type V3, type Way } from '../../stage/path.ts';
import { h1 } from '../../stage/reef.ts';
import { TRIP } from '../../shared/show.ts';
import { buildLeg, tripping } from '../../stage/trip.ts';
import { ShowStage, rows, type Kit, type Perch, type Place, type Pose } from '../../stage/show-stage.ts';
import type { Mood as Music } from '../../stage/sound.ts';

const cut = (g: G2, P: readonly Point[], c: Tones, ink = 5) => form(g, sp(P), { c, ink, n: 14 });
const box = (x: number, y: number, w: number, h: number): Point[] => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];
const WOOD: Tones = ['#b98258', '#a8704a', '#5a3450'], IRON: Tones = ['#6a6a88', '#4a4468', '#1b1836'], TABLE = { x: -4.7, z: 1.1 }, LEVELS = 8;

const LOOKS: Record<string, Pose> = {
  arrive: { p: [-.6, 4.6, 14.6], b: [-.6, 3.3, 0], push: .10 }, guest: { p: [-3.0, 3.7, 9.4], b: [-3.6, 3.1, 0], move: 1.3, push: .06 }, wide: { p: [-.8, 5.2, 15.2], b: [-.8, 4.5, 0], move: 1.8 },
  ironTooth: { p: [1.4, 4.4, 14.0], b: [1.2, 3.7, 0], move: 1.2 }, takes: { p: [-1.9, 4.0, 10.4], b: [-2.2, 3.7, 0], move: 1.0 }, tooth: { p: [.1, 4.3, 12.8], b: [0, 3.6, 0], move: .9 }, trips: { p: [1.7, 4.1, 12.6], b: [1.7, 3.2, 0], move: .7 },
  past: { p: [1.5, 3.7, 7.8], b: [1.5, 3.2, -1.2], move: 1.6, push: .06 }, sits: { p: [-3.0, 3.8, 9.6], b: [-3.5, 3.2, 0], move: 1.6 }, notes: { p: [1.5, 3.7, 7.4], b: [1.5, 3.2, -1.2], move: 1.6, push: .08 }, water: { p: [2.5, 3.8, 9.6], b: [2.4, 3.0, 0], move: 1.0 }, leave: { p: [1.2, 4.7, 14.6], b: [1.4, 3.5, 0], move: 2.0 },
};
/** Captain IronTooth is here. He stands left of the crew, below the golden telescope. */
const TOOTH = ['ironTooth', 'takes', 'laughs', 'answers', 'trips', 'gone'], STANDS = -2.45;
/** Everybody goes in and out through the middle of the door. */
const DOOR = { x: 6.4, z: (DOORWAY.back + DOORWAY.front) / 2 + .05 }, COMES: Way = [[ROOM.right + 2.4, DOOR.z], [DOOR.x, DOOR.z], [STANDS, .1]], RUNS = 4.8;
/** Berta goes around the left end of her counter to the table. The guest goes home when she comes. */
const SEAT = [TABLE.x - .1, TABLE.z - .75] as const, ROUND: Way = [[-.75, -2.15], [-1.9, -1.95], [-2.4, -.6], SEAT], BACK: Way = [SEAT, [-2.4, -.6], [-1.9, -1.95], [1.75, -2.15]], ALONG: Way = [[-.75, -2.15], [1.75, -2.15]], HOME: Way = [[TABLE.x - .3, TABLE.z - .75], [-6.4, 1.8], [-9.0, 3.4]];
const NEAR = ['arrive', 'guest', 'story', 'hiccup', 'sits', 'past', 'notes', 'water', 'leave', ...TOOTH];

/** A large glass mug. k: how full it is, from 0 to 1 */
function glass(g: G2, k: number): void {
  g.strokeStyle = INK; g.lineWidth = 19; g.beginPath(); g.arc(50, -62, 28, -1.35, 1.35); g.stroke(); g.strokeStyle = '#a9b4d0'; g.lineWidth = 10; g.stroke();
  cut(g, [[-52, -124, 1], [52, -124, 1], [46, 0, 1], [-46, 0, 1]], ['#e4ecf4', '#b9c6dc', '#7f8db0']); const top = lerp(-14, -112, k); if (k > .02) cut(g, [[lerp(-41, -45, k), top, 1], [lerp(41, 45, k), top, 1], [40, -9, 1], [-40, -9, 1]], ['#ffd670', '#eda53a', '#b0662c'], 0);
  if (k > .02) { const y = top; cut(g, [[-47, y + 5], [-49, y - 10], [-30, y - 20], [-6, y - 15], [16, y - 22], [40, y - 15], [50, y - 4], [45, y + 7]], ['#fffdf2', '#fbf0d6', '#d9c49c'], 3); } g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-32, -104, 9, 84); for (const x of [-8, 18]) { g.fillStyle = 'rgba(27,24,54,.16)'; g.fillRect(x, -118, 4, 112); }
}
function table(g: G2): void { cut(g, [[-26, 0, 1], [-14, -26], [-13, -118, 1], [13, -118, 1], [14, -26], [26, 0, 1]], WOOD); for (const x of [-1, 1]) cut(g, [[x * 12, -34], [x * 62, -8], [x * 70, 0, 1], [x * 44, 0, 1], [x * 12, -16]], WOOD, 4); cut(g, box(-126, -136, 252, 24), ['#dcae80', '#c89468', '#7e4732']); }
/** The lantern in Berta's hand. on: how bright */
function handLantern(g: G2): void { g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.arc(0, -96, 26, Math.PI, 0); g.stroke(); cut(g, [[-34, -70, 1], [-16, -98, 1], [16, -98, 1], [34, -70, 1]], IRON); cut(g, [[-28, -72, 1], [28, -72, 1], [24, -10, 1], [-24, -10, 1]], ['#fff3b0', '#ffd670', '#f6a54e']); cut(g, [[0, -62], [11, -36], [0, -18], [-11, -36]], ['#fffdf2', '#fffdf2', '#ffd670'], 0); beam(g, 0, -72, 0, -10, 5, IRON, 0); cut(g, box(-33, -14, 66, 14), IRON); }
/** A paper with a way on it: clouds, or the teeth of a shark */
const note = (g: G2, icon: string): void => { cut(g, [[-80, -186, 1], [-20, -192], [76, -184, 1], [82, -90], [78, -4, 1], [10, -8], [-76, -2, 1], [-84, -100]], ['#fffdf2', '#fbf0d6', '#d9c49c']); g.save(); g.translate(0, -98); g.scale(.72, .72); paintIcon(g, icon); g.restore(); cut(g, ell(0, -184, 8, 8), ['#d8503c', '#bd3b3a', '#7c2c44'], 3); };

export class TavernStage extends ShowStage {
  private leg = buildLeg();
  private tavern = buildTavern(); private mugs: Card[]; private lantern: Card; private cone: THREE.Mesh; private spot = new THREE.PointLight(0xffc870, 0, 9, 1.1); private fire = new THREE.PointLight(0xffb060, 9, 16, 1.1); private notes: Card[]; private water: Card; private golden: Card; private spills: Card[]; private aimAt = new THREE.Vector3(1, 2, 1); private bright = 0; private lampAt = new THREE.Vector3();
  constructor(kit: Kit) {
    super(kit); const sc = this.scene, put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number): T => { m.position.set(x, y, z); sc.add(m); return m; }; sc.fog = new THREE.Fog(toColor('#28182e'), 40, 120); this.sky = toColor('#1b1230'); this.sunFrom.set(-7, 18, 26);
    this.amb.color.set('#b8c0d4'); this.amb.groundColor.set('#4a3c48'); this.sun.color.set('#ffe0c0'); this.fire.position.set(1.4, 4.9, 1.9); sc.add(this.tavern, this.fire, this.spot); this.tavern.open(0); for (const m of this.tavern.smoke) m.visible = false;
    put(piece(290, 170, 145, 152, table, { d: .5 }), TABLE.x, 0, TABLE.z); this.mugs = Array.from({ length: LEVELS + 1 }, (_, i) => put(piece(190, 180, 80, 158, g => glass(g, i / LEVELS), { d: .22, k: 1.6 }), TABLE.x + .92, 1.36, TABLE.z + .12)); put(piece(80, 80, 40, 68, g => mug(g, 0, 0, 1.1), { d: .12, k: 1.3 }), TABLE.x - .85, 1.36, TABLE.z - .05);
    this.lantern = put(piece(120, 160, 60, 140, handLantern, { d: .16, k: 1.5, glow: .8, cast: false }), 0, 0, 0);
    // A beam of light: a flat cone that is brighter where it starts
    { const c = drawing(64, 256, g => { const G = g.createLinearGradient(0, 0, 0, 256); G.addColorStop(0, 'rgba(255,214,112,.85)'); G.addColorStop(.8, 'rgba(255,190,90,.12)'); G.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = G; g.beginPath(); g.moveTo(26, 0); g.lineTo(38, 0); g.lineTo(64, 256); g.lineTo(0, 256); g.fill(); }, 1), geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, -.5, 0); this.cone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: textureOf(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); this.cone.renderOrder = 4; sc.add(this.cone); }
    this.notes = ['fogWay', 'reefWay'].map((q, i) => put(piece(200, 220, 100, 206, g => note(g, q), { d: .05, k: 1.6 }), [.3, 3.0][i]!, 1.9, -.95)); this.water = put(piece(190, 180, 80, 158, g => { glass(g, 0); cut(g, [[-43, -78, 1], [43, -78, 1], [40, -9, 1], [-40, -9, 1]], ['#a8dce0', '#7cbcc4', '#3f82a8'], 0); }, { d: .2, k: 1.4 }), 1.72, 1.88, -.72);
    this.golden = put(piece(230, 230, 115, 115, g => paintIcon(g, 'golden'), { d: .1, k: 1.5, glow: .15 }), 0, 0, 0); this.spills = Array.from({ length: 9 }, (_, i) => put(piece(90, 90, 45, 60, g => { if (i % 3) cut(g, ell(0, -16, 22, 19), ['#fffdf2', '#ffe9a8', '#c9a05a'], 4); else mug(g, 0, 0, .9); }, { d: .06, k: 1.2 }), 0, 0, 0)); this.add('ironTooth', 'ironTooth', 1.12); this.leg.visible = false; this.scene.add(this.leg);
    this.water.scale.setScalar(.62); this.add('berta', 'berta', 1.22); this.add('guest', 'guest', 1.22); for (const m of [...this.mugs, ...this.notes, ...this.spills, this.golden, this.water, this.lantern, this.cone]) m.visible = false;
  }
  private get guessing(): boolean { return this.v.show.game === 'guess'; }
  private get counter(): boolean { return this.is('past', 'notes', 'water', 'leave'); }

  protected camera(beat: string): Pose { const n = this.v.crew.length, L = LOOKS[NEAR.includes(beat) ? { story: 'guest', hiccup: 'guest', laughs: 'tooth', answers: 'tooth', trips: 'trips' }[beat] ?? beat : 'wide'] ?? LOOKS.wide!; return n > 6 && L === LOOKS.wide ? { ...L, p: [-.7, 5.4, 16.2], b: [-.7, 4.75, 0] } : L; }
  protected place(i: number, n: number, id: string): Place {
    // One after the other goes through the door. Who is near it goes first.
    if (this.is('leave') && this.t > .9 + (i % 2 ? (Math.floor(n / 2) - 1 - Math.floor(i / 2)) * .32 : 0)) { const a = this.actor(id)?.at, out = !!a && a.x > DOOR.x - .15 && Math.abs(a.z - DOOR.z) < .3; return { x: out ? ROOM.right + 3 : DOOR.x, z: DOOR.z, turn: 1, speed: 4.8, gone: !!a && a.x > ROOM.right + 2.6 }; }
    if (this.is('water') && id === this.data.target) return { x: 3.7, z: .3, turn: -1 }; if (this.counter) { const left = i % 2 === 0, k = Math.floor(i / 2); return { x: left ? -1.5 - k * 1.25 : 4.8 + k * Math.min(1, 2.3 / Math.max(1, Math.floor(n / 2) - 1)), z: left && k > 1 ? 1.9 + (k % 2) * .5 : .9 + (k % 2) * 1.1, turn: this.is('leave') || left ? 1 : -1, cheer: this.is('leave') }; }
    // One of the crew waits behind his way. The others make room, so everybody sees him fall.
    if (this.is('trips')) { if (id === this.data.tripper) return { x: 1.9, z: .05, turn: -1, speed: 11, lean: -.16 * tripping(this.t).leg, cheer: this.t > TRIP.back }; const q = rows(i, n, 6.4, 1.2, Math.min(4.4, .95 * n), 1.5); return { ...q, turn: -1, speed: 7, cheer: this.t > TRIP.lands }; }
    const m = n > 6 ? Math.ceil(n / 2) : n, wide = Math.min(8.2, 1.75 * m), q = rows(i, n, 6.7 - wide / 2, 1.9, wide, 1.5), by = this.data.by as string[] | undefined, found = this.data.found as string[] | undefined; return { ...q, turn: this.is('truth') && this.guessing && this.data.target === id ? 1 : -1, cheer: (this.is('lie') && !!by?.includes(id)) || (this.is('truth') && !!found?.includes(id)) || this.is('laugh') };
  }
  protected perch(): Perch { if (this.counter) { if (this.is('leave')) { const u = this.t - 2.4, P = walk([[1.3, .8], [DOOR.x, DOOR.z], [ROOM.right + 4, DOOR.z]], u * 4.4); return { at: [P.x, lerp(4.5, 2.3, ease(u / 1.1)), P.z], fly: true, turn: 1, size: 1.3 }; } return { at: [4.45, 1.9, -1.2], turn: -1, size: 1.3 }; } return { at: [-6.6, 2.24, -1.15], turn: 1, size: 1.5 }; }
  protected override light(): number { return (this.guessing && this.is('ask', 'question', 'hush')) ? .8 : this.is(...TOOTH) ? 1 - .2 * (this.is('ironTooth') ? ease(this.t / .5) : this.is('gone') ? 1 - ease((this.t - 2.2) / .8) : 1) : 1; }
  protected music(): Music { const left = this.left; return { speed: 9, race: false, ending: -1, storm: 0, film: false, scene: this.is('hush', 'hiccup', ...TOOTH) ? 'quiet' : 'tavern', hurry: left === null ? .2 : 1 - left, wood: .1 }; }

  protected play(dt: number): void {
    const w = this.w, t = this.t, S = this.sound, flicker = 1 + Math.sin(w * 9.1) * .03 + Math.sin(w * 5.3 + 1) * .05, dark = this.guessing && this.is('ask', 'question', 'hush') ? 1 : 0; this.bright += (dark - this.bright) * (1 - Math.exp(-dt * 3)); this.fire.intensity = lerp(17, 6.6, this.bright) * flicker; this.amb.intensity = lerp(1.0, .68, this.bright); this.sun.intensity = lerp(1.2, .66, this.bright);
    this.tavern.lanterns.forEach((m, i) => { m.rotation.z = Math.sin(w * .9 + i * 2) * .03; }); if (this.is('leave') && this.once(.9)) S.step(1.2);

    // The guest and his mug. He drinks while the crew thinks, and swallows the last word.
    const tells = !this.guessing, left = this.left, sip = tells && left !== null ? Math.max(0, Math.sin(w * .62)) ** 14 : 0, hic = this.is('hiccup') ? Math.max(0, Math.sin(sat(t / .34) * Math.PI)) : 0; if (this.is('hiccup')) { if (this.once(.02)) { S.hiccup(); this.shake(.3); } }
    const goes = !tells && (this.is('') || (this.is('sits') && t < 1.7)), G = walk(HOME, goes && this.is('sits') ? t * 3.4 : 0); if (tells || goes) this.speaker('guest', [G.x, .42 * (goes ? 1 - ease(t / .4) : 1) + G.y + hic * .8, G.z], { turn: goes ? -1 : 1, armsUp: hic > .15 || this.is('laugh') || (this.is('guest') && t < .5), furious: this.is('truth', 'laugh'), lean: Math.sin(w * 1.3) * .035 + hic * .12 - sip * .1 }); else this.hide('guest');
    { const k = !tells ? 0 : left !== null ? left : this.is('papers', 'lie', 'truth', 'laugh') ? 0 : 1, n = Math.ceil(k * LEVELS - .001); this.mugs.forEach((m, i) => { m.visible = (tells || goes) && i === n; if (goes) m.position.set(G.x + .8, G.y + 1.3, G.z + .3); else m.position.set(TABLE.x + .92 - sip * .6, 1.36 + sip * 1.5 + hic * .2, TABLE.z + .12); m.rotation.z = sip * .8; }); }
    if (this.is('papers')) for (let k = 0; k < 4; k++) if (this.once(.05 + k * .12)) S.pop(); if (this.is('lie') && this.once(.05)) { S.crash(.35); for (const id of (this.data.by as string[] | undefined) ?? []) this.jump(id); } if (this.is('truth') && this.once(.05)) S.win(); if (this.is('laugh') && this.once(.3)) this.cry(this.v.crew[0]?.id, ['s9']);

    // Berta: behind her counter, then at the table with the lantern
    const seat = this.guessing && !this.counter, path = this.is('', 'sits') && seat ? ROUND : this.is('past') ? this.guessing ? BACK : ALONG : null, k = path && !this.is('') ? ease(t / 1.6) : 0, W = path ? walk(path, longOf(path) * k) : { x: seat ? SEAT[0] : this.counter ? 1.75 : -.75, y: 0, z: seat ? SEAT[1] : -2.15 }, high = sat((-1.5 - W.z) / .4), at: V3 = [W.x, lerp(.3 * sat((W.z + .6) / .9), .62, high) + W.y, W.z];
    this.speaker('berta', at, { armsUp: (this.is('notes') && t > 1.1 && t < 1.8) || (this.is('arrive') && t < 1), furious: this.is('water', 'hush') || (this.is('arrive') && t < 3.5) });
    this.notes.forEach((m, i) => { m.visible = this.counter && !this.is('past'); m.position.y = 1.9 + Math.sin(sat((t - 1.2 - i * .15) / .35) * Math.PI) * .5 * (this.is('notes') ? 1 : 0); m.scale.setScalar(this.is('notes') ? Math.max(.01, ease((t - 1.2 - i * .15) / .3))  : 1); m.scale.multiplyScalar(.88); m.rotation.z = (i ? -1 : 1) * .05 + Math.sin(w * 1.4 + i) * .01; }); this.water.visible = this.is('water', 'leave') && (this.is('leave') || t > .4); if (this.is('water') && this.once(.4)) { S.step(.8); S.splash(.25); } if (this.is('notes')) for (const q of [1.2, 1.35]) if (this.once(q)) S.pop();
    this.poseLight(at, seat, dt, flicker); this.poseTooth(t, w);
  }
  /** He comes in through the door, takes the telescope from the wall, and goes again. When somebody trips him up, he gets the beer. */
  private poseTooth(t: number, w: number): void {
    const S = this.sound, M = this.golden, there = this.is(...TOOTH), hangs: V3 = [-3.2, 4.55, ROOM.back + .42]; M.visible = this.data.golden === true && this.is('', 'arrive', 'ironTooth', 'takes', 'laughs', 'answers', 'trips') || (this.is('gone') && t < 3 && this.data.did !== 'trips'); M.position.set(...hangs); M.scale.setScalar(.8); M.rotation.set(0, 0, .12); this.tavern.open(this.is('ironTooth') ? ease(t / .12) * (1 - ease((t - 1.5) / .5)) : this.is('gone') ? ease((t - 1.3) / .4) * (1 - ease((t - 2.8) / .4)) : this.is('leave') ? ease((t - .5) / .6) : 0); if (this.is('gone')) { if (this.once(1.4)) S.creak(1, .5); if (this.once(3.1)) S.crash(.6); } this.spills.forEach(m => { m.visible = false; }); if (!there || (this.is('gone') && t > 2.9)) { this.hide('ironTooth'); return; }
    let x = STANDS, y = 0, z = .1, lean = 0, turn = -1; if (this.is('ironTooth')) { ({ x, y, z } = walk(COMES, longOf(COMES) * ease(t / 1.9))); if (this.once(.02)) S.crash(.6); for (const q of [.3, .8, 1.3, 1.62]) if (this.once(q)) { S.step(1.6); this.shake(.4); } }
    if (this.is('laughs', 'answers', 'trips', 'gone')) turn = 1; if (this.is('gone')) { const fell = this.data.did === 'trips', up = fell ? 1 - ease(t / .5) : 0; ({ x, y, z } = walk([fell ? [.7, .9] : [STANDS, .1], [1.6, DOOR.z], [ROOM.right + 2.6, DOOR.z]], (t - (fell ? .5 : 0)) * RUNS)); y += up * .45; lean = up * -1.3; for (const q of [.6, 1.1, 1.6, 2.1]) if (this.once(q)) S.step(1.3); }
    this.leg.visible = false; if (this.is('trips')) { const { walk: u, fall: f, leg } = tripping(t), L = this.leg; x = lerp(lerp(STANDS, .2, u), .7, f); z = .1 + .8 * u; y = Math.abs(Math.sin(u * 9)) * .25 * (1 - f) + Math.sin(f * Math.PI) * .6 + f * .45; lean = -f * f * 1.3; L.visible = leg > .02 && t < TRIP.lands; L.position.set(1.75, .72, 1.02); L.rotation.z = .28; L.scale.set(-.9 * leg - .01, .9, 1); if (this.once(TRIP.foot)) S.whoosh(); if (this.once(TRIP.falls)) { S.pop(); this.jump(this.data.tripper as string); } if (this.once(TRIP.lands)) { S.crash(1.1); S.splash(1); this.shake(1); } if (this.once(TRIP.back)) this.cry(this.data.tripper as string, ['s7']); }
    this.spills.forEach((q, i) => { const u = this.is('trips') ? t - TRIP.lands + .03 - i * .03 : -1; q.visible = u > 0 && u < 1.5; if (q.visible) { q.position.set(1.2 + (h1(i) - .5) * 6 * u, 1.5 + (4 + h1(i + 9) * 3) * u - 7.2 * u * u, .9 + h1(i + 4) * u); q.rotation.z = u * 7 * (i % 2 ? 1 : -1); } });
    this.speaker('ironTooth', [x, y, z], { turn, lean, furious: this.is('answers', 'trips') || (this.is('gone') && this.data.did !== 'laughs'), armsUp: (this.is('takes') && t < .5) || (this.is('trips') && t > TRIP.falls && t < TRIP.back) }); void w;
    if (!this.is('ironTooth')) { const G = this.talkers.ironTooth!.G.position, k = this.is('takes') ? easeMore((t - .15) / .55) : 1; M.position.lerp(GOAL.set(G.x + (this.is('takes') ? -.84 : .84), G.y + 1.92, G.z + .35), k); M.position.y += Math.sin(k * Math.PI) * .5; M.scale.setScalar(lerp(.8, .6, k)); if (this.is('trips') && t > TRIP.falls) { M.position.y += (t - TRIP.falls) * 5; M.rotation.z = (t - TRIP.falls) * -9; M.visible = t < TRIP.falls + .8; } if (this.is('takes') && this.once(.6)) S.coin(2); }
  }
  /** The lantern shines on the one whom Berta asks. It gets weaker while the time runs. */
  private poseLight(at: V3, seat: boolean, dt: number, flicker: number): void {
    const L = this.lantern, a = this.actor(this.data.target), k = this.left ?? 1, w = this.w; L.visible = seat; this.lampAt.set(at[0] + 1.35, at[1] + 1.95 + Math.sin(w * 1.7) * .05, at[2] + .5); L.position.copy(this.lampAt); L.rotation.z = Math.sin(w * 1.7) * .06; this.lampAt.y += .42;
    const on = seat && this.is('ask', 'question', 'hush', 'truth') && this.bright > .02, G = a?.pirate.G.position, to = G ? GOAL.set(G.x, G.y + 1.6, G.z + .35) : GOAL.set(3.2 + Math.sin(w * .8) * 2.6, 1.6, 2.2); this.aimAt.lerp(to, 1 - Math.exp(-dt * 4)); const C = this.cone, d = GOAL.copy(this.aimAt).sub(this.lampAt), long = d.length() + 2; C.visible = on; if (this.is('ask') && this.once(.1)) this.sound.whoosh();
    C.position.copy(this.lampAt); C.position.z += .03; C.scale.set(G ? 3.4 : 4.4, long, 1); C.rotation.set(0, 0, Math.atan2(d.x, -d.y)); (C.material as THREE.MeshBasicMaterial).opacity = this.bright * (.25 + .6 * k) * flicker; this.spot.position.set(this.aimAt.x - .4, this.aimAt.y + 1.2, this.aimAt.z + 2); this.spot.intensity = on ? this.bright * (2 + 9 * k) * flicker : 0;
  }
}
const GOAL = new THREE.Vector3();
