// The chamber with the gold, once more. The ghost comes out of the chest, coins rain into it, and later they become a tower that grows past the guesses of the crew.
import * as THREE from 'three';
import { lerp, sat } from '../../stage/paintbox.js';
import { drawing, lambert, piece, textureOf, toColor, type Card } from '../../stage/cardboard.ts';
import { twin } from '../../stage/deck.ts';
import { ease, easeMore } from '../../stage/path.ts';
import { buildRibbon, coinPicture, h1, spring } from '../../stage/reef.ts';
import { ShowStage, rows, type Kit, type Perch, type Place, type Pose } from '../../stage/show-stage.ts';
import type { Mood as Music } from '../../stage/sound.ts';
import { COLORS } from '../../shared/protocol.ts';
import { OPENS, OPEN_AFTER } from '../harbor/timing.ts';
import * as R from '../cave/rooms.ts';
import { CHEST_AT, RED, buildHoard, buildSmoke, type Hoard } from '../cave/hoard.ts';
import { Coins, RADIUS } from './coins.ts';
import { TO, counted } from './rules.ts';

/** The tower: its place, the height of the largest guess, the most height that fits into the picture, and so many coins are one disc */
const TOWER = { x: 6.4, z: -1.2, high: 4.5, most: 6.1, each: 10 }, DISCS = Math.ceil(TO / TOWER.each), FLIES = .6, SHOWER = 420, SMALL = .84, DARK = toColor('#0e0c24');
interface Flag { all: THREE.Group; card: Card; line: THREE.Mesh; tip: number; side: number; y: number; passed: boolean; tilt: number; id: string; wide: number }
const put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number, into: THREE.Object3D, size = 1): T => { m.position.set(x, y, z); m.scale.setScalar(size); into.add(m); return m; };
const flat = (m: THREE.Mesh): THREE.Mesh => { m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; };

