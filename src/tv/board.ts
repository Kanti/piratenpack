// The papers in the upper part of the picture: what is for sale, what the crew can choose, what everybody has said.
// They are text, so they are HTML and not a part of the 3D picture. A small paper can hang above the head of each player.
import { COLORS, type PlayerInfo } from '../shared/protocol.ts';
import type { Board, ShowState, Tag } from '../shared/show.ts';
import { hasIcon, iconUrl } from '../stage/icons.ts';

const el = (t: string, k = '', s = '') => { const e = document.createElement(t); if (k) e.className = k; if (s) e.textContent = s; return e; };
const picture = (name: string | undefined, k: string): HTMLElement[] => { if (!hasIcon(name)) return []; const e = document.createElement('img'); e.className = k; e.alt = ''; e.src = iconUrl(name, 300); return [e]; };
/** A text with more than one line makes its box as wide as possible. This makes it only as wide as the longest line. */
export function fit(e: HTMLElement): void { e.style.width = ''; const r = document.createRange(); r.selectNodeContents(e); const L = [...r.getClientRects()].filter(q => q.width); if (L.length) e.style.width = `calc(var(--e) * ${((Math.max(...L.map(q => q.right)) - Math.min(...L.map(q => q.left))) * 1.012 + 1) / Math.min(innerWidth / 100, innerHeight * .017778)})`; }
/** So long the TV shows how much gold each one gets */
const GOLD_SHOWS = 3;

/** Somebody who is not in the picture gets no tag at its edge */
const inside = (x: number): boolean => x > -.02 && x < 1.02;
export class BoardView {
  private box = el('div'); private heads = el('div'); private shown = ''; private tags = new Map<string, { e: HTMLElement; text: string; at: string }>(); private names = '';
  constructor() { this.box.id = 'board'; this.heads.id = 'tags'; this.box.hidden = true; document.body.append(this.heads, this.box); }
  /** at: where the heads are, from 0 to 1 */
  draw(show: Partial<Pick<ShowState, 'board' | 'gold' | 'tags' | 'names'>> | null, clock: number, crew: readonly PlayerInfo[], at: readonly { id: string; x: number; y: number }[]): void {
    const b = show?.board ?? null, people = crew.map(c => `${c.id}${c.color}`).join(), text = b ? JSON.stringify(b) + people : ''; if (text !== this.shown) { this.shown = text; this.paint(b, crew); }
    const g = show?.gold, u = g ? clock - g.at : 9, gold = g && u > .4 && u < GOLD_SHOWS ? Object.fromEntries(g.list.map(([id, n]): [string, Tag] => [id, { text: `${n > 0 ? '+' : ''}${n}`, tone: n > 0 ? 'gold' : 'bad' }])) : null, own: Record<string, Tag> = gold ?? show?.tags ?? {}, all: Record<string, Tag & { name?: string; color?: string }> = show?.names ? Object.fromEntries(crew.map(c => [c.id, { text: '', ...own[c.id], name: c.name, color: COLORS[c.color] }])) : own;
    for (const [id, q] of this.tags) if (!all[id] || !at.some(h => h.id === id && inside(h.x))) { q.e.remove(); this.tags.delete(id); }
    // In a large crew some stand behind others. Then their papers hang higher.
    const e = Math.min(innerWidth / 100, innerHeight * .017778), hung: { x: number; y: number; half: number; high: number }[] = [];
    for (const h of [...at].sort((a, b) => b.y - a.y)) {
      const t = all[h.id]; if (!t || !inside(h.x)) continue; const half = e * (1.3 + Math.max(t.text.length, t.name?.length ?? 0) * .55), high = e * (t.name && t.text ? 5.6 : 3.6), x = Math.max(half, Math.min(innerWidth - half, h.x * innerWidth)); let y = h.y * innerHeight; for (let i = 0; i < hung.length; i++) { const q = hung[i]!; if (Math.abs(q.x - x) < half + q.half && y - high < q.y && q.y - q.high < y) { y = q.y - q.high - e * .1; i = -1; } } hung.push({ x, y, half, high }); let q = this.tags.get(h.id); const words = `${t.name ?? ''} ${t.text} ${t.tone ?? ''}`; if (!q) { const e = el('div', 'tag'); e.append(el('span')); this.heads.append(e); this.tags.set(h.id, q = { e, text: '', at: '' }); }
      if (q.text !== words) { q.text = words; const s = q.e.firstChild as HTMLElement; s.replaceChildren(...(t.name ? [el('b', '', t.name)] : []), t.text); s.className = `paper ${t.tone ?? ''}`; s.style.setProperty('--sheet', t.color && !t.tone ? t.color : ''); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; }
      const to = `${x.toFixed(1)}px ${y.toFixed(1)}px`; if (q.at !== to) { q.at = to; q.e.style.translate = to; }
    }
  }
  private paint(b: Board | null, crew: readonly PlayerInfo[]): void {
    this.box.hidden = !b; if (!b) { this.names = ''; return; }
    const top: HTMLElement[] = []; if (b.big || b.small) { const h = el('header', `paper ${(b.big?.length ?? 0) > 80 ? 'wide' : ''}`), words = el('div'); if (b.big) words.append(el('h2', '', b.big)); if (b.small) words.append(el('p', '', b.small)); h.append(...picture(b.icon, 'thing'), words); top.push(h); }
    if (b.slips?.length) { const L = el('ul'); L.style.setProperty('--across', String(b.across ?? (b.slips.length > 6 ? 3 : 2))); L.dataset.many = String(b.slips.length > 6); L.dataset.split = String(!!b.split); for (const s of b.slips) { const e = el('li', `paper ${s.tone ?? ''}`), words = el('div'); words.append(el('b', '', s.text)); if (s.small) words.append(el('small', '', s.small)); e.append(...picture(s.icon, 'small'), words); if (s.by) { const by = el('span', 'by'); for (const id of s.by) { const c = crew.find(q => q.id === id), d = el('i', '', s.by.length <= 4 ? c?.name : ''); d.style.background = COLORS[c?.color ?? -1] ?? '#8c96b0'; by.append(d); } e.append(by); } L.append(e); } top.push(L); }
    this.box.replaceChildren(...top); { const words = this.box.querySelector<HTMLElement>('header > div'); if (words) fit(words); } const fresh = `${b.big} ${b.slips?.length}`; if (fresh !== this.names) { this.names = fresh; this.box.style.animation = 'none'; void this.box.offsetWidth; this.box.style.animation = ''; }
  }
}
