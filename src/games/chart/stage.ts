// The chart on the captain's table. The ship of the crew sails from station to station, the fog goes away in front of it, and what it finds stands up.
// In front of the chart hang the posters. The first one has the most gold.
import * as THREE from 'three';
import { barrel, lerp, sat, type G2 } from '../../stage/paintbox.js';
import { drawing, lambert, piece, textureOf, toColor, type Card } from '../../stage/cardboard.ts';
import { boards, mug } from '../../stage/inn.ts';
import { cloudsOf } from '../../stage/mist.ts';
import { ease, easeMore } from '../../stage/path.ts';
import { Poster } from '../../stage/poster.ts';
import { h1, spring } from '../../stage/reef.ts';
import { buildShip } from '../../stage/ship.ts';
import { ShowStage, type Kit, type Perch, type Place, type Pose } from '../../stage/show-stage.ts';
import type { Mood as Music } from '../../stage/sound.ts';
import type { Station } from '../evening.ts';
import { AROUND, HIGH, STOPS, WIDE, blackShip, candle, paintChart, type Stop } from './pictures.ts';
import { COUNT, ranked } from './rules.ts';

/** The cards lean back, to the camera above the table. */
const LEANS = -.72, SHIP = .2, /** The fog opens so far in front of the ship and to its sides. */ AHEAD = 2.4, SIDE = 3.5, /** so far the posters are in front of the camera */ NEAR = 12, PARROT = .82;
const put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number, into: THREE.Object3D): T => { m.position.set(x, y, z); into.add(m); return m; };
interface Puff { x: number; z: number; y: number; size: number; kind: number; late: number; open: number; /** the way of the ship until the fog opens here */ from: number }
interface Isle { card: Card; stop: Stop; from: number; up: number }

