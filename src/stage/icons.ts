// Small paintings of things: what the trader sells, what is in a crate, what the crew can choose.
// TV and phones paint the same ones. Each picture is 200 x 200 points, and (0, 0) is its middle.
import { CREAM, GOLD, GREEN, INK, RED, TAU, barrel, beam, ell, form, reseed, skullArt, sp, type G2, type Point, type Tones } from './paintbox.js';
import { mug } from './inn.ts';

const WOOD: Tones = ['#dcae80', '#b98258', '#7e4732'], DARK: Tones = ['#a8704a', '#8a5a4c', '#4c2c48'], IRON: Tones = ['#a9b4d0', '#6a6a88', '#2c2140'], BLUE: Tones = ['#7cbcc4', '#3f82a8', '#1c2f5c'], GLASS: Tones = ['#4cb89c', '#1f9486', '#126068'], WHITE: Tones = ['#fffdf2', '#fbf0d6', '#d9c49c'], PLUM: Tones = ['#a694c8', '#6d5a9a', '#4a2648'];
const cut = (g: G2, P: readonly Point[], c: Tones, ink = 5) => form(g, sp(P), { c, ink, n: 14 });
const box = (x: number, y: number, w: number, h: number): Point[] => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];
const round = (g: G2, x: number, y: number, rx: number, ry: number, c: Tones, ink = 5, turn = 0) => form(g, ell(x, y, rx, ry, turn), { c, ink, n: 10 });
const line = (g: G2, P: readonly (readonly [number, number])[], color: string, wide: number) => { g.strokeStyle = color; g.lineWidth = wide; g.lineCap = g.lineJoin = 'round'; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
const turned = (g: G2, a: number, fn: () => void) => { g.save(); g.rotate(a); fn(); g.restore(); };

function telescope(g: G2, c: Tones, rim: Tones, dents = false): void {
  turned(g, -.5, () => { cut(g, box(-92, -17, 66, 34), rim); cut(g, box(-34, -23, 70, 46), c); cut(g, [[30, -28, 1], [84, -34, 1], [84, 34, 1], [30, 28, 1]], c); cut(g, box(80, -39, 16, 78), rim); cut(g, box(-40, -27, 12, 54), rim); cut(g, box(26, -32, 12, 64), rim); if (dents) { round(g, -4, 4, 13, 9, [c[1], c[2], INK], 3, .4); round(g, 56, -8, 11, 7, [c[1], c[2], INK], 3, -.3); line(g, [[6, -20], [14, -6], [4, 2]], INK, 4); } });
}
/** The star of the fame. It is cold and light, so nobody takes it for a coin. r: from the middle to a tip */
export const FAME: Tones = ['#c4f2ff', '#64c4ee', '#1f74ac'];
export const starOf = (r: number): Point[] => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .47 : r; return [Math.cos(a) * q, Math.sin(a) * q, 1]; });
const ICONS: Record<string, (g: G2) => void> = {
  star: g => { cut(g, starOf(92).map(([x, y]) => [x!, y! + 6, 1]), FAME, 8); },
  coin: g => { round(g, 0, 0, 84, 84, GOLD, 6); round(g, 0, 0, 60, 60, ['#ffe28a', '#f6b84e', '#b07838'], 4); skullArt(g, 0, 2, 78); },
  compass: g => { round(g, 0, 8, 80, 80, GOLD); round(g, 0, 8, 62, 62, WHITE, 4); round(g, 0, -84, 14, 13, GOLD); cut(g, [[0, -46, 1], [15, 8, 1], [0, 18, 1], [-15, 8, 1]], RED, 3); cut(g, [[0, 62, 1], [15, 8, 1], [0, 0, 1], [-15, 8, 1]], BLUE, 3); round(g, 0, 8, 7, 7, GOLD, 3); },
  telescope: g => telescope(g, IRON, DARK, true), golden: g => { telescope(g, ['#ffe9a8', '#ffd670', '#b07838'], ['#fff5bc', '#f6a54e', '#9a6428']); for (const [x, y, s] of [[-60, -40, 16], [70, 30, 13], [20, -78, 11]] as const) cut(g, [[x, y - s, 1], [x + s * .28, y - s * .28, 1], [x + s, y, 1], [x + s * .28, y + s * .28, 1], [x, y + s, 1], [x - s * .28, y + s * .28, 1], [x - s, y, 1], [x - s * .28, y - s * .28, 1]], WHITE, 3); },
  rum: g => { cut(g, [[-42, 88, 1], [42, 88, 1], [44, -4], [17, -40], [17, -78, 1], [-17, -78, 1], [-17, -40], [-44, -4]], GLASS); cut(g, box(-20, -96, 40, 22), WOOD); cut(g, [[-42, 14, 1], [43, 10, 1], [42, 62, 1], [-42, 66, 1]], WHITE, 4); skullArt(g, 0, 38, 40); },
  oilskin: g => { cut(g, [[-26, -62], [-58, -44], [-92, 34, 1], [-62, 46, 1], [-48, 8], [-60, 90, 1], [60, 90, 1], [48, 8], [62, 46, 1], [92, 34, 1], [58, -44], [26, -62]], ['#ffe27a', '#e8b021', '#9a6428']); cut(g, [[-30, -58], [-26, -92], [26, -92], [30, -58], [0, -40]], ['#ffd670', '#d89a1c', '#8a5a24']); line(g, [[0, -38], [0, 86]], '#9a6428', 5); for (const y of [-14, 22, 58]) round(g, 13, y, 6, 6, DARK, 3); },
  eyepatch: g => { line(g, [[-94, -30], [-40, -14], [40, -14], [94, -34]], INK, 15); cut(g, [[-50, -26, 1], [50, -30, 1], [46, 26], [0, 62], [-46, 28]], ['#4a4468', '#2c2140', '#1b1836']); line(g, [[-34, -14], [34, -17]], '#6a6a88', 4); skullArt(g, 0, 12, 40); },
  parrotFood: g => { cut(g, [[-58, 88], [-70, 10], [-40, -44], [40, -44], [70, 10], [58, 88], [0, 96]], WOOD); cut(g, [[-44, -46], [-54, -84, 1], [-16, -70, 1], [6, -90, 1], [22, -68, 1], [52, -82, 1], [42, -46]], WOOD); line(g, [[-44, -46], [44, -46]], '#bd3b3a', 12); for (const [x, y, c] of [[-24, 20, GOLD], [8, 6, RED], [30, 30, GREEN], [-6, 46, GREEN], [-34, 56, RED], [22, 62, GOLD]] as const) round(g, x, y, 11, 8, c, 3, x); },
  sabre: g => { turned(g, .7, () => { cut(g, [[-10, 34, 1], [-13, -30], [-30, -98, 1], [6, -58], [14, 34, 1]], ['#fffdf2', '#a9b4d0', '#6a6a88']); cut(g, [[-40, 42], [0, 30], [42, 42], [34, 56], [0, 48], [-36, 56]], GOLD); cut(g, box(-10, 48, 20, 42), RED); round(g, 0, 94, 14, 11, GOLD); }); },
  powder: g => { reseed(3); barrel(g, 0, 92, 126, 158); round(g, 0, 14, 40, 40, ['#4a4468', '#2c2140', '#1b1836']); skullArt(g, 0, 14, 48); line(g, [[0, -64], [16, -84], [40, -80], [52, -96]], '#fbf0d6', 7); round(g, 56, -96, 11, 11, ['#ffd670', '#f6a54e', '#e8693f'], 3); },
  amulet: g => { line(g, [[-52, -94], [-46, -30], [0, 6], [46, -30], [52, -94]], '#b07838', 9); round(g, 0, 42, 50, 50, GOLD); round(g, 0, 42, 32, 21, WHITE, 4); round(g, 0, 42, 15, 17, GREEN, 3); g.fillStyle = INK; g.beginPath(); g.arc(0, 42, 7, 0, TAU); g.fill(); },
  lockpick: g => { turned(g, -.7, () => { g.strokeStyle = INK; g.lineWidth = 26; g.beginPath(); g.arc(0, -62, 25, 0, TAU); g.stroke(); g.strokeStyle = '#8390b8'; g.lineWidth = 15; g.stroke(); cut(g, box(-9, -38, 18, 128), IRON); cut(g, box(6, 60, 34, 13), IRON); cut(g, box(6, 80, 24, 12), IRON); }); },
  fogWay: g => { for (const [x, y, k, c] of [[14, -44, .9, '#8390b8'], [-16, 2, 1.12, '#a9b4d0'], [12, 50, 1, '#d5dcea']] as const) cut(g, ([[-78, 18], [-70, -14], [-40, -20], [-22, -40], [16, -38], [34, -18], [66, -18], [80, 14], [40, 26], [-40, 26]] as Point[]).map(q => [x + q[0]! * k, y + q[1]! * k]), [c, c, '#5a6a98'], 5); },
  tomato: g => { round(g, 0, 12, 84, 74, ['#ff8a6a', '#d8503c', '#8e2433'], 9); g.strokeStyle = 'rgba(255,253,242,.7)'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.arc(0, 12, 58, 3.5, 4.3); g.stroke(); cut(g, [[0, -34, 1], [-22, -46], [-58, -40, 1], [-36, -62], [-40, -86, 1], [-12, -70], [2, -98, 1], [14, -70], [44, -84, 1], [36, -60], [60, -38, 1], [22, -46]], GREEN, 7); },
  mug: g => { mug(g, -8, 84, 3.3); },
  openWay: g => { cut(g, [[-58, -30], [-52, -62], [-20, -70], [4, -92], [36, -78], [64, -72], [74, -40], [48, -26], [-30, -24]], ['#6a6a98', '#4a4a7c', '#2c2140'], 5); cut(g, [[8, -34, 1], [30, -34, 1], [18, -8, 1], [34, -8, 1], [-4, 34, 1], [6, 2, 1], [-10, 2, 1]], GOLD, 4); for (const [y, c] of [[48, '#5a86b8'], [76, '#33588e']] as const) cut(g, [[-88, y, 1], [-66, y - 16], [-44, y], [-22, y - 16], [0, y], [22, y - 16], [44, y], [66, y - 16], [88, y, 1], [84, y + 20, 1], [-84, y + 20, 1]], [c, c, '#1e2f60'], 4); },
  reefWay: g => { cut(g, [[-92, 60, 1], [-60, 44], [-22, -84], [6, -92], [22, -60], [42, 36], [92, 58, 1], [40, 70], [-40, 72]], ['#8fa3c4', '#5d749c', '#2c3a66']); for (let i = 0; i < 5; i++) cut(g, [[-62 + i * 26, 66, 1], [-38 + i * 26, 66, 1], [-50 + i * 26, 92, 1]], WHITE, 4); },
  mapScrap: g => { cut(g, [[-84, -70, 1], [-30, -78, 1], [-12, -64, 1], [40, -80, 1], [80, -66, 1], [70, -30, 1], [86, 8, 1], [66, 40, 1], [74, 76, 1], [20, 66, 1], [-10, 82, 1], [-52, 68, 1], [-82, 80, 1], [-74, 30, 1], [-90, -10, 1], [-76, -36, 1]], ['#fbe6b0', '#e6c388', '#a87a4a']); g.setLineDash([13, 13]); line(g, [[-56, 40], [-30, 6], [4, 22], [26, -14]], '#7e4732', 7); g.setLineDash([]); line(g, [[32, -48], [62, -18]], '#bd3b3a', 11); line(g, [[62, -48], [32, -18]], '#bd3b3a', 11); },
};
export const paintIcon = (g: G2, name: string): void => ICONS[name]?.(g);
export const hasIcon = (name: string | undefined): name is string => !!name && name in ICONS;
/** More pictures. A chapter adds its own ones. */
export const addIcons = (more: Record<string, (g: G2) => void>): void => { Object.assign(ICONS, more); };
export { cut as cutIcon, box as boxIcon, round as roundIcon, line as lineIcon, WOOD, DARK, IRON, BLUE, GLASS, WHITE, PLUM, CREAM };
const cache = new Map<string, string>();
/** The picture as an address for an <img>, on its own cream paper */
export function iconUrl(name: string, size = 200): string {
  const key = `${name} ${size}`; let u = cache.get(key); if (u !== undefined) return u; if (!hasIcon(name)) return '';
  const c = document.createElement('canvas'), t = document.createElement('canvas'); c.width = c.height = t.width = t.height = size; const g = c.getContext('2d')!, q = t.getContext('2d')!, k = size / 220; q.setTransform(k, 0, 0, k, size / 2, size / 2); q.lineCap = q.lineJoin = 'round'; paintIcon(q as G2, name);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = 5 * k; g.drawImage(t, Math.cos(a) * r, Math.sin(a) * r); } g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fffdf2'; g.fillRect(0, 0, size, size); g.globalCompositeOperation = 'source-over'; g.drawImage(t, 0, 0);
  cache.set(key, u = c.toDataURL()); return u;
}
