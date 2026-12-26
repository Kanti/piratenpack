// What the phone shows while the server directs a chapter: one question, and exactly the one thing that the player does now.
// The server says which kind of panel it is. Each kind builds its own few elements and sends an answer.
import type { Option, Panel, Purse } from '../shared/show.ts';
import { numberAt, placeOf } from '../games/show/bots.ts';
import { digits } from '../stage/digits.ts';
import { hasIcon, iconUrl } from '../stage/icons.ts';
import { Level } from './level.ts';
import { Shouter } from './shout.ts';
import { faceOf } from './view.ts';
import { COLORS } from '../shared/protocol.ts';

type Of<K extends Panel['kind']> = Extract<Panel, { kind: K }>;
/** One panel on the screen. update gets each new state with the same key. */
export interface Part<K extends Panel['kind'] = Panel['kind']> { update(p: Of<K>): void; end?(): void }
export type Maker<K extends Panel['kind']> = (box: HTMLElement, send: (v: unknown) => void, p: Of<K>) => Part<K>;

export const el = <T extends HTMLElement = HTMLElement>(t: string, k = '', s = ''): T => { const e = document.createElement(t); if (k) e.className = k; if (s) e.textContent = s; return e as T; };
export type { Of };
export const buzz = (p: number | number[]): void => { navigator.vibrate?.(p); };
const picture = (name: string | undefined, size = 200): HTMLElement[] => { if (!hasIcon(name)) return []; const e = el<HTMLImageElement>('img'); e.alt = ''; e.src = iconUrl(name, size); return [e]; };

// ---------------------------------------------------------------- The kinds
const choice: Maker<'choice'> = (box, send, first) => {
  let p = first, mine: number[] = [...first.chosen], shown = ''; const list = el('div', 'options'), secret = el('p', 'paper hint'); box.append(secret, list);
  const tap = (i: number) => { if (p.fixed && p.chosen.length) return; buzz(20); if (p.picks) { mine = mine.includes(i) ? mine.filter(q => q !== i) : [...mine, i].slice(-p.picks); if (mine.length === p.picks || p.picks > 1) send(mine); } else { mine = [i]; send(i); } mark(); };
  const mark = () => { [...list.children].forEach((b, i) => { b.setAttribute('aria-pressed', String(mine.includes(i))); (b as HTMLButtonElement).disabled = !!p.options[i]?.off || (!!p.fixed && p.chosen.length > 0 && !p.chosen.includes(i)); }); };
  return { update(q) {
    p = q; secret.textContent = q.hint ?? ''; secret.hidden = !q.hint; const text = JSON.stringify(q.options); if (text !== shown) { shown = text; list.style.setProperty('--many', String(q.options.length)); list.dataset.size = q.options.some(o => o.figure) ? 'people' : q.options.length > 6 ? 'small' : q.options.some(o => hasIcon(o.icon)) ? 'icons' : 'words'; list.replaceChildren(...q.options.map((o: Option, i) => { const b = el<HTMLButtonElement>('button', 'paper'), words = el('div'); words.append(el('b', '', o.text)); if (o.small) words.append(el('small', '', o.small)); if (o.figure) { b.style.setProperty('--own', COLORS[o.figure.color] ?? ''); b.append(faceOf(o.figure.color, o.figure.outfit)); } b.append(...picture(o.icon), words); b.onclick = () => tap(i); return b; })); }
    if (q.chosen.length || q.fixed) mine = [...q.chosen]; mine = mine.filter(i => !q.options[i]?.off); mark();
  } };
};

const number: Maker<'number'> = (box, send, first) => {
  let p = first, n = first.done ?? first.start; const amount = el('output', 'amount'), unit = el('small', '', p.unit), sheet = el('div', 'paper count'), row = el('div', 'slider'), less = el('button', 'paper', '−'), more = el('button', 'paper', '+'), track = el('div', 'track'), knob = el('i'), go = el<HTMLButtonElement>('button', 'paper go', p.send); sheet.append(amount, unit); track.append(knob); row.append(less, track, more); box.append(sheet, row, go);
  const show = () => { digits(amount, n.toLocaleString('de')); track.style.setProperty('--at', String(placeOf(p, n))); go.disabled = p.done === n; go.textContent = p.done === null ? p.send : p.done === n ? 'Abgegeben' : 'Ändern'; }, set = (to: number) => { to = Math.min(p.max, Math.max(p.min, to)); if (to === n) return; n = to; show(); };
  const drag = (e: PointerEvent) => { const r = track.getBoundingClientRect(); set(numberAt(p, Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)))); };
  track.onpointerdown = e => { track.setPointerCapture(e.pointerId); drag(e); track.onpointermove = drag; }; track.onpointerup = track.onpointercancel = () => { track.onpointermove = null; };
  // A long touch counts on faster and faster.
  for (const [b, dir] of [[less, -1], [more, 1]] as const) { let timer = 0; const stop = () => clearTimeout(timer); b.onpointerdown = () => { let wait = 380, k = 0; const step = () => { const big = p.curved && n >= 100 ? 10 : 1; set(n + dir * p.step * big * (k > 24 ? 10 : 1)); k++; timer = window.setTimeout(step, wait = Math.max(45, wait * .8)); }; step(); }; b.onpointerup = b.onpointerleave = b.onpointercancel = stop; }
  go.onclick = () => { buzz(30); send(n); };
  return { update(q) { const fresh = q.done !== p.done && q.done !== null; p = q; if (fresh) n = q.done!; n = Math.min(p.max, Math.max(p.min, n)); unit.textContent = p.unit ?? ''; unit.hidden = !p.unit; show(); } };
};

