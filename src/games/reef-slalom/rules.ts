// Reef slalom: All boats race at the same time. Rocks and sharks come from the front.
// Each boat has three planks, and each hit costs one. Without planks it is out. The boat that got furthest wins.
// The last boat must still get through the last piece of the reef and show the ship the way. If nobody is left, the ship must find the way alone.
// This file draws nothing and knows no network.
import type { Game } from '../../shared/game.ts';
import type { Placing } from '../../shared/protocol.ts';
import { ALONE, LINE_UP, PUSH_OFF } from './timing.ts';

export const SIGHT = 46;    // obstacles appear at this distance
export const BEHIND = -5;   // from here on they are out of the picture
const SHIP_SPEED = 13;
export const PLANKS = 3;    // so many hits a boat can take
const BOAT_R = .5, SIDE_SPEED = 10, SOFTNESS = 9, MAX_TIME = 90;
/** Alone in the reef there is nobody to beat. After this time the open sea comes. */
const SOLO_TIME = 45;
const SAFE = 1.3, BOUNCE = 11, THROWN_BACK = 9;   // after a hit: seconds without a new one, speed away from the rock and back
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const BACK = -1.2, FRONT = 7, AHEAD_SPEED = 7, LENGTH = 2.4;   // so far a boat can go back and forward, and a boat is longer than wide
const LAST_PIECE = 7, CLEAR = SIGHT + 16, OPEN_WATER = 8;   // seconds to the open sea for the last boat. The end is always further away than the picture shows.
/** The water between the rocks at the sides, as half its width. It is wider for more players, and from origin on it gets narrower. */
export interface Reef { wide: number; narrow: number; origin: number }
const NARROWS = 720;   // distance until the narrowest place, about one minute
export const reefFor = (players: number): Reef => { const wide = 7.4 + .42 * clamp(players - 3, 0, 7); return { wide, narrow: wide * .7, origin: 1e9 }; };
/** The boats can go so far to each side. distance: mark from the start */
export const edgeAt = (r: Reef, distance: number): number => { const k = clamp((distance - r.origin) / NARROWS, 0, 1); return r.wide + (r.narrow - r.wide) * k; };
export const WARM_UP = LINE_UP - PUSH_OFF;   // seconds until the boats are at racing speed

export interface Obstacle { id: number; kind: 'rock' | 'shark'; x: number; d: number; r: number; v: number }
/** x, v: place and speed to the right. d, f: place and speed forward. near: time when it last scraped past a rock or a shark. hit: time of the last hit. way: so far it got, from the start of the race */
export interface Boat { id: string; x: number; d: number; v: number; f: number; planks: number; out: number | null; near: number | null; hit: number | null; way: number }
/** The last piece of the reef. exit: so far away is the open sea. lost: seconds since the last boat crashed, or null while it is on its way. gaps: the way for the ship, [place forward, place to the right] of each gap between the rocks */
export interface LastPiece { exit: number; lost: number | null; gaps: [number, number][] }
export interface ReefWorld { time: number; distance: number; speed: number; boats: Boat[]; obstacles: Obstacle[]; last: LastPiece | null; reef: Reef }

interface InnerBoat extends Boat { steer: number; thrust: number }
/** So little water between a boat and a rock is close */
const CLOSE = .3;

export function random(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}


export class ReefSlalom implements Game<ReefWorld> {
  private boats: InnerBoat[] = [];
  private obs: Obstacle[] = [];
  private r = random(1);
  private practice = true;
  private warmUp = 0;    // seconds of practice
  private origin = 0;    // distance where the race began
  private time = 0;
  private distance = 0;
  private nextRow = 0;   // distance mark of the next row
  private gap = 0;       // centre of the safe gap
  private nextId = 0;
  private exit: number | null = null;     // distance mark where the reef ends
  private lostAt: number | null = null;   // time when the last boat crashed
  private safeUntil = 0;
  private gaps: [number, number][] = [];   // [distance mark, centre] of the gap in each row
  private reef = reefFor(3);
  finished = false;

