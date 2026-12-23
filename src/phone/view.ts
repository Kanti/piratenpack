// The paper picture on the phone: the same sea, the same boat and the same pirate as on the TV, but flat. Thus each phone can draw it.
import { COLORS } from '../shared/protocol.ts';
import { pictureDone, work } from './load.ts';
import { chinOf, forgetParts, lookName } from '../stage/crew.ts';
import { artistOf, blinkAt, hardEdge, parrotDrawing, parrotState, pirateDrawing, talkerDrawing, type Artist, type Order, type Pose } from '../stage/cutout.ts';
import { secondThread, type Ask } from '../stage/second-thread.ts';
import { boards, barrel, lampLight, lantern, mug, nightWindow, shelf } from '../stage/inn.ts';
import { Pace } from '../stage/pace.ts';
import { Oars } from '../games/reef-slalom/oars.ts';
import { TAU, form, lerp, mix, reseed, rr, sat, setScale, sheet, sp, useStyle, type G2, type Point, type Sheet } from '../stage/paintbox.js';

/** home: the ship at sea. counter: Berta in her tavern. wardrobe: the own pirate, big. inn: the own pirate waits in the tavern. quay: at the harbour at night. plank: the same with a plank in the hands. market: at the harbour by day. start: Krakeel on the rail. deck: the own pirate at the rail. boat: in the own boat. wreck: in the water. */
export type Place = 'home' | 'counter' | 'wardrobe' | 'inn' | 'quay' | 'plank' | 'market' | 'bench' | 'start' | 'deck' | 'boat' | 'wreck';
/** The paper of the picture by day and by night. sky: rings from the middle to the outside, clouds: from the back to the front */
const DAY = { sky: ['#fbf0d6', '#e6ead2', '#c4e2d6', '#9ccfca', '#7cbcc4'], sea: ['#9ccfca', '#5a94b4', '#3f82a8', '#28508a', '#1c2f5c'], crest: '#fbf0d6', clouds: ['#5a94b4', '#9ccfca', '#e6ead2', '#c4e2d6'] };
const NIGHT: typeof DAY = { sky: ['#c4e2d6', '#7cbcc4', '#3f82a8', '#28508a', '#1c2f5c'], sea: ['#7cbcc4', '#3f82a8', '#28508a', '#1c2f5c', '#16264e'], crest: '#c4e2d6', clouds: ['#28508a', '#3f82a8', '#7cbcc4', '#3f82a8'] };
const CREAM = '#fbf0d6';
const PLANKS_LEFT = 3, GREEN = '#1f7f78', TRIM = '#f0c869', PLANKS = ['#a8704a', '#b98258'], ROWS = 10, PERIOD = 230;

const flat = (g: G2, P: readonly Point[], c: string) => form(g, sp(P), { raw: 1, c: [c, c, c] });
const picture = (w: number, h: number, ox: number, oy: number, k: number, fn: (g: G2) => void): Sheet => { const [c, g] = sheet(w, h, k); g.translate(ox, oy); fn(g); c.ox = ox; c.oy = oy; return c; };
const put = (g: G2, c: Sheet) => g.drawImage(c, -c.ox, -c.oy, c.w, c.h);

/** The size of a figure in drawing points, and where it stands */
const SIZE = { pirate: [330, 330, 165, 312], berta: [330, 330, 165, 312], parrot: [400, 430, 200, 380] } as const;
/**
 * A figure. A second thread paints each drawing once, and until it is ready another one shows. So the picture never stops.
 * Only a browser without that thread paints here, and then only what it needs.
 */
class Drawings {
  static ask: Ask | null = null;
  static open(): void { Drawings.ask = secondThread(() => { Drawings.ask = null; }); }
  private ready: (CanvasImageSource | undefined)[] = []; private artist: Artist | null = null; private stop: (() => void) | null; private last = -1;
  constructor(private size: typeof SIZE[keyof typeof SIZE], private order: Order) { this.stop = Drawings.ask?.({ ...order, flat: true }, (n, bitmap) => { this.ready[n] = bitmap; }) ?? null; }
  /** Something can be shown. */
  get painted(): boolean { return !this.waits || this.ready.some(m => m); }
  private get waits(): boolean { return !!this.stop && !!Drawings.ask; }
  private paint(n: number): CanvasImageSource {
    setScale(this.order.scale ?? 1); const { cut, setUp } = this.artist ??= artistOf({ ...this.order, flat: true }); setUp(n); cut.redraw(); const c = document.createElement('canvas'); c.width = cut.canvas.width; c.height = cut.canvas.height; c.getContext('2d')!.putImageData(hardEdge(cut.canvas), 0, 0); return this.ready[n] = c;
  }
  put(g: G2, n: number): void {
    if (this.ready[n]) this.last = n; else if (!this.waits) { this.paint(n); this.last = n; } const c = this.ready[this.last] ?? this.ready.find(m => m), [w, h, ax, ay] = this.size; if (c) g.drawImage(c, -ax, -ay, w, h);
  }
  dispose(): void { this.stop?.(); for (const m of this.ready) if (typeof ImageBitmap !== 'undefined' && m instanceof ImageBitmap) m.close(); this.ready = []; }
}
/** The drawings of a pirate that the phone uses, the first ones first. Its breath and its strokes at the oars are smooth movements of one drawing, so the phone needs fewer than the TV. */
const POSES = [4, 10, 11, 12, 13, 9, 1, 7, 16, 23, 24, 25, 26, 22, 20, 18, 15, 17, 19, 21];

