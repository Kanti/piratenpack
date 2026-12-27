// Decides how many pixels the picture has. A smooth picture is more important than a sharp one: Too slow means fewer pixels, at once.
// But a slow moment often comes from something else, for example another program or a laptop that saves power. Then fewer pixels do not help.
// So it asks first if the graphics card has time left, it looks if fewer pixels really helped, and it goes back soon to what worked before.

/** The lowest quality: 430 lines for a 16:9 picture. 1 is QHD, .75 is Full HD. */
export const LEAST = .3;
/** A picture that takes longer is too slow. 60 per second need 16.7 ms. */
const SLOW = .0188;
/** So many ms of a frame the graphics card can use, when we ask for more pixels. */
const ROOM = 9.5;
/** With less work than this, in ms, the graphics card is not the reason for a slow picture. An upper limit contains some ms of waiting. */
const IDLE = 8, IDLE_AT_MOST = 11.5;
/** After so many slow moments one after the other, it tries fewer pixels also when the card seems to have time. */
const EXCUSES = 8;
/** The browser remembers what this computer can do, so a new party does not start from the beginning. */
const MEMORY = 'pace3', SECONDS_AFTER_A_CHANGE = .5;
/** After more pixels were too slow, it waits so many seconds before it tries them again. Each time that it fails again, it waits twice as long. */
const FIRST_WAIT = 6, LONGEST_WAIT = 240;
/** When fewer pixels did not help, it leaves the picture as it is for so many seconds. The next time twice as long. */
const FIRST_REST = 30, LONGEST_REST = 480;
interface Memory { q: number }
/** What the graphics card needs for one picture in ms. exact: the browser measured it. atMost: it is not more than this. null: nobody knows. */
export interface CardTime { exact: number | null; atMost: number | null }
export const UNKNOWN: CardTime = { exact: null, atMost: null };
const hasTime = ({ exact, atMost }: CardTime): boolean => exact !== null ? exact < IDLE : atMost !== null && atMost < IDLE_AT_MOST;
function remembered(): Memory { try { const { q } = JSON.parse(localStorage.getItem(MEMORY) ?? '') as Memory; if (q >= LEAST && q <= 1) return { q }; } catch { /* the first party here */ } return { q: .6 }; }

export class Pace {
  /** Part of the most pixels, on each side of the picture */
  quality: number;
  /** The best quality that was smooth for some time in this scene, or 0. After a slow moment it goes back to this in one step. */
  private proven = 0;
  /** More than this was too slow a short time ago. */
  private limit = 1; private limitedAt = -999; /** This was too slow, and since then nothing as sharp was smooth. */ private failed = 0; /** The best quality before that */ private hoped = 0; /** The quality before the last step up */ private smooth = 0; private wait = FIRST_WAIT;
  /** The last picture that fewer pixels made faster. When the next steps do not help, it goes back to it. */
  private base: { q: number; frame: number } | null = null; private restsUntil = 0; private rest = FIRST_REST; /** The picture with half of the pixels, before it went back */ private half = 0; private excuses = 0;
  private times: number[] = []; private sum = 0; private clock = 0; private from = 1; private calm = 0; private raisedAt = -99;
  /** key: where the browser keeps the value, or null when it forgets it */
  constructor(memory = remembered(), private key: string | null = MEMORY) { this.quality = memory.q; }

  /** Another scene: What was too slow before can be fast now, and the other way round. */
  newScene(): void { this.limit = 1; this.wait = FIRST_WAIT; this.failed = 0; this.base = null; this.restsUntil = 0; this.excuses = 0; this.proven = this.hoped = 0; }

  /** dt: real seconds since the last picture. quiet: nobody steers now. Returns true when the quality has changed. */
  frame(dt: number, quiet: boolean, card: CardTime = UNKNOWN): boolean {
    if (dt > .5) { this.times = []; this.sum = 0; return false; }   // A hidden tab
    this.clock += dt; if (this.clock < this.from) return false;
    this.times.push(dt); this.sum += dt; if (this.sum < .7 || this.times.length < 12) return false;
    // Single long pictures do not count. They come from something new, for example when a player joins.
    const most = this.times.sort((a, b) => a - b).slice(0, Math.ceil(this.times.length * .93)), frame = most.reduce((a, b) => a + b, 0) / most.length, q = this.quality, { exact } = card; this.times = []; this.sum = 0;
    if (frame > SLOW) return this.tooSlow(frame, q, card);
    this.base = null; this.excuses = 0; this.calm++; if (this.calm === 8) { this.rest = FIRST_REST; if (q >= this.failed) this.failed = 0; this.prove(Math.max(this.proven, q)); }
    // With a value from the graphics card we know that there is room. Without it we try.
    const free = hasTime(card), room = exact === null ? this.calm > (free ? 1 : 3) && frame < .0175 : this.calm > 2 && exact * 1.3 < ROOM;
    if (!quiet || !room || q >= 1) return false;
    if (q > this.limit * .97) { if (this.clock - this.limitedAt < this.wait) return false; this.limit = 1; }
    this.raisedAt = this.clock; this.smooth = q; return this.change(Math.min(this.limit, Math.max(this.proven, q * (exact === null ? 1.25 : Math.min(1.5, Math.sqrt(ROOM / Math.max(1, exact)))))));
  }

  private tooSlow(frame: number, q: number, card: CardTime): boolean {
    const { exact } = card; this.calm = 0;
    // This was smooth before the last step up, and now it is too slow too. So the step was not the reason, and it does not count.
    if (this.failed && q <= this.smooth) { this.limit = 1; this.failed = 0; this.wait = FIRST_WAIT; if (this.hoped) this.prove(this.hoped); }
    // While it rests, it compares: Much slower than with half of the pixels means that the pixels do matter.
    if (this.clock < this.restsUntil) { if (frame < this.half * 1.25) return false; this.restsUntil = 0; this.raisedAt = this.clock; }
    if (hasTime(card) && ++this.excuses <= EXCUSES) return false;
    if (this.clock - this.raisedAt < 6) { const limit = this.limit = Math.max(LEAST, q / 1.14); this.wait = this.failed ? Math.min(LONGEST_WAIT, this.wait * 2) : FIRST_WAIT; if (!this.failed) this.hoped = this.proven; this.failed = q; this.limitedAt = this.clock; this.raisedAt = -99; if (this.proven > limit) this.prove(limit); }
    if (!this.base || frame < this.base.frame * .9) this.base = { q, frame };
    // Half of the pixels did not help at all, so something else is slow, for example a screen with 30 pictures per second.
    else if (q <= this.base.q * .72 && !(exact !== null && exact > 12)) { const back = this.proven ? Math.min(this.base.q, this.proven) : this.base.q; this.base = null; this.excuses = 0; this.half = frame; this.restsUntil = this.clock + this.rest; this.rest = Math.min(LONGEST_REST, this.rest * 2); return this.change(back); }
    if (q <= LEAST) return false; return this.change(q * Math.min(.86, Math.max(.6, exact === null ? Math.sqrt(.0135 / frame) : Math.sqrt(10 / Math.max(1, exact)))));
  }

  private change(q: number): boolean { this.quality = Math.max(LEAST, Math.min(1, q)); this.from = this.clock + SECONDS_AFTER_A_CHANGE; this.calm = 0; return true; }
  private prove(q: number): void { this.proven = q; if (this.key) try { localStorage.setItem(this.key, JSON.stringify({ q })); } catch { /* The next party starts in the middle. */ } }
}
