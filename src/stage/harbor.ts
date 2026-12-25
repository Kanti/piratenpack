// The harbour at night: the tavern as an open doll's house on a wooden quay, the town behind it, and the ship as a wreck.
// Left is -x, and the quay goes to the right. Its boards are at y = 0.
import * as THREE from 'three';
import { INK, PALETTES, SEA, TAU, barrel, beam, crate, ell, form, house, mix, paperPalm, reseed, rgba, rr, sp, type G2, type Palette, type Point, type Tones } from './paintbox.js';
import { Card, drawing, lambert, mesh, piece, textureOf, toColor } from './cardboard.ts';
import { tone } from './tone.ts';
import { WOODS, boards, lampLight, lantern, mug, nightWindow, notice, shelf } from './inn.ts';
import { buildShip, surface, type Ship } from './ship.ts';

export const NIGHT: Palette = PALETTES[1]!.night!;
/** The same harbour in the morning, when the sun comes up */
export const DAWN: Palette = { ...NIGHT, sky: ['#6a6a9a', '#8c7ca0', '#b88a98', '#e0a08c', '#f0b880', '#f8cf90', '#ffe6b0'], orb: ['#fff5d0', '#ffe9a8', '#ffd670'], spot: '#fff5d0', halo: '#ffe2a0', cl: [['#e8b0a0', '#c08a9a', '#8c7ca0'], ['#ffe2b8', '#f0b890', '#c98a8a']], sea: SEA(['#f0c8a0', '#a890a8', '#7c84ac', '#5a6a98', '#3a4a80'], ['#ffdca8', '#b89aa8', '#7c84ac', '#5a6a98', '#3a4a80']), crest: '#ffe9c8', star: 0 };
/** The inside of the tavern */
export const ROOM = { left: -9.6, right: 7.6, back: -3.2, front: 3.6, high: 6.9 };
export const SEA_LEVEL = -1.75;
const QUAY = { left: -16, right: 56, back: -3.4, front: 4.7 };
/** The way out: from z = back to z = front in the right wall */
export const DOORWAY = { back: -1.5, front: .5, high: 3.35 };
const cut = (g: G2, P: readonly Point[], c: Tones, more: object = {}) => form(g, sp(P), { c, ...more });
const box = (x: number, y: number, w: number, h: number): Point[] => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];
const block = (w: number, h: number, d: number, color: string): THREE.Mesh => mesh(new THREE.BoxGeometry(w, h, d), lambert({ color: toColor(color) }), true);
const LIGHT: Tones = ['#fff5bc', '#ffd670', '#f6a54e'], PLASTER: Tones = ['#e9bd92', '#c99a72', '#6d4a54'], RED: Tones = ['#d8503c', '#bd3b3a', '#7c2c44'], GREEN: Tones = ['#4cb89c', '#1f9486', '#126068'], IRON: Tones = ['#6a6a88', '#4a4468', '#1b1836'];

/** Boards that lie side by side. A repeated picture: w x h drawing points */
function planking(w: number, h: number, paints: readonly string[], seed: number, across = false): THREE.CanvasTexture {
  const colors = paints.map(tone);
  const t = textureOf(drawing(w, h, g => {
    reseed(seed); const n = 10, [L, S] = across ? [h, w / n] : [w, h / n]; for (let r = 0; r < n; r++) { const at = rr(.2, .8) * L; for (const [a, b] of [[0, at], [at, L]] as const) { const c = colors[Math.floor(rr(0, colors.length))]!, [x, y, W, H] = across ? [r * S, a, S - 2.5, b - a - 2.5] : [a, r * S, b - a - 2.5, S - 2.5]; g.fillStyle = mix(colors[0]!, '#1b1836', .55); g.fillRect(x, y, W + 3, H + 3); g.fillStyle = c; g.fillRect(x, y, W, H); g.fillStyle = 'rgba(255,240,200,.10)'; g.fillRect(x, y, across ? 3 : W, across ? H : 3); g.fillStyle = 'rgba(27,24,54,.55)'; for (const [u, v] of across ? [[W / 2, 9], [W / 2, H - 9]] : [[9, H / 2], [W - 9, H / 2]]) { g.beginPath(); g.arc(x + u!, y + v!, 2.6, 0, TAU); g.fill(); } } }
  }, 1)); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const flat = (w: number, h: number, map: THREE.Texture, repeat: readonly [number, number] | null = null): THREE.Mesh => { const g = new THREE.PlaneGeometry(w, h); if (repeat) { const U = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < 4; i++) U.setXY(i, U.getX(i) * repeat[0], U.getY(i) * repeat[1]); } const m = new THREE.Mesh(g, lambert({ map })); m.receiveShadow = true; return m; };

