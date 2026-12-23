// The shipyard: The crew paints its ship, part by part. All paint the same part, then each player drives one nail into the best draft of somebody else.
// The part with the most nails goes on the ship. Who made the most parts is captain on trial, and this nail counts double when all are equal.
import { PARTS, fits, isPainted, isStroke, undone, type Drawing, type Part, type ShipParts } from '../../shared/drawing.ts';
import type { Mood } from '../reef-slalom/mood.ts';
import { doodle } from './doodles.ts';
import { BUILD, BURNS, CALLED, CALLS, CHOOSE, EXPLAINS, FIRST_LIGHT, GRACE, LATEST_LIGHT, LAUNCH, LEAST_DRAW, LEAST_VOTE, LEAVE, WARNING, WARNS_FOR, hungAt, nailsEnd, revealAt } from './timing.ts';

/** leave: somebody ends it early, and the clouds close. */
export type Step = 'draw' | 'vote' | 'nails' | 'build' | 'launch' | 'leave';
export interface Nail { by: string; on: number }
/** What the TV must know. All times are values of the clock. */
export interface YardState {
  round: number; part: Part; step: Step; at: number;
  /** The candle burns from lit to out. Before the first stroke of everybody it does not burn. */
  lit: number | null; out: number | null;
  /** Players who have not painted anything yet, and players who are ready */
  waiting: string[]; done: string[];
  drafts: number;
  /** Who has chosen. Nobody sees what, before all nails come. */
  voted: string[];
  nails: Nail[]; tie: 'captain' | 'coin' | null; winner: number | null;
  /** Who made the drafts. Empty before the nails, null is Krakeel. */
  authors: (string | null)[];
  captain: string | null;
}
/** What one phone must know. left: seconds of the candle, null when it does not burn */
export interface PhoneYard { round: number; part: Part; step: Step; left: number | null; long: number; done: boolean; drafts: number; own: number | null; vote: number | null; winner: number | null; /** so many nails the own draft got */ nails: number; captain: boolean; /** the last part */ last: boolean; /** so many seconds until the TV shows who has won. The phone must not tell it before. */ tells: number }
export interface Mate { id: string; bot: boolean; here: boolean }
interface Sheet { drawing: string[]; done: boolean }

export class Shipyard {
  /** Who has painted the parts that are on the ship */
  makers: [part: Part, id: string][] = [];
  /** So many rounds have paid their fame. */
  paid = 0;
  round = 0; step: Step = 'draw'; at = 0; ship: ShipParts = {}; captain: string | null = null; drafts: { id: string | null; drawing: Drawing }[] = [];
  private lit: number | null = null; private out: number | null = null; private sheets = new Map<string, Sheet>(); private votes = new Map<string, number>(); private nails: Nail[] = []; private tie: YardState['tie'] = null; private winner: number | null = null;
  private wins = new Map<string, number>(); private praise = new Map<string, number>(); private crew: readonly Mate[] = []; private plans = new Map<string, number>(); private motifs: number[] = []; private clock = 0; private last = PARTS.length - 1;
  constructor(private random: () => number = Math.random) { }

  /** parts: so many of them the crew paints. The others stay old. */
  begin(clock: number, crew: readonly Mate[], parts: number = PARTS.length): void { this.last = Math.min(parts, PARTS.length) - 1; this.clock = clock; this.crew = crew; this.round = this.paid = 0; this.makers = []; this.paint(); }
  /** After a break of the whole game: The same step starts again. All drawings and nails are still there, and the candle is new. */
  resume(clock: number, crew: readonly Mate[]): void { this.clock = clock; this.crew = crew; this.go(this.step); if (this.step === 'draw' && this.lit !== null) this.light(); }
  get part(): Part { return PARTS[this.round]!; }
  get rounds(): number { return this.last + 1; }
  /** It is time for the fame of this round. */
  get pays(): boolean { return this.step === 'build' && this.paid <= this.round && this.clock - this.at >= BUILD.paid; }
  get finished(): boolean { return this.clock - this.at >= (this.step === 'launch' ? LAUNCH.end : this.step === 'leave' ? LEAVE : Infinity); }

