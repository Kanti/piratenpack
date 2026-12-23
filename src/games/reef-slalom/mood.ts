// How a pirate feels now. The TV and the phones use the same rule, so both always show the same face.
import type { Phase } from '../../shared/protocol.ts';
import type { Boat, ReefWorld } from './rules.ts';
import { ALONE, CUES, DARK, THROUGH } from './timing.ts';
import type { Line } from './lines.ts';

/** grim: full attention. relief: that was close. */
export type Mood = 'calm' | 'grim' | 'fear' | 'sad' | 'relief' | 'joy';
/** clock: seconds of the chapter. at: the clock when the phase started. */
export interface Moment { phase: Phase; clock: number; at: number; world: ReefWorld; winner: string | null }
/** So long a pirate swims after the crash. Then it is back on the ship. */
export const SWIM = 5;

const cue = (k: Line) => CUES.find(c => c[1] === k)![0], NARROW = cue('r2') + .5, JUMP = cue('r3') + .3;

/** A rock or a shark is right in front of the boat */
function inDanger(b: Boat, w: ReefWorld): boolean {
  return w.obstacles.some(h => { const t = (h.d - b.d) / Math.max(1, w.speed); return t > 0 && t < .65 && Math.abs(h.x + h.v * t - b.x - b.v * Math.min(t, .3)) < h.r + .55; });
}

/** crashed: seconds since the own boat crashed, or null */
export function moodOf(id: string, m: Moment, crashed: number | null): Mood {
  const w = m.world, b = w.boats.find(q => q.id === id), t = m.clock, since = t - m.at;
  if (m.phase === 'film') return t > NARROW && t < NARROW + 2.2 ? 'fear' : t > JUMP && t < JUMP + 2.4 ? 'joy' : 'calm';
  if (m.phase === 'race') {
    const lost = w.last?.lost ?? null, someCrashed = w.boats.some(q => q.id !== id && q.out !== null && w.time - q.out < 1.1 && (!b || Math.abs(q.x - b.x) < 5));
    if (lost !== null) return lost < 1 && crashed !== null && crashed < 1 ? 'fear' : lost < ALONE.brave + 1 ? 'sad' : lost < ALONE.sail ? 'grim' : 'fear';   // First all are sad. Then the ship goes between the rocks.
    if (b && crashed === null && b.hit !== null && w.time - b.hit < 1) return 'fear';
    if (crashed !== null && crashed < SWIM) return crashed < .9 ? 'fear' : 'sad';
    if (crashed !== null || !b) return someCrashed ? 'relief' : 'calm';
    if (inDanger(b, w)) return 'fear';
    if (b.near !== null && w.time - b.near < 1.1) return 'relief';
    if (someCrashed) return 'fear';
    return w.obstacles.some(h => h.d > b.d && h.d - b.d < 15 && Math.abs(h.x - b.x) < h.r + 2.4) ? 'grim' : 'calm';
  }
  if (m.phase === 'ending') {
    const through = w.last?.lost === null, E = through ? THROUGH : ALONE, gold = since > E.fame && since < E.fame + 2.8; if (since > E.storm + DARK) return 'fear';
    if (id === m.winner && gold) return 'joy'; if (gold) return 'grim';   // they do not like to see the fame of somebody else
    if (!through) return since < ALONE.done ? 'fear' : since < ALONE.done + 2.4 ? 'relief' : 'calm';
    return since > THROUGH.boarding && since < THROUGH.boarding + 2.2 ? 'joy' : since < THROUGH.say + 2.6 ? 'joy' : 'calm';
  }
  return 'calm';
}

/** A face stays for a short moment, so that it does not flicker. Only fear comes at once. */
export class Feeling {
  mood: Mood = 'calm'; private at = -9;
  /** Returns true when the face changes. now: seconds of any clock that goes forward */
  set(next: Mood, now: number): boolean { if (next === this.mood || (next !== 'fear' && now - this.at < .45 && now >= this.at)) return false; this.mood = next; this.at = now; return true; }
}
