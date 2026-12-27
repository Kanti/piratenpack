// The papers in the upper part of the picture: what is for sale, what the crew can choose, what everybody has said.
// They are text, so they are HTML and not a part of the 3D picture. A small paper can hang above the head of each player.
import { COLORS, type PlayerInfo } from '../shared/protocol.ts';
import type { Board, ShowState, Tag } from '../shared/show.ts';
import { Still } from '../stage/digits.ts';
import { hasIcon, iconUrl } from '../stage/icons.ts';
import { OddsRow } from '../stage/odds.ts';

const el = (t: string, k = '', s = '') => { const e = document.createElement(t); if (k) e.className = k; if (s) e.textContent = s; return e; };
const picture = (name: string | undefined, k: string): HTMLElement[] => { if (!hasIcon(name)) return []; const e = document.createElement('img'); e.className = k; e.alt = ''; e.src = iconUrl(name, 300); return [e]; };
/** A text with more than one line makes its box as wide as possible. This makes it only as wide as the longest line. */
export function fit(e: HTMLElement): void { e.style.width = ''; const r = document.createRange(); r.selectNodeContents(e); const L = [...r.getClientRects()].filter(q => q.width); if (L.length) e.style.width = `calc(var(--e) * ${((Math.max(...L.map(q => q.right)) - Math.min(...L.map(q => q.left))) * 1.012 + 1) / Math.min(innerWidth / 100, innerHeight * .017778)})`; }
/** On a light colour the text must be dark. */
const isLight = (c: string): boolean => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) as [number, number, number]; return r * .3 + g * .59 + b * .11 > 128; };
/** So long the TV shows how much fame or gold each one gets */
const PAID_SHOWS = 3;
/** So long it shows that somebody will remember this */
const NOTE_SHOWS = 4.5;

