// The clock of the intro. The server runs it, and the TV draws each picture as a function of it. All values are seconds after the command.
// As in the other scenes, everybody finishes the sentence before the next thing happens. A test compares these times with the length of the voices.
import type { Line } from './lines.ts';
import type { Mood } from '../reef-slalom/mood.ts';

export const BANG = 1.3;          // Berta hits her counter with both hands, and the music stops
/** Lines of the intro: [clock, line] */
export const CUES: readonly (readonly [number, Line])[] = [[1.7, 'b6'], [6.0, 'b7'], [15.6, 'h1'], [18.95, 'h2'], [22.6, 'h3'], [25.8, 'h4'], [31.6, 'h5'], [38.3, 'h6'], [40.6, 'h7']];
export const DOOR = 9.5;          // the door flies open
export const RUN = 9.7;           // the first guest runs. Each one after that comes RUN_GAP later.
export const RUN_GAP = .16;
export const RUN_FOR = 2.6;       // so long one guest runs from the table to the quay
export const SLAM = 13.7;         // the door is closed again, and it is quiet and cold
export const KRAKEEL = 13.9;      // he flies into the picture
export const LANDS = 15.2;        // he sits on the old post
export const TO_THE_SHIP = 28.8;  // all go along the quay to the ship
export const AT_THE_SHIP = 31.4;
export const CRACK = 35.6;        // a plank of the ship comes loose, and hangs on one nail
export const DROP = 36.7;         // it falls
export const PLASH = 37.5;        // it is in the water
export const PLANKS = 43.7;       // the planks fly from the pile to the crew
export const CATCH = 44.8;        // everybody holds one
export const THROW = 45.8;        // and they fly out of the picture
export const ON_THE_PHONES = 46.5;   // each plank lands on the phone of its player
export const END = 48.8;          // the planks become sheets, and the shipyard starts without a cut
/** Somebody ends the intro early: The clock jumps to this value, and paper clouds close the picture. */
export const CURTAIN = 60;
export const CLOSED = 1.5;        // so long the clouds need
export const CURTAIN_END = CURTAIN + CLOSED + .2;
/** The clouds open again after the start of the next chapter. */
export const OPEN_AFTER = .35, OPENS = 1.6;

/** Where the phone shows its player: in the tavern, on the quay, or with a plank in the hand */
export type Spot = 'inn' | 'quay' | 'plank';
export const spotAt = (clock: number): Spot => clock < DOOR ? 'inn' : clock < ON_THE_PHONES ? 'quay' : 'plank';

const cue = (k: Line) => CUES.find(c => c[1] === k)![0], GOLD = cue('h3') + .4, TADA = cue('h5'), WRECK = cue('h6'), REPAIR = cue('h7');
/** The face of everybody in the crew. TV and phones use the same rule. */
export function moodAt(clock: number): Mood {
  const t = clock; if (t < BANG) return 'joy'; if (t < BANG + 2.4) return 'fear'; if (t < DOOR) return 'grim'; if (t < SLAM - 1.2) return 'fear';
  if (t < LANDS) return 'sad'; if (t < GOLD) return 'calm'; if (t < GOLD + 2.4) return 'joy'; if (t < TADA) return 'calm'; if (t < TADA + 1.6) return 'grim';
  if (t < CRACK) return 'calm'; if (t < PLASH + .4) return 'fear'; if (t < WRECK + 1.4) return 'sad'; return t < REPAIR + 1.6 ? 'calm' : t < REPAIR + 3 ? 'grim' : 'joy';
}
