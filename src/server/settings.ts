// Everything that is different between laptop and server is here and comes from the environment.
import { randomBytes, randomInt } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** key: for the phones, it is in the QR code. host: for the TV that started the party. */
/** code: name of the room in links. short: the few letters that a player can type */
export interface RoomKey { code: string; key: string; host: string; short?: string }

export interface Settings {
  mode: 'laptop' | 'server';
  port: number;
  bindAddress: string;
  /** Entrance for the phones on the laptop: 'find' looks for the address in the Wi-Fi, other values are a fixed IP. */
  wifi: string | 'find' | null;
  /** Public HTTPS address of the server. */
  address: string | null;
  /** Rooms from before a restart, so that the QR codes stay valid. The live start sets this. */
  rooms: RoomKey[];
  /** Only for an update with two containers, see control.ts. */
  controlPort: number | null;
  /** Here are the measurements of the TVs. null: only in memory. */
  speedFile?: string | null;
  /** The folder for the parties, so that they survive a restart, see saved.ts. null: only in memory. */
  dataDir: string | null;
  /** The folder for the speech model, see voice/voice.ts. null: Nobody speaks the sentences with names and numbers, they are only text. This is the normal case. */
  voiceDir: string | null;
  maxRooms: number;
  maxRoomsEach: number;        // per address, so that one visitor cannot use all the space
  maxPlayers: number;
  maxMessages: number;         // per second and phone
  graceSeconds: number;        // so long an empty room is safe, because its TV can come back
  idleMinutes: number;         // after this time an empty room goes away
}

export const randomKey = (n = 16) => randomBytes(n).toString('base64url');

/** No vowels, so no words, and no letters that look alike on a TV. */
const LETTERS = 'BCDFGHJKLMNPRSTWXZ';
export const shortCode = (): string => Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
/** What a player types: small letters and spaces are fine */
export const readShort = (text: unknown): string => String(text ?? '').slice(0, 40).toUpperCase().replace(/[^A-Z]/g, '');

export const writeRooms = (rooms: Iterable<RoomKey>) => [...rooms].map(r => `${r.code}.${r.key}.${r.host}${r.short ? `.${r.short}` : ''}`).join(',');
export const readRooms = (text: string): RoomKey[] => text.split(',').filter(r => /^[\w-]{4,}\.[\w-]{20,}\.[\w-]{20,}(\.[A-Z]{4})?$/.test(r)).map(r => { const [code, key, host, short] = r.split('.') as [string, string, string, string?]; return { code, key, host, ...(short && { short }) }; });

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
  const local = args.includes('--local');

  if (mode === 'server' && !address?.startsWith('https://')) throw new Error('Auf dem Server muss PARTYBOX_ADDRESS gesetzt sein und mit https:// beginnen.');

  const dataDir = env.PARTYBOX_DATA === 'off' ? null : env.PARTYBOX_DATA ? resolve(env.PARTYBOX_DATA) : fileURLToPath(new URL('../../data', import.meta.url));
  return {
    mode,
    port: num('PORT', 8080),
    // The laptop itself uses this address. The Wi-Fi has its own entrance, see wifi.
    bindAddress: mode === 'server' ? '0.0.0.0' : '127.0.0.1',
    wifi: mode === 'server' || local || env.PARTYBOX_WIFI === 'off' ? null : env.PARTYBOX_WIFI || 'find',
    address: mode === 'server' ? address : null,
    rooms: readRooms(env.PARTYBOX_ROOMS ?? ''),
    controlPort: env.PARTYBOX_CONTROL_PORT ? num('PARTYBOX_CONTROL_PORT', 0) : null,
    dataDir,
    voiceDir: env.PARTYBOX_VOICE === 'on' ? join(dataDir ?? join(tmpdir(), 'piratenpack'), 'voice') : null,
    maxRooms: num('PARTYBOX_MAX_ROOMS', 50),
    maxRoomsEach: num('PARTYBOX_MAX_ROOMS_EACH', 10),
    maxPlayers: Math.min(10, num('PARTYBOX_MAX_PLAYERS', 10)),
    maxMessages: num('PARTYBOX_MAX_MESSAGES', 90),
    graceSeconds: 60,
    idleMinutes: num('PARTYBOX_IDLE_MINUTES', 30),
  };
}