const text: Maker<'text'> = (box, send, first) => {
  let p = first; const sheet = el('div', 'paper note'), field = el<HTMLInputElement>('input'), go = el<HTMLButtonElement>('button', 'paper go', 'Abgeben'), note = el('p', 'warn'); field.maxLength = p.most; field.autocomplete = 'off'; field.enterKeyHint = 'send'; field.placeholder = p.hint ?? ''; field.value = p.done ?? ''; sheet.append(field, note); box.append(sheet, go);
  const give = () => { const v = field.value.trim(); if (!v) { field.focus(); return; } buzz(30); field.blur(); send(v); }; go.onclick = give; field.onkeydown = e => { if (e.key === 'Enter') give(); }; field.oninput = () => { go.disabled = !field.value.trim() || field.value.trim() === p.done; go.textContent = p.done === null ? 'Abgeben' : 'Ändern'; };
  // A new note asks for other words, so the old ones go.
  return { update(q) { if (q.note && q.note !== p.note && q.done === null) { field.value = ''; buzz([20, 40, 20]); if (document.activeElement !== field) field.focus(); } p = q; note.textContent = q.note ?? ''; go.disabled = q.done !== null && field.value.trim() === q.done; go.textContent = q.done === null ? 'Abgeben' : go.disabled ? 'Abgegeben' : 'Ändern'; } };
};

const shout: Maker<'shout'> = (box, send) => {
  const b = el<HTMLButtonElement>('button', 'mouth'), words = el('div', 'paper words', 'Tipp auf den Mund'), level = new Level(); b.innerHTML = '<svg viewBox="-110 -110 220 220" aria-hidden="true"><circle class="rings" r="100"/><path class="lips" d="M-66 -8C-50 -44 -22 -46 0 -34C22 -46 50 -44 66 -8C54 44 26 58 0 58C-26 58 -54 44 -66 -8Z"/><path class="throat" d="M-46 -6C-28 -22 28 -22 46 -6C36 26 18 36 0 36C-18 36 -36 26 -46 -6Z"/><path class="tongue" d="M-26 22C-18 6 18 6 26 22C16 36 -16 36 -26 22Z"/></svg>'; b.setAttribute('aria-label', 'Brüllen'); box.append(b, level.e, words);
  const S = new Shouter(v => { b.style.setProperty('--loud', String(v)); level.set(v); }, (how, v) => { words.textContent = how === 'waits' ? 'Erlaub kurz das Mikrofon' : how === 'listens' ? 'BRÜLL!' : how === 'hits' ? 'Kein Mikrofon? Hau auf den Mund!' : v > .75 ? 'Was für eine Kehle!' : v > .4 ? 'Das war laut!' : 'War das alles?'; b.classList.toggle('open', how === 'listens' || how === 'hits'); if (how === 'done') { b.disabled = true; level.hold(v); send(v); } });
  b.onpointerdown = () => S.hit(); b.onclick = () => S.tap();
  return { update(p) { if (p.done !== null) { b.disabled = true; S.end(); } }, end: () => S.end() };
};

const secret: Maker<'secret'> = box => { const c = el('div', 'paper card'), words = el('div'); box.append(c); return { update(p) { c.className = `paper card ${p.tone ?? ''} ${p.text.length > 24 ? 'long' : ''}`; words.replaceChildren(el('b', '', p.text), el('p', '', p.more)); c.replaceChildren(...picture(p.icon, 300), words); } }; };

