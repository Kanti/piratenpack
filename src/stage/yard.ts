// The things of the shipyard: the workbench with its candle, the sheets of the crew, the line with the drafts, and the nails.
import * as THREE from 'three';
import { HIGH, PARTS, type Drawing, type Part } from '../shared/drawing.ts';
import { CREAM, GOLD, INK, beam, ell, form, mix, reseed, rr, sp, type G2, type Point, type Tones } from './paintbox.js';
import { Card, cardboard, drawing, lambert, mesh, piece, textureOf, toColor } from './cardboard.ts';
import { paintPart } from './drawing.ts';

const WOOD: Tones = ['#dcae80', '#b98258', '#7e4732'], DARK: Tones = ['#a8704a', '#8a5a4c', '#4c2c48'], IRON: Tones = ['#8390b8', '#6a6a88', '#1b1836'];
const cut = (g: G2, P: readonly Point[], c: Tones) => form(g, sp(P), { c }), box = (x: number, y: number, w: number, h: number): Point[] => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];

// ---------------------------------------------------------------- The workbench
const WAX = 1.7;
export class Bench extends THREE.Group {
  private wax!: THREE.Mesh; private flame!: Card; private top = new THREE.Group(); private smoke!: Card; private out = -9; private burns = false;
  /** Where the light of the candle is */
  readonly light = new THREE.Vector3();
  constructor() {
    super(); const put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number, P: THREE.Object3D = this): T => { m.position.set(x, y, z); P.add(m); return m; };
    put(piece(330, 60, 165, 10, g => { reseed(3); for (let i = 0; i < 3; i++) cut(g, box(-150 + i * 100, 0, 98, 26), [WOOD[0], ['#dcae80', '#cf9f70', '#e6bb8e'][i]!, WOOD[2]]); }, { d: 1.0, n: 6 }), 0, 1.12, .5);
    for (const x of [-1.05, 1.05]) put(piece(120, 130, 60, 6, g => { beam(g, -30, 0, -44, 112, 17, DARK); beam(g, 30, 0, 44, 112, 17, DARK); beam(g, -40, 66, 40, 66, 14, DARK); }, { d: .5, n: 3 }), x, 1.02, .36);
    const board = put(new THREE.Mesh(new THREE.PlaneGeometry(2.98, 1.02), lambert({ color: toColor('#cf9f70') })), 0, 1.13, -.02); board.rotation.x = -Math.PI / 2; board.receiveShadow = true;
    // Paint pots with brushes, a hammer
    for (const [x, z, c, s] of [[-1.05, .1, '#bd3b3a', 1], [-.68, -.2, '#3f82a8', .9], [1.12, -.12, '#ffd670', 1]] as const) put(piece(84, 140, 42, 128, g => { beam(g, 4, -40, 20, -98, 6, WOOD); cut(g, [[14, -92, 1], [26, -90, 1], [27, -108], [18, -112]], [c, c, INK]); cut(g, [[-24, -44, 1], [24, -44, 1], [20, 0, 1], [-20, 0, 1]], IRON); form(g, ell(0, -44, 24, 7), { c: [c, c, c] }); cut(g, [[-20, -43], [-8, -40], [-10, -20], [-16, -18]], [c, c, c]); }, { d: .12, n: 3 }), x, 1.13, z).scale.setScalar(s);
    put(piece(120, 60, 60, 44, g => { beam(g, -40, 0, 34, -6, 11, WOOD); cut(g, box(28, -30, 22, 44), IRON); }, { d: .1, n: 2 }), .62, 1.2, .33);
    // The candle: its foot stays, the wax gets shorter, and the top with the flame goes down with it.
    put(piece(120, 40, 60, 30, g => { cut(g, [[-46, -10, 1], [46, -10, 1], [34, 4, 1], [-34, 4, 1]], GOLD); }, { d: .3, n: 4 }), 0, 1.13, .2);
    this.wax = put(mesh(new THREE.CylinderGeometry(.21, .235, 1, 14).translate(0, .5, 0), lambert({ color: toColor('#fbf0d6'), emissive: toColor('#ffb868'), emissiveIntensity: .22 }), true), 0, 1.2, .1); put(this.top, 0, 1.2, .1);
    put(piece(90, 60, 45, 12, g => { cut(g, [[-23, -8], [0, -10], [23, -8], [24, 10], [19, 34], [13, 12], [4, 9], [-5, 24], [-12, 10], [-19, 16], [-24, 6]], ['#fffdf2', '#fbf0d6', '#dcae80']); }, { d: .04, n: 1, glow: .2 }), 0, .02, .215, this.top); put(mesh(new THREE.CylinderGeometry(.018, .018, .16, 5), lambert({ color: toColor(INK) })), 0, .08, 0, this.top);
    this.flame = put(piece(90, 130, 45, 118, g => { form(g, sp([[0, 0], [-24, -18], [-26, -46], [-10, -76], [2, -110, 1], [14, -72], [27, -44], [23, -16]]), { raw: 1, c: ['#e8693f', '#e8693f', '#e8693f'] }); form(g, sp([[0, -4], [-16, -18], [-17, -40], [-4, -62], [2, -86, 1], [10, -58], [18, -38], [15, -14]]), { raw: 1, c: ['#ffd670', '#ffd670', '#ffd670'] }); form(g, ell(1, -20, 8, 13), { raw: 1, c: ['#fffdf2', '#fffdf2', '#fffdf2'] }); }, { d: .03, n: 1, glow: 1, cast: false }), 0, .12, .02, this.top);
    this.smoke = put(piece(70, 160, 35, 150, g => { g.strokeStyle = '#c4e2d6'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -6); g.bezierCurveTo(26, -44, -26, -76, 4, -128); g.stroke(); }, { d: .03, n: 1, cast: false }), 0, .14, .05, this.top); this.smoke.visible = false;
  }
  /** left: from 1 (new) to 0 (gone) */
  burn(w: number, left: number, lit: boolean, hurry: boolean): void {
    const h = Math.max(.09, left) * WAX; this.wax.scale.y = h; this.top.position.y = 1.2 + h; if (this.burns && !lit) this.out = w; this.burns = lit; this.flame.visible = lit;
    const q = hurry ? 1.7 : 1; this.flame.scale.set(1 + Math.sin(w * 11) * .06 * q, 1 + Math.sin(w * 7.3) * .08 * q + Math.sin(w * 17) * .05 * q, 1); this.flame.rotation.z = Math.sin(w * 4.1) * .07 * q; const u = (w - this.out) / 1.6; this.smoke.visible = u >= 0 && u < 1; if (this.smoke.visible) { this.smoke.position.y = .14 + u * .9; this.smoke.scale.set(1 - u * .5, 1, 1); }
    this.light.set(0, 1.55 + h, .55); this.localToWorld(this.light);
  }
}

