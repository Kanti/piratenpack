// The sheet of paper on the phone: One finger paints a part of the ship, with three pens, a rubber, a bucket and eight colours.
import { HIGH, MOST_DOTS, PAINTS, fits, isPainted, undone, writeStroke, type Dot, type Drawing, type Part, type Tool } from '../shared/drawing.ts';
import type { PhoneYard } from '../games/shipyard/rules.ts';
import { Ink, clipTo, layer, paintBlank, paintSeams } from '../stage/drawing.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const TITLES: Record<Part, string> = { hull: 'Bemale den Rumpf!', sail: 'Bemale das Segel!', flag: 'Bemale die Flagge!', figure: 'Male eine Galionsfigur!', cannon: 'Bemale die Kanone!' };
type Say = { t: 'stroke'; round: number; s: string } | { t: 'undo'; round: number } | { t: 'ready'; round: number; done: boolean };
/** Points nearer than this say nothing new. In units of the sheet */
const NEAR = 5;

/** Leaves out points that lie on the line between their neighbours. */
export function simple(P: readonly Dot[], error: number): Dot[] {
  if (P.length < 3) return [...P]; const a = P[0]!, b = P[P.length - 1]!, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); let far = 0, at = 0;
  for (let i = 1; i < P.length - 1; i++) { const p = P[i]!, d = L ? Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / L : Math.hypot(p[0] - a[0], p[1] - a[1]); if (d > far) { far = d; at = i; } }
  return far <= error ? [a, b] : [...simple(P.slice(0, at + 1), error).slice(0, -1), ...simple(P.slice(at), error)];
}

export class PaintSheet {
  private part: Part = 'hull'; private round = -1; private strokes: string[] = []; private tool: Tool = 'b'; private color = 0; private pen: 'a' | 'b' | 'c' = 'b';
  private canvas = $<HTMLCanvasElement>('sheet'); private k = 1; private ink: Ink | null = null; private under!: HTMLCanvasElement; private over!: HTMLCanvasElement;
  private dots: Dot[] = []; private drawn = 0; private pieces = 0; private finger: number | null = null; private dirty = false; private out: number | null = null; private long = 1; private shownWax = -1; private open = false;

