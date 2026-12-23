// The panels for games in real time: the finger does something again and again, and the server counts it.
import { GOAL, START, shoreOf } from '../games/fog/bay.ts';
import type { Move } from '../shared/show.ts';
import { COLORS } from '../shared/protocol.ts';
import { iconUrl } from '../stage/icons.ts';
import '../games/customs/wares.ts';
import '../games/spy/pictures.ts';
import '../games/oracle/pictures.ts';
import '../games/cave/pictures.ts';
import { ENOUGH, PHOTO, TINTS, isPhoto, shareOf, type TintName } from '../games/glitter/colors.ts';
import { motion } from './motion.ts';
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

// ---------------------------------------------------------------- The oar: a long way of the finger is a strong stroke
const row: Maker<'row'> = (box, send, first) => {
  let p = first, from: number | null = null, sent = false; const w = el('div', 'oar'), word = el('p', 'paper say', 'Gleich geht es los.'); w.dataset.side = first.side < 0 ? 'left' : 'right'; w.innerHTML = `<i class="ring"></i><i class="ring two"></i>${SVG('-60 -200 120 400', '<g><rect x="-9" y="-190" width="18" height="290" rx="8" fill="#dcae80"/><path d="M-9 70C-34 96 -36 160 -22 188Q0 200 22 188C36 160 34 96 9 70Z" fill="#b98258"/><path d="M-9 70C-34 96 -36 160 -22 188Q0 200 22 188C36 160 34 96 9 70Z" fill="none"/></g>')}`; box.append(w, word); const oar = w.querySelector<SVGElement>('svg')!;
  const pull = (k: number) => { oar.style.transform = `translateY(${k * 24}%) rotate(${-p.side * (k - .3) * 22}deg)`; };
  w.onpointerdown = e => { w.setPointerCapture(e.pointerId); from = e.clientY; sent = false; oar.style.transition = 'none'; };
  w.onpointermove = e => { if (from === null) return; const k = Math.abs(e.clientY - from) / w.clientHeight; pull(Math.max(-1, Math.min(1.3, (e.clientY - from) / w.clientHeight * 2.4))); if (k > .24 && !sent) { sent = true; if (p.go) send(1); buzz(14); } };
  w.onpointerup = w.onpointercancel = e => { if (from !== null && !sent && p.go) { const k = Math.abs(e.clientY - from) / w.clientHeight; if (k > .07) send(Math.round(k / .24 * 100) / 100); } from = null; oar.style.transition = ''; oar.style.transform = ''; };
  return { update(q) {
    if (q.n !== p.n) { w.classList.toggle('odd'); word.textContent = q.last >= .85 ? 'Kräftig!' : q.last >= .55 ? 'Gut!' : 'Länger ziehen!'; word.dataset.how = q.last >= .85 ? 'gold' : q.last >= .55 ? 'good' : 'bad'; } else if (q.go && !p.go) word.textContent = 'Wisch nach unten!'; p = q;
  } };
};
addKind('row', row);