export class ChartStage extends ShowStage {
  private ship = buildShip(); private foe: Card; private clouds: THREE.InstancedMesh[]; private puffs: Puff[] = []; private isles: Isle[] = []; private dashes: THREE.InstancedMesh; private hung = new THREE.Group(); private posters = new Map<string, { m: Poster; x: number }>(); private flame: Card;
  private key = ''; private way = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(1, 0, 0)]); private long = 1; private start = 0; private sailed = 0; private fresh = true; private ticks = 0; private night = 0;
  constructor(kit: Kit) {
    super(kit); const sc = this.scene; this.sky = toColor('#1c1430'); this.sunFrom.set(-14, 30, 10); this.amb.color.set('#ffeeda'); this.amb.groundColor.set('#8a6a70'); this.amb.intensity = 1.85; this.sun.color.set('#ffe6bc'); this.sun.intensity = 1.9;
    { const map = textureOf(drawing(1200, 800, g => boards(g, 0, 0, 1200, 800, 100), .8)), table = put(new THREE.Mesh(new THREE.PlaneGeometry(76, 50), lambert({ map })), 0, -.12, 0, sc); table.rotation.x = -Math.PI / 2; table.receiveShadow = true; }
    { const w = WIDE * 100 + 40, h = HIGH * 100 + 40, sheet = put(piece(w * 2, h * 2, w, h, paintChart, { d: .06, n: 1, k: .62 }), 0, 0, 0, sc); sheet.rotation.x = -Math.PI / 2; }
    for (const stop of new Set([...Object.values(STOPS)])) { if (!stop.paint || !stop.card) continue; const card = put(piece(480, 330, 240, 290, stop.paint, { d: .1, k: 1.3, glow: .08 }), stop.card[0], .06, stop.card[1], sc); card.scale.setScalar(1.12); this.isles.push({ card, stop, from: Infinity, up: 0 }); }
    this.foe = put(piece(330, 270, 165, 226, blackShip, { d: .08, k: 1.4 }), 0, 0, 0, sc); this.foe.scale.setScalar(.95); this.foe.visible = false; sc.add(this.ship); this.ship.scale.setScalar(SHIP); this.ship.gull.visible = true;
    for (let r = 0; r < 9; r++) for (let q = 0; q < 17; q++) { const i = r * 17 + q; this.puffs.push({ x: (q - 8) * 2.22 + (r % 2 ? .55 : -.55) + (h1(i) - .5) * .6, z: -6.5 + r * 1.84 + (h1(i + 5) - .5) * .5, y: .9 + h1(i + 3) * .6, size: 1.2 + h1(i + 9) * .24, kind: i % 3, late: h1(i + 1), open: 0, from: Infinity }); }
    // All clouds lean the same way. Two of them must never lie in one plane, or they flicker.
    { const c = Math.cos(LEANS), s = Math.sin(LEANS), L = [...this.puffs].sort((a, b) => a.z * c - a.y * s - (b.z * c - b.y * s)); let last = -99; for (const p of L) { const d = p.z * c - p.y * s, to = Math.max(d, last + .04); p.y -= (to - d) * s; p.z += (to - d) * c; last = to; } }
    this.clouds = [0, 1, 2].map(k => { const m = cloudsOf(k, 52); sc.add(m); return m; }); { const g = new THREE.PlaneGeometry(.46, .15); g.rotateX(-Math.PI / 2); this.dashes = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: toColor('#d8503c') }), 90); this.dashes.frustumCulled = false; this.dashes.count = 0; sc.add(this.dashes); }
    this.flame = put(piece(110, 230, 55, 214, candle, { d: .2, k: 1.3, glow: .5 }), -22.6, 0, -8, sc); this.flame.scale.setScalar(1.9); this.flame.rotation.x = LEANS * .6; const cup = put(piece(200, 200, 90, 180, (g: G2) => mug(g, 0, 0, 3), { d: .5, n: 3 }), 22.9, 0, -7.4, sc), keg = put(piece(200, 240, 100, 220, (g: G2) => barrel(g, 0, 0, 150, 180), { d: .5, n: 3 }), 23.6, 0, 6, sc); cup.scale.setScalar(1.6); cup.rotation.x = keg.rotation.x = LEANS * .6; keg.scale.setScalar(1.5); sc.add(this.hung);
  }

  // ---------------------------------------------------------------- The way
  private get stops(): Stop[] { const D = this.data, L = [...(D.way as Station[] | undefined ?? ['market']).map(s => STOPS[s]), STOPS[(D.to as Station | undefined) ?? 'wheel']]; if (D.around) { const i = L.indexOf(STOPS.wheel); L.splice(i + 1, 0, ...AROUND); } return L.filter((s, i) => s !== L[i - 1]); }
  /** A new journey: where the line runs, and at which point of it the fog opens at each place */
  private plan(): void {
    const key = JSON.stringify([this.data.way, this.data.to, this.data.around]); if (key === this.key) return; this.key = key; const L = this.stops, P = L.map(s => new THREE.Vector3(s.ship[0], 0, s.ship[1])); if (P.length < 2) P.push(P[0]!.clone().add(new THREE.Vector3(1, 0, 0)));
    const W = this.way = new THREE.CatmullRomCurve3(P, false, 'centripetal'); W.arcLengthDivisions = 400; W.updateArcLengths(); this.long = W.getLength(); const at = (i: number) => { const D = W.getLengths(), n = D.length - 1; return D[Math.round(i / (P.length - 1) * n)]!; }; this.start = this.sailed = this.data.around && this.data.to === 'storm' ? at(L.indexOf(STOPS.wheel)) : at(P.length - 2);
    const S = Array.from({ length: 241 }, (_, i) => ({ s: i / 240 * this.long, p: W.getPointAt(i / 240) }));
    for (const q of this.isles) { const i = L.indexOf(q.stop); q.from = i < 0 ? Infinity : i ? at(i) - 2.2 : -9; } for (const p of this.puffs) { p.from = Infinity; for (const { s, p: a } of S) if (Math.hypot(p.x - a.x, p.z - 1 - a.z) < SIDE + p.late * .7) { p.from = s; break; } for (const q of this.isles) if (q.from < Infinity && Math.hypot((p.x - q.stop.card![0]) / 1.5, (p.z - .9 - q.stop.card![1]) / 1.25) < 2.3) p.from = Math.min(p.from, q.from + AHEAD); } this.fresh = true;
  }
  private get done(): number { return this.is('sail') ? ease(this.t / (Number(this.data.long ?? 5) * .94)) : 0; }

  // ---------------------------------------------------------------- Camera and places
  protected camera(beat: string): Pose {
    const L = this.stops, a = L.at(-2) ?? L[0]!, b = L.at(-1)!, look = (x: number, z: number, d: number, move: number, push = .03): Pose => { const most = Math.max(0, WIDE + 2.4 - d * .612); return { p: [Math.max(-most, Math.min(most, x)), d * .8, z + d * .6], b: [Math.max(-most, Math.min(most, x)), 0, z], move, push, range: 90 }; };
    if (beat === 'sail') return look((a.ship[0] + b.ship[0] * 2) / 3, 2.9 + b.ship[1] * .4, 23, 4.2, .1); if (beat === '' || beat === 'open') return look(a.ship[0] * .7, 3.2, 31, 1); return look(a.ship[0], 3 + a.ship[1] * .3, 25, 2);
  }
  protected place(): Place { return { x: this.ship.position.x, z: this.ship.position.z, gone: true, jump: true }; }
  /** He sits on the best poster. When the ship sails, he flies in front of it. */
  protected perch(): Perch {
    const P = this.ship.position; if (this.is('sail') && this.t > .3) return { at: [P.x + (this.data.to === 'spy' ? 2.2 : -2), 1.9, P.z - .5], turn: 1, size: 1.3, tilt: LEANS, fly: true }; if (this.is('', 'open') && this.stops.length < 3) return { at: [P.x + 5, 0, 12.6], turn: -1, size: 2.3, tilt: LEANS };
    const best = this.order[0], q = best && this.posters.get(best); if (!q) return { at: [P.x + 2.1, 2.7, P.z], size: 1.35, tilt: LEANS, fly: true }; SPOT.set(q.x, q.m.position.y + q.m.scale.x * 1.82, q.m.position.z).applyMatrix4(this.hung.matrixWorld); return { at: [SPOT.x, SPOT.y, SPOT.z], turn: 1, size: PARROT, tilt: -.9 };
  }
  protected music(): Music { return { speed: 9, race: false, ending: -1, storm: 0, film: true, scene: 'sail', wood: this.is('sail') ? .5 : .15 }; }
  protected override light(): number { return .97 + Math.sin(this.w * 7) * .015 + Math.sin(this.w * 11.3) * .015; }
  protected override center(): THREE.Vector3 { return CENTER; }

  // ---------------------------------------------------------------- One picture
  protected play(dt: number): void {
    this.plan(); const w = this.w, S = this.sound, W = this.way, to = lerp(this.start, this.long, this.done), G = this.ship; this.sailed = to; const u = sat(to / this.long), P = W.getPointAt(u, SPOT), T = W.getTangentAt(u, SIDEWAYS);
    G.position.set(P.x, .1 + Math.sin(w * 1.9) * .05, P.z); G.rotation.set(LEANS * .62, -Math.atan2(T.z, T.x) * .55, Math.sin(w * 1.5) * .04); G.wave(w); G.wear(this.v.ship, this.v.show.patched); if (this.is('sail')) { if (this.once(.1)) S.whoosh(); if (this.once(.5)) S.splash(.3); }
    // The black ship follows. On the second chart it is much nearer.
    const night = this.data.to === 'spy', chased = night || this.data.to === 'glitter', F = this.foe; F.visible = chased; if (chased) { const b = Math.max(.2, to - (night ? lerp(4.4, 2.9, this.done) : lerp(7.5, 5, this.done))), q = W.getPointAt(sat(b / this.long), SPOT); F.position.set(q.x, .12 + Math.sin(w * 1.6 + 2) * .05, q.z + .3); F.rotation.set(LEANS, 0, Math.sin(w * 1.3 + 1) * .05); }
    this.night = night ? Math.max(this.night, this.is('sail') ? ease(this.t / 3) : 0) : 0; this.amb.color.set('#ffeeda').lerp(MOON, this.night * .8); this.amb.intensity = lerp(1.85, 1.35, this.night); this.sun.intensity = lerp(1.9, 1.1, this.night);
    this.poseFog(dt, to); this.poseIsles(to); this.poseDashes(to); this.posePosters(dt); this.flame.scale.set(1.9, 1.9 * (1 + Math.sin(w * 9) * .015), 1.9); this.fresh = false;
  }
  private poseFog(dt: number, to: number): void {
    const w = this.w, n = [0, 0, 0]; for (const p of this.puffs) {
      const want = sat((to + AHEAD - p.from) / 1.7); p.open = this.fresh ? want : p.open + (want - p.open) * (1 - Math.exp(-dt * 5)); const s = p.size * (1 - p.open); if (s < .05) continue;
      DUMMY.position.set(p.x + Math.sin(w * .5 + p.late * 9) * .16, p.y + p.open * 1.4, p.z); DUMMY.rotation.set(LEANS, 0, Math.sin(w * .3 + p.late * 6) * .05); DUMMY.scale.setScalar(s); DUMMY.updateMatrix(); this.clouds[p.kind]!.setMatrixAt(n[p.kind]!++, DUMMY.matrix);
    } this.clouds.forEach((m, i) => { m.count = n[i]!; m.instanceMatrix.needsUpdate = true; });
  }
  /** What the ship finds stands up from the paper. */
  private poseIsles(to: number): void { for (const q of this.isles) { const up = to >= q.from; if (up && !q.up && !this.fresh) this.sound.pop(); q.up = up ? q.up || (this.fresh ? this.w - 9 : this.w) : 0; const k = up ? spring(sat((this.w - q.up) / .8)) : 0; q.card.visible = k > .01; q.card.rotation.x = lerp(-Math.PI / 2, LEANS, k); q.card.rotation.z = Math.sin(this.w * .9 + q.stop.ship[0]) * .015; } }
  private poseDashes(to: number): void { const m = this.dashes; let n = 0; for (let s = .5; s < to - 1.1 && n < 90; s += .78) { const p = this.way.getPointAt(s / this.long, SPOT), t = this.way.getTangentAt(s / this.long, SIDEWAYS); DUMMY.position.set(p.x, .075, p.z); DUMMY.rotation.set(0, -Math.atan2(t.z, t.x), 0); DUMMY.scale.setScalar(1); DUMMY.updateMatrix(); m.setMatrixAt(n++, DUMMY.matrix); } m.count = n; m.instanceMatrix.needsUpdate = true; }

  // ---------------------------------------------------------------- The posters
  /** The old order, until the coins are counted */
  private get order(): string[] { const D = this.data, ids = this.v.crew.map(c => c.id), old = ranked(ids, D.was as Record<string, number> ?? {}); return this.counted < 1 ? old : ranked(old, D.gold as Record<string, number> ?? {}); }
  private get counted(): number { return this.is('', 'open', 'posters') ? 0 : this.is('worth') ? sat((this.t - .15) / COUNT) : 1; }
  private posePosters(dt: number): void {
    const cam = this.cam, H = this.hung; H.position.copy(cam.position); H.quaternion.copy(cam.quaternion); H.updateMatrixWorld(); const high = Math.tan(cam.fov * Math.PI / 360) * NEAR, wide = high * cam.aspect, D = this.data, was = D.was as Record<string, number> ?? {}, gold = D.gold as Record<string, number> ?? {}, crew = this.v.crew, L = this.order, n = L.length, k = 1 - (1 - this.counted) ** 2;
    const first = this.stops.length < 3, comes = first ? this.is('', 'open') ? 0 : this.is('posters') ? this.t : 9 : this.is('', 'open') ? this.t - .3 : 9; for (const [id, q] of this.posters) if (!crew.some(c => c.id === id)) { q.m.removeFromParent(); this.posters.delete(id); }
    { const c = crew.find(q => !this.posters.has(q.id)); if (c) { const m = new Poster(c.name, false, .3); m.visible = false; H.add(m); this.posters.set(c.id, { m, x: NaN }); } }
    const size = Math.min(.56, (wide * 2 - .5) / n / 2.78), gap = 2.78 * size; let moved = false;
    L.forEach((id, i) => {
      const q = this.posters.get(id), c = crew.find(p => p.id === id); if (!q || !c) return; const x = (i - (n - 1) / 2) * gap, on = spring(sat((comes - i * .09) / .7)); if (Number.isNaN(q.x) || this.fresh) q.x = x; if (Math.abs(x - q.x) > .3) moved = true; q.x += (x - q.x) * (1 - Math.exp(-dt * 6)); const lifts = Math.min(1, Math.abs(x - q.x) / gap); if (comes > 0 && comes < 9 && this.first(id, comes - i * .09)) this.sound.pop();
      q.m.visible = on > .01; q.m.position.set(q.x, -high + 1.85 * size + .1 - (1 - on) * 4 * size + lifts * .25 * size, -NEAR + (n - i) * .012 + lifts * .3); q.m.scale.setScalar(size); q.m.rotation.z = Math.sin(this.w * 1.1 + i * 1.7) * .018 + (h1(i + 2) - .5) * .05; q.m.frame.visible = i === 0 && n > 1 && this.counted >= 1; q.m.show(this.kit.cast.get(c), c.id); const now = Math.round(lerp(was[id] ?? 0, gold[id] ?? 0, k)); if (this.counted >= 1 || this.counted <= 0 || Math.floor(this.w * 14) !== Math.floor((this.w - dt) * 14)) q.m.price(now);
    });
    if (this.is('worth')) for (let i = 0; i < 9; i++) if (this.once(.15 + i * COUNT / 9)) this.sound.coin(i); if (moved && this.w > this.ticks) { this.ticks = this.w + 2; this.sound.whoosh(); }
  }
  /** The poster has just come in. */
  private shown = new Set<string>(); private first(id: string, t: number): boolean { if (t <= 0) { this.shown.delete(id); return false; } if (this.shown.has(id)) return false; this.shown.add(id); return true; }
}
const DUMMY = new THREE.Object3D(), SPOT = new THREE.Vector3(), SIDEWAYS = new THREE.Vector3(), CENTER = new THREE.Vector3(), MOON = new THREE.Color('#8a9ae0');
