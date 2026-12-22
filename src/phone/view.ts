// The paper picture on the phone: the same sea, the same boat and the same pirate as on the TV, but flat. Thus each phone can draw it.
import { COLORS } from '../shared/protocol.ts';
import { pictureDone, work } from './load.ts';
import { forgetParts, lookName, needParts } from '../stage/crew.ts';
import { PIRATE_DRAWINGS, berta, bertaDrawing, blinkAt, parrotCutout, parrotDrawing, parrotState, pirateCutout, pirateDrawing, setUpParrot, setUpPirate, Cutout } from '../stage/cutout.ts';
import { boards, barrel, lampLight, lantern, mug, nightWindow, shelf } from '../stage/inn.ts';
import { Oars } from '../games/reef-slalom/oars.ts';
import { Puppet, TAU, form, lerp, mix, reseed, rr, sat, setScale, sheet, sp, useStyle, type G2, type Point, type Sheet } from '../stage/paintbox.js';

/** home: the ship at sea. counter: Berta in her tavern. wardrobe: the own pirate, big. inn: the own pirate waits in the tavern. quay: at the harbour at night. plank: the same with a plank in the hands. start: Krakeel on the rail. deck: the own pirate at the rail. boat: in the own boat. wreck: in the water. */
export type Place = 'home' | 'counter' | 'wardrobe' | 'inn' | 'quay' | 'plank' | 'start' | 'deck' | 'boat' | 'wreck';
/** The paper of the picture by day and by night. sky: rings from the middle to the outside, clouds: from the back to the front */
const DAY = { sky: ['#fbf0d6', '#e6ead2', '#c4e2d6', '#9ccfca', '#7cbcc4'], sea: ['#9ccfca', '#5a94b4', '#3f82a8', '#28508a', '#1c2f5c'], crest: '#fbf0d6', clouds: ['#5a94b4', '#9ccfca', '#e6ead2', '#c4e2d6'] };
const NIGHT: typeof DAY = { sky: ['#c4e2d6', '#7cbcc4', '#3f82a8', '#28508a', '#1c2f5c'], sea: ['#7cbcc4', '#3f82a8', '#28508a', '#1c2f5c', '#16264e'], crest: '#c4e2d6', clouds: ['#28508a', '#3f82a8', '#7cbcc4', '#3f82a8'] };
const CREAM = '#fbf0d6';
const PLANKS_LEFT = 3, GREEN = '#1f7f78', TRIM = '#f0c869', PLANKS = ['#a8704a', '#b98258'], ROWS = 10, PERIOD = 230;

const flat = (g: G2, P: readonly Point[], c: string) => form(g, sp(P), { raw: 1, c: [c, c, c] });
const picture = (w: number, h: number, ox: number, oy: number, k: number, fn: (g: G2) => void): Sheet => { const [c, g] = sheet(w, h, k); g.translate(ox, oy); fn(g); c.ox = ox; c.oy = oy; return c; };
const put = (g: G2, c: Sheet) => g.drawImage(c, -c.ox, -c.oy, c.w, c.h);

/** Each drawing is painted once and stays ready. */
class Drawings {
  private ready: HTMLCanvasElement[] = [];
  constructor(readonly cut: Cutout, private setUp: (n: number) => void) { }
  get(n: number): HTMLCanvasElement {
    if (!this.ready[n]) { this.setUp(n); this.cut.redraw(); const c = document.createElement('canvas'); c.width = this.cut.canvas.width; c.height = this.cut.canvas.height; this.trim(c.getContext('2d')!, c); this.ready[n] = c; }
    return this.ready[n]!;
  }
  /** The soft shadows of the drawing also colour the cream border. A hard edge makes it paper again. */
  private trim(g: G2, c: HTMLCanvasElement): void {
    const D = this.cut.canvas.getContext('2d')!.getImageData(0, 0, c.width, c.height), d = D.data; for (let i = 3; i < d.length; i += 4) { const a = d[i]!; if (a && a < 255) d[i] = Math.max(0, Math.min(255, (a - 128) * 4 + 128)); } g.putImageData(D, 0, 0);
  }
  /** Paints one missing drawing. Call it when there is time. */
  prepare(count: number): void { for (let n = 0; n < count; n++) if (!this.ready[n]) { this.get(n); return; } }
  put(g: G2, n: number): void { const { w, h, ax, ay } = this.cut; g.drawImage(this.get(n), -ax, -ay, w, h); }
}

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
function buildPirate(look: string, seed: number, k: number): Drawings { setScale(k / 1.1); needParts(look); const p = new Puppet(look, 0, { S: 1, t: 0, ph: 0, blink: 1 }); return new Drawings(pirateCutout(p, k), n => setUpPirate(p, n, seed)); }