  constructor(private send: (m: Say) => void) {
    $('paints').replaceChildren(...PAINTS.map((c, i) => { const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', ['Schwarz', 'Weiß', 'Rot', 'Orange', 'Gold', 'Grün', 'Blau', 'Lila'][i]!); b.onclick = () => { this.color = i; if ('xyz'.includes(this.tool)) this.tool = this.pen; this.show(); }; return b; }));
    for (const b of $('pens').children) (b as HTMLElement).onclick = () => { const t = (b as HTMLElement).dataset.tool!; if (t === 'undo') return this.undo(); this.tool = t as Tool; if ('abc'.includes(t)) this.pen = t as 'a'; this.show(); };
    $('ready').onclick = () => { this.finish(); if (isPainted(this.strokes)) this.send({ t: 'ready', round: this.round, done: true }); };
    // The finger can start next to the sheet, so the edge is easy to reach.
    const area = $('draw'), at = (e: PointerEvent): Dot => { const r = this.canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1000, (e.clientY - r.top) / r.height * HIGH[this.part]]; };
    area.addEventListener('pointerdown', e => { if (this.finger !== null || (e.target as Element).closest('button')) return; e.preventDefault(); if (this.tool === 'f') { const [x, y] = at(e); if (x > -20 && x < 1020 && y > -20 && y < HIGH[this.part] + 20) { this.push(writeStroke({ tool: 'f', color: this.color, more: false, dots: [] })); this.repaint(); } return; } this.finger = e.pointerId; try { area.setPointerCapture(e.pointerId); } catch { /* It also works without. */ } this.dots = []; this.drawn = this.pieces = 0; this.move(at(e)); });
    area.addEventListener('pointermove', e => { if (this.finger === e.pointerId) for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) this.move(at(q)); });
    for (const t of ['pointerup', 'pointercancel'] as const) area.addEventListener(t, e => { if (this.finger === e.pointerId) this.finish(); });
    addEventListener('resize', () => setTimeout(() => this.resize(), 150));
  }
  /** While the game stands still, the candle does not burn. */
  hold(on: boolean): void { this.stands = on ? this.stands ?? performance.now() : null; }
  private stands: number | null = null; private get now(): number { return this.stands ?? performance.now(); }
  /** Call it for each new state. */
  update(y: PhoneYard): void {
    if (y.round !== this.round) { this.round = y.round; this.part = y.part; this.strokes = []; this.dots = []; this.finger = null; $('title').textContent = TITLES[y.part]; $('draw').dataset.part = y.part; $('pens').querySelector<HTMLElement>('[data-tool=f]')!.hidden = y.part === 'figure'; this.tool = this.pen; $('full').hidden = true; this.ink = null; this.show(); this.unroll(); }
    this.out = y.left === null ? null : this.now + y.left * 1000; this.long = y.long * 1000; if (this.open && !this.ink) this.resize();
  }
  /** The server tells what it has. This phone was away for a moment, or the page is new. */
  restore(round: number, strokes: Drawing): void {
    if (round !== this.round) return; const mine = this.strokes, same = strokes.every((s, i) => s === mine[i]); if (same && mine.length > strokes.length) { for (const s of mine.slice(strokes.length)) this.send({ t: 'stroke', round, s }); return; }
    this.strokes = [...strokes]; this.repaint(); this.show();
  }
  /** The page shows the sheet now, or not any more. */
  set visible(on: boolean) { if (on === this.open) return; this.open = on; if (on) { this.resize(); this.unroll(); this.loop(); } else this.finish(); }
  private unroll(): void { const s = $('paper'); s.classList.remove('comes'); void s.offsetWidth; s.classList.add('comes'); }

  // ---------------------------------------------------------------- Strokes
  private move(p: Dot): void { const b = this.dots[this.dots.length - 1], q: Dot = [Math.max(0, Math.min(1000, p[0])), Math.max(0, Math.min(HIGH[this.part], p[1]))]; if (b && Math.hypot(b[0] - q[0], b[1] - q[1]) < NEAR) return; this.dots.push(q); this.dirty = true; if (this.dots.length >= MOST_DOTS) this.piece(); }
  /** Sends what the finger has painted so far. A very long stroke goes in pieces. */
  private piece(): void { if (!this.dots.length) return; this.flush(); const last = this.dots[this.dots.length - 1]!; this.push(writeStroke({ tool: this.tool, color: this.color, more: this.pieces > 0, dots: simple(this.dots, 1.6) })); this.pieces++; this.dots = [last]; this.drawn = 1; }
  private finish(): void { if (this.finger === null) return; this.finger = null; if (!this.pieces || this.dots.length > 1) this.piece(); this.dots = []; this.show(); }
  private push(s: string): void { if (!fits(this.strokes, s)) { $('full').hidden = false; this.repaint(); return; } this.strokes.push(s); this.send({ t: 'stroke', round: this.round, s }); this.show(); }
  private undo(): void { this.finish(); if (!this.strokes.length) return; this.strokes = undone(this.strokes); $('full').hidden = true; this.send({ t: 'undo', round: this.round }); this.repaint(); this.show(); navigator.vibrate?.(8); }

  // ---------------------------------------------------------------- Pictures
  private resize(): void {
    if (!this.open) return; const box = $('paper').getBoundingClientRect(), H = HIGH[this.part], w = Math.min(box.width, box.height / H * 1000); if (w < 20) return;
    const c = this.canvas; c.style.width = `${w}px`; c.style.height = `${w * H / 1000}px`; this.k = Math.min(2, devicePixelRatio || 1) * w / 1000; c.width = Math.ceil(1000 * this.k); c.height = Math.ceil(H * this.k);
    this.ink = new Ink(this.part, this.k); this.under = layer(this.part, this.k, g => paintBlank(g, this.part)); this.over = layer(this.part, this.k, g => paintSeams(g, this.part)); this.repaint();
  }
  private repaint(): void { this.ink?.all(this.strokes); this.drawn = 0; this.dirty = true; }
  private flush(): void { if (this.ink && this.dots.length > this.drawn) { this.ink.add({ tool: this.tool, color: this.color, more: false, dots: this.dots }, this.drawn); this.drawn = this.dots.length; } }
  private loop = (): void => {
    if (!this.open) return; requestAnimationFrame(this.loop); this.burn(); if (!this.dirty || !this.ink) return; this.dirty = false; this.flush();
    const g = this.canvas.getContext('2d')!, H = HIGH[this.part]; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.canvas.width, this.canvas.height); g.setTransform(this.k, 0, 0, this.k, 0, 0); g.drawImage(this.under, 0, 0, 1000, H); g.save(); clipTo(g, this.part); this.ink.put(g); g.restore(); g.drawImage(this.over, 0, 0, 1000, H);
  };
  /** The candle gets shorter. When it is out, the last stroke goes to the server. */
  private burn(): void {
    const left = this.out === null ? 1 : Math.max(0, Math.min(1, (this.out - this.now) / this.long)), wax = Math.round(left * 200); if (wax !== this.shownWax) { this.shownWax = wax; const c = $('candle'); c.style.setProperty('--wax', String(left)); c.classList.toggle('lit', this.out !== null && left > 0); c.classList.toggle('late', this.out !== null && left * this.long < 9000); }
    if (left <= 0 && this.finger !== null) this.finish();
  }
  private show(): void {
    [...$('paints').children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === this.color && !'xyz'.includes(this.tool)))); for (const b of $('pens').children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.tool === this.tool)); $('pens').style.setProperty('--paint', PAINTS[this.color]!);
    ($('ready') as HTMLButtonElement).disabled = !isPainted(this.strokes);
  }
}