  // ---------------------------------------------------------------- What the players do. Each answer is true when others must know it.
  stroke(id: string, round: unknown, s: unknown): boolean {
    if (this.step !== 'draw' || round !== this.round || !isStroke(s)) return false; const q = this.sheet(id), first = !isPainted(q.drawing); if (!fits(q.drawing, s)) return false; q.drawing.push(s); q.done = false; return first;
  }
  undo(id: string, round: unknown): boolean { if (this.step !== 'draw' || round !== this.round) return false; const q = this.sheet(id); q.drawing = undone(q.drawing); q.done = false; return !isPainted(q.drawing); }
  ready(id: string, round: unknown, done: boolean): boolean { const q = this.sheets.get(id); if (this.step !== 'draw' || round !== this.round || !q || q.done === done || (done && !isPainted(q.drawing))) return false; q.done = done; return true; }
  vote(id: string, round: unknown, on: unknown): boolean { const d = typeof on === 'number' ? this.drafts[on] : undefined; if (this.step !== 'vote' || round !== this.round || !d || d.id === id || this.votes.get(id) === on) return false; this.votes.set(id, on as number); return true; }
  /** What each one has done for the ship: parts that are on it, and nails in the own drafts */
  scores(ids: readonly string[]): { id: string; wins: number; praise: number }[] { return ids.map(id => ({ id, wins: this.wins.get(id) ?? 0, praise: this.praise.get(id) ?? 0 })); }
  /** The same, but only for the part of this round */
  scoresNow(ids: readonly string[]): { id: string; wins: number; praise: number }[] { return ids.map(id => { const own = this.drafts.findIndex(d => d.id === id); return { id, wins: own >= 0 && own === this.winner ? 1 : 0, praise: own < 0 ? 0 : this.nails.filter(q => q.on === own).length }; }); }
  drawing(id: string): Drawing { return this.sheets.get(id)?.drawing ?? []; }
  /** Ends everything. What is on the ship stays there. */
  leave(): boolean { if (this.step === 'leave' || (this.step === 'launch' && this.clock - this.at > LAUNCH.curtain - .5)) return false; this.go('leave'); return true; }

  // ---------------------------------------------------------------- The clock
  /** Returns true when others must know the new state. */
  update(clock: number, crew: readonly Mate[]): boolean {
    this.clock = clock; this.crew = crew; const t = clock - this.at, here = crew.filter(c => c.here && !c.bot); let news = false;
    if (this.step === 'draw') {
      for (const c of crew) if (c.bot && !this.sheets.get(c.id)?.done && t >= this.plan(c.id, 7, 20)) { const { drawing, motif } = doodle(this.part, this.random, this.motifs); this.motifs.push(motif); this.sheets.set(c.id, { drawing: [...drawing], done: true }); news = true; }
      if (this.lit === null && (t >= LATEST_LIGHT || (t >= FIRST_LIGHT && here.length > 0 && here.every(c => isPainted(this.drawing(c.id)))))) { this.light(); news = true; }
      const all = crew.filter(c => c.here || c.bot), left = this.out === null ? Infinity : this.out - clock, speaks = (left < WARNING && left > WARNING - WARNS_FOR) || (!this.round && clock < this.explained); if ((this.out !== null && clock >= this.out + GRACE) || (t >= LEAST_DRAW && !speaks && all.length > 0 && all.every(c => this.sheets.get(c.id)?.done))) { this.collect(); return true; }
    } else if (this.step === 'vote') {
      const hung = hungAt(this.drafts.length); for (const c of crew) if (c.bot && !this.votes.has(c.id) && t >= hung + this.plan(c.id, .8, 6)) { const L = this.drafts.map((_, i) => i).filter(i => this.drafts[i]!.id !== c.id); if (L.length) { this.votes.set(c.id, this.one(L)); news = true; } }
      if (t >= hung + CHOOSE || (t >= Math.max(LEAST_VOTE, hung) && crew.filter(c => c.here || c.bot).every(c => this.votes.has(c.id)))) { this.count(); return true; }
    } else if (this.step === 'nails') { if (t >= nailsEnd(this.nails.length, !!this.tie)) { this.build(); return true; } }
    else if (this.step === 'build' && t >= BUILD.end) { if (this.round < this.last) { this.round++; this.paint(); } else this.go('launch'); return true; }
    return news;
  }
  private go(step: Step): void { this.step = step; this.at = this.clock; this.plans.clear(); }
  private light(): void { this.lit = this.clock; this.out = this.lit + BURNS[this.part]; }
  /** In the first round he explains the candle. When he calls somebody at that moment, he finishes that first. */
  private get explained(): number { const lit = this.lit ?? this.clock, u = lit - this.at; return (u > CALLS && u < CALLED ? this.at + CALLED : lit) + EXPLAINS; }
  private paint(): void { this.go('draw'); this.sheets.clear(); this.votes.clear(); this.drafts = []; this.nails = []; this.tie = this.winner = this.lit = this.out = null; this.motifs = []; if (this.round) this.light(); }
  /** The candle is out, or all are ready. Nobody knows who made which draft. */
  private collect(): void {
    this.drafts = this.mix([...this.sheets].filter(([, q]) => isPainted(q.drawing)).map(([id, q]) => ({ id, drawing: q.drawing }))); if (this.drafts.length > 1) return this.go('vote');
    if (!this.drafts.length) this.drafts = [{ id: null, drawing: doodle(this.part, this.random).drawing }]; this.winner = 0; this.go('nails');
  }
  private count(): void {
    this.nails = this.mix([...this.votes].map(([by, on]) => ({ by, on }))); const n = this.drafts.map((_, i) => this.nails.filter(q => q.on === i).length), most = Math.max(...n), best = n.flatMap((q, i) => q === most ? [i] : []), captains = this.captain === null ? undefined : this.votes.get(this.captain);
    if (best.length === 1) this.winner = best[0]!; else if (captains !== undefined && best.includes(captains)) { this.tie = 'captain'; this.winner = captains; } else { this.tie = 'coin'; this.winner = this.one(best); }
    this.drafts.forEach((d, i) => { if (d.id) this.praise.set(d.id, (this.praise.get(d.id) ?? 0) + n[i]!); }); this.go('nails');
  }
  private build(): void {
    const d = this.drafts[this.winner!]!; this.ship = { ...this.ship, [this.part]: d.drawing }; if (d.id) { this.wins.set(d.id, (this.wins.get(d.id) ?? 0) + 1); this.makers.push([this.part, d.id]); }
    const most = Math.max(0, ...this.wins.values()); let L = [...this.wins].filter(([, n]) => n === most).map(([id]) => id); const loved = Math.max(0, ...L.map(id => this.praise.get(id) ?? 0)); L = L.filter(id => (this.praise.get(id) ?? 0) === loved); if (L.length && !(this.captain && L.includes(this.captain))) this.captain = this.one(L); this.go('build');
  }

