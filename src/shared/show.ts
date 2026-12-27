// All chapters that the server directs line by line: what the TV shows, and what each phone can do.
// The server runs the clock. TV and phones get this state when it changes, and draw everything from it.
import type { TintName } from '../games/glitter/colors.ts';
import type { Mood } from '../games/reef-slalom/mood.ts';
import type { Odds, Throw } from './dice.ts';
import type { PlayerInfo } from './protocol.ts';

export type GameId = 'market' | 'yarn' | 'guess' | 'wheel' | 'fog' | 'storm' | 'customs' | 'glitter' | 'spy' | 'duel' | 'oracle' | 'cave' | 'treasure' | 'finale' | 'chart' | 'flight';
/** Who speaks on the stage */
export type Who = 'krakeel' | 'berta' | 'trader' | 'ironTooth' | 'master' | 'aunt' | 'oracle' | 'ghost' | 'guest';
export const NAMES: Record<Who, string> = { krakeel: 'Krakeel', berta: 'Berta', trader: 'Schlotter', ironTooth: 'Eisenzahn', master: 'Hafenmeister', aunt: 'Krakeels Tante', oracle: 'Orakel', ghost: 'Margarete', guest: 'Erzähler' };
/** line: the name of a recording. Without one, the text has a name in it that no recording can know. */
export interface Say { n: number; at: number; who: Who; line: string | null; text: string }

/** How long the crew wants to play tonight */
export const LENGTHS = ['short', 'middle', 'long'] as const;
export type Length = typeof LENGTHS[number];
/** So many minutes the crew wants to play. The plan of the evening and the text in the lobby both use these numbers. */
export const MINUTES: Record<Length, number> = { short: 50, middle: 60, long: 75 };
export const LENGTH_NAMES: Record<Length, readonly [name: string, time: string]> = { short: ['Kurz', `${MINUTES.short} Minuten`], middle: ['Mittel', `${MINUTES.middle} Minuten`], long: ['Lang', `${MINUTES.long} Minuten`] };
export type Tone = 'gold' | 'fame' | 'good' | 'bad' | 'dim';
/** One paper of a board. by: the players that belong to it */
export interface Slip { text: string; small?: string; by?: readonly string[]; tone?: Tone; icon?: string }
/** The papers in the upper part of the picture. The figures stand under them. */
export interface Board { big?: string; small?: string; icon?: string; slips?: readonly Slip[]; across?: number; /** half of the slips to the left and half to the right, so that the middle of the picture stays free */ split?: boolean; /** the six sides of a die, and which ones are enough */ odds?: Odds }
/** A small paper above the head of a player */
export interface Tag { text: string; tone?: Tone; /** a small picture in front of the text */ mark?: 'star' | 'coin'; /** the same, but paintings, with a blank between their names */ icon?: string; /** the text stands beside the name, not under it: for pictures with many papers */ row?: boolean }
/** One figure will remember what the crew has just done. */
export interface Note { n: number; at: number; text: string; tone: 'good' | 'bad' | 'gold' }
/** Fame or gold that somebody has just got or lost */
export interface Paid { n: number; at: number; kind: 'fame' | 'gold'; list: readonly (readonly [id: string, amount: number])[] }

export interface ShowState {
  game: GameId;
  /** What happens now, and since when. The stage moves its camera and its figures by this name. */
  beat: string; at: number;
  say: Say | null; board: Board | null; tags: Record<string, Tag>;
  /** So long the players have time. Something on the stage shows it, never a number. */
  time: { from: number; to: number } | null;
  /** They have not answered yet. */
  waiting: string[];
  /** The last thing that a figure remembers */
  note?: Note;
  paid: Paid | null; captain: string | null;
  /** This player has won, and now everybody hears the own cry. */
  cry: { n: number; at: number; id: string } | null;
  /** The ship has patches. */
  patched: boolean;
  /** Faces of the crew. The ones who are not in the list are calm. */
  moods: Record<string, Mood>;
  /** Figures that only help in this chapter, because the crew is too small */
  guests: PlayerInfo[];
  /** The name of each player hangs above the figure. */
  names?: boolean;
  /** The chapter is over, and the picture closes since this time. */
  closes: number | null;
  /** The show after this one, if the evening knows it already */
  next: GameId | null;
  /** The recordings from the long lists of questions that this chapter takes. The TV does not load the others. */
  needs: readonly string[];
  /** Everything else that only this chapter knows */
  data: Record<string, unknown>;
}

