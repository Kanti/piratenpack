// The die as a rigid body: gravity, eight round corners, a floor and walls. The server, the TV and the phone calculate the same throw from the same start.
// This file only uses + - * / and the square root. They give the same result in each browser. Sine and cosine do not, so they are not allowed here.

/** A turn as a quaternion: x, y, z, w */
export type Turn = readonly [x: number, y: number, z: number, w: number];
export type Spot = readonly [x: number, y: number, z: number];
/** Where the die is, and how it is turned */
export interface Pose { p: Spot; q: Turn }
/** All that is necessary to calculate a throw. q: the turn that the die has at the start. power: from 0 to 1 */
export interface Throw { seed: number; power: number; q: Turn }
/** How many sides are enough, and the number that has come up */
export interface Odds { sides: number; hit?: number }
/** The high numbers are enough. */
export const isEnough = (n: number, sides: number): boolean => n > 6 - sides;
/** A complete throw. hits: when the die touches the floor, and how hard, from 0 to 1 */
export interface Roll { seconds: number; top: number; end: Spot; hits: readonly { t: number; v: number }[]; at(t: number): Pose }
/** The die touches the side with this normal at this distance from the origin. */
interface Wall { n: Spot; d: number }

/** Half of an edge, and the radius of the round corners */
export const HALF = .75; const ROUND = .13;
export const FLAT: Turn = [0, 0, 0, 1];
/** Units per second², steps per second, and pictures per second of a throw */
const GRAVITY = 27, STEPS = 120, PICTURES = 60;
const BOUNCE = .42, GRIP = .5, SPINS = 6 / (4 * HALF * HALF), CORE = HALF - ROUND;
const CORNERS: readonly Spot[] = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map((z): Spot => [x * CORE, y * CORE, z * CORE])));
const FLOOR: readonly Wall[] = [{ n: [0, 1, 0], d: 0 }];
/** A box to shake the die in: so far from the middle to its sides, and its height */
export const BOX = { x: 1.5, y: 3.1, z: 1.4 } as const;
export const BOXED: readonly Wall[] = [...FLOOR, { n: [0, -1, 0], d: -BOX.y }, { n: [1, 0, 0], d: -BOX.x }, { n: [-1, 0, 0], d: -BOX.x }, { n: [0, 0, 1], d: -BOX.z }, { n: [0, 0, -1], d: -BOX.z }];

export const unit = (q: readonly number[]): Turn => { const [x = 0, y = 0, z = 0, w = 0] = q, n = Math.sqrt(x * x + y * y + z * z + w * w); return n > .001 ? [x / n, y / n, z / n, w / n] : FLAT; };
/** Turns a point */
export function turned([x, y, z, w]: Turn, [a, b, c]: Spot): [number, number, number] { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; }
/** From one turn to another. For small steps this is as good as the exact way. */
export function between(a: Turn, b: Turn, k: number): Turn { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -k : k, r = 1 - k; return unit([a[0] * r + b[0] * s, a[1] * r + b[1] * s, a[2] * r + b[2] * s, a[3] * r + b[3] * s]); }
/** The sides of the die: the number and where it looks. Two opposite sides are always seven. */
export const SIDES: readonly { n: number; to: Spot }[] = [{ n: 1, to: [1, 0, 0] }, { n: 6, to: [-1, 0, 0] }, { n: 2, to: [0, 1, 0] }, { n: 5, to: [0, -1, 0] }, { n: 3, to: [0, 0, 1] }, { n: 4, to: [0, 0, -1] }];
/** The number on top, and how flat the die lies. 1 is completely flat. */
export function topOf(q: Turn): { n: number; flat: number } { let n = 1, flat = -2; for (const s of SIDES) { const y = turned(q, s.to)[1]; if (y > flat) { flat = y; n = s.n; } } return { n, flat }; }

