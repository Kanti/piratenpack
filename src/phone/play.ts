// The panels for games in real time: the finger does something again and again, and the server counts it.
import { addKind, buzz, el, type Maker } from './panel.ts';

const TAU = Math.PI * 2, SVG = (box: string, inner: string) => `<svg viewBox="${box}" aria-hidden="true">${inner}</svg>`;
/** So many milliseconds between two messages */
const SENDS = 110;
/** Collects what the finger does, and sends the sum from time to time. */
class Sum {
  private n = 0; private timer = 0;
  constructor(private send: (v: number) => void) { }
  add(n: number): void { this.n += n; this.timer ||= window.setTimeout(() => this.flush(), SENDS); }
  flush(): void { clearTimeout(this.timer); this.timer = 0; if (this.n > .001) this.send(Math.round(this.n * 1000) / 1000); this.n = 0; }
}

// ---------------------------------------------------------------- The steering wheel: circles with one finger
const spokes = Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45})"><rect x="-6" y="-102" width="12" height="102" rx="4" fill="#dcae80"/><circle cy="-104" r="13" fill="#ffd670"/></g>`).join('');
const WHEEL = SVG('-126 -126 252 252', `<g class="turns">${spokes}<circle r="72" fill="none" stroke="#1b1836" stroke-width="31"/><circle r="72" fill="none" stroke="#b98258" stroke-width="22"/><circle r="24" fill="#ffd670"/><circle r="10" fill="#d8503c"/></g><g class="hint"><path d="M0-72A72 72 0 0 1 72 0" fill="none" stroke="#fffdf2" stroke-width="9" stroke-linecap="round" stroke-dasharray="1 17"/><path d="M58-6L72 16L86-6Z" fill="#fffdf2"/></g>`);
const spin: Maker<'spin'> = (box, send, first) => {
  let p = first, last: number | null = null, dir = 0, back = 0, turned = 0, clicks = 0; const w = el('div', 'wheel'); w.innerHTML = WHEEL; box.append(w); const rad = w.querySelector<SVGElement>('.turns')!, sum = new Sum(send);
  const at = (e: PointerEvent) => { const r = w.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return Math.hypot(x, y) < r.width * .07 ? null : Math.atan2(y, x); };
  w.onpointerdown = e => { w.setPointerCapture(e.pointerId); last = at(e); }; w.onpointerup = w.onpointercancel = () => { last = null; };
  w.onpointermove = e => {
    if (last === null && !w.hasPointerCapture(e.pointerId)) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) step(at(q));
  };
  // Only real circles count. Who goes to and fro must first go the same way back.
  const step = (a: number | null) => {
    if (a === null || last === null) { last = a; return; } let d = a - last; last = a; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; if (!d || Math.abs(d) > 1.9) return; turned += d; rad.style.transform = `rotate(${turned}rad)`; const n = Math.abs(d), way = Math.sign(d); dir ||= way;
    if (way !== dir) { back += n; if (back > 2.2) { dir = way; back = 0; } return; } const pays = Math.min(back, n); back -= pays; if (!p.go || n <= pays) return; w.classList.add('moved'); sum.add((n - pays) / TAU); const c = Math.floor(turned / (TAU / 4)); if (c !== clicks) { clicks = c; buzz(9); }
  };
  return { update(q) { p = q; w.classList.toggle('waits', !q.go); }, end: () => sum.flush() };
};
addKind('spin', spin);
