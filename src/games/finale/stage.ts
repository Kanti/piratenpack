// The own ship at sunrise: posters on a rope, a medal for everybody, and at the end the whole theatre of paper.
import * as THREE from 'three';
import { TAU, barrel, form, keepTones, lerp, reseed, rr, sat, sp, type G2, type Point, type Tones } from '../../stage/paintbox.js';
import { Card, drawing, lambert, piece, textureOf, toColor, type Pirate } from '../../stage/cardboard.ts';
import { captainsHat, chinOf } from '../../stage/crew.ts';
import { twin } from '../../stage/deck.ts';
import { DAWN } from '../../stage/harbor.ts';
import { paintIcon } from '../../stage/icons.ts';
import { ease, easeMore, type V3 } from '../../stage/path.ts';
import { buildOpenSea, buildRibbon, buildSky, coinPicture, h1, splashPicture, spring } from '../../stage/reef.ts';
import { AFTERDECK, DECK, buildShip } from '../../stage/ship.ts';
import { ShowStage, type Kit, type Perch, type Place, type Pose } from '../../stage/show-stage.ts';
import type { Mood as Music } from '../../stage/sound.ts';
import { Theatre } from '../../stage/theatre.ts';
import { COLORS } from '../../shared/protocol.ts';
import { paintMedal } from './pictures.ts';
import { HAT, WORTH } from './rules.ts';

const cut = (g: G2, P: readonly (readonly number[])[], c: Tones, ink = 5) => form(g, sp(P as readonly Point[]), { c, ink, n: 14 });
const box = (x: number, y: number, w: number, h: number): Point[] => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];
const PAPER: Tones = ['#fffdf2', '#fbf0d6', '#d9c49c'], GOLD: Tones = ['#ffe28a', '#ffd670', '#b07838'], GLASS: Tones = keepTones('#a8e0b8', '#5ab890', '#1f6a60'), WOOD: Tones = ['#dcae80', '#b98258', '#7e4732'];
/** The ship, the figures on it, the rope with the posters, and how many coins fall on them */
const SHIP = 1.05, SIZE = .86, ROPE = { y: 9.5, z: 2.9 }, SHOWER = 130;
const put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number, into: THREE.Object3D, size = 1): T => { m.position.set(x, y, z); m.scale.setScalar(size); into.add(m); return m; };

interface Poster { all: THREE.Group; face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial>; frame: Card; ink: CanvasRenderingContext2D; number: THREE.Texture; shown: number; of: Pirate | null }
interface Pin { card: Card; on: Pirate | null }

