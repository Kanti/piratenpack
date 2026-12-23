// What the evening remembers: the fame, the gold, the things that the crew has bought, its decisions, and what happened to whom.
import { Purse, START_GOLD } from './purse.ts';

export const GEAR = ['compass', 'telescope', 'rum', 'oilskin', 'eyepatch', 'parrotFood', 'sabre', 'powder', 'amulet', 'lockpick', 'mapScrap'] as const;
export type Gear = typeof GEAR[number];
/** Something that happened. The oracle asks about it later. wrong: answers that look right */
export interface Moment { question: string; answer: string; wrong: string[] }
/** A medal for the end of the evening. score: who has the highest one gets it. */
export interface Medal { game: string; title: string; why: string; id: string }

export interface Choices {
  stranger?: 'chase' | 'watch' | 'ignore'; telescope?: 'shout' | 'trip' | 'ignore'; route?: 'north' | 'south' | 'around';
  /** The state of the ship after the storm */
  storm?: 'done' | 'close' | 'failed';
  spies?: string[]; spyFound?: boolean; spyFate?: 'plank' | 'mercy' | 'double';
  duel?: 'won' | 'lost'; offering?: 'loot' | 'story' | 'challenge'; ironTooth?: 'save' | 'leave' | 'rob'; future?: 'sail' | 'sell' | 'sink';
  /** What the crew has told the figures, and what it has asked them. Later chapters come back to it. */
  berta?: 'promise' | 'gold' | 'silent'; overboard?: 'rum' | 'balls' | 'box'; master?: 'truth' | 'invite' | 'circle'; aunt?: 'hero' | 'ours' | 'liar'; parley?: 'never' | 'why' | 'take'; asked?: 'krakeel' | 'ironTooth' | 'gold'; truth?: 'tell' | 'cover' | 'self';
  /** The result of the last decision */
  krakeel?: 'forgiven' | 'exposed' | 'silent';
}

export class Night {
  /** The fame decides who is in front. */
  readonly fame = new Purse(); /** The gold. At the end, the loot brings some more fame. */ readonly purse = new Purse(START_GOLD); captain: string | null = null; /** wears the hat, because of the fight for the wheel. Before that, the captain is only on trial. */ crowned: string | null = null; /** has lied best in the tavern */ liar: string | null = null; /** has drawn the worst course, or has crashed first. Krakeel makes fun of this one. */ teased: string | null = null; choices: Choices = {}; moments: Moment[] = []; medals: Medal[] = [];
  /** How much Krakeel trusts the crew. It starts at 0. The last decision uses it. */
  trust = 0;
  /** The clues that the crew has found */
  readonly clues = new Set<string>();
  /** What the figures have answered to the crew tonight. Each answer comes only once. */
  readonly answered = new Set<string>();
  /** There is no time for these stations. */
  readonly dropped = new Set<string>(); /** The crew has mended the ship itself, and everybody can see that. */ patched = false;
  /** Everybody who ever was in the crew. A phone that is away keeps its name. */
  names = new Map<string, string>(); colors = new Map<string, number>();
  private gear = new Map<string, Set<Gear>>(); private curses = new Map<string, number>();
  meet(crew: readonly { id: string; name: string; color: number }[]): void { for (const m of crew) { for (const P of [this.fame, this.purse]) P.open(m.id, crew.map(q => q.id)); this.names.set(m.id, m.name); this.colors.set(m.id, m.color); } }

  /** From a file that knows only gold: this gold was the fame. */
  older(): void { for (const id of this.names.keys()) { const n = this.purse.of(id); this.fame.add(id, n); this.purse.add(id, START_GOLD - n); } }

  /** The test mode knows which stories come first in the tavern. */
  tales: readonly string[] = [];
  /** Who has recorded an own cry */
  readonly cries = new Set<string>();
  /** Everybody whom Krakeel knows, and for how many seconds the phone has been away */
  readonly aboard = new Map<string, number>();
  welcome(crew: readonly { id: string }[]): void { for (const m of crew) if (!this.aboard.has(m.id)) this.aboard.set(m.id, 0); }

  give(id: string, g: Gear): void { const S = this.gear.get(id) ?? new Set(); S.add(g); this.gear.set(id, S); }
  has(id: string, g: Gear): boolean { return this.gear.get(id)?.has(g) ?? false; }
  /** Uses it up. The answer tells if it was there. */
  use(id: string, g: Gear): boolean { return this.gear.get(id)?.delete(g) ?? false; }
  owner(g: Gear): string | null { for (const [id, S] of this.gear) if (S.has(g)) return id; return null; }
  gearOf(id: string): Gear[] { return [...this.gear.get(id) ?? []]; }

  /** The amulet stops one curse. The answer tells if the curse came through. */
  curse(id: string): boolean { if (this.use(id, 'amulet')) return false; this.curses.set(id, (this.curses.get(id) ?? 0) + 1); return true; }
  cursed(id: string): number { return this.curses.get(id) ?? 0; }

  /** Everybody with the highest score gets this medal as a candidate. */
  medal(game: string, title: string, why: string, scores: ReadonlyMap<string, number> | readonly (readonly [string, number])[], least = -Infinity): void {
    const L = [...scores], most = Math.max(...L.map(q => q[1])); if (L.length && most > least) for (const [id, n] of L) if (n === most && !id.startsWith('guest-')) this.medals.push({ game, title, why, id });
  }
  remember(question: string, answer: string, wrong: readonly string[]): void { const W = [...new Set(wrong)].filter(q => q !== answer); if (answer && W.length) this.moments.push({ question, answer, wrong: W }); }
}
