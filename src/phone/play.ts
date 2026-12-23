// The panels for games in real time: the finger does something again and again, and the server counts it.
import { GOAL, START, shoreOf } from '../games/fog/bay.ts';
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

// ---------------------------------------------------------------- The map: one line from the ship to the gap
const at2 = (P: readonly (readonly [number, number])[]) => P.map(([x, y]) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`).join('L');
const path: Maker<'path'> = (box, send) => {
  const swirl = [[22, 30], [70, 22], [48, 50], [20, 68], [78, 62], [52, 80]].map(([x, y]) => `<path d="M${x! - 9} ${y}a7 5 0 1 1 9 4a4 3 0 1 1 -3 -5" fill="none" stroke="#fffdf2" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>`).join('');
  const w = el('div', 'paper map'); w.innerHTML = SVG('0 -5 100 110', `<rect y="-5" width="100" height="110" fill="#8fa9c6"/>${swirl}${([-1, 1] as const).map(s => `<path d="M${s < 0 ? -9 : 109} 112L${at2(shoreOf(s))}L${s < 0 ? -9 : 109} -9Z" fill="#c9a77a" stroke="#1b1836" stroke-width="1.1"/>`).join('')}<circle class="to" cx="${GOAL[0]}" cy="${GOAL[1] + 3}" r="6.5" fill="none" stroke="#ffd670" stroke-width="2"/><path class="under" fill="none" stroke="#1b1836" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path class="line" fill="none" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><g class="ship" transform="translate(${START[0]} ${START[1]})"><path d="M-4.4 5.5C-6.4 0 -3 -6.5 0 -9.5C3 -6.5 6.4 0 4.4 5.5Z" fill="#b98258" stroke="#1b1836" stroke-width="1.2"/><path d="M-5.8 1.5C-3 -3.4 3 -3.4 5.8 1.5Z" fill="#fffdf2" stroke="#1b1836" stroke-width="1"/></g>`);
  const note = el('p', 'paper say', 'Fang beim Schiff an'), svg = w.firstElementChild as SVGSVGElement, lines = [...w.querySelectorAll<SVGPathElement>('.line,.under')], ship = w.querySelector<SVGElement>('.ship')!; box.append(w, note); let way: [number, number][] = [], draws = false, given = false;
  const spot = (e: PointerEvent): [number, number] => { const m = svg.getScreenCTM()!.inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [Math.min(100, Math.max(0, p.x)), Math.min(100, Math.max(0, p.y))]; }, far = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!), show = () => { for (const l of lines) l.setAttribute('d', way.length > 1 ? `M${at2(way)}` : ''); };
  w.onpointerdown = e => { const p = spot(e), end = way.at(-1); if (!given && end && way.length > 1 && far(p, end) < 14 && far(p, START) > 9) draws = true; else if (far(p, START) < 17 || p[1] > 84) { way = [[...START]]; given = false; draws = true; note.textContent = 'Und jetzt bis zur Lücke'; } else { buzz(60); ship.classList.remove('calls'); void w.offsetWidth; ship.classList.add('calls'); note.textContent = 'Fang beim Schiff an'; return; } buzz(12); w.setPointerCapture(e.pointerId); show(); };
  w.onpointermove = e => { if (!draws) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = spot(q); if (far(p, way.at(-1)!) > 1.6) way.push(p); } show(); if (far(way.at(-1)!, GOAL) < 7 || way.at(-1)![1] < 4) finish(); };
  const finish = () => { draws = false; if (far(way.at(-1)!, GOAL) > 15) { way.pop(); note.textContent = 'Die Lücke ist in der Mitte'; show(); return; } way.push([...GOAL]); given = true; show(); buzz([25, 40, 60]); note.textContent = 'Abgegeben! Neuer Versuch? Fang wieder beim Schiff an.'; send(thin(way)); };
  w.onpointerup = w.onpointercancel = () => { if (!draws) return; draws = false; if (far(way.at(-1)!, GOAL) < 15) finish(); else note.textContent = 'Weiter! Setz den Finger am Ende der Linie an.'; };
  return { update() { /* The line belongs to the finger. */ } };
};
/** At most 60 points. The server does not need more. */
const thin = (way: [number, number][]): [number, number][] => { const n = Math.min(60, way.length), L = Array.from({ length: n }, (_, i) => way[Math.round(i / (n - 1) * (way.length - 1))]!); return L.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]); };
addKind('path', path);

// ---------------------------------------------------------------- The oar: one stroke for each beat of the drum
const row: Maker<'row'> = (box, send, first) => {
  let p = first, from: number | null = null, sent = false; const w = el('div', 'oar'), word = el('p', 'paper say', 'Warte auf die Trommel'); w.dataset.side = first.side < 0 ? 'left' : 'right'; w.innerHTML = `<i class="beat"></i><i class="beat two"></i>${SVG('-60 -200 120 400', '<g><rect x="-9" y="-190" width="18" height="290" rx="8" fill="#dcae80"/><path d="M-9 70C-34 96 -36 160 -22 188Q0 200 22 188C36 160 34 96 9 70Z" fill="#b98258"/><path d="M-9 70C-34 96 -36 160 -22 188Q0 200 22 188C36 160 34 96 9 70Z" fill="none"/></g>')}`; box.append(w, word); const oar = w.querySelector<SVGElement>('svg')!;
  const pull = (k: number) => { oar.style.transform = `translateY(${k * 24}%) rotate(${-p.side * (k - .3) * 22}deg)`; };
  w.onpointerdown = e => { w.setPointerCapture(e.pointerId); from = e.clientY; sent = false; oar.style.transition = 'none'; };
  w.onpointermove = e => { if (from === null) return; const k = Math.abs(e.clientY - from) / w.clientHeight; pull(Math.max(-1, Math.min(1.3, (e.clientY - from) / w.clientHeight * 2.4))); if (k > .24 && !sent) { sent = true; if (p.go) send(1); buzz(14); } };
  w.onpointerup = w.onpointercancel = e => { if (from !== null && !sent && p.go) { const k = Math.abs(e.clientY - from) / w.clientHeight; if (k > .07) send(Math.round(k / .24 * 100) / 100); } from = null; oar.style.transition = ''; oar.style.transform = ''; };
  return { update(q) {
    if (q.beat !== p.beat && q.go) { buzz(18); w.classList.toggle('odd'); } if (q.n !== p.n) { word.textContent = q.last >= .95 ? 'Genau im Takt!' : q.last >= .6 ? 'Gut!' : 'Nicht im Takt!'; word.dataset.how = q.last >= .95 ? 'gold' : q.last >= .6 ? 'good' : 'bad'; } else if (q.go && !p.go) word.textContent = 'Wisch nach unten!'; p = q;
  } };
};
addKind('row', row);
