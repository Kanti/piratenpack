// The colours of the graphic novel: less bright than paper, and a little warm. All drawings and all materials in the room use them.
const seen = new Map<string, string>(), parts = (h: string): number[] => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), pack = (p: readonly number[]): string => '#' + p.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const calm = (p: readonly number[], full: number, light: number): number[] => { const grey = p[0]! * .3 + p[1]! * .59 + p[2]! * .11; return p.map(v => (grey + (v - grey) * full) * light); };
/** The ink of all lines. It is also the cut edge and the back of each part. */
export const INKED = '#15111b';
/** A colour of the drawing in the colours of the graphic novel. Only gold keeps its full colour. All other text comes back as it is. */
export function tone(h: string): string {
  if (h[0] !== '#') return h; let c = seen.get(h); if (c) return c; const P = parts(h.length < 7 ? '#' + [1, 2, 3].map(i => h[i]! + h[i]!).join('') : h), gold = P[0]! > 225 && P[1]! > 165 && P[2]! < 150, [r, g, b] = calm(P, gold ? 1 : .74, gold ? .95 : .90) as [number, number, number];
  c = pack([r + (58 - r) * .10, g + (48 - g) * .10, b + (56 - b) * .10]); seen.set(h, c); return c;
}
/** The colours of the players stay easy to tell apart. */
export const bold = (h: string): string => pack(calm(parts(h), .80, .84));
