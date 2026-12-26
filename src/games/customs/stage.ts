// The customs in the harbour of the navy: a stone quay, desks with a cap behind them, and three crates in front of each one who has nothing to hide.
import * as THREE from 'three';
import { INK, TAU, beam, ell, form, lerp, reseed, rr, sat, sp, type G2, type Point, type Tones } from '../../stage/paintbox.js';
import { drawing, lambert, piece, textureOf, toColor, type Card } from '../../stage/cardboard.ts';
import { DAWN } from '../../stage/harbor.ts';
import { paintIcon } from '../../stage/icons.ts';
import { ease, easeMore } from '../../stage/path.ts';
import { buildOpenSea, buildSky, h1 } from '../../stage/reef.ts';
import { DECK, buildShip } from '../../stage/ship.ts';
import { ShowStage, type Kit, type Perch, type Place, type Pose } from '../../stage/show-stage.ts';
import type { Mood as Music } from '../../stage/sound.ts';
import type { PlayerInfo } from '../../shared/protocol.ts';
import { CUSTOMS_CAP, withCustomsCap } from '../../shared/outfit.ts';
import { HAT_SIZE, customsCap, seatOf, wearsHat } from '../../stage/crew.ts';
import type { Ware } from './rules.ts';
import './wares.ts';

const cut = (g: G2, P: readonly Point[], c: Tones, ink = 5) => form(g, sp(P), { c, ink, n: 14 });
const box = (x: number, y: number, w: number, h: number): Point[] => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];
const STONE: Tones = ['#c4bcd0', '#9c94b4', '#5a5480'], NAVY: Tones = ['#5a86b8', '#33588e', '#1e2f60'], PAPER: Tones = ['#fffdf2', '#f3dfb4', '#b98a5c'], RED: Tones = ['#ef7a5a', '#d8503c', '#7c2c44'], GOLD: Tones = ['#ffe9a8', '#ffd670', '#b07838'], WOOD: Tones = ['#dcae80', '#b98258', '#7e4732'], DARK: Tones = ['#4a4468', '#2c2140', '#1b1836'];
const SHIP = { x: -17.5, z: -7.2 }, SEA = -1.75;
/** In seconds: when the first cap leaves the hand, how much later the next one comes, how long a cap flies, and how long it waits for the drawing of the figure that wears it */
const LEAVES = .9, LATER = .35, FLIES = .7, PATIENCE = 3.2;
const anchor = (g: G2, x: number, y: number, k: number, c: string): void => { g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = c; g.lineWidth = 11; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(0, -46, 11, 0, TAU); g.moveTo(0, -34); g.lineTo(0, 48); g.moveTo(-24, -20); g.lineTo(24, -20); g.moveTo(-46, 16); g.quadraticCurveTo(-38, 50, 0, 50); g.quadraticCurveTo(38, 50, 46, 16); g.stroke(); g.restore(); };