// ---------------------------------------------------------------- The deck in the storm: an order for somebody else, and the own things
const HAND = '<rect x="-21" y="-38" width="42" height="76" rx="8" fill="#1b1836"/><rect x="-15" y="-29" width="30" height="56" rx="3" fill="#c4e2d6"/>', ARROW = 'fill="#fffdf2" stroke="#1b1836" stroke-width="4" stroke-linejoin="round"';
/** Each movement: what it is called, how often it must come, and a small picture that shows it */
const MOVES: Record<Move, { hint: string; times: number; picture: string }> = {
  pump: { hint: 'Handy auf und ab', times: 5, picture: `<g class="up">${HAND}</g><path d="M46 -8L62 -34L78 -8ZM46 8L62 34L78 8Z" ${ARROW}/>` },
  pull: { hint: 'Schnell nach unten wischen', times: 3, picture: `<path d="M-13 -46H13V2H32L0 40L-32 2H-13Z" class="down" ${ARROW}/>` },
  turn: { hint: 'Handy zur Seite kippen', times: 2, picture: `<g class="tips">${HAND}</g>` },
  tap: { hint: 'Schnell tippen', times: 6, picture: `<circle class="ring" r="34" fill="none" stroke="#fffdf2" stroke-width="7"/><circle r="17" fill="#ffd670" stroke="#1b1836" stroke-width="4"/>` },
};
const deck: Maker<'deck'> = (box, send, first) => {
  let p = first, shown = '', leans = 0, dragged = 0, tiltedTo = 0; const list = el('div', 'things'), wave = el('div', 'level'), sea = el('div', 'rising'), call = el('button', 'paper calls', 'Brüllen!'), tells = el('div', 'tells'), timer = window.setInterval(() => tick(), 60); let cards: { move: Move; n: number; e: HTMLElement; dots: HTMLElement; at: number }[] = [], sent = 9;
  wave.innerHTML = `${SVG('-200 -130 400 260', `<g class="want"><path d="M-150 0L-86 -52V-22H-40V22H-86V52Z" ${ARROW}/></g><g class="boat"><path d="M-96 6C-90 62 -60 84 0 84C60 84 90 62 96 6Z" fill="#b98258"/><path d="M-5 6V-104H5V6Z" fill="#7e4732"/><path d="M12 -98C70 -84 78 -40 70 -12H12Z" fill="#fffdf2"/></g>`)}`; box.append(sea, call, list, wave, tells); call.onclick = () => { buzz([40, 30, 90]); send({ call: true }); }; const boat = wave.querySelector<SVGElement>('.boat')!;
  /** One part of the movement. When it is complete, the server hears about it. */
  const did = (move: Move) => { const i = cards.findIndex(c => c.move === move), c = cards[i]; if (!c || p.lean) return; const now = performance.now(); c.n = now - c.at > 2600 ? 1 : c.n + 1; c.at = now; buzz(12); c.e.classList.remove('bumps'); void c.e.offsetWidth; c.e.classList.add('bumps'); if (c.n >= MOVES[move].times) { c.n = 0; send({ did: i }); } dots(c); };
  const dots = (c: typeof cards[number]) => { [...c.dots.children].forEach((d, i) => { d.className = i < c.n ? 'on' : ''; }); };
  const card = (t: { name: string; move: Move }) => {
    const M = MOVES[t.move], e = el('button', 'paper thing'), words = el('div'), row = el('div', 'dots'); e.dataset.move = t.move; e.innerHTML = SVG('-80 -60 160 120', M.picture); words.append(el('b', '', t.name), el('small', '', M.hint), row); e.append(words); for (let k = 0; k < M.times; k++) row.append(el('i'));
    // Without the sensor, and always for the two others, the finger on the card does it.
    let from: { x: number; y: number; t: number } | null = null, way = 0; e.onpointerdown = q => { e.setPointerCapture(q.pointerId); from = { x: q.clientX, y: q.clientY, t: performance.now() }; way = 0; if (t.move === 'tap') did('tap'); };
    e.onpointermove = q => { if (!from) return; const dx = q.clientX - from.x, dy = q.clientY - from.y; if (t.move === 'pull' && dy > 62 && performance.now() - from.t < 700) { did('pull'); from = null; } else if (t.move === 'pump' && Math.abs(dy) > 34 && Math.sign(dy) !== way) { way = Math.sign(dy); from = { x: q.clientX, y: q.clientY, t: 0 }; if (way > 0) did('pump'); } else if (t.move === 'turn' && Math.abs(dx) > 60 && Math.sign(dx) !== way) { way = Math.sign(dx); from = { x: q.clientX, y: q.clientY, t: 0 }; did('turn'); } };
    e.onpointerup = e.onpointercancel = () => { from = null; }; return { move: t.move, n: 0, e, dots: row, at: 0 };
  };
  motion.onStroke = () => did('pump');
  // While a wave comes, the finger can also hold the ship straight.
  box.onpointerdown = box.onpointermove = e => { if (p.lean && (e.buttons || e.type === 'pointerdown')) dragged = Math.max(-1, Math.min(1, (e.clientX / innerWidth - .5) * 3)); }; box.onpointerup = box.onpointercancel = () => { dragged = 0; };
  const tick = () => {
    const now = dragged || motion.tilt; leans += (now - leans) * .35; if (p.lean) { boat.style.transform = `rotate(${(leans - p.lean) * 24}deg)`; const v = Math.round(now * 20) / 20; if (v !== sent) send({ tilt: sent = v }); wave.classList.toggle('good', now * p.lean > .35); return; } sent = 9;
    // To one side and to the other. A phone that only lies a bit crooked does nothing.
    if (motion.tilts && Math.abs(motion.tilt) > .72 && Math.sign(motion.tilt) !== tiltedTo) { tiltedTo = Math.sign(motion.tilt); did('turn'); } else if (Math.abs(motion.tilt) < .25) tiltedTo = 0;
  };
  return {
    update(q) {
      const text = JSON.stringify(q.things); if (text !== shown) { shown = text; const old = cards; cards = q.things.map((t, i) => old[i]?.move === t.move && old[i]!.e.querySelector('b')?.textContent === t.name ? old[i]! : card(t)); list.replaceChildren(...cards.map(c => c.e)); if (old.length && cards.length > old.length) buzz([60, 60, 60]); }
      list.hidden = !!q.lean; wave.hidden = !q.lean; call.hidden = !q.calls || !!q.lean; sea.style.height = `${q.water * 82}%`; sea.classList.toggle('high', q.water > .66); if (q.lean !== p.lean || q === first) { wave.style.setProperty('--to', String(-q.lean)); if (q.lean) buzz([90, 50, 90, 50, 160]); }
      if (q.n !== p.n) { tells.textContent = q.tell; tells.dataset.how = q.ok ? 'good' : 'bad'; tells.classList.remove('on'); void tells.offsetWidth; tells.classList.add('on'); buzz(q.ok ? [30, 30, 80] : [220]); } p = q;
    }, end() { clearInterval(timer); motion.onStroke = null; box.onpointerdown = box.onpointermove = box.onpointerup = box.onpointercancel = null; },
  };
};
addKind('deck', deck);

