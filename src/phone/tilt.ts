// Calculates the steering value from gravity, not from one angle. Thus the phone steers the same way
// when it is flat, upright like a steering wheel, or held sideways.
const RAD = Math.PI / 180, FULL = 28, DEAD_ZONE = 1.5;

/** Tilt to the right in degrees, as the player sees it. screenAngle = screen.orientation.angle */
export function tilt(beta: number, gamma: number, screenAngle = 0): number {
  const b = beta * RAD, g = gamma * RAD, right = Math.cos(b) * Math.sin(g), down = Math.sin(b);   // gravity along the right and the bottom edge of the phone
  const a = ((screenAngle % 360) + 360) % 360, q = a === 90 ? down : a === 180 ? -right : a === 270 ? -down : right;
  return Math.asin(Math.min(1, Math.max(-1, q))) / RAD;
}

/** Degrees to a steering value from -1 to 1: a small dead zone in the middle, full value at 28 degrees. */
export function steerValue(degrees: number): number {
  const v = Math.max(0, Math.abs(degrees) - DEAD_ZONE) / (FULL - DEAD_ZONE);
  return Math.sign(degrees) * Math.min(1, v);
}
