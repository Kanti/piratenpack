// The clock of this chapter. The server runs it, and the TV draws each picture as a function of it. All values are seconds.
// Krakeel always finishes his sentence, before the next one starts and before the next thing happens. A test compares these times with the length of the voices.
import type { Line } from './lines.ts';

export const FILM_FROM = -5;      // somebody gives the command, and the ship turns to its course
/** Lines of the film: [clock, line] */
export const CUES: readonly (readonly [number, Line])[] = [[-3.2, 'r1'], [.2, 'r14'], [4.7, 'r2'], [8.0, 'r3'], [10.4, 'r9'], [14.7, 'r4']];
export const ANCHOR_DOWN = 8.2;   // the anchor falls
export const PUSH_OFF = 12.7;     // all boats are in the water and go: The practice starts
export const LINE_UP = 15.9;      // the boats are side by side at racing speed
export const RACE_FROM = 19.3;    // the race can start, when everybody has steered
export const FIRST_CALL = 21;     // Krakeel calls the players who have not moved yet
export const CALL_EVERY = 6;
export const LATEST_START = 44;   // then it starts without them

/** The film was drawn a little faster than Krakeel speaks. It waits for him between 1.5 and 8.9. */
export const filmTime = (clock: number): number => clock < 1.5 ? clock : clock < 8.9 ? 1.5 + (clock - 1.5) * 6.7 / 7.4 : clock - .7;

/**
 * The ending. A cut shows the ship at the entrance of the reef: It pulls up the anchor and follows the boats.
 * cutFrom, cutTo: seconds after the last boat is through, or after it has crashed. The other times count from the start of the ending.
 */
export interface Ending { say: number; cutFrom: number; cutTo: number; storm: number; end: number }
/** One boat has found the way */
export const THROUGH: Ending = { say: .5, cutFrom: 1.5, cutTo: 4.3, storm: 11.4, end: 18.8 };
export const GOLD = 6.8;          // Krakeel pays the last boat
export const BOARDING = 10.2;     // the last pirate jumps back on the ship
/** All boats are broken, and the ship breaks through the rocks alone */
export const ALONE: Ending = { say: .7, cutFrom: 2.4, cutTo: 5.2, storm: 4.8, end: 12.2 };
export const DONE = 1;            // then Krakeel says that they got through
export const DARK = 2.6;          // so long after the start of the storm Krakeel sees it
export const LIGHTNING = [4.9, 5.35] as const;   // also after the start of the storm
