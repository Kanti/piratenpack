// The way through the evening: which chapter comes next, and what all chapters share.
import type { GameId } from '../shared/show.ts';
import { market } from './market/rules.ts';
import { guesses, yarns } from './tavern/rules.ts';
import type { Chapter } from './show/engine.ts';
import { customs } from './customs/rules.ts';
import { glitter } from './glitter/rules.ts';
import { fog } from './fog/rules.ts';
import { oracle } from './oracle/rules.ts';
import { cave } from './cave/rules.ts';
import { treasure } from './treasure/rules.ts';
import { finale } from './finale/rules.ts';
import { duel } from './duel/rules.ts';
import { spy } from './spy/rules.ts';
import { storm } from './storm/rules.ts';
import { wheel } from './wheel/rules.ts';
import { GEAR, Night, type Gear } from './show/night.ts';
import { WEIGHT, byPlace } from './show/purse.ts';

/** The reef has its own rules and its own phases. All others are shows with a script. */
export type Station = GameId | 'reef';
/** Where each thing from the market helps */
export const HELPS: Record<Gear, Station> = { compass: 'wheel', telescope: 'fog', rum: 'reef', oilskin: 'storm', eyepatch: 'customs', parrotFood: 'glitter', sabre: 'spy', powder: 'duel', amulet: 'oracle', lockpick: 'cave', mapScrap: 'treasure' };
const WAY: readonly Station[] = ['market', 'yarn', 'guess', 'wheel', 'fog', 'reef', 'storm', 'customs', 'glitter', 'spy', 'duel', 'oracle', 'cave', 'treasure', 'finale'];
/** At the fork the captain chooses one of these two. */
const ROUTES: Partial<Record<Station, 'north' | 'south'>> = { fog: 'north', reef: 'south' };
const SCRIPTS: Partial<Record<GameId, (e: Evening) => Chapter>> = {
  market: e => s => market(s, e.goods), yarn: () => s => yarns(s), guess: () => s => guesses(s), wheel: () => wheel, fog: () => fog, storm: () => storm, customs: () => s => customs(s), glitter: () => glitter, spy: () => spy, duel: () => duel, oracle: () => oracle, cave: () => cave, treasure: () => treasure, finale: () => finale,
};
export const isStation = (s: unknown): s is Station => typeof s === 'string' && (WAY as readonly string[]).includes(s);

const PAINTED: Record<string, string> = { sail: 'Wer hat das große Segel gemalt?', flag: 'Wer hat die Flagge gemalt?', figure: 'Wer hat die Galionsfigur gemalt?' };

export class Evening {
  readonly night = new Night(); private done = -1;
  /** The next chapter, or null at the end of the evening */
  next(): Station | null { do this.done++; while (this.skips(WAY[this.done])); return WAY[this.done] ?? null; }
  private skips(s: Station | undefined): boolean { const way = s && ROUTES[s], { route } = this.night.choices; return !!way && !!route && way !== route; }
  /** The show after this one, so that the TV can build its stage early */
  get after(): GameId | null { let i = this.done + 1; while (this.skips(WAY[i])) i++; const s = WAY[i]; if (s && ROUTES[s] && !this.night.choices.route) return null; return !s || s === 'reef' ? null : s; }
  /** Goes to this chapter, for a test */
  jump(to: Station): void { this.done = WAY.indexOf(to) - 1; const way = ROUTES[to]; if (way) this.night.choices.route = way; }
  script(game: GameId): Chapter { return SCRIPTS[game]!(this); }
  /** Only things that help tonight. When there are too few, the trader shows everything that he has. */
  get goods(): readonly Gear[] { const L = GEAR.filter(g => WAY.includes(HELPS[g])); return L.length < 5 ? GEAR : L; }

  // ---------------------------------------------------------------- Chapters without a script pay here.
  /** wins: parts on the ship, praise: nails */
  payYard(scores: readonly { id: string; wins: number; praise: number }[], makers: readonly (readonly [part: string, id: string])[] = []): void {
    this.pay(byPlace(scores.map(s => ({ id: s.id, score: s.wins * 100 + s.praise })), WEIGHT.early)); if (scores.length < 2) return;
    this.night.medal('yard', 'Meisterkritzler', 'hat die meisten Schiffsteile gemalt', scores.map(s => [s.id, s.wins] as const), 0); this.night.medal('yard', 'Krummer Kiel', 'hat die wenigsten Nägel bekommen', scores.map(s => [s.id, -s.praise] as const));
    const N = (id: string) => this.night.names.get(id) ?? 'Jemand'; for (const [part, id] of makers) if (part in PAINTED) this.night.remember(PAINTED[part]!, N(id), scores.map(s => N(s.id)));
  }
  payReef(ranking: readonly { id: string; place: number }[]): void {
    this.pay(byPlace(ranking.map(r => ({ id: r.id, score: -r.place })), WEIGHT.middle)); if (ranking.length < 2) return;
    this.night.medal('reef', 'Riffkönig', 'ist am weitesten durch das Riff gekommen', ranking.map(r => [r.id, -r.place] as const)); this.night.medal('reef', 'Landratte des Abends', 'hat als Erster sein Boot versenkt', ranking.map(r => [r.id, r.place] as const));
    const N = (id: string) => this.night.names.get(id) ?? 'Jemand', last = [...ranking].sort((a, b) => b.place - a.place)[0]!; this.night.teased = last.id; this.night.remember('Wer ist im Riff zuerst gekracht?', N(last.id), ranking.map(r => N(r.id)));
  }
  private pay(list: ReadonlyMap<string, number>): void { for (const [id, n] of list) this.night.purse.add(id, n); }
}