  /** Half the width of the water, d in front of the row of boats */
  private edge(d = 0): number { return edgeAt(this.reef, this.distance + d); }

  /** Practice: The boats get up to speed on free water. Everybody can steer, nothing can go wrong. */
  /** extra: these boats have one more plank */
  start(players: string[], seed: number, extra: ReadonlySet<string> = new Set()): void {
    this.r = random(seed); this.practice = true; this.warmUp = 0; this.origin = 0;
    this.time = 0; this.distance = 0; this.nextRow = 0; this.gap = 0; this.nextId = 0; this.obs = []; this.finished = false; this.exit = this.lostAt = null; this.safeUntil = 0; this.gaps = [];
    const n = players.length; this.reef = reefFor(n); const spacing = Math.min(2.4, (this.reef.wide * 2 - 1.8) / Math.max(1, n - 1));
    this.boats = players.map((id, i) => ({
      id, x: (i - (n - 1) / 2) * spacing, d: i % 2 ? .9 : 0, v: 0, f: 0, steer: 0, thrust: 0, planks: PLANKS + (extra.has(id) ? 1 : 0), out: null, near: null, hit: null, way: 0,
    }));
  }

  /** The race begins. The first rocks are far away, so nobody sees a border. */
  begin(): void { if (!this.practice) return; this.practice = false; this.origin = this.distance; this.reef = { ...this.reef, origin: this.distance + CLEAR }; this.nextRow = this.distance + 52; }

  input(id: string, x: number, y = 0): void {
    const b = this.boats.find(q => q.id === id);
    if (b && Number.isFinite(x) && Number.isFinite(y)) { b.steer = clamp(x, -1, 1); b.thrust = clamp(y, -1, 1); }
  }

  /** Speed in units per second: slow at first, sporty after one minute. When all boats are broken, nothing moves until the ship is there. The ship is slower. */
  get speed(): number {
    const lost = this.lostAt === null ? null : this.time - this.lostAt, race = 9 + 13 * (1 - Math.exp(-this.time / 30));
    return this.practice ? 9 * Math.min(1, this.warmUp / WARM_UP) : lost === null ? race : lost < ALONE.sail ? race * Math.max(0, 1 - lost / 1.2) : SHIP_SPEED * Math.min(1, (lost - ALONE.sail) / 2);
  }

  step(dt: number): void {
    if (this.finished) return;
    dt = clamp(dt, 0, .05);
    if (this.practice) this.warmUp += dt; else this.time += dt;
    const ahead = this.speed * dt;
    this.distance += ahead;
    while (!this.practice && this.distance + SIGHT > this.nextRow && this.nextRow < (this.exit ?? Infinity)) this.spawnRow();
    for (const h of this.obs) {
      h.d -= ahead;
      if (h.kind === 'shark') { const e = this.edge(h.d); h.x += h.v * dt; if (Math.abs(h.x) > e) { h.x = clamp(h.x, -e, e); h.v = -Math.sign(h.x) * Math.abs(h.v); } }
    }
    const before = this.boats.map(b => b.d); this.obs = this.obs.filter(h => h.d > BEHIND);

    for (const b of this.boats) {
      if (b.out !== null) { b.d -= ahead * .55; continue; } b.way = this.distance - this.origin + b.d;
      b.v += (b.steer * SIDE_SPEED - b.v) * Math.min(1, dt * SOFTNESS);
      b.x += b.v * dt;
      const e = this.edge(b.d); if (Math.abs(b.x) > e) { b.x = clamp(b.x, -e, e); if (b.v * b.x > 0) b.v = 0; }
      b.f += (b.thrust * AHEAD_SPEED - b.f) * Math.min(1, dt * SOFTNESS);
      b.d += b.f * dt;
      if (b.d < BACK || b.d > FRONT) { b.d = clamp(b.d, BACK, FRONT); b.f = 0; }
    }
    this.pushApart();
    if (!this.practice) this.checkCrashes();
    this.boats.forEach((b, i) => { if (b.out === null && this.obs.some(h => h.d <= b.d && h.d + ahead > before[i]! && Math.abs(h.x - b.x) - h.r * .86 - BOAT_R * .72 < CLOSE)) b.near = this.time; });
  }

