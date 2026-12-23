// Draws the way through the reef as a pop-up diorama. Gets the world from the server and calculates no rules.
import { COLORS, type PlayerInfo } from '../shared/protocol.ts';
import { SIGHT, random, type Boat, type Obstacle, type ReefWorld } from '../games/reef-slalom/rules.ts';
import { sheet, shape, INK, swirl, curve, lerp, mix, oval, card, smooth, sat, trace, stamp, line, TAU, cloud, type Sprite, type G, type P } from '../paper/paper.ts';

const HORIZON = 356, BOW = 868, DEPTH = .068, UNIT = 100, STRIP = 3.1;
const s_ = (d: number) => 1 / (1 + Math.max(-9, d) * DEPTH), y_ = (d: number) => HORIZON + (BOW - HORIZON) * s_(d), x_ = (x: number, d: number) => x * fit * UNIT * s_(d);
/** Makes a wide reef fit into the picture */
let fit = 1;
const SKIN = ['#c47c50', '#fbd3ae', '#7e4732', '#eda878'];
const HATS = ['bandana', 'tricorn', 'straw', 'cap', 'topHat'] as const;
const SEA = ['#7cbcc4', '#5a9cb8', '#3f82a8', '#28508a', '#1c2f5c'];

interface Splash { x: number; y: number; vx: number; vy: number; r: number; vr: number; t: number; s: number; c: string }

export class Scene {
  private sky!: Sprite; private clouds: Sprite[] = []; private strips: Sprite[][] = []; private rock: Sprite[] = []; private fin!: Sprite; private foam: Sprite[] = []; private boats = new Map<string, Sprite[]>(); private barrel!: Sprite; private oar!: Sprite;
  private W = 1920; private S = 1; private splashes: Splash[] = []; private out = new Set<string>(); private shake = 0;
  /** runs on each crash, for example for the sound */
  onCrash: () => void = () => { };

  constructor(private cv: HTMLCanvasElement) { this.resize(); }

  resize(): void {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
    this.S = h / 1080; this.W = w / this.S; this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.paint(Math.min(1.8, Math.max(.8, h * dpr / 1080)));
  }