export class Die {
  p: [number, number, number]; q: Turn; v: [number, number, number] = [0, 0, 0]; /** turns around each axis, in radians per second */ w: [number, number, number] = [0, 0, 0];
  constructor(p: Spot, q: Turn = FLAT) { this.p = [...p]; this.q = unit(q); }
  /** One short step. force: what pulls at the die. The answer is how hard it has hit something. */
  step(dt: number, force: Spot, walls: readonly Wall[]): number {
    const { p, v, w } = this; for (let i = 0; i < 3; i++) { v[i] = v[i]! + force[i]! * dt; p[i] = p[i]! + v[i]! * dt; } const [x, y, z, s] = this.q, h = dt / 2; this.q = unit([x + h * (w[0] * s + w[1] * z - w[2] * y), y + h * (w[1] * s + w[2] * x - w[0] * z), z + h * (w[2] * s + w[0] * y - w[1] * x), s - h * (w[0] * x + w[1] * y + w[2] * z)]);
    const touch: { n: Spot; r: Spot; up: number; sum: number }[] = [], arms = CORNERS.map(c => turned(this.q, c)); let hard = 0;
    for (const { n, d } of walls) {
      let deep = 0; for (const c of arms) { const r: Spot = [c[0] - n[0] * ROUND, c[1] - n[1] * ROUND, c[2] - n[2] * ROUND], gap = n[0] * (p[0] + r[0]) + n[1] * (p[1] + r[1]) + n[2] * (p[2] + r[2]) - d; if (gap > 0) continue; if (-gap > deep) deep = -gap; const into = this.speedAt(r, n); touch.push({ n, r, up: into < -1.2 ? -into * BOUNCE : 0, sum: 0 }); }
      if (deep > .002) for (let i = 0; i < 3; i++) p[i] = p[i]! + n[i]! * (deep - .002) * .5;
    }
    for (let k = 0; k < 6 && touch.length; k++) for (const c of touch) {
      const { n, r } = c, arm = cross(r, n), more = (c.up - this.speedAt(r, n)) / (1 + SPINS * dot(arm, arm)), sum = Math.max(0, c.sum + more), push = sum - c.sum; c.sum = sum; this.push(r, n, push); hard += push;
      const u = this.velocityAt(r), a = dot(u, n), along: Spot = [u[0] - n[0] * a, u[1] - n[1] * a, u[2] - n[2] * a], fast = Math.sqrt(dot(along, along)); if (fast < 1e-6) continue;
      const t: Spot = [along[0] / fast, along[1] / fast, along[2] / fast], side = cross(r, t); this.push(r, t, -Math.min(fast / (1 + SPINS * dot(side, side)), GRIP * sum / 3));
    }
    const slow = 1 - (touch.length ? .9 : .05) * dt; for (let i = 0; i < 3; i++) { v[i] = v[i]! * slow; w[i] = w[i]! * slow; } return hard;
  }
  /** So much it still moves */
  get energy(): number { return dot(this.v, this.v) + dot(this.w, this.w) / SPINS; }
  private velocityAt(r: Spot): Spot { const { v, w } = this; return [v[0] + w[1] * r[2] - w[2] * r[1], v[1] + w[2] * r[0] - w[0] * r[2], v[2] + w[0] * r[1] - w[1] * r[0]]; }
  private speedAt(r: Spot, n: Spot): number { return dot(this.velocityAt(r), n); }
  private push(r: Spot, n: Spot, k: number): void { const a = cross(r, n); for (let i = 0; i < 3; i++) { this.v[i] = this.v[i]! + n[i]! * k; this.w[i] = this.w[i]! + a[i]! * k * SPINS; } }
}
const dot = (a: Spot, b: Spot): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: Spot, b: Spot): Spot => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Numbers from 0 to 1 that are always the same for the same seed */
function series(seed: number): () => number { let a = seed | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/** The die leaves the hand at this height. */
export const HAND = 3;
/** The longest throw in seconds */
const LONGEST = 4;
let known: { key: string; roll: Roll } | null = null;
/** Calculates the complete way of a throw. It starts above the origin and goes to the right. */
export function rollOf(t: Throw): Roll {
  const key = `${t.seed} ${t.power} ${t.q.join()}`; if (known?.key === key) return known.roll; const r = series(t.seed), D = new Die([0, HAND, 0], t.q), power = Math.min(1, Math.max(0, t.power)); D.v = [2.6 + power * .9 + r() * .8, 1.6 + power * 1.8 + r(), (r() - .5) * 1.6]; D.w = [(r() - .5) * 9, (r() - .5) * 9, -(5 + power * 4 + r() * 6)];
  const way: Pose[] = [{ p: [...D.p], q: D.q }], hits: { t: number; v: number }[] = [], skip = STEPS / PICTURES; let rests = 0, last = -1, n = 0;
  for (; n < LONGEST * STEPS && rests < STEPS / 10;) { n++; const hard = D.step(1 / STEPS, [0, -GRAVITY, 0], FLOOR), at = n / STEPS; if (hard > .8 && at - last > .06) { hits.push({ t: at, v: Math.min(1, hard / 9) }); last = at; } rests = D.energy < .02 && topOf(D.q).flat > .999 ? rests + 1 : 0; if (n % skip === 0) way.push({ p: [...D.p], q: D.q }); }
  const end = way[way.length - 1]!, roll: Roll = { seconds: (way.length - 1) / PICTURES, top: topOf(end.q).n, end: end.p, hits, at(s) { const k = Math.max(0, s) * PICTURES, i = Math.floor(k), a = way[i], b = way[i + 1]; if (!a || !b) return end; const u = k - i; return { p: [a.p[0] + (b.p[0] - a.p[0]) * u, a.p[1] + (b.p[1] - a.p[1]) * u, a.p[2] + (b.p[2] - a.p[2]) * u], q: between(a.q, b.q, u) }; } }; known = { key, roll }; return roll;
}
/** A throw looks good when the die rolls far enough, but not out of the picture, and comes to rest soon. This is how far it is from that. 0 is good. */
const miss = (R: Roll): number => { const over = (v: number, least: number, most: number) => Math.max(0, least - v, v - most); return over(R.seconds, 1.3, 2.7) + over(R.end[0], 1.7, 4.4) + over(R.end[2], -1.1, 1.1) + over(R.hits.length, 3, 99) + (R.seconds >= LONGEST ? 9 : 0); };
/** So many throws it looks at. Then it takes the best one. */
const LOOKS = 220;
/** Looks for a throw in which this number comes up. So each number has the same chance, however the die is turned in the hand. */
export function throwFor(face: number, power: number, q: Turn, random: () => number): Throw {
  const from = Math.floor(random() * 1e9), base = { power: Math.round(Math.min(1, Math.max(0, power)) * 100) / 100, q: unit(q).map(v => Math.round(v * 1e4) / 1e4) as unknown as Turn }; let best: Throw | null = null, least = Infinity;
  for (let i = 0; i < LOOKS || !best; i++) { const t: Throw = { seed: from + i, ...base }, R = rollOf(t); if (R.top !== face) continue; const m = miss(R); if (m < least) { least = m; best = t; } if (!m) break; } return best!;
}