// ---------------------------------------------------------------- The phone
/** who: this option is somebody in the crew. The server adds the figure, so nobody must guess who it is. */
export interface Option { text: string; small?: string; icon?: string; off?: boolean; who?: string; figure?: { color: number; outfit: string } }
interface Common {
  /** Another key is another question. An answer for an old one does nothing. */
  key: string; title: string; small?: string;
  /** seconds until the end, and the whole time. A fuse burns down on the phone. */
  left?: number; long?: number;
  /** Another word here starts the fuse again, also when the key stays the same. */
  burn?: string;
}
export type Panel = Common & (
  /** Nothing to do. The own pirate stands there, and the phone says some words. */
  | { kind: 'look'; glad?: boolean }
  /** One tap. chosen: what this player has taken. fixed: it cannot be changed any more. picks: so many are possible. hint: a secret that helps */
  | { kind: 'choice'; options: readonly Option[]; chosen: readonly number[]; picks?: number; fixed?: boolean; hint?: string }
  /** A number on a slider. curved: small numbers have more space than large ones. */
  | { kind: 'number'; min: number; max: number; step: number; start: number; unit?: string; curved?: boolean; done: number | null; send: string }
  | { kind: 'text'; most: number; done: string | null; note?: string; hint?: string }
  /** The microphone. Without it the player hits the screen. */
  | { kind: 'shout'; done: number | null }
  /** Circles with a finger. go: they count now */
  | { kind: 'spin'; go: boolean }
  /** Draws a way on a map with the size 100 x 100 */
  | { kind: 'path'; done: boolean }
  /** Strokes with the oar. side: -1 left, 1 right */
  | { kind: 'row'; side: -1 | 1; go: boolean; /** strokes so far, and how good the last one was */ n: number; last: number }
  /** The work on the deck. call: this player shouts the only tool in the list. work: the own tools, one button for each. hold: one button that a finger must hold. wait: it has not started yet. n: how often something has happened here, ok: it was good, tell: what it was. water: how full the ship is, from 0 to 1. taps: a practice pirate has this tool, and it hears the shout when the player taps */
  | { kind: 'deck'; role: 'call' | 'work' | 'hold'; tools: readonly { name: string; icon: string }[]; wait?: boolean; n: number; ok: boolean; tell: string; water: number; taps?: boolean }
  /** Three secret crates, and what this player tells the customs about them */
  | { kind: 'load'; crates: readonly { name: string; icon: string; worth: number; bad: boolean }[]; options: readonly Option[]; chosen: number | null }
  /** The officer puts a stamp on each one: go through, or open the crates. At least one, and not more than most */
  | { kind: 'stamp'; people: readonly { name: string; color: number; claim: string; offer: number }[]; most: number; done: readonly number[] | null; note?: string }
  /** The own cannon. n: shots so far. quick: one swipe is enough to load it. warn: the enemy aims at it. balls: so many of them have come down, and last is what the last one did: 1 missed, 2 hit, 3 hit the middle */
  | { kind: 'cannon'; gun: 'empty' | 'ready' | 'out'; n: number; balls: number; quick: boolean; warn: boolean; last: 0 | 1 | 2 | 3 }
  /** One large button. wait: the question is not over. early: this finger was too fast. out: has already answered */
  | { kind: 'buzzer'; state: 'wait' | 'go' | 'early' | 'out'; points: number; curses: number }
  /** Shows a colour, and the camera looks for it. n: this many are found, of: this many are necessary. skip: the player has food for the parrots */
  | { kind: 'camera'; go: boolean; tint: TintName; found: readonly TintName[]; n: number; of: number; skip: boolean }
  /** Throws the die by shaking the phone. odds: which sides are enough, and which one has come up. roll: the throw, as soon as the server has made it. since: seconds since then */
  | { kind: 'shake'; odds: Odds; roll: Throw | null; since?: number }
  /** A look through the keyhole: it is open only while a finger is on it, and only for some seconds. n: coins in the chest */
  | { kind: 'peep'; n: number; seed: number; seconds: number }
  /** The end of the evening: the own wanted poster, as a picture to keep. done: this player is ready to go on */
  | { kind: 'poster'; name: string; award: string; why: string; icon: string; fame: number; gold: number; done: boolean }
  /** A secret that only this player may see */
  | { kind: 'secret'; text: string; more: string; icon?: string; tone?: Tone }
  /** The same, but the card lies face down. It opens only while a finger is on it. seen: it was open once */
  | { kind: 'card'; text: string; more: string; icon?: string; seen: boolean }
);
/** What a phone can do while its player has nothing to do. It decides nothing, but the TV shows it. */
export const REACTIONS = ['cheer', 'boo', 'tomato', 'rum'] as const;
export type Reaction = typeof REACTIONS[number];
/** Somebody trips up Captain IronTooth. Seconds: he starts to walk, the leg comes out, he falls over it, he lands, the leg goes back, and he speaks. */
export const TRIP = { walks: .95, foot: 1.75, falls: 2.2, lands: 2.75, back: 3.1, says: 3.5 } as const;
/** Seconds until the picture is closed at the end of a chapter */
export const CLOSES = 1.1;
/** What a player has, and the place in the crew. Only the fame counts for the place. */
export interface Purse { fame: number; place: number; of: number; gold: number }
