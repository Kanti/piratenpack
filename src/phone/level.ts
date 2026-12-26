// How loud the microphone hears the player: a row of lights, and a mark for the loudest moment. Each page that uses the microphone shows it.
const LIGHTS = 18;
/** The part of the row that falls in one second, and so long the mark stays at the top, in ms */
const FALLS = 1.6, STAYS = 900;

/** One step of the row. It goes up at once and comes down slowly, so the eye can follow it. */
export function follow(shown: number, loud: number, seconds: number): number { return Math.max(Math.min(1, Math.max(0, loud)), shown - FALLS * seconds); }
/** How many lights are on. A quiet room has none, and any voice has at least one. */
export const lightsFor = (v: number, all = LIGHTS): number => v < .04 ? 0 : Math.max(1, Math.round(v * all));

export class Level {
  readonly e = document.createElement('div'); private shown = 0; private top = 0; private topAt = 0; private last = 0; private lit = -1; private mark = -1;
  constructor() { this.e.className = 'level'; this.e.setAttribute('aria-hidden', 'true'); for (let i = 0; i < LIGHTS; i++) { const q = document.createElement('i'); q.dataset.how = i < LIGHTS * .5 ? 'calm' : i < LIGHTS * .8 ? 'loud' : 'roar'; this.e.append(q); } this.paint(); }
  /** loud: from 0 to 1. Call it for each new value. */
  set(loud: number, now = performance.now()): void {
    this.shown = follow(this.shown, loud, Math.min(.2, (now - this.last) / 1000)); this.last = now; if (this.shown >= this.top || now - this.topAt > STAYS) { this.top = this.shown; this.topAt = now; } this.paint();
  }
  /** The result stays. */
  hold(v: number): void { this.shown = this.top = v; this.topAt = Infinity; this.paint(); }
  clear(): void { this.shown = this.top = 0; this.topAt = 0; this.paint(); }
  private paint(): void {
    const lit = lightsFor(this.shown), mark = lightsFor(this.top) - 1; if (lit === this.lit && mark === this.mark) return; this.lit = lit; this.mark = mark;
    [...this.e.children].forEach((q, i) => { q.classList.toggle('on', i < lit); q.classList.toggle('top', i === mark); });
  }
}
