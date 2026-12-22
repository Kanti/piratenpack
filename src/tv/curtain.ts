// Clouds of cut paper close the picture and open it again. Behind them the stage changes from one scene to the next, so nobody sees a cut.
import { form, mix, reseed, rr, sat, sheet, type Point, type Tones } from '../stage/paintbox.js';
import { easeMore } from '../stage/path.ts';

const LAYERS: readonly { reach: number; late: number; c: Tones }[] = [
  { reach: .68, late: 0, c: ['#5a94b4', '#3f82a8', '#28508a'] }, { reach: .635, late: .12, c: ['#9ccfca', '#7cbcc4', '#3f82a8'] }, { reach: .59, late: .24, c: ['#fbf0d6', '#e6ead2', '#9ccfca'] }];

/** One half of the clouds, with its bumps to the right */
function cloud(n: number, c: Tones): HTMLCanvasElement {
  const [canvas, g] = sheet(1200, 1000, .8), edge = 1060; reseed(40 + n * 7); const bumps: { x: number; y: number; r: number }[] = [], P: Point[] = [[-60, -80, 1]];
  for (let y = -60; y < 1120;) { const r = rr(78, 128); bumps.push({ x: edge - r + rr(70, 118), y, r }); y += r * rr(1.1, 1.35); }
  for (let y = -80; y <= 1080; y += 5) { let x = edge - 60; for (const b of bumps) { const d = b.r * b.r - (y - b.y) ** 2; if (d > 0) x = Math.max(x, b.x + Math.sqrt(d)); } P.push([x, y, 1]); }
  P.push([-60, 1080, 1]); form(g, P, { raw: 1, c: [c[0], mix(c[0], c[1], .55), c[2]] });
  g.strokeStyle = c[1]; g.lineWidth = 15; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const x = edge - rr(120, 620), y = 70 + i * 140, r = rr(26, 48); g.beginPath(); for (let k = 0; k <= 26; k++) { const a = k / 26 * 8.4, q = r * (1 - k / 32); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); }
  return canvas;
}
export class Curtain {
  private box = document.createElement('div'); private halves: { el: HTMLElement; side: 1 | -1; late: number }[] = []; private shown = -1;
  /** Paint the paper style first. */
  constructor() {
    this.box.id = 'curtain'; this.box.hidden = true;
    LAYERS.forEach((L, n) => { for (const side of [-1, 1] as const) { const el = cloud(n * 2 + (side > 0 ? 1 : 0), L.c); el.style.cssText = `position:absolute;top:-3%;height:106%;width:${L.reach * 100}%;${side < 0 ? 'left:0' : 'right:0'}`; this.halves.push({ el, side, late: L.late }); this.box.append(el); } }); document.body.append(this.box); this.close(0);
  }
  /** 0 is open, 1 is closed */
  close(k: number): void {
    k = sat(k); if (k === this.shown) return; this.shown = k; this.box.hidden = k <= 0; if (k <= 0) return;
    for (const h of this.halves) { const q = easeMore(k * 1.24 - h.late); h.el.style.transform = `translateX(${h.side * (1 - q) * 112}%)${h.side > 0 ? ' scaleX(-1)' : ''}`; }
  }
}