interface Boat { bow: Sheet; stern: Sheet; plank: Sheet; oar: Sheet; ribbon: Sheet; planks: Sheet[]; seed: number }
function buildBoat(color: number, name: string, k: number): Boat {
  const c = COLORS[color] ?? COLORS[0];
  const wood = (g: G2, y: number, h: number, w: number) => { for (let i = 0; i < 4; i++) flat(g, [[-w, y + i * h, 1], [w, y + i * h, 1], [w, y + (i + 1) * h + 2, 1], [-w, y + (i + 1) * h + 2, 1]], PLANKS[i % 2]!); };
  return {
    seed: color + 1,
    bow: picture(260, 210, 130, 196, k, g => {
      reseed(color + 5); const rim = [[-96, 6, 1], [-100, -60], [-78, -128], [-34, -170], [0, -184, 1], [34, -170], [78, -128], [100, -60], [96, 6, 1]], inside = rim.map(q => [q[0]! * .86, (q[1]! + 4) * .92, ...(q[2] ? [1] : [])]);
      flat(g, rim, '#f3cda6'); form(g, sp(inside), { raw: 1, c: [c, c, c] }); const deep = inside.map(q => [q[0]! * .84, q[1]! * .84 + 6, ...(q[2] ? [1] : [])]); g.save(); g.beginPath(); sp(deep).forEach((q, i) => i ? g.lineTo(q[0]!, q[1]!) : g.moveTo(q[0]!, q[1]!)); g.clip(); wood(g, -160, 44, 100); g.fillStyle = 'rgba(27,24,54,.34)'; g.fillRect(-130, -200, 260, 220); g.restore();
    }),
    stern: picture(260, 150, 130, 96, k, g => {
      flat(g, [[-100, -74, 1], [0, -86], [100, -74, 1], [84, 6], [60, 44, 1], [-60, 44, 1], [-84, 6]], c);
      flat(g, [[-108, -88, 1], [0, -100], [108, -88, 1], [106, -72, 1], [0, -84], [-106, -72, 1]], '#f3cda6');
    }),
    plank: picture(150, 40, 75, 20, k, g => { reseed(color + 21); flat(g, [[-66, -10, 1], [67, -11, 1], [65, 10, 1], [-68, 11, 1]], '#dcae80'); g.fillStyle = 'rgba(27,24,54,.5)'; for (const x of [-56, 55]) g.fillRect(x, -2, 5, 5); }),
    oar: picture(200, 60, 12, 30, k, g => { flat(g, [[-8, -5, 1], [130, -4, 1], [130, 4, 1], [-8, 5, 1]], '#dcae80'); flat(g, [[122, -4, 1], [136, -15], [180, -13, 1], [180, 13, 1], [136, 15], [122, 4, 1]], '#f3cda6'); }),
    ribbon: picture(270, 80, 135, 40, k, g => {
      g.font = '400 34px "Londrina Solid"'; const t = g.measureText(name).width, size = Math.min(34, 34 * 190 / Math.max(1, t)), x = Math.max(44, t * size / 34 / 2 + 24), y = 27;
      flat(g, [[-x, -y, 1], [x, -y, 1], [x - 12, 0, 1], [x, y, 1], [-x, y, 1], [-x + 12, 0, 1]], c); flat(g, [[-x + 14, -y + 6, 1], [x - 14, -y + 6, 1], [x - 14, y - 6, 1], [-x + 14, y - 6, 1]], CREAM);
      g.fillStyle = '#1b1836'; g.font = `400 ${size}px "Londrina Solid"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 0, 2);
    }),
    planks: [0, 1, 2, 3].map(i => picture(130, 50, 65, 25, k, g => { reseed(i + 4); flat(g, [[-54, -11, 1], [40, -13, 1], [54, -4, 1], [46, 12, 1], [-48, 13, 1], [-56, 2, 1]], i % 2 ? c : PLANKS[i >> 1]!); })),
  };
}

/** The own pirate in these clothes */
const buildPirate = (look: string, seed: number, k: number): Drawings => new Drawings(SIZE.pirate, { look, i: seed, k, scale: k / 1.1, only: POSES });

/** The face of somebody in the crew, for a button. The other thread paints it, so it can come a moment later. */
const known = new Map<string, HTMLCanvasElement>();
export function faceOf(color: number, outfit: string): HTMLCanvasElement {
  const look = lookName(color, outfit), old = known.get(look), c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = 176; c.height = 168; c.className = 'face'; if (old) { g.drawImage(old, 0, 0); return c; }
  const drawings = new Drawings(SIZE.pirate, { look, i: color + 1, k: 1, scale: 1 / 1.1, only: [4] }), k = c.width / 176, from = performance.now(), put = () => {
    if (!drawings.painted && performance.now() - from < 9000) { setTimeout(put, 60); return; } g.setTransform(k, 0, 0, k, c.width / 2, c.height + (chinOf(look) * 100 - 6) * k); drawings.put(g, 4); drawings.dispose(); if (known.size > 24) known.clear(); known.set(look, c);
  }; put(); return c;
}

interface Strip { c: HTMLCanvasElement; y: number; s: number; j: number }
interface Sea { back: HTMLCanvasElement; rows: Strip[] }
export class PhoneView {
  private g: G2; private W = 0; private H = 0; private k = 1; private u = 1; private seas: { day: Sea | null; night: Sea | null } = { day: null, night: null }; private back!: HTMLCanvasElement; private rows: Strip[] = []; private rail: HTMLCanvasElement | null = null;
  private night: boolean | null = null; private plan: Iterator<unknown> | null = null; private planned = 0; private wharf: HTMLCanvasElement | null = null; private bench: HTMLCanvasElement | null = null; private plank: Sheet | null = null; private name = '';
  private room: HTMLCanvasElement | null = null; private counter!: HTMLCanvasElement; private mug: Sheet | null = null; private pirate: Drawings | null = null; private next: Drawings | null = null; private look = ''; private changed = -9; private berta: Drawings | null = null;
  private boat: Boat | null = null; private who = ''; private since = 0; private cheers = false; private slide = 0; private x = 0; private y = 0; private toX = 0; private toY = 0; private last = 0;
  private bird: Drawings | null = null; private ship = new Image();

  constructor(private view: HTMLCanvasElement, private place: Place) {
    this.g = view.getContext('2d', { alpha: false })!; useStyle(1); if (place !== 'home') Drawings.open(); this.resize(); if (place === 'home') this.ship.src = '/ship.webp'; let timer = 0; addEventListener('resize', () => { clearTimeout(timer); timer = window.setTimeout(() => this.resize(), 120); });
    // Each picture of the screen, but only every second one when it shows 120 or more in a second. That saves battery.
    const loop = (now: number) => { requestAnimationFrame(loop); const ms = now - this.last; if (ms < 10) return; this.last = now; if (view.clientWidth && this.pace.frame(ms / 1000, this.place !== 'boat', null)) this.sharpen(); if (view.offsetParent !== null || view.clientWidth) { work(() => this.draw(now / 1000, Math.min(.1, ms / 1000))); pictureDone(); } }; requestAnimationFrame(loop);
  }

  /** The own look. The same call again changes nothing. */
  player(color: number, name: string): void {
    const who = `${color} ${name}`; if (this.who === who) return; this.who = who; this.name = name; this.plank = null;
    void document.fonts.load('34px "Londrina Solid"').catch(() => []).then(() => { if (this.who === who) this.boat = buildBoat(color, name, this.k * Math.min(1.25, this.u)); });
  }
  /** The clothes of the own pirate. The old ones stay until the new ones are ready, and then it hops. */
  wear(color: number, outfit: string): void {
    const look = lookName(color, outfit); if (look === this.look) return; if (this.look) forgetParts(this.look); this.look = look; this.next?.dispose(); this.next = buildPirate(look, color + 1, this.k * Math.min(1.25, this.u));
  }
  /** Paints the own pirate down to the belt, like on the wanted poster. */
  portrait(c: HTMLCanvasElement): void {
    const g = c.getContext('2d')!, t = this.last / 1000, k = c.width / 212; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, k, c.width / 2, c.height + (chinOf(this.look) * 100 - 23) * k); (this.next?.painted ? this.next : this.pirate)?.put(g, pirateDrawing(t, 0, {}) === 9 ? 9 : 4);
  }
  /** The face of the pirate. The server knows how it feels. */
  mood = 'calm'; private oars = new Oars();
  /** So many planks are left at the stern */
  set planks(n: number) { if (n < this.left) this.hitAt = this.last / 1000; else if (n > this.left) this.most = Math.max(PLANKS_LEFT, n); this.left = n; }
  private left = PLANKS_LEFT; private most = PLANKS_LEFT; private hitAt = -9;
  show(place: Place, cheers = false): void { if (place !== this.place) { this.place = place; this.since = this.last / 1000; } this.cheers = cheers; }
  /** x: -1 is left, 1 is right. y: 1 is forward. */
  steer(x: number, y: number): void { this.toX = x; this.toY = y; }

  private get wide(): boolean { return this.W > this.H * 1.15; }
  /** A weak phone gets fewer pixels, so the picture stays smooth. */
  private pace = new Pace({ q: 1, limit: 1 }, null); private sharp = 1;
  private sharpen(): void { this.sharp = this.k * Math.max(.5, this.pace.quality); this.view.width = Math.round(this.W * this.sharp); this.view.height = Math.round(this.H * this.sharp); }
  /** Lines of the picture in real pixels */
  get lines(): number { return this.view.height; }
  private get size(): number { return this.k * Math.min(1.25, this.u); }
  private resize(): void {
    const old = this.size, W = this.W = this.view.clientWidth || innerWidth, H = this.H = this.view.clientHeight || innerHeight, k = this.k = Math.min(2, devicePixelRatio || 1); this.sharpen(); if (!W || !H) return;
    this.u = this.wide ? Math.min(W * .5 / 330, H / 380) : Math.min(W / 330, H / 620); this.seas = { day: null, night: null }; this.night = this.plan = this.rail = this.room = this.wharf = this.bench = this.plank = this.mug = null; if (this.size === old) return;
    // The figures and the boat too, but only when they have another size now
    for (const d of [this.berta, this.bird, this.next, this.pirate]) d?.dispose(); this.berta = this.bird = this.next = this.pirate = null; this.who = this.look = ''; this.boat = null; this.onResize();
  }
  /** The rail of the ship, for the time before the game */
  private buildRail(): HTMLCanvasElement {
    const { W, H, k, u } = this, h = H * (this.wide ? .30 : .27), [c, g] = this.canvas(W, h); setScale(k); const bar = (y: number, t: number, col: string) => flat(g, [[-20, y, 1], [W + 20, y, 1], [W + 20, y + t, 1], [-20, y + t, 1]], col); reseed(9);
    bar(22 * u, h, GREEN); for (let i = 0, y = 78 * u; y < h + 20; i++, y += 30 * u) { bar(y, 32 * u, PLANKS[i % 2]!); g.fillStyle = 'rgba(27,24,54,.22)'; for (let x = (i % 3) * 57 * u + 30 * u; x < W; x += 170 * u) g.fillRect(x, y + 1, 2, 30 * u); } bar(66 * u, 13 * u, TRIM); bar(6 * u, 20 * u, '#dcae80'); return this.rail = c;
  }
  private canvas(w: number, h: number): readonly [HTMLCanvasElement, G2] { const { k } = this, c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const g = c.getContext('2d')!; g.scale(k, k); return [c, g]; }
  /** Sky and sea, by day or by night. One canvas in each step */
  private *paintSea(night: boolean): Generator<undefined, Sea> {
    const { W, H, k, u } = this, canvas = (w: number, h: number) => this.canvas(w, h), { sky: SKY, sea: SEA, crest: CREST, clouds } = night ? NIGHT : DAY, rows: Strip[] = [];
    // Sky: rings of paper around the sun, and two clouds
    const hy = H * (this.wide ? .38 : .40), [back, b] = canvas(W, hy + 40); b.fillStyle = SKY[4]!; b.fillRect(0, 0, W, hy + 40); reseed(3); const R = Math.max(W, hy) * .92;
    const paper = (P: number[][], c: string) => { b.save(); b.shadowColor = 'rgba(8,8,34,.30)'; b.shadowBlur = 12 * k; b.shadowOffsetX = -3 * k; b.shadowOffsetY = 5 * k; b.fillStyle = c; b.beginPath(); P.forEach((q, i) => i ? b.lineTo(q[0]!, q[1]!) : b.moveTo(q[0]!, q[1]!)); b.fill(); b.restore(); };
    for (let i = 3; i >= 0; i--) { const r = R * (.22 + i * .2); paper(sp(Array.from({ length: 11 }, (_, n) => { const a = n / 11 * TAU; return [W * .6 + Math.cos(a) * r * rr(.93, 1.05), hy * .5 + Math.sin(a) * r * rr(.93, 1.05)]; })), SKY[i]!); }
    if (night) { const x = W * .6, y = hy * .5, r = R * .13; paper(sp(Array.from({ length: 16 }, (_, n) => [x + Math.cos(n / 16 * TAU) * r, y + Math.sin(n / 16 * TAU) * r])), '#ffe9a8'); b.fillStyle = '#f2c766'; for (const [a, c, q] of [[-.35, -.3, .22], [.3, .25, .3], [.42, -.42, .14]] as const) { b.beginPath(); b.ellipse(x + a * r, y + c * r, q * r, q * r * .9, .2, 0, TAU); b.fill(); } b.fillStyle = CREAM; for (let i = 0; i < 34; i++) { const X = rr(0, W), Y = rr(0, hy * .9); if (Math.hypot(X - x, Y - y) > R * .5) { b.beginPath(); b.arc(X, Y, rr(1, 2.4), 0, TAU); b.fill(); } } }
    for (const [x, y, s, c] of [[.92, .60, 1.0, clouds[0]!], [.06, .80, 1.1, clouds[1]!], [.76, .98, 1.25, clouds[2]!], [.22, 1.02, .9, clouds[3]!]] as const) {
      const w = Math.min(150 * u, W * .3) * s, X = W * x, Y = hy * y; b.save(); b.shadowColor = 'rgba(8,8,34,.30)'; b.shadowBlur = 12 * k; b.shadowOffsetX = -3 * k; b.shadowOffsetY = 4 * k; b.fillStyle = c; b.beginPath();
      for (const [dx, q] of [[-.72, .24], [-.38, .38], [.06, .50], [.46, .34], [.78, .20]] as const) { b.moveTo(X + (dx + q) * w, Y - q * w * .5); b.arc(X + dx * w, Y - q * w * .5, q * w * rr(.92, 1.06), 0, TAU); } b.rect(X - w * .78, Y - w * .16, w * 1.6, w * .18); b.fill(); b.restore();
    }
    // Sea: strips with a light edge, small and near together at the horizon
    for (let j = 0; j < ROWS; j++) {
      yield;
      const q = j / (ROWS - 1), s = u * lerp(.34, 1.25, q ** 1.3), top = hy + (H * 1.03 - hy) * (.02 + .86 * q ** 1.55), next = hy + (H * 1.03 - hy) * (.02 + .86 * Math.min(1.2, (j + 1) / (ROWS - 1)) ** 1.55), w = W + PERIOD * s + 4, h = next - top + 60 * s, [c, g] = canvas(w, h), at = Math.min(3.99, .3 + q * 3.4), low = mix(SEA[Math.floor(at)]!, SEA[Math.floor(at) + 1]!, at % 1);
      const wave = (dy: number) => { g.beginPath(); g.moveTo(-4, h + 9); for (let x = -4; x <= w + 4; x += 4) { const f = (((x / s / PERIOD) + j * .37) % 1 + 1) % 1; g.lineTo(x, 26 * s + dy - 9 * s * (1 - Math.cos(Math.pow(f, 1.6) * TAU))); } g.lineTo(w + 4, h + 9); g.fill(); };
      g.save(); g.shadowColor = 'rgba(8,8,34,.38)'; g.shadowBlur = 9 * s * k; g.shadowOffsetY = -2 * s * k; g.fillStyle = mix(low, CREST, .55); wave(0); g.restore(); g.fillStyle = low; wave(Math.max(1.6, 5 * s)); rows.push({ c, y: top - 26 * s, s, j });
    }
    return { back, rows };
  }
  private sea(night: boolean): Sea {
    const key = night ? 'night' : 'day'; if (!this.seas[key]) { const G = this.paintSea(night); for (;;) { const r = G.next(); if (r.done) { this.seas[key] = r.value; break; } } } return this.seas[key]!;
  }
  /** Paints what the next places need, one small part after the other, while the player looks at something else. */
  private *paintAhead(): Generator<undefined, void> {
    this.seas.night ??= yield* this.paintSea(true); yield; this.wharf ??= this.buildWharf(); yield; this.bench ??= this.buildBench(); yield; this.seas.day ??= yield* this.paintSea(false); yield; this.rail ??= this.buildRail();
  }
  /** The page calls player() again, because the drawings have another size now. */
  onResize: () => void = () => { };

  // ---------------------------------------------------------------- In the tavern
  /** Height of the floor in the room, and the middle of the free space */
  private get stand(): readonly [number, number] { return [this.W * (this.wide ? .27 : .5), this.wide ? this.H * .90 : Math.min(this.H * .62, this.H - 264)]; }
  private buildRoom(): HTMLCanvasElement {
    const { W, H, k, u } = this, make = (h: number) => { const c = document.createElement('canvas'); c.width = Math.ceil(W * k); c.height = Math.ceil(h * k); const g = c.getContext('2d')!; g.scale(k, k); return [c, g] as const; }, [cx, fy] = this.stand, wall = fy - 34 * u;
    setScale(k); const [c, g] = make(H); boards(g, 0, 0, W, wall, 62 * u); lampLight(g, cx, wall * .44, Math.max(W * .62, wall * .60), k); const at = (x: number, y: number, s: number, fn: () => void) => { g.save(); g.translate(x, y); g.scale(s, s); fn(); g.restore(); }, side = this.wide ? .20 : .36;
    at(cx - W * side, wall * .30, u * .72, () => nightWindow(g, 0, 0, 104, 130)); at(cx + W * side - 84 * u, wall * .34, u * .82, () => shelf(g, 0, 0, 190, 4)); at(cx + W * side - 84 * u, wall * .60, u * .82, () => shelf(g, 0, 0, 190, 9));
    reseed(4); for (let y = wall, i = 0; y < H + 10; i++) { const h = (26 + i * 9) * u, col = PLANKS[i % 2]!; flat(g, [[-20, y, 1], [W + 20, y, 1], [W + 20, y + h + 2, 1], [-20, y + h + 2, 1]], mix(col, '#4a2648', .42 + i * .05)); g.fillStyle = 'rgba(27,24,54,.30)'; g.fillRect(-20, y, W + 40, 2.5); for (let x = (i * 97 % 160) * u; x < W; x += 210 * u) g.fillRect(x, y, 2.5, h); y += h; }
    at(cx - W * side - 8 * u, fy + 26 * u, u * 1.05, () => barrel(g, 0, 0, 92, 112)); at(cx, 0, u * .8, () => lantern(g, 0, -10, Math.max(14, wall * .05 / u)));
    // The counter hides the lower part of everybody behind it.
    { const h = H * (this.wide ? .30 : .27), [d, b] = make(h); setScale(k); reseed(8); const bar = (y: number, t: number, col: string) => flat(b, [[-20, y, 1], [W + 20, y, 1], [W + 20, y + t, 1], [-20, y + t, 1]], col);
      bar(30 * u, h, '#4a2648'); for (let x = -20, i = 0; x < W + 20; x += 66 * u, i++) flat(b, [[x + 3, 46 * u, 1], [x + 63 * u, 46 * u, 1], [x + 63 * u, h + 20, 1], [x + 3, h + 20, 1]], mix(PLANKS[i % 2]!, '#4a2648', .38)); bar(26 * u, 22 * u, '#96603f'); bar(8 * u, 22 * u, '#dcae80'); this.counter = d; }
    return this.room = c;
  }
  private drawRoom(t: number): void {
    const { g, W, H, u, k, pirate: P } = this, back = this.room ?? this.buildRoom(), [cx, fy] = this.stand, seed = this.boat?.seed ?? 1, u0 = t - this.since; g.setTransform(this.sharp, 0, 0, this.sharp, 0, 0); g.drawImage(back, 0, 0, W, H);
    if (this.place === 'wardrobe') {
      if (!P) return; const h = t - this.changed, hop = h < .34 ? Math.sin(h / .34 * Math.PI) * 16 : 0, sq = h < .5 ? Math.sin(h * 19) * .06 * (1 - h / .5) : 0, s = 1.24 * Math.min(u, (fy - (this.wide ? 8 : 30)) / 345); g.fillStyle = 'rgba(20,10,34,.34)'; g.beginPath(); g.ellipse(cx, fy + 3, 74 * s * (1 - hop / 90), 11 * s, 0, 0, TAU); g.fill();
      g.save(); g.translate(cx, fy - hop * s); g.scale(s * (1 - sq), s * (1 + sq)); this.pose(P, t, seed); g.restore(); return;
    }
    const cy = H - this.counter.height / k, behind = (top: number, tall: number) => Math.min(1.22 * u, (cy + 78 * u - top) / tall); if (this.place === 'counter') {
      this.berta ??= new Drawings(SIZE.berta, { look: 'berta', i: 0, k: k * Math.min(1.3, u), scale: k, only: [1, 0, 2, 3] });   // She has no voice on the phone, so she only polishes her mug.
      g.save(); g.translate(cx, cy + 78 * u); const s = behind(this.wide ? 6 : 268, 285) /* under the notice with the name */; g.scale(s, s); this.berta.put(g, talkerDrawing(t, { op: 0 })); g.restore();
    } else if (P) { const fall = u0 < .5 ? Math.sin(u0 / .5 * Math.PI) * 22 * u : 0; g.save(); g.translate(cx, cy + 78 * u - fall); const s = behind(6, 325); g.scale(s, s); this.pose(P, t, seed, { cheer: u0 < 1.4 || this.cheers, look: Math.sin(t * .9), mood: this.mood }); g.restore(); }
    g.drawImage(this.counter, 0, cy, W, this.counter.height / k); if (this.boat && this.place === 'inn') { g.save(); g.translate(cx, cy + 52 * u); g.scale(u, u); put(g, this.boat.ribbon); g.restore(); } g.save(); g.translate(cx + (this.place === 'counter' ? -118 : 112) * u, cy + 20 * u) /* Berta holds her own mug on the right */; g.scale(u * 1.1, u * 1.1); put(g, this.mug ??= picture(80, 80, 40, 68, k * Math.min(1.4, u * 1.1), q => { setScale(k); mug(q, 0, 0); })); g.restore();
  }

  // ---------------------------------------------------------------- At the harbour
  /** The top of the workbench in the shipyard, in the light of a candle, with some shavings */
  private buildBench(): HTMLCanvasElement {
    const { W, H, k, u } = this, [c, g] = this.canvas(W, H); setScale(k); reseed(14); const wide = 74 * u; for (let y = -10, i = 0; y < H; i++, y += wide) { flat(g, [[-20, y, 1], [W + 20, y, 1], [W + 20, y + wide + 2, 1], [-20, y + wide + 2, 1]], mix(PLANKS[i % 2]!, '#3a2348', .50)); g.fillStyle = 'rgba(27,24,54,.40)'; g.fillRect(-20, y, W + 40, 3); for (let x = (i * 131 % 260) * u; x < W; x += 340 * u) g.fillRect(x, y, 3, wide); g.strokeStyle = 'rgba(27,24,54,.13)'; g.lineWidth = 2; for (let q = 0; q < 2; q++) { const v = y + rr(.25, .8) * wide; g.beginPath(); g.moveTo(0, v); g.bezierCurveTo(W * .3, v - 9, W * .6, v + 9, W, v - 3); g.stroke(); } }
    const light = g.createRadialGradient(W * .5, H * .36, 0, W * .5, H * .36, Math.max(W, H) * .72); light.addColorStop(0, 'rgba(255,196,110,.26)'); light.addColorStop(.6, 'rgba(255,170,90,.05)'); light.addColorStop(1, 'rgba(16,10,40,.46)'); g.fillStyle = light; g.fillRect(0, 0, W, H);
    g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const x = i % 2 ? rr(.80, .97) * W : rr(.03, .2) * W, y = rr(.1, .94) * H, r = rr(7, 13) * u, a = rr(0, 6); for (const [q, w, dy] of [['rgba(8,8,34,.35)', 5, 3], ['#dcae80', 4.4, 0]] as const) { g.strokeStyle = q; g.lineWidth = w * u; g.beginPath(); for (let s = 0; s < 9; s++) { const b = a + s * .62, R = r * (1 - s * .07); g.lineTo(x + Math.cos(b) * R, y + Math.sin(b) * R + dy * u); } g.stroke(); } }
    return c;
  }
  /** The boards of the quay, and a lamp */
  private buildWharf(): HTMLCanvasElement {
    const { W, H, k, u } = this, [, fy] = this.quayStand, [c, g] = this.canvas(W, H); setScale(k); reseed(6); for (let y = fy - 46 * u, i = 0; y < H + 10; i++) { const h = (24 + i * 8) * u; flat(g, [[-20, y, 1], [W + 20, y, 1], [W + 20, y + h + 2, 1], [-20, y + h + 2, 1]], mix(['#8a5a4c', '#7a4c4a', '#946355'][i % 3]!, '#28305a', .16 + i * .03)); g.fillStyle = 'rgba(27,24,54,.38)'; g.fillRect(-20, y, W + 40, 2.5); for (let x = (i * 83 % 170) * u; x < W; x += 190 * u) g.fillRect(x, y, 2.5, h); y += h; }
    const x = this.wide ? W * .04 : W * .06, y = fy - 34 * u, bar = (x0: number, y0: number, x1: number, y1: number, w: number) => { const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, dx = Math.cos(a) * w / 2, dy = Math.sin(a) * w / 2; flat(g, [[x0 + dx, y0 + dy, 1], [x1 + dx, y1 + dy, 1], [x1 - dx, y1 - dy, 1], [x0 - dx, y0 - dy, 1]], '#96603f'); }; bar(x, y, x, y - 262 * u, 13 * u); bar(x, y - 258 * u, x + 56 * u, y - 276 * u, 10 * u);
    g.save(); g.translate(x + 50 * u, y - 274 * u); g.scale(u * .85, u * .85); lantern(g, 0, 0, 20); g.restore(); return c;
  }
  private get quayStand(): readonly [number, number] { return [this.W * (this.wide ? .27 : .5), this.H * (this.wide ? .90 : .86)]; }
  private drawQuay(t: number): void {
    const { g, W, u, k, pirate: P } = this, wharf = this.wharf ??= this.buildWharf(), [cx, fy] = this.quayStand, held = this.place === 'plank', u0 = t - this.since, top = this.wide ? 8 : held ? 236 : 190, s = Math.min(1.35 * u, (fy - top) / (held ? 392 : 325)); g.drawImage(wharf, 0, 0, W, this.H); if (!P) return;
    // The plank comes from above, from the TV. The pirate catches it, and the knees give way for a moment.
    const falls = held ? sat(u0 / .34) : 1, hit = u0 - .34, press = held && hit > 0 ? Math.exp(-hit * 5) * Math.cos(hit * 14) : 0, seed = this.boat?.seed ?? 1; g.fillStyle = 'rgba(10,10,34,.36)'; g.beginPath(); g.ellipse(cx, fy + 3, 78 * s, 12 * s, 0, 0, TAU); g.fill();
    g.save(); g.translate(cx, fy); g.scale(s * (1 + press * .07), s * (1 - press * .10)); this.pose(P, t, seed, { cheer: held && u0 > .2, look: Math.sin(t * .9), mood: this.mood }); g.restore(); if (!held) return;
    const plank = this.plank ??= picture(330, 110, 165, 55, k * Math.min(1.35, u), q => { reseed(seed + 40); setScale(k); flat(q, [[-152, -30, 1], [-30, -36], [146, -29, 1], [156, 8], [142, 33, 1], [-20, 29], [-148, 34, 1], [-157, 0]], '#dcae80'); q.strokeStyle = 'rgba(126,71,50,.45)'; q.lineWidth = 3; for (const y of [-15, 14]) { q.beginPath(); q.moveTo(-126, y); q.quadraticCurveTo(-10, y - 7, 126, y + 2); q.stroke(); } q.fillStyle = '#1b1836'; for (const x of [-136, 134]) { q.beginPath(); q.arc(x, 0, 5.5, 0, TAU); q.fill(); } q.fillStyle = '#5a3324'; let z = 42; do q.font = `400 ${z}px "Londrina Solid"`; while (q.measureText(this.name).width > 226 && --z > 14); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(this.name, 0, 2); });
    g.save(); g.translate(cx, lerp(-90, fy - 322 * s * (1 - press * .10), falls * falls)); g.rotate((1 - falls) * -1.1 + Math.sin(t * 2.3) * .03); g.scale(s * .96, s * .96); put(g, plank); g.restore();
  }

  private draw(t: number, dt: number): void {
    if (!this.W || !this.H) return; if (this.next?.painted) { const old = this.pirate; old?.dispose(); this.pirate = this.next; this.next = null; if (old) this.changed = t; }
    if (this.pirate && t - this.planned > .09) { this.planned = t; this.plan ??= this.paintAhead(); this.plan.next(); }
    if (this.place === 'bench') { const { g } = this; g.setTransform(this.sharp, 0, 0, this.sharp, 0, 0); g.drawImage(this.bench ??= this.buildBench(), 0, 0, this.W, this.H); return; }
    if (this.place === 'counter' || this.place === 'wardrobe' || this.place === 'inn') return this.drawRoom(t);
    const night = this.place === 'quay' || this.place === 'plank'; if (night !== this.night) { this.night = night; ({ back: this.back, rows: this.rows } = this.sea(night)); }
    const { g, W, H, u, k, boat: B, pirate: P } = this; const quick = 1 - Math.exp(-dt * 22); this.x += (this.toX - this.x) * quick; this.y += (this.toY - this.y) * quick; const atSea = this.place === 'boat', x = atSea ? this.x : 0, y = atSea ? this.y : 0; this.slide += x * dt * 150 + dt * 6;
    const strip = (r: (typeof this.rows)[number]) => { const P = PERIOD * r.s, off = ((this.slide * r.s + Math.sin(t * .55 + r.j * 1.3) * 16 * r.s) % P + P) % P; g.drawImage(r.c, -off, r.y + Math.sin(t * 1.15 + r.j * .8) * 5 * r.s, r.c.width / k, r.c.height / k); };
    g.setTransform(this.sharp, 0, 0, this.sharp, 0, 0); g.drawImage(this.back, 0, 0, W, this.back.height / k); const front = ROWS - 3; for (const r of this.rows) if (r.j <= front) strip(r);
    const cx = W * (this.wide ? .27 : .5), u0 = t - this.since, fall = u0 < 1 ? (1 - sat(u0 / .42)) ** 1.5 * 260 + Math.abs(Math.sin(sat((u0 - .42) / .55) * Math.PI)) * 14 * (1 - u0) : 0, breeze = Math.sin(t * .9);
    if (night || this.place === 'market') return this.drawQuay(t);
    const rail = this.place === 'start' || this.place === 'deck' ? this.rail ??= this.buildRail() : null;
    if (this.place === 'start' && rail) { const ry = H - rail.height / k; this.krakeel(t, cx, ry + 12 * u); g.drawImage(rail, 0, ry, W, rail.height / k); }
    else if (this.place === 'home') { const p = this.ship, q = p.height / Math.max(1, p.width), w = this.wide ? Math.min(W * .56, H * .80 / Math.max(.1, q)) : Math.min(W * 1.02, H * .42 / Math.max(.1, q)), h = w * q, deep = this.wide ? 6 : 4; if (p.complete && h) { g.save(); g.translate(this.wide ? W * .70 : W * .5, this.rows[deep]!.y + 46 * this.rows[deep]!.s + Math.sin(t * 1.15) * 4 * u); g.rotate(Math.sin(t * .75) * .012); g.drawImage(p, -w / 2, -h, w, h); g.restore(); } for (const r of this.rows) if (r.j > deep && r.j <= front) strip(r); }
    else if (B && P && rail) {
      const ry = H - rail.height / k; g.save(); g.translate(cx, ry + 78 * u - fall * u); const s = Math.min(1.22 * u, (ry + 78 * u - 6) / 325); g.scale(s, s); this.pose(P, t, B.seed, { cheer: u0 < 1.4 || this.cheers, look: Math.sin(t * .9), mood: this.mood }); g.restore();
      g.drawImage(rail, 0, ry, W, rail.height / k); g.save(); g.translate(cx, ry + 46 * u); g.scale(u, u); put(g, B.ribbon); g.restore();
    } else if (B && P) {
      const by = (this.rows[front]!.y + 26 * this.rows[front]!.s) + 14 * u - y * 12 * u + Math.sin(t * 2.1) * 4 * u, s = u * 1.12 * (1 - y * .12), shake = t - this.hitAt < .5 ? (1 - (t - this.hitAt) / .5) * Math.sin(t * 70) : 0; g.save(); g.translate(cx + x * 34 * u + shake * 9 * u, by); g.scale(s, s);
      if (atSea) {
        g.rotate(x * .30 + breeze * .02); put(g, B.bow); g.save(); g.translate(0, 16 - fall); g.scale(x < -.1 ? -1 : 1, 1); this.pose(P, t, B.seed, { cheer: this.cheers, row: this.oars.body, mood: this.mood }); g.restore(); this.oars.row(dt, x, y);
        for (const d of [1, -1]) { const o = d > 0 ? 1 : 0, row = this.oars.phase[o], far = this.oars.reach(o) / .4; g.save(); g.scale(d, 1); g.translate(88, -78); g.rotate(.42 - Math.max(0, Math.cos(row)) * .34 * Math.min(1, far + .2) - Math.sin(row) * .20 * far); g.scale(.88 + Math.sin(row) * .10 * far, 1); put(g, B.oar); g.restore(); } put(g, B.stern);
        // The planks at the stern. The one that broke flies away.
        const uh = t - this.hitAt; for (let i = 0; i < this.most; i++) { const gone = i >= this.left, now = i === this.left && uh < .9; if (gone && !now) continue; g.save(); g.translate(now ? uh * 150 : 0, (i - 1) * 19 + 5 + (now ? 460 * uh * uh - 260 * uh : 0)); if (now) g.rotate(uh * 6); put(g, B.plank); g.restore(); }
        g.translate(0, -56); put(g, B.ribbon);
      } else {
        const a = Math.min(1, u0 / .6), hop = u0 < .8 ? Math.max(0, 540 * u0 - 1100 * u0 * u0) : 0; g.save(); g.translate(0, 112 - hop); g.rotate(Math.sin(t * 1.7) * .06); this.pose(P, t, B.seed, { mood: u0 < .9 ? 'fear' : 'sad' }); g.restore();
        B.planks.forEach((c, i) => { const side = i % 2 ? 1 : -1, r = side * (74 + 24 * (i >> 1)) * (1 - Math.exp(-u0 * 3)); g.save(); g.translate(r, (i >> 1 ? 42 : 16) + Math.sin(t * 1.9 + i * 2) * 5 - (1 - a) * a * 420); g.rotate((1 - a) * 5 + side * .16 + Math.sin(t * 1.3 + i) * .08); put(g, c); g.restore(); });
      }
      g.restore();
    }
    if (this.place !== 'deck' && this.place !== 'start') for (const r of this.rows) if (r.j > front) strip(r);
  }

  /** The own pirate. The drawings change in steps, but breath, weight and hops are smooth. */
  private pose(P: Drawings, t: number, seed: number, o: Pose = {}): void {
    const { g } = this, u = t + seed * 2.3, n = pirateDrawing(t, seed, o), breath = Math.sin(u * 2.3), glad = n >= 10 && n < 14, rows = o.row === undefined ? 0 : Math.sin(o.row);
    g.save(); if (rows) g.rotate(rows * .05); else { g.translate(0, glad ? -Math.abs(Math.sin(u * 7)) * 9 : 0); g.rotate(Math.sin(u * 1.1) * .012); } g.scale(1 - breath * .006, 1 + breath * .012); P.put(g, n < 9 ? Math.floor(n / 3) * 3 + 1 : n); g.restore();
  }
  private krakeel(t: number, x: number, y: number): void {
    const { g, u } = this, s = parrotState(); this.bird ??= new Drawings(SIZE.parrot, { look: 'parrot', i: 0, k: this.k * .8, scale: this.k });
    s.t = t; s.blink = blinkAt(t, 9); g.save(); g.translate(x, y); g.scale(.62 * u, .62 * u); this.bird.put(g, parrotDrawing(s)); g.restore();
  }
}
