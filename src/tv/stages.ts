// Which stage each show has. Shows with the same key play on the same stage, one after the other.
import { MarketStage } from '../games/market/stage.ts';
import { FogStage } from '../games/fog/stage.ts';
import { StormStage } from '../games/storm/stage.ts';
import { CustomsStage } from '../games/customs/stage.ts';
import { GlitterStage } from '../games/glitter/stage.ts';
import { OracleStage } from '../games/oracle/stage.ts';
import { ChartStage } from '../games/chart/stage.ts';
import { CaveStage } from '../games/cave/stage.ts';
import { TreasureStage } from '../games/treasure/stage.ts';
import { FinaleStage } from '../games/finale/stage.ts';
import { DuelStage } from '../games/duel/stage.ts';
import { SpyStage } from '../games/spy/stage.ts';
import { TavernStage } from '../games/tavern/stage.ts';
import { WheelStage } from '../games/wheel/stage.ts';
import { FlightStage } from '../games/flight/stage.ts';
import type { GameId } from '../shared/show.ts';
import type { Kit, ShowStage } from '../stage/show-stage.ts';

interface Entry { key: string; make: (kit: Kit) => ShowStage }
const market: Entry = { key: 'market', make: k => new MarketStage(k) };
const tavern: Entry = { key: 'tavern', make: k => new TavernStage(k) };
const STAGES: Partial<Record<GameId, Entry>> = { market, yarn: tavern, guess: tavern, wheel: { key: 'wheel', make: k => new WheelStage(k) }, fog: { key: 'fog', make: k => new FogStage(k) }, storm: { key: 'storm', make: k => new StormStage(k) }, customs: { key: 'customs', make: k => new CustomsStage(k) }, glitter: { key: 'glitter', make: k => new GlitterStage(k) }, spy: { key: 'spy', make: k => new SpyStage(k) }, duel: { key: 'duel', make: k => new DuelStage(k) }, oracle: { key: 'oracle', make: k => new OracleStage(k) }, cave: { key: 'cave', make: k => new CaveStage(k) }, treasure: { key: 'treasure', make: k => new TreasureStage(k) }, finale: { key: 'finale', make: k => new FinaleStage(k) }, chart: { key: 'chart', make: k => new ChartStage(k) }, flight: { key: 'flight', make: k => new FlightStage(k) } };
export const stageOf = (game: GameId): Entry => STAGES[game] ?? market;
