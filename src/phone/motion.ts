// What the phone feels while a panel is open: how far it is tilted, and how often somebody moves it up and down.
export const motion = { /** to the side, from -1 to 1 */ tilt: 0, /** The phone has a sensor for it. */ tilts: false, shakes: false, onStroke: null as (() => void) | null, /** how hard somebody moves the phone, without the weight: x to the right, y up, z out of the screen, in m/s² */ onMove: null as ((a: readonly [number, number, number]) => void) | null };

/** Counts strong moves up and down. a: the length of the acceleration with gravity in m/s². In a still hand it is 9.8. */
export class Strokes {
  private high = false; private at = -1e4;
  /** The answer is true when a stroke is complete. */
  feel(a: number, ms: number): boolean { if (!this.high && a > 14.5 && ms - this.at > 130) { this.high = true; this.at = ms; return true; } if (this.high && a < 11.5) this.high = false; return false; }
}
const strokes = new Strokes(); let weight: number[] | null = null;
/** Must run directly after a tap, because an iPhone asks for permission. */
export async function feelMotion(): Promise<void> {
  const D = window.DeviceMotionEvent as (typeof DeviceMotionEvent & { requestPermission?: () => Promise<string> }) | undefined; if (!D || !isSecureContext) return; if (typeof D.requestPermission === 'function') { try { await D.requestPermission(); } catch { /* no permission */ } }
  addEventListener('devicemotion', e => { const a = e.accelerationIncludingGravity; if (!a || a.x === null || a.y === null || a.z === null) return; motion.shakes = true; const now = [a.x, a.y, a.z]; weight = weight ? weight.map((w, i) => w + (now[i]! - w) * .12) : now; motion.onMove?.([a.x - weight[0]!, a.y - weight[1]!, a.z - weight[2]!]); if (strokes.feel(Math.hypot(a.x, a.y, a.z), performance.now())) motion.onStroke?.(); });
}
