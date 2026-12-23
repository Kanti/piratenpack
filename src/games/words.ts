// All recorded lines of all scenes. The server needs them for the shows, and the TV for the speaker.
import { LINES as HARBOR } from './harbor/lines.ts';
import { LINES as SHIPYARD } from './shipyard/lines.ts';
import { LINES as MARKET } from './market/lines.ts';
import { LINES as TAVERN } from './tavern/lines.ts';
import { LINES as FOG } from './fog/lines.ts';
import { LINES as CUSTOMS } from './customs/lines.ts';
import { LINES as GLITTER } from './glitter/lines.ts';
import { LINES as ORACLE } from './oracle/lines.ts';
import { LINES as CAVE } from './cave/lines.ts';
import { LINES as TREASURE } from './treasure/lines.ts';
import { LINES as FINALE } from './finale/lines.ts';
import { LINES as DUEL } from './duel/lines.ts';
import { LINES as SPY } from './spy/lines.ts';
import { LINES as STORM } from './storm/lines.ts';
import { LINES as WHEEL } from './wheel/lines.ts';
import { LINES as SHOW } from './show/lines.ts';
import { LINES as CHART } from './chart/lines.ts';
import { LINES as REEF, SHOUTS } from './reef-slalom/lines.ts';

/** The folder of each scene. Its recordings are in voices/ next to its lines.ts. */
export const SCENES = { harbor: HARBOR, shipyard: SHIPYARD, market: MARKET, tavern: TAVERN, wheel: WHEEL, fog: FOG, storm: STORM, customs: CUSTOMS, glitter: GLITTER, spy: SPY, duel: DUEL, oracle: ORACLE, cave: CAVE, treasure: TREASURE, finale: FINALE, chart: CHART, show: SHOW, 'reef-slalom': { ...REEF, ...SHOUTS } };
export const LINES = { ...HARBOR, ...SHIPYARD, ...MARKET, ...TAVERN, ...WHEEL, ...FOG, ...STORM, ...CUSTOMS, ...GLITTER, ...SPY, ...DUEL, ...ORACLE, ...CAVE, ...TREASURE, ...FINALE, ...CHART, ...SHOW, ...REEF };
export { SHOUTS };
