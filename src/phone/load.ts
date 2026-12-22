// Measures how much this page works: pictures per second, and the time that our own code takes. Both cost battery.
let busy = 0, pictures = 0, since = performance.now(), depth = 0;

/** Runs fn and counts its time */
export function work<T>(fn: () => T): T {
  if (depth) return fn();
  const t = performance.now(); depth++;
  try { return fn(); } finally { depth--; busy += performance.now() - t; }
}
export function pictureDone(): void { pictures++; }

/** The values since the last call. js: milliseconds of our own code for each picture, busy: percent of the time that this code runs. */
export function load(): { fps: number; js: number; busy: number } {
  const now = performance.now(), time = Math.max(1, now - since), v = { fps: Math.round(pictures / time * 1000), js: Math.round(busy / Math.max(1, pictures) * 10) / 10, busy: Math.round(busy / time * 1000) / 10 };
  busy = pictures = 0; since = now; return v;
}