export class PhoneView {
  private g: G2; private W = 0; private H = 0; private k = 1; private u = 1; private back!: HTMLCanvasElement; private rows: { c: HTMLCanvasElement; y: number; s: number; j: number }[] = []; private rail!: HTMLCanvasElement;
  private night = false; private wharf: HTMLCanvasElement | null = null; private plank: Sheet | null = null; private name = '';
  private room: HTMLCanvasElement | null = null; private counter!: HTMLCanvasElement; private pirate: Drawings | null = null; private look = ''; private changed = -9; private berta: Drawings | null = null;
  private boat: Boat | null = null; private who = ''; private since = 0; private cheers = false; private slide = 0; private x = 0; private y = 0; private toX = 0; private toY = 0; private last = 0;
  private bird: Drawings | null = null; private talk = 0; private ship = new Image();

  constructor(private view: HTMLCanvasElement, private place: Place) {
    this.g = view.getContext('2d')!; useStyle(1); this.resize(); if (place === 'home') this.ship.src = '/ship.webp'; let timer = 0; addEventListener('resize', () => { clearTimeout(timer); timer = window.setTimeout(() => this.resize(), 120); });
    // Fewer pictures save battery: 60 per second while the player steers, 30 in all other places
    const loop = (now: number) => { requestAnimationFrame(loop); const ms = now - this.last; if (ms < (this.place === 'boat' ? 14 : 30)) return; this.last = now; if (view.offsetParent !== null || view.clientWidth) { work(() => this.draw(now / 1000, Math.min(.1, ms / 1000))); pictureDone(); } }; requestAnimationFrame(loop);
  }

  /** The own look. The same call again changes nothing. */
  player(color: number, name: string): void {
    const who = `${color} ${name}`; if (this.who === who) return; this.who = who; this.name = name; this.plank = null;
    void document.fonts.load('34px "Londrina Solid"').catch(() => []).then(() => { if (this.who === who) this.boat = buildBoat(color, name, this.k * Math.min(1.25, this.u)); });
  }
  /** The clothes of the own pirate. In the wardrobe it hops when they change. */
  wear(color: number, outfit: string): void {
    const look = lookName(color, outfit); if (look === this.look) return; const old = this.look; this.pirate = buildPirate(look, color + 1, this.k * Math.min(1.25, this.u)); this.look = look; if (old) forgetParts(old); this.changed = this.last / 1000;
  }
  /** The face of the pirate. The server knows how it feels. */
  mood = 'calm'; private oars = new Oars();
  /** So many planks are left at the stern */
  set planks(n: number) { if (n < this.left) this.hitAt = this.last / 1000; this.left = n; }
  private left = PLANKS_LEFT; private hitAt = -9;
  show(place: Place, cheers = false): void { if (place !== this.place) { this.place = place; this.since = this.last / 1000; } this.cheers = cheers; }
  /** x: -1 is left, 1 is right. y: 1 is forward. */
  steer(x: number, y: number): void { this.toX = x; this.toY = y; }
  /** Krakeel moves his beak for so many seconds. */
  speak(seconds: number): void { this.talk = this.last / 1000 + seconds; }