// ---------------------------------------------------------------- The customs: the secret crates, and the stamp
const image = (name: string, size = 160): HTMLImageElement => { const e = el<HTMLImageElement>('img'); e.alt = ''; e.src = iconUrl(name, size); return e; };
const load: Maker<'load'> = (box, send, first) => {
  let mine = first.chosen; const row = el('div', 'crates'), list = el('div', 'options claims'); box.append(row, list);
  for (const c of first.crates) { const e = el('div', `paper crate${c.bad ? ' bad' : ''}`), n = el('span', 'coins', String(c.worth)); e.append(image(c.icon), el('b', '', c.name), n); row.append(e); }
  const B = first.options.map((o, i) => { const b = el<HTMLButtonElement>('button', 'paper'); b.append(el('b', '', o.text)); b.onclick = () => { buzz(20); mine = i; send(i); mark(); }; list.append(b); return b; }), mark = () => { B.forEach((b, i) => b.setAttribute('aria-pressed', String(mine === i))); };
  return { update(p) { mine = p.chosen ?? mine; mark(); } };
};
/** A tap changes the stamp. Everybody goes through, until the officer wants to see the crates. */
const stamp: Maker<'stamp'> = (box, send, first) => {
  let p = first, open: number[] = [...first.done ?? []]; const list = el('div', 'people'), note = el('p', 'paper hint'), go = el<HTMLButtonElement>('button', 'paper go', 'Stempeln!'); box.append(note, list, go);
  const B = first.people.map((q, i) => { const b = el<HTMLButtonElement>('button', 'paper person'), words = el('div'), mark = el('span', 'mark'), gold = el('span', 'coins', String(q.offer)); b.style.setProperty('--own', COLORS[q.color % COLORS.length]!); words.append(el('b', '', q.name), el('small', '', q.claim)); if (!q.offer) gold.classList.add('none'); b.append(words, gold, mark);
    b.onclick = () => { if (p.done) return; buzz(35); open = open.includes(i) ? open.filter(k => k !== i) : [...open, i].slice(-p.most); show(); }; list.append(b); return b; });
  const show = () => { B.forEach((b, i) => { const s = open.includes(i), m = b.querySelector<HTMLElement>('.mark')!; if (b.getAttribute('aria-pressed') !== String(s)) { b.setAttribute('aria-pressed', String(s)); m.textContent = s ? 'Öffnen' : 'Durch'; m.style.animation = 'none'; void m.offsetWidth; m.style.animation = ''; } b.disabled = !!p.done; }); go.disabled = !open.length || !!p.done; go.textContent = p.done ? 'Gestempelt' : 'Stempeln!'; note.textContent = p.note ?? ''; note.hidden = !p.note; };
  go.onclick = () => { buzz([60, 40, 120]); send(open); }; return { update(q) { p = q; if (q.done) open = [...q.done]; show(); } };
};
addKind('load', load); addKind('stamp', stamp);