/** Torn paper with a nail at the top */
const sheet = (name: string) => (g: G2): void => {
  reseed(name.length + 3); const P: Point[] = []; for (let i = 0; i <= 8; i++) P.push([-120 + i * 30, -170 + rr(-3, 3), 1]); for (let i = 0; i <= 10; i++) P.push([120 + rr(-4, 4), -160 + i * 33, 1]); for (let i = 0; i <= 8; i++) P.push([120 - i * 30, 172 + rr(-7, 7), 1]); for (let i = 0; i <= 10; i++) P.push([-120 + rr(-4, 4), 170 - i * 33, 1]); cut(g, P, PAPER, 5);
  g.fillStyle = '#1b1836'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 50px "Londrina Solid"'; g.fillText('GESUCHT', 0, -134); g.fillStyle = 'rgba(176,120,56,.20)'; g.fillRect(-92, -104, 184, 156); g.fillStyle = '#1b1836'; g.font = '400 40px "Londrina Solid"'; const w = g.measureText(name).width; if (w > 208) g.font = `400 ${Math.floor(40 * 208 / w)}px "Londrina Solid"`; g.fillText(name, 0, 78);
};
const gull = (g: G2): void => { cut(g, [[-120, -34, 1], [-70, -52], [-18, -14], [0, -20], [18, -14], [70, -52], [120, -34, 1], [66, -22], [26, 16], [0, 30], [-26, 16], [-66, -22]], ['#fffdf2', '#fbf0d6', '#a9b4d0'], 5); cut(g, [[-9, 22], [0, 46, 1], [9, 22]], ['#ffd670', '#f6a54e', '#d8703c'], 3); };
/** Lines that nobody can read */
const letter = (g: G2): void => {
  reseed(21); const P: Point[] = []; for (let i = 0; i <= 9; i++) P.push([-120 + i * 27, -150 + rr(-6, 6), 1]); for (let i = 0; i <= 9; i++) P.push([122 + rr(-6, 6), -140 + i * 31, 1]); for (let i = 0; i <= 9; i++) P.push([120 - i * 27, 150 + rr(-9, 9), 1]); for (let i = 0; i <= 9; i++) P.push([-122 + rr(-6, 6), 140 - i * 31, 1]); cut(g, P, ['#fff5dc', '#f3dfb4', '#b98a5c'], 5);
  g.strokeStyle = '#3a2150'; g.lineCap = 'round'; for (let r = 0; r < 6; r++) { g.lineWidth = 6; g.beginPath(); let x = -92; const y = -102 + r * 33; g.moveTo(x, y); while (x < (r === 5 ? 10 : 88)) { const w = rr(9, 17); g.bezierCurveTo(x + w * .2, y - rr(12, 24), x + w * .9, y - rr(10, 22), x + w * .8, y + rr(-3, 9)); x += w + (rr(0, 1) < .22 ? 13 : 0); g.moveTo(x, y + rr(-2, 2)); } g.stroke(); }
  g.lineWidth = 9; g.beginPath(); g.moveTo(6, 104); g.bezierCurveTo(30, 60, 58, 70, 40, 108); g.bezierCurveTo(28, 134, 86, 124, 98, 88); g.stroke();
};
const sign = (words: string, price: string, old = false) => (g: G2): void => { for (const x of [-120, 120]) { g.strokeStyle = '#7e4732'; g.lineWidth = 9; g.beginPath(); g.moveTo(x, -70); g.lineTo(x * .9, -140); g.stroke(); } cut(g, [[-186, -76, 1], [182, -82, 1], [188, 76, 1], [-180, 82, 1]], WOOD, 6); cut(g, [[-166, -60, 1], [164, -64, 1], [168, 58, 1], [-162, 62, 1]], PAPER, 3); g.fillStyle = '#1b1836'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 50px "Londrina Solid"'; g.fillText(words, 0, -26); g.fillStyle = '#d8503c'; g.font = '400 56px "Londrina Solid"'; g.fillText(price, 0, 28); if (old) { g.strokeStyle = '#d8503c'; g.lineWidth = 9; g.beginPath(); g.moveTo(-120, 40); g.lineTo(120, 16); g.stroke(); } };
const bottle = (g: G2): void => { cut(g, [[-34, 70, 1], [34, 70, 1], [36, -16], [14, -48], [14, -86, 1], [-14, -86, 1], [-14, -48], [-36, -16]], GLASS, 6); cut(g, box(-20, -12, 40, 66), ['#fff5dc', '#f3dfb4', '#b98a5c'], 3); g.fillStyle = '#d8503c'; g.fillRect(-20, 14, 40, 9); cut(g, box(-16, -104, 32, 24), WOOD, 4); };

export class FinaleStage extends ShowStage {
  private outside = new THREE.Group(); private sea = buildOpenSea(DAWN); private skyModel = buildSky(DAWN); private ship = buildShip(); private theatre = new Theatre(); private rope = new THREE.Group(); private posters = new Map<string, Poster>(); private pins = new Map<string, Pin>(); private names = new Map<string, Card>(); private hat: Card; private gulls: Card[]; private signs: Card[]; private tub: Card; private oar: Card; private flask: Card; private note: Card; private splashes: { m: THREE.Object3D; from: number; size: number }[] = []; private shower: THREE.InstancedMesh; private worn: Pirate | null = null; private count = 0; private sees: number; private coin = coinPicture(); private thing = new THREE.Group();
  constructor(kit: Kit) {
    super(kit); const sc = this.scene; this.sees = this.cam.far; sc.fog = new THREE.Fog(toColor('#f0c090'), 70, 210); this.sky = toColor('#8c7ca0'); this.sunFrom.set(-9, 22, 26); this.amb.color.set('#fff2e4'); this.amb.groundColor.set('#8a8aa0'); this.amb.intensity = 2.0; this.sun.color.set('#ffe8c0'); this.sun.intensity = 2.1;
    sc.add(this.outside, this.ship); this.outside.add(this.sea, this.skyModel); this.skyModel.position.y = -4; this.skyModel.scale.set(1.25, 1.25, 1); this.ship.scale.setScalar(SHIP); for (const m of this.ship.frontShrouds) m.visible = false; put(this.theatre, 0, 0, 0, sc).visible = false;
    put(this.rope, 0, 0, 0, sc).visible = false; this.hat = put(piece(260, 170, 118, 140, g => captainsHat(g, 0, 36, 44, 52), { d: .1, k: 1.7, glow: .1 }), 0, 0, 0, sc, SIZE); this.hat.visible = false; this.gulls = [0, 1, 2].map(i => put(piece(260, 120, 130, 66, gull, { d: .08, k: 1.2, glow: .1 }), 0, 0, 0, sc, 1.1 - i * .12));
    this.signs = [sign('ZU VERKAUFEN', '100 Dublonen'), sign('ZU VERKAUFEN', '3 Dublonen'), sign('ZU VERKAUFEN', 'Geschenkt!')].map(p => { const m = put(piece(400, 250, 200, 150, p, { d: .1, k: 1.7 }), 0, 0, 0, sc, 1.15); m.visible = false; return m; });
    this.add('ironTooth', 'ironTooth', 1.75); this.tub = put(piece(320, 300, 160, 280, g => { reseed(4); barrel(g, 0, 0, 236, 250); }, { d: .5, n: 4 }), 0, 0, 0, sc, 1.05); this.oar = put(piece(60, 420, 30, 210, g => { cut(g, box(-8, -190, 16, 280), WOOD, 5); cut(g, [[-9, 74], [-23, 110], [-19, 184], [19, 184], [23, 110], [9, 74]], WOOD, 5); }, { d: .1 }), 0, 0, 0, sc, 1.1); this.flask = put(piece(110, 220, 55, 120, bottle, { d: .16, k: 1.8, glow: .12 }), 0, 0, 0, sc); this.note = put(piece(290, 340, 145, 170, letter, { d: .04, k: 1.6, glow: .12 }), 0, 0, 0, sc); this.note.visible = false;
    { const c = piece(300, 260, 150, 236, () => { }, { d: .04, n: 1 }); c.show(textureOf(splashPicture())); this.splashes = Array.from({ length: 9 }, () => { const m = twin(c); m.visible = false; sc.add(m); return { m, from: -9, size: 1 }; }); }
    const face = lambert({ map: textureOf(coinPicture()), emissive: toColor('#ffd670'), emissiveIntensity: .25 }); this.shower = new THREE.InstancedMesh(new THREE.CylinderGeometry(.21, .21, .05, 18), [lambert({ color: toColor('#b07838') }), face, face], SHOWER); this.shower.frustumCulled = false; this.shower.castShadow = true; this.shower.count = 0; sc.add(this.shower);
    for (const m of this.gulls) this.theatre.hang(m, .3); sc.add(this.thing); this.theatre.hang(this.thing, 0);
  }

  // ---------------------------------------------------------------- Camera and places
  private get king(): string { return typeof this.data.king === 'string' ? this.data.king : ''; }
  private get who(): string { return typeof this.data.who === 'string' ? this.data.who : ''; }
  /** Where this one stands. It stays the same for the whole beat, although the ship moves, so the camera does not start again and again. */
  private spot(id: string): V3 { if (this.spots.beat !== this.beat) this.spots = { beat: this.beat, at: new Map() }; const old = this.spots.at.get(id), a = this.actor(id); if (old) return old; if (!a || Number.isNaN(a.at.x)) return [0, 2.2, 1.6]; const at: V3 = [a.at.x, a.at.y > 3.2 ? 3.8 : 2.2, a.at.z]; this.spots.at.set(id, at); return at; }
  private spots = { beat: '', at: new Map<string, V3>() };
  private get shows(): boolean { return this.is('stage', 'bow'); }
  protected camera(beat: string): Pose {
    const n = this.v.crew.length, close = (id: string, o: Partial<Pose> = {}): Pose => { const [x, y, z] = this.spot(id); return { p: [x + .7, y + 2.3, z + 7.5], b: [x + .55, y + 1.72, z], move: 1.15, push: .05, ...o }; };
    if (beat === '' || beat === 'dawn') return { p: [-3.4, 5.6, 21], b: [.8, 5.2, 0], move: 0, push: .24, range: 16 }; if (this.is('posters', 'worth')) { const d = n > 5 ? 15.4 : n > 4 ? 13.4 : 11.4; return { p: [.4, 7.7, ROPE.z + d], b: [.4, 7.0, ROPE.z], move: 1.9, push: .03, range: 6 }; }
    if (beat === 'king') { const P = this.posters.get(this.king)?.all.position, x = P ? Math.round(P.x * 10) / 10 : 0; return this.t < 1.5 ? { p: [x, 7.9, ROPE.z + 6.4], b: [x, 7.6, ROPE.z], move: .9, push: .04 } : close(this.king, { move: 1.0 }); } if (beat === 'crown') return close(this.king); if (beat === 'medal') return close(this.who, { move: n > 7 ? .95 : 1.15 });
    if (this.is('craft', 'typical')) return { p: [6.6, 5.9, 9.6], b: [6.2, 5.2, 1.2], move: 1.2, push: .06 }; if (beat === 'future') return { p: [.4, 5.2, 21.5], b: [.4, 7.2, 0], move: 1.8, push: .03, range: 16 }; if (this.is('sink', 'float')) return { p: [.4, 5.0, 22], b: [.4, 4.6, 0], move: 1.4, push: .03, range: 16 }; if (beat === 'sail') return { p: [-1.5, 4.2, 21], b: [.8, 5.6, 0], move: 1.6, push: .06, range: 16 }; if (this.is('sell', 'sold')) return { p: [1.6, 3.2, 12.6], b: [1.4, 2.6, 2], move: 1.4, push: .04, range: 6 };
    if (beat === 'rival') return { p: [8.6, 3.0, 8.2], b: [15.6, 2.3, -8], move: 1.9, push: .06, range: 12 }; if (beat === 'wave') return { p: [-1.6, 5.4, 19.5], b: [6.4, 3.9, 0], move: 1.7, push: .04, range: 16 }; if (beat === 'bottle') return { p: [.6, 3.0, 12.8], b: [.4, 1.5, 3], move: 1.6, push: .05, range: 6 };
    if (this.is('letter', 'shock', 'pack')) { const [x, y, z] = this.spot(this.king); return { p: [x + 1.1, y + 2.0, z + (beat === 'shock' ? 6.2 : 7.6)], b: [x + 1.0, y + 1.75, z], move: beat === 'shock' ? .5 : 1.3, push: .05, range: 4 }; }
    return { p: [0, 6.6, beat === 'bow' ? 68 : 67], b: [0, 5.0, 0], move: beat === 'bow' ? 2 : 8.5, push: 0, range: 60, focus: 60 };
  }
  /** In a small crew all stand on the main deck. In a large one three go up to the afterdeck. */
  protected place(i: number, n: number, id: string): Place {
    const up = n > 6 ? 3 : 0, m = n - up, k = i - up, step = Math.min(1.5, 6.9 / Math.max(1, m - 1)), x = i < up ? -6.05 + i * 1.3 : 2.45 + (k - (m - 1) / 2) * step, P = this.ship.localToWorld(AT.set(x, i < up ? AFTERDECK : DECK, i < up ? 1.3 : x > 5 ? .95 : 1.5)), hero = (this.is('medal') && id === this.who && this.t > .3) || (this.is('crown') && id === this.king) || (this.is('king') && this.t > 1.5 && id === this.king);
    const w = this.w, claps = Math.sin(w * 5 + i * 2) > .1, wave = Math.sin(w * 2.6 + i * 1.7) > .1, right = this.is('rival', 'wave'), bow = this.is('bow') ? Math.sin(sat((this.t - .5) / 1.8) * Math.PI) * .55 : 0;
    return { x: P.x, y: P.y + (hero ? .5 : 0), z: P.z + (hero ? .25 : 0), jump: true, size: SIZE, turn: right ? 1 : this.is('letter', 'shock', 'pack') || this.is('medal', 'crown') ? (this.is('medal', 'crown') && !hero ? (P.x < this.spot(this.is('medal') ? this.who : this.king)[0] ? 1 : -1) : id === this.king ? 1 : P.x < this.spot(this.king)[0] ? 1 : -1) : i % 2 ? -1 : 1, cheer: this.is('dawn', 'crown', 'sail', 'wave', 'stage') && (this.is('wave') ? wave : claps), tilt: bow, lean: this.ship.rotation.z };
  }
  protected perch(): Perch {
    const at = (x: number, y: number, z: number): V3 => { const P = this.ship.localToWorld(AT.set(x, y, z)); return [P.x, P.y, P.z]; };
    if (this.is('medal', 'crown') || (this.is('king') && this.t > 1.5)) { const [x, y, z] = this.spot(this.is('medal') ? this.who : this.king); return { at: [x + 2.0, y + 2.35, z + .4], turn: -1, fly: true, size: 1.0 }; } if (this.is('letter', 'shock', 'pack')) { const [x, y, z] = this.spot(this.king), up = this.is('shock') ? .4 + Math.abs(Math.sin(this.t * 7)) * .2 : 0; return { at: [x + 3.1, y + 1.15 + up, z + .5], turn: -1, fly: true, size: 1.3 }; }
    if (this.is('craft', 'typical')) return { at: at(5.2, 4.5, 1.7), turn: 1, size: 1.35, fly: true }; if (this.is('sell', 'sold')) return { at: [5.3, 1.5, 4.0], turn: -1, fly: true, size: 1.15 }; if (this.is('bottle')) return { at: [4.0, 1.0, 5], turn: -1, fly: true, size: 1.05 }; if (this.is('rival')) return { at: at(8.2, 4.5, .9), turn: 1, size: 1.3 }; if (this.is('posters', 'worth', 'king') && this.v.crew.length < 7) return { at: at(-5.3, 4.2, 1.9), turn: 1, size: 1.4 };
    if (this.shows) return { at: [9.2, 9.2, 3], turn: -1, fly: true, size: 1.9 }; return { at: at(7.3, 4.05, .7), turn: -1, size: 1.4 };
  }
  protected music(): Music { return { speed: this.shows ? 13 : 9, race: this.is('stage', 'sail'), ending: -1, storm: 0, film: !this.is('stage', 'sail'), scene: this.is('future', 'letter', 'shock', 'pack', 'bottle') ? 'quiet' : undefined, wood: .5 }; }

  protected play(dt: number): void {
    const w = this.w, t = this.t, S = this.sound; void dt; this.sea.move(w, this.shows ? 3 : 10); this.skyModel.clouds.forEach((m, i) => { m.position.x = (i ? 24 : -18) + Math.sin(w * (i ? .012 : .009) + i) * 14; }); if (this.is('dawn') && this.once(.1)) S.win();
    // The ship. It can sink a little, but not more.
    { const M = this.ship, down = this.is('sink') ? ease(t / 4.4) : this.is('float') ? 1 - spring(sat(t / 1.9)) : 0, runs = this.is('sail') ? ease(t / 1.2) : 0; M.wear(this.v.ship, this.v.show.patched); M.wave(w * (1 + runs * .3)); M.position.set(runs * Math.sin(t * .9) * .5, .16 + Math.sin(w * 1.1) * .07 * (1 + runs * 2) - down * 1.55, 0); M.rotation.set(0, .05, Math.sin(w * .75) * .012 * (1 + runs * 2.4) - down * .17); M.sails.forEach((s, i) => { s.scale.x = 1 + runs * (.03 + Math.sin(w * 3 + i) * .02); }); M.updateMatrixWorld(true);
      if (this.is('sink')) { if (this.once(.1)) S.creak(1); if (this.once(1.6)) S.creak(1.2); for (let i = 0; i < 8; i++) if (this.once(.5 + i * .45)) { this.splash(3 + h1(i + 2) * 6, 3.0, .5 + h1(i) * .4); S.splash(.3); } } if (this.is('float') && this.once(.12)) { S.splash(1.2); S.boom(.4); this.shake(.7); for (let i = 0; i < 6; i++) this.splash(-6 + i * 2.8, 3.2, 1.3); } if (this.is('sail')) { if (this.once(.1)) { S.whoosh(); S.boom(.4); } for (let i = 0; i < 6; i++) if (this.once(.5 + i * .9)) { this.splash(9.4, 1.6, 1.2); S.splash(.3); } } }
    this.movePosters(); this.moveHat(); this.movePins(); this.sellIt(); this.moveRival(); this.moveBottle(); this.moveTheatre();
    this.gulls.forEach((m, i) => { const a = w * (.22 + i * .05) + i * 2.1; m.position.set(Math.sin(a) * 9 + i * 3 - 3, 12.4 + i * 1.1 + Math.sin(w * .9 + i) * .5, -4 + i * 2.6); m.rotation.set(0, 0, Math.sin(w * 1.3 + i * 2) * .12); m.inner.scale.set(Math.cos(a) > 0 ? 1 : -1, 1 + Math.sin(w * 5 + i * 2) * .16, 1); });
    for (const q of this.splashes) { const k = (w - q.from) / .7; q.m.visible = k > 0 && k < 1; if (q.m.visible) q.m.scale.setScalar(q.size * (.5 + ease(k * 2.4) * .5) * (k > .6 ? 1 - (k - .6) * 1.6 : 1)); }
  }
  private splash(x: number, z: number, size: number): void { const q = this.splashes[this.count++ % this.splashes.length]!; q.m.position.set(x, .05, z); q.from = this.w; q.size = size; }

  // ---------------------------------------------------------------- The posters: the gold of each one is the reward
  private poster(id: string, name: string): Poster {
    const all = new THREE.Group(), frame = put(piece(290, 400, 145, 200, g => { cut(g, box(-138, -188, 276, 376), GOLD, 7); }, { d: .06, n: 1, glow: .2 }), 0, 0, -.06, all); frame.visible = false; put(piece(260, 370, 130, 185, sheet(name), { d: .04, n: 2, k: 1.5, glow: .16 }), 0, 0, 0, all);
    const g = new THREE.PlaneGeometry(1.8, 1.55); const face = put(new THREE.Mesh(g, lambert({ alphaTest: .5, emissive: 0xffffff, emissiveIntensity: .12 })), 0, .26, .03, all); face.visible = false;
    const c = document.createElement('canvas'); c.width = 320; c.height = 84; const ink = c.getContext('2d')!, number = textureOf(c); put(new THREE.Mesh(new THREE.PlaneGeometry(2.1, .55), new THREE.MeshBasicMaterial({ map: number, transparent: true, depthWrite: false })), 0, -1.3, .04, all); this.rope.add(all); void id; return { all, face, frame, ink, number, shown: -1, of: null };
  }
  private movePosters(): void {
    const t = this.t, crew = this.v.crew, n = crew.length, S = this.sound, k = this.is('king') ? 1 - ease((t - 1.5) / .9) : this.is('posters', 'worth') ? 1 : 0; this.rope.visible = k > .001; const worth = this.data.worth as Record<string, number> | undefined; if (!worth) return;
    // One new poster in each picture, before the camera goes up
    if (this.is('', 'dawn', 'posters')) { const c = crew.find(q => !this.posters.has(q.id)); if (c) { this.posters.set(c.id, this.poster(c.id, c.name)); if (this.posters.size === 1) { const P = Array.from({ length: 13 }, (_, i) => { const x = -10 + i * 20 / 12; return new THREE.Vector3(x, ROPE.y - .35 + (x / 10) ** 2 * .5, ROPE.z - .08); }); const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 40, .045, 6), lambert({ color: toColor('#dcae80') })); line.castShadow = true; this.rope.add(line); } } }
    this.rope.position.y = (1 - k) * 7; const gap = Math.min(2.75, 16.6 / n), size = Math.min(1, gap / 2.55), list = crew.filter(c => this.posters.has(c.id)), fills = this.is('worth') ? sat((t - .2) / WORTH) : this.is('king') ? 1 : 0;
    list.forEach((c, i) => {
      const q = this.posters.get(c.id)!, x = .4 + (i - (n - 1) / 2) * gap, on = this.is('posters') ? spring(sat((t - .5 - i * .09) / .8)) : 1, king = c.id === this.king, a = this.actor(c.id); if (this.is('posters') && this.once(.6 + i * .09)) S.pop();
      const best = king && !this.is('posters', 'worth') ? this.is('king') ? spring(sat((t - .15) / .7)) : 1 : 0; q.all.position.set(x, ROPE.y - .4 + (x / 10) ** 2 * .5 - 1.75 * size, ROPE.z + best * .5); q.all.scale.setScalar(size * Math.max(.001, on) * (1 + best * .12)); q.all.rotation.z = Math.sin(this.w * 1.2 + i * 1.7) * .025 * (1 - best); q.frame.visible = best > .3; if (king && this.is('king') && this.once(.2)) { S.win(); S.boom(.4); }
      if (a && q.of !== a.pirate) { q.of = a.pirate; const m = q.face.material, U = q.face.geometry.attributes.uv as THREE.BufferAttribute, low = 1 - (3.12 - chinOf(a.pirate.id)) / 3.3 - .07; m.map = m.emissiveMap = a.pirate.G.map; m.needsUpdate = true; q.face.visible = true; for (let k = 0; k < 4; k++) U.setXY(k, k % 2 ? .82 : .18, low + (k < 2 ? .56 : 0)); U.needsUpdate = true; }
      const now = Math.round((worth[c.id] ?? 0) * (1 - (1 - fills) ** 2)); if (now !== q.shown && (fills === 1 || q.shown < 0 || Math.floor(this.w * 14) !== Math.floor((this.w - .017) * 14))) { q.shown = now; const g = q.ink; g.clearRect(0, 0, 320, 84); g.fillStyle = '#c4452e'; g.font = '400 66px "Londrina Solid"'; g.textAlign = 'center'; g.textBaseline = 'middle'; const text = fills ? `${now}` : '?', half = g.measureText(text).width / 2; g.fillText(text, fills ? 188 : 160, 44); if (fills) g.drawImage(this.coin, 188 - half - 66, 13, 56, 56); q.number.needsUpdate = true; }
    });
    // Gold falls past them.
    let m = 0; if (this.is('worth')) { const wide = Math.max(3, n * gap); for (let i = 0; i < SHOWER; i++) { const u = (t - h1(i + 9) * (WORTH - .4)) / 1.25; if (u <= 0 || u >= 1) continue; D.position.set(.4 + (h1(i * 3.3) - .5) * wide, 12.6 - u * u * 11, ROPE.z + .5 + h1(i * 7.1) * 1.1); D.rotation.set(t * 7 + i, i, t * 5 + i * 2); D.scale.setScalar(1); D.updateMatrix(); this.shower.setMatrixAt(m++, D.matrix); } for (let i = 0; i < 26; i++) if (this.once(.25 + i * .16)) S.coin(i); } this.shower.count = m; this.shower.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- The hat and the medals
  private moveHat(): void {
    const H = this.hat, a = this.actor(this.king), t = this.t; H.visible = false; if (!a || !this.is('king', 'crown')) return; const G = a.pirate.G, land = G.position.y + 2.42 * SIZE, u = this.is('king') ? (t - HAT + 1.0) / 1.0 : 1 + t; if (this.is('king') && this.once(HAT - .06)) { this.sound.step(1.4); this.sound.win(); this.worn = a.pirate; this.jump(a.id); this.shake(.25); }
    if (u <= 0 || (this.is('crown') && (a.pirate !== this.worn || t > 4))) return; H.visible = true; H.position.set(G.position.x + .05, u < 1 ? lerp(land + 6, land, u * u) : land, G.position.z + .12); H.rotation.set(0, G.rotation.y, u < 1 ? (1 - u) * 2.2 : 0);
  }
  private pin(id: string): Pin | undefined {
    const old = this.pins.get(id); if (old) return old; const a = (this.data.awards as Record<string, { title: string; icon: string }> | undefined)?.[id], c = this.v.crew.find(q => q.id === id); if (!a || !c) return; const color = COLORS[c.color % COLORS.length]!, king = a.icon === 'crown';
    const card = piece(230, 310, 115, 118, g => paintMedal(g, color, q => paintIcon(q, a.icon), king), { d: .03, n: 1, k: 1.3, glow: .12 }); card.scale.setScalar(.34); card.visible = false; this.scene.add(card); const p = { card, on: null }; this.pins.set(id, p); const name = put(buildRibbon(a.title, color, 4.4), 0, 0, 0, this.scene, 1); name.visible = false; this.names.set(id, name); return p;
  }
  /** Krakeel brings it, and then it stays on the shirt until the end. */
  private movePins(): void {
    const t = this.t, given = this.data.given as string[] ?? [], P = this.parrot.G.position; if (this.is('', 'dawn')) { const c = this.v.crew.find(q => !this.pins.has(q.id)); if (c && this.posters.size === this.v.crew.length) this.pin(c.id); }
    for (const N of this.names.values()) N.visible = false;
    for (const [id, a] of this.actors) {
      const crowned = id === this.king && this.is('crown') && this.v.crew.length > 1, mine = (this.is('medal') && id === this.who) || crowned, has = given.includes(id) || (id === this.king && !this.is('', 'dawn', 'posters', 'worth', 'king') && this.v.crew.length > 1); if (!mine && !has) continue; const q = this.pin(id); if (!q) continue; const G = a.pirate.G, from = crowned ? .5 : this.v.crew.length > 6 ? .55 : .8, k = mine ? sat((t - from) / .5) : 1; q.card.visible = true;
      if (k < 1) { if (q.card.parent !== this.scene) this.scene.add(q.card); q.on = null; const e = easeMore(k), chest = [G.position.x + .02, G.position.y + CHEST * SIZE, G.position.z + .2] as const; q.card.position.set(lerp(P.x - .5, chest[0], e), lerp(P.y - .35, chest[1], e) + Math.sin(e * Math.PI) * .3, lerp(P.z + .35, chest[2], e)); q.card.rotation.set(0, 0, Math.sin(this.w * 6) * .2 * (1 - e)); q.card.scale.setScalar(lerp(.42, PIN, e)); }
      else if (q.on !== a.pirate) { if (q.on === null && mine) { this.sound.pop(); this.sound.coin(this.count++); this.jump(id); } q.on = a.pirate; G.add(q.card); q.card.position.set(.02, CHEST, .07); q.card.rotation.set(0, 0, -.06); q.card.scale.setScalar(PIN / SIZE); }
      // Its title hangs on the side of the ship, under the feet.
      const N = this.names.get(id)!, show = mine ? spring(sat((t - from - .35) / .6)) : 0; N.visible = show > .01; if (N.visible) { const [x, y, z] = this.spot(id); N.position.set(x + .1, y + .18, Math.max(z + .9, 2.75)); N.scale.setScalar(.82 * show); this.turnTo(N, .2); }
    }
  }

  // ---------------------------------------------------------------- What happens to the ship, and who comes by
  private sellIt(): void {
    const t = this.t, S = this.sound, sold = this.is('sold'), step = this.is('sell') ? 0 : sold ? (t < 1.1 ? 0 : t < 2.2 ? 1 : 2) : -1; if (this.is('sell') && this.once(1.6)) { S.step(1.5); S.tom(); this.shake(.3); } if (sold) for (const m of [1.1, 2.2]) if (this.once(m)) { S.pop(); S.step(1); }
    this.signs.forEach((m, i) => { m.visible = i === step && (!this.is('sell') || t > 1); if (!m.visible) return; const k = this.is('sell') ? ease((t - 1) / .6) : 1, since = sold ? t - [0, 1.1, 2.2][i]! : t - 1.6, P = this.ship.localToWorld(AT.set(1.1, 1.75, 2.75)); m.position.set(P.x, P.y + (1 - k) * 3, P.z + (1 - k) * 2); m.rotation.set(0, 0, Math.sin(Math.max(0, since) * 8) * .16 * Math.exp(-Math.max(0, since) * 2.2) - .03); });
  }
  private moveRival(): void {
    const on = this.is('rival', 'wave', 'bottle') || this.shows, t = this.t, w = this.w, x = this.shows ? 14.2 : this.is('rival') ? 19.5 - Math.min(4.4, t * .9) : this.is('wave') ? 15.1 + Math.min(5, t * 1.3) : 20, z = this.shows ? -3 : -8, y = Math.sin(w * 1.4) * .16, stroke = Math.sin(w * 3.2); this.tub.visible = this.oar.visible = on; if (!on) { this.hide('ironTooth'); return; }
    this.speaker('ironTooth', [x, y + .35, z - .3], { turn: -1, furious: !this.speaks('ironTooth') || this.data.ironTooth !== 'save', lean: stroke * .05 }); this.tub.position.set(x, y - .95, z); this.tub.rotation.z = stroke * .05; this.turnTo(this.tub, .3); this.oar.position.set(x - 1.5, y + 1.5 + Math.cos(w * 3.2) * .2, z + .5); this.oar.rotation.z = -.5 + stroke * .4; if (this.is('rival', 'wave') && Math.floor(w * 3.2 / TAU) !== Math.floor((w - .017) * 3.2 / TAU)) { this.sound.splash(.25); this.splash(x - 2.4, z + .6, .5); }
  }
  /** It comes with the waves, knocks at the ship, and jumps into the hands of the captain. */
  private moveBottle(): void {
    const t = this.t, B = this.flask, N = this.note, S = this.sound, w = this.w; B.visible = N.visible = false; if (this.is('bottle')) { const k = ease(t / 1.9), bump = Math.max(0, t - 1.9); B.visible = true; B.position.set(lerp(-5.4, .7, k) - Math.sin(Math.min(1, bump * 1.6) * Math.PI) * .35, .28 + Math.sin(w * 2.1) * .14, 4.6); B.rotation.set(0, 0, -1.0 + Math.sin(w * 1.7) * .22); B.scale.setScalar(1.05); if (this.once(1.9)) { S.step(1.2); S.tom(.5); this.splash(.9, 4.4, .4); } }
    if (!this.is('letter', 'shock', 'pack')) return; const [x, y, z] = this.spot(this.king), to = [x + 1.55, y + 1.65, z + .6] as const; if (this.is('letter') && t < 1.05) { const k = ease(t / .95); B.visible = true; B.position.set(lerp(.7, to[0], k), lerp(.3, to[1], k) + Math.sin(k * Math.PI) * 2.2, lerp(4.6, to[2], k)); B.rotation.set(0, 0, -1 + k * 7.3); B.scale.setScalar(.9); if (this.once(.05)) { S.whoosh(); S.splash(.4); } if (this.once(1.0)) { S.pop(); S.crash(.2); } return; }
    // At the end Krakeel rolls it up.
    const open = this.is('letter') ? spring(sat((t - 1.0) / .8)) : this.is('pack') ? 1 - ease((t - .2) / .5) : 1; N.visible = open > .02; N.position.set(to[0], to[1] + .4 + Math.sin(w * 1.8) * .04, to[2]); N.scale.set(.78, .78 * Math.max(.02, open), .78); N.rotation.set(0, 0, .05 + (this.is('shock') ? Math.sin(w * 24) * .03 * Math.exp(-t * .8) : Math.sin(w * 1.3) * .02)); if (this.is('shock') && this.once(.02)) { S.thunder(); this.shake(.6); } if (this.is('pack') && this.once(.25)) S.whoosh();
  }
  private moveTheatre(): void {
    const T = this.theatre, t = this.t, on = this.shows; T.visible = on; this.cam.far = on ? 340 : this.sees; const F = this.scene.fog as THREE.Fog, far = Math.max(0, this.cam.position.z - 24); F.near = 70 + far; F.far = 210 + far; if (!on) return;
    { const P = this.parrot.G.position; this.thing.position.set(P.x, P.y + 1.2, P.z - .1); } T.move(this.w); const k = this.is('bow') ? easeMore((t - 4.6) / 3.4) : 0; T.close(k); if (this.is('bow')) { if (this.once(4.7)) this.sound.whoosh(); if (this.once(7.9)) this.sound.boom(.4); for (let i = 0; i < 3; i++) if (this.once(.4 + i * .7)) this.sound.win(); } if (this.is('stage')) for (let i = 0; i < 4; i++) if (this.once(.5 + i * 1.4)) this.sound.creak(.6);
  }
  override dispose(): void { this.cam.far = this.sees; for (const q of this.pins.values()) { q.card.removeFromParent(); this.scene.add(q.card); } super.dispose(); }
}
const AT = new THREE.Vector3(), D = new THREE.Object3D(), CHEST = 1.12, PIN = .3;
