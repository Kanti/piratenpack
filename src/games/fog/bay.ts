// The bay in the fog. The server, the TV and the phone use the same map: 100 x 100 points, seen from above, and the ship goes from the bottom to the top.
export type Point = readonly [x: number, y: number];
export interface Reef { x: number; y: number; r: number }
/** The ship starts here, and the gap in the coast is there. */
export const START: Point = [50, 95], GOAL: Point = [50, 3];
/** Half of the ship. A course that is nearer to a rock than this touches it. */
export const SHIP = 2.6;
/** The coast on the left, from the bottom to the top. On the right it is the same, but turned around. */
const COAST: readonly Point[] = [[3, 104], [4, 90], [1, 78], [5, 66], [2, 52], [4, 38], [1, 26], [6, 12], [16, 4], [27, 7], [37, 3], [42, 6], [43, -6]];
export const shoreOf = (side: 1 | -1): Point[] => COAST.map(([x, y], i) => side < 0 ? [x, y] : [100 - x - (i % 2 ? 1.5 : 0), y]);

const far = (ax: number, ay: number, bx: number, by: number): number => Math.hypot(ax - bx, ay - by);
/** How far this point is from the line between a and b */
function near(x: number, y: number, a: Point, b: Point): number { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, k = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0; return far(x, y, a[0] + dx * k, a[1] + dy * k); }
export const fromCourse = (x: number, y: number, way: readonly Point[]): number => way.reduce((m, p, i) => i ? Math.min(m, near(x, y, way[i - 1]!, p)) : m, Infinity);
export const lengthOf = (way: readonly Point[]): number => way.reduce((s, p, i) => i ? s + far(...p, ...way[i - 1]!) : 0, 0);
/** The rocks that this course touches */
export const touches = (way: readonly Point[], rocks: readonly Reef[]): number[] => rocks.flatMap((r, i) => fromCourse(r.x, r.y, way) < r.r + SHIP ? [i] : []);
/** The point of the course after so many steps on it */
export function pointAt(way: readonly Point[], at: number): Point { let left = at; for (let i = 1; i < way.length; i++) { const a = way[i - 1]!, b = way[i]!, l = far(...a, ...b); if (left <= l) return [a[0] + (b[0] - a[0]) * left / (l || 1), a[1] + (b[1] - a[1]) * left / (l || 1)]; left -= l; } return way.at(-1)!; }
/** How far along the course its nearest point to x, y is */
export function placeOn(way: readonly Point[], x: number, y: number): number { let best = Infinity, at = 0, sum = 0; for (let i = 1; i < way.length; i++) { const a = way[i - 1]!, b = way[i]!, l = far(...a, ...b), d = near(x, y, a, b); if (d < best) { best = d; const k = l ? Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (l * l))) : 0; at = sum + k * l; } sum += l; } return at; }

/** A bay with a free way through it, but never the straight one. The free way is only for the practice pirates and for the tests. */
export function makeBay(random: () => number, many = 11): { rocks: Reef[]; free: Point[] } {
  for (let tries = 0; ; tries++) {
    // The free way swings from one side to the other.
    let side = random() < .5 ? -1 : 1; const free: Point[] = [START]; for (const y of [79, 61, 43, 25]) { free.push([50 + side * (13 + random() * 19), y + random() * 6 - 3]); side = random() < .78 ? -side : side; } free.push([50, 11], GOAL);
    const rocks: Reef[] = []; for (let k = 0; k < 900 && rocks.length < many; k++) {
      // The first ones stand in the middle, so the straight way is never free.
      const r = 4.6 + random() * 3.8, x = rocks.length < 4 ? 44 + random() * 12 : 10 + random() * 80, y = rocks.length < 4 ? 78 - rocks.length * 18 + random() * 10 : 14 + random() * 68;
      if (fromCourse(x, y, free) > r + SHIP + 2.4 && rocks.every(q => far(x, y, q.x, q.y) > r + q.r + 3.2)) rocks.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, r: Math.round(r * 10) / 10 });
    }
    if (rocks.length >= many - 2 && (touches([START, GOAL], rocks).length >= 2 || tries > 40)) return { rocks, free };
  }
}

/** Checks a course from a phone: It must go from the ship to the gap. */
export function readCourse(v: unknown): Point[] | undefined {
  if (!Array.isArray(v) || v.length < 2 || v.length > 80) return undefined; const way: Point[] = []; for (const p of v as unknown[]) { if (!Array.isArray(p) || p.length !== 2 || !p.every(q => typeof q === 'number' && Number.isFinite(q) && q >= -5 && q <= 105)) return undefined; way.push([p[0] as number, p[1] as number]); }
  if (far(...way[0]!, ...START) > 16 || far(...way.at(-1)!, ...GOAL) > 16) return undefined; return [START, ...way.slice(1, -1), GOAL];
}
/** The best course touches the fewest rocks. When two are equal, the shorter one wins. */
export const costOf = (way: readonly Point[], rocks: readonly Reef[]): number => touches(way, rocks).length * 1000 + lengthOf(way);
