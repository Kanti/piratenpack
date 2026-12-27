// The six sides of a die in a row: green is enough, red is not. The TV and the phone show the same row, so nobody has to calculate.
import { isEnough, type Odds } from '../shared/dice.ts';

/** Where the points of each number are, from -1 to 1 */
export const DOTS: readonly (readonly (readonly [number, number])[])[] = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
const YES = '<path class="mark" d="M-24 2L-7 20L26 -18"/>', NO = '<path class="mark" d="M-19 -19L19 19M19 -19L-19 19"/>';
const art = (n: number, yes: boolean): string => `<svg viewBox="-60 -60 120 176" aria-hidden="true"><rect class="side" x="-52" y="-52" width="104" height="104" rx="20"/>${DOTS[n]!.map(([x, y]) => `<circle cx="${x * 27}" cy="${y * 27}" r="${n === 1 ? 14 : 10}"/>`).join('')}<g transform="translate(0 88)">${yes ? YES : NO}</g></svg>`;
export class OddsRow {
  readonly e = document.createElement('ol'); private now: Odds | null = null;
  constructor() { this.e.className = 'odds'; for (let n = 1; n <= 6; n++) this.e.append(document.createElement('li')); }
  /** Sides that change turn over one after the other. */
  show(o: Odds): void {
    const was = this.now; this.now = o; let k = 0; for (const li of this.e.children) li.classList.remove('turns'); if (was && was.sides === o.sides && was.hit === o.hit) return; this.e.classList.toggle('over', o.hit !== undefined); this.e.setAttribute('aria-label', o.sides === 1 ? 'Nur eine Sechs reicht' : `Mindestens eine ${7 - o.sides} reicht`);
    ([...this.e.children] as HTMLElement[]).forEach((li, i) => {
      const n = i + 1, yes = isEnough(n, o.sides), before = was && isEnough(n, was.sides); li.classList.toggle('hit', o.hit === n); if (before === yes) return;
      const put = () => { li.classList.toggle('yes', yes); li.innerHTML = art(n, yes); if (was) li.classList.add('turns'); }; if (was) setTimeout(put, 350 + k++ * 320); else put();
    });
  }
}
