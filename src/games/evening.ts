// The way through the evening: which chapter comes next, and what all chapters share.
import type { GameId, Length } from '../shared/show.ts';
import { MINUTES, planned, roundsOf } from './length.ts';
import { market } from './market/rules.ts';
import { guesses, yarns } from './tavern/rules.ts';
import type { Chapter, Script, Show } from './show/engine.ts';
import { customs } from './customs/rules.ts';
import { glitter } from './glitter/rules.ts';
import { fog } from './fog/rules.ts';
import { oracle } from './oracle/rules.ts';
import { cave } from './cave/rules.ts';
import { chart, sailsTo, type Leg } from './chart/rules.ts';
import { flight } from './flight/rules.ts';
import { treasure } from './treasure/rules.ts';
import { finale } from './finale/rules.ts';
import { duel } from './duel/rules.ts';
import { spy } from './spy/rules.ts';
import { storm } from './storm/rules.ts';
import { wheel } from './wheel/rules.ts';
import { GEAR, Night, type Gear } from './show/night.ts';
import { WEIGHT, byPlace } from './show/purse.ts';

/** The reef has its own rules and its own phases. All others are shows with a script. */
export type Station = Exclude<GameId, 'chart' | 'flight'> | 'reef';
/** Where each thing from the market helps */
export const HELPS: Record<Gear, Station> = { compass: 'wheel', telescope: 'fog', rum: 'reef', oilskin: 'storm', eyepatch: 'customs', parrotFood: 'glitter', sabre: 'spy', powder: 'duel', amulet: 'oracle', lockpick: 'cave', mapScrap: 'treasure' };
/** A saved party knows its place in this list as a number. After a change here, count up FORMAT in src/server/saved.ts. */
const WAY: readonly Station[] = ['market', 'yarn', 'guess', 'wheel', 'fog', 'reef', 'storm', 'customs', 'glitter', 'spy', 'duel', 'oracle', 'cave', 'treasure', 'finale'];
/** At the fork the captain chooses one of these two. */
const ROUTES: Partial<Record<Station, 'north' | 'south'>> = { fog: 'north', reef: 'south' };
/** rounds: from the length of the evening. Without it, a chapter has its own number. */
const SCRIPTS: Record<GameId, (e: Evening, rounds?: number) => Chapter> = {
  market: (e, n) => s => market(s, e.goods, n), yarn: (e, n) => s => yarns(s, n, e.night.dropped.has('guess')), guess: (_, n) => s => guesses(s, n), wheel: () => wheel, fog: () => fog, storm: (_, n) => s => storm(s, n), customs: (_, n) => s => customs(s, n), glitter: (_, n) => s => glitter(s, n),
  spy: (_, n) => s => spy(s, n), duel: (_, n) => s => duel(s, n), oracle: (_, n) => s => oracle(s, n), cave: (_, n) => s => cave(s, n), treasure: () => treasure, finale: () => finale, chart: e => e.chart(), flight: e => e.flight(),
};
export const isStation = (s: unknown): s is Station => typeof s === 'string' && (WAY as readonly string[]).includes(s);

/** On a short evening the crew can leave out one of each pair. The reef stands for both ways at the fork. */
const PAIRS: readonly (readonly [Station, Station])[] = [['market', 'yarn'], ['wheel', 'reef'], ['storm', 'customs'], ['glitter', 'oracle']];

const PAINTED: Record<string, string> = { sail: 'Wer hat das große Segel gemalt?', flag: 'Wer hat die Flagge gemalt?', figure: 'Wer hat die Galionsfigur gemalt?', cannon: 'Wer hat unsere Kanonen gemalt?' };

