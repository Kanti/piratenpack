// What a player can leave for one evening: a photo for the wanted poster, and an own cry for a victory.
// Nobody must do it. Only the server and the TV of the party have them, and after the evening both are gone, also from the disk.
export type Keepsake = 'face' | 'cry';
/** Pixels of the photo, in the shape of the picture on the poster, and the most characters of its message */
export const FACE = { w: 240, h: 206, longest: 16_000 };
/** Samples and seconds of a cry. pause: the TV waits so long until the next sentence. */
export const CRY = { rate: 11_025, most: 1.6, pause: .25, longest: 23_600 };
export const isFace = (v: unknown): v is string => typeof v === 'string' && v.length <= FACE.longest && /^data:image\/jpeg;base64,[A-Za-z0-9+/]{80,}={0,2}$/.test(v);
export const isCry = (v: unknown): v is string => typeof v === 'string' && v.length <= CRY.longest && v.length % 4 === 0 && /^[A-Za-z0-9+/]{400,}={0,2}$/.test(v);

// One byte for each sample, with small steps where it is quiet. That is the sound of an old telephone, and good enough for a pirate.
const MU = 255, small = (x: number): number => Math.round((Math.sign(x) * Math.log1p(MU * Math.min(1, Math.abs(x))) / Math.log1p(MU) * .5 + .5) * 255), large = (b: number): number => { const y = b / 255 * 2 - 1; return Math.sign(y) * (Math.exp(Math.abs(y) * Math.log1p(MU)) - 1) / MU; };
/** Cuts the silence away, makes it loud, and packs it. null: nobody has shouted. */
export function packCry(x: Float32Array, rate: number): string | null {
  const step = Math.round(rate * .02), E: number[] = []; for (let i = 0; i + step <= x.length; i += step) { let s = 0; for (let j = i; j < i + step; j++) s += x[j]! ** 2; E.push(Math.sqrt(s / step)); }
  const top = Math.max(0, ...E); if (top < .015) return null; const loud = (v: number) => v > Math.max(.008, top * .12), first = E.findIndex(loud); let last = first; const ends = first + CRY.most / .02; E.forEach((v, i) => { if (loud(v) && i < ends) last = i; });
  const from = Math.max(0, first - 2) * step, to = Math.min(x.length, (last + 5) * step, from + Math.floor(CRY.most * rate)), n = Math.floor((to - from) / rate * CRY.rate), y = new Float32Array(n), each = rate / CRY.rate; if (n < CRY.rate * .1) return null;
  for (let i = 0; i < n; i++) { const a = Math.floor(from + i * each), b = Math.max(a + 1, Math.min(to, Math.floor(from + (i + 1) * each))); let s = 0; for (let j = a; j < b; j++) s += x[j]!; y[i] = s / (b - a); }
  let peak = 1e-4; for (const v of y) peak = Math.max(peak, Math.abs(v)); let text = ''; for (let i = 0; i < n; i++) text += String.fromCharCode(small(y[i]! / peak * .95 * Math.min(1, i / (CRY.rate * .008), (n - i) / (CRY.rate * .06)))); return btoa(text);
}
export function unpackCry(text: string): Float32Array<ArrayBuffer> { const s = atob(text), y = new Float32Array(s.length); for (let i = 0; i < s.length; i++) y[i] = large(s.charCodeAt(i)); return y; }