/** The light around a lamp: a soft disc that is brighter in the middle. size: its width, y: how high it is above the pivot of the lamp */
export function glow(size: number, y = 0): THREE.Mesh {
  glowMap ??= textureOf(drawing(128, 128, g => { const G = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [at, c] of [[0, '255,214,140,.95'], [.22, '255,170,80,.42'], [.55, '255,130,50,.12'], [1, '255,120,40,0']] as const) G.addColorStop(at, `rgba(${c})`); g.fillStyle = G; g.fillRect(0, 0, 128, 128); }, 1));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.set(0, y, .2); m.renderOrder = 5; return m;
}
let glowMap: THREE.Texture | undefined;

// ---------------------------------------------------------------- The tavern
export class Tavern extends THREE.Group {
  lanterns: Card[] = [];
  declare door: THREE.Group; declare smoke: Card[];
  /** 0 is closed, 1 is wide open. The door opens to the outside. */
  open(k: number): void { this.door.rotation.y = -Math.PI / 2 + k * 1.85; }
}
export function buildTavern(): Tavern {
  const G = new Tavern(), put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number): T => { m.position.set(x, y, z); G.add(m); return m; }, R = ROOM, W = R.right - R.left, mid = (R.left + R.right) / 2, D = R.front - R.back, zm = (R.front + R.back) / 2, w = W * 100, h = R.high * 100;
  // Inside: floor, three walls, ceiling
  { const f = put(flat(W, D, planking(800, 420, ['#7a4c3c', '#86543f', '#8f5b43', '#734638'], 3), [2, 1.4]), mid, .02, zm); f.rotation.x = -Math.PI / 2; }
  put(flat(W, R.high, textureOf(drawing(w, h, g => { boards(g, 0, 0, w, h, 86); g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); lampLight(g, (1.2 - R.left) * 100, 190, 640); g.restore(); g.fillStyle = tone('#2c1a34'); g.fillRect(0, h - 34, w, 34); g.fillStyle = tone('#5a3440'); g.fillRect(0, h - 40, w, 8); }, .8))), mid, R.high / 2, R.back);
  { const inside = put(flat(D, R.high, textureOf(drawing(D * 100, h, g => { boards(g, 0, 0, D * 100, h, 86); g.fillStyle = tone('#2c1a34'); g.fillRect(0, h - 34, D * 100, 34); }, .8))), R.left, R.high / 2, zm); inside.rotation.y = Math.PI / 2; }
  // The right wall has a hole for the door. Inside it is dark wood, outside plaster with beams.
  { const hole = (g: G2, x: number) => { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fillRect(x, h - DOORWAY.high * 100, (DOORWAY.front - DOORWAY.back) * 100, DOORWAY.high * 100); g.globalCompositeOperation = 'source-over'; }, wall = (x: number, turn: number, paint: (g: G2) => void) => { const m = put(new THREE.Mesh(new THREE.PlaneGeometry(D, R.high), lambert({ map: textureOf(drawing(D * 100, h, paint, .9)), alphaTest: .5 })), x, R.high / 2, zm); m.rotation.y = turn; m.receiveShadow = true; };
    wall(R.right, -Math.PI / 2, g => { boards(g, 0, 0, D * 100, h, 86); g.fillStyle = tone('#2c1a34'); g.fillRect(0, h - 34, D * 100, 34); hole(g, (DOORWAY.back - R.back) * 100); });
    wall(R.right + .22, Math.PI / 2, g => { const d = D * 100; cut(g, box(-20, -20, d + 40, h + 40), PLASTER, { raw: 1 }); for (const y of [14, 250, h - 16]) beam(g, 0, y, d, y, 24, WOODS[1]!); for (const x of [10, d * .34, d - 10]) beam(g, x, 0, x, h, 22, WOODS[1]!); beam(g, d * .36, 244, d - 20, 24, 16, WOODS[1]!); hole(g, (R.front - DOORWAY.front) * 100); });
    for (const [z, y, dz, dy] of [[DOORWAY.back, DOORWAY.high / 2, .16, DOORWAY.high], [DOORWAY.front, DOORWAY.high / 2, .16, DOORWAY.high], [(DOORWAY.front + DOORWAY.back) / 2, DOORWAY.high, DOORWAY.front - DOORWAY.back + .3, .2]] as const) put(block(.5, dy, dz, '#a8704a'), R.right + .1, y, z); }
  put(block(W, .16, D, '#3a2136'), mid, R.high + .08, zm).castShadow = false; for (let i = 0; i < 6; i++) { const b = put(block(.42, .42, D, '#5a3440'), R.left + 1.4 + i * 2.95, R.high - .2, zm); b.castShadow = false; }
  // The cut edges of the house: posts and a beam on the side to the audience
  for (const x of [R.left - .1, R.right + .11]) put(block(.52, R.high, .4, '#96603f'), x, R.high / 2, R.front + .1).castShadow = false; put(block(W + .9, .46, .5, '#96603f'), mid, R.high + .08, R.front + .12).castShadow = false;
  // The roof: one more storey with a window, and red shingles over it
  { const m = piece(2100, 700, 1050, 640, g => {
      cut(g, [[-780, 6, 1], [-740, -200], [-700, -330, 1], [700, -350, 1], [752, -200], [790, 6, 1]], PLASTER, { n: 60 }); for (const x of [-560, 520]) beam(g, x, 4, x * .97, -330, 26, WOODS[1]!); beam(g, -760, -20, 770, -20, 26, WOODS[1]!);
      form(g, sp([[430, -480, 1], [424, -622, 1], [560, -630, 1], [566, -450, 1]]), { c: ['#8a7a9a', '#5a4a78', '#2c2140'] }); cut(g, box(410, -634, 168, 30), IRON);
      form(g, sp([[-1010, 10, 1], [-930, -210], [-760, -420], [-420, -520, 1], [420, -545, 1], [790, -430], [950, -200], [1030, -6, 1], [900, -40], [760, -220], [640, -290], [0, -320], [-640, -280], [-760, -200], [-880, -20]]), { c: RED, in: q => { q.strokeStyle = 'rgba(124,44,68,.75)'; q.lineWidth = 6; for (let y = -560, r = 0; y < 20; y += 42, r++) for (let x = -1040; x < 1040; x += 62) { q.beginPath(); q.arc(x + (r % 2) * 31, y, 31, .1, Math.PI - .1); q.stroke(); } } });
    }, { d: .3, n: 4, k: .8, cast: false }); put(m, mid, R.high + .2, R.front + .33); }
  const lit = (x: number, y: number, z: number, w0: number, h0: number): Card => put(piece(w0 + 60, h0 + 60, w0 / 2 + 30, h0 / 2 + 30, g => pane(g, 0, 0, w0, h0), { d: .06, n: 1, glow: .8, cast: false }), x, y, z); lit(mid - 2.3, R.high + 1.9, R.front + .4, 150, 150); lit(mid + 2.2, R.high + 1.96, R.front + .4, 150, 150); lit(R.right + .3, 3.0, 2.44, 110, 130).rotation.y = Math.PI / 2;
  // The counter with everything on it and behind it
  { const front = put(piece(640, 200, 320, 190, g => { reseed(6); cut(g, box(-306, -172, 612, 172), WOODS[0]!); for (let x = -296, i = 0; x < 290; x += 98, i++) cut(g, box(x + 5, -150, 88, 138), WOODS[1 + i % 2]!, { ink: 3 }); }, { d: .1 }), 1.5, 0, -.92); front.castShadow = true; put(block(6.5, .16, 1.15, '#c89468'), 1.5, 1.8, -1.3); }
  const small = (x: number, y: number, z: number, W0: number, H0: number, paint: (g: G2) => void, glow = 0): Card => put(piece(W0, H0, W0 / 2, H0 - 12, paint, { d: .1, k: 1.3, glow }), x, y, z);
  small(4.0, 1.88, -1.2, 80, 80, g => mug(g, 0, 0, 1.15)); small(-.9, 1.88, -1.3, 80, 80, g => mug(g, 0, 0, 1.1)); small(-1.4, 1.88, -1.1, 80, 80, g => mug(g, 0, 0, .95));
  for (const [x, y, n] of [[-1.55, 3.35, 4], [-1.55, 4.85, 9], [4.45, 3.35, 6], [4.45, 4.85, 12]] as const) put(piece(300, 170, 150, 125, g => shelf(g, -130, 0, 260, n), { d: .12, k: 1.2 }), x, y, R.back + .32);
  for (const x of [-5.0, 1.45]) put(piece(230, 260, 115, 130, g => nightWindow(g, 0, 0, 148, 176), { d: .08, k: 1.2 }), x, x < 0 ? 3.9 : 4.7, R.back + .14); put(piece(190, 240, 95, 20, g => notice(g, -78, 0, 156, 196), { d: .04, k: 1.2 }), 6.55, 4.5, R.back + .12).rotation.z = -.04;
  for (const [x, y, z, w0, h0] of [[-5.9, 0, -1.6, 96, 116], [-7.1, 0, -.9, 104, 124], [-6.5, 1.16, -1.3, 92, 108], [6.75, 0, 2.6, 100, 120]] as const) small(x, y, z, w0 + 50, h0 + 40, g => { reseed(x * 9 + 90); barrel(g, 0, 0, w0, h0); }); small(6.75, 1.18, 2.66, 80, 80, g => mug(g, 0, 0, 1.1)); small(-8.3, 0, .8, 160, 140, g => { reseed(3); crate(g, -52, 0, 104, 96); });
  for (const [x, z] of [[-3.2, .2], [4.4, .6]] as const) { const L = put(piece(120, 260, 60, 8, g => lantern(g, 0, 0, 96), { d: .08, k: 1.3, glow: .75, cast: false }), x, R.high - .1, z); L.add(glow(4.4, -1.4)); G.lanterns.push(L); }
  // Two lamps give the room its colours: fire on the left, the cold night through the door on the right.
  put(new THREE.PointLight('#ff8038', 74, 12, 1.5), -5.6, 4.4, 4.2); put(new THREE.PointLight('#63b4c8', 50, 16, 1.5), 6.9, 4.6, 5.4);
  // The door, its hinge is at the back
  { G.door = put(new THREE.Group(), R.right + .24, 0, DOORWAY.back + .06); const wide = (DOORWAY.front - DOORWAY.back - .1) * 100, d = piece(wide + 20, 350, 10, 340, g => { cut(g, box(0, -DOORWAY.high * 100 + 12, wide, DOORWAY.high * 100 - 14), GREEN); for (let x = wide / 4; x < wide - 5; x += wide / 4) { g.fillStyle = 'rgba(18,40,60,.45)'; g.fillRect(x, -DOORWAY.high * 100 + 20, 5, DOORWAY.high * 100 - 30); } for (const y of [-280, -60]) cut(g, box(4, y, wide * .78, 20), IRON, { ink: 3 }); cut(g, ell(wide - 26, -150, 11, 11), LIGHT, { ink: 3 }); }, { d: .14, back: '#126068' }); d.front.material.side = THREE.DoubleSide; G.door.add(d); }
  // Outside: the sign with the anchor, and smoke
  put(piece(330, 260, 40, 60, g => { beam(g, -20, -30, 250, -34, 14, WOODS[1]!); beam(g, -16, 30, 90, -30, 10, WOODS[1]!); g.strokeStyle = INK; g.lineWidth = 4; for (const x of [96, 226]) { g.beginPath(); g.moveTo(x, -32); g.lineTo(x, 12); g.stroke(); } cut(g, [[68, 8, 1], [254, 4, 1], [258, 124, 1], [162, 150], [66, 128, 1]], GREEN); g.strokeStyle = '#ffd670'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(162, 34); g.lineTo(162, 112); g.moveTo(140, 50); g.lineTo(184, 50); g.stroke(); g.beginPath(); g.arc(162, 78, 34, .3, Math.PI - .3); g.stroke(); g.beginPath(); g.arc(162, 26, 8, 0, TAU); g.stroke(); }, { d: .1 }), R.right + .4, 5.2, 2.4);
  G.smoke = [0, 1, 2, 3].map(i => put(piece(170, 130, 85, 65, g => { reseed(30 + i); cut(g, sp([[-60, 14], [-52, -22], [-16, -42], [24, -36], [58, -12], [50, 26], [6, 40], [-36, 36]]), ['#a9b4d0', '#8390b8', '#5a6a98']); }, { d: .06, n: 1, cast: false, k: 1 }), 0, 0, 0)); G.open(0); return G;
}
/** A lit window */
function pane(g: G2, x: number, y: number, w: number, h: number): void { cut(g, box(x - w / 2 - 12, y - h / 2 - 12, w + 24, h + 24), WOODS[1]!); cut(g, box(x - w / 2, y - h / 2, w, h), LIGHT, { ink: 3 }); beam(g, x, y - h / 2, x, y + h / 2, 9, WOODS[1]!, 3); beam(g, x - w / 2, y, x + w / 2, y, 9, WOODS[1]!, 3); }

