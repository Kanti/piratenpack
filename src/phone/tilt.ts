// Calculates the steering value from gravity, not from one angle. Thus the phone steers the same way
// when it is flat, upright like a steering wheel, or held sideways.
const RAD = Math.PI / 180, FULL = 28, DEAD_ZONE = 1.5;

/** Tilt to the right in degrees, as the player sees it. screenAngle = screen.orientation.angle */
export function tilt(beta: number, gamma: number, screenAngle = 0): number {
  const b = beta * RAD, g = gamma * RAD, right = Math.cos(b) * Math.sin(g), down = Math.sin(b);   // gravity along the right and the bottom edge of the phone
  const a = ((screenAngle % 360) + 360) % 360, q = a === 90 ? down : a === 180 ? -right : a === 270 ? -down : right;
  return Math.asin(Math.min(1, Math.max(-1, q))) / RAD;
}

/** Angle between the screen and the table, in degrees: 0 is flat, 90 is upright. A turn like a steering wheel does not change it. */
export function slope(beta: number, gamma: number, screenAngle = 0): number {
  const b = beta * RAD, g = gamma * RAD, right = Math.cos(b) * Math.sin(g), down = Math.sin(b), out = Math.cos(b) * Math.cos(g);
  const a = ((screenAngle % 360) + 360) % 360, q = a === 90 ? -right : a === 180 ? -down : a === 270 ? right : down;
  return Math.atan2(q, out) / RAD;
}

const FORWARD_FULL = 20, FORWARD_DEAD = 5, REST_REACH = 26, REST_TIME = 14;
/** Forward and back. Nobody holds a phone flat, so the first angle is the middle, and the middle slowly follows the hand. */
export class ForwardTilt {
  private middle: number | null = null;
  private before = 0;
  /** The next angle is the new middle. */
  reset(): void { this.middle = null; }
  /** degrees: the slope of the phone, ms: the time now. Returns a value from -1 (back) to 1 (forward: the top edge goes away from the player). */
  value(degrees: number, ms: number): number {
    const dt = Math.min(.2, Math.max(0, (ms - this.before) / 1000)); this.before = ms;
    if (this.middle === null) this.middle = degrees;
    let off = ((this.middle - degrees + 540) % 360) - 180;
    if (Math.abs(off) > REST_REACH) off = Math.sign(off) * REST_REACH;
    off -= off * dt / REST_TIME; this.middle = degrees + off;
    if (Math.abs(off) <= FORWARD_DEAD) return 0;
    return Math.sign(off) * Math.min(1, (Math.abs(off) - FORWARD_DEAD) / (FORWARD_FULL - FORWARD_DEAD));
  }
}

/** Degrees to a steering value from -1 to 1: a small dead zone in the middle, full value at 28 degrees. */
export function steerValue(degrees: number): number {
  const v = Math.max(0, Math.abs(degrees) - DEAD_ZONE) / (FULL - DEAD_ZONE);
  return Math.sign(degrees) * Math.min(1, v);
}
