// Who speaks on the stage: one sentence after the other, and never two voices at once.
// Nothing breaks off a sentence: The next one waits, or it is left out when it comes too late.
import { sat } from './paintbox.js';
import type { Sound } from './sound.ts';
import type { Who } from '../shared/show.ts';

export class Speaker<Line extends string, Shout extends string = never> {
  /** The sentence that is spoken now, or nothing */
  caption = '';
  /** Its name, when it has a recording */
  line: Line | null = null;
  private queue: { line: Line | null; text: string; until: number; /** who speaks a line with a name */ who?: Who; /** So long its sound can still come. */ hope?: number }[] = []; private clip = ''; private now = 0; private since = -9; private length = 0; private shoutEnd = 0; private lastShout = -9; private shouts = 0;
  constructor(private sound: Sound, private lines: Record<Line, string>) { }

  /** Call it first in each picture. now: seconds of a clock that only goes forward */
  update(now: number): void { this.now = now; this.next(); }
  get quiet(): boolean { return !this.caption && !this.queue.length && this.now >= this.shoutEnd; }
  /** wait: so many seconds this line may come later */
  say(line: Line, wait = 0): void { if (!this.queue.some(q => q.line === line)) this.queue.push({ line, text: this.lines[line], until: this.now + wait }); this.next(); }
  /** A line with a name. The server speaks it. When that does not work, Krakeel screeches or a human mumbles, and the text shows the name. hope: so many seconds the sound can still come */
  call(text: string, wait = 0, who: Who = 'krakeel', hope = this.sound.coming(`${who} ${text}`) ? 1.5 : 0): void { this.queue.push({ line: null, text, until: this.now + Math.max(wait, hope + .5), who, hope: this.now + hope }); this.next(); }
  /** A pirate shouts something, but only when nobody else speaks. The next sentence waits until it is over. rate: how high this voice is. over: also while somebody speaks. own: this player has won, and the own cry is better than a word. */
  shout(words: readonly Shout[], rate: number, pause = 0, over = false, own?: string): void {
    if (!(over ? this.now >= this.shoutEnd : this.quiet) || this.now - this.lastShout < pause) return; if (own !== undefined && this.sound.seconds(`cry ${own}`) !== null) { this.play(own); return; } const k = words[this.shouts++ % words.length]!;
    this.lastShout = this.now; this.shoutEnd = this.now + (this.sound.seconds(k) ?? .6) / rate + .15; this.sound.voice(k, rate);
  }
  /** The own cry of a player. It waits so long until nobody speaks. */
  cry(id: string, wait: number): void { if (this.sound.seconds(`cry ${id}`) !== null && !this.cries.some(q => q.id === id)) this.cries.push({ id, until: this.now + wait }); this.next(); }
  /** Who cries now, or nobody */
  get cheers(): string | null { return this.now < this.cryEnd ? this.crier : null; }
  private cries: { id: string; until: number }[] = []; private crier = ''; private cryEnd = -9;
  private play(id: string): void { const k = `cry ${id}`; this.crier = id; this.lastShout = this.now; this.shoutEnd = this.cryEnd = this.now + (this.sound.seconds(k) ?? 0) + .15; this.sound.voice(k); }
  /** Only a line without a recording ends at once. */
  hush(): void { if (this.caption && !this.line && !this.clip) this.caption = ''; }
  /** Forgets all lines that wait. The one that is spoken now ends normally. */
  clear(): void { this.queue = []; this.cries = []; }
  private next(): void {
    if (this.caption) { if (this.now - this.since <= this.length) return; this.caption = this.clip = ''; this.line = null; }
    if (this.now < this.shoutEnd) return;
    while (this.cries.length) { const c = this.cries.shift()!; if (c.until >= this.now) { this.play(c.id); return; } }
    while (this.queue.length && this.queue[0]!.until < this.now) this.queue.shift();
    const q = this.queue[0], clip = q && !q.line ? `${q.who} ${q.text}` : '', long = clip ? this.sound.seconds(clip) : null; if (!q || (clip && long === null && this.now < q.hope!)) return;
    this.queue.shift(); this.line = q.line; this.caption = q.text; this.since = this.now; this.clip = long === null ? '' : clip;
    if (q.line) { this.length = (this.sound.seconds(q.line) ?? .5 + q.text.length * .055) + .2; this.sound.voice(q.line); } else if (long !== null) { this.length = long + .2; this.sound.voice(clip); }
    else { this.length = 1.6 + q.text.length * .055; if (q.who === 'krakeel' || q.who === 'aunt') this.sound.squawk(); else this.sound.mumble(this.length - .5); }
  }
  /** How far the mouth is open now, from 0 to 1. It follows the loudness of the recording. */
  get mouth(): number { const u = this.now - this.since, E = this.sound.loudness[this.line ?? this.clip]; if (!this.caption) return 0; if (E) return u < E.length / 30 ? sat(E[Math.floor(u * 30)]! * 3.4) : 0; return u < Math.min(1.8, this.length) ? .5 + .5 * Math.sin(u * 19) : 0; }
}