// ---------------------------------------------------------------- The quay
export interface Quay { all: THREE.Group; /** the old post that Krakeel lands on. Its foot is the pivot. */ post: THREE.Group }
export const POST = { x: 18.2, z: -1.0, high: 4.5 }, PILE = { x: 31.4, z: 1.0 }, LAMPS = [11.9, 25.6, 47.5];
export function buildQuay(): Quay {
  const all = new THREE.Group(), put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number): T => { m.position.set(x, y, z); all.add(m); return m; }, L = QUAY.right - QUAY.left, D = QUAY.front - QUAY.back, NIGHT_WOOD = ['#8a5a4c', '#7e5048', '#946355', '#7a4c4a'];
  const top = put(flat(L, D, planking(760, 810, NIGHT_WOOD, 8, true), [L / 7.6, 1]), (QUAY.left + QUAY.right) / 2, 0, (QUAY.front + QUAY.back) / 2); top.rotation.x = -Math.PI / 2;
  put(flat(L, .62, planking(900, 62, ['#6a4048', '#744a4c', '#603a46'], 2), [L / 9, 1]), (QUAY.left + QUAY.right) / 2, -.31, QUAY.front);
  const n = Math.floor(L / 3.6), posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(.24, .27, 4, 9), lambert({ color: toColor('#5a3440') }), n), m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) posts.setMatrixAt(i, m4.makeTranslation(QUAY.left + 1 + i * 3.6, -1.72, QUAY.front + .12)); posts.receiveShadow = true; posts.frustumCulled = false; all.add(posts);
  // Lamps with a bent pole
  for (const x of LAMPS) put(piece(260, 560, 90, 540, g => { beam(g, 0, 4, 0, -470, 20, WOODS[1]!); beam(g, 0, -462, 40, -508, 17, WOODS[1]!); beam(g, 36, -506, 104, -500, 15, WOODS[1]!); beam(g, -22, -4, 22, -4, 20, WOODS[0]!); lantern(g, 98, -492, 26); }, { d: .14, glow: .3 }), x, 0, -2.3);
  const post = put(new THREE.Group(), POST.x, 0, POST.z), wood = lambert({ map: textureOf(drawing(80, 460, g => { reseed(12); g.fillStyle = tone('#9a6248'); g.fillRect(0, 0, 80, 460); for (let i = 0; i < 40; i++) { g.fillStyle = rgba(['#5a3440', '#c08a5e'][i & 1]!, .3); g.fillRect(rr(0, 76), rr(0, 430), rr(2, 6), rr(30, 150)); } g.fillStyle = tone('#4c2c48'); for (const [x, y] of [[20, 120], [54, 250], [30, 330]] as const) { g.beginPath(); g.ellipse(x, y, 7, 13, .2, 0, TAU); g.fill(); } }, 1)) });
  { const m = mesh(new THREE.CylinderGeometry(.30, .37, POST.high, 12), wood, true); m.position.y = POST.high / 2; const cap = mesh(new THREE.CylinderGeometry(.44, .39, .17, 14), lambert({ color: toColor('#c89468') }), true); cap.position.y = POST.high; const rope = lambert({ color: toColor('#dcae80') }); post.add(m, cap); for (let i = 0; i < 4; i++) { const r = mesh(new THREE.TorusGeometry(.40, .065, 6, 16), rope, true); r.position.y = 1.5 + i * .12; r.rotation.x = Math.PI / 2 + (i % 2 ? .06 : -.05); post.add(r); } }
  for (const [x, z, w, h, kind] of [[9.4, -2.1, 86, 104, 0], [10.2, -1.5, 80, 98, 0], [21.6, -2.2, 112, 104, 1], [22.9, -1.7, 104, 96, 1], [22.2, -2.0, 92, 84, 2], [27.6, -2.0, 90, 108, 0], [49.8, -1.6, 110, 100, 1]] as const) put(piece(w + 50, h + 40, w / 2 + 25, h + 24, g => { reseed(x * 7); if (kind) crate(g, -w / 2, 0, w, h); else barrel(g, 0, 0, w, h); }, { d: kind ? .4 : .16, n: 4 }), x, kind === 2 ? 1.0 : 0, z);
  // Planks for the repair
  reseed(23); for (let i = 0; i < 9; i++) { const m = put(block(2.3 + rr(-.2, .2), .13, .38, ['#dcae80', '#cf9f70', '#b98258'][i % 3]!), PILE.x + rr(-.15, .15), .08 + Math.floor(i / 3) * .15, PILE.z + (i % 3 - 1) * .44); m.rotation.y = rr(-.07, .07); }
  return { all, post };
}
/** One plank for one player */
export const buildPlanks = (n: number): Card[] => { const c = drawing(300, 80, g => { g.translate(150, 40); reseed(6); cut(g, [[-138, -24, 1], [-20, -28], [132, -22, 1], [140, 6], [128, 26, 1], [-30, 24], [-134, 27, 1], [-142, 0]], ['#e6bb8e', '#dcae80', '#8a5a4c']); g.strokeStyle = 'rgba(126,71,50,.5)'; g.lineWidth = 3; for (const y of [-9, 8]) { g.beginPath(); g.moveTo(-118, y); g.quadraticCurveTo(-10, y - 6, 116, y + 2); g.stroke(); } g.fillStyle = INK; for (const x of [-120, 118]) { g.beginPath(); g.arc(x, 0, 5, 0, TAU); g.fill(); } }), map = textureOf(c); return Array.from({ length: n }, () => cardFrom(c, map)); };
const cardFrom = (c: HTMLCanvasElement, map: THREE.CanvasTexture): Card => { const G = new Card(), g = new THREE.PlaneGeometry(3, .8), front = new THREE.Mesh(g, lambert({ map, alphaTest: .5, side: THREE.DoubleSide })); front.castShadow = true; void c; G.inner.add(front); G.add(G.inner); G.map = map; G.front = front; return G; };

