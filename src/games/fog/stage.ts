// The bay in the fog, seen from the top of the mast. The crew sits on both sides of it, like around a small theatre, and rows.
import * as THREE from 'three';
import { TAU, beam, form, lerp, paperPalm, reseed, rr, sat, sp, type G2, type Point as Dot, type Tones } from '../../stage/paintbox.js';
import { drawing, lambert, piece, textureOf, toColor, type Card } from '../../stage/cardboard.ts';
import { lantern } from '../../stage/inn.ts';
import { ease, easeMore } from '../../stage/path.ts';
import { Rock, h1 } from '../../stage/reef.ts';
import { buildShip, surface } from '../../stage/ship.ts';
import { ShowStage, type Kit, type Perch, type Place, type Pose } from '../../stage/show-stage.ts';
import type { Mood as Music } from '../../stage/sound.ts';
import { COLORS } from '../../shared/protocol.ts';
import { START, shoreOf, type Point, type Reef } from './bay.ts';
import type { LiveFog } from './rules.ts';

const cut = (g: G2, P: readonly Dot[], c: Tones, ink = 5) => form(g, sp(P), { c, ink, n: 14 });
const box = (x: number, y: number, w: number, h: number): Dot[] => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];
/** One point of the map in the room */
const U = .34, X = (x: number): number => (x - 50) * U, Z = (y: number): number => (y - 50) * U;
/** The view from above. The cards of the fog and of the rocks lean back to face it. */
const TOP: Pose = { p: [0, 38, 28.5], b: [0, 0, 2.4], range: 60 }, LEANS = -.72, FOG_Y = 3.4, /** From above, a cloud hides the water that is so far behind it. */ BEHIND = 2.3;
const LOOKS: Record<string, Pose> = { enter: { p: [0, 3.6, 24.4], b: [0, 2.5, 8], push: .1, range: 30 }, rise: { ...TOP, move: 2.6 }, dark: { p: [0, 4.6, -5], b: [0, 5.4, -26], move: 2.2, range: 60 } };
interface Patch { x: number; y: number; z: number; size: number; kind: number; open: number; late: number }

/** A round cloud from paper. The dark edge below makes it look thick. */
const cloud = (g: G2, i: number): void => {
  reseed(500 + i * 7); const [light, mid, deep] = ([['#eef2f8', '#ccd6e6', '#8a9ab8'], ['#f6f6f8', '#d8dfea', '#97a5c0'], ['#e2e8f2', '#bcc9de', '#7d8eb0']] as const)[i % 3]!, B = Array.from({ length: 9 }, (_, k) => { const a = k / 9 * TAU; return [Math.cos(a) * 96, Math.sin(a) * 62, 62 + rr(-8, 16)] as const; }); B.push([0, 0, 100]);
  for (const [c, dx, dy, k] of [[deep, 4, 14, 1], [mid, 0, 0, 1], [light, -10, -14, .78]] as const) for (const [x, y, r] of B) { g.fillStyle = c; g.beginPath(); g.arc(x + dx, y + dy, r * k, 0, TAU); g.fill(); }
  g.strokeStyle = mid; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k <= 26; k++) { const a = k / 26 * 8, q = 40 * (1 - k / 32); g.lineTo(-20 + Math.cos(a) * q, -16 + Math.sin(a) * q); } g.stroke();
};
const drum = (g: G2): void => { cut(g, [[-52, -78, 1], [52, -78, 1], [44, 0], [0, 10], [-44, 0]], ['#d8503c', '#bd3b3a', '#7c2c44']); g.strokeStyle = '#ffd670'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(-46 + i * 15.3, i % 2 ? -8 : -66); g.stroke(); form(g, sp([[-56, -78], [0, -96], [56, -78], [0, -62]]), { c: ['#fffdf2', '#fbf0d6', '#c9b8a0'], ink: 5, n: 8 }); };
const oar = (g: G2): void => { cut(g, box(-5, -150, 10, 210), ['#dcae80', '#b98258', '#7e4732'], 4); cut(g, [[-5, 40, 1], [-17, 64], [-15, 118], [0, 128], [15, 118], [17, 64], [5, 40, 1]], ['#a8704a', '#8a5a4c', '#4c2c48'], 4); };
const bolt = (g: G2): void => cut(g, [[10, -260, 1], [60, -250, 1], [20, -150, 1], [62, -140, 1], [-30, 20, 1], [0, -100, 1], [-44, -108, 1]], ['#fffdf2', '#fff5bc', '#ffd670']);