  private get wide(): boolean { return this.W > this.H * 1.15; }
  private resize(): void {
    const W = this.W = this.view.clientWidth || innerWidth, H = this.H = this.view.clientHeight || innerHeight, k = this.k = Math.min(2, devicePixelRatio || 1); this.view.width = Math.round(W * k); this.view.height = Math.round(H * k); if (!W || !H) return;
    const u = this.u = this.wide ? Math.min(W * .5 / 330, H / 380) : Math.min(W / 330, H / 620); this.paintSea();
    // The rail of the ship, for the time before the game
    { const h = H * (this.wide ? .30 : .27), [c, g] = this.canvas(W, h); setScale(k); const bar = (y: number, t: number, col: string) => flat(g, [[-20, y, 1], [W + 20, y, 1], [W + 20, y + t, 1], [-20, y + t, 1]], col); reseed(9);
      bar(22 * u, h, GREEN); for (let i = 0, y = 78 * u; y < h + 20; i++, y += 30 * u) { bar(y, 32 * u, PLANKS[i % 2]!); g.fillStyle = 'rgba(27,24,54,.22)'; for (let x = (i % 3) * 57 * u + 30 * u; x < W; x += 170 * u) g.fillRect(x, y + 1, 2, 30 * u); } bar(66 * u, 13 * u, TRIM); bar(6 * u, 20 * u, '#dcae80'); this.rail = c; }
    this.room = this.wharf = this.plank = this.berta = this.bird = null; if (this.boat) { this.who = ''; this.boat = null; } if (this.look) { this.look = ''; this.pirate = null; } this.onResize();
  }
  private canvas(w: number, h: number): readonly [HTMLCanvasElement, G2] { const { k } = this, c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const g = c.getContext('2d')!; g.scale(k, k); return [c, g]; }
  /** Sky and sea, by day or by night */
  private paintSea(): void {
    const { W, H, k, u } = this, canvas = (w: number, h: number) => this.canvas(w, h), { sky: SKY, sea: SEA, crest: CREST, clouds } = this.night ? NIGHT : DAY;
    // Sky: rings of paper around the sun, and two clouds
    const hy = H * (this.wide ? .38 : .40), [back, b] = canvas(W, hy + 40); b.fillStyle = SKY[4]!; b.fillRect(0, 0, W, hy + 40); reseed(3); const R = Math.max(W, hy) * .92;
    const paper = (P: number[][], c: string) => { b.save(); b.shadowColor = 'rgba(8,8,34,.30)'; b.shadowBlur = 12 * k; b.shadowOffsetX = -3 * k; b.shadowOffsetY = 5 * k; b.fillStyle = c; b.beginPath(); P.forEach((q, i) => i ? b.lineTo(q[0]!, q[1]!) : b.moveTo(q[0]!, q[1]!)); b.fill(); b.restore(); };
    for (let i = 3; i >= 0; i--) { const r = R * (.22 + i * .2); paper(sp(Array.from({ length: 11 }, (_, n) => { const a = n / 11 * TAU; return [W * .6 + Math.cos(a) * r * rr(.93, 1.05), hy * .5 + Math.sin(a) * r * rr(.93, 1.05)]; })), SKY[i]!); }
    if (this.night) { const x = W * .6, y = hy * .5, r = R * .13; paper(sp(Array.from({ length: 16 }, (_, n) => [x + Math.cos(n / 16 * TAU) * r, y + Math.sin(n / 16 * TAU) * r])), '#ffe9a8'); b.fillStyle = '#f2c766'; for (const [a, c, q] of [[-.35, -.3, .22], [.3, .25, .3], [.42, -.42, .14]] as const) { b.beginPath(); b.ellipse(x + a * r, y + c * r, q * r, q * r * .9, .2, 0, TAU); b.fill(); } b.fillStyle = CREAM; for (let i = 0; i < 34; i++) { const X = rr(0, W), Y = rr(0, hy * .9); if (Math.hypot(X - x, Y - y) > R * .5) { b.beginPath(); b.arc(X, Y, rr(1, 2.4), 0, TAU); b.fill(); } } }
    for (const [x, y, s, c] of [[.92, .60, 1.0, clouds[0]!], [.06, .80, 1.1, clouds[1]!], [.76, .98, 1.25, clouds[2]!], [.22, 1.02, .9, clouds[3]!]] as const) {
      const w = Math.min(150 * u, W * .3) * s, X = W * x, Y = hy * y; b.save(); b.shadowColor = 'rgba(8,8,34,.30)'; b.shadowBlur = 12 * k; b.shadowOffsetX = -3 * k; b.shadowOffsetY = 4 * k; b.fillStyle = c; b.beginPath();
      for (const [dx, q] of [[-.72, .24], [-.38, .38], [.06, .50], [.46, .34], [.78, .20]] as const) { b.moveTo(X + (dx + q) * w, Y - q * w * .5); b.arc(X + dx * w, Y - q * w * .5, q * w * rr(.92, 1.06), 0, TAU); } b.rect(X - w * .78, Y - w * .16, w * 1.6, w * .18); b.fill(); b.restore();
    }
    this.back = back;
    // Sea: strips with a light edge, small and near together at the horizon
    this.rows = Array.from({ length: ROWS }, (_, j) => {
      const q = j / (ROWS - 1), s = u * lerp(.34, 1.25, q ** 1.3), top = hy + (H * 1.03 - hy) * (.02 + .86 * q ** 1.55), next = hy + (H * 1.03 - hy) * (.02 + .86 * Math.min(1.2, (j + 1) / (ROWS - 1)) ** 1.55), w = W + PERIOD * s + 4, h = next - top + 60 * s, [c, g] = canvas(w, h), at = Math.min(3.99, .3 + q * 3.4), low = mix(SEA[Math.floor(at)]!, SEA[Math.floor(at) + 1]!, at % 1);
      const wave = (dy: number) => { g.beginPath(); g.moveTo(-4, h + 9); for (let x = -4; x <= w + 4; x += 4) { const f = (((x / s / PERIOD) + j * .37) % 1 + 1) % 1; g.lineTo(x, 26 * s + dy - 9 * s * (1 - Math.cos(Math.pow(f, 1.6) * TAU))); } g.lineTo(w + 4, h + 9); g.fill(); };
      g.save(); g.shadowColor = 'rgba(8,8,34,.38)'; g.shadowBlur = 9 * s * k; g.shadowOffsetY = -2 * s * k; g.fillStyle = mix(low, CREST, .55); wave(0); g.restore(); g.fillStyle = low; wave(Math.max(1.6, 5 * s)); return { c, y: top - 26 * s, s, j };
    });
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
    const { g, W, H, u, k, pirate: P } = this, back = this.room ?? this.buildRoom(), [cx, fy] = this.stand, seed = this.boat?.seed ?? 1, u0 = t - this.since; g.setTransform(k, 0, 0, k, 0, 0); g.drawImage(back, 0, 0, W, H);
    if (this.place === 'wardrobe') {
      if (!P) return; const h = t - this.changed, hop = h < .34 ? Math.sin(h / .34 * Math.PI) * 16 : 0, sq = h < .5 ? Math.sin(h * 19) * .06 * (1 - h / .5) : 0, s = 1.24 * Math.min(u, (fy - (this.wide ? 8 : 30)) / 345); g.fillStyle = 'rgba(20,10,34,.34)'; g.beginPath(); g.ellipse(cx, fy + 3, 74 * s * (1 - hop / 90), 11 * s, 0, 0, TAU); g.fill();
      g.save(); g.translate(cx, fy - hop * s); g.scale(s * (1 - sq), s * (1 + sq)); P.put(g, pirateDrawing(t, seed, { look: 0 })); g.restore(); return;
    }
    const cy = H - this.counter.height / k, behind = (top: number, tall: number) => Math.min(1.22 * u, (cy + 78 * u - top) / tall); if (this.place === 'counter') {
      if (!this.berta) { setScale(k); let p = berta(0); this.berta = new Drawings(new Cutout(330, 330, 165, 312, q => p.draw(q), { k: k * Math.min(1.3, u) }), n => { p = berta(n); }); }
      g.save(); g.translate(cx, cy + 78 * u); const s = behind(this.wide ? 6 : 268, 285) /* under the notice with the name */; g.scale(s, s); this.berta.put(g, bertaDrawing(t, { op: t < this.talk ? Math.abs(Math.sin(t * 11)) : 0 })); g.restore(); if (this.last % 5 < 2) this.berta.prepare(8);
    } else if (P) { const fall = u0 < .5 ? Math.sin(u0 / .5 * Math.PI) * 22 * u : 0; g.save(); g.translate(cx, cy + 78 * u - fall); const s = behind(6, 325); g.scale(s, s); P.put(g, pirateDrawing(t, seed, { cheer: u0 < 1.4 || this.cheers, look: Math.sin(t * .9), mood: this.mood })); g.restore(); }
    g.drawImage(this.counter, 0, cy, W, this.counter.height / k); if (this.boat && this.place === 'inn') { g.save(); g.translate(cx, cy + 52 * u); g.scale(u, u); put(g, this.boat.ribbon); g.restore(); } setScale(k); g.save(); g.translate(cx + 112 * u, cy + 20 * u); g.scale(u * 1.1, u * 1.1); mug(g, 0, 0); g.restore();
  }