/** A card that lies face down. From far away all cards look the same, also while a finger is on them. */
const card: Maker<'card'> = (box, send, first) => {
  let p = first, sent = first.seen; const b = el<HTMLButtonElement>('button', 'flip'), inner = el('span'), back = el('span', 'back'), front = el('span', 'front'); b.setAttribute('aria-label', 'Karte aufdecken'); inner.append(back, front); b.append(inner); box.append(b);
  const open = (on: boolean) => { if (b.classList.contains('open') === on) return; b.classList.toggle('open', on); if (!on) return; buzz(20); if (!sent) { sent = true; window.setTimeout(() => send(true), 700); } };
  b.onpointerdown = e => { b.setPointerCapture(e.pointerId); open(true); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => open(false); b.oncontextmenu = e => e.preventDefault(); b.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); open(true); } }; b.onkeyup = b.onblur = () => open(false);
  return { update(q) { p = q; sent ||= q.seen; back.replaceChildren(el('b', '', 'Gedrückt halten')); front.replaceChildren(...picture(p.icon, 260), el('b', '', p.text), el('em', '', p.more)); } };
};

/** The other kinds come with their chapters. */
const MAKERS: { [K in Panel['kind']]?: Maker<K> } = { choice, number, text, shout, secret, card };
export const addKind = <K extends Panel['kind']>(kind: K, make: Maker<K>): void => { (MAKERS as Record<string, unknown>)[kind] = make; };

// ---------------------------------------------------------------- The frame around them
export class PanelView {
  private part: Part | null = null; private key = ''; private title = el('h2', 'paper'); private small = el('p', 'paper'); private box = el('div'); private fuse = el('div'); private burns = '';
  constructor(private root: HTMLElement, private send: (key: string, v: unknown) => void) { this.box.id = 'panel'; this.fuse.id = 'fuse'; this.fuse.append(el('i')); root.append(this.title, this.fuse, this.small, this.box); }
  /** While the game stands still, the fuse does not burn. */
  private held = false; hold(on: boolean): void { if (on === this.held) return; this.held = on; this.burns = ''; }
  /** The kind look only has words, so it is not for this view. */
  show(p: Panel | null): void {
    if (!p || p.kind === 'look') return this.close();
    if (this.key !== `${p.kind} ${p.key}`) {
      this.close(); this.key = `${p.kind} ${p.key}`; const make = MAKERS[p.kind] as Maker<Panel['kind']> | undefined; this.box.dataset.kind = p.kind; this.part = make?.(this.box, v => this.send(p.key, v), p) ?? null;
    }
    // The fuse burns down on its own. The server sends its length only with other news.
    const burn = this.held ? 'held' : p.burn ?? 'one'; if (p.left === undefined || !p.long) { this.burns = ''; this.fuse.hidden = true; } else if (this.burns !== burn) { this.burns = burn; if (!this.held) buzz(40); this.fuse.hidden = false; const i = this.fuse.firstElementChild as HTMLElement; i.style.transition = 'none'; i.style.width = `${p.left / p.long * 100}%`; if (!this.held) { void i.offsetWidth; i.style.transition = `width ${p.left}s linear`; i.style.width = '0%'; } }
    this.title.textContent = p.title; this.small.textContent = p.small ?? ''; this.small.hidden = !p.small; this.part?.update(p);
  }
  /** The poster needs the camera, so a game that has it gives it back. It opens again with the next news. */
  lend(): void { if (this.key.startsWith('camera ')) this.close(); }
  close(): void { this.burns = ''; this.part?.end?.(); this.part = null; this.key = ''; this.box.replaceChildren(); }
}

/** What the player has: the fame with the place, and the gold. What is new jumps in. */
export class PurseView {
  private fame = { n: NaN, box: el('span', 'star'), b: el('b') }; private gold = { n: NaN, box: el('span', 'coin'), b: el('b') }; private place = el('small');
  constructor(private root: HTMLElement) { this.fame.box.append(el('i'), this.fame.b, this.place); this.gold.box.append(el('i'), this.gold.b); root.append(this.fame.box, this.gold.box); }
  show(p: Purse | null): void {
    this.root.hidden = !p; if (!p) return; this.place.textContent = p.of > 1 ? `Platz ${p.place}` : ''; this.put(this.fame, p.fame); this.put(this.gold, p.gold);
  }
  private put(q: { n: number; box: HTMLElement; b: HTMLElement }, now: number): void {
    q.b.textContent = String(now); const more = now - q.n; q.n = now; if (!more || Number.isNaN(more)) return;
    if (more > 0) buzz([25, 45, 25, 45, 25]); else buzz(160); const plus = el('em', more > 0 ? 'more' : 'less', `${more > 0 ? '+' : '−'}${Math.abs(more)}`); q.box.append(plus); setTimeout(() => plus.remove(), 2600); q.box.animate([{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], 380);
  }
}