export class FogStage extends ShowStage {
  private ship = buildShip(); private patches: Patch[]; private clouds: THREE.InstancedMesh[]; private rocks: Rock[] = []; private foam: THREE.InstancedMesh; private lines: { m: THREE.Mesh; id: string }[] = []; private course: THREE.Mesh | null = null; private drum: Card; private oars: Card[]; private bolt: Card; private lamps: Card[]; private wake: THREE.InstancedMesh; private trail: { x: number; z: number; at: number }[] = [];
  private key = ''; private beatAt = -9; private last = 0; private hits = 0; private folds: number[] = []; private pulls = new Map<string, { n: number; at: number }>(); private at = { x: START[0], y: START[1], a: 0 }; private night = 0; private seen: readonly Reef[] = [];
  constructor(kit: Kit) {
    super(kit); const sc = this.scene, put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number): T => { m.position.set(x, y, z); sc.add(m); return m; }; sc.fog = new THREE.Fog(toColor('#a9b9d2'), 60, 130); this.sky = toColor('#a9b9d2'); this.sunFrom.set(-13, 30, 12);
    this.amb.color.set('#e6eefc'); this.amb.groundColor.set('#5a6a98'); this.amb.intensity = 1.9; this.sun.color.set('#e8f0ff'); this.sun.intensity = 1.8;
    // The water, with waves from paper
    { const map = textureOf(drawing(700, 700, g => { reseed(21); g.fillStyle = '#4f7fa6'; g.fillRect(0, 0, 700, 700); for (let r = 0; r < 22; r++) { const y = r * 33, c = ['#5a8cb0', '#4a78a0', '#5586ac', '#46729a'][r % 4]!; g.fillStyle = c; g.beginPath(); g.moveTo(-10, 720); for (let x = -10; x <= 710; x += 10) g.lineTo(x, y + Math.sin(x / 700 * TAU * 5 + r * 1.9) * 7); g.lineTo(710, 720); g.fill(); g.strokeStyle = 'rgba(210,226,240,.5)'; g.lineWidth = 3; g.beginPath(); for (let x = -10; x <= 710; x += 10) g.lineTo(x, y + Math.sin(x / 700 * TAU * 5 + r * 1.9) * 7); g.stroke(); } }, 1.4)), sea = put(new THREE.Mesh(new THREE.PlaneGeometry(130, 110), lambert({ map })), 0, 0, -10); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(4, 3.4); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; }
    // The coast: three layers, one above the other
    for (const [k, c] of (['#8a7a9a', '#b98a68', '#8f9a62'] as const).entries()) for (const s of [-1, 1] as const) {
      const S = new THREE.Shape(), P = shoreOf(s).map(([x, y]) => [X(x) + s * k * 1.15, y < 14 ? Z(y) - k * .9 : Z(y)] as const), top = Z(-22) - k, out = s * 46; S.moveTo(out, -Z(116)); S.lineTo(P[0]![0], -Z(116)); for (const [x, z] of P) S.lineTo(x, -z); S.lineTo(P.at(-1)![0], -top); S.lineTo(out, -top); const m = put(new THREE.Mesh(new THREE.ExtrudeGeometry(S, { depth: .34, bevelEnabled: false }), [lambert({ color: toColor(c) }), lambert({ color: toColor('#e8d8bc') })]), 0, k * .34 - .1, 0); m.rotation.x = -Math.PI / 2; m.castShadow = m.receiveShadow = true;
    }
    this.lamps = [-1, 1].map(s => { put(piece(80, 300, 40, 284, g => beam(g, 0, 0, 0, -270, 20, ['#dcae80', '#b98258', '#7e4732']), { d: .2 }), s * 3.4, .8, Z(3)).rotation.x = LEANS * .6; const m = put(piece(120, 190, 60, 10, g => lantern(g, 0, 0, 26), { d: .1, glow: .8, k: 1.8 }), s * 3.4, 3.5, Z(3) - 1.2); m.rotation.x = LEANS; return m; });
    put(this.ship, 0, 0, 0).scale.setScalar(.27); this.ship.gull.visible = true;
    for (const s of [-1, 1]) for (const [k, [x, z, h]] of ([[25.6, -15.5, 210], [21.4, -20, 170], [24, 15, 200]] as const).entries()) { const m = put(piece(280, 290, 140, 270, g => { reseed(60 + k); paperPalm(g, 0, 0, h, s * (k - 1) * 14); }, { d: .1, k: 1.2 }), s * x, .95, z); m.scale.setScalar(2.1); m.rotation.x = LEANS; }
    // The fog is a mosaic of clouds. Each one can open for itself.
    this.patches = []; for (let r = 0; r < 11; r++) for (let q = 0; q < 10; q++) { const i = r * 10 + q; this.patches.push({ x: (q - 4.5) * 3.5 + (r % 2 ? .85 : -.85) + (h1(i) - .5) * .9, y: FOG_Y + h1(i + 3) * .9, z: -18.4 + r * 3.55 + (h1(i + 5) - .5) * .8, size: 1.95 + h1(i + 9) * .35, kind: i % 3, open: 0, late: h1(i + 1) }); }
    this.clouds = [0, 1, 2].map(k => { const map = textureOf(drawing(360, 290, g => { g.translate(180, 142); cloud(g, k); }, 1)), m = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.6, 2.9), lambert({ map, alphaTest: .5, alphaToCoverage: true, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .16 }), 50); m.frustumCulled = false; sc.add(m); return m; });
    const ring = textureOf(drawing(128, 128, g => { g.translate(64, 64); g.fillStyle = 'rgba(230,240,248,.92)'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 54 + Math.sin(a * 9) * 6; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }, 1)), flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
    const rings = (n: number, o: number) => { const m = new THREE.InstancedMesh(flat, new THREE.MeshBasicMaterial({ map: ring, transparent: true, opacity: o, depthWrite: false }), n); m.frustumCulled = false; m.count = 0; sc.add(m); return m; }; this.foam = rings(16, .85); this.wake = rings(40, .5);
    this.drum = put(piece(140, 130, 70, 112, drum, { d: .3, k: 1.8 }), 20.2, .9, 15); this.drum.scale.setScalar(2.1); this.drum.rotation.x = LEANS * .8; this.oars = Array.from({ length: 10 }, () => put(piece(50, 300, 25, 160, oar, { d: .1, k: 1.3 }), 0, 0, 0)); this.bolt = put(piece(140, 310, 70, 280, bolt, { d: .1, glow: 1, k: 1, cast: false }), 8.5, 2.6, -37); this.bolt.visible = false; for (const m of this.oars) m.visible = false;
  }
  private get live(): LiveFog | null { return this.v.live as LiveFog | null; }
  protected camera(beat: string): Pose { return LOOKS[beat] ?? TOP; }
  /** The two sides of the bay. Before the crew rows, everybody waits there too. */
  protected place(i: number, n: number, id: string): Place {
    const S = this.data.side as Record<string, 1 | -1> | undefined, side = S?.[id] ?? (i % 2 ? 1 : -1), mates = S ? this.v.crew.filter(c => (S[c.id] ?? 1) === side).map(c => c.id) : null, k = mates ? mates.indexOf(id) : i >> 1, m = mates ? mates.length : Math.ceil((n - (side > 0 ? 1 : 0)) / 2), two = m > 3, lines = two ? Math.ceil(m / 2) : m, line = two ? k >> 1 : k, rows = this.is('seats', 'row'), pull = this.pulls.get(id), u = pull ? this.w - pull.at : 9;
    return { x: side * (two ? k % 2 ? 25.4 : 21 : 22.6), y: .95, z: 1.5 + (line - (lines - 1) / 2) * 7 + (two && k % 2 ? -1.6 : 0), turn: -side, size: two ? 2.05 : 2.5, tilt: LEANS, row: rows ? (u < .7 ? u / .7 : 0) * TAU : undefined, lean: rows && u < .7 ? side * Math.sin(u / .7 * Math.PI) * .2 : 0, cheer: this.is('through') && this.data.success !== 'failed', speed: 9 };
  }
  protected perch(): Perch { const P = this.ship.position; if (this.is('enter', 'dark')) return { at: [P.x, 3.32, P.z - .36], turn: -1, size: this.is('dark') ? .8 : .62 }; return { at: [20.2, 2.7 + Math.max(0, .25 - (this.w - this.beatAt)) * 1.6, 13.8], turn: -1, size: 2.3, tilt: LEANS }; }
  protected music(): Music { const row = this.is('row'); return { speed: row ? 12 : 9, race: false, ending: -1, storm: this.is('dark') ? .8 : .12, film: true, scene: row ? undefined : 'quiet', wood: row ? .5 : .2 }; }
  protected override light(): number { return this.is('dark') ? Math.max(lerp(1, .5, ease(this.t / 1.5)), this.bolt.visible ? 1 : 0) : 1; }

  protected play(dt: number): void {
    const w = this.w, t = this.t, S = this.sound, L = this.live, D = this.data, rocks = (D.rocks ?? []) as readonly Reef[]; if (rocks !== this.seen && JSON.stringify(rocks) !== this.key) { this.key = JSON.stringify(rocks); for (const r of this.rocks) r.removeFromParent(); this.rocks = rocks.map((_, i) => { const m = new Rock(i); this.scene.add(m); return m; }); } this.seen = rocks;
    if (L && L.beat !== this.last) { this.last = L.beat; this.beatAt = w; S.tom(this.is('row') ? 1 : .5); } if (L) for (const [id, n] of Object.entries(L.strokes)) { const p = this.pulls.get(id); if (!p || p.n !== n) { this.pulls.set(id, { n, at: p ? w : -9 }); if (p && Math.random() < .5) S.splash(.16); } }

    // The ship: on the deck view it waits, later it follows the live values.
    const to = L && this.is('row', 'through', 'dark') ? L : { x: START[0], y: START[1], a: 0 }, k = 1 - Math.exp(-dt * 10), at = this.at; at.x += (to.x - at.x) * k; at.y += (to.y - at.y) * k; at.a += (to.a - at.a) * k; const gone = this.is('through', 'dark') ? ease(t / 3) * 14 : 0, sx = X(at.x), sz = Z(at.y - (this.is('dark') ? 14 : gone)), G = this.ship; G.position.set(sx, .12 + Math.sin(w * 1.3) * .05, sz); G.rotation.set(Math.sin(w * 1.1) * .03, Math.PI / 2 - at.a, Math.sin(w * .9) * .02); G.wave(w); G.wear(this.v.ship);
    if (L && L.hits.length !== this.hits) { if (L.hits.length > this.hits) { S.crash(1); this.shake(1.6); } this.hits = L.hits.length; } const tail = this.trail; if (this.is('row', 'through') && (!tail.length || Math.hypot(tail.at(-1)!.x - sx, tail.at(-1)!.z - sz) > .5)) { tail.push({ x: sx - Math.sin(at.a) * 1.6, z: sz + Math.cos(at.a) * 1.6, at: w }); if (tail.length > 40) tail.shift(); }
    { const m = this.wake; let n = 0; for (const p of tail) { const u = (w - p.at) / 5; if (u > 1) continue; DUMMY.position.set(p.x, .03 + n * .0006, p.z); DUMMY.rotation.set(0, n, 0); DUMMY.scale.setScalar((.7 + u * 1.5) * (1 - u * u)); DUMMY.updateMatrix(); m.setMatrixAt(n++, DUMMY.matrix); } m.count = n; m.instanceMatrix.needsUpdate = true; }

    this.poseFog(dt, sx, sz, rocks, L); this.poseLines(); this.drum.scale.setScalar(2.1 * (1 + Math.max(0, .22 - (w - this.beatAt)) * .5)); this.lamps.forEach((m, i) => { m.rotation.z = Math.sin(w * 1.2 + i * 2) * .08; });
    if (this.is('open') && this.once(.05)) S.whoosh(); if (this.is('open') && this.once(.45 + Number(D.open ?? 1))) S.whoosh(); if (this.is('best') && this.once(.1)) S.win(); if (this.is('lines')) for (let i = 0; i < 6; i++) if (this.once(.1 + i * .12)) S.pop(); if (this.is('through') && this.once(.1)) S.win();
    // At the end the fog gets dark, and the first lightning comes.
    this.night += ((this.is('dark') ? 1 : 0) - this.night) * (1 - Math.exp(-dt * 1.8)); const q = this.night, flash = this.is('dark') ? Math.max(0, 1 - Math.abs(t - 1.9) / .22) + Math.max(0, 1 - Math.abs(t - 2.35) / .14) : 0; this.sky.set('#a9b9d2').lerp(DARK, q * .85 * (1 - flash)); (this.scene.fog as THREE.Fog).color.copy(this.sky); this.amb.intensity = lerp(1.9, .8, q) + flash * 1.6; this.sun.intensity = lerp(1.8, .5, q) + flash; this.bolt.visible = flash > .1; this.bolt.scale.setScalar(3.6); if (this.is('dark') && this.once(1.9)) { S.thunder(); this.shake(1); }
    this.poseOars();
  }
  private poseFog(dt: number, sx: number, sz: number, rocks: readonly Reef[], L: LiveFog | null): void {
    const t = this.t, w = this.w, open = Number(this.data.open ?? 1), n = [0, 0, 0], left = this.left, drawn = this.is('draw') && left !== null ? 1 - left : this.is('enter', 'rise', 'open') ? .2 : 1, away = this.is('dark') ? easeMore(t / 1.8) : 0;
    for (const p of this.patches) {
      const back = p.z - BEHIND, d = Math.hypot(p.x / 17, p.z / 18), hole = Math.hypot(p.x - sx, back - sz), u = this.is('open') ? sat((t - d * .28) / .3) * (1 - sat((t - .4 - open - (1 - d) * .25) / .32)) : 0;
      // Over the water the fog is closed. Over the coast it closes while the crew draws.
      if (Math.abs(p.x) > 15.2 && p.z > 9) continue; const shut = Math.abs(p.x) < 13.4 && p.z > -17 ? 1 : sat((drawn - .3 - p.late * .6) * 9); let want = Math.max(u, 1 - shut); if (this.is('row', 'through', 'seats')) { want = Math.max(want, sat((6.2 - hole) / 1.6)); for (const i of L?.hits ?? []) { const r = rocks[i]; if (r) want = Math.max(want, sat((3 - Math.hypot(p.x - X(r.x), back - Z(r.y))) / 1)); } if (this.is('through')) want = Math.max(want, ease((t - d * .4) / 1.1)); } if (this.is('enter', 'rise') && p.z > 12) want = this.is('enter') ? 1 : 1 - ease((t - 1.2) / 1.2); if (away) want = 0;
      p.open += (want - p.open) * (1 - Math.exp(-dt * (this.is('open') ? 16 : 7))); const s = p.size * (1 - p.open); if (s < .06) continue; DUMMY.position.set(p.x + Math.sin(w * .5 + p.late * 9) * .25, p.y + p.open * 2, p.z + Math.cos(w * .4 + p.late * 7) * .15); DUMMY.rotation.set(LEANS * (1 - away), 0, Math.sin(w * .3 + p.late * 6) * .05); DUMMY.scale.setScalar(s * (1 + away * 1.6));
      // At the end it goes up and is the wall of clouds in front of the storm.
      if (away) DUMMY.position.set(lerp(DUMMY.position.x, p.x * 1.9, away), lerp(p.y, 6.4 + h1(p.late * 99) * 12, away) + Math.sin(away * Math.PI) * 5, lerp(DUMMY.position.z, -40 - p.late * 6, away));
      DUMMY.updateMatrix(); this.clouds[p.kind]!.setMatrixAt(n[p.kind]!++, DUMMY.matrix);
    }
    this.clouds.forEach((m, i) => { m.count = n[i]!; m.instanceMatrix.needsUpdate = true; });
    // A rock stands up only where the fog is open. So no point of it looks out of the fog.
    this.foam.count = rocks.length; for (const [i, r] of rocks.entries()) { const x = X(r.x), z = Z(r.y), size = r.r * U, m = this.rocks[i]!; let sum = 0, all = 0; for (const p of this.patches) if (Math.hypot(p.x - x, p.z - BEHIND - z) < 2.9) { sum += p.open; all++; } const k = this.folds[i] = lerp(this.folds[i] ?? 0, sat(sum / Math.max(1, all) * 2.2 - .5), 1 - Math.exp(-dt * 12)); m.pose(x, .05, z + size * .45, size * 1.02, k); m.rotation.x = LEANS * .75; DUMMY.position.set(x, .05, z); DUMMY.rotation.set(0, i, 0); DUMMY.scale.setScalar(size * 2.35 * (.2 + .8 * k) * (1 + Math.sin(w * 1.6 + i) * .03)); DUMMY.updateMatrix(); this.foam.setMatrixAt(i, DUMMY.matrix); } this.foam.instanceMatrix.needsUpdate = true;
  }
  /** All courses lie on the fog for a moment. The best one stays there. */
  private poseLines(): void {
    const D = this.data, ways = (D.ways ?? []) as { id: string; way: Point[] }[], best = D.best as string | null; if (this.is('lines') && !this.lines.length && ways.length) this.lines = ways.map(q => { const c = this.v.crew.find(p => p.id === q.id)?.color ?? 0; return { id: q.id, m: this.ribbon(q.way, .30, COLORS[c] ?? '#fff', 11) }; }).reverse(); if (!ways.length && this.lines.length) { for (const l of this.lines) this.drop(l.m); this.lines = []; }
    this.lines.forEach((l, i) => { const on = this.is('lines', 'best'), k = this.is('lines') ? ease((this.t - .1 - i * .12) / .9) : l.id === best ? 1 : 1 - ease((this.t - .3) / .5); l.m.visible = on && k > .01; const g = l.m.geometry, all = g.index!.count; g.setDrawRange(0, this.is('lines') ? Math.floor(all * k / 6) * 6 : all); (l.m.material as THREE.MeshBasicMaterial).opacity = this.is('lines') ? 1 : k; });
    const course = D.course as Point[] | undefined; if (course && !this.course) this.course = this.ribbon(course, .42, '#ffd670', 12); if (!course && this.course) { this.drop(this.course); this.course = null; } if (this.course) { this.course.visible = this.is('best', 'seats', 'row'); (this.course.material as THREE.MeshBasicMaterial).opacity = this.is('best') ? ease((this.t - .2) / .5) : .62; }
  }
  private ribbon(way: readonly Point[], wide: number, color: string, order: number): THREE.Mesh {
    const P = new THREE.CatmullRomCurve3(way.map(([x, y]) => new THREE.Vector3(X(x), 0, Z(y))), false, 'centripetal').getPoints(Math.max(40, way.length * 3)), V: number[] = [], I: number[] = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)]!, b = P[Math.min(P.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l * wide / 2, nz = (b.x - a.x) / l * wide / 2; V.push(p.x + nx, 0, p.z + nz, p.x - nx, 0, p.z - nz); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k, k - 1, k + 1); } });
    const g = surface(V, I), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: toColor(color), transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.renderOrder = order; m.position.y = .6; m.frustumCulled = false; this.scene.add(m); return m;
  }
  private drop(m: THREE.Mesh): void { m.removeFromParent(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
  /** An oar for each one who rows. It dips when this one makes a stroke. */
  private poseOars(): void {
    const on = this.is('seats', 'row'), A = [...this.actors.values()], S = this.data.side as Record<string, 1 | -1> | undefined; this.oars.forEach((m, i) => { const a = A[i]; m.visible = on && !!a; if (!a || !on) return; const side = S?.[a.id] ?? 1, G = a.pirate.G, p = this.pulls.get(a.id), u = p ? sat((this.w - p.at) / .6) : 1, dip = Math.sin(u * Math.PI); m.position.set(G.position.x - side * 1.35 * G.scale.x, G.position.y + 1.25 * G.scale.y * Math.cos(LEANS), G.position.z + 1.25 * G.scale.y * Math.sin(LEANS) + .5); m.scale.setScalar(G.scale.x * 1.15); m.rotation.set(LEANS, 0, side * (1.05 - dip * .5) * -1); });
  }
}
const DUMMY = new THREE.Object3D(), DARK = toColor('#1c2440');