/** The fortress behind the quay */
const fortress = (g: G2): void => {
  cut(g, [[-1500, 40, 1], [-1480, -330, 1], [1480, -330, 1], [1500, 40, 1]], STONE); for (let x = -1460; x < 1440; x += 118) cut(g, box(x, -396, 70, 70), STONE, 4); reseed(8); g.strokeStyle = 'rgba(90,84,128,.38)'; g.lineWidth = 4; for (let i = 0; i < 90; i++) { const x = rr(-1450, 1400), y = -300 + Math.floor(rr(0, 6)) * 52; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(40, 90), y); g.stroke(); }
  for (const [x, w, h] of [[-900, 270, 640], [860, 300, 700]] as const) { cut(g, [[x - w / 2, 40, 1], [x - w / 2 + 16, -h, 1], [x + w / 2 - 16, -h, 1], [x + w / 2, 40, 1]], STONE); for (let q = -2; q <= 2; q++) cut(g, box(x + q * w * .2 - 20, -h - 60, 40, 62), STONE, 4); cut(g, [[x - 34, -h + 210, 1], [x - 34, -h + 130], [x, -h + 96], [x + 34, -h + 130], [x + 34, -h + 210, 1]], DARK, 4); }
  cut(g, [[-190, 40, 1], [-190, -190], [-110, -280], [110, -280], [190, -190], [190, 40, 1]], ['#7a7298', '#5a5480', '#3a3460']); cut(g, [[-150, 40, 1], [-150, -170], [-86, -244], [86, -244], [150, -170], [150, 40, 1]], WOOD); for (const x of [-90, -30, 30, 90]) { g.fillStyle = 'rgba(74,38,72,.45)'; g.fillRect(x - 3, -238, 6, 278); } for (const y of [-170, -40]) cut(g, box(-150, y, 300, 22), DARK, 4);
  for (const x of [-620, 480]) { cut(g, [[x - 110, -270, 1], [x + 110, -270, 1], [x + 110, -30, 1], [x, 10, 1], [x - 110, -30, 1]], NAVY); anchor(g, x, -146, 1.3, '#ffd670'); }
};
/** No rum, no beards: a board of the navy */
const forbidden = (g: G2): void => { beam(g, 0, 0, 0, -330, 20, WOOD); cut(g, box(-120, -400, 240, 210), PAPER); for (const [n, x] of [['rum', -54], ['beards', 54]] as const) { g.save(); g.translate(x, -296); g.scale(.5, .5); paintIcon(g, n); g.restore(); g.strokeStyle = '#d8503c'; g.lineWidth = 9; g.beginPath(); g.arc(x, -296, 47, 0, TAU); g.moveTo(x - 33, -329); g.lineTo(x + 33, -263); g.stroke(); } };
const desk = (g: G2): void => { cut(g, [[-150, 0, 1], [-138, -170, 1], [138, -170, 1], [150, 0, 1]], NAVY); for (const x of [-92, 92]) cut(g, box(x - 34, -148, 68, 126), ['#46719f', '#2a4a7c', '#1b2a56'], 4); anchor(g, 0, -86, .92, '#ffd670'); cut(g, box(-166, -192, 332, 26), WOOD); };
const dial = (g: G2): void => { cut(g, ell(0, -118, 24, 22), GOLD); cut(g, ell(0, 0, 104, 104), GOLD); cut(g, ell(0, 0, 84, 84), PAPER, 4); g.fillStyle = INK; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = 70; g.beginPath(); g.arc(Math.sin(a) * r, -Math.cos(a) * r, i % 3 ? 4 : 7, 0, TAU); g.fill(); } };
const stamper = (g: G2): void => { cut(g, ell(0, -176, 36, 34), RED); cut(g, [[-18, -150, 1], [18, -150, 1], [28, -60, 1], [-28, -60, 1]], RED); cut(g, box(-66, -64, 132, 36), WOOD); cut(g, box(-70, -30, 140, 26), DARK); };
/** The form with twelve pages. The seal comes with the stamp. */
const form12 = (g: G2, sealed: boolean): void => {
  for (let i = 4; i >= 0; i--) cut(g, box(-150 + i * 6, -400 - i * 7, 300, 390), PAPER, 4); g.fillStyle = '#6a6a88'; reseed(5); for (let y = -350; y < -170; y += 27) g.fillRect(-116, y, rr(140, 232), 9); anchor(g, 92, -340, .42, '#33588e');
  if (sealed) { g.save(); g.translate(26, -104); g.rotate(-.18); g.strokeStyle = '#d8503c'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 76, 0, TAU); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 60, 0, TAU); g.stroke(); anchor(g, 0, 0, .86, '#d8503c'); g.restore(); }
};