  private sheet(id: string): Sheet { let q = this.sheets.get(id); if (!q) this.sheets.set(id, q = { drawing: [], done: false }); return q; }
  /** When a practice pirate does its work in this step */
  private plan(id: string, from: number, to: number): number { let p = this.plans.get(id); if (p === undefined) this.plans.set(id, p = from + this.random() * (to - from)); return p; }
  private one<T>(L: readonly T[]): T { return L[Math.floor(this.random() * L.length)]!; }
  private mix<T>(L: T[]): T[] { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [L[i], L[j]] = [L[j]!, L[i]!]; } return L; }

  // ---------------------------------------------------------------- What the others see
  state(): YardState {
    const open = this.step === 'nails' || this.step === 'build', known = (id: string) => this.crew.some(c => c.id === id);
    return { round: this.round, part: this.part, step: this.step, at: this.at, lit: this.lit, out: this.out, waiting: this.step === 'draw' ? this.crew.filter(c => c.here && !c.bot && !isPainted(this.drawing(c.id))).map(c => c.id) : [], done: [...this.sheets].filter(([id, q]) => q.done && known(id)).map(([id]) => id), drafts: this.drafts.length, voted: [...this.votes.keys()], nails: open ? this.nails : [], tie: open ? this.tie : null, winner: open ? this.winner : null, authors: open ? this.drafts.map(d => d.id) : [], captain: this.captain };
  }
  phone(id: string): PhoneYard {
    const open = this.step === 'nails' || this.step === 'build', own = this.drafts.findIndex(d => d.id === id);
    return { round: this.round, part: this.part, step: this.step, left: this.step === 'draw' && this.out !== null ? Math.max(0, this.out - this.clock) : null, long: BURNS[this.part], done: this.sheets.get(id)?.done ?? false, drafts: this.drafts.length, own: own < 0 ? null : own, vote: this.votes.get(id) ?? null, winner: open ? this.winner : null, nails: open && own >= 0 ? this.nails.filter(q => q.on === own).length : 0, captain: this.captain === id, last: this.round >= this.last, tells: Math.max(0, this.at + (this.step === 'nails' ? revealAt(this.nails.length, !!this.tie) : this.step === 'launch' ? LAUNCH.name : 0) - this.clock) };
  }
}

/** The face of a player. TV and phones use the same rule. */
export function yardMood(id: string, y: YardState, clock: number): Mood {
  const t = clock - y.at, won = y.winner !== null && y.authors[y.winner] === id;
  if (y.step === 'draw') return y.out !== null && y.out - clock < WARNING && !y.done.includes(id) ? 'fear' : y.round && t < 2 ? 'joy' : 'calm';
  if (y.step === 'nails') { const r = revealAt(y.nails.length, !!y.tie); return t < r ? t > .6 && y.drafts > 1 ? 'grim' : 'calm' : won ? 'joy' : t < r + 1.8 && y.authors.includes(id) ? 'sad' : 'calm'; }
  if (y.step === 'build') return won && t > BUILD.there ? 'joy' : t > BUILD.fame && t < BUILD.fame + 1.8 ? 'grim' : 'calm';   // Nobody likes to see the fame of somebody else.
  if (y.step === 'launch') return t < LAUNCH.name ? 'joy' : t < LAUNCH.smash ? 'calm' : t < LAUNCH.smash + 1 ? 'fear' : t > LAUNCH.slide && t < LAUNCH.plash + .5 ? 'fear' : 'joy';
  return 'calm';
}
