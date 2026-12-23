// All recorded lines of all scenes. The TV loads them at the start, and one speaker reads them all, so two scenes never talk at the same time.
import { LINES as HARBOR } from './harbor/lines.ts';
import { LINES as SHIPYARD } from './shipyard/lines.ts';
import { LINES as REEF, SHOUTS, type Shout } from './reef-slalom/lines.ts';
import { Speaker } from '../stage/speaker.ts';
import type { Sound } from '../stage/sound.ts';

export const LINES = { ...HARBOR, ...SHIPYARD, ...REEF };
export type Voice = Speaker<keyof typeof LINES, Shout>;
export const newVoice = (sound: Sound): Voice => new Speaker(sound, LINES);
export const RECORDINGS = Object.keys({ ...LINES, ...SHOUTS });
/** How high the voice of each pirate is, by colour */
export const VOICES = [1.16, .84, 1.0, 1.34, .92, 1.24, .8, 1.08, 1.42, .88];
