// Two things to collect. Fame comes from each chapter: it shares out one pot, and no chapter alone decides the evening. Gold comes only from real loot.
export interface Result { id: string; /** more is better */ score: number }
export type Success = 'done' | 'close' | 'failed';
/** The base share of the pot goes to everybody in equal parts. In a large crew it is larger, so nobody falls far behind. */
export const baseShare = (n: number): number => n >= 8 ? .5 : .4;
/** Nobody gets more than this many times the average of a chapter. */
export const MOST = 2.5, MOST_TOGETHER = 2;
/** Later chapters are worth more. */
export const WEIGHT = { early: 1, middle: 1.25, late: 1.5 } as const;

/** Place 1 gets as many points as there are players, the last one gets 1. Players with the same score share their places. */
export function placePoints(L: readonly Result[]): Map<string, number> {
  const S = [...L].sort((a, b) => b.score - a.score), n = S.length, out = new Map<string, number>();
  for (let i = 0; i < n;) { let j = i; while (j < n && S[j]!.score === S[i]!.score) j++; const p = n - (i + j - 1) / 2; for (let k = i; k < j; k++) out.set(S[k]!.id, p); i = j; } return out;
}
/** Shares the rest of the pot after these points, but nobody gets more than the limit. What is left goes to the others. */
function share(ids: readonly string[], points: ReadonlyMap<string, number>, pot: number, base: number, limit: number): Map<string, number> {
  const n = ids.length, out = new Map(ids.map(id => [id, pot * base / n])), free = new Set(ids); let rest = pot * (1 - base);
  for (let round = 0; round < n && rest > .01 && free.size; round++) {
    const sum = [...free].reduce((a, id) => a + (points.get(id) ?? 0), 0), part = rest / (sum || free.size); let spent = 0;
    for (const id of [...free]) { const want = part * (sum ? points.get(id) ?? 0 : 1), room = limit * pot / n - out.get(id)!, give = Math.min(want, room); out.set(id, out.get(id)! + give); spent += give; if (want >= room - 1e-9) free.delete(id); }
    rest -= spent; if (spent < .01) break;
  }
  return new Map([...out].map(([id, x]) => [id, Math.round(x)]));
}
/** Everybody against everybody: the place counts. One player alone gets what a player gets on average. */
export function byPlace(L: readonly Result[], weight: number): Map<string, number> { return share(L.map(r => r.id), placePoints(L), 100 * L.length * weight, baseShare(L.length), MOST); }
/** The crew together: the pot depends on the success, and the share on what each one has done. score: the work of this player */
export function together(L: readonly Result[], weight: number, success: Success): Map<string, number> { return share(L.map(r => r.id), new Map(L.map(r => [r.id, Math.max(0, r.score)])), 100 * L.length * weight * { done: 1, close: .75, failed: .5 }[success], baseShare(L.length), MOST_TOGETHER); }

/** So much gold everybody has at the start */
export const START_GOLD = 50;
/** One for the fame and one for the gold. start: what the first players have */
export class Purse {
  /** The name comes from the first version, and old files of a party have it too. */
  private gold = new Map<string, number>();
  constructor(private start = 0) { }
  has(id: string): boolean { return this.gold.has(id); }
  of(id: string): number { return this.gold.get(id) ?? 0; }
  /** Nobody goes below 0. The answer is what really changed. */
  add(id: string, n: number): number { const old = this.of(id), now = Math.max(0, old + Math.round(n)); this.gold.set(id, now); return now - old; }
  /** A new player starts with the average of the others. */
  open(id: string, others: readonly string[]): void { if (this.gold.has(id)) return; const L = others.filter(q => this.gold.has(q)); this.gold.set(id, L.length ? Math.round(L.reduce((a, q) => a + this.of(q), 0) / L.length) : this.start); }
  /** The one with the most comes first. */
  ranking(ids: readonly string[]): string[] { return [...ids].sort((a, b) => this.of(b) - this.of(a)); }
  place(id: string, ids: readonly string[]): number { return 1 + ids.filter(q => this.of(q) > this.of(id)).length; }
}
