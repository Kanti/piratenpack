// How long things take in the shipyard. The server runs the clock, and the TV draws each picture from it. All values are seconds after the start of a step.
// A test compares them with the length of the voices: Krakeel finishes each sentence before the next thing happens.
import type { Part } from '../../shared/drawing.ts';

/** So long the candle burns for each part */
export const BURNS: Record<Part, number> = { hull: 50, sail: 45, flag: 40, figure: 45, cannon: 40 };
/** In the first round the candle waits until everybody has painted something. But not longer than this. */
export const LATEST_LIGHT = 16;
/** And not earlier than this: First he gives the command. Then the candle burns, and for EXPLAINS seconds he tells that the time ends with it. */
export const FIRST_LIGHT = 3.8, EXPLAINS = 3.8;
/** So long at least everybody paints, also when all are ready at once. The command is over then. */
export const LEAST_DRAW = 5.5;
/** The last stroke of a slow phone still counts. */
export const GRACE = .8;
/** When he gives the command, seconds after the start of the round. He calls who still has an empty sheet after CALLS seconds, and is ready at CALLED. */
export const COMMAND = .3, CALLS = 9, CALLED = 13.2;
/** Krakeel warns when the candle has only so many seconds left. Nobody interrupts him: The round goes on until he has finished. */
export const WARNING = 9, WARNS_FOR = 2.4;

/** The drafts go up on the line, one after the other. */
export const HANG = { from: .7, gap: .22 };
export const hungAt = (drafts: number): number => HANG.from + drafts * HANG.gap + .5;
/** So long the players can choose, and so long at least the picture stays, because Krakeel speaks */
export const ASKS = .2, CHOOSE = 24, LEAST_VOTE = 4.6;

/** The nails or pegs come one after the other. When all are equal, the one of the captain counts double, or a coin decides. It is not Krakeel who decides, he is only the parrot. */
export const NAIL = { from: .9, gap: .55 };
export const tieAt = (nails: number): number => NAIL.from + nails * NAIL.gap + .3;
/** The coin starts and lands so long after the start of the tie. */
export const COIN = { from: 1.1, lands: 3.1 };
export const revealAt = (nails: number, tie: boolean): number => tieAt(nails) + (tie ? 3.6 : .4);
export const nailsEnd = (nails: number, tie: boolean): number => revealAt(nails, tie) + NAMES_FOR;
/** So long the best part hangs alone in the picture, and Krakeel says the name. */
export const NAMES_FOR = 3.8;

/** The part flies to the ship, Krakeel puts it on, and the winner gets the gold. hoist: so long a flag climbs up the mast, the sails fall open, or the cannons roll. paid: Now the gold is in the purses, and the TV shows how much. */
export const BUILD = { fly: .2, there: 1.6, hoist: 1.1, say: 2.6, gold: 5.25, paid: 5.7, end: 8.7 };

/** After the last part: The captain on trial throws a bottle against the bow, all go on board, and the ship slides into the water and leaves. */
export const LAUNCH = { tada: .5, name: 4.1, throws: 8.5, smash: 9.2, say: 10.1, call: 14.0, board: 16.5, aboard: 18.7, slide: 19.0, plash: 20.1, go: 21.3, curtain: 26.9, end: 28.6 };
/** Clouds close the picture when somebody ends it early. */
export const LEAVE = 1.7;
