// Everything that is different between laptop and server is here and comes from the environment.
import { randomBytes } from 'node:crypto';

export interface RoomKey { code: string; key: string }

export interface Settings {
  mode: 'laptop' | 'server';
  port: number;
  bindAddress: string;
  /** Entrance for the phones on the laptop: 'find' looks for the address in the Wi-Fi, other values are a fixed IP. */
  wifi: string | 'find' | null;
  /** Public HTTPS address of the server. */
  address: string | null;
  /** Starts a lobby. The laptop itself does not need it, there it is random. */
  hostKey: string;
  /** Rooms from before a restart, so that the QR codes stay valid. The live start sets this. */
  rooms: RoomKey[];
  maxRooms: number;
  maxPlayers: number;
  maxMessages: number;         // per second and phone
  maxWrong: number;            // wrong passwords per minute and address
  idleMinutes: number;         // after this time an empty room goes away
}

export const randomKey = (n = 16) => randomBytes(n).toString('base64url');

export function settings(env: NodeJS.ProcessEnv = process.env, args: string[] = process.argv.slice(2)): Settings {
  const num = (name: string, fallback: number) => {
    const raw = env[name];
    if (raw === undefined || raw === '') return fallback;
    const v = Number(raw);
    if (!Number.isFinite(v) || v <= 0) throw new Error(`${name} muss eine Zahl größer als 0 sein, ist aber „${raw}“.`);
    return v;
  };
  const mode = env.PARTYBOX_MODE === 'server' ? 'server' : 'laptop';
  const address = env.PARTYBOX_ADDRESS?.replace(/\/+$/, '') || null;
  const password = env.PARTYBOX_PASSWORD || '';
  const local = args.includes('--local');

  if (mode === 'server') {
    if (password.length < 12) throw new Error('Auf dem Server braucht PARTYBOX_PASSWORD mindestens 12 Zeichen.');
    if (!address?.startsWith('https://')) throw new Error('Auf dem Server muss PARTYBOX_ADDRESS gesetzt sein und mit https:// beginnen.');
  }

  return {
    mode,
    port: num('PORT', 8080),
    // The laptop itself uses this address. The Wi-Fi has its own entrance, see wifi.
    bindAddress: mode === 'server' ? '0.0.0.0' : '127.0.0.1',
    wifi: mode === 'server' || local || env.PARTYBOX_WIFI === 'off' ? null : env.PARTYBOX_WIFI || 'find',
    address: mode === 'server' ? address : null,
    hostKey: password || randomKey(),
    rooms: (env.PARTYBOX_ROOMS ?? '').split(',').filter(r => /^[\w-]{4,}\.[\w-]{20,}$/.test(r)).map(r => ({ code: r.split('.')[0]!, key: r.split('.')[1]! })),
    maxRooms: num('PARTYBOX_MAX_ROOMS', mode === 'server' ? 5 : 1),
    maxPlayers: Math.min(10, num('PARTYBOX_MAX_PLAYERS', 10)),
    maxMessages: num('PARTYBOX_MAX_MESSAGES', 90),
    maxWrong: num('PARTYBOX_MAX_WRONG', 8),
    idleMinutes: num('PARTYBOX_IDLE_MINUTES', 30),
  };
}
