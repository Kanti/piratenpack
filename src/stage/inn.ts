// Paintings from the inside of the tavern. The phone puts them on a flat canvas, and the TV cuts them out and stands them in the room.
import { INK, TAU, barrel, beam, ell, form, reseed, rr, sp, type G2, type Point, type Tones } from './paintbox.js';

const cut = (g: G2, P: readonly Point[], c: Tones, ink = 4) => form(g, sp(P), { c, ink, n: 8 });
const plain = (g: G2, P: readonly Point[], c: string) => form(g, sp(P), { raw: 1, c: [c, c, c] });
const box = (x: number, y: number, w: number, h: number): Point[] => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];
export const WOODS: Tones[] = [['#8a5a4c', '#7e4732', '#4a2648'], ['#a8704a', '#96603f', '#4c2c48'], ['#b98258', '#a8704a', '#5a3450']];

/** Light of a lantern: rings of warm paper, one on top of the other. shadow: canvas pixels per point */
export function lampLight(g: G2, x: number, y: number, R: number, shadow: number): void {
  reseed(11); const C = ['#6a3a3c', '#8a4c3c', '#b06a3e', '#d8914a', '#f6b85e'];
  C.forEach((c, i) => { const r = R * (1 - i * .19); g.save(); g.shadowColor = 'rgba(8,8,34,.34)'; g.shadowBlur = 11 * shadow; g.shadowOffsetX = -3 * shadow; g.shadowOffsetY = 5 * shadow; g.fillStyle = c; g.beginPath(); sp(Array.from({ length: 11 }, (_, n) => { const a = n / 11 * TAU; return [x + Math.cos(a) * r * rr(.92, 1.06), y + Math.sin(a) * r * rr(.92, 1.06)]; })).forEach((q, n) => n ? g.lineTo(q[0]!, q[1]!) : g.moveTo(q[0]!, q[1]!)); g.fill(); g.restore(); });
}
/** A lantern on its chain. (x, y) is the hook at the top. */
export function lantern(g: G2, x: number, y: number, chain = 60): void {
  g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + chain); g.stroke(); const t = y + chain, iron: Tones = ['#6a6a88', '#4a4468', '#1b1836'];
  cut(g, [[x - 26, t + 26, 1], [x - 12, t, 1], [x + 12, t, 1], [x + 26, t + 26, 1]], iron); cut(g, [[x - 21, t + 24, 1], [x + 21, t + 24, 1], [x + 17, t + 78, 1], [x - 17, t + 78, 1]], ['#fff3b0', '#ffd670', '#f6a54e']);
  cut(g, [[x, t + 34], [x + 9, t + 54], [x, t + 66], [x - 9, t + 54]], ['#fffdf2', '#fffdf2', '#ffd670'], 0); beam(g, x, t + 24, x, t + 78, 4, iron, 0); cut(g, box(x - 24, t + 76, 48, 11), iron);
}
/** A small window. Outside it is night. (x, y) is the middle. */
export function nightWindow(g: G2, x: number, y: number, w: number, h: number): void {
  const X = x - w / 2, Y = y - h / 2; cut(g, box(X - 12, Y - 12, w + 24, h + 24), WOODS[1]!); g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip();
  plain(g, box(X, Y, w, h), '#16264e'); plain(g, ell(x + w * .16, y - h * .12, w * .56, w * .56), '#1c2f5c'); plain(g, ell(x + w * .16, y - h * .12, w * .38, w * .38), '#28508a'); plain(g, ell(x + w * .16, y - h * .12, w * .22, w * .22), '#fbf0d6');
  for (const [a, b] of [[.14, .16], [.10, .56], [.86, .82], [.32, .34], [.90, .12]] as const) plain(g, ell(X + a * w, Y + b * h, 3.2, 3.2), '#ffd670'); g.restore(); beam(g, x, Y, x, Y + h, 9, WOODS[1]!, 3); beam(g, X, y, X + w, y, 9, WOODS[1]!, 3); cut(g, box(X - 20, Y + h + 8, w + 40, 13), WOODS[2]!);
}
export function mug(g: G2, x: number, y: number, s = 1): void {
  g.strokeStyle = '#6a6a88'; g.lineWidth = 7 * s; g.beginPath(); g.arc(x + 19 * s, y - 20 * s, 11 * s, -1.4, 1.4); g.stroke(); cut(g, box(x - 17 * s, y - 40 * s, 34 * s, 40 * s), ['#c88a5c', '#a8704a', '#5a3450']); for (const k of [-32, -12]) plain(g, box(x - 18 * s, y + k * s, 36 * s, 5 * s), '#6a6a88');
  cut(g, [[x - 20 * s, y - 38 * s], [x - 16 * s, y - 49 * s], [x - 4 * s, y - 52 * s], [x + 9 * s, y - 51 * s], [x + 20 * s, y - 42 * s], [x + 13 * s, y - 34 * s], [x - 11 * s, y - 34 * s]], ['#fffdf2', '#fbf0d6', '#d9c49c'], 3);
}
const GLASS: Tones[] = [['#4cb89c', '#1f9486', '#126068'], ['#e8693f', '#bd3b3a', '#7c2c44'], ['#7cbcc4', '#3f82a8', '#1c2f5c'], ['#a694c8', '#6d5a9a', '#4a2648'], ['#ffd670', '#e8b021', '#9a6428']];
function bottle(g: G2, x: number, y: number, h: number, n: number): void {
  const w = n % 3 ? 13 : 18; cut(g, [[x - w, y, 1], [x - w, y - h * .56], [x - 6, y - h * .74], [x - 6, y - h, 1], [x + 6, y - h, 1], [x + 6, y - h * .74], [x + w, y - h * .56], [x + w, y, 1]], GLASS[n % GLASS.length]!); plain(g, box(x - w + 2, y - h * .44, 2 * w - 4, h * .22), '#fbf0d6'); cut(g, box(x - 7, y - h - 8, 14, 10), WOODS[2]!, 3);
}
/** A board with bottles and mugs. (x, y): left end of the board, w: its length */
export function shelf(g: G2, x: number, y: number, w: number, seed: number): void {
  reseed(seed); let n = seed; for (let q = x + 24; q < x + w - 16; n++) { if (n % 5 === 3) { mug(g, q + 6, y, .95); q += 54; } else { bottle(g, q, y, rr(66, 96), n); q += rr(33, 42); } }
  cut(g, box(x, y, w, 14), WOODS[2]!); for (const q of [x + 18, x + w - 30]) cut(g, [[q, y + 14, 1], [q + 12, y + 14, 1], [q + 10, y + 34, 1], [q + 2, y + 34, 1]], WOODS[0]!);
}
/** Boards of a wall. They stand side by side. */
export function boards(g: G2, x: number, y: number, w: number, h: number, step = 74): void {
  reseed(5); for (let q = x, i = 0; q < x + w; q += step, i++) { plain(g, box(q, y, step + 1, h), ['#4a2648', '#54303f', '#4a2648', '#5a3440'][i % 4]!); plain(g, box(q, y, 4, h), '#2c1a34'); for (const k of [.12, .9]) plain(g, ell(q + step / 2, y + h * k, 4, 4), '#2c1a34'); }
}
/** The notice for new sailors, with a nail */
export function notice(g: G2, x: number, y: number, w: number, h: number): void {
  cut(g, [[x, y, 1], [x + w, y - 5, 1], [x + w - 4, y + h, 1], [x + w * .5, y + h - 5, 1], [x + 5, y + h + 3, 1]], ['#fffdf2', '#fbf0d6', '#d9c49c']); plain(g, ell(x + w / 2, y + 8, 5, 5), '#bd3b3a');
  for (const k of [.42, .58, .74]) plain(g, box(x + w * .16, y + h * k, w * (k > .7 ? .4 : .66), 5), '#8c96b0'); plain(g, box(x + w * .2, y + h * .2, w * .6, 9), INK);
}
export { barrel };
