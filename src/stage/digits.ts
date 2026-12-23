// The numbers of our font are not equally wide: a 1 is much narrower than a 0. So a text with a running number would move to the left and to the right.
/** Writes this text into the element, and each digit gets a place of the same width. The page has the style for x-d. */
export function digits(e: HTMLElement, text: string): void {
  if (e.dataset.text === text) return; e.dataset.text = text; e.replaceChildren(...[...text].map(c => { if (c < '0' || c > '9') return c; const d = document.createElement('x-d'); d.textContent = c; return d; }));
}
/** A place on the screen that stands still. It moves only when its target is far away, and then it glides there. */
export class Still {
  private at = NaN; private goal = 0; private then = 0;
  /** dead: so far the target can go away. now: in milliseconds */
  next(target: number, dead: number, now: number): number {
    const dt = Math.min(.1, Math.max(0, now - this.then) / 1000); this.then = now; if (Number.isNaN(this.at)) this.at = this.goal = target; if (Math.abs(target - this.goal) > dead) this.goal = target; this.at += (this.goal - this.at) * (1 - Math.exp(-dt * 7)); if (Math.abs(this.goal - this.at) < .5) this.at = this.goal; return this.at;
  }
  /** The next target counts at once. */
  reset(): void { this.at = NaN; }
}
