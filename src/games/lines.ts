// The TV loads all recordings at the start, and one speaker reads them all, so two scenes never talk at the same time.
import type { Shout } from './reef-slalom/lines.ts';
import { LINES, SHOUTS } from './words.ts';
import { Speaker } from '../stage/speaker.ts';
import type { Sound } from '../stage/sound.ts';

export { LINES };
export type Voice = Speaker<keyof typeof LINES, Shout>;
export const newVoice = (sound: Sound): Voice => new Speaker(sound, LINES);
export const RECORDINGS = Object.keys({ ...LINES, ...SHOUTS });
/** How high the voice of each pirate is, by colour */
export const VOICES = [1.16, .84, 1.0, 1.34, .92, 1.24, .8, 1.08, 1.42, .88];
