// The colours that the crew looks for, and how the phone knows them in a picture. The light in a room changes each colour, so this is not strict.
export interface Tint { /** what the player reads */ ask: string; css: string; hint?: string }
export const TINTS = {
  red: { ask: 'etwas Rotes', css: '#dc3a30' }, yellow: { ask: 'etwas Gelbes', css: '#fccf3a' }, green: { ask: 'etwas Grünes', css: '#4da64a' }, blue: { ask: 'etwas Blaues', css: '#2f6fc4' },
  orange: { ask: 'etwas Oranges', css: '#f28a2c' }, pink: { ask: 'etwas in Rosa', css: '#ec7fb2', hint: 'Lila geht auch.' },
} as const satisfies Record<string, Tint>;
export type TintName = keyof typeof TINTS;
/** Everybody finds these four in a room. The other two come only in a large crew. */
export const EASY: readonly TintName[] = ['red', 'yellow', 'green', 'blue'], HARD: readonly TintName[] = ['orange', 'pink'];
export const colorsFor = (n: number): number => Math.max(3, Math.min(6, n));

/** hue in degrees, saturation and value from 0 to 1 */
export function hsv(r: number, g: number, b: number): [number, number, number] {
  const top = Math.max(r, g, b), low = Math.min(r, g, b), d = top - low; if (!d) return [0, 0, top / 255];
  const h = top === r ? (g - b) / d % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, d / top, top / 255];
}
/** from and to go around the circle of the hues. Skin and wood are pale orange, thus red and orange must be strong. */
const RANGES: Record<TintName, { from: number; to: number; strong: number; bright: number }> = {
  red: { from: 338, to: 16, strong: .55, bright: .24 }, orange: { from: 12, to: 42, strong: .62, bright: .5 }, yellow: { from: 38, to: 72, strong: .42, bright: .45 }, green: { from: 68, to: 172, strong: .24, bright: .14 }, blue: { from: 172, to: 256, strong: .30, bright: .15 }, pink: { from: 250, to: 348, strong: .17, bright: .28 },
};
export function fits(t: TintName, r: number, g: number, b: number): boolean { const [h, s, v] = hsv(r, g, b), q = RANGES[t]; return s >= q.strong && v >= q.bright && (q.from < q.to ? h >= q.from && h <= q.to : h >= q.from || h <= q.to); }
/** How much of the picture has this colour, from 0 to 1. d: red, green, blue and alpha of each point */
export function shareOf(t: TintName, d: ArrayLike<number>): number { let n = 0; for (let i = 0; i < d.length; i += 4) if (fits(t, d[i]!, d[i + 1]!, d[i + 2]!)) n++; return n / (d.length / 4 || 1); }
/** So much of the middle of the picture must have the colour. */
export const ENOUGH = .32;

/** A small photo for the TV. The server does not trust the phone, and it keeps no photo after the chapter. */
export const PHOTO = { size: 112, longest: 9000 };
export const isPhoto = (v: unknown): v is string => typeof v === 'string' && v.length <= PHOTO.longest && /^data:image\/jpeg;base64,[A-Za-z0-9+/]{80,}={0,2}$/.test(v);