  // ---------------------------------------------------------------- At the harbour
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
    g.save(); g.translate(cx, fy); g.scale(s * (1 + press * .07), s * (1 - press * .10)); P.put(g, pirateDrawing(t, seed, { cheer: held && u0 > .2, look: Math.sin(t * .9), mood: this.mood })); g.restore(); if (!held) return;
    const plank = this.plank ??= picture(330, 110, 165, 55, k * Math.min(1.35, u), q => { reseed(seed + 40); setScale(k); flat(q, [[-152, -30, 1], [-30, -36], [146, -29, 1], [156, 8], [142, 33, 1], [-20, 29], [-148, 34, 1], [-157, 0]], '#dcae80'); q.strokeStyle = 'rgba(126,71,50,.45)'; q.lineWidth = 3; for (const y of [-15, 14]) { q.beginPath(); q.moveTo(-126, y); q.quadraticCurveTo(-10, y - 7, 126, y + 2); q.stroke(); } q.fillStyle = '#1b1836'; for (const x of [-136, 134]) { q.beginPath(); q.arc(x, 0, 5.5, 0, TAU); q.fill(); } q.fillStyle = '#5a3324'; let z = 42; do q.font = `400 ${z}px "Londrina Solid"`; while (q.measureText(this.name).width > 226 && --z > 14); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(this.name, 0, 2); });
    g.save(); g.translate(cx, lerp(-90, fy - 322 * s * (1 - press * .10), falls * falls)); g.rotate((1 - falls) * -1.1 + Math.sin(t * 2.3) * .03); g.scale(s * .96, s * .96); put(g, plank); g.restore();
  }

  private draw(t: number, dt: number): void {
    const night = this.place === 'quay' || this.place === 'plank'; if (night !== this.night && this.W) { this.night = night; this.paintSea(); }
    if (this.place === 'counter' || this.place === 'wardrobe' || this.place === 'inn') { this.drawRoom(t); if (this.pirate && this.place === 'inn' && this.last % 5 < 2) this.pirate.prepare(PIRATE_DRAWINGS); return; }
    const { g, W, H, u, k, boat: B, pirate: P } = this; if (!this.back) return; const quick = 1 - Math.exp(-dt * 22); this.x += (this.toX - this.x) * quick; this.y += (this.toY - this.y) * quick; const atSea = this.place === 'boat', x = atSea ? this.x : 0, y = atSea ? this.y : 0; this.slide += x * dt * 150 + dt * 6;
    const strip = (r: (typeof this.rows)[number]) => { const P = PERIOD * r.s, off = ((this.slide * r.s + Math.sin(t * .55 + r.j * 1.3) * 16 * r.s) % P + P) % P; g.drawImage(r.c, -off, r.y + Math.sin(t * 1.15 + r.j * .8) * 5 * r.s, r.c.width / k, r.c.height / k); };
    g.setTransform(k, 0, 0, k, 0, 0); g.drawImage(this.back, 0, 0, W, this.back.height / k); const front = ROWS - 3; for (const r of this.rows) if (r.j <= front) strip(r);
    const cx = W * (this.wide ? .27 : .5), u0 = t - this.since, fall = u0 < 1 ? (1 - sat(u0 / .42)) ** 1.5 * 260 + Math.abs(Math.sin(sat((u0 - .42) / .55) * Math.PI)) * 14 * (1 - u0) : 0, breeze = Math.sin(t * .9);
    if (night) { this.drawQuay(t); if (P && this.last % 5 < 2) P.prepare(PIRATE_DRAWINGS); return; }
    if (this.place === 'start') { const ry = H - this.rail.height / k; this.krakeel(t, cx, ry + 12 * u); g.drawImage(this.rail, 0, ry, W, this.rail.height / k); }
    else if (this.place === 'home') { const p = this.ship, q = p.height / Math.max(1, p.width), w = this.wide ? Math.min(W * .56, H * .80 / Math.max(.1, q)) : Math.min(W * 1.02, H * .42 / Math.max(.1, q)), h = w * q, deep = this.wide ? 6 : 4; if (p.complete && h) { g.save(); g.translate(this.wide ? W * .70 : W * .5, this.rows[deep]!.y + 46 * this.rows[deep]!.s + Math.sin(t * 1.15) * 4 * u); g.rotate(Math.sin(t * .75) * .012); g.drawImage(p, -w / 2, -h, w, h); g.restore(); } for (const r of this.rows) if (r.j > deep && r.j <= front) strip(r); }
    else if (B && P && this.place === 'deck') {
      const ry = H - this.rail.height / k; g.save(); g.translate(cx, ry + 78 * u - fall * u); const s = Math.min(1.22 * u, (ry + 78 * u - 6) / 325); g.scale(s, s); P.put(g, pirateDrawing(t, B.seed, { cheer: u0 < 1.4 || this.cheers, look: Math.sin(t * .9), mood: this.mood })); g.restore();
      g.drawImage(this.rail, 0, ry, W, this.rail.height / k); g.save(); g.translate(cx, ry + 46 * u); g.scale(u, u); put(g, B.ribbon); g.restore();
    } else if (B && P) {
      const by = (this.rows[front]!.y + 26 * this.rows[front]!.s) + 14 * u - y * 12 * u + Math.sin(t * 2.1) * 4 * u, s = u * 1.12 * (1 - y * .12), shake = t - this.hitAt < .5 ? (1 - (t - this.hitAt) / .5) * Math.sin(t * 70) : 0; g.save(); g.translate(cx + x * 34 * u + shake * 9 * u, by); g.scale(s, s);
      if (atSea) {
        g.rotate(x * .30 + breeze * .02); put(g, B.bow); g.save(); g.translate(0, 16 - fall); g.scale(x < -.1 ? -1 : 1, 1); P.put(g, pirateDrawing(t, B.seed, { cheer: this.cheers, row: this.oars.body, mood: this.mood })); g.restore(); this.oars.row(dt, x, y);
        for (const d of [1, -1]) { const o = d > 0 ? 1 : 0, row = this.oars.phase[o], far = this.oars.reach(o) / .4; g.save(); g.scale(d, 1); g.translate(88, -78); g.rotate(.42 - Math.max(0, Math.cos(row)) * .34 * Math.min(1, far + .2) - Math.sin(row) * .20 * far); g.scale(.88 + Math.sin(row) * .10 * far, 1); put(g, B.oar); g.restore(); } put(g, B.stern);
        // The planks at the stern. The one that broke flies away.
        const uh = t - this.hitAt; for (let i = 0; i < PLANKS_LEFT; i++) { const gone = i >= this.left, now = i === this.left && uh < .9; if (gone && !now) continue; g.save(); g.translate(now ? uh * 150 : 0, (i - 1) * 19 + 5 + (now ? 460 * uh * uh - 260 * uh : 0)); if (now) g.rotate(uh * 6); put(g, B.plank); g.restore(); }
        g.translate(0, -56); put(g, B.ribbon);
      } else {
        const a = Math.min(1, u0 / .6), hop = u0 < .8 ? Math.max(0, 540 * u0 - 1100 * u0 * u0) : 0; g.save(); g.translate(0, 112 - hop); g.rotate(Math.sin(t * 1.7) * .06); P.put(g, pirateDrawing(t, B.seed, { mood: u0 < .9 ? 'fear' : 'sad' })); g.restore();
        B.planks.forEach((c, i) => { const side = i % 2 ? 1 : -1, r = side * (74 + 24 * (i >> 1)) * (1 - Math.exp(-u0 * 3)); g.save(); g.translate(r, (i >> 1 ? 42 : 16) + Math.sin(t * 1.9 + i * 2) * 5 - (1 - a) * a * 420); g.rotate((1 - a) * 5 + side * .16 + Math.sin(t * 1.3 + i) * .08); put(g, c); g.restore(); });
      }
      g.restore();
    }
    if (P && this.last % 5 < 2) P.prepare(PIRATE_DRAWINGS);
    if (this.place !== 'deck' && this.place !== 'start') for (const r of this.rows) if (r.j > front) strip(r);
  }

  private krakeel(t: number, x: number, y: number): void {
    const { g, u } = this, s = parrotState(); if (!this.bird) { setScale(this.k); const own = parrotState(); this.bird = new Drawings(parrotCutout(own, this.k * .8), n => setUpParrot(own, n)); }
    s.t = t; s.blink = blinkAt(t, 9); s.op = t < this.talk ? Math.abs(Math.sin(t * 11)) : 0; g.save(); g.translate(x, y); g.scale(.62 * u, .62 * u); this.bird.put(g, parrotDrawing(s)); g.restore();
  }
}
