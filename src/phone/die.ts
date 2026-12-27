// The die on the phone. The phone is the cup: who shakes it moves the die in it, and the TV shows the same movement. Then the server throws, and both show the same way of the die.
import { BOXED, Die, FLAT, HALF, SIDES, between, isEnough, rollOf, turned, type Pose, type Roll, type Spot } from '../shared/dice.ts';
import { DOTS, OddsRow } from '../stage/odds.ts';
import { motion } from './motion.ts';
import { addKind, buzz, el, type Maker } from './panel.ts';

/** So many shakes are enough, and they take at least so many milliseconds. */
const SHAKES = 5, LEAST = 900;
/** Milliseconds between two messages about where the die is */
const SENDS = 55;
/** From the hand to the way that the server has calculated, in seconds */
const LEAVES = .22;
const STEP = 1 / 120, PULL: Spot = [0, -27, 0], TAU = Math.PI * 2;

// ---------------------------------------------------------------- The picture
/** The camera looks down at the floor. HIGH and LOW are the sine and the cosine of its angle. */
const HIGH = .86, LOW = .51, FAR = 10;
/** Where the light comes from. Each side has one of three tones. */
const LIGHT: Spot = [-.42, .82, .39], TONES = ['#a5895f', '#dcc79a', '#fbf0d6'] as const, INK = '#15111b';
/** The two edges of each side, seen from its middle */
const EDGES = SIDES.map(({ to: [x, y] }): [Spot, Spot] => x ? [[0, 1, 0], [0, 0, 1]] : y ? [[1, 0, 0], [0, 0, 1]] : [[1, 0, 0], [0, 1, 0]]);
const circle = (n: number) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU), Math.sin(i / n * TAU)] as const), CIRCLE = circle(16), RING = circle(48);
class Tray {
  readonly e = el<HTMLCanvasElement>('canvas', 'tray'); private g = this.e.getContext('2d')!; private to: Spot = [0, 0, 0]; private size = 1;
  /** A place in the room as a place in the picture */
  private see([x, y, z]: Spot): [number, number] { const a = x - this.to[0], b = y - this.to[1], c = z - this.to[2], k = this.size * FAR / (FAR - b * HIGH - c * LOW); return [this.e.width / 2 + a * k, this.e.height / 2 - (b * LOW - c * HIGH) * k]; }
  private area(P: readonly Spot[]): void { const { g } = this; g.beginPath(); for (const q of P) g.lineTo(...this.see(q)); g.closePath(); }
  /** to: the camera looks here. glow: the colour of the ring around the die, when it lies */
  draw({ p, q }: Pose, to: Spot, wide: number, glow: string | null, k: number): void {
    const { g, e } = this, d = Math.min(2, devicePixelRatio), w = Math.round(e.clientWidth * d), h = Math.round(e.clientHeight * d); if (!w || !h) return; if (e.width !== w || e.height !== h) { e.width = w; e.height = h; } this.to = to; this.size = Math.min(w, h) / wide; const u = this.size; g.lineJoin = 'round'; g.fillStyle = '#2a2236'; g.fillRect(0, 0, w, h);
    // The floor of the cave: slabs of stone, each row a little farther to the side
    const S = 2.3, x0 = Math.floor((to[0] - 5) / S), z0 = Math.floor((to[2] - 5) / S); g.lineWidth = u * .05; g.strokeStyle = '#191322'; for (let j = z0; j < z0 + 6; j++) for (let i = x0; i < x0 + 7; i++) { const x = (i + (j & 1) * .5) * S, z = j * S, t = (i * 7 + j * 13 & 15) / 15; this.area([[x, 0, z], [x + S, 0, z], [x + S, 0, z + S], [x, 0, z + S]]); g.fillStyle = `rgb(${62 + t * 14},${53 + t * 12},${76 + t * 14})`; g.fill(); g.stroke(); }
    if (glow) { this.area(RING.map(([a, b]): Spot => [p[0] + a * 1.45, 0, p[2] + b * 1.45])); g.globalAlpha = k * .35; g.fillStyle = glow; g.fill(); g.globalAlpha = k; g.strokeStyle = glow; g.lineWidth = u * .11; g.stroke(); g.globalAlpha = 1; }
    const corners = [-1, 1].flatMap(a => [-1, 1].flatMap(b => [-1, 1].map((c): Spot => { const r = turned(q, [a * HALF, b * HALF, c * HALF]); return [p[0] + r[0], Math.max(0, p[1] + r[1]), p[2] + r[2]]; }))); this.area(hull(corners.map(([a, b, c]) => [a + b * .38, c - b * .16] as const)).map(([a, c]): Spot => [a, 0, c])); g.fillStyle = 'rgba(12,8,22,.55)'; g.fill();
    // Only the sides that look at the camera. They never cover each other.
    const eye: Spot = [to[0] - p[0], to[1] + FAR * HIGH - p[1], to[2] + FAR * LOW - p[2]], seen = SIDES.map((s, i) => ({ s, i, n: turned(q, s.to) })).filter(({ n }) => n[0] * eye[0] + n[1] * eye[1] + n[2] * eye[2] > HALF * 1.001);
    const at = (n: Spot, a: Spot, b: Spot, x: number, y: number): Spot => [p[0] + (n[0] + a[0] * x + b[0] * y) * HALF, p[1] + (n[1] + a[1] * x + b[1] * y) * HALF, p[2] + (n[2] + a[2] * x + b[2] * y) * HALF], sides = seen.map(({ s, i, n }) => ({ n: s.n, to: n, a: turned(q, EDGES[i]![0]), b: turned(q, EDGES[i]![1]) }));
    g.strokeStyle = INK; g.lineWidth = u * .2; for (const f of sides) { this.area([at(f.to, f.a, f.b, -.93, -.93), at(f.to, f.a, f.b, .93, -.93), at(f.to, f.a, f.b, .93, .93), at(f.to, f.a, f.b, -.93, .93)]); g.stroke(); }
    for (const f of sides) {
      const l = f.to[0] * LIGHT[0] + f.to[1] * LIGHT[1] + f.to[2] * LIGHT[2]; this.area([at(f.to, f.a, f.b, -.93, -.93), at(f.to, f.a, f.b, .93, -.93), at(f.to, f.a, f.b, .93, .93), at(f.to, f.a, f.b, -.93, .93)]); g.fillStyle = TONES[l > .55 ? 2 : l > .1 ? 1 : 0]!; g.fill(); g.lineWidth = u * .035; g.stroke();
      const r = f.n === 1 ? .29 : .19; g.fillStyle = f.n === 1 ? '#c8402e' : '#1b1836'; for (const [x, y] of DOTS[f.n]!) { this.area(CIRCLE.map(([c, s]) => at(f.to, f.a, f.b, x * .52 + c * r, y * .52 + s * r))); g.fill(); }
    }
  }
}
/** The outline of some points on the floor */
function hull(P: (readonly [number, number])[]): (readonly [number, number])[] {
  const L = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (Q: typeof L) => { const H: typeof L = []; for (const c of Q) { for (; H.length > 1;) { const a = H[H.length - 2]!, b = H[H.length - 1]!; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break; H.pop(); } H.push(c); } return H.slice(0, -1); }; return [...half(L), ...half([...L].reverse())];
}