/** Somebody who is not in the picture gets no tag at its edge */
const inside = (x: number): boolean => x > -.02 && x < 1.02;
/** A tag above a head. It does not follow each small step of its player, so everybody can read it. */
interface Hung { e: HTMLElement; text: string; at: string; x: Still; y: Still; lifted: boolean; order: number }
export class BoardView {
  private box = el('div'); private memo = el('div', 'paper'); private noted = 0; private heads = el('div'); private shown = ''; private row: OddsRow | null = null; private tags = new Map<string, Hung>(); private names = '';
  constructor() { this.box.id = 'board'; this.heads.id = 'tags'; this.memo.id = 'memo'; this.memo.hidden = this.box.hidden = true; document.body.append(this.heads, this.box, this.memo); }
  /** at: where the heads are, from 0 to 1 */
  draw(show: Partial<Pick<ShowState, 'board' | 'paid' | 'tags' | 'names' | 'note'>> | null, clock: number, crew: readonly PlayerInfo[], at: readonly { id: string; x: number; y: number }[]): void {
    const b = show?.board ?? null, people = crew.map(c => `${c.id}${c.color}`).join(), text = b ? JSON.stringify(b) + people : ''; if (text !== this.shown) { this.shown = text; this.paint(b, crew); }
    const n = show?.note, news = !!n && clock - n.at < NOTE_SHOWS; if (news !== !this.memo.hidden || news && n.at !== this.noted) { this.memo.hidden = !news; if (news) { this.noted = n.at; this.memo.className = `paper ${n.tone}`; this.memo.textContent = n.text; this.memo.style.animation = 'none'; void this.memo.offsetWidth; this.memo.style.animation = ''; } }
    const g = show?.paid, u = g ? clock - g.at : 9, paid = g && u > .4 && u < PAID_SHOWS ? Object.fromEntries(g.list.map(([id, n]): [string, Tag] => [id, { text: `${n > 0 ? '+' : ''}${n}`, tone: n > 0 ? g.kind : 'bad', mark: g.kind === 'fame' ? 'star' : 'coin' }])) : null, own: Record<string, Tag> = paid ?? show?.tags ?? {}, all: Record<string, Tag & { name?: string; color?: string }> = show?.names ? Object.fromEntries(crew.map(c => [c.id, { text: '', ...own[c.id], name: c.name, color: COLORS[c.color] }])) : own;
    for (const [id, q] of this.tags) if (!all[id] || !at.some(h => h.id === id && inside(h.x))) { q.e.remove(); this.tags.delete(id); }
    // In a large crew some stand behind others. Then their papers hang higher.
    // With all names of a large crew the papers are smaller, so that they fit side by side.
    const now = performance.now(), size = show?.names && crew.length > 7 ? .8 : 1, e = Math.min(innerWidth / 100, innerHeight * .017778) * size, low = (h: { id: string; y: number }): number => { const q = this.tags.get(h.id), y = h.y * innerHeight; if (!q) return y; if (Math.abs(q.order - y) > e * 1.5) q.order = y; return q.order; }, hung: { x: number; y: number; half: number; high: number }[] = [];
    this.heads.style.setProperty('--size', String(size)); for (const h of at.map(h => ({ ...h, low: low(h) })).sort((a, b) => b.low - a.low)) {
      const t = all[h.id]; if (!t || !inside(h.x)) continue; const wide = t.text.length + (t.mark ? 1.6 : t.icon ? 2.9 * t.icon.split(' ').length : 0), name = t.name?.length ?? 0, half = e * (1.3 + (t.row ? wide + name + 1 : Math.max(wide, name)) * .55), high = e * (t.name && t.text && !t.row ? 5.6 : 3.6), x = Math.max(half, Math.min(innerWidth - half, h.x * innerWidth)); let y = Math.max(high + e * .2, h.y * innerHeight), lifted = false; const near = this.tags.get(h.id)?.lifted ? e * 1.4 : 0; for (let i = 0; i < hung.length; i++) { const q = hung[i]!; if (Math.abs(q.x - x) < half + q.half + near && y - high < q.y + near && q.y - q.high < y) { y = q.y - q.high - e * .1; lifted = true; i = -1; } } hung.push({ x, y, half, high }); let q = this.tags.get(h.id); const words = `${t.name ?? ''} ${t.mark ?? t.icon ?? ''} ${t.text} ${t.tone ?? ''}`; if (!q) { const e = el('div', 'tag'); e.append(el('span')); this.heads.append(e); this.tags.set(h.id, q = { e, text: '', at: '', x: new Still(), y: new Still(), lifted, order: y }); } q.lifted = lifted;
      if (q.text !== words) { q.text = words; const s = q.e.firstChild as HTMLElement; s.replaceChildren(...(t.name ? [el('b', '', t.name)] : []), ...(t.mark ? [el('i', t.mark)] : t.icon?.split(' ').flatMap(k => picture(k, 'tool')) ?? []), t.text); s.className = `paper ${t.tone ?? ''}${t.row ? ' row' : ''}`; s.style.setProperty('--line', t.color && !t.tone ? t.color : ''); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; }
      const to = `${Math.round(q.x.next(x, e * .8, now))}px ${Math.round(q.y.next(y, e * .8, now))}px`; if (q.at !== to) { q.at = to; q.e.style.translate = to; }
    }
  }
  private paint(b: Board | null, crew: readonly PlayerInfo[]): void {
    this.box.hidden = !b; const stays = !!b?.odds && !!this.row; if (!b?.odds) this.row = null; if (!b) { this.names = ''; return; }
    const top: HTMLElement[] = []; if (b.big || b.small) { const h = el('header', `paper ${(b.big?.length ?? 0) > 80 ? 'wide' : ''}`), words = el('div'); if (b.big) words.append(el('h2', '', b.big)); if (b.small) words.append(el('p', '', b.small)); h.append(...picture(b.icon, 'thing'), words); if (b.odds) { this.row ??= new OddsRow(); this.row.show(b.odds); h.append(this.row.e); } top.push(h); }
    if (b.slips?.length) { const L = el('ul'); L.style.setProperty('--across', String(b.across ?? (b.slips.length > 6 ? 3 : 2))); L.dataset.many = String(b.slips.length > 6); L.dataset.split = String(!!b.split); L.dataset.rows = String(b.slips.length > (b.across ?? (b.slips.length > 6 ? 3 : 2))); for (const s of b.slips) { const e = el('li', `paper ${s.tone ?? ''}`), words = el('div'); words.append(el('b', '', s.text)); if (s.small) words.append(el('small', '', s.small)); e.append(...picture(s.icon, 'small'), words); if (s.by) { const by = el('span', 'by'); by.dataset.many = String(s.by.length > 3); for (const id of s.by) { const c = crew.find(q => q.id === id), d = el('i', '', s.by.length <= 4 ? c?.name : ''); const paint = COLORS[c?.color ?? -1] ?? '#8c96b0'; d.style.background = paint; if (isLight(paint)) d.style.color = '#14132b'; by.append(d); } e.append(by); } L.append(e); } top.push(L); }
    this.box.replaceChildren(...top); { const words = this.box.querySelector<HTMLElement>('header > div'); if (words) fit(words); } const fresh = `${b.big} ${b.slips?.length}`; if (fresh !== this.names) { this.names = fresh; if (stays) return; this.box.style.animation = 'none'; void this.box.offsetWidth; this.box.style.animation = ''; }
  }
}