  // ---------------------------------------------------------------- Paint the scenery once
  private paint(K: number): void {
    const W = Math.max(this.W, 1920) + 40;
    this.sky = sheet(W, HORIZON + 110, K, g => {
      const C = ['#101a3a', '#16264e', '#1c2f5c', '#28508a', '#3f82a8', '#7cbcc4', '#c4e2d6'], r = random(12); g.fillStyle = C[0]!; g.fillRect(-W / 2, -HORIZON, W, HORIZON + 110); g.translate(0, -140);
      for (let i = 1; i < 7; i++) { const R = [0, 1050, 800, 590, 420, 290, 196][i]!, n = 26 - i, q = r() * 6; card(g, Array.from({ length: n }, (_, k) => { const a = k / n * TAU, d = R * (1 + .055 * Math.sin(a * 5 + q) + (r() - .5) * .044); return [Math.cos(a) * d * 1.12, Math.sin(a) * d]; }), C[i]!); }
      card(g, oval(0, 0, 112, 110, 30), '#ffe9a8'); g.fillStyle = '#f2c766'; for (const [x, y, q] of [[-42, -30, 26], [26, 26, 34], [46, -42, 16], [-26, 50, 14]] as const) { trace(g, oval(x, y, q, q * .9, 13, .2)); g.fill(); }
      g.fillStyle = '#fbf0d6'; for (let i = 0; i < 60; i++) { const x = (r() - .5) * W, y = r() * 300 - 205, s = 4 + r() * 6; if (Math.hypot(x, y) < 420) continue; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - 1.5, d = k % 2 ? s * .42 : s; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); }
    }, 110);
    this.clouds = [1, 2, 3].map(i => sheet(620, 220, K, g => { const [c, d] = i === 2 ? ['#c4e2d6', '#7cbcc4'] as const : ['#7cbcc4', '#3f82a8'] as const; card(g, curve(cloud(20, -14, 420, 120, 7, i + 20)), d); card(g, curve(cloud(0, 0, 470, 96, 8, i)), c); for (let k = -1; k < 2; k++) line(g, swirl(k * 120, -48, 24, 1.4, k ? 2.6 : .4, k ? 1 : -1), 8, d); }));
    // Wave strips: two cuts so that the pattern does not repeat, five colours by distance
    const B = Math.max(this.W, 1920) * 1.5;
    this.strips = [0, 1].map(j => SEA.map((c, i) => sheet(B, 330, K * .72, g => {
      const Q: number[][] = [], n = j ? 13 : 11; for (let x = -B / 2 - 10; x <= B / 2 + 10; x += 14) { const f = ((x / B * n + j * .4) % 1 + 1) % 1; Q.push([x, -18 * (1 - Math.cos(Math.pow(f, 1.6) * TAU)) + 6 * Math.sin(x / 210 + j * 2)]); }
      const color = j ? mix(c, SEA[Math.min(4, i + 1)]!, .32) : c; Q.push([B / 2 + 10, 300], [-B / 2 - 10, 300]);
      g.save(); g.translate(0, -8); trace(g, Q); g.shadowColor = 'rgba(8,8,34,.5)'; g.shadowBlur = 12 * K; g.fillStyle = mix(color, '#c4e2d6', .42); g.fill(); g.restore(); card(g, Q, color);
    }, 290)));
    this.rock = Array.from({ length: 6 }, (_, i) => sheet(460, 330, K, g => {
      const r = random(40 + i), n = 2 + i % 3; for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 74 + (r() - .5) * 20, w = 92 + r() * 40, h = (k === (n >> 1) ? 210 : 130) + r() * 50, t = (r() - .5) * .22; shape(g, [[x - w / 2, 14, 1], [x - w * .34 + t * h, -h * .5], [x + t * h, -h, 1], [x + w * .34 + t * h, -h * .5], [x + w / 2, 14, 1]], ['#e0dce4', '#c8ccd8', '#f3ecdf'][(k + i) % 3]!, q => { line(q, [[x + t * h - 4, -h * .8], [x + t * h * .6 - 14, -h * .5], [x - 10, -h * .2]], 5, 'rgba(58,63,96,.28)'); }); }
    }, 60));
    this.fin = sheet(240, 190, K, g => { shape(g, [[-62, 24, 1], [-40, -34], [4, -104], [40, -124, 1], [30, -62], [58, 24, 1]], '#6d7a9c'); for (const k of [0, 1, 2]) line(g, [[-22 + k * 13, -10], [-16 + k * 13, 8]], 5, '#3a3f60'); }, 40);
    this.foam = [0, 1].map(j => sheet(330, 80, K, g => { const Q: number[][] = []; for (let x = -146; x <= 146; x += 8) Q.push([x, -15 * Math.abs(Math.sin((x + 146) / 292 * Math.PI * (4 + j))) * (1 - (x / 190) ** 2) - 2]); card(g, Q.concat([[96, 20], [0, 26], [-96, 20]]), j ? '#7cbcc4' : '#a9d3cf'); }, 34));
    this.barrel = sheet(120, 120, K, g => { shape(g, [[-34, 0], [-42, -34], [-34, -70], [34, -70], [42, -34], [34, 0]], '#b98258', q => { q.strokeStyle = '#4c2c48'; q.lineWidth = 7; for (const y of [-54, -16]) { q.beginPath(); q.moveTo(-50, y); q.lineTo(50, y); q.stroke(); } }); }, 24);
    this.oar = sheet(220, 60, K, g => { card(g, [[0, -4], [96, -4], [96, 4], [0, 4]], '#a8704a'); shape(g, [[84, -13], [104, -15, 1], [106, 14, 1], [84, 12]], '#dcae80'); }, 30);
    this.boats.clear();
  }

  /** Boat from behind: stern in the player colour, in it a pirate with an own hat. */
  private boat(sp: PlayerInfo): Sprite[] {
    const k = `${sp.color}`, cached = this.boats.get(k); if (cached) return cached; const c = COLORS[sp.color]!, h = HATS[sp.color % HATS.length]!, K = this.sky.c.width / this.sky.w, dark = mix(c, INK, .45);
    const pirate = sheet(200, 230, K, g => {
      shape(g, [[-34, 24, 1], [-40, -24], [-24, -52], [24, -52], [40, -24], [34, 24, 1]], dark); shape(g, oval(0, -76, 27, 29, 18) as P[], SKIN[sp.color % SKIN.length]!);
      if (h === 'bandana') { shape(g, [[-31, -78, 1], [-28, -106], [0, -116], [28, -106], [31, -78, 1], [0, -84]], c); shape(g, [[8, -84], [34, -76], [44, -52, 1], [24, -60], [14, -50, 1]], c); }
      if (h === 'tricorn') { shape(g, [[-62, -86, 1], [-36, -100], [-24, -128], [24, -128], [36, -100], [62, -86, 1], [0, -78]], INK); line(g, [[-54, -88], [0, -82], [54, -88]], 6, '#ffd670'); }
      if (h === 'straw') { shape(g, oval(0, -90, 56, 13, 22) as P[], '#f6d58a'); shape(g, [[-28, -92, 1], [-22, -122], [22, -122], [28, -92, 1]], '#ffe9a8', q => { q.fillStyle = dark; q.fillRect(-40, -104, 80, 9); }); }
      if (h === 'cap') { shape(g, [[-30, -80, 1], [-30, -108], [0, -132], [30, -108], [30, -80, 1]], c, q => { q.fillStyle = mix(c, '#fbf0d6', .55); q.fillRect(-40, -92, 80, 14); }); card(g, oval(0, -134, 11, 11, 14), '#fbf0d6'); }
      if (h === 'topHat') { shape(g, [[-46, -84, 1], [46, -84, 1], [44, -94, 1], [-44, -94, 1]], '#4a2648'); shape(g, [[-26, -92, 1], [-30, -138, 1], [30, -138, 1], [26, -92, 1]], '#4a2648', q => { q.fillStyle = c; q.fillRect(-40, -108, 80, 10); }); }
    }, 60);
    const hull = sheet(260, 170, K, g => {
      shape(g, [[-84, -62, 1], [-78, -10], [-46, 26], [0, 34], [46, 26], [78, -10], [84, -62, 1], [0, -50]], c, q => { for (const y of [-34, -10, 12]) line(q, [[-90, y - 8], [0, y], [90, y - 8]], 4, 'rgba(27,24,54,.30)'); });
      shape(g, [[-94, -74, 1], [0, -60], [94, -74, 1], [92, -56, 1], [0, -42], [-92, -56, 1]], '#7e4732');
    }, 60);
    const b = [pirate, hull]; this.boats.set(k, b); return b;
  }

  // ---------------------------------------------------------------- Picture
  draw(w: ReefWorld | null, crew: PlayerInfo[], t: number, dt: number, calm: boolean): void {
    const g = this.cv.getContext('2d', { alpha: false })!, W = this.W, k = this.cv.height / 1080, distance = w ? w.distance : t * 2.2;
    this.shake = Math.max(0, this.shake - dt * 2.6); const amp = calm ? 0 : this.shake * this.shake * 16;
    g.setTransform(k, 0, 0, k, this.cv.width / 2 + Math.sin(t * 61) * amp * k, Math.sin(t * 47) * amp * k);
    stamp(g, this.sky, 0, HORIZON);
    for (let i = 0; i < 3; i++) { const b = W + 900; stamp(g, this.clouds[i]!, ((t * (5 + i * 3) + i * 900) % b + b) % b - b / 2, [330, 250, 350][i]!, [.8, .6, 1][i]!); }

    // Everything by depth: waves, obstacles, boats
    const L: [number, () => void][] = [], first = Math.floor(distance / STRIP) - 2;
    for (let i = 0; i < 28; i++) { const no = first + i, d = no * STRIP - distance; if (d < -6) continue; L.push([d + STRIP * .5, () => this.drawWave(g, no, d, t)]); }
    if (w) {
      fit = 7.4 / w.reef.wide; for (const h of w.obstacles) L.push([h.d, () => this.drawObstacle(g, h, t)]);
      const byId = new Map(crew.map(c => [c.id, c]));
      for (const b of w.boats) {
        const c = byId.get(b.id); if (!c) continue;
        if (b.out !== null && !this.out.has(b.id)) { this.out.add(b.id); this.crash(x_(b.x, b.d), y_(b.d) - 30, COLORS[c.color]!); } else if (b.out === null) this.out.delete(b.id);
        L.push([b.d - .1, () => this.drawBoat(g, b, c, w.time, t)]);
      }
    }
    L.sort((a, b) => b[0] - a[0]); for (const [, f] of L) f();
    if (w) this.drawSigns(g, w.boats, crew);
    for (const p of this.splashes) { p.t += dt; p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = 1 - smooth(.6, 1.1, p.t); g.fillStyle = p.c; g.beginPath(); g.moveTo(-p.s, -p.s * .5); g.lineTo(p.s * .8, -p.s * .7); g.lineTo(p.s, p.s * .6); g.lineTo(-p.s * .7, p.s * .7); g.fill(); g.restore(); }
    this.splashes = this.splashes.filter(p => p.t < 1.1);
  }

  private drawWave(g: G, no: number, d: number, t: number): void {
    const s = s_(d), f = sat((1 - s) / .78) * 4, i = 4 - Math.min(4, f), a = Math.floor(i), S = this.strips[((no % 2) + 2) % 2]!, x = Math.sin(no * 2.4 + t * .5) * 60 * s, y = y_(d) + 26 * s + Math.sin(t * 1.3 + no) * 4 * s, z = Math.max(s, .72);
    stamp(g, S[a]!, x, y, z, s); if (i > a && a < 4) { g.globalAlpha = i - a; stamp(g, S[a + 1]!, x, y, z, s); g.globalAlpha = 1; }
  }

  private drawObstacle(g: G, h: Obstacle, t: number): void {
    const s = s_(h.d), x = x_(h.x, h.d), y = y_(h.d), rise = smooth(SIGHT + 1, SIGHT - 5, h.d), flap = rise >= 1 ? 1 : rise * (1 + .25 * Math.sin(rise * Math.PI));
    if (h.kind === 'rock') { const b = this.rock[h.id % this.rock.length]!, q = h.r * UNIT * 2 / 210 * s; stamp(g, b, x, y + 12 * s, h.id % 2 ? q : -q, q * flap); stamp(g, this.foam[h.id % 2]!, x, y + 16 * s, q * .92, q * .92); }
    else { const q = s * .92, sway = Math.sin(t * 7 + h.id) * .06; stamp(g, this.fin, x, y + 16 * s, h.v > 0 ? q : -q, q * flap, sway); stamp(g, this.foam[1]!, x, y + 16 * s, q * .5, q * .6); }
  }

  private drawBoat(g: G, b: Boat, c: PlayerInfo, time: number, t: number): void {
    const [pirate, hull] = this.boat(c) as [Sprite, Sprite], s = s_(b.d) * .66, x = x_(b.x, b.d), y = y_(b.d);
    if (b.out !== null) {                               // The boat sinks, the pirate floats away on a barrel
      const q = time - b.out; g.save(); g.beginPath(); g.rect(x - 300, y - 400, 600, 414); g.clip(); if (q < 1.2) stamp(g, hull, x - 40 * q, y + 20 + q * q * 190 * s, s, s, -.5 * q); const bob = Math.sin(t * 4) * 5; stamp(g, this.barrel, x + 6, y + 30 * s + bob, s * 1.2, s * 1.2, Math.sin(t * 2.4) * .12); stamp(g, pirate, x + 6, y - 52 * s + bob, s, s, Math.sin(t * 2.4) * .16); g.restore(); stamp(g, this.foam[1]!, x, y + 12, s * .8); return;
    }
    const lean = b.v / 10, bob = Math.sin(t * 3.1 + c.color * 1.7) * 4, turn = lean * .24 + Math.sin(t * 1.9 + c.color) * .03, stroke = Math.sin(t * 5.2 + c.color);
    for (const k of [-1, 1]) { g.save(); g.translate(x + k * 62 * s, y - 26 * s + bob); g.scale(k * s, s); g.rotate(.30 + stroke * .22 + lean * k * .3); g.drawImage(this.oar.c, -this.oar.ox, -this.oar.oy, this.oar.w, this.oar.h); g.restore(); }
    stamp(g, pirate, x + Math.sin(turn) * 26, y - 30 * s + bob, s, s, turn * 1.5); stamp(g, hull, x, y + bob, s, s, turn); stamp(g, this.foam[0]!, x, y + 14 * s, s * .72);
  }

  /** Each name sign is below its boat. The signs of the near boats come last. */
  private drawSigns(g: G, boats: Boat[], crew: PlayerInfo[]): void {
    for (const b of [...boats].sort((p, q) => q.d - p.d)) {
      const c = crew.find(q => q.id === b.id); if (!c || b.out !== null) continue;
      const n = c.here ? c.name : `${c.name} …`, y = y_(b.d) + 26 * s_(b.d);
      g.save(); g.translate(x_(b.x, b.d), y); g.font = '600 27px "Barlow Semi Condensed", sans-serif'; const w = g.measureText(n).width / 2 + 26;
      card(g, [[-w, 0], [w - 2, -2], [w, 32], [-w + 3, 34]], '#fbf0d6', undefined, .7); g.fillStyle = COLORS[c.color]!; g.strokeStyle = 'rgba(27,24,54,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(-w + 17, 16, 9, 0, TAU); g.fill(); g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; g.fillText(n, 10, 26); g.restore();
    }
  }

  private crash(x: number, y: number, c: string): void {
    this.shake = 1; this.onCrash();
    for (let i = 0; i < 34; i++) { const a = -Math.PI * Math.random(), v = 260 + Math.random() * 640; this.splashes.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - .5) * 14, t: 0, s: 6 + Math.random() * 14, c: [c, '#a8704a', '#c4e2d6', '#7cbcc4', '#fbf0d6'][i % 5]! }); }
  }

  newRound(): void { this.out.clear(); this.splashes = []; }
}