/** Dark boards with a rim of gold, and two ropes that hold them */
const panel = (g: Parameters<typeof R.wall>[0]): void => { for (const x of [-300, 300]) R.cut(g, [[x - 8, -900, 1], [x + 8, -900, 1], [x + 8, -740, 1], [x - 8, -740, 1]], ['#dcae80', '#b98258', '#7e4732'], 4, 6); R.cut(g, R.box(-430, -756, 860, 762), ['#ffe28a', '#ffd670', '#b07838'], 6, 40); for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#3a2150' : '#33204a'; g.fillRect(-412, -738 + i * 104, 824, 103); g.fillStyle = '#231634'; g.fillRect(-412, -738 + i * 104, 824, 4); } };

export class TreasureStage extends ShowStage {
  private hoard: Hoard; private smoke: (w: number, t: number, thick: number, behind?: number, fills?: number) => void; private red = new THREE.PointLight(toColor('#ff6a50'), 0, 30, 1.1); private warm = new THREE.PointLight(toColor('#ffc27a'), 44, 60, 1.1);
  private pile: Coins | null = null; private queue: number[] = []; private loose: THREE.InstancedMesh; private discs: THREE.InstancedMesh; private sign: THREE.Group; private digits: THREE.Texture[]; private places: THREE.Mesh[] = []; private flags: Flag[] = []; private flagKey = ''; private lid = .42; private n = 0; private tick = 0; private fade = 1; private board3 = new THREE.Group(); private panel: Card;
  constructor(kit: Kit) {
    super(kit); const sc = this.scene; this.sunFrom.set(-9, 22, 20); this.sky.copy(toColor('#0e0c24')); sc.fog = new THREE.Fog(toColor('#1b2a4a'), 34, 120); this.amb.groundColor.set('#3a2c54'); this.sun.color.set('#e8d8f0'); sc.add(this.red, this.warm);
    // The same room as at the end of the cave
    const tiles = textureOf(drawing(1700, 650, R.floor, .9)); tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; const g = new THREE.PlaneGeometry(34, 26), P = g.attributes.position!, U = g.attributes.uv!; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 17, P.getY(i) / 6.5); flat(put(new THREE.Mesh(g, lambert({ map: tiles })), 0, 0, 0, sc));
    put(piece(1900, 1070, 950, 1050, R.wall, { d: .2, n: 1, k: .8, cast: false }), 0, -.3, -10.4, sc, 1.72); [1, 2].forEach(k => put(piece(2100, 1150, 1050, 575, R.arch(k, k === 1 ? R.DEEP : R.NIGHT), { d: .5, n: 2, k: .8, cast: false }), 0, k === 1 ? 5.6 : 5.4, k === 1 ? .4 : -4.6, sc, k === 1 ? 1.17 : 1.3)); const glass = piece(260, 230, 130, 215, R.crystals(1), { d: .1, n: 2, glow: .4 }); put(twin(glass), -10.4, 0, -1.6, sc, 1.1); put(twin(glass), 10.2, 0, -2.2, sc, 1.3);
    this.hoard = buildHoard(sc); this.smoke = buildSmoke(sc); this.add('ghost', 'ghost', 1.75, 2.6); this.add('ironTooth', 'ironTooth', 1.08);
    // The coins: in the chest and in the air, and the discs of the tower
    const side = lambert({ color: toColor('#b07838') }), face = lambert({ map: textureOf(coinPicture()), emissive: toColor('#ffd670'), emissiveIntensity: .16 }), many = (geo: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(geo, [side, face, face], n); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; sc.add(m); return m; }; this.loose = many(new THREE.CylinderGeometry(RADIUS, RADIUS, .05, 12), TO + SHOWER); this.discs = many(new THREE.CylinderGeometry(.62, .62, 1, 26), DISCS + 1);
    // The number on top of the tower. Ten small pictures are enough for all numbers.
    this.digits = Array.from({ length: 10 }, (_, k) => textureOf(drawing(64, 96, q => { q.fillStyle = '#1b1836'; q.font = '400 92px "Londrina Solid"'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(String(k), 32, 52); }, 1.4))); this.sign = put(new THREE.Group(), TOWER.x, 0, TOWER.z + .75, this.board3); this.sign.add(piece(250, 130, 125, 65, q => R.cut(q, [[-114, -52, 1], [112, -56, 1], [116, 50, 1], [-110, 54, 1]], ['#fffdf2', '#fbf0d6', '#d9c49c'], 5, 6), { d: .1, n: 2, k: 1.6 }));
    for (let i = 0; i < 3; i++) this.places.push(put(new THREE.Mesh(new THREE.PlaneGeometry(.56, .84), new THREE.MeshBasicMaterial({ map: this.digits[0]!, transparent: true })), (i - 1) * .58, 0, .09, this.sign)); sc.add(this.board3); this.panel = put(piece(880, 820, 440, 800, panel, { d: .25, n: 2, k: 1 }), TOWER.x, .05, -2.1, this.board3);
  }

  // ---------------------------------------------------------------- Camera and places
  /** The chapter begins in the red smoke from the end of the cave. */
  private get fills(): number { return this.is('', 'smoke') ? 1 - sat((this.v.clock - OPEN_AFTER) / OPENS) : 0; }
  protected override get still(): boolean { return this.fills > 0; }
  private get counts(): boolean { return this.is('give', 'count', 'stop', 'near'); }
  private get into(): boolean { return this.is('lid', 'rain', 'shut'); }
  protected camera(beat: string): Pose {
    if (beat === '' || beat === 'smoke') return { p: [0, 5.2, 14.4], b: [0, 4.1, -6], move: 0, push: .1, range: 24, focus: 17 }; if (beat === 'ghost') return { p: [0, 6.7, 12], b: [0, 6, -6], move: 2.4, push: .05, range: 20, focus: 15 }; if (beat === 'friends') return { p: [1.2, 5.6, 8.6], b: [.9, 5.9, -5], move: 1.6, push: .06, range: 14, focus: 13 }; if (beat === 'demand') return { p: [0, 5.2, 15], b: [0, 5, -6], move: 1.6, push: .06, range: 22, focus: 17 };
    if (beat === 'lid') return { p: [0, 9.4, 2.6], b: [0, 2.2, -5.6], move: 1.8, push: 0, range: 12, focus: 9 }; if (beat === 'rain') return { p: [0, 9.2, .2], b: [0, 1.7, -5.3], move: 1.6, push: .06, range: 12, focus: 8 }; if (beat === 'shut') return { p: [0, 6.6, 9.4], b: [0, 4.2, -5.6], move: 1.1, push: .03, range: 18, focus: 14 }; if (beat === 'peep') return { p: [0, 5, 11.4], b: [0, 4.2, -5.4], move: 1.6, push: .06, range: 18, focus: 14 };
    if (this.counts) return { p: [2.3, 5.1, 15.2], b: [2.3, 3.8, -2], move: 1.6, push: .02, range: 22, focus: 15 }; if (beat === 'friend') return { p: [1.4, 5.6, 17.4], b: [1.4, 5.1, -4], move: 1.4, push: .05, range: 22, focus: 14 }; if (this.is('share', 'gold')) return { p: [0, 4.9, 15.8], b: [0, 4.5, -5], move: 1.6, push: .05, range: 24, focus: 16 }; if (beat === 'bye') return { p: [0, 6.8, 13], b: [0, 6.2, -5], move: 2.4, push: .05, range: 24, focus: 16 };
    return { p: [0, 5.6, 16], b: [0, 5.3, -6], move: 1.6, push: .03, range: 26, focus: 20 };
  }
  protected place(i: number, n: number, id: string): Place {
    const size = n > 7 ? .84 : n > 5 ? .92 : 1, cheers = Math.sin(this.w * 5 + i * 2) > .2; if (this.into) { const q = rows(i, n, 0, 3.2, 12, 1.3, 2); return { ...q, size, turn: q.x > 0 ? -1 : 1 }; }
    if (this.counts) { const q = rows(i, n, -1.5, 2.4, 7.2, 1.4, 1.65), first = (this.data.places as Record<string, number>)[id] === 1; return { x: q.x, z: q.z + (first && this.is('near') ? .8 : 0), turn: 1, size: size * (first && this.is('near') ? 1.1 : 1), cheer: first && this.is('stop', 'near') && cheers }; }
    if (this.is('peep')) { const left = i % 2 === 0, k = Math.floor(i / 2); return { x: (left ? -1 : 1) * (4 + k * 1.05), z: -.8 + k % 2 * 1.1, turn: left ? 1 : -1, size }; }
    const q = rows(i, n, 0, 2.4, n > 6 ? 12 : 11, 1.3, 2); return { ...q, turn: q.x > 0 ? -1 : 1, size, cheer: this.is('gold') && cheers };
  }
  protected perch(): Perch {
    if (this.is('friends')) return { at: [3.4, 5.3, -3.4], turn: -1, fly: true, size: 1.25 }; if (this.into) return { at: [-4.6, 3.6, -2.4], turn: 1, fly: true, size: 1.1 }; if (this.is('peep')) return { at: [-4.4, 5.2, -3], turn: 1, fly: true, size: 1.15 }; if (this.counts) return { at: [-5.8, 5.2, -.4], turn: 1, fly: true, size: 1.2 }; if (this.is('bye')) return { at: [4.2, 5.6, -2], turn: -1, fly: true, size: 1.3 };
    return { at: [this.is('', 'smoke') ? -5 : -6, this.is('', 'smoke') ? 3.4 : 5, 1], turn: 1, fly: true, size: 1.2 };
  }
  protected music(): Music { const runs = this.is('count'); return { speed: runs ? 12 + this.t * .9 : 10, race: runs, ending: -1, storm: 0, film: !runs, scene: this.is('stop') || this.is('', 'smoke', 'ghost', 'friends', 'demand', 'peep', 'guess', 'pledge') ? 'quiet' : undefined, wood: 0 }; }

  // ---------------------------------------------------------------- One picture
  protected play(dt: number): void {
    const { w, t } = this, S = this.sound, soft = (k: number) => 1 - Math.exp(-dt * k), left = this.left; this.sky.copy(this.fills ? RED : DARK); this.warm.position.set(this.cam.position.x * .6, 4.6, 5.6); this.amb.color.set(this.is('', 'smoke', 'ghost') ? '#d8a0a8' : '#c0b0d4'); this.amb.intensity = 1.35; this.sun.intensity = this.is('count') ? .9 : 1.25;
    // The lid: a little open for the smoke, wide open for the coins, and closed with a bang
    const open = this.is('', 'smoke') ? .42 + Math.sin(w * 13) * .012 : this.is('lid', 'rain', 'ghost', 'friends', 'demand') ? 1 : this.is('count') ? .9 : this.is('stop', 'near', 'share', 'gold', 'bye') ? 1 : 0; if (this.is('shut')) this.lid = this.t < .16 ? this.lid : Math.max(0, this.lid - dt * 6); else this.lid += (open - this.lid) * soft(this.is('lid') ? 3.4 : 5); this.hoard.chest.open(this.lid);
    if (this.is('shut') && this.once(.34)) { S.boom(.8); S.crash(.5); this.shake(1); } if ((this.is('lid') && this.once(.1)) || (this.is('count') && this.once(.05))) S.creak(1, .5); if (this.is('ghost') && this.once(.05)) { S.whoosh(); S.thunder(); }
    this.poseGhost(dt, left); this.poseCoins3(dt); this.poseTower(dt);
    this.hoard.glow.intensity = (this.is('', 'smoke', 'ghost', 'friends', 'demand') ? 8 : 20) + Math.sin(w * 7) * 2;
    if (this.is('friend')) { const k = easeMore(t / 1.1); this.speaker('ironTooth', [11.5 - k * 5.4, 0, 1.4], { turn: -1, hop: k < 1 ? Math.abs(Math.sin(t * 9)) * .2 : 0 }); } else this.hide('ironTooth');
  }
  /** While the players have time, her smoke gets thinner. */
  private poseGhost(dt: number, left: number | null): void {
    const { t, w } = this, G = this.talkers.ghost!.G, up = this.is('', 'smoke') ? 0 : this.is('ghost') ? easeMore(t / 1.8) : 1, gone = this.is('bye') ? easeMore((t - 2.6) / 2.6) : 0, thin = left === null ? 1 : .35 + .65 * left; this.fade += (thin - this.fade) * (1 - Math.exp(-dt * 4)); this.smoke(w, this.is('smoke') ? t + 1.4 : 20 + w, (this.is('', 'smoke') ? 1 : this.into ? 0 : this.counts ? .3 : .55 * this.fade) * (1 - gone), up * 3.8, this.fills);
    const at: [number, number, number] = this.into ? [0, this.is('shut') ? 2.6 : 3.6, this.is('shut') ? -4.9 : -8.4] : this.counts ? [-.6, 3.5, -6.6] : this.is('share', 'gold', 'bye') ? [0, 3 + gone * 6, -4.6] : this.is('peep', 'friend', 'guess', 'pledge') ? [0, 3.8, -6.5] : [0, 2.7, -5]; if (!G.visible || this.t < dt * 2) this.ghostAt = this.known3 ? this.ghostAt : [...at]; this.known3 = true; for (const i of [0, 1, 2] as const) this.ghostAt[i] += (at[i] - this.ghostAt[i]) * (1 - Math.exp(-dt * (this.is('shut') ? 9 : 4)));
    this.red.intensity = up * (1 - gone) * (24 + Math.sin(w * 9) * 3) * (.5 + .5 * this.fade); this.red.position.set(this.ghostAt[0], this.ghostAt[1] + 3, this.ghostAt[2] + 3); if (up <= .02 || gone >= .98) { this.hide('ghost'); return; }
    this.speaker('ghost', [this.ghostAt[0] + Math.sin(w * .9) * .12, this.ghostAt[1] - (1 - up) * 1.6 + Math.sin(w * 1.7) * .14, this.ghostAt[2]], { turn: this.is('friends') ? 1 : -1, furious: this.is('shut') || (this.is('demand') && this.data.robbed === true && this.v.show.say?.line === 'g1306'), armsUp: this.is('lid', 'rain', 'gold') || (this.is('ghost') && t < 2.4) || (this.is('bye') && t > 2.4), lean: Math.sin(w * .8) * .03 });
    const s = 1.75 * (.15 + .85 * up) * (1 - gone * .75) * (.84 + .16 * this.fade); G.scale.set(s * (1 + (1 - up) * .5), s, s);
  }
  /** The height of so many coins. When the tower gets too high, everything becomes smaller. */
  private highOf(n: number): number { return n * this.unit; } private unit = .02;
  private ghostAt: [number, number, number] = [0, 2.7, -5]; private known3 = false;

  private poseCoins3(dt: number): void {
    const count = Number(this.data.count ?? 0), M = this.loose, t = this.t, S = this.sound; let n = 0; if (!count) { M.count = 0; return; }
    if (this.pile?.n !== count) this.pile = new Coins(count, { x: 2.28, z: 1.28, floor: .22 }, Number(this.data.seed ?? 1)); const C = this.pile, before = this.is('', 'smoke', 'ghost', 'friends', 'demand', 'lid'), rain = Number(this.data.rain ?? 5);
    if (this.is('rain')) { if (C.out < 5 && t > 2) C.settle(); else C.step(Math.min(dt, .034), t / rain * count); if (C.hits && this.w - this.tick > .045) { this.tick = this.w; S.coin(Math.floor(Math.random() * 40)); } } else if (!before && C.out < count) C.settle(); if (before) { M.count = 0; return; }
    // The coins are higher in the chest than they are in its own room, because the chest stands on a hill.
    const at = CHEST_AT, size = at.size, gives = this.is('count', 'stop', 'near', 'share', 'gold', 'bye'); if (gives && !this.queue.length) this.queue = C.order(); const long = Number(this.data.long ?? 11), out = this.is('count') ? counted(count, (t + FLIES) / long) : count, land = this.is('count') ? counted(count, t / long) : count;
    const show = (x: number, y: number, z: number, a: number, b: number, c: number) => { D.position.set(x, y, z); D.rotation.set(a, b, c); D.scale.setScalar(size); D.updateMatrix(); M.setMatrixAt(n++, D.matrix); }, T = C.turn, P = C.at;
    if (!gives) { if (!this.is('shut') && this.lid < .02) { M.count = 0; return; } for (let i = 0; i < C.out; i++) { const a = i * 3; show(at.x + P[a]! * size, at.y + P[a + 1]! * size, at.z + P[a + 2]! * size, T[a]!, T[a + 1]!, T[a + 2]!); } }
    else for (let k = land; k < count; k++) { const a = this.queue[k]! * 3, x = at.x + P[a]! * size, y = at.y + P[a + 1]! * size, z = at.z + P[a + 2]! * size; if (k >= out) { show(x, y, z, T[a]!, T[a + 1]!, T[a + 2]!); continue; }
      // This one flies now. Its time comes from the number of the coin, so that the stream has no holes.
      const u = sat((k - land + .5) / Math.max(1, out - land)), q = 1 - u, top = this.highOf(land) + .3; show(lerp(x, TOWER.x, q), lerp(y, top, q) + Math.sin(q * Math.PI) * (2.4 + h1(k) * 1.2), lerp(z, TOWER.z, q) + (h1(k + 9) - .5) * u, q * 11 + k, k, 0); }
    // At the end it rains gold on everybody.
    if (this.is('gold', 'bye')) for (let i = 0; i < SHOWER; i++) { const from = h1(i * 3.7) * 3.2, u = (this.is('bye') ? t + 4 : t) - from, high = 13; if (u < 0) continue; const y = high - 4.5 * u * u * 1.3; const low = .06 + h1(i) * .05, x = (h1(i * 5.1) - .5) * 17, z = -1.4 + h1(i * 7.3) * 6.4; if (y > low) show(x, y, z, u * 7 + i, i, u * 5); else show(x, low, z, (h1(i * 2.1) - .5) * .3, i, 0); }
    if (this.is('gold') && t < 3.6 && this.w - this.tick > .06) { this.tick = this.w; S.coin(Math.floor(Math.random() * 40)); } M.count = n; M.instanceMatrix.needsUpdate = true;
  }

  /** The tower grows, and its height shows how many coins it has. At its sides hang the guesses, each one at its own height. */
  private poseTower(dt: number): void {
    const on = this.counts, M = this.discs, count = Number(this.data.count ?? 0), t = this.t, S = this.sound; this.board3.visible = on; if (!on) { M.count = 0; return; }
    const n = this.is('give') ? 0 : this.is('count') ? counted(count, t / Number(this.data.long ?? 11)) : count; this.hang(); this.unit = Math.min(TOWER.high / Math.max(100, ...this.flags.map(f => f.tip)), TOWER.most / Math.max(1, n)); this.sort(); const full = Math.ceil(n / TOWER.each), thick = this.highOf(TOWER.each); if (n !== this.n && this.is('count') && this.w - this.tick > .05) { this.tick = this.w; S.coin(Math.floor(n / 12)); }
    for (let i = 0; i < full; i++) { const h = Math.min(1, (n - i * TOWER.each) / TOWER.each) * thick; D.position.set(TOWER.x + (h1(i * 1.9) - .5) * .13, .02 + i * thick + h / 2, TOWER.z + (h1(i * 2.7) - .5) * .13); D.rotation.set(0, i * 1.3, 0); D.scale.set(1, Math.max(.001, h * .93), 1); D.updateMatrix(); M.setMatrixAt(i, D.matrix); } M.count = full; M.instanceMatrix.needsUpdate = true; this.n = n;
    // The dark board behind it comes down on two ropes, so that everybody can read the guesses.
    { const k = this.is('give') ? sat(t / .7) : 1; this.panel.position.y = .05 + (1 - k * k) * 12 + (k >= 1 && this.is('give') ? Math.abs(Math.sin((t - .7) * 9)) * Math.exp(-(t - .7) * 5) * .4 : 0); if (this.is('give') && this.once(.7)) { S.tom(1); this.shake(.4); } }
    // The sign with the number
    const top = this.highOf(n), text = String(n).padStart(3, ' '), stop = this.is('stop') ? spring(sat(t / .6)) : 1; this.sign.position.y = top + .85; this.sign.scale.setScalar(this.is('stop', 'near') ? 1 + .3 * stop : 1); this.sign.rotation.z = Math.sin(this.w * 3) * .02; this.sign.visible = !this.is('give'); const many = String(n).length; this.places.forEach((m, i) => { const c = text[i]!; m.visible = c !== ' '; m.position.x = (i - (3 - many) / 2 - 1) * .58; if (c !== ' ') (m.material as THREE.MeshBasicMaterial).map = this.digits[Number(c)]!; }); if (this.is('stop') && this.once(.02)) { S.boom(.6); this.shake(.6); }
    const places = this.data.places as Record<string, number>, back = (this.data.back ?? {}) as Record<string, number>, over = this.is('stop', 'near');
    for (const [i, f] of this.flags.entries()) {
      const k = this.is('give') ? spring(sat((t - .8 - i * .09) / .5)) : 1, first = over && places[f.id] === 1; if (this.is('give') && this.once(.8 + i * .09)) S.pop(); const passed = n > f.tip && !this.is('give'); if (passed && !f.passed && this.is('count')) { S.tom(.5); f.tilt = 1; } f.passed = passed; f.tilt *= Math.exp(-dt * 3.2);
      const good = over && (back[f.id] ?? 0) > 0, size = SMALL * k * (first ? 1 + .32 * ease((t - (this.is('stop') ? .9 : -9)) / .5) : 1); f.all.scale.setScalar(size + .001); f.all.rotation.z = Math.sin(this.w * 1.6 + i) * .015 + f.side * Math.sin(this.w * 22) * f.tilt * .13; f.all.position.z = TOWER.z + .25 + (first ? .4 : 0); this.dim(f, over && !good && t > .5 ? .5 : 1); f.line.visible = k > .5;
    }
  }
  /** Builds one ribbon for each guess. Ribbons that are too near push each other up and down, and a line shows the real height. */
  private hang(): void {
    const tips = this.data.tips as Record<string, number>, key = JSON.stringify(tips); if (key === this.flagKey) return; this.flagKey = key; for (const f of this.flags) { f.all.removeFromParent(); f.line.removeFromParent(); } this.flags = [];
    const L = Object.entries(tips).sort((a, b) => a[1] - b[1]); for (const [i, [id, tip]] of L.entries()) { const c = this.v.crew.find(q => q.id === id), side = i % 2 ? 1 : -1, card = buildRibbon(`${c?.name ?? '?'}  ${tip}`, COLORS[c?.color ?? 0] ?? COLORS[0], 3.2), all = put(new THREE.Group(), 0, 0, TOWER.z + .25, this.board3); all.add(card); const line = new THREE.Mesh(new THREE.BoxGeometry(1, .055, .03), lambert({ color: toColor('#fbf0d6') })); this.board3.add(line); this.flags.push({ all, card, line, tip, side, y: 0, passed: false, tilt: 0, id, wide: new THREE.Box3().setFromObject(card).getSize(SIZE).x }); }
  }
  private sort(): void {
    const gap = .92; for (const f of this.flags) f.y = this.highOf(f.tip); for (let k = 0; k < 24; k++) for (const side of [-1, 1]) { const Q = this.flags.filter(f => f.side === side); for (let i = 1; i < Q.length; i++) { const a = Q[i - 1]!, b = Q[i]!, d = b.y - a.y; if (d < gap) { a.y -= (gap - d) / 2; b.y += (gap - d) / 2; } } for (const f of Q) f.y = Math.max(.7, f.y); }
    for (const f of this.flags) { const wide = f.wide * SMALL, x = 1.4, from = TOWER.x + f.side * .5, to = TOWER.x + f.side * x, y = this.highOf(f.tip), d = Math.hypot(to - from, f.y - y); f.all.position.set(TOWER.x + f.side * (x + wide / 2 - .12), f.y, TOWER.z + .25); f.line.position.set((from + to) / 2, (y + f.y) / 2, TOWER.z + .66); f.line.rotation.z = Math.atan2(f.y - y, to - from); f.line.scale.x = d; }
  }
  private dim(f: Flag, k: number): void { f.card.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined; if (m?.map) m.color.setScalar(m.color.r + (k - m.color.r) * .12); }); }
}
const D = new THREE.Object3D(), SIZE = new THREE.Vector3();
