// Keeps what the TVs measure about their picture. Everybody can read it at /speed, so it contains no names, no addresses and no keys.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const MOST = 1000, PHASES = ['tavern', 'intro', 'yard', 'show', 'lobby', 'film', 'practice', 'race', 'ending'];
const number = (x: unknown): number => { const v = Number(x); return v >= 0 && v < 1e8 ? Math.round(v * 100) / 100 : 0; };
const words = (x: unknown): string => String(x ?? '').slice(0, 120).replace(/[^\x20-\x7e]/g, '');
const numbers = <K extends string>(m: Record<string, unknown>, keys: readonly K[]) => Object.fromEntries(keys.map(k => [k, number(m[k])]));

/** Takes only the known fields. The TV page is open for everybody, so its messages can contain anything. */
export function speedLine(m: Record<string, unknown>): Record<string, unknown> {
  const gpu = m.gpu && typeof m.gpu === 'object' ? numbers(m.gpu as Record<string, unknown>, ['shadow', 'scene', 'blur', 'finish']) : null;
  return { phase: PHASES.find(p => p === m.phase) ?? '?', ...numbers(m, ['boats', 'fps', 'lines', 'quality', 'middle', 'slow', 'worst', 'late', 'stage', 'draw', 'page', 'blocked']), gpu, atMost: m.atMost == null ? null : number(m.atMost), ...numbers(m, ['calls', 'triangles']) };
}
/** The same for a phone, from its own values */
export const phoneLine = (m: Record<string, unknown>): Record<string, unknown> => ({ phone: 1, phase: PHASES.find(p => p === m.phase) ?? '?', ...numbers(m, ['fps', 'worst', 'js', 'busy', 'lines']) });
export const machineLine = (m: Record<string, unknown>): Record<string, unknown> => ({ card: words(m.card), browser: words(m.browser), screen: words(m.screen), ...numbers(m, ['cores', 'paint', 'shaders']) });

export class SpeedLog {
  private lines: string[] = [];
  /** file: here the values survive a restart. null: only in memory */
  constructor(private file: string | null = fileURLToPath(new URL('../../speed.txt', import.meta.url))) {
    if (!file) return; try { this.lines = readFileSync(file, 'utf8').split('\n').filter(Boolean).slice(-MOST); writeFileSync(file, this.lines.map(l => l + '\n').join('')); } catch { /* the first start, or a read-only folder */ }
  }
  /** tv: a number for this page, so that two TVs do not mix */
  add(tv: string, what: Record<string, unknown>): void {
    const l = JSON.stringify({ at: new Date().toISOString().slice(0, 19), tv, ...what }); this.lines.push(l); if (this.lines.length > MOST) this.lines.shift();
    if (this.file) try { appendFileSync(this.file, l + '\n'); } catch { this.file = null; }
  }
  /** The last lines, the newest one at the end */
  read(n: number): string { return this.lines.slice(-n).map(l => l + '\n').join(''); }
}