// ---------------------------------------------------------------- The sheets of the crew
/** One sheet for each player, with a border in the colour. Nobody can see what is on it. */
export function buildPaper(color: string): Card {
  return piece(150, 116, 75, 58, g => { reseed(4); cut(g, [[-68, -50, 1], [0, -53], [67, -49, 1], [70, 0], [66, 51, 1], [2, 48], [-67, 52, 1], [-70, 2]], CREAM); g.strokeStyle = color; g.lineWidth = 7; g.strokeRect(-55, -38, 110, 76); g.font = '600 58px "Barlow Semi Condensed"'; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 4); }, { d: .05, n: 2 });
}

// ---------------------------------------------------------------- The line with the drafts
/** A nail with a round head. Its tip is the pivot, and it points away from the camera. */
export function buildNail(color: string): THREE.Group {
  const G = new THREE.Group(), head = mesh(new THREE.CylinderGeometry(.075, .075, .035, 18), lambert({ color: toColor(color), emissive: toColor(color), emissiveIntensity: .25 })), rim = mesh(new THREE.CylinderGeometry(.092, .092, .022, 18), lambert({ color: toColor(INK) })), pin = mesh(new THREE.CylinderGeometry(.014, .006, .22, 6), lambert({ color: toColor('#8390b8') }));
  for (const [m, z] of [[head, .125], [rim, .11], [pin, 0]] as const) { m.rotation.x = Math.PI / 2; m.position.z = z; G.add(m); } return G;
}
const PEG: Tones = ['#e6bb8e', '#c08a5e', '#7e4732'];
const buildPeg = (c: Tones): Card => { const p = piece(54, 120, 27, 42, g => { cut(g, box(-18, -36, 36, 102), c); g.fillStyle = INK; g.fillRect(-18, -4, 36, 6); g.fillRect(-2, 2, 4, 64); }, { d: .1, n: 1, k: 1.2, glow: .3, cast: false, recv: false }); p.inner.scale.setScalar(1 / 3); p.inner.position.multiplyScalar(1 / 3); return p; };
/** A peg in the colour of a player. It holds on to the lower edge of a sheet that takes no nails. */
export function buildVote(color: string): THREE.Group { const G = new THREE.Group(), p = buildPeg([mix(color, '#ffffff', .25), color, mix(color, INK, .5)]); p.rotation.z = Math.PI; p.position.set(0, .01, .05); G.add(p); return G; }
/** One draft on the line. Its size is one unit of width. The board is there from the start, only the picture on it changes. */
export class Draft extends THREE.Group {
  private boards = new Map<Part, Card>(); private plate: Card; private pegs = new THREE.Group(); shown: Drawing | null = null; /** Canvas pixels for each unit of the sheet */ sharp = 0; private numbers: THREE.CanvasTexture[];
  constructor(numbers: THREE.CanvasTexture[]) {
    super(); this.numbers = numbers;
    for (const p of PARTS) { const h = HIGH[p] / 10, c = drawing(100, h, g => { g.fillStyle = CREAM[0]!; g.fillRect(0, 0, 100, h); }, 1), b = cardboard(c, 100, h, 50, 0, { d: .035, n: 2, glow: .34, cast: false, recv: false }); b.visible = false; this.boards.set(p, b); this.add(b); }
    this.plate = cardboard(numbers[0]!.image as HTMLCanvasElement, 100, 100, 50, 50, { map: numbers[0], d: .1, n: 1, glow: .34, cast: false, recv: false }); this.add(this.plate);
    const a = buildPeg(PEG), b = buildPeg(PEG); a.rotation.z = .08; b.rotation.z = -.06; this.pegs.add(a, b); this.add(this.pegs);
  }
  /** Paints the picture. It takes some milliseconds, so the stage does only one in each frame. */
  show(part: Part, d: Drawing, i: number, k: number): void { if (this.shown !== d || this.sharp !== k) { this.shown = d; this.sharp = k; const B = this.boards.get(part)!, old = B.map; B.show(textureOf(paintPart(part, d, k))); old.dispose(); for (const [p, b] of this.boards) b.visible = p === part; } this.plate.show(this.numbers[i]!); }
  /** The plate with the number is at the top left corner, and it has the same size on each part. */
  tag(size: number, on: boolean): void { this.plate.visible = on; this.plate.scale.setScalar(size); this.plate.position.set(-.5 + size * .12, -size * .34, .06); }
  /** Two pegs hold it on the line. */
  pinned(on: boolean, size: number, part: Part): void { this.pegs.visible = on; this.pegs.children.forEach((m, i) => { m.scale.setScalar(size); m.position.set(part === 'hull' ? (i ? .455 : -.33) : i ? .4 : -.32, i && part === 'hull' ? -.03 : 0, .03); }); }
}
export const numberPlates = (n: number): THREE.CanvasTexture[] => Array.from({ length: n }, (_, i) => textureOf(drawing(100, 100, g => { g.translate(50, 50); form(g, ell(0, 0, 46, 44, 0, 14), { c: ['#ffe28a', '#ffd670', '#b07838'] }); g.font = '600 66px "Barlow Semi Condensed"'; g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 0, 4); }, 1.6)));

/** The bottle for the baptism of the ship. Its middle is the pivot. */
export const buildBottle = (): Card => piece(60, 130, 30, 70, g => { cut(g, [[-20, 48, 1], [20, 48, 1], [21, -4], [9, -26], [9, -52, 1], [-9, -52, 1], [-9, -26], [-21, -4]], ['#4cb89c', '#1f9486', '#126068']); cut(g, box(-11, -62, 22, 14), WOOD); cut(g, box(-20, 4, 40, 28), CREAM); g.fillStyle = '#bd3b3a'; g.fillRect(-14, 12, 28, 4); g.fillRect(-14, 20, 20, 4); }, { d: .16, n: 4 });
/** Pieces that fly away: shavings of wood, foam, glass */
export const buildBits = (n: number): THREE.Mesh[] => { const G = new THREE.PlaneGeometry(.2, .12), C = ['#fffdf2', '#ffd670', '#4cb89c', '#dcae80'].map(c => lambert({ color: toColor(c), side: THREE.DoubleSide })); reseed(9); return Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(G, C[i % 4]); m.scale.setScalar(rr(.7, 1.5)); m.visible = false; return m; }); };