export class Evening {
  readonly night = new Night(); private done = -1;
  /** Seconds since the crew has left its table in the tavern */
  clock = 0;
  private flexible: ReadonlySet<Station>;
  /** length: null gives each chapter its own number of rounds, for the tests. */
  constructor(public length: Length | null = null, random: () => number = Math.random) { this.flexible = new Set(PAIRS.map(p => p[random() < .5 ? 0 : 1])); }
  /** The crew gets a question about these stations. */
  get asks(): ReadonlySet<Station> { return this.length === 'short' ? this.flexible : new Set(); }
  /** Between two stations the TV shows the chart. Without it, Krakeel flies ahead, and the evening looks like one long film. */
  charts = false;
  /** The next chapter, or null at the end of the evening. When the ship must sail to it, the chart or the flight comes first. */
  next(): Station | 'chart' | 'flight' | null {
    if (this.bound) { const s = this.bound; this.bound = null; return s; } do this.done++; while (this.skips(WAY[this.done]));
    const s = WAY[this.done] ?? null, jumped = this.jumped; this.jumped = false; if (!s || jumped || !sailsTo(s, this.night.choices.route === 'around')) return s; this.bound = s; return this.charts ? 'chart' : 'flight';
  }
  /** The ship is on its way to this station. */
  private bound: Station | null = null; private jumped = false;
  /** The gold on the last chart, and whether there was one */
  private charted: Map<string, number> | null = null;
  /** The chart shows where the crew was, and what has changed since the last chart. */
  chart(): Chapter { return this.leg(chart); }
  flight(): Chapter { return this.leg(flight); }
  private leg(tell: (s: Show, leg: Leg) => Script): Chapter {
    const to = this.bound ?? 'wheel', until = WAY.indexOf(to), way = WAY.slice(0, until).filter(s => !this.skips(s)), was = this.charted ?? new Map<string, number>(), first = !this.charted, around = this.night.choices.route === 'around';
    return s => { this.charted = new Map(s.ids.map(id => [id, this.night.purse.of(id)])); return tell(s, { way, to, around, first, was }); };
  }
  private skips(s: Station | undefined): boolean { if (s && this.night.dropped.has(s)) return true; const way = s && ROUTES[s], { route } = this.night.choices; return !!way && !!route && way !== route; }
  /** The show after this one, so that the TV can build its stage early */
  get after(): GameId | null { if (this.bound) return this.bound === 'reef' ? null : this.bound; let i = this.done + 1; while (this.skips(WAY[i])) i++; const s = WAY[i]; if (s && ROUTES[s] && !this.night.choices.route) return null; return !s || s === 'reef' ? null : s; }
  /** Goes to this chapter, for a test */
  jump(to: Station): void { this.done = WAY.indexOf(to) - 1; this.jumped = true; this.bound = null; const way = ROUTES[to]; if (way) this.night.choices.route = way; if (this.length) { const seconds = MINUTES[this.length] * 60, whole = WAY.filter(s => s !== 'fog'); this.clock = seconds - planned(this.later, whole, seconds); } }
  /** An evening on which the crew can leave out exactly these stations. This is for a test. */
  shorten(stations: readonly Station[]): void { this.length = 'short'; this.flexible = new Set(stations); }
  script(game: GameId, rounds?: number): Chapter {
    // On a short evening Berta has too many guests, and her own game falls away.
    if (this.length && game === 'yarn' && this.rounds('guess') < 2) this.night.dropped.add('guess'); this.night.asks = this.asks; return SCRIPTS[game](this, rounds ?? (this.length && game !== 'chart' && game !== 'flight' ? this.rounds(game) : undefined));
  }
  /** What comes after this chapter, as far as somebody can know it now. At the fork only one of the two ways counts. */
  private get later(): Station[] { return WAY.slice(this.done + 1).filter(s => !this.skips(s) && (s !== 'fog' || !!this.night.choices.route)); }
  /** So many rounds the next chapter gets. When the crew is slow, the later chapters become shorter. */
  rounds(now: Station | 'yard'): number { return roundsOf(now, this.later, MINUTES[this.length ?? 'middle'] * 60 - this.clock); }
  /** Only things that help tonight. Where the crew can leave out a station, the trader does not sell the thing for it. */
  get goods(): readonly Gear[] { return GEAR.filter(g => !this.asks.has(HELPS[g])); }

  // ---------------------------------------------------------------- Chapters without a script pay here.
  /** The gold for some parts of the ship. wins: parts on the ship, praise: nails, share: so much of the gold of the whole shipyard */
  payParts(scores: readonly { id: string; wins: number; praise: number }[], share: number): ReadonlyMap<string, number> { return this.pay(byPlace(scores.map(s => ({ id: s.id, score: s.wins * 100 + s.praise })), WEIGHT.early * share)); }
  leaveYard(scores: readonly { id: string; wins: number; praise: number }[], makers: readonly (readonly [part: string, id: string])[] = []): void {
    if (scores.length < 2) return;
    this.night.medal('yard', 'Meisterkritzler', 'hat die meisten Schiffsteile gemalt', scores.map(s => [s.id, s.wins] as const), 0); this.night.medal('yard', 'Krummer Kiel', 'hat die wenigsten Stimmen bekommen', scores.map(s => [s.id, -s.praise] as const));
    const N = (id: string) => this.night.names.get(id) ?? 'Jemand'; for (const [part, id] of makers) if (part in PAINTED) this.night.remember(PAINTED[part]!, N(id), scores.map(s => N(s.id)));
  }
  payReef(ranking: readonly { id: string; place: number }[]): ReadonlyMap<string, number> {
    const gold = this.pay(byPlace(ranking.map(r => ({ id: r.id, score: -r.place })), WEIGHT.middle)); if (ranking.length < 2) return gold;
    this.night.medal('reef', 'Riffkönig', 'ist am weitesten durch das Riff gekommen', ranking.map(r => [r.id, -r.place] as const)); this.night.medal('reef', 'Landratte des Abends', 'hat als Erster sein Boot versenkt', ranking.map(r => [r.id, r.place] as const));
    const N = (id: string) => this.night.names.get(id) ?? 'Jemand', last = [...ranking].sort((a, b) => b.place - a.place)[0]!; this.night.teased = last.id; this.night.remember('Wer ist im Riff zuerst gekracht?', N(last.id), ranking.map(r => N(r.id))); return gold;
  }
  private pay(list: ReadonlyMap<string, number>): ReadonlyMap<string, number> { for (const [id, n] of list) this.night.purse.add(id, n); return list; }
}