// ---------------------------------------------------------------- Behind the harbour: town, lighthouse
export interface Shore { all: THREE.Group; beam: THREE.Mesh }
/** dawn: The same town in the first light of the morning */
export function buildShore(dawn = false): Shore {
  const all = new THREE.Group(), LAND: Tones = dawn ? ['#8c7ca0', '#6d6a9a', '#4a4a80'] : ['#28508a', '#1c2f5c', '#101a3a'], ROCK: Tones = dawn ? ['#a08aa0', '#7c7298', '#4f4a80'] : ['#3a4a80', '#28305a', '#141a3a'], HOUSE = dawn ? ['#d8a08a', '#a87a8c', '#5a4a78'] : ['#3a4a80', '#28305a', '#1b1836'], add = (m: Card, x: number, z: number) => { m.position.set(x, SEA_LEVEL - .6, z); all.add(m); };
  add(piece(2300, 900, 1150, 880, g => {
    form(g, sp([[-1120, 10, 1], [-900, -90], [-640, -130], [-420, -290], [-120, -330], [180, -270], [420, -160], [760, -100], [1120, 10, 1]]), { c: LAND }); paperPalm(g, -820, -100, 230, -40); paperPalm(g, 700, -110, 210, 44);
    reseed(9); for (const [x, y, w, h, t] of [[-560, -130, 120, 150, -.03], [-420, -230, 130, 190, .02], [-270, -290, 120, 170, -.02], [-120, -300, 150, 250, .02], [50, -270, 130, 180, -.03], [190, -230, 140, 220, .03], [350, -160, 120, 150, .02], [-490, -60, 130, 130, .03], [-330, -120, 140, 160, -.02], [-160, -140, 130, 150, .02], [20, -120, 150, 160, .02], [220, -90, 130, 140, -.03]] as const) house(g, x, y, w, h, t, HOUSE as unknown as Tones, '#ffd670');
  }, { d: .5, n: 2, k: .7, cast: false, recv: false, glow: .12 }), 6, -42);
  add(piece(520, 1000, 260, 980, g => {
    form(g, sp([[-240, 10, 1], [-190, -120], [-100, -230], [30, -250], [130, -190], [220, -60], [250, 10, 1]]), { c: ROCK }); cut(g, [[-62, -210, 1], [-40, -760, 1], [48, -760, 1], [70, -210, 1]], ['#fbf0d6', '#f3cda6', '#a08aa0'], { in: (q: G2) => { q.fillStyle = '#bd3b3a'; for (const y of [-690, -520, -350]) q.fillRect(-90, y, 190, 84); } }); cut(g, box(-66, -786, 138, 30), IRON); cut(g, box(-36, -868, 78, 84), LIGHT); cut(g, [[-58, -864, 1], [3, -950, 1], [66, -864, 1]], RED);
  }, { d: .5, n: 2, k: .7, cast: false, recv: false, glow: .25 }), 31, -50);
  const g = surface([0, .5, 0, 60, 6.5, 0, 60, -6.5, 0, 0, .5, 0, -60, 6.5, 0, -60, -6.5, 0], [0, 2, 1, 3, 4, 5]); g.setAttribute('color', new THREE.Float32BufferAttribute([.5, .44, .26, 0, 0, 0, 0, 0, 0, .5, .44, .26, 0, 0, 0, 0, 0, 0], 3));
  const light = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); light.position.set(31, SEA_LEVEL + 7.7, -49.4); light.renderOrder = 3; light.visible = !dawn; all.add(light); return { all, beam: light };
}

