// Paints what the players have drawn. The phone uses it for the sheet under the finger, and the TV for the parts of the ship, so both look the same.
// All values are units of the sheet: 1000 wide, and as high as HIGH tells.
import { HIGH, PAINTS, PENS, readStroke, type Dot, type Drawing, type Part, type Stroke } from '../shared/drawing.ts';
import { WATER, hullOutline } from './hull.ts';
import { reseed, rr, sp, type G2 } from './paintbox.js';

type Outline = readonly (readonly number[])[];
const SAIL: Outline = [[8, 10, 1], [992, 10, 1], [974, 340], [992, 672, 1], [916, 640], [750, 674], [584, 640], [416, 674], [250, 640], [84, 674], [8, 672, 1], [26, 340]];
const FLAG: Outline = [[8, 24, 1], [260, 10], [520, 30], [760, 14], [992, 28, 1], [984, 340], [992, 640, 1], [740, 654], [500, 634], [250, 656], [8, 642, 1], [14, 330]];
const FIGURE: Outline = [[10, 14, 1], [520, 8], [988, 12, 1], [992, 500], [986, 990, 1], [480, 994], [12, 988, 1], [8, 500]];
/** A barrel from its back end to its mouth: place along it, and radius. The cannons on the TV are round and use the same numbers. */
export const BARREL: readonly (readonly [x: number, r: number])[] = [[8, 6], [24, 46], [62, 60], [98, 48], [118, 70], [124, 184], [188, 188], [196, 166], [430, 146], [434, 164], [486, 162], [490, 140], [800, 110], [806, 126], [842, 124], [848, 108], [900, 128], [938, 166], [984, 170], [992, 156]];
/** Radius of the hole */
export const MUZZLE = 92;
const CANNON: Outline = [...BARREL.map(([x, r]) => [x, 200 - r, 1]), ...[...BARREL].reverse().map(([x, r]) => [x, 200 + r, 1])];
/** The edge of a part */
export const outlineOf = (part: Part): number[][] => sp(part === 'hull' ? hullOutline() : part === 'sail' ? SAIL : part === 'flag' ? FLAG : part === 'cannon' ? CANNON : FIGURE);
const trace = (g: G2, P: Outline) => { g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0]!, q[1]!) : g.moveTo(q[0]!, q[1]!)); g.closePath(); };
const PLANKS = ['#d9ad80', '#d0a274', '#dfb58a', '#c99a6c'];