  /** Boats push each other away, so that they do not overlap. */
  private pushApart(): void {
    const L = this.boats.filter(b => b.out === null);
    for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) {
      const a = L[i]!, b = L[k]!, dx = b.x - a.x || (i % 2 ? .01 : -.01), dd = (b.d - a.d) / LENGTH, far = Math.hypot(dx, dd), overlap = (BOAT_R * 2 - far) / 2;
      if (overlap <= 0) continue;
      const sx = dx / far * overlap, sd = dd / far * overlap * LENGTH;
      const ea = this.edge(a.d), eb = this.edge(b.d); a.x = clamp(a.x - sx, -ea, ea); a.d = clamp(a.d - sd, BACK, FRONT);
      b.x = clamp(b.x + sx, -eb, eb); b.d = clamp(b.d + sd, BACK, FRONT);
    }
  }

  private checkCrashes(): void {
    const inRace = this.boats.filter(b => b.out === null), free = (b: InnerBoat, h: Obstacle) => Math.hypot(h.x - b.x, (h.d - b.d) * 1.1) - h.r * .86 - BOAT_R * .72;
    const hits = this.time < this.safeUntil ? [] : inRace.filter(b => b.hit === null || this.time - b.hit > SAFE).flatMap(b => { const h = this.obs.reduce<Obstacle | null>((a, q) => !a || free(b, q) < free(b, a) ? q : a, null); return h && free(b, h) < 0 ? [{ b, h, space: free(b, h) }] : []; });
    // The last boats lose their last plank at the same moment: The one with more space scrapes past. Somebody must show the way.
    if (this.boats.length > 1 && hits.length > 1 && hits.length === inRace.length && hits.every(q => q.b.planks === 1)) { hits.splice(hits.indexOf(hits.reduce((a, q) => q.space > a.space ? q : a)), 1); this.safeUntil = this.time + 1; }
    for (const { b, h } of hits) { b.planks--; b.hit = this.time; b.v = (b.x < h.x ? -1 : 1) * BOUNCE; b.f = -THROWN_BACK; }
    const crashed = hits.map(q => q.b).filter(b => b.planks <= 0); for (const b of crashed) b.out = this.time;
    const left = inRace.length - crashed.length;
    if (this.exit === null && (left === 0 || left === 1 && this.boats.length > 1 || this.time > (this.boats.length > 1 ? MAX_TIME : SOLO_TIME))) this.exit = Math.max(this.nextRow, this.distance + Math.max(CLEAR, this.speed * LAST_PIECE));
    if (this.exit === null) return;
    // Nobody is left: The ship must get through alone, and nobody wants to wait long for that.
    if (left === 0 && this.lostAt === null) { this.lostAt = this.time; this.exit = Math.min(this.exit, Math.max(this.nextRow, this.distance + CLEAR)); }
    if (this.distance < this.exit + OPEN_WATER) return;
    this.finished = true;
  }

  /** One row across the water. The gap moves only as far as a boat can go in that time. */
  private spawnRow(): void {
    const r = this.r, row = this.nextRow - this.origin, t = row / 12, hardness = clamp(t / 42, 0, 1);
    const spacing = 11 - 2.6 * hardness, timeUntil = spacing / this.speed;
    const reach = SIDE_SPEED * timeUntil * .55;
    const edge = edgeAt(this.reef, this.nextRow); this.gap = clamp(this.gap + (r() * 2 - 1) * reach, -edge + 1.4, edge - 1.4); this.gaps = [...this.gaps, [this.nextRow, this.gap] as [number, number]].slice(-14);
    const half = 2.9 - 1.25 * hardness, density = .32 + .56 * hardness, d = this.nextRow - this.distance;
    for (let x = -edge; x <= edge; ) {
      const g = .62 + r() * .62;
      if (Math.abs(x - this.gap) > half + g && r() < density) this.obs.push({ id: this.nextId++, kind: 'rock', x, d: d + (r() - .5) * 2.2, r: g, v: 0 });
      x += g * 2 + .5 + r() * 1.5;
    }
    if (row > 130 && r() < .30 + .35 * hardness) {
      const s = r() < .5 ? -1 : 1;
      this.obs.push({ id: this.nextId++, kind: 'shark', x: s * edge * r(), d: d + spacing / 2, r: .55, v: -s * (1.6 + 2 * r()) });
    }
    this.nextRow += spacing;
  }

  /** Simple helmsman for practice boats: looks for the most open lane ahead. On free water it goes forward, before rocks it falls back. */
  botSteering(id: string): { x: number; y: number } {
    const i = this.boats.findIndex(q => q.id === id), b = this.boats[i];
    if (!b || b.out !== null) return { x: 0, y: 0 };
    let best = b.x, score = -1e9; const edge = this.edge(b.d + 6);
    for (let x = -edge; x <= edge; x += .4) {
      let w = -Math.abs(x - b.x) * .22;
      for (const h of this.obs) {
        const ahead = h.d - b.d;
        if (ahead < -.8 || ahead > 20) continue;
        const hx = h.x + h.v * Math.max(0, ahead) / this.speed, free = Math.abs(hx - x) - h.r - BOAT_R;
        if (free < .45) w -= (.45 - free) * 14 / (1 + Math.max(0, ahead) * .22);
      }
      // It keeps some water between itself and the others, so that all names stay readable.
      for (const o of this.boats) if (o !== b && o.out === null && Math.abs(o.d - b.d) < 4) w -= Math.max(0, 1.9 - Math.abs(o.x - x)) * .45;
      if (w > score) { score = w; best = x; }
    }
    const near = Math.min(99, ...this.obs.filter(h => h.d > b.d && Math.abs(h.x - b.x) < h.r + 1.1).map(h => h.d - b.d));
    const place = near < 9 ? BACK : 1.8 + 2.2 * Math.sin(this.time * .5 + i * 2.4);
    return { x: clamp((best - b.x) * .9, -1, 1), y: clamp((place - b.d) * .6, -1, 1) };
  }

  /** Seconds since this boat crashed, or null */
  outSince(id: string): number | null { const b = this.boats.find(q => q.id === id); return b?.out == null ? null : this.time - b.out; }
  planks(id: string): number { return this.boats.find(q => q.id === id)?.planks ?? PLANKS; }
  /** So far this boat got, from the start of the race */
  way(id: string): number { return Math.round(this.boats.find(q => q.id === id)?.way ?? 0); }
  out(id: string): boolean { const b = this.boats.find(q => q.id === id); return !b || b.out !== null; }

  world(): ReefWorld {
    const z = (x: number) => Math.round(x * 1000) / 1000;
    return {
      time: z(this.time), reef: { wide: z(this.reef.wide), narrow: z(this.reef.narrow), origin: z(this.reef.origin) }, distance: z(this.distance), speed: z(this.speed),
      boats: this.boats.filter(b => b.d > BEHIND).map(b => ({ id: b.id, x: z(b.x), d: z(b.d), v: z(b.v), f: z(b.f), planks: b.planks, out: b.out, near: b.near === null ? null : z(b.near), hit: b.hit === null ? null : z(b.hit), way: z(b.way) })),
      last: this.exit === null ? null : { exit: z(this.exit - this.distance), lost: this.lostAt === null ? null : z(this.time - this.lostAt), gaps: this.lostAt === null ? [] : this.gaps.map(([d, x]) => [z(d - this.distance), z(x)]) },
      obstacles: this.obs.map(h => ({ ...h, x: z(h.x), d: z(h.d), r: z(h.r), v: z(h.v) })),
    };
  }

  /** The boat that got furthest is first. */
  ranking(): Placing[] {
    return [...this.boats].sort((a, b) => b.way - a.way).map((b, i) => ({ id: b.id, place: i + 1, way: Math.round(b.way), time: Math.round((b.out ?? this.time) * 10) / 10 }));
  }
}
