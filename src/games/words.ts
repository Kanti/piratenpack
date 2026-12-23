// All recorded lines of all scenes. The server needs them for the shows, and the TV for the speaker.
import { LINES as HARBOR } from './harbor/lines.ts';
import { LINES as SHIPYARD } from './shipyard/lines.ts';
import { LINES as MARKET } from './market/lines.ts';
import { LINES as TAVERN } from './tavern/lines.ts';
import { LINES as WHEEL } from './wheel/lines.ts';
import { LINES as REEF, SHOUTS } from './reef-slalom/lines.ts';

/** The folder of each scene. Its recordings are in voices/ next to its lines.ts. */
export const SCENES = { harbor: HARBOR, shipyard: SHIPYARD, market: MARKET, tavern: TAVERN, wheel: WHEEL, 'reef-slalom': { ...REEF, ...SHOUTS } };
export const LINES = { ...HARBOR, ...SHIPYARD, ...MARKET, ...TAVERN, ...WHEEL, ...REEF };
export { SHOUTS };
