// What stays when the server starts again: one file for each party, in the folder from PARTYBOX_DATA.
// A file contains the keys, names, photos and cries of a party. So only the user of the server can read it, and it goes away with the party.
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readRooms, writeRooms, type RoomKey } from './settings.ts';

/** Count this up when an old file does not fit any more, for example after a change in the order of the stations. Then only the crew comes back, in the tavern. */
export const FORMAT = 1;
export interface SavedPlayer { id: string; device: string; name: string; color: number; outfit: string; dressed: boolean; bot: boolean; test: boolean; face: string | null; cry: string | null }
/** place: where the party was. evening: from the start of the chapter that ran, because a show can only begin at its start. */
export interface SavedRoom { format: number; room: RoomKey; players: SavedPlayer[]; place: 'tavern' | 'yard' | 'evening'; time: number; shows: number; evening: unknown; yard: unknown; /** the runs of the test mode that are over */ tested?: string[] }

// ---------------------------------------------------------------- Maps, sets and own classes as JSON
const write = (_: string, v: unknown): unknown => v instanceof Map ? { $map: [...v] } : v instanceof Set ? { $set: [...v] } : v;
const read = (_: string, v: unknown): unknown => { const q = v as { $map?: [unknown, unknown][]; $set?: unknown[] } | null; return q && typeof q === 'object' ? q.$map ? new Map(q.$map) : q.$set ? new Set(q.$set) : v : v; };
/** The values of an object at this moment */
export const copy = (v: unknown): unknown => JSON.parse(JSON.stringify(v, write), read);
const kind = (v: unknown): unknown => v && typeof v === 'object' ? v.constructor : typeof v;
/** Puts saved values into a fresh object. What the file does not know, or knows in another form, keeps its first value. So a small change in the code does not break an old file. */
export function refill<T extends object>(fresh: T, saved: unknown): T {
  const F = fresh as Record<string, unknown>, S = (saved ?? {}) as Record<string, unknown>;
  for (const k of Object.keys(F)) { const now = F[k], was = S[k]; if (!(k in S)) continue; if (now && typeof now === 'object' && ![Object, Array, Map, Set].includes(now.constructor as never)) refill(now, was); else if (now === null || kind(now) === kind(was)) F[k] = was; }
  return fresh;
}

// ---------------------------------------------------------------- The files
interface Party { code: string; empty: boolean; save(): SavedRoom }
/** A stroke or new clothes can wait so long. A new chapter goes to the disk at once. */
const SOON_MS = 3000;

export class Store {
  private soon = new Map<string, NodeJS.Timeout>(); private failed = false;
  /** dir: null keeps all parties only in memory. minutes: a party that was alone for so long does not come back. */
  constructor(private dir: string | null, private minutes: number) { if (dir) this.attempt(() => { mkdirSync(dir, { recursive: true, mode: 0o700 }); writeFileSync(join(dir, '.test'), ''); rmSync(join(dir, '.test')); }); }
  /** The game goes on without the files, but somebody must know about it. */
  private attempt(f: () => void): void { try { f(); this.failed = false; } catch (e) { if (!this.failed) console.error(`  Der Spielstand lässt sich nicht speichern: ${(e as Error).message}\n  Die Partys laufen weiter, aber einen Neustart überstehen sie so nicht.`); this.failed = true; } }
  private file(code: string): string { return join(this.dir!, `party-${code}.json`); }

  /** All parties from before the restart. Files that are too old or broken go away. */
  load(): SavedRoom[] {
    if (!this.dir) return []; let names: string[] = []; try { names = readdirSync(this.dir).filter(n => /^party-[\w-]+\.json/.test(n)); } catch { return []; }
    return names.flatMap(n => { const file = join(this.dir!, n), s = n.endsWith('.json') && Date.now() - (statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0) < this.minutes * 60_000 ? this.open(file) : null; if (!s) try { rmSync(file, { force: true }); } catch { /* Then it stays, but nobody uses it. */ } return s ? [s] : []; });
  }
  one(code: string): SavedRoom | null { return this.dir && /^[\w-]+$/.test(code) ? this.open(this.file(code)) : null; }
  private open(file: string): SavedRoom | null { try { const s = JSON.parse(readFileSync(file, 'utf8'), read) as SavedRoom, [room] = readRooms(writeRooms([s.room])); return room && Array.isArray(s.players) ? { ...s, room } : null; } catch { return null; } }

  /** Something in this party is new. now: it is important. */
  changed(p: Party, now: boolean): void { if (!this.dir) return; if (now) this.write(p); else if (!this.soon.has(p.code)) this.soon.set(p.code, setTimeout(() => this.write(p), SOON_MS).unref()); }
  /** First a second file, then the new name. So a crash in between never leaves half a file. */
  private write(p: Party): void { this.cancel(p.code); const file = this.file(p.code); this.attempt(() => { writeFileSync(`${file}.new`, JSON.stringify(p.save(), write), { mode: 0o600 }); renameSync(`${file}.new`, file); }); }
  /** Before the end: what still waits */
  flush(parties: Iterable<Party>): void { for (const p of parties) if (this.soon.has(p.code)) this.write(p); }
  /** Somebody is there, so the file is not old. */
  alive(parties: Iterable<Party>): void { if (this.dir) for (const p of parties) if (!p.empty) try { const now = new Date(); utimesSync(this.file(p.code), now, now); } catch { this.write(p); } }
  cancel(code: string): void { clearTimeout(this.soon.get(code)); this.soon.delete(code); }
  drop(code: string): void { if (!this.dir) return; this.cancel(code); for (const f of [this.file(code), `${this.file(code)}.new`]) try { rmSync(f, { force: true }); } catch { /* It is too old for the next start anyway. */ } }
}
