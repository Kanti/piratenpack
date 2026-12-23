// Which stage each show has. Shows with the same key play on the same stage, one after the other.
import { MarketStage } from '../games/market/stage.ts';
import type { GameId } from '../shared/show.ts';
import type { Kit, ShowStage } from '../stage/show-stage.ts';

interface Entry { key: string; make: (kit: Kit) => ShowStage }
const market: Entry = { key: 'market', make: k => new MarketStage(k) };
const STAGES: Partial<Record<GameId, Entry>> = { market };
export const stageOf = (game: GameId): Entry => STAGES[game] ?? market;
