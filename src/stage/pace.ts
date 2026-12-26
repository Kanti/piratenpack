// Decides how many pixels the picture has. A smooth picture is more important than a sharp one: Too slow means fewer pixels, at once.
// But a slow moment can come from something else, for example a new scene or another program. So after some calm time it tries more pixels again.

/** The lowest quality: 430 lines for a 16:9 picture. 1 is QHD, .75 is Full HD. */
export const LEAST = .3;
/** A picture that takes longer is too slow. 60 per second need 16.7 ms. */
const SLOW = .0188;
/** So much of a frame the graphics card can use, when we ask for more pixels. */
const ROOM = .0095;
/** The browser remembers what this computer can do, so a new party does not start from the beginning. */
const MEMORY = 'pace2', SECONDS_AFTER_A_CHANGE = .5;
/** After more pixels were too slow, it waits so many seconds before it tries them again. When the same number of pixels fails again, it waits twice as long. */
const FIRST_WAIT = 20, LONGEST_WAIT = 240;
interface Memory { q: number; limit: number }
function remembered(): Memory { try { const m = JSON.parse(localStorage.getItem(MEMORY) ?? '') as Memory; if (m.q >= LEAST && m.q <= 1) return { q: m.q, limit: 1 }; } catch { /* the first party here */ } return { q: .6, limit: 1 }; }

export class Pace {
  /** Part of the most pixels, on each side of the picture */
  quality: number;
  /** More than this was too slow a short time ago. */
  private limit: number; private limitedAt = -999; private failed = 0; private wait = FIRST_WAIT;
  private times: number[] = []; private sum = 0; private clock = 0; private from = 1; private calm = 0; private raisedAt = -99; private start: { q: number; frame: number } | null = null;
  /** key: where the browser keeps the values, or null when it forgets them */
  constructor(memory = remembered(), private key: string | null = MEMORY) { this.quality = memory.q; this.limit = memory.limit; }

  /**
   * dt: real seconds since the last picture. gpu: milliseconds that the graphics card needs for one picture, or null when the browser does not tell it.
   * Returns true when the quality has changed.
   */
  frame(dt: number, quiet: boolean, gpu: number | null): boolean {
    if (dt > .5) { this.times = []; this.sum = 0; return false; }   // A hidden tab
    this.clock += dt; if (this.clock < this.from) return false;
    this.times.push(dt); this.sum += dt; if (this.sum < .7 || this.times.length < 12) return false;
    // Single long pictures do not count. They come from something new, for example when a player joins.
    const most = this.times.sort((a, b) => a - b).slice(0, Math.ceil(this.times.length * .93)), frame = most.reduce((a, b) => a + b, 0) / most.length, q = this.quality; this.times = []; this.sum = 0;
    if (frame > SLOW) return this.tooSlow(frame, gpu, q);
    this.start = null; this.calm = quiet ? this.calm + 1 : 0;
    // With a value from the graphics card we know that there is room. Without it we try, but only once.
    const room = gpu === null ? this.calm > 6 && frame < .0175 : this.calm > 2 && gpu / 1000 * 1.3 < ROOM;
    if (!room || q >= 1) return false;
    if (q > this.limit * .97) { if (this.clock - this.limitedAt < this.wait) return false; this.limit = 1; }
    this.raisedAt = this.clock; return this.change(Math.min(this.limit, q * 1.14));
  }

  private tooSlow(frame: number, gpu: number | null, q: number): boolean {
    this.calm = 0; if (this.clock - this.raisedAt < 6) { const limit = Math.max(LEAST, q / 1.14); this.wait = Math.abs(limit - this.failed) < limit * .1 ? Math.min(LONGEST_WAIT, this.wait * 2) : FIRST_WAIT; this.limit = this.failed = limit; this.limitedAt = this.clock; }
    if (q <= LEAST || (gpu !== null && gpu < 4 && q <= .55)) return false;   // In the second case the graphics card has nothing to do. Fewer pixels do not help.
    // Fewer pixels did not help at all, so something else is slow, for example a screen with 30 pictures per second. Then a picture in the middle is enough.
    this.start ??= { q, frame }; if (gpu === null && q < .4 && frame > this.start.frame * .95 && this.start.q > .55) { this.start = { q: LEAST, frame }; this.from = this.clock + 60; return this.change(.5, 60); }
    return this.change(q * Math.min(.86, Math.max(.6, gpu === null ? Math.sqrt(.0135 / frame) : Math.sqrt(10 / Math.max(1, gpu)))));
  }

  private change(q: number, wait = SECONDS_AFTER_A_CHANGE): boolean {
    this.quality = Math.max(LEAST, Math.min(1, q)); this.from = this.clock + wait; this.calm = 0;
    if (this.key) try { localStorage.setItem(this.key, JSON.stringify({ q: this.quality })); } catch { /* The next party starts in the middle. */ }
    return true;
  }
}