/** The part before anybody paints it */
export function paintBlank(g: G2, part: Part, whole = false): void {
  const H = HIGH[part], P = outlineOf(part); g.save(); if (!whole) { trace(g, P); g.clip(); } g.fillStyle = part === 'hull' ? '#cfa173' : part === 'figure' ? '#fbf0d6' : part === 'cannon' ? '#c3c6d6' : '#f7ead0'; g.fillRect(0, 0, 1000, H);
  if (part === 'hull') { reseed(31); for (let y = 6, r = 0; y < H; y += 32, r++) for (let x = -rr(0, 160); x < 1000;) { const w = rr(120, 240); g.fillStyle = PLANKS[Math.floor(rr(0, 4))]!; g.fillRect(x, y, w - 2, 30); x += w; } }
  g.restore();
}
/** What lies over the paint: joints of the planks, seams of the cloth. So it stays wood and cloth. */
export function paintSeams(g: G2, part: Part, whole = false): void {
  const H = HIGH[part], P = outlineOf(part); g.save(); trace(g, P); g.save(); if (!whole) g.clip();
  if (part === 'hull') {
    g.strokeStyle = 'rgba(74,38,30,.30)'; g.lineWidth = 2; for (let y = 37; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(1000, y); g.stroke(); }
    if (!whole) { g.fillStyle = 'rgba(16,40,86,.20)'; g.fillRect(0, WATER, 1000, H); g.strokeStyle = 'rgba(251,240,214,.55)'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= 1000; x += 10) g.lineTo(x, WATER + Math.sin(x / 15) * 3); g.stroke(); }   // Below this line is water later.
  }
  if (part === 'sail') { g.strokeStyle = 'rgba(138,122,154,.32)'; g.lineWidth = 5; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(1000 * i / 6, 0); g.lineTo(1000 * i / 6, H); g.stroke(); } const S = g.createLinearGradient(0, 0, 0, H * .24); S.addColorStop(0, 'rgba(74,68,104,.30)'); S.addColorStop(1, 'rgba(74,68,104,0)'); g.fillStyle = S; g.fillRect(0, 0, 1000, H * .24); }
  if (part === 'cannon') {   // light from above, and the edges of the rings: So it stays round and of iron.
    const S = g.createLinearGradient(0, 0, 0, H); for (const [at, c] of [[0, 'rgba(255,253,242,0)'], [.2, 'rgba(255,253,242,.30)'], [.34, 'rgba(255,253,242,0)'], [.62, 'rgba(27,24,54,0)'], [1, 'rgba(27,24,54,.42)']] as const) S.addColorStop(at, c); g.fillStyle = S; g.fillRect(0, 0, 1000, H);
    g.strokeStyle = 'rgba(27,24,54,.42)'; g.lineWidth = 6; for (const x of [121, 192, 432, 488, 803, 845]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  }
  g.restore(); if (part !== 'figure' && !whole) { trace(g, P); g.strokeStyle = 'rgba(27,24,54,.55)'; g.lineWidth = part === 'hull' ? 4 : 5; g.lineJoin = 'round'; g.stroke(); }
  if (part === 'hull') { const top = hullOutline().slice(0, 71); g.lineCap = g.lineJoin = 'round'; for (const [c, w] of [['#7e4732', 15], ['#f2bd5c', 9]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const [x, y] of top) g.lineTo(x, y + 5); g.stroke(); } }
  g.restore();
}

/** One canvas with the strokes, without the part under it. It paints a stroke while it grows, or a finished one. */
export class Ink {
  readonly canvas = document.createElement('canvas'); private g: G2;
  /** The colour from the bucket, or null */
  fill: string | null = null;
  constructor(private part: Part, private k: number) { this.canvas.width = Math.ceil(1000 * k); this.canvas.height = Math.ceil(HIGH[part] * k); this.g = this.canvas.getContext('2d')!; }
  clear(): void { this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.canvas.width, this.canvas.height); this.fill = null; }
  all(d: Drawing): void { this.clear(); for (const s of d) this.add(readStroke(s)); }
  add(s: Stroke, from = 0): void {
    const { g, k } = this, w = PENS['abc'.indexOf(s.tool)] ?? PENS['xyz'.indexOf(s.tool)]! * 1.5, P = s.dots; if (s.tool === 'f') { this.fill = PAINTS[s.color]!; return; } if (P.length <= from) return;
    g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = 'xyz'.includes(s.tool) ? 'destination-out' : 'source-over'; g.strokeStyle = g.fillStyle = PAINTS[s.color]!; g.lineWidth = w; g.lineCap = g.lineJoin = 'round';
    // Soft curves: from the middle between two points to the next middle. The point itself pulls the line.
    const middle = (a: Dot, b: Dot): Dot => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.beginPath(); if (!from) { g.arc(P[0]![0], P[0]![1], w / 2, 0, 7); g.fill(); g.beginPath(); }
    const i0 = Math.max(1, from); let a: Dot = i0 < 2 ? P[0]! : middle(P[i0 - 2]!, P[i0 - 1]!); g.moveTo(a[0], a[1]); for (let i = i0; i < P.length; i++) { a = middle(P[i - 1]!, P[i]!); g.quadraticCurveTo(P[i - 1]![0], P[i - 1]![1], a[0], a[1]); } const e = P[P.length - 1]!; g.lineTo(e[0], e[1]); g.stroke(); g.globalCompositeOperation = 'source-over';
  }
  /** Paints colour and strokes on the part. The canvas behind g has units of the sheet. */
  put(g: G2): void { if (this.fill) { g.fillStyle = this.fill; g.fillRect(0, 0, 1000, HIGH[this.part]); } g.drawImage(this.canvas, 0, 0, 1000, HIGH[this.part]); }
}
export const layer = (part: Part, k: number, paint: (g: G2) => void): HTMLCanvasElement => { const c = document.createElement('canvas'); c.width = Math.ceil(1000 * k); c.height = Math.ceil(HIGH[part] * k); const g = c.getContext('2d')!; g.scale(k, k); paint(g); return c; };
export const clipTo = (g: G2, part: Part): void => { trace(g, outlineOf(part)); g.clip(); };

