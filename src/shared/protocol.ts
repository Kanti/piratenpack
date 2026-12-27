// Everything that goes over the wire. Server, TV and phone use the same types.
import type { TrialState } from '../games/trial.ts';
import type { Keepsake } from './keepsake.ts';
import type { Spot } from '../games/harbor/timing.ts';
import type { Mood } from '../games/reef-slalom/mood.ts';
import type { ReefWorld } from '../games/reef-slalom/rules.ts';
import type { PhoneYard, YardState } from '../games/shipyard/rules.ts';
import type { Drawing, ShipParts } from './drawing.ts';
import type { Parts } from './latency.ts';
import type { GameId, Length, Paid, Panel, Purse, ShowState, Reaction, Who } from './show.ts';
import type { GpuTimes } from '../stage/gpu-clock.ts';

/**
 * A party starts in the tavern, where everybody enlists and chooses a figure. The intro leads from there to the ship, which is a wreck.
 * In the shipyard (yard) the crew paints its parts. After it one chapter follows the other. Most of them are a show: a script on the server, see show.ts.
 * The reef has its own phases: film, practice, race, ending. At the end of the evening comes the lobby on the ship.
 * In the practice all can steer, but nothing counts. The race starts when everybody has steered once. No screen shows this moment.
 */
export type Phase = 'tavern' | 'intro' | 'yard' | 'show' | 'lobby' | 'film' | 'practice' | 'race' | 'ending';

/** Work of a phone. fps: pictures per second, js: milliseconds of code for each picture, busy: percent of the time that code runs, worst: the longest pause between two pictures in ms, lines: height of the picture in real pixels */
export interface Load { fps: number; js: number; busy: number; worst: number; lines: number }

/** What the TV measures about its own picture. All times are milliseconds for one picture. */
export interface Speed {
  phase: Phase; boats: number;
  fps: number; lines: number; quality: number;
  /** Half of the pictures are faster than middle, 95 percent are faster than slow. late: so many took longer than 25 ms */
  middle: number; slow: number; worst: number; late: number;
  /** Our own code. stage: moves everything, draw: gives the commands to the graphics card, page: text and messages. blocked: milliseconds in each second in which the page could do nothing. */
  stage: number; draw: number; page: number; blocked: number;
  /** The graphics card, when the browser tells it */
  gpu: GpuTimes | null;
  /** In other browsers: The card needs not more than this, or null */
  atMost: number | null;
  calls: number; triangles: number;
}
/** What the TV runs on. paint, shaders: milliseconds until the theatre was ready */
export interface Machine { card: string; cores: number; screen: string; browser: string; paint: number; shaders: number }

export interface PlayerInfo {
  id: string;
  name: string;
  color: number;
  outfit: string;                // what the figure looks like, see outfit.ts
  dressed: boolean;              // the player has finished the figure
  here: boolean;                 // is the phone connected now?
  bot: boolean;
  test: boolean;                 // a phone that the server simulates, it uses the same address as a real one
  ms: number | null;             // median: from the tilt to the picture
  ms95: number | null;           // 95 percent of the inputs are faster
  parts: { server: number; picture: number } | null;   // the part of ms that the server and the TV need. The rest is the network.
  load: Load | null;
}

/** Who can use the QR code: everybody, phones in the same Wi-Fi, or only this computer. */
export type Reach = 'internet' | 'wifi' | 'here';

/** The game stands still. by: who has stopped it, empty is the TV. back: so many seconds until it goes on, null: nobody has said so yet */
export interface Held { by: string; back: number | null }

/** way: so far this player got */
export interface Placing { id: string; place: number; time: number; way: number }

export type FromPhone =
  | { t: 'find'; short: string }   // the start page looks for the party with this short code
  | { t: 'hello'; room: string; key: string; device: string; name: string; outfit?: string }   // outfit: the one from the last party
  | { t: 'outfit'; outfit: string; done: boolean }
  | { t: 'name'; name: string }   // a new name on the own poster
  | { t: 'steer'; n: number; x: number; y: number }   // x from -1 (left) to 1 (right), y from -1 (back) to 1 (forward)
  | { t: 'keep'; what: Keepsake; data: string | null }   // a photo for the poster or an own cry, null takes it back
  | { t: 'go' }
  | { t: 'length'; length: Length }   // in the tavern, the one who gives the command also says how long the evening is
  | { t: 'skip' }   // ends the intro
  | { t: 'hold'; on: boolean }   // stops the game, or lets it go on
  // In the shipyard. round: the part that this player means. A late message for the part before does nothing.
  | { t: 'stroke'; round: number; s: string }
  | { t: 'undo'; round: number }
  | { t: 'ready'; round: number; done: boolean }
  | { t: 'vote'; round: number; on: number }
  | { t: 'act'; key: string; v: unknown }   // the answer to the panel with this key
  | { t: 'react'; what: Reaction }   // cheers, boos or throws something while the TV tells the story
  | { t: 'ping'; z: number }
  | { t: 'latency'; ms: number; ms95: number; server: number; picture: number }
  | ({ t: 'load' } & Load);

