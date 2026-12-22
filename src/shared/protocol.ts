// Everything that goes over the wire. Server, TV and phone use the same types.
import type { ReefWorld } from '../games/reef-slalom/rules.ts';

export type Phase = 'lobby' | 'countdown' | 'race' | 'result';

export interface PlayerInfo {
  id: string;
  name: string;
  color: number;
  here: boolean;                 // is the phone connected now?
  bot: boolean;
  test: boolean;                 // a phone that the server simulates, it uses the same address as a real one
  ms: number | null;             // median: from the tilt to the picture
  ms95: number | null;           // 95 percent of the inputs are faster
}

/** Who can use the QR code: everybody, phones in the same Wi-Fi, or only this computer. */
export type Reach = 'internet' | 'wifi' | 'here';

export interface Placing { id: string; place: number; time: number }

export type FromPhone =
  | { t: 'hello'; room: string; key: string; device: string; name: string }
  | { t: 'steer'; n: number; x: number }   // x from -1 (left) to 1 (right)
  | { t: 'go' }
  | { t: 'ping'; z: number }
  | { t: 'latency'; ms: number; ms95: number };

export type ToPhone =
  | { t: 'welcome'; id: string; color: number; name: string }
  | { t: 'state'; phase: Phase; remaining: number; leader: boolean; leaderName: string; racing: boolean; out: boolean; place: number | null; outOf: number; players: number }
  | { t: 'seen'; n: number }      // the TV has drawn input n
  | { t: 'pong'; z: number }
  | { t: 'version'; f: string }   // id of the page, on a new one it reloads itself
  | { t: 'refused'; reason: string };

export type FromTv =
  | { t: 'tv'; key: string; room?: string; fresh?: boolean }   // room: the party that this page showed before, fresh: start a new one
  | { t: 'go' }
  | { t: 'bot' }
  | { t: 'testPhone' }
  | { t: 'seen'; id: string; n: number }
  | { t: 'end' };

export type ToTv =
  | { t: 'room'; code: string; address: string; qr: string; reach: Reach }
  | { t: 'crew'; players: PlayerInfo[] }
  | { t: 'phase'; phase: Phase; remaining: number; ranking: Placing[] }
  | { t: 'world'; w: ReefWorld; n: Record<string, number> }
  | { t: 'end'; again: boolean }  // again: the server stays up, a new lobby is possible
  | { t: 'version'; f: string }   // id of the page, on a new one it reloads itself
  | { t: 'refused'; reason: string };

export const COLORS = ['#e8693f', '#ffd670', '#1f9486', '#a694c8', '#fbf0d6', '#7cbcc4', '#bd3b3a', '#8fb84a', '#eda0b4', '#8c96b0'] as const;