export class CustomsStage extends ShowStage {
  private shipModel = buildShip(); private sea = buildOpenSea(DAWN); private skyModel = buildSky(DAWN); private desks: Card[]; private caps: Card[]; private stamps: Card[]; private watch: Card; private pointer: THREE.Mesh; private bodies: THREE.InstancedMesh; private lids: THREE.InstancedMesh; private goods = new Map<string, Card>(); private pages: Card[]; private flags: Card[]; private big: Card; private opened = new Map<string, number>(); private taken = new Map<string, number>(); private done = new Map<string, number>(); private post!: THREE.Group; private block!: THREE.Mesh;
  constructor(kit: Kit) {
    super(kit); const sc = this.scene, put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number, into: THREE.Object3D = sc): T => { m.position.set(x, y, z); into.add(m); return m; }; sc.fog = new THREE.Fog(toColor('#f0c090'), 60, 190); this.sky = toColor('#8c7ca0');
    this.amb.color.set('#fff0e2'); this.amb.groundColor.set('#8a7aa0'); this.amb.intensity = 1.95; this.sun.color.set('#ffe6be'); this.sun.intensity = 2.0; this.sunFrom.set(-9, 24, 24); this.sea.position.y = SEA; this.skyModel.position.y = SEA - 4; sc.add(this.sea, this.skyModel);
    // The quay: large grey stones, and the fortress behind them
    { const stones = textureOf(drawing(1200, 420, g => { reseed(21); for (let y = 0, r = 0; y < 420; y += 70, r++) for (let x = -rr(0, 160); x < 1200;) { const w = rr(120, 230); g.fillStyle = ['#b4acc4', '#a8a0bc', '#bdb5ca', '#a098b4'][Math.floor(rr(0, 4))]!; g.fillRect(x, y, w, 70); g.fillStyle = 'rgba(74,68,104,.42)'; g.fillRect(x + w - 4, y, 4, 70); g.fillRect(x, y + 66, w, 4); x += w; } }, 1)); stones.wrapS = stones.wrapT = THREE.RepeatWrapping; stones.repeat.set(4, 1);
      const side = stones.clone(); side.repeat.set(5, .36); side.needsUpdate = true; const m = put(new THREE.Mesh(new THREE.BoxGeometry(76, 4, 13), [null, null, stones, null, side, null].map(t => lambert(t ? { map: t } : { color: toColor('#8f88a8') }))), 8, -2, -2); m.receiveShadow = true; }
    put(piece(3040, 860, 1520, 800, fortress, { d: .5, k: .6, edge: '#c4bcd0' }), 13, 0, -7.6); this.flags = [[4, 6.5], [21.6, 7.1]].map(([x, y]) => put(piece(300, 420, 20, 400, g => { beam(g, 0, 0, 0, -380, 12, WOOD); cut(g, [[6, -376, 1], [130, -390], [260, -366, 1], [250, -300], [262, -220, 1], [130, -236], [6, -214, 1]], NAVY); anchor(g, 132, -298, 1.05, '#ffd670'); }, { d: .08 }), x!, y!, -8.1));
    put(piece(260, 420, 130, 410, forbidden, { d: .14 }), -8.6, 0, -4.2).rotation.y = .1; { const iron = lambert({ color: toColor('#3a3460') }), post = (x: number, z: number) => { const G = put(new THREE.Group(), x, 0, z); for (const [r, R, h, y] of [[.27, .34, .9, .45], [.46, .40, .26, 1.0]] as const) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, R, h, 16), iron); m.position.y = y; m.castShadow = m.receiveShadow = true; G.add(m); } return G; }; post(-13.6, 3.4); this.post = post(0, 0); this.block = put(new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, 1.5), lambert({ color: toColor('#a8a0bc') })), 0, .75, -1.6); this.block.castShadow = this.block.receiveShadow = true; }
    put(this.shipModel, SHIP.x, SEA + .16, SHIP.z).scale.setScalar(1.12);

    this.desks = [0, 1].map(() => put(piece(360, 220, 180, 204, desk, { d: .7 }), 0, 0, 0)); this.caps = [0, 1].map(() => put(piece(180, 120, 80, 110, g => customsCap(g, 0, 0, ...HAT_SIZE), { d: .1, k: 1.8 }), 0, 0, 0)); this.stamps = [0, 1].map(() => put(piece(170, 230, 85, 214, stamper, { d: .3 }), 0, 0, 0));
    this.watch = put(piece(240, 270, 120, 154, dial, { d: .12, k: 1.6 }), 0, 0, 0); this.pointer = new THREE.Mesh(new THREE.BoxGeometry(.07, .74, .04), lambert({ color: toColor('#d8503c') })); this.pointer.geometry.translate(0, .30, 0); put(this.pointer, 0, 0, .06, this.watch);
    // All crates are one mesh, and all lids are another one.
    const wood = textureOf(drawing(140, 120, g => { cut(g, box(4, 4, 132, 112), WOOD); g.fillStyle = 'rgba(74,38,72,.4)'; for (const y of [40, 78]) g.fillRect(6, y, 128, 4); cut(g, box(4, 4, 18, 112), ['#e8bc8e', '#c89468', '#7e4732'], 4); cut(g, box(118, 4, 18, 112), ['#e8bc8e', '#c89468', '#7e4732'], 4); }, 1.6)), mesh = (h: number) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, h, .9), lambert({ map: wood }), 32); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; sc.add(m); return m; }; this.bodies = mesh(.82); this.lids = mesh(.14);
    this.pages = [false, true].map(q => put(piece(360, 450, 180, 430, g => form12(g, q), { d: .1, k: 1.5 }), 0, 0, 0)); this.big = put(piece(170, 230, 85, 214, stamper, { d: .5, k: 1.8 }), 0, 0, 0); this.add('master', 'master', 1.4);
  }
  private get officers(): string[] { return this.data.officers as string[] ?? []; }
  private get lines(): string[][] { return this.data.lines as string[][] ?? []; }
  private get asks(): boolean { return this.is('cap', 'load', 'bribe', 'check', 'search', 'open', 'seized', 'honest', 'silly', 'through'); }
  private get two(): boolean { return this.officers.length > 1; }
  /** The end of the row in which everybody looks normal */
  private get wide(): number { return (this.v.crew.length - 1) * 2.05 / 2; }
  /** Where the officer number k stands, and the smugglers in the row */
  private deskX(k: number): number { return this.two ? (k ? 9.6 : -9.6) : -5.9; }
  private spot(id: string): { x: number; z: number; officer: number } {
    const o = this.officers.indexOf(id); if (o >= 0) return { x: this.deskX(o), z: -.5, officer: o }; const k = this.lines.findIndex(L => L.includes(id)), L = this.lines[k] ?? [], i = L.indexOf(id), step = 2.55; if (k < 0) return { x: 0, z: -2.6, officer: -1 };
    return this.two ? { x: k ? 7.35 - 1.86 * (L.length - 1 - i) : -7.35 + 1.86 * i, z: 0, officer: -1 } : { x: (L.length < 4 ? -1.8 : -2.7) + i * step, z: 0, officer: -1 };
  }
  protected camera(beat: string): Pose {
    const W = this.wide, long = Number(this.data.long ?? 6), n = this.lines[0]?.length ?? 3, base: Pose = this.two ? { p: [0, 4.3, 20.2], b: [0, 3.15, 0] } : { p: [n < 4 ? -1.1 : .1, 4.4, n < 4 ? 15 : 17.6], b: [n < 4 ? -1.5 : -.3, 2.35, 0] };
    if (beat === 'arrive' || beat === '') return { p: [-7.5, 5.2, 19.5], b: [-6.4, 4.2, -2], push: .09 }; if (beat === 'faces') return { p: [-W - .6, 2.5, 7.6], b: [-W, 2.12, .8], move: 0, fov: 30, push: 0 }; if (beat === 'passes') return { p: [W + .6, 2.5, 7.6], b: [W, 2.12, .8], move: long, fov: 30, push: 0 };
    if (beat === 'doubts') return { p: [W + 1.6, 3.2, 9.6], b: [W + 2.4, 2.6, .5], move: .9 }; if (this.is('search', 'open', 'seized', 'honest', 'silly')) { const a = this.spot(String(this.data.who ?? '')), o = this.is('seized', 'honest') ? .34 : .12, k = this.officers.findIndex((_, q) => this.lines[q]?.includes(String(this.data.who))), x = lerp(a.x, this.deskX(Math.max(0, k)), o); return { p: [x, 3.3, 9.4 + o * 8 + Math.abs(a.x - x) * .8], b: [x, 1.95, .5], move: 1.1, push: .05 }; }
    if (beat === 'stamp') return { p: [-2.8, 4.1, 13.6], b: [-2.7, 4.3, 0], move: 0, push: .03 }; if (beat === 'sail') return { p: [-10.5, 4.8, 15.5], b: [-11.5, 3.9, -4], move: 0, push: .02 }; return { ...base, move: beat === 'cap' ? 0 : 1.4, push: .03 };
  }
  protected place(i: number, n: number, id: string): Place {
    const w = this.w, m = this.v.show.moods[id]; if (this.is('faces', 'passes', 'doubts')) return { x: (i - (n - 1) / 2) * 2.05, z: .8 + (i % 2) * .1, turn: Math.sin(w * .7 + i * 2.3) > 0 ? 1 : -1, jump: this.is('faces') && this.t < .3, lean: Math.sin(w * 1.6 + i * 1.7) * .05 };
    if (this.asks) { const a = this.spot(id), k = this.lines.findIndex(L => L.includes(id)), out = this.is('search', 'open') && this.data.who === id; return { x: a.x, y: a.officer >= 0 ? .95 : 0, z: a.z, turn: a.officer >= 0 ? (a.officer ? -1 : 1) : (k ? 1 : -1), jump: this.is('cap') && this.t < .05, size: this.two ? 1.05 : 1.12, cheer: (this.is('through') && m === 'joy' && Math.sin(w * 3 + i) > -.3) || (this.is('honest') && this.data.who === id), lean: out ? Math.sin(w * 17) * .02 : this.is('check') && a.officer < 0 ? Math.sin(w * 3.1 + i * 2) * .06 : 0 }; }
    if (this.is('sail')) { const S = this.shipModel, P = S.localToWorld(AT.set(-1.6 + (i - (n - 1) / 2) * Math.min(1.5, 7.5 / n), DECK, .55 + (i % 2) * .5)); return { x: P.x, y: P.y, z: P.z, jump: true, turn: -1, size: .84, cheer: Math.sin(w * 2.4 + i * 1.7) > -.2 }; }
    if (this.is('stamp')) return { x: -2.1 + i * Math.min(1.7, 7.4 / n), z: .3 + (i % 2) * .9, turn: -1, jump: true }; const L = Math.min(1.75, 12 / n); return { x: -9.2 + (i - (n - 1) / 2) * L, z: 1.5 + (i % 2) * .9, turn: 1 };
  }
  protected perch(): Perch {
    if (this.is('', 'arrive')) return { at: [-2.9, 3.9, .6], fly: true, turn: 1, size: 1.4 }; if (this.is('faces', 'passes', 'doubts')) return { at: [this.wide + 3.6, 2.6, -2.4], gone: true }; if (this.is('sail')) { const P = this.shipModel.localToWorld(AT.set(2.4, 2.75, 2.35)); return { at: [P.x, P.y, P.z], turn: 1, size: 1.4 }; } if (this.is('stamp')) return { at: [-3.4, 3.3, -1], fly: true, turn: -1, size: 1.3 };
    const P = this.post.position; return { at: [P.x, 1.12, P.z], turn: this.two ? 1 : -1, size: 1.45 };
  }
  /** The cap takes the place of the own hat when it lands on the head. Not even the captain keeps the other one on. */
  protected override wears(c: PlayerInfo): PlayerInfo { const k = this.officers.indexOf(c.id); return this.asks && k >= 0 && (!this.is('cap') || this.t >= this.thrown[k]! + FLIES || this.capped(c)) ? { ...c, outfit: withCustomsCap(c.outfit) } : c; }
  protected override wearsLater(c: PlayerInfo): PlayerInfo { return this.asks && !this.is('through') && this.officers.includes(c.id) ? { ...c, outfit: withCustomsCap(c.outfit) } : c; }
  /** When each cap has left the hand in this beat */
  private thrown: number[] = [];
  /** The figure of this one has the cap on now. */
  private capped(c: PlayerInfo): boolean { return wearsHat(this.actor(c.id)?.pirate.id ?? '', CUSTOMS_CAP); }
  protected music(): Music { const left = this.left; return { speed: 9, race: false, ending: -1, storm: 0, film: false, scene: this.is('check', 'search', 'doubts') ? 'quiet' : 'work', hurry: left !== null ? 1 - left : .1, wood: .3 }; }

  protected play(): void {
    const w = this.w, t = this.t, S = this.sound, D = this.data, X = this.cam.position.x, sails = this.is('sail'); this.sea.move(w, this.cam.position.z); this.skyModel.position.x = X * .9; this.skyModel.clouds.forEach((m, i) => { m.position.x = (i ? 24 : -18) + Math.sin(w * (i ? .012 : .009) + i) * 14; });
    { const M = this.shipModel, bad = D.state === 'failed' ? 1 : D.state === 'close' ? .5 : 0, broken = sails || this.is('stamp') ? 0 : bad; M.wear(this.v.ship); M.wave(w); M.position.set(SHIP.x + (sails ? 6.4 - ease(t / 2) * 1 - t * 1.05 : 0), SEA + .16 - broken * .5 + Math.sin(w * 1.1) * .07, SHIP.z + (sails ? 1.2 : 0)); M.rotation.set(broken * .10, .1 + (sails ? .12 : 0), Math.sin(w * .75) * .014 - broken * .05); M.updateMatrixWorld(true); if (sails && this.once(.4)) { S.win(); for (const c of this.v.crew.slice(0, 2)) this.cry(c.id, ['s9'], false); } }
    { const end = this.lines[0]?.at(-1), a = !this.two && end ? this.spot(end).x + 2.3 : -12.4; this.post.position.set(this.asks ? a : 14.5, 0, .9); this.block.visible = this.asks && this.two; }
    this.flags.forEach((m, i) => { m.rotation.y = Math.sin(w * 1.9 + i) * .18; });

    // The harbour master and his watch. The red hand shows how long everybody can talk.
    const W = this.wide, M = this.is('', 'arrive') ? { x: -1.6, z: 1.2, turn: -1 } : this.is('faces', 'passes', 'doubts') ? { x: W + 2.5, z: .9, turn: -1 } : this.is('stamp') ? { x: -5.9, z: -.6, turn: 1 } : this.is('sail') ? { x: -4.4, z: 2.0, turn: -1 } : this.two ? { x: 0, z: -1.5, turn: Math.sin(w * .5) > 0 ? 1 : -1 } : { x: -9.0, z: -.4, turn: 1 }; this.speaker('master', [M.x, this.is('stamp') ? .4 : this.asks ? this.two ? 1.45 : .35 : 0, M.z], { turn: M.turn, furious: this.is('', 'arrive', 'doubts', 'seized') || this.speaks('master'), armsUp: this.is('sail') && t > 1.2 });
    { const left = this.left, m = this.watch, up = left !== null && this.asks; m.visible = up || this.is('sail'); if (up) { m.position.set(M.x + (this.two ? 0 : -.15), this.two ? 7.1 : 4.75, M.z + .5); m.scale.setScalar(this.two ? 1.1 : .95); m.rotation.z = Math.sin(w * 3) * .04 * (left! < .25 ? 3 : 1); this.pointer.rotation.z = -(1 - left!) * TAU; if (left! < .3 && Math.floor(w * 2) !== Math.floor((w - .02) * 2)) S.pop(); } else if (m.visible) { const P = this.parrot.G.position; m.position.set(P.x + .1, P.y - .5, P.z + .3); m.scale.setScalar(.42); } }

    // The caps fly from the hand of the master to a head. When the figure has its cap on, the loose one goes.
    const asks = this.asks; if (!this.is('cap')) this.thrown = []; this.desks.forEach((m, k) => { m.visible = (asks && k < this.officers.length) || (this.is('stamp') && !k); m.position.set(asks ? this.deskX(k) : -5.9, 0, .55); }); this.caps.forEach((m, k) => { const a = this.actor(this.officers[k]), c = this.v.crew.find(q => q.id === this.officers[k]); m.visible = !!a && !!c && asks && !this.capped(c); if (!a || !c || !asks) return; if (this.is('cap') && t >= LEAVES + k * LATER && (t > PATIENCE || this.kit.cast.ready({ ...c, outfit: withCustomsCap(c.outfit) }))) this.thrown[k] ??= t; const P = a.pirate.G, from = this.thrown[k] ?? Infinity, u = this.is('cap') ? easeMore((t - from) / FLIES) : 1, seat = seatOf(a.pirate.id), size = P.scale.y; m.position.set(lerp(M.x + .6 + k * .3, P.position.x, u), lerp(M.z + 3.4, P.position.y + seat.up * size, u) + Math.sin(u * Math.PI) * 1.6, P.position.z + .12 + (1 - u) * k * .2); m.scale.set(seat.wide * size * a.turn, seat.high * size, 1); m.rotation.z = (1 - u) * 5 + P.rotation.z; if (this.is('cap') && this.once(from + FLIES)) { this.jump(this.officers[k]); S.pop(); } });
    // Each officer has a stamp. It hits the desk when this one has decided.
    this.stamps.forEach((m, k) => { const id = this.officers[k], waits = this.v.show.waiting; m.visible = asks && !!id; if (!id || !asks) return; if (this.is('check') && t > 1 && !waits.includes(id) && !this.done.has(id)) { this.done.set(id, w); } if (this.is('cap')) this.done.delete(id); const u = w - (this.done.get(id) ?? -99), hit = u < .5 ? (u < .16 ? 1 - Math.pow(u / .16, 3) : 0) : this.is('check') && waits.includes(id) ? .22 + Math.sin(w * 4 + k) * .12 : 0; m.position.set(this.deskX(k) + (k ? -1.05 : 1.05), 1.9 + hit * 1.5, .7); m.scale.setScalar(.62); if (u < .2 && u >= .14 && w - .03 < (this.done.get(id) ?? 0) + .16) { S.crash(.5); this.shake(.5); } });
    this.poseCrates(asks);
    // The last stamp of this harbour. Form and stamp are at the two sides of the desk, because the master behind it talks to the crew.
    const P = this.is('stamp'), hit = ease((t - .35) / .16); this.pages.forEach((m, i) => { m.visible = P && (i === 1) === (t > .5); m.position.set(-7.02, 1.9, .75); m.rotation.x = -.18; m.scale.setScalar(.37); }); this.big.visible = P; if (P) { const off = ease((t - .9) / .5); this.big.position.set(lerp(-6.95, -4.72, off), lerp(2.0, 1.92, off) + (1 - hit) * 2.4 + Math.sin(off * Math.PI) * .25, lerp(.98, .72, off)); this.big.scale.setScalar(.56); if (this.once(.5)) { S.crash(1); this.shake(1.4); } }
  }
  /** Three crates in front of each smuggler. The lids fly off, and what is in them comes up. What the customs takes, flies to its desk. */
  private poseCrates(asks: boolean): void {
    const shown = this.data.crates as Record<string, Ware[]> | undefined ?? {}, seized = this.data.seized as string[] ?? [], w = this.w, S = this.sound; if (this.is('cap', 'arrive', 'stamp')) { this.opened.clear(); this.taken.clear(); } for (const id of Object.keys(shown)) if (!this.opened.has(id)) { this.opened.set(id, w); S.crash(.35); } for (const id of seized) if (!this.taken.has(id)) { this.taken.set(id, w + .5); }
    const CRATE = this.two ? .57 : .7; let n = 0; const used = new Set<string>(); if (asks) for (const [k, L] of this.lines.entries()) for (const id of L) {
      const a = this.spot(id), at = this.opened.get(id), u = at === undefined ? -1 : w - at, fall = this.is('cap') ? ease((this.t - .2 - (a.x + 9) * .05) / .35) : 1; for (let c = 0; c < 3 && n < 32; c++, n++) {
        const x = a.x + (c - 1) * (CRATE + .035), y = CRATE * .41 + (1 - fall) * 7, z = 1.35 + (c % 2) * .08, q = u - c * .16, rattle = this.is('search') && this.data.who === id ? Math.abs(Math.sin(w * 16 + c)) * .06 : 0; M4.position.set(x, y + rattle, z); M4.rotation.set(0, (h1(n) - .5) * .12, 0); M4.scale.setScalar(CRATE); M4.updateMatrix(); this.bodies.setMatrixAt(n, M4.matrix);
        const o = q > 0 ? Math.min(1, q / .5) : 0; M4.position.set(x + o * .1, y + rattle * 1.8 + CRATE * .41 + .05 + Math.sin(o * Math.PI) * 1.5 - o * .72, z - o * .72); M4.rotation.set(-o * 1.3, 0, o * .4); M4.updateMatrix(); this.lids.setMatrixAt(n, M4.matrix);
        const ware = shown[id]?.[c]; if (!ware || q < .1) continue; const key = `${id} ${c}`, m = this.good(key, ware), bad = 'rum powder beards cards'.includes(ware), gone = this.taken.get(id), v = bad && gone !== undefined ? easeMore((w - gone - c * .12) / .9) : 0, up = ease((q - .1) / .35), size = (this.two ? .36 : .42) * (1 + (this.is('search', 'open', 'seized', 'honest', 'silly') && this.data.who === id ? .12 : 0)); used.add(key);
        m.visible = v < 1; m.position.set(lerp(x, this.deskX(k), v), y + .35 + up * .62 + Math.sin(w * 3 + c * 2) * .03 + Math.sin(v * Math.PI) * 2.4 + v * 1, lerp(z + .1, .8, v)); m.rotation.z = Math.sin(w * 2 + c) * .06 + v * 6; m.scale.setScalar(size * (.3 + .7 * up) * (1 - v * .3)); if (v > .97 && w - gone! - c * .12 < .95) S.coin(c);
      }
    }
    this.bodies.count = this.lids.count = n; this.bodies.instanceMatrix.needsUpdate = this.lids.instanceMatrix.needsUpdate = true; for (const [key, m] of this.goods) if (!used.has(key.split('|')[0]!)) m.visible = false;
  }
  private good(key: string, ware: Ware): Card { const name = `${key}|${ware}`; let m = this.goods.get(name); if (!m) { m = piece(230, 230, 115, 115, g => paintIcon(g, ware), { d: .1, k: 1, glow: .12 }); this.scene.add(m); this.goods.set(name, m); } for (const [k, q] of this.goods) if (k !== name && k.startsWith(`${key}|`)) q.visible = false; return m; }
}
const AT = new THREE.Vector3(), M4 = new THREE.Object3D();
