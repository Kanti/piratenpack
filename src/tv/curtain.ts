// Clouds close the picture and open it again. Behind them the stage changes from one scene to the next, so nobody sees a cut.
import { reseed, rr, sat, sheet, type Tones } from '../stage/paintbox.js';
import { billow } from '../stage/mist.ts';
import { easeMore } from '../stage/path.ts';

const LAYERS: readonly { reach: number; late: number; c: Tones }[] = [
  { reach: .68, late: 0, c: ['#4c6484', '#354a6a', '#1c2740'] }, { reach: .635, late: .12, c: ['#8496ae', '#64789a', '#3a4c6c'] }, { reach: .59, late: .24, c: ['#ccd2da', '#a8b3c4', '#74839e'] }];

/** One half of the clouds, with its bumps to the right */
function cloud(n: number, c: Tones): HTMLCanvasElement {
  const [canvas, g] = sheet(1200, 1000, .8), edge = 1060; reseed(40 + n * 7); g.fillStyle = c[1]; g.fillRect(-10, -10, edge - 150, 1020);
  // Heaps of clouds from the top to the bottom. The last one of each row makes the edge.
  for (let row = 0; row < 7; row++) for (let i = 0; i < 4; i++) {
    const last = i === 3, x = last ? edge - 170 + rr(-26, 22) : 110 + i * 265 + (row % 2) * 90 + rr(-40, 40), y = 20 + row * 165 + rr(-30, 30), B: [number, number, number][] = [];
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + rr(-.2, .2); B.push([x + Math.cos(a) * 104, y + Math.sin(a) * 58, rr(62, 92)]); } B.push([x, y, 96]); billow(g, B, c, '#262f45');
  }
  return canvas;
}
export class Curtain {
  private box = document.createElement('div'); private halves: { el: HTMLElement; side: 1 | -1; late: number }[] = []; private shown = -1;
  /** Choose the style first. */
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