/** A finished part: k is canvas pixels for each unit. whole: without an edge, because the hull of the ship has its own. */
export function paintPart(part: Part, d: Drawing, k: number, whole = false): HTMLCanvasElement {
  const ink = new Ink(part, k); ink.all(d);
  return layer(part, k, g => { paintBlank(g, part, whole); g.save(); if (!whole) clipTo(g, part); ink.put(g); g.restore(); paintSeams(g, part, whole); });
}
/** The colour from the bucket, or null */
export function bucket(d: Drawing | undefined): string | null { let c: string | null = null; for (const s of d ?? []) if (s[0] === 'f') c = PAINTS[readStroke(s).color]!; return c; }
/** The figurehead, cut out of its sheet with a small border of paper. What the lines close in stays paper too. The size is in units of the sheet. */
export function cutOut(d: Drawing, k: number): { canvas: HTMLCanvasElement; w: number; h: number } | null {
  const E = extent(d); if (!E) return null; const R = 22, w = E[2] - E[0] + R * 2, h = E[3] - E[1] + R * 2, ink = new Ink('figure', k); ink.all(d);
  const make = (q: number) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * q); c.height = Math.ceil(h * q); return c; }, put = (g: CanvasRenderingContext2D, q: number, dx = 0, dy = 0) => g.drawImage(ink.canvas, (R - E[0] + dx) * q, (R - E[1] + dy) * q, 1000 * q, 1000 * q);
  const canvas = make(k), g = canvas.getContext('2d')!; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; put(g, k, Math.cos(a) * (R - 4), Math.sin(a) * (R - 4)); }
  // A small picture is enough to find what is outside: It flows in from the edge.
  { const q = Math.min(1, 160 / Math.max(w, h)), c = make(q), s = c.getContext('2d', { willReadFrequently: true })!; s.drawImage(canvas, 0, 0, c.width, c.height); const W = c.width, H = c.height, I = s.getImageData(0, 0, W, H), out = new Uint8Array(W * H), L: number[] = [];
    const go = (x: number, y: number) => { const i = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || out[i] || I.data[i * 4 + 3]! > 90) return; out[i] = 1; L.push(i); }; for (let x = 0; x < W; x++) { go(x, 0); go(x, H - 1); } for (let y = 0; y < H; y++) { go(0, y); go(W - 1, y); }
    while (L.length) { const i = L.pop()!, x = i % W, y = (i - x) / W; go(x - 1, y); go(x + 1, y); go(x, y - 1); go(x, y + 1); } for (let i = 0; i < out.length; i++) I.data[i * 4 + 3] = out[i] ? 0 : 255; s.putImageData(I, 0, 0); g.drawImage(c, 2, 2, c.width - 4, c.height - 4, w * k * 2 / W, h * k * 2 / H, w * k * (W - 4) / W, h * k * (H - 4) / H); }
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fffaf0'; g.fillRect(0, 0, canvas.width, canvas.height); g.globalCompositeOperation = 'source-over'; put(g, k); return { canvas, w, h };
}
/** The place of all strokes on the sheet: left, top, right, bottom. Null when there are none */
export function extent(d: Drawing): [number, number, number, number] | null {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const s of d) { const { tool, dots } = readStroke(s), r = (PENS['abc'.indexOf(tool)] ?? -1) / 2; if (r > 0) for (const [x, y] of dots) { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); } }
  return x1 < x0 ? null : [Math.max(0, x0), Math.max(0, y0), Math.min(1000, x1), Math.min(1000, y1)];
}