// ---------------------------------------------------------------- The panel
const shake: Maker<'shake'> = (box, send, first) => {
  let p = first, n = 0, began = 0, sentAt = -1e9, streamed = 0, hopped = performance.now(), last = performance.now(), rest = 0, frame = 0, most = 0; const row = new OddsRow(), tray = new Tray(), word = el('p', 'paper say'), die = new Die([0, HALF, 0], FLAT); box.append(row.e, tray.e, word); let pull: Spot = [0, 0, 0], pulled = 0;
  /** A throw: its way, when it has started here, and where the die was then */
  let flies: { roll: Roll; seed: number; at: number; from: Pose; t: number } | null = null, look: Spot = [0, 1.1, 0], wide = 4.5, lies = 0; const now = (): Pose => ({ p: [...die.p], q: die.q });
  const tell = (power?: number) => send([...die.p, ...die.q, ...(power === undefined ? [] : [power])].map(v => Math.round(v * 1e3) / 1e3));
  const once = () => { const t = performance.now(); if (p.roll) return; n++; began ||= t; hopped = t; buzz(22); };
  motion.onStroke = once; motion.onMove = a => { const l = Math.hypot(...a), k = Math.min(3.4, 110 / Math.max(1, l)); most = Math.max(most * .99, l); pull = [-a[0] * k, -a[2] * k, a[1] * k]; pulled = performance.now(); };
  // Without a sensor the finger pushes the die.
  let finger: { x: number; y: number } | null = null, went = 0; const c = tray.e; c.onpointerdown = e => { c.setPointerCapture(e.pointerId); finger = { x: e.clientX, y: e.clientY }; }; c.onpointerup = c.onpointercancel = () => { finger = null; };
  c.onpointermove = e => { if (!finger || p.roll) return; const k = 4.5 / c.clientWidth, x = (e.clientX - finger.x) * k, y = (e.clientY - finger.y) * k; finger = { x: e.clientX, y: e.clientY }; die.v = [cap(die.v[0] + x * 7), cap(die.v[1] + Math.hypot(x, y) * 3), cap(die.v[2] + y * 7)]; die.w = [cap(die.w[0] + y * 6), die.w[1], cap(die.w[2] - x * 6)]; went += Math.hypot(x, y); if (went > 1.5) { went = 0; most = Math.max(most, 14); once(); } };
  const picture = (t: number) => {
    frame = requestAnimationFrame(picture); const dt = Math.min(.05, Math.max(0, (t - last) / 1000)); last = Math.max(last, t); const soft = (k: number) => 1 - Math.exp(-dt * k); let pose: Pose;
    if (flies) {
      const s = (performance.now() - flies.at) / 1000, k = Math.min(1, s / LEAVES), way = flies.roll.at(s), f = flies.from; pose = k < 1 ? { p: way.p.map((v, i) => f.p[i]! + (v - f.p[i]!) * k) as unknown as Spot, q: between(f.q, way.q, k) } : way; for (const h of flies.roll.hits) if (h.t > flies.t && h.t <= s) buzz(8 + Math.round(h.v * 34)); flies.t = Math.max(flies.t, s);
      const close = p.odds.hit !== undefined, K = soft(9), to: Spot = [pose.p[0], Math.max(.55, pose.p[1] * .8), pose.p[2]]; look = look.map((v, i) => v + (to[i]! - v) * K) as unknown as Spot; wide += ((close ? 3.7 : 4.8) - wide) * soft(4); lies = close ? Math.min(1, lies + dt * 4) : 0;
    } else {
      if (n >= SHAKES && t - began >= LEAST && t - sentAt > 1500) { sentAt = t; tell(Math.min(1, .25 + most / 40)); buzz([40, 40, 90]); }
      // It hops now and then, until somebody shakes.
      if (t - hopped > 1700 && t - sentAt > 1500) { hopped = t; die.v[1] += 7; die.w = [die.w[0] + 3, die.w[1] + 2, die.w[2] - 5]; }
      const u = Math.max(0, 1 - (performance.now() - pulled) / 90), g: Spot = [pull[0] * u, PULL[1] + pull[1] * u, pull[2] * u]; let hard = 0; for (rest += dt; rest >= STEP; rest -= STEP) hard = Math.max(hard, die.step(STEP, g, BOXED)); if (hard > 5 && n) buzz(6); pose = now(); if (t - streamed > SENDS && die.energy > .05) { streamed = t; tell(); }
    }
    tray.draw(pose, look, wide, lies ? isEnough(p.odds.hit!, p.odds.sides) ? '#7fc48e' : '#ef5a3c' : null, lies);
  };
  frame = requestAnimationFrame(picture);
  return { update(q) {
    p = q; row.show(q.odds); word.textContent = motion.shakes ? 'Kräftig schütteln!' : 'Wisch über den Würfel, hin und her!'; word.style.visibility = q.roll ? 'hidden' : ''; if (!q.roll) return;
    // The server says how long ago it has thrown. After a break the phone may be somewhere else.
    const at = performance.now() - (q.since ?? 0) * 1000; if (!flies || flies.seed !== q.roll.seed) flies = { roll: rollOf(q.roll), seed: q.roll.seed, at, from: now(), t: q.since ?? 0 }; else if (Math.abs(flies.at - at) > 350) { flies.at = at; flies.t = q.since ?? 0; }
  }, end: () => { cancelAnimationFrame(frame); motion.onStroke = motion.onMove = null; } };
};
const cap = (v: number): number => Math.max(-14, Math.min(14, v));
addKind('shake', shake);
