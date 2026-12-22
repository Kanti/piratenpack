// Papier-Malkasten: ausgeschnittene Pappe mit Schlagschatten und heller Schnittkante.
// Übernommen aus dem Stil-Prototyp „Piraten-Bilderbuch in 2D“, Malweise Papier.
import { zufall } from '../spiele/riffslalom/regeln.ts';

export type P = [number, number, number?];       // [x, y, 1] ist eine Ecke
export type G = CanvasRenderingContext2D;
export interface Bild { c: HTMLCanvasElement; ox: number; oy: number; w: number; h: number }

export const TAU = Math.PI * 2, INK = '#1b1836';
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const sat = (x: number) => Math.min(1, Math.max(0, x));
export const sanft = (a: number, b: number, x: number) => { const k = sat((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const misch = (a: string, b: string, k: number) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i]!, sat(k))).toString(16).padStart(2, '0')).join(''); };

/** Kurve durch Punkte, mit den leicht kantigen Schnitten einer Schere. */
export function kurve(Q: P[], zu = true): [number, number][] {
  let L = 0; for (let i = 1; i < Q.length; i++) L += Math.hypot(Q[i]![0] - Q[i - 1]![0], Q[i]![1] - Q[i - 1]![1]);
  const schritt = L > 60 ? Math.min(30, Math.max(9, L / 15)) : Math.max(5, L / 7), n = Q.length, aus: [number, number][] = [];
  const an = (i: number) => zu ? Q[(i + n) % n]! : Q[Math.min(n - 1, Math.max(0, i))]!, m = zu ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const b = an(i), c = an(i + 1), a = b[2] ? b : an(i - 1), d = c[2] ? c : an(i + 2), k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / schritt));
    for (let j = 0; j < k; j++) {
      const t = j / k, f = (q: 0 | 1) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      aus.push([f(0), f(1)]);
    }
  }
  if (!zu) aus.push([Q[n - 1]![0], Q[n - 1]![1]]);
  return aus;
}
export const spur = (g: G, Q: readonly (readonly number[])[], zu = true) => { g.beginPath(); Q.forEach((p, i) => i ? g.lineTo(p[0]!, p[1]!) : g.moveTo(p[0]!, p[1]!)); if (zu) g.closePath(); };
export const oval = (x: number, y: number, a: number, b: number, n = 26, dreh = 0): [number, number][] => Array.from({ length: n }, (_, i) => { const t = i / n * TAU, c = Math.cos(t) * a, s = Math.sin(t) * b; return [x + c * Math.cos(dreh) - s * Math.sin(dreh), y + c * Math.sin(dreh) + s * Math.cos(dreh)]; });

/** Ein Stück Pappe: Fläche, Schatten, leichter Lichtverlauf, helle Kante. */
export function pappe(g: G, Q: readonly (readonly number[])[], farbe: string, innen?: (g: G) => void, tiefe = 1): void {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of Q) { x0 = Math.min(x0, p[0]!); y0 = Math.min(y0, p[1]!); x1 = Math.max(x1, p[0]!); y1 = Math.max(y1, p[1]!); }
  const s = Math.min(1, Math.min(x1 - x0, y1 - y0) / 90) * tiefe, T = g.getTransform(), t = Math.hypot(T.a, T.b);
  g.save(); spur(g, Q);
  g.shadowColor = 'rgba(8,8,34,.55)'; g.shadowBlur = (4 + 12 * s) * t; g.shadowOffsetX = -2.5 * s * t; g.shadowOffsetY = (2 + 6 * s) * t;
  g.fillStyle = farbe; g.fill(); g.shadowColor = 'transparent'; g.clip();
  const v = g.createLinearGradient(x1, y0, x0, y1); v.addColorStop(0, 'rgba(255,248,225,.13)'); v.addColorStop(1, 'rgba(12,8,44,.20)'); g.fillStyle = v; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (innen) innen(g);
  g.restore(); g.save(); spur(g, Q); g.clip(); g.translate(-1.1, 1.5); g.strokeStyle = 'rgba(255,250,232,.42)'; g.lineWidth = 1.7; spur(g, Q); g.stroke(); g.restore();
}
export const form = (g: G, Q: P[], farbe: string, innen?: (g: G) => void) => pappe(g, kurve(Q), farbe, innen);
export function strich(g: G, Q: P[], w: number, farbe: string): void { g.save(); g.strokeStyle = farbe; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; spur(g, kurve(Q, false), false); g.stroke(); g.restore(); }
export const kringel = (x: number, y: number, r: number, dreh: number, a0: number, seite = 1): P[] => Array.from({ length: 24 }, (_, i) => { const k = i / 23, a = a0 + seite * k * dreh * TAU, q = r * Math.pow(1 - k, .8); return [x + Math.cos(a) * q, y + Math.sin(a) * q * .82]; });

/** Malt einmal auf ein eigenes Blatt. Der Fußpunkt (0, 0) liegt unten in der Mitte. */
export function blatt(w: number, h: number, K: number, malen: (g: G) => void, boden = 20): Bild {
  const c = document.createElement('canvas'); c.width = Math.ceil(w * K); c.height = Math.ceil(h * K);
  const g = c.getContext('2d')!; g.scale(K, K); g.translate(w / 2, h - boden); malen(g);
  return { c, ox: w / 2, oy: h - boden, w, h };
}
export const stempel = (g: G, b: Bild, x: number, y: number, s = 1, sy = s, dreh = 0) => { g.save(); g.translate(x, y); if (dreh) g.rotate(dreh); g.scale(s, sy); g.drawImage(b.c, -b.ox, -b.oy, b.w, b.h); g.restore(); };

export function wolke(x: number, y: number, w: number, h: number, n: number, samen: number): P[] {
  const r = zufall(samen), Q: P[] = [[x - w * .56, y, 1]];
  for (let i = 0; i < n; i++) {
    const a = Math.PI - (i + .5) / n * Math.PI, X = x + Math.cos(a) * w * .5, Y = y - Math.sin(a) * h * (.82 + r() * .3), q = w / n * (.62 + r() * .22), t = Math.atan2(-Math.sin(a) * h, Math.cos(a) * w * .5);
    for (let k = -4; k <= 4; k++) { const b = t + k / 4 * 1.25; Q.push([X + Math.cos(b) * q, Math.min(y, Y + Math.sin(b) * q * .9)]); }
  }
  Q.push([x + w * .56, y, 1]); return Q;
}

/** Papierkorn als kachelbares Bild, das CSS über die ganze Szene legt. */
export function korn(): string {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d')!, D = g.createImageData(n, n), r = zufall(5);
  for (let i = 0; i < n * n; i++) { const v = 128 + (r() - .5) * 46; D.data[i * 4] = D.data[i * 4 + 1] = D.data[i * 4 + 2] = v; D.data[i * 4 + 3] = 255; }
  g.putImageData(D, 0, 0);
  g.globalAlpha = .10; for (let i = 0; i < 260; i++) { const x = r() * n, y = r() * n, a = r() * TAU, l = 6 + r() * 16; g.strokeStyle = r() < .5 ? '#fff' : '#000'; g.lineWidth = .8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 3, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  return c.toDataURL();
}