export type ToPhone =
  | { t: 'welcome'; id: string; color: number; name: string; outfit: string; dressed: boolean }
  | { t: 'state'; phase: Phase; held: Held | null; /** where the own pirate is during the intro */ spot: Spot; steered: boolean; /** has recorded an own cry */ cried: boolean; leader: boolean; leaderName: string; /** the name of the next run, when the crew only tests */ trial: string | null; length: Length; racing: boolean; planks: number; out: boolean; /** so far the boat got when it was lost */ way: number; place: number | null; outOf: number; players: number; yard: PhoneYard | null; /** what this player can do in a show */ game: GameId | null; panel: Panel | null; /** wears the hat of the captain */ boss: boolean; purse: Purse | null }
  | { t: 'sheet'; round: number; strokes: Drawing }   // what this phone has painted so far, after it was away
  | { t: 'mood'; m: Mood }         // the face of the own pirate
  | ({ t: 'seen'; n: number } & Parts)      // the TV has drawn input n
  | { t: 'party'; room: string; key: string }   // the answer to find
  | { t: 'end' }                  // the party is over, back to the start page
  | { t: 'pong'; z: number }
  | { t: 'version'; f: string }   // id of the page, on a new one it reloads itself
  | { t: 'refused'; reason: string };

export type FromTv =
  | { t: 'tv'; room?: string; host?: string }   // the party that this page showed before. Without it a new one starts.
  | { t: 'go'; from?: string }   // from: starts with this chapter, for a test
  | { t: 'trial'; run: string | boolean }   // true and false: the test mode begins or ends. A name starts this run.
  | { t: 'forward' }   // in the test mode: on to the next moment in which a player does something
  | { t: 'length'; length: Length }
  | { t: 'charts'; on: boolean }   // in the tavern: with or without the chart between the stations
  | { t: 'skip' }
  | { t: 'hold'; on: boolean }
  | { t: 'staged'; n: number }   // the stage for show number n stands, so it can begin
  | { t: 'meant'; id: string; what: Reaction; who: Who }   // this reaction was for this figure
  | { t: 'bot' }
  | { t: 'testPhone' }
  | { t: 'seen'; id: string; n: number; picture: number; back: number }
  | { t: 'ping'; z: number }
  | { t: 'picture'; fps: number; lines: number }   // speed of the TV picture, and its height in real pixels
  | ({ t: 'speed' } & Speed)
  | ({ t: 'machine' } & Machine)
  | { t: 'end' };
/** What the TV page tells the page around it, when it shares one screen with a phone, see src/both/. That page answers with a FromTv. */
export interface TvNews { /** the last part of the address in the QR code */ party: string; trial: TrialState | null; /** the party waits for the command */ waits: boolean; /** a real phone is there */ here: boolean; tests: number; forward: boolean; /** The party is over, and this is the reason. */ over: string }

export type ToTv =
  /** short: the code that a player can type at the address home */
  | { t: 'room'; code: string; short: string; home: string; host: string; address: string; qr: string; reach: Reach }
  | { t: 'crew'; players: PlayerInfo[] }
  /** clock: seconds of the chapter. at: the clock when this phase started. boats: the players in it. waiting: they have not steered yet. */
  | { t: 'phase'; phase: Phase; clock: number; at: number; boats: string[]; waiting: string[]; ranking: Placing[]; /** The show after this phase. Its voices can come early. */ next: GameId | null; length: Length; /** The chart comes between the stations. Without it, Krakeel flies ahead. */ charts: boolean; /** the test mode, see src/games/trial.ts */ trial: TrialState | null }
  | { t: 'hold'; held: Held | null; clock: number }
  | { t: 'yard'; yard: YardState }
  | { t: 'drafts'; drafts: Drawing[] }
  | { t: 'ship'; parts: ShipParts }   // what the crew has painted, for the whole evening
  | { t: 'world'; clock: number; w: ReefWorld; n: Record<string, number> }
  /** n: the number of the show in this party. Each show has its own clock from 0. */
  | { t: 'show'; n: number; show: ShowState }
  /** The server has spoken this sentence with a name in it. The TV gets the sound from /say/<key>.wav. */
  | { t: 'clip'; who: Who; text: string; key: string }
  /** A small photo from a phone. It comes before the show that uses it. */
  | { t: 'photo'; key: string; url: string }
  | { t: 'react'; id: string; what: Reaction }
  /** What a player has left for this evening. fresh: just now, and not because the TV has asked again */
  | { t: 'keep'; id: string; what: Keepsake; data: string | null; fresh: boolean }
  | { t: 'paid'; paid: Paid }   // chapters without a script show their fame with this
  | { t: 'live'; clock: number; live: unknown }   // what moves in a show, many times in a second
  | { t: 'pong'; z: number }
  | { t: 'end' }
  | { t: 'version'; f: string }   // id of the page, on a new one it reloads itself
  | { t: 'refused'; reason: string };

export const COLORS = ['#e8693f', '#ffd670', '#1f9486', '#a694c8', '#fbf0d6', '#7cbcc4', '#bd3b3a', '#8fb84a', '#eda0b4', '#8c96b0'] as const;