// ---------------------------------------------------------------- The parrots want all colours: the camera looks for one after the other
/** The colour must stay in the middle for so many milliseconds, then the phone takes the photo alone. After a new colour there is time to read its name. */
const HOLDS = 450, READS = 1300, LOOKS = 90;
/** The rear camera, and how much of its middle has the right colour. It never sends a film, only one small photo for each colour. */
class Lens {
  readonly video = el<HTMLVideoElement>('video'); private stream: MediaStream | null = null; private over = false; private small = el<HTMLCanvasElement>('canvas'); private large = el<HTMLCanvasElement>('canvas'); private g: CanvasRenderingContext2D;
  constructor(private ready: (ok: boolean) => void) { this.large.width = this.large.height = PHOTO.size; const v = this.video; v.muted = v.playsInline = v.autoplay = true; v.setAttribute('playsinline', ''); this.small.width = this.small.height = 24; this.g = this.small.getContext('2d', { willReadFrequently: true })!; void Promise.resolve().then(() => this.open()); }
  private async open(): Promise<void> {
    try { if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera'); const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 640 } } }); if (this.over) { for (const t of s.getTracks()) t.stop(); return; } this.stream = s; this.video.srcObject = s; await this.video.play().catch(() => { }); this.ready(true); } catch { if (!this.over) this.ready(false); }
  }
  /** Copies a square from the middle. part: how large it is, 1 is the whole height */
  private copy(g: CanvasRenderingContext2D, size: number, part: number): boolean { const v = this.video, w = v.videoWidth, h = v.videoHeight, q = Math.min(w, h) * part; if (!q) return false; g.drawImage(v, (w - q) / 2, (h - q) / 2, q, q, 0, 0, size, size); return true; }
  share(t: TintName): number { return this.copy(this.g, 24, .5) ? shareOf(t, this.g.getImageData(0, 0, 24, 24).data) : 0; }
  /** Keeps this picture for the photo. */
  keep(): void { this.copy(this.large.getContext('2d')!, PHOTO.size, .92); }
  photo(): string | null { const c = this.large; for (const q of [.72, .5, .3]) { const url = c.toDataURL('image/jpeg', q); if (isPhoto(url)) return url; } return null; }
  end(): void { this.over = true; for (const t of this.stream?.getTracks() ?? []) t.stop(); this.stream = this.video.srcObject = null; }
}
const camera: Maker<'camera'> = (box, send, first) => {
  let p = first, how: 'waits' | 'lens' | 'pile' = 'waits', since = 0, from = performance.now() + READS, sent = -1, timer = 0, hint = '', hintAt = 0; const frame = el('div', 'lens'), glass = el('div', 'glass'), aim = el('i', 'aim'), note = el('div', 'paper words', 'Erlaub kurz die Kamera'), dots = el('div', 'dots'), row = el('div', 'snaps'), feed = el<HTMLButtonElement>('button', 'paper feed'); feed.append(image('parrotFood', 120), el('span', '', 'Farbe überspringen')); row.append(feed); frame.append(glass, aim); box.append(dots, frame, note, row);
  /** Words stay for a moment, so they never flicker while the hand shakes. */
  const say = (t: string, long = 900) => { if (t === hint) return; hint = note.textContent = t; hintAt = performance.now() + long; };
  const lens = new Lens(ok => { how = ok ? 'lens' : 'pile'; say(ok ? '' : 'Keine Kamera? Wühl in der Kiste!', 0); if (ok) glass.append(lens.video); else { frame.classList.add('pile'); fill(); } show(); });
  // Without a camera there is a box full of paper. The colour lies under the others.
  const fill = () => { glass.replaceChildren(); const names = Object.keys(TINTS) as TintName[], others = names.filter(t => t !== p.tint), n = 20; for (let i = 0; i < n; i++) { const t = i < 2 ? p.tint : others[i % others.length]!, b = el<HTMLButtonElement>('button', 'scrap'), mid = i < 2; b.style.cssText = `background:${TINTS[t].css};left:${mid ? 26 + Math.random() * 30 : -4 + Math.random() * 74}%;top:${mid ? 26 + Math.random() * 30 : -4 + Math.random() * 74}%;rotate:${Math.random() * 360}deg`; b.setAttribute('aria-label', 'Papier'); b.onclick = () => { if (!p.go) return; if (t === p.tint) { done(null); return; } buzz(12); b.style.pointerEvents = 'none'; const a = Math.random() * 6.3; b.animate([{}, { translate: `${Math.cos(a) * 320}px ${Math.sin(a) * 320}px`, opacity: 0, rotate: '200deg' }], { duration: 330, easing: 'ease-in' }).onfinish = () => b.remove(); }; glass.append(b); } };
  const done = (photo: string | null) => { if (sent === p.n) return; sent = p.n; buzz([40, 30, 90]); if (photo) { const i = el<HTMLImageElement>('img', 'snap'); i.alt = ''; i.src = photo; frame.append(i); setTimeout(() => i.remove(), 900); } since = 0; say(['Passt.', 'Das nimmt sie.', 'Geht doch.'][p.n % 3]!, READS); send({ n: p.n, ...(photo && { photo }) }); clearTimeout(timer); timer = window.setTimeout(() => { sent = -1; }, 1600); };
  feed.onclick = () => { buzz(40); send({ n: p.n, skip: true }); };
  const ring = (k: number) => frame.style.setProperty('--held', k.toFixed(2));
  const look = setInterval(() => {
    const now = performance.now(); if (how !== 'lens' || !p.go || sent === p.n || now < from || document.body.classList.contains('held')) { since = 0; ring(0); return; }
    const share = lens.share(p.tint), ok = share >= ENOUGH; if (ok && !since) { since = now; buzz(15); } else if (!ok) since = 0;
    frame.classList.toggle('fits', ok); ring(ok ? Math.min(1, (now - since + LOOKS) / HOLDS) : 0); if (ok) { say('Stillhalten …', 500); if (now - since >= HOLDS) { lens.keep(); done(lens.photo()); } } else if (now > hintAt) say(share > .08 ? 'Näher ran!' : '');
  }, LOOKS);
  const show = () => { box.style.setProperty('--tint', TINTS[p.tint].css); frame.classList.toggle('waits', !p.go); document.body.classList.toggle('grey', p.go); feed.hidden = !p.skip; dots.replaceChildren(...Array.from({ length: p.of }, (_, i) => { const d = el('i', i < p.n ? 'got' : i === p.n && p.go ? 'now' : ''); if (i < p.n) d.style.background = TINTS[p.found[i]!].css; else if (i === p.n && p.go) d.style.background = TINTS[p.tint].css; return d; })); };
  return { update(q) { const fresh = q.tint !== p.tint || q.go !== p.go; p = q; if (fresh) { since = 0; from = performance.now() + READS; frame.classList.remove('fits'); ring(0); } if (fresh && how === 'pile') fill(); show(); }, end() { document.body.classList.remove('grey'); lens.end(); clearInterval(look); clearTimeout(timer); } };
};
addKind('camera', camera);

// ---------------------------------------------------------------- The cannon: aim, fire, load again, duck
/** From above: the barrel points away from the player. */
const CANNON = `<g class="gun"><g class="cart"><path d="M-62 34H62L74 150H-74Z" fill="#96603f"/><path d="M-62 34H62L64 54H-64Z" fill="#b98258"/>${[-1, 1].map(d => `<rect x="${d * 86 - 17}" y="28" width="34" height="58" rx="13" fill="#7e4732"/><rect x="${d * 90 - 17}" y="104" width="34" height="58" rx="13" fill="#7e4732"/>`).join('')}</g>
<g class="barrel"><path d="M-46 118C-50 30 -40 -60 -34 -150H34C40 -60 50 30 46 118C44 146 -44 146 -46 118Z" fill="#4a4468"/><path d="M-20 116C-24 30 -20 -60 -18 -146H-4C-6 -60 -6 30 -4 122Z" fill="#6a6a88" stroke="none"/><path d="M-49 76H49L48 100H-48Z" fill="var(--color)"/><path d="M-42 -40H42L43 -22H-43Z" fill="var(--color)"/><rect x="-44" y="-164" width="88" height="24" rx="8" fill="#6a6a88"/><ellipse cy="-160" rx="29" ry="8" fill="#0a0718"/><circle cy="146" r="16" fill="#4a4468"/><g class="spark"><path d="M0 -26L8 -8L28 -10L12 4L20 24L0 12L-20 24L-12 4L-28 -10L-8 -8Z" transform="translate(0 52)" fill="#ffd670"/></g></g></g>
<g class="smoke">${[[-60, 20, 44], [10, -30, 58], [64, 30, 40], [0, 70, 50]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8c96b0"/>`).join('')}</g>`;
const cannon: Maker<'cannon'> = (box, send, first) => {
  let p = first, step: 'ready' | 'ball' | 'rod' = first.gun === 'ready' ? 'ready' : 'ball', pushes = 0, held = false, dragged: number | null = null, sent = 9, shown = 0, from: { x: number; y: number; t: number; aim: number } | null = null, moved = false, early = 0, went = 0, readyAt = 0;
  const all = el('div', 'cannon'), hint = el('div', 'move'), ball = el('div', 'shot'), rod = el('div', 'rod'), duck = el<HTMLButtonElement>('button', 'paper duck', 'Ducken'), tells = el('div', 'tells'); all.innerHTML = SVG('-150 -230 300 420', CANNON); hint.innerHTML = SVG('-40 -70 80 140', `<path d="M-15 60H15V-14H36L0 -58L-36 -14H-15Z" ${ARROW}/>`); all.append(rod, ball, hint, tells); box.append(all, duck);
  const gun = all.querySelector<SVGElement>('.gun')!, show = () => { all.dataset.step = p.gun === 'out' ? 'out' : step; all.classList.toggle('ducked', held); box.classList.toggle('warned', p.warn); };
  const next = (to: typeof step) => { if (to === 'ready' && step !== to) readyAt = performance.now(); step = to; pushes = 0; show(); };
  const fire = () => { if (step !== 'ready' || p.gun === 'out' || held) return; buzz([70, 30, 30]); all.classList.remove('bang'); void all.offsetWidth; all.classList.add('bang'); send({ fire: true }); early = performance.now(); next('ball'); };
  const swipe = (up: boolean) => {
    if (p.gun === 'out' || held) return; if (up && step === 'ball') { buzz(25); all.classList.remove('bang'); if (p.quick) { send({ loaded: true }); next('ready'); } else next('rod'); }
    else if (!up && step === 'rod') { pushes++; buzz(35); rod.classList.remove('in'); void rod.offsetWidth; rod.classList.add('in'); if (pushes > 1) { send({ loaded: true }); window.setTimeout(() => { if (step === 'rod') { next('ready'); buzz([20, 40, 60]); } }, 170); } }
  };
  // With the sensor a tap fires at once. Without it the finger aims too, so a tap is a touch that does not move.
  box.onpointerdown = e => { if ((e.target as Element).closest('.duck')) return; from = { x: e.clientX, y: e.clientY, t: performance.now(), aim: dragged ?? shown }; moved = false; went = 0; if (step === 'ready' && motion.tilts && performance.now() - readyAt > 350) { fire(); from = null; } };
  // One swipe is one push, also a long one. Who swipes down and up without lifting the finger pushes each time.
  box.onpointermove = e => { if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (step === 'ready') { if (Math.abs(dx) > 12 || Math.abs(dy) > 12) moved = true; if (moved && !motion.tilts) dragged = Math.max(-1, Math.min(1, from.aim + dx / innerWidth * 2.6)); return; } const way = Math.sign(dy); if (way && way === went) from.y = e.clientY; else if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx)) { moved = true; went = way; swipe(dy < 0); from = (step as string) === 'ready' ? null : { ...from, x: e.clientX, y: e.clientY }; } };
  box.onpointerup = box.onpointercancel = e => { if (from && !moved && step === 'ready' && e.type === 'pointerup') fire(); from = null; };
  const hold = (on: boolean) => { if (held === on) return; held = on; buzz(20); send({ duck: on }); duck.classList.toggle('held', on); show(); }; duck.onpointerdown = e => { duck.setPointerCapture(e.pointerId); hold(true); }; duck.onpointerup = duck.onpointercancel = duck.onlostpointercapture = () => hold(false); duck.oncontextmenu = e => e.preventDefault();
  const timer = window.setInterval(() => { const aim = motion.tilts ? motion.tilt : dragged ?? 0; shown += (aim - shown) * .45; gun.style.transform = `rotate(${shown * 30}deg)`; const v = Math.round(aim * 40) / 40; if (v !== sent) send({ aim: sent = v }); }, 60);
  return {
    update(q) {
      const was = p; p = q; if (q.gun === 'out' && was.gun !== 'out') { buzz([200, 60, 200]); hold(false); } if (q.warn && !was.warn) buzz([90, 60, 90, 60, 90]);
      // The server has the last word, but a shot of this moment is still on its way there.
      if (q.gun === 'ready' && step !== 'ready' && performance.now() - early > 700) next('ready'); else if (q.gun === 'empty' && q.n > was.n) next('ball');
      if (q.balls !== was.balls && q.last > 1) { tells.textContent = q.last === 3 ? 'Volltreffer!' : 'Treffer!'; tells.classList.remove('on'); void tells.offsetWidth; tells.classList.add('on'); buzz([40, 40, 90]); }
      duck.disabled = q.gun === 'out'; show();
    }, end() { clearInterval(timer); box.classList.remove('warned'); box.onpointerdown = box.onpointermove = box.onpointerup = box.onpointercancel = null; },
  };
};
addKind('cannon', cannon);

// ---------------------------------------------------------------- The buzzer: one large eye. Who touches it first may answer.
const OPEN_EYE = '<path class="ball" d="M-96 0C-60 -62 60 -62 96 0C60 56 -60 56 -96 0Z" fill="#e6f6cc"/><g class="iris"><circle r="42" fill="#86cf7a"/><path d="M0 -38C16 -14 16 14 0 38C-16 14 -16 -14 0 -38Z" fill="#1b1836"/><circle cx="-15" cy="-16" r="8" fill="#fffdf2" stroke="none"/></g>', SHUT_EYE = '<path d="M-96 0C-60 -62 60 -62 96 0C60 56 -60 56 -96 0Z" fill="#6a6a88"/><path d="M-90 4C-50 34 50 34 90 4" fill="none"/>';
const buzzer: Maker<'buzzer'> = (box, send) => {
  let state = '', sent = 0; const b = el<HTMLButtonElement>('button', 'buzzer'), row = el('div', 'curses'); b.setAttribute('aria-label', 'Buzzer'); b.innerHTML = SVG('-140 -140 280 280', `<circle class="rim" r="128" fill="#4a4468"/><circle class="top" r="104" fill="var(--color)"/><g class="open">${OPEN_EYE}</g><g class="shut">${SHUT_EYE}</g>`); box.append(b, row);
  b.onpointerdown = e => { e.preventDefault(); if (state === 'out' || state === 'early' || performance.now() - sent < 400) return; sent = performance.now(); buzz(state === 'go' ? [60, 30, 120] : 30); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); send(true); };
  return { update(p) { if (p.state === 'go' && state !== 'go' && state !== 'early') buzz(25); if (p.state === 'early' && state !== 'early') buzz([120, 50, 120]); state = p.state; b.dataset.state = p.state; b.disabled = p.state === 'out'; const n = Math.min(5, p.curses); if (row.childElementCount !== n + (p.points ? 1 : 0) || row.dataset.p !== String(p.points)) { row.dataset.p = String(p.points); row.replaceChildren(...(p.points ? [el('span', 'paper', `${p.points} richtig`)] : []), ...Array.from({ length: n }, () => { const i = el('i'); i.innerHTML = SVG('-104 -66 208 132', OPEN_EYE); return i; })); } } };
};
addKind('buzzer', buzzer);

// ---------------------------------------------------------------- The die: shake the phone, or swipe over it
const DOTS: readonly (readonly (readonly [number, number])[])[] = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
const dieArt = (n: number): string => SVG('-120 -120 240 240', `<rect x="-94" y="-94" width="188" height="188" rx="34" fill="#fbf0d6"/><path d="M-94 58V60A34 34 0 0 0 -60 94H60A34 34 0 0 0 94 60V58A34 34 0 0 1 60 78H-60A34 34 0 0 1 -94 58Z" fill="#d9c49c" stroke="none"/>${DOTS[n]!.map(([x, y]) => `<circle cx="${x * 48}" cy="${y * 48 - 4}" r="${n === 1 ? 25 : 17}" fill="${n === 1 ? '#d8503c' : '#1b1836'}" stroke="none"/>`).join('')}`);
/** So many shakes are enough. */
const SHAKES = 4;
const shake: Maker<'shake'> = (box, send, first) => {
  let p = first, n = 0, face = 5, sent = false, from: { x: number; y: number } | null = null; const b = el('div', 'die'), word = el('p', 'paper say'); b.innerHTML = dieArt(face); box.append(b, word);
  const turn = () => { face = 1 + (face + Math.floor(Math.random() * 5)) % 6; b.innerHTML = dieArt(face); b.style.setProperty('--turn', `${(Math.random() - .5) * 70}deg`); b.style.setProperty('--x', `${(Math.random() - .5) * 26}%`); b.style.setProperty('--y', `${(Math.random() - .5) * 26}%`); };
  const once = () => { if (sent || p.done !== null) return; n++; turn(); buzz(22); if (n >= SHAKES) { sent = true; send(Math.min(1, n / 8)); buzz([40, 40, 90]); } }; motion.onStroke = once;
  b.onpointerdown = e => { b.setPointerCapture(e.pointerId); from = { x: e.clientX, y: e.clientY }; }; b.onpointermove = e => { if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > b.clientWidth * .22) { from = { x: e.clientX, y: e.clientY }; once(); } }; b.onpointerup = b.onpointercancel = () => { from = null; };
  return { update(q) {
    p = q; const done = q.done !== null; word.textContent = done ? (q.plus ? `${q.done} ${q.plus < 0 ? '−' : '+'} ${Math.abs(q.plus)} = ${Math.max(0, q.done! + q.plus)}` : `Eine ${q.done}!`) : motion.shakes ? 'Kräftig schütteln!' : 'Wisch hin und her!'; b.classList.toggle('done', done);
    if (done) { b.innerHTML = dieArt(q.done!); for (const k of ['--turn', '--x', '--y']) b.style.removeProperty(k); }
  }, end: () => { motion.onStroke = null; } };
};
addKind('shake', shake);

// ---------------------------------------------------------------- The keyhole: it is open only while a finger is on it
const WIDTH = 560, HEIGHT = 380, h1 = (n: number): number => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
/** The inside of the chest from the front. So high as on the TV, the coins lie in it. */
function insideOf(n: number, seed: number): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, r = 21, high = n / 880 * 262; c.width = WIDTH; c.height = HEIGHT; g.fillStyle = '#4a2a3c'; g.fillRect(0, 0, WIDTH, HEIGHT); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#57324a' : '#4a2a3c'; g.fillRect(0, i * 66, WIDTH, 64); }
  // Far coins first, near coins last. Each one shows its side or its face.
  const L = Array.from({ length: n }, (_, i) => ({ x: r + h1(seed + i * 3.1) * (WIDTH - r * 2), y: HEIGHT - 24 - h1(seed + i * 5.7) * high, d: h1(seed + i * 7.3), a: (h1(seed + i * 9.1) - .5) * 1.1, k: .3 + h1(seed + i * 11.9) * .5 })).sort((a, b) => a.d - b.d || a.y - b.y); g.lineWidth = 3; g.strokeStyle = '#1b1836';
  for (const q of L) { const s = .74 + q.d * .3; g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.scale(s, s); g.fillStyle = '#b07838'; g.beginPath(); g.ellipse(0, 6, r, r * q.k, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = q.d < .4 ? '#e0a040' : '#ffd670'; g.beginPath(); g.ellipse(0, 0, r, r * q.k, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.strokeStyle = '#c88a3c'; g.beginPath(); g.ellipse(0, 0, r * .66, r * q.k * .66, 0, 0, Math.PI * 2); g.stroke(); g.restore(); g.strokeStyle = '#1b1836'; }
  return c;
}
const peep: Maker<'peep'> = (box, send, first) => {
  let open = false, used = 0, last = 0, frame = 0, sent = false, x = .5; const lock = el('div', 'lock'), hole = el('div', 'keyhole'), sight = insideOf(first.n, first.seed), word = el('p', 'paper say'); hole.append(sight); lock.append(hole); box.append(lock, word);
  const show = () => { lock.classList.toggle('open', open); lock.style.setProperty('--left', String(Math.max(0, 1 - used / first.seconds))); lock.style.setProperty('--look', String(x)); word.textContent = sent ? 'Zu!' : open ? 'Schau dich um!' : used ? 'Du hast noch Zeit!' : 'Drück drauf und halt fest!'; };
  // Only the time with a finger on it counts.
  const tick = (now: number) => { if (!open) return; if (!document.body.classList.contains('held')) used += Math.min(.1, (now - last) / 1000); last = now; if (used >= first.seconds) { open = false; sent = true; buzz(60); send(true); } else frame = requestAnimationFrame(tick); show(); };
  const move = (e: PointerEvent) => { const r = lock.getBoundingClientRect(); x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); }, stop = () => { open = false; cancelAnimationFrame(frame); show(); };
  lock.onpointerdown = e => { if (sent) return; lock.setPointerCapture(e.pointerId); buzz(15); open = true; last = performance.now(); move(e); frame = requestAnimationFrame(tick); }; lock.onpointermove = e => { if (open) move(e); }; lock.onpointerup = lock.onpointercancel = stop; show(); return { update() { show(); }, end: stop };
};
addKind('peep', peep);