// ---------------------------------------------------------------- The ship, before anybody repairs it
export interface Wreck { ship: Ship; /** hangs on the hull and falls off. Its left nail is the pivot. */ loose: Card }
export function buildWreck(): Wreck {
  const ship = buildShip(); reseed(77);
  // Holes in the sails: The pictures are not on the graphics card yet, so they can still change.
  ship.sails.forEach((s, i) => {
    const c = s.map.image as HTMLCanvasElement, whole = ship.cloths[i] = document.createElement('canvas'); whole.width = c.width; whole.height = c.height; whole.getContext('2d')!.drawImage(c, 0, 0); const g = c.getContext('2d')!; g.save(); g.globalCompositeOperation = 'destination-out'; g.setTransform(1, 0, 0, 1, 0, 0);
    const rip = (x: number, y: number, r: number) => { g.beginPath(); for (let k = 0; k < 11; k++) { const a = k / 11 * TAU, q = r * (k % 2 ? .55 : 1) * rr(.8, 1.2); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 1.3); } g.fill(); };
    for (let k = 0; k < 4; k++) rip(rr(.15, .85) * c.width, rr(.25, .8) * c.height, rr(.05, .13) * c.width); g.beginPath(); g.moveTo(0, c.height + 5); for (let k = 0; k <= 9; k++) g.lineTo(k / 9 * c.width, c.height * (k % 2 ? .97 : rr(.5, .82))); g.lineTo(c.width, c.height + 5); g.fill(); g.restore();
    if (i === 0 || i === 5) { s.rotation.z = i ? -.12 : .16; s.scale.y = .8; } if (i === 2) s.visible = false;
  });
  const side = (m: Card, x: number, y: number, z: number, r = 0): Card => { m.position.set(x, y, z); m.rotation.set(-.10, 0, r); ship.add(m); ship.damage.push(m); return m; };
  for (const [x, y, s] of [[-.6, .75, 1.15], [3.7, 1.25, .8]] as const) side(piece(260, 220, 130, 110, g => { reseed(x * 10 + 50); const P: Point[] = []; for (let k = 0; k < 13; k++) { const a = k / 13 * TAU, r = (k % 2 ? 58 : 92) * rr(.85, 1.15); P.push([Math.cos(a) * r * 1.15, Math.sin(a) * r * .8, 1]); } cut(g, P, ['#dcae80', '#b98258', '#7e4732']); cut(g, P.map(q => [q[0]! * .74, q[1]! * .72, 1]), ['#2c2140', '#1b1836', '#0d0b20']); }, { d: .05, n: 1 }), x, y, 2.37 - (x > 2 ? .18 : 0)).scale.setScalar(s);
  for (const [x, y, r, l] of [[-3.6, 1.0, .16, 170], [-3.5, 1.35, -.22, 150], [1.7, 1.5, .1, 190], [5.0, 1.75, -.18, 130]] as const) side(piece(l + 30, 60, l / 2 + 15, 30, g => { reseed(l); cut(g, box(-l / 2, -16, l, 32), ['#e6bb8e', '#c89468', '#7e4732']); g.fillStyle = INK; for (const q of [-l / 2 + 12, l / 2 - 12]) { g.beginPath(); g.arc(q, 0, 4, 0, TAU); g.fill(); } }, { d: .07, n: 1 }), x, y, x > 4 ? 1.95 : 2.42, r);
  const loose = side(piece(260, 60, 20, 30, g => { reseed(4); cut(g, box(-8, -19, 226, 38), ['#dcae80', '#b98258', '#7e4732']); g.fillStyle = INK; for (const q of [6, 204]) { g.beginPath(); g.arc(q, 0, 4.5, 0, TAU); g.fill(); } }, { d: .08, n: 2 }), .75, 2.15, 2.46); loose.rotation.x = 0;
  return { ship, loose };
}
