// Turns the voice of the speech model into a figure. It is the same chain as in tools/voices.py, so a live sentence sounds like a recording.
import type { Who } from '../../shared/show.ts';

/** pitch: how much higher than the model. tempo: how much faster after that. wobble and shake: how often in a second, and how much. echo: seconds and loudness. lowest: nothing below this frequency */
export interface Figure { pitch: number; tempo: number; wobble?: [number, number]; shake?: [number, number]; echo?: readonly [number, number][]; lowest: number }
const KRAKEEL: Figure = { pitch: 1.42, tempo: .75, wobble: [9, .18], shake: [34, .35], lowest: 280 };
/** All others are one of these. */
export const FIGURES: Partial<Record<Who, Figure>> = {
  krakeel: KRAKEEL,
  ironTooth: { pitch: .8, tempo: 1.12, shake: [38, .22], lowest: 90 },
  oracle: { pitch: .84, tempo: 1.02, echo: [[.08, .13], [.16, .07]], lowest: 80 },
};
export const figureOf = (who: Who): Figure => FIGURES[who] ?? KRAKEEL;

/** Longer or shorter without another pitch: It takes pieces from the sound, and puts each one where it fits best to the one before. */
export function stretch(x: Float32Array, tempo: number, rate: number): Float32Array {
  const size = 2 * Math.round(rate * .023), half = size / 2, out = new Float32Array(Math.ceil(x.length / tempo) + size), near = Math.round(half * .8); if (tempo === 1 || x.length < size * 2) return x;
  let at = 0, end = 0;
  for (let k = 0; ; k++) {
    const goal = Math.round(k * half * tempo); if (goal + size + near >= x.length && k) break;
    if (k) { // Here the last piece would go on. The new one looks for the place that is most like it.
      const like = at + half; let best = -Infinity, found = goal;
      for (let i = Math.max(0, goal - near); i <= Math.min(x.length - size, goal + near); i += 2) { let s = 0, e = 1e-6; for (let j = 0; j < half; j += 3) { s += x[i + j]! * x[like + j]!; e += x[i + j]! ** 2; } if ((s /= Math.sqrt(e)) > best) { best = s; found = i; } }
      at = found;
    }
    for (let j = 0; j < size && at + j < x.length; j++) out[k * half + j]! += x[at + j]! * (k || j >= half ? .5 - .5 * Math.cos(Math.PI * j / half) : 1); end = k * half + half;
  }
  // The last piece has no partner that fades in, so the rest comes as it is.
  for (let j = 0; at + half + j < x.length && end + j < out.length; j++) out[end + j] = x[at + half + j]!; return out.subarray(0, Math.min(out.length, end + Math.max(0, x.length - at - half)));
}

/** Takes away the silence at both ends. */
function trim(x: Float32Array): Float32Array { let a = 0, b = x.length; while (a < b && Math.abs(x[a]!) < .006) a++; while (b > a && Math.abs(x[b - 1]!) < .006) b--; return x.subarray(a, b); }

/** Butterworth high-pass of second order */
function above(x: Float32Array, fq: number, rate: number): void {
  const w = Math.tan(Math.PI * fq / rate), n = 1 / (1 + Math.SQRT2 * w + w * w), b = 2 * (w * w - 1) * n, c = (1 - Math.SQRT2 * w + w * w) * n; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i]!, y = n * (v - 2 * x1 + x2) - b * y1 - c * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; }
}

/** What the model says, as this figure. A higher pitch is only a higher rate. */
export function perform(raw: Float32Array, modelRate: number, f: Figure): { sound: Float32Array; rate: number } {
  const rate = Math.round(modelRate * f.pitch), calm = stretch(trim(raw), f.tempo, rate), tail = f.echo ? Math.round(rate * (f.echo.at(-1)![0] + .05)) : 0, x = new Float32Array(calm.length + tail);
  if (f.wobble) { const [fq, much] = f.wobble, most = rate * .005 * much; for (let i = 0; i < calm.length; i++) { const p = Math.max(0, i - most * (.5 + .5 * Math.sin(2 * Math.PI * fq * i / rate))), k = Math.floor(p), u = p - k; x[i] = calm[k]! * (1 - u) + (calm[k + 1] ?? 0) * u; } } else x.set(calm);
  if (f.shake) { const [fq, much] = f.shake; for (let i = 0; i < x.length; i++) x[i]! *= 1 - much / 2 + much / 2 * Math.sin(2 * Math.PI * fq * i / rate); }
  if (f.echo) { const dry = x.slice(); for (const [s, v] of f.echo) { const d = Math.round(s * rate); for (let i = d; i < x.length; i++) x[i]! += dry[i - d]! * v; } }
  above(x, f.lowest, rate);
  let sum = 0, n = 0; for (const v of x) if (Math.abs(v) > .02) { sum += v * v; n++; } const loud = n ? .32 / Math.sqrt(sum / n) : 0, edge = Math.round(rate * .01);
  for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i]! * loud) * .92 * Math.min(1, i / edge, (x.length - 1 - i) / edge); return { sound: x, rate };
}

/** A sound file with 16 bit */
export function wav(x: Float32Array, rate: number): Buffer {
  const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i]!)) * 32767), 44 + i * 2); return b;
}
