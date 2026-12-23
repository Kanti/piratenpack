// One speaker reads all recordings, so two scenes never talk at the same time. The TV loads them scene by scene.
import type { Shout } from './reef-slalom/lines.ts';
import type { Phase } from '../shared/protocol.ts';
import type { GameId } from '../shared/show.ts';
import { LINES, SCENES, SHOUTS } from './words.ts';
import { Speaker } from '../stage/speaker.ts';
import type { Sound } from '../stage/sound.ts';

export { LINES };
export type Voice = Speaker<keyof typeof LINES, Shout>;
export const newVoice = (sound: Sound): Voice => new Speaker(sound, LINES);
/** The recordings of a show. Two shows play in the tavern. */
export const recordingsOf = (game: GameId): string[] => [...Object.keys(SCENES[game === 'yarn' || game === 'guess' ? 'tavern' : game === 'flight' ? 'chart' : game]), ...game === 'yarn' ? FROM_MARKET : [], ...Object.keys(SCENES.show)];
/** When the crew does not go to the market, Captain IronTooth comes to the tavern and says the same. */
const FROM_MARKET = ['k213', 'k214', 'e201', 'e203', 'e205'];
/** What the TV needs now, then what comes next. The pirates can shout everywhere. */
export function recordingsFor(phase: Phase, game: GameId | null, next: GameId | null): string[] {
  const now = phase === 'show' ? [...game ? recordingsOf(game) : [], ...Object.keys(SCENES.chart)] : phase === 'tavern' || phase === 'intro' || phase === 'yard' ? [...Object.keys(SCENES.harbor), ...Object.keys(SCENES.shipyard)] : Object.keys(SCENES['reef-slalom']); return [...new Set([...Object.keys(SHOUTS), ...now, ...next ? recordingsOf(next) : []])];
}
/** How high the voice of each pirate is, by colour */
export const VOICES = [1.16, .84, 1.0, 1.34, .92, 1.24, .8, 1.08, 1.42, .88];
