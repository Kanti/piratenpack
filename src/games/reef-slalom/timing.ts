// The clock of this chapter. The server runs it, and the TV draws each picture as a function of it. All values are seconds.
// Krakeel always finishes his sentence, before the next one starts and before the next thing happens. A test compares these times with the length of the voices.
import type { Line } from './lines.ts';

export const FILM_FROM = -5;      // somebody gives the command, and the ship turns to its course
/** Lines of the film: [clock, line] */
export const CUES: readonly (readonly [number, Line])[] = [[-3.2, 'r1'], [.2, 'r14'], [4.7, 'r2'], [8.0, 'r3'], [10.4, 'r9'], [14.5, 'r21'], [16.9, 'r4']];
export const ANCHOR_DOWN = 8.2;   // the anchor falls
export const PUSH_OFF = 14.6;     // all boats are in the water and go: The practice starts
export const ANCHOR_UP = 14.9;    // the ship pulls up the anchor and follows the boats
export const LINE_UP = 19.0;      // the boats are side by side at racing speed
export const RACE_FROM = 21.5;    // the race can start, when everybody has steered
export const FIRST_CALL = 23.2;   // Krakeel calls the players who have not moved yet
export const CALL_EVERY = 6;
export const LATEST_START = 46;   // then it starts without them

/** The film was drawn faster than Krakeel speaks. It waits for him at the wheel, and again while the ship pulls up the anchor. Between these points [clock, film] it goes evenly. */
const FILM: readonly (readonly [number, number])[] = [[1.5, 1.5], [8.9, 8.2], [11.9, 11.2], [16.2, 12.4]];
export const filmTime = (clock: number): number => {
  for (let i = 0, from = [0, 0] as readonly [number, number]; i < FILM.length; from = FILM[i++]!) { const to = FILM[i]!; if (clock < to[0]) return i ? from[1] + (clock - from[0]) * (to[1] - from[1]) / (to[0] - from[0]) : clock; }
  return clock - 3.8;
};

/**
 * One boat has found the way. The ship was right behind the boats all the time, and now it comes into the picture.
 * All times count from the start of the ending.
 */
export const THROUGH = { say: .5, gold: 4.4, boarding: 7.8, storm: 9.6, end: 17.0 };
/**
 * All boats are broken. First it is quiet and sad. Then the ship comes, takes everybody on board and must get through alone.
 * say, ship, brave, sail: seconds after the last crash. The other times count from the start of the ending.
 */
export const ALONE = { say: 1.8, ship: 3.2, brave: 5.0, sail: 7.0, done: .7, gold: 3.6, storm: 8.2, end: 15.6 };
export const DARK = 2.6;          // so long after the start of the storm Krakeel sees it
export const LIGHTNING = [4.9, 5.35] as const;   // also after the start of the storm
