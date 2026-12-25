// The graphic novel: calm areas, one hard shadow, a thin edge of light, dark ink. The figures are adults with a neck, long legs and faces that show what they feel.
// paintbox.js uses this file for painting style 5. That is the style of the game.
import { INK, SN, TAU, box, ell, lerp, lineCol, lum, mix, mug, reseed, rgba, rr, sat, scale, sheet, smooth, sp, trace, vol, type FormOptions, type G2, type Look, type Palette, type Parts, type Point, type Puppet, type Sheet, type Tones } from './paintbox.js';
import { form } from './paintbox.js';

// ---------------------------------------------------------------- The style
let people = 0;
/** Figures get a brighter edge than things. So the eye finds them first. */
export function asPeople<T>(paint: () => T): T { people++; try { return paint(); } finally { people--; } }
const DARK = '#1a1422', LIT = '#ead6ae', SOLE = '#170e1e', NIGHT = '#0c0a12';
/** A line of ink with one width */
export function novelInk(g: G2, P: readonly Point[], w = 4, col: string = INK, closed = true): void {
  const [c, a] = lineCol(col); if (a < .12) return; g.save(); g.globalAlpha = Math.min(1, a + .2); g.strokeStyle = lum(c) > .22 ? SN(c) : INK; g.lineJoin = g.lineCap = 'round'; g.lineWidth = Math.max(1.2, w * .62); trace(g, P, closed); g.stroke(); g.restore();
}
/** One area: its colour, a hard shadow on the right, light on the left edge. o.f is the width of the shadow. */
export function novelForm(g: G2, P: readonly Point[], o: FormOptions): void {
  const [x0, y0, x1, y1] = box(P), m = vol(P), c = SN(mix(o.c[0]!, o.c[1]!, .45)), solid = !o.raw && o.ink !== 0 && m > 5, f = o.f ?? Math.min(24, m * .24), lw = Math.max(1.5, (o.ink ?? 5) * .62);
  const line = (col: string, w: number, x: number, y: number, a = 1): void => { g.save(); g.lineJoin = 'round'; g.globalAlpha *= a; g.strokeStyle = col; g.lineWidth = w; g.translate(x, y); trace(g, P); g.stroke(); g.restore(); };
  if (solid) { line(LIT, lw + 1.5, -1.35, -.95, people ? .78 : .34); line(INK, lw + 1.2, .9, .7); }
  g.save(); trace(g, P); g.fillStyle = solid && f ? mix(c, DARK, .46) : c; g.fill(); g.clip(); if (solid && f) { g.save(); g.translate(-f, -f * .20); trace(g, P); g.fillStyle = c; g.fill(); g.restore(); }
  if (solid) { const G = g.createLinearGradient(x0, y0, x0 + (x1 - x0) * .3, y1); G.addColorStop(0, 'rgba(255,240,214,.08)'); G.addColorStop(.5, 'rgba(255,240,214,0)'); G.addColorStop(1, 'rgba(10,8,20,.22)'); g.fillStyle = G; g.fillRect(x0, y0, x1 - x0, y1 - y0); }
  if (o.in) o.in(g, x0, y0, x1 - x0, y1 - y0); g.restore(); if (solid) line(INK, lw, 0, 0);
}
const curve = (P: readonly Point[]): number[][] => sp(P, false);
function area(g: G2, P: readonly Point[], c: string, w = 0): void { trace(g, P); g.fillStyle = c; g.fill(); if (w) { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); } }
function line(g: G2, P: readonly Point[], w: number, c = INK, a = 1): void { g.save(); g.globalAlpha *= a; g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; trace(g, P, false); g.stroke(); g.restore(); }
const shade = (c: Tones, k: number): Tones => [mix(c[0], NIGHT, k), mix(c[1], NIGHT, k), c[2]];

// ---------------------------------------------------------------- The parts of a figure
/** From the hip to the ground, and the size of a head */
const LEGS = 108, HEAD = .80;
/** The middle of the head above the shoulders, and the point of the hat above the middle of the head. 1 is half of the head. */
const HEAD_UP = 1.34, HAT_UP = .25;
/** The body of a look. All looks of the paper figures work here too, but fat and thin, tall and short are not so far apart. */
function build(o: Look) {
  const H = o.h ?? 1, less = (v: number | undefined, k: number): number => 1 + ((v ?? 1) - 1) * k, hd = less(o.head, .6) * HEAD;
  return { W: less(o.w, .52), TH: 78 + (H - 1) * 32, hd, w: 38 * hd * less(o.hw, .6), h: 42 * hd * less(o.hh, .6), J: less(o.jaw, .55), fs: .90 + (H - .70) * .16 };
}
/** Where the hands are, seen from the shoulders: when they hold a sheet over the head, and when one hand lifts something. */
const HOLD = { x: 45, up: 78 }, LIFT_UP = { x: 46, up: 54 };
/** The middle of the sheet while somebody paints: next to the middle of the body, and so much of the body below the shoulders */
const SHEET = { x: 16, down: .56 };
/** The same places on the stage, in drawing points: [to the front, above the feet] */
export const reach = (o: Look): Record<'hold' | 'raise' | 'paint', readonly [number, number]> => { const { TH, fs } = build(o), at = (x: number, y: number) => [x * fs, (LEGS + TH + y) * fs] as const; return { hold: at(0, HOLD.up), raise: at(LIFT_UP.x, LIFT_UP.up), paint: at(SHEET.x, -TH * SHEET.down) }; };
/** How high the chin is above the feet, in drawing points */
export const chinHeight = (o: Look): number => { const { TH, h, fs } = build(o); return (LEGS + TH + h * .20) * fs; };
/** Where a hat sits: how high its point is above the feet, and half of the width and of the height of the head, in drawing points */
export const hatSeat = (o: Look): { up: number; w: number; h: number } => { const { TH, w, h, fs } = build(o); return { up: (LEGS + TH + h * (HEAD_UP + HAT_UP)) * fs, w: w * fs, h: h * fs }; };
/** The skin is the brightest part of a figure, so everybody finds the face from the sofa. */
function bright(c: string): string { const q = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), L = (q[0]! * .3 + q[1]! * .59 + q[2]! * .11) / 255, k = Math.min(1.12, 250 / Math.max(...q)); return mix('#' + q.map(v => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0')).join(''), '#ee9c68', .10 + .16 * L); }

export const novelParts = (look: Look): Parts => asPeople(() => {
  const sk = look.skin.map(bright) as unknown as Tones, o: Look = { ...look, skin: sk }, { W, TH, hd, w, h, J, fs } = build(o), coat = SN(mix(o.coat[0], o.coat[1], .45)), skin = SN(mix(sk[0], sk[1], .45)), low = o.skirt ? 84 : 10, nz = o.nose?.[0] ?? 16; reseed(o.s);
  const at = (ww: number, hh: number, ox: number, oy: number, fn: (g: G2) => void): Sheet => { const [c, g] = sheet(ww, hh, scale() * 1.35); g.translate(ox, oy); fn(g); c.ox = ox; c.oy = oy; return c; };
  const torso = at(220, TH + 150, 110, TH + 34, g => {
    form(g, sp([[-8, -TH - 26, 1], [12, -TH - 26, 1], [13, -TH + 6, 1], [-9, -TH + 6, 1]]), { c: [mix(sk[0], sk[1], .75), sk[1], sk[2]], ink: 4, f: 9 });   // the neck
    form(g, sp([[-30 * W, 10 - TH], [-13 * W, -2 - TH], [2, -4 - TH], [16 * W, -2 - TH], [32 * W, 9 - TH], [33 * W, -TH * .62], [26 * W, -16], ...(o.skirt ? [[30 * W, 20], [37 * W, low, 1], [-34 * W, low, 1], [-28 * W, 20]] : [[28 * W, low, 1], [-26 * W, low, 1]]), [-24 * W, -16], [-31 * W, -TH * .62]]), { c: o.coat, ink: 5, f: 12 * W, in: G => {
      if (o.stripes) {
        G.save(); G.globalAlpha = .8; G.fillStyle = SN(o.stripes); for (let y = -TH + 8; y < -18; y += 13) G.fillRect(-60, y, 120, 4.5); G.globalAlpha = .34; area(G, [[21 * W, -TH - 10], [60, -TH - 10], [60, 20], [18 * W, 20]], NIGHT); G.restore();
        area(G, sp([[-10, -TH - 8, 1], [2, -TH + 8], [15, -TH - 8, 1]]), SN(sk[1]), 2.6);
      } else if (!o.front) {   // an open coat over a shirt, and for some a strap over the chest
        area(G, [[-6, -TH - 8], [15, -TH - 8], [12, -14], [1, -14]], SN(mix(o.shirt ?? '#cfc4a4', '#8a8078', .22)));
        area(G, [[-6, -TH - 8], [-19 * W, -TH + 12], [-9, -TH + 30], [1, -14], [-1, -14]], mix(coat, '#ffffff', .10), 2.2); area(G, [[15, -TH - 8], [24 * W, -TH + 12], [18, -TH + 30], [12, -14], [13, -14]], mix(coat, NIGHT, .18), 2.2);
        if (o.s % 3 === 0) { const P = [[-30 * W, -TH + 20], [-4, -20]]; line(G, P, 7); line(G, P, 4, SN('#6a4630')); }
      }
      if (o.front) o.front(G, TH); if (!o.skirt) { G.fillStyle = INK; G.fillRect(-70, -16, 140, 14); G.fillStyle = SN('#4a2f24'); G.fillRect(-70, -14, 88, 10); G.fillStyle = '#c99a3c'; G.fillRect(1, -16.5, 14, 14); G.fillStyle = INK; G.fillRect(5, -12.5, 6, 6); }
    } });
  });
  const tail = o.long && !o.skirt ? at(180, 150, 90, 24, g => form(g, sp([[-24 * W, -14, 1], [25 * W, -14, 1], [33 * W, 40], [37 * W, 82, 1], [-36 * W, 80, 1], [-31 * W, 40]]), { c: shade(o.coat, .30), ink: 5, f: 18 })) : null;
  const ex = w * .34, ey = -h * .06, nl = 3.2 + nz * .21;
  const face = (G: G2): void => {
    G.fillStyle = skin; G.fillRect(-w * 1.4, -h * 1.4, w * 2.8, h * 2.8); area(G, sp([[w * .74, -h * 1.2, 1], [w * .72, -h * .4], [w * .92, h * .02], [w * .78, h * .46], [w * .48, h * .84], [w * .04, h * 1.3, 1], [w * 1.3, h * 1.3, 1], [w * 1.3, -h * 1.2, 1]]), mix(skin, '#3a1c24', .30));
    G.globalAlpha = .10; area(G, sp([[-w * .9, h * .30], [-w * .30, h * .44], [-w * .02, h * .86], [-w * .2, h * 1.2], [-w * 1.1, h * 1.1]]), '#1c1424'); G.globalAlpha = 1;
    if (nz >= 16 && !o.beard) { G.fillStyle = INK; G.globalAlpha = .20; for (let i = 0; i < 60; i++) { const x = rr(-w * .7, w * .8), y = rr(h * .50, h * 1.12); G.fillRect(x, y, 1.1, 1.1); } G.globalAlpha = 1; }   // stubble
    line(G, curve([[-w * .10, h * .30], [-w * .20, h * .46], [-w * .18, h * .62]]), 1.2, INK, o.grin || (o.brow ?? 0) < -.6 ? .5 : .16);
  };
  const head = at(260, 300, 130, 150, g => {
    if (o.back) { g.save(); g.scale(HEAD, HEAD); o.back(g, 0, 0); g.restore(); }
    form(g, sp([[-w * .92, -h * .30], [-w * .56, -h * .98], [w * .44, -h * 1.0], [w * .90, -h * .46], [w * .91, h * .08], [w * .84, h * .46], [w * .54 * J, h * .94], [w * .20, h * 1.14], [-w * .26 * J, h * .94], [-w * .78, h * .40]]), { c: sk, ink: 5, f: 0, in: face }); form(g, ell(-w * .94, h * .14, 6.5 * hd, 10 * hd), { c: sk, ink: 4, f: 2 });
    if (o.beard) o.beard(g, 0, 0, w, h); if (o.s % 2 === 0) { g.strokeStyle = '#c99a3c'; g.lineWidth = 2; g.beginPath(); g.arc(-w * .96, h * .46, 3.6, 0, TAU); g.stroke(); }
  });
  const nose = at(120, 80, 40, 40, g => {
    g.translate(-ex, -ey); area(g, sp([[ex - 3, ey - 5, 1], [ex + 1.5, ey + 1], [ex + nl, ey + 9], [ex + nl - .6, ey + 12.4], [ex - 3.4, ey + 12.6], [ex - 4, ey + 6]]), mix(skin, '#ffe8c8', .16)); line(g, curve([[ex + .6, ey - 2], [ex + 2, ey + 2], [ex + nl, ey + 9], [ex + nl - .6, ey + 12.4], [ex - 2.6, ey + 12.8]]), 2.2);
  });
  const hat = o.hat ? at(300, 220, 160, 170, g => o.hat!(g, 0, 0, w, h)) : null;
  const boot = at(90, 90, 34, 58, g => { form(g, sp([[-12, -34, 1], [12, -34, 1], [12, -8], [20, 0], [25, 8], [24, 14, 1], [-13, 14, 1], [-13, -6]]), { c: ['#5a4036', '#3b2a26', SOLE], ink: 4.6, f: 7 }); form(g, sp([[-14, -38, 1], [14, -38, 1], [14, -28, 1], [-14, -28, 1]]), { c: ['#7a5844', '#5a3f32', SOLE], ink: 4, f: 7 }); });
  const pet = o.pet ? at(110, 130, 55, 118, g => o.pet!(g, 0, 0)) : null;   // sits on the shoulder, the foot point is at its feet
  return { torso, tail, head, nose, hat, boot, pet, W, TH, w, h, hd, ex, ey, o, fs };
});

// ---------------------------------------------------------------- A figure that moves
/** An arm or a leg from a to b: two straight halves with a round joint, thinner to the end. l: length of one half, bend: to which side the joint goes. The answer is the real end. */
function limb(g: G2, a: Point, b: Point, l: number, bend: number, c: Tones, w0: number, w1: number, f: number, cap = false): [number, number] {
  let dx = b[0]! - a[0]!, dy = b[1]! - a[1]!; const d = Math.hypot(dx, dy) || 1, m = Math.min(d, l * 1.985); dx /= d; dy /= d; const end: [number, number] = [a[0]! + dx * m, a[1]! + dy * m], q = Math.sqrt(Math.max(0, l * l - m * m / 4)) * bend;
  const mid = [(a[0]! + end[0]) / 2, (a[1]! + end[1]) / 2] as const, k = [mid[0] + dy * q, mid[1] - dx * q] as const, L: number[][] = [], R: number[][] = [], N = 18, turn = .36, near = [lerp(k[0], a[0]!, turn), lerp(k[1], a[1]!, turn)] as const, on = [lerp(k[0], end[0], turn), lerp(k[1], end[1], turn)] as const;
  for (let i = 0; i <= N; i++) {
    const t = i / N, v = sat((t - .27) / .46), u = 1 - v, straight = t < .27 ? t / .27 : t > .73 ? (t - .73) / .27 : -1; let x = u * u * near[0] + 2 * u * v * k[0] + v * v * on[0], y = u * u * near[1] + 2 * u * v * k[1] + v * v * on[1]; if (straight >= 0) { const [p, q] = t < .5 ? [a, near] : [on, end]; x = lerp(p[0]!, q[0]!, straight); y = lerp(p[1]!, q[1]!, straight); }
    const X = u * (k[0] - a[0]!) + v * (end[0] - k[0]), Y = u * (k[1] - a[1]!) + v * (end[1] - k[1]), n = Math.hypot(X, Y) || 1, r = lerp(w0, w1, t) / 2; L.push([x - Y / n * r, y + X / n * r]); R.push([x + Y / n * r, y - X / n * r]);
    if (!i && cap) { const s = Math.atan2(-Y, -X); for (let j = 5; j > 0; j--) { const e = s + (j / 6 - .5) * Math.PI; R.unshift([x + Math.cos(e) * r, y + Math.sin(e) * r]); } }
  }
  form(g, L.reverse().concat(R), { c, ink: 4.6, f }); return end;
}
/** The feeling of a figure. The mood of the game comes first, then the strong feeling that some looks have. */
const feelingOf = (p: Puppet, o: Look, cheers: boolean): string => p.mood || ((o.brow ?? 0) < -.8 ? 'rage' : (o.mouth ?? 0) <= -8 ? 'fear' : cheers || (o.mouth ?? 0) >= 10 ? 'joy' : '');

export const drawNovel = (g: G2, p: Puppet): void => asPeople(() => {
  const { torso, tail, head, nose, hat, boot, pet, W, TH, w, h, ex, ey, o, fs } = p.p, t = p.t, run = sat(Math.abs(p.v) / 160), sit = p.mode === 'sit', talk = !!p.text && p.said < p.text.length, ch = p.cheer > 0 ? Math.min(1, p.cheer * 5) : 0, dk = p.duck > 0 ? Math.min(1, p.duck * 6) : 0, md = feelingOf(p, o, ch > 0), hips = md === 'rage' && !talk && !run && !ch && p.row === null;
  const img = (c: Sheet, x: number, y: number, r = 0, sx = 1, sy = 1): void => { g.save(); g.translate(x, y); g.rotate(r); g.scale(sx, sy); g.drawImage(c, -c.ox, -c.oy, c.w, c.h); g.restore(); };
  const breathe = Math.sin(t * 2.3) * (1 - run), bob = run * Math.abs(Math.sin(p.ph * TAU)) * 7 - dk * 40; g.save(); g.translate(p.x, -p.y); g.scale(p.dir * p.S * fs * (1 + p.sq * .7), p.S * fs * (1 - p.sq));
  const hip = -LEGS - bob * .9 + breathe * .5, lean = run * .10 + (p.air ? .08 : 0) + (talk ? Math.sin(t * 5) * .015 : 0) - ch * .04, side = [1, -1] as const, sw = Math.sin(p.ph * TAU);

  // Legs. 0 is the near one, 1 the far one.
  const foot = (i: 0 | 1): [number, number, number] => {
    if (sit) return [22 + i * 12, -6 + i * 2, .15]; if (p.air) return p.vy > 0 ? [i ? -20 : 16, -20 + i * 14, i ? .7 : .1] : [i ? -14 : 22, -10 - i * 6, i ? .35 : -.25];
    const q = (p.ph + i * .5) % 1, st = 42, k = (q - .5) * 2, [x, y, a] = q < .5 ? [lerp(st, -st, q * 2), 0, 0] : [lerp(-st, st, smooth(0, 1, k)), -Math.sin(k * Math.PI) * 26, lerp(.6, -.3, k)]; return [lerp((i ? -14 : 13) * W, x, run), y * run, a * run];
  };
  const leg = (i: 0 | 1): void => {
    const f = foot(i), a = [side[i] * 12 * W, hip + 4], c = i ? shade(o.pants, .22) : o.pants;
    if (o.peg && !i) { const k = [lerp(a[0]!, f[0], .46), lerp(a[1]!, f[1], .46)]; form(g, [[k[0]! - 5, k[1]! - 4], [k[0]! + 5, k[1]! - 4], [f[0] + 4, f[1] - 1], [f[0] - 4, f[1] - 1]], { c: ['#b98a5c', '#9a6c46', '#5a3a2c'], ink: 4, f: 3 }); limb(g, a, k, 30, 0, c, 22 * W, 19, 6); return; }
    const e = limb(g, a, [f[0], f[1] - 24], lerp(LEGS * .5, 25, dk), dk ? side[i] : run || p.air ? 1 : 0, c, 23 * W, 18, 7); img(boot, e[0] + 1, e[1] + 10, f[2]);
  };

  // Arms. Each line is one pose, and the last one that fits wins. Both arms are always behind the body, so each hand stays next to it.
  const top = hip - TH, hand = (i: 0 | 1): readonly [number, number] => {
    const s = side[i], x = s * 38 * W, y = hip + 6 + breathe * 1.5; let q: [number, number] = [lerp(x, s * 34 * W - s * sw * 16 + 4, run), lerp(y, hip - 8 - Math.abs(sw) * 8, run)];
    if (p.air) q = [s * 84 * W, top - 4 - (p.vy > 0 ? 26 : -14)]; if (talk && !run) { const k = Math.sin(t * 6.1 + i * 2.1), m = Math.sin(t * 2.7 + i); q = i ? [x + m * 3, y - Math.max(0, m) * 6] : [62 + k * 9, top + TH * .46 - k * 11 - p.op * 7]; }
    if (sit) q = [s * 46 * W, hip - 26]; if (p.mode === 'mug' && !i && !talk) { const k = smooth(.55, .8, Math.sin(t * .9)); q = [lerp(54, 40, k), lerp(hip - 34, top - 14, k)]; }
    if (ch) q = [lerp(q[0], s * 62 * W + Math.sin(t * 17 + i) * 6, ch), lerp(q[1], top - 46 + Math.sin(t * 15) * 9, ch)]; if (dk) q = [lerp(q[0], s * (w + 6), dk), lerp(q[1], top - h * .9, dk)];
    if (p.row !== null) { const k = Math.sin(p.row * TAU) * .5 + .5; q = [s * lerp(50, 45, k) * W + 2, lerp(hip - 2, top + TH * .62, k)]; }   // both hands at the oars: reach forward, pull back
    if (hips) q = [s * 29 * W, hip - 10]; if (md === 'fear' && !talk && !ch && !p.arms) q = [s * (w + 5) + 3 + Math.sin(t * 31 + i) * 2, top - h * .45]; if (p.mood === 'relief' && !i) q = [w + 5, top - h * 1.1];
    if (p.arms === 'hold') q = [s * HOLD.x, top - HOLD.up]; if (p.arms === 'raise') q = i ? [s * 29 * W, hip - 10] : [LIFT_UP.x, top - LIFT_UP.up]; if (p.arms === 'paint') q = i ? [SHEET.x - 40, top + TH * SHEET.down + 8] : [SHEET.x + 30 + Math.cos(t) * 9, top + TH * SHEET.down - 38 - Math.sin(t) * 7]; return q;
  };
  const arm = (i: 0 | 1): (() => void) => {
    const a = [side[i] * 25 * W + lean * TH * .9, top + 14] as const, H = hand(i), up = H[1] < a[1], far = Math.hypot(H[0] - a[0], H[1] - a[1]), akimbo = hips || (p.arms === 'raise' && i === 1), low = up || (!i && (talk || p.mode === 'mug')), brush = p.arms === 'paint' && !i;
    const e = limb(g, a, H, Math.min(p.arms === 'hold' ? 50 : 39 + TH * .05, Math.max(26, far * (p.arms === 'hold' ? .53 : low ? .60 : akimbo ? .70 : p.row !== null ? .53 : .508))), low && !brush ? -side[i] : side[i], shade(o.coat, .10), 24, 17, 6, true), q = Math.atan2(e[1] - a[1], e[0] - a[0]);
    return () => {
      if (o.hook && !i && !brush) { g.save(); g.translate(e[0], e[1]); g.rotate(q); form(g, [[-5, -11], [9, -9], [9, 9], [-5, 11]], { c: ['#7a5844', '#5a3f32', SOLE], ink: 4, f: 4 }); g.lineCap = 'round'; for (const [c, lw] of [[INK, 8], ['#aeb6c2', 4.4]] as const) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(9, 0); g.lineTo(16, 0); g.arc(24, 9, 11.4, -2.36, 2.0); g.stroke(); } g.restore(); return; }
      if (brush) { line(g, [[e[0] - 7, e[1] + 14], [e[0] + 13, e[1] - 27]], 8); line(g, [[e[0] - 7, e[1] + 14], [e[0] + 13, e[1] - 27]], 4, '#c08a5e'); }
      if (!i && p.mode === 'mug') mug(g, e[0] + 24, e[1] + 10, .82, -1); form(g, ell(e[0] + Math.cos(q) * 4, e[1] + Math.sin(q) * 4, 9.4, 8.6, q, 18), { c: o.skin, ink: 4, f: 3.4 });
    };
  };
  // The hands come after the head when they are next to the face.
  const hands = [arm(1), arm(0)], face = md === 'fear' || p.mood === 'relief' || dk > 0 || p.mode === 'mug'; if (!face) for (const f of hands) f(); if (tail) img(tail, 0, hip, lean * .5 + run * .06); if (o.skirt && !run) for (const i of [1, 0] as const) { const f = foot(i); img(boot, f[0] + 1, f[1] - 14, f[2]); } else { leg(1); leg(0); } img(torso, 0, hip, lean, 1 + breathe * .006, 1 + breathe * .008);

  // The head: eyes, nose, mouth, hat
  const ny = hip - TH - h * HEAD_UP + dk * 14 + (md === 'sad' ? 5 : 0) + (run ? Math.sin(p.ph * TAU * 2 + .6) * 1.6 : 0), nod = (talk ? Math.sin(t * 7.3) * .025 + Math.sin(t * 3.1) * .03 : Math.sin(t * 1.1) * .018) - ch * .10 + lean * .25 + (md === 'sad' ? .10 : md === 'relief' ? -.07 : md === 'joy' && !ch ? -.06 : 0), cross = !!o.grin || (o.brow ?? 0) < -.6;
  g.save(); g.translate(lean * TH * 1.15 + 2, ny + h * 1.1); g.rotate(nod); g.translate(0, -h * 1.1 - p.op); img(head, 0, 0); eyes(g, p, md, cross, ch > 0, talk, p.blink < 0 || dk > .5 || md === 'relief' || (md === 'joy' && !(talk && p.op < .3))); img(nose, ex, ey);
  g.save(); g.translate(w * .34, h * .64); g.scale(HEAD * .92, HEAD * .92); const open = Math.max(p.op, p.air ? .5 : 0); if (o.grin) ironMouth(g, md, open); else mouth(g, md, open, p.vis, o, cross, !!p.text); g.restore();
  if (md === 'fear') { sweat(g, -w * .66, -h * .26, 1); sweat(g, -w * .50, h * .30, .8); } if (md === 'relief') sweat(g, -w * .62, -h * .22, 1);
  if (hat) img(hat, 0, -h * HAT_UP - Math.max(0, p.hatY), p.hatY * -.012); g.restore(); if (pet) img(pet, -25 * W + lean * TH, hip - TH + 5 + breathe, Math.sin(t * 2.3) * .04, .8, .8); if (face) for (const f of hands) f(); g.restore();
});

// ---------------------------------------------------------------- Faces
const TEETH = '#d6c296', GUM = '#6e2a28', THROAT = '#260c0e';
const BROWS: Record<string, number> = { fear: .95, sad: .95, grim: -.75, rage: -1.15, joy: .30, relief: .55 }, LIDS: Record<string, number> = { fear: 1.18, sad: .56, grim: .52, rage: .66 }, LIFT: Record<string, number> = { fear: 5, sad: 2, relief: 4, joy: 4, grim: -1.4, rage: -1.4 };
/** Narrow eyes, turned a little to the side */
function eyes(g: G2, p: Puppet, md: string, cross: boolean, cheers: boolean, talk: boolean, shut: boolean): void {
  const { w, h, ey, o } = p.p, skin = SN(mix(o.skin[0], o.skin[1], .45)), brow = BROWS[md] ?? (cross ? (o.brow ?? -.2) * .7 - .16 : (o.brow ?? -.2) * .30 + .20), lash = o.hair ? mix(SN(mix(o.hair[1], o.hair[2], .5)), '#120d14', .25) : mix(skin, '#120d14', .88);
  for (const [X, r, side] of [[-w * .08, w * .315, -1], [w * .66, w * .245, 1]] as const) {
    if (o.patch && side < 0) { line(g, [[-w * .92, -h * .36], [X, ey - 1], [w * .86, -h * .40]], 2); area(g, sp([[X - 7.4, ey - 5], [X + 6.6, ey - 5.4], [X + 6, ey + 3], [X, ey + 7.6], [X - 6, ey + 4]]), INK); line(g, [[X - 6.6, ey + 1], [X - 6.6, ey - 4], [X + 3, ey - 4.6]], 1, '#ffebc8', .3); continue; }
    const k = cheers ? .66 : LIDS[md] ?? (cross ? .64 : .84), up = (LIFT[md] ?? (cross ? 0 : 2)) + (talk ? p.op * 1.6 : 0), top = ey - r * k * 1.15, low = ey + r * k * (cross ? .85 : .66); g.fillStyle = mix(skin, '#1c1424', .34); g.globalAlpha = .22; g.beginPath(); g.ellipse(X, ey - 1.4, r * 1.2, r * .82, 0, 0, TAU); g.fill(); g.globalAlpha = 1; g.lineCap = 'round';
    if (shut) { const joy = md === 'joy'; g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.moveTo(X - r, ey + .6); g.quadraticCurveTo(X, ey + (joy ? -r * 1.05 : 4), X + r, ey + (joy ? .6 : 0)); g.stroke(); if (joy) { g.lineWidth = 1.4; g.globalAlpha = .5; g.beginPath(); g.moveTo(X - r * .7, ey + r * .42); g.quadraticCurveTo(X, ey + r * .02, X + r * .7, ey + r * .42); g.stroke(); g.globalAlpha = 1; } }
    else {
      const x = X + r * .18 + p.look * 1.3, y = ey - .4 + (md === 'sad' ? r * .16 : 0), dot = (c: string, a: number, b: number, R: number): void => { g.fillStyle = c; g.beginPath(); g.arc(a, b, R, 0, TAU); g.fill(); };
      g.beginPath(); g.moveTo(X - r, ey + .8); g.quadraticCurveTo(X - r * .1, top - 1, X + r, ey - .6); g.quadraticCurveTo(X + r * .1, low + 1, X - r, ey + .8); g.fillStyle = '#fff6e2'; g.fill(); g.save(); g.clip(); dot('#4a3122', x, y, r * (md === 'fear' ? .36 : md === 'rage' ? .40 : .50)); dot(INK, x, y, r * (md === 'fear' || md === 'rage' ? .20 : .30)); dot('#fff', x - r * .14, ey - r * .26, r * .12); g.restore();
      g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.moveTo(X - r * 1.08, ey + 1); g.quadraticCurveTo(X - r * .1, top - 1.2, X + r * 1.1, ey - .4); g.stroke();
    }
    const q = brow * 6.4 * side, Y = ey - r * .98 - 2.6 - up; g.fillStyle = lash; g.beginPath(); g.moveTo(X - r * 1.25, Y - q + (side < 0 ? 1.2 : 0)); g.quadraticCurveTo(X, Y - (cross ? 3 : 7), X + r * 1.25, Y + q); g.lineTo(X + r * 1.2, Y + q + 3.4); g.quadraticCurveTo(X, Y + (cross ? 1.8 : -1.6), X - r * 1.2, Y - q + (cross ? 4.6 : 3.8)); g.closePath(); g.fill();
  }
}
/** The mouth of each feeling. k: how far it is open while somebody speaks, v: the sound */
function mouth(g: G2, md: string, k: number, v: string, o: Look, cross: boolean, speaks: boolean): void {
  /** An open mouth. teeth: how far down the upper row goes */
  const open = (P: readonly Point[], teeth: number, W: number, H: number): void => { const Q = sp(P); area(g, Q, THROAT); g.save(); g.clip(); g.fillStyle = TEETH; g.fillRect(-W - 4, -20, W * 2 + 10, 20 + teeth); if (H) { g.fillStyle = GUM; g.beginPath(); g.ellipse(3, H + 1, W * .55, H * .42, 0, 0, TAU); g.fill(); } g.restore(); trace(g, Q); g.strokeStyle = INK; g.lineWidth = 3.6; g.lineJoin = 'round'; g.stroke(); };
  const bow = (x0: number, y0: number, x: number, y: number, x1: number, y1: number, lw: number, a = 1): void => { g.save(); g.globalAlpha = a; g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x, y, x1, y1); g.stroke(); g.restore(); };
  if (k > .12 && speaks) {
    if (v === 'O') { open(ell(1, 1, 7 + k * 2, 5 + 6 * k), -20, 0, 0); return; }
    const W = 15, H = 4 + 9 * k; if (!cross && md !== 'fear' && md !== 'sad') open([[-W, -4, 1], [0, -2 - H * .2], [W + 2, -7, 1], [W * .82, H * .55], [2, H], [-W * .76, H * .6]], H * .05, W, H); else open([[-W, H * .55, 1], [-W * .55, -H * .55], [W * .55, -H * .8], [W + 2, H * .25, 1], [W * .7, H * .9], [0, H * .8], [-W * .7, H * 1.02]], -H * .22, W, H);
  } else if (md === 'joy' || md === 'relief') { const joy = md === 'joy', W = joy ? 18 : 13, H = joy ? 15 : 8; open([[-W, -5, 1], [0, -2], [W + 2, -9, 1], [W * .86, H * .5], [2, H], [-W * .8, H * .55]], joy ? 2.5 : .5, W, H); bow(-W - 2, -10, -W - 6, -5, -W - 3, 0, 2.2); if (!o.beard) bow(W + 4, -13, W + 8, -8, W + 5, -3, 2.2); }
  else if (md === 'grim' || md === 'rage') {
    const s = md === 'rage' ? 1.12 : .86; open([[-16, 3, 1], [-5, -4], [16, -8, 1], [18, 1], [5, 5], [-13, 9, 1]].map(([x, y, c]) => [x! * s, y! * s, c!]), 20, 22, 0); g.strokeStyle = INK; g.lineWidth = 1.6; g.globalAlpha = .75; g.beginPath(); for (const [x, a, b] of [[-9, -1.5, 7.5], [-2, -5, 6.5], [5, -6.5, 5], [12, -7.5, 3]] as const) { g.moveTo(x * s, a * s); g.lineTo(x * s, b * s); } g.stroke(); g.globalAlpha = 1; bow(-12 * s, 5 * s, 3 * s, 1, 15 * s, -3 * s, 1.7);
  } else if (md === 'fear') open([[-13, 8, 1], [-10, -5], [1, -8], [13, -7], [17, 5, 1], [10, 6], [3, 3], [-5, 7]], -3.5, 14, 0);
  else if (md === 'sad') { bow(-13, 5, 2, -8, 16, 3, 3.8); bow(-3, 8, 2, 7.6, 8, 7, 2, .5); }
  else { const m = o.mouth ?? 4, smiles = !cross && m > 0, c = cross || m < 0 ? m * .8 : 9 + m * .8; bow(-15, c < 0 ? 3 : 0, 2, c * .75, 17, c < 0 ? 4 : -4, 3.8); if (smiles) bow(15, -8, 21, -4, 18, 1, 2.6); else bow(-5, 9, 1, 8.8, 8, 8.5, 2, .5); }
}
/** The mouth of IronTooth: a crooked sneer, old teeth with gaps, and one long tooth of iron that shines */
function ironMouth(g: G2, md: string, k: number): void {
  const low = md === 'joy' ? 12 : 5 + k * 11, w = md === 'rage' ? 22 : 19, P = sp([[-w, 3, 1], [-w * .5, -5], [4, -5.5], [w + 3, -12, 1], [w * .98, low * .35], [w * .45, low + 1], [-w * .35, low + 2.5], [-w * .8, low * .8 + 1]]), OLD = '#d9cba2', BAD = '#b7a679';
  area(g, P, '#1e0c16'); g.save(); g.clip(); if (low > 9) { g.fillStyle = GUM; g.beginPath(); g.ellipse(2, low + 3, w * .5, low * .32, 0, 0, TAU); g.fill(); }
  const tooth = (x0: number, x1: number, root: number, tip: number, c: string): void => { const e = Math.sign(tip - root) * 2; area(g, sp([[x0, root, 1], [x1, root, 1], [x1 - .5, tip - e], [(x0 + x1) / 2, tip], [x0 + .5, tip - e]]), c, 1.3); };
  tooth(-w + 2, -w * .5, -12, 3.4, BAD); tooth(-w * .5 + .6, -3, -12, 4.2, OLD); tooth(9.4, 15.4, -16, 1.2, OLD); tooth(16, w + 3, -18, -1.6, BAD); if (md === 'rage' || low <= 9) for (const [x, q] of [[-12, 7.8], [-5.4, 8.6], [9.6, 9]] as const) tooth(x, x + 6, low + 7, low + 7 - q, BAD);
  const T = sp([[-2, -14, 1], [8.6, -14, 1], [8.2, 4.6], [4.2, 8.2, 1], [-1, 5]]); area(g, T, '#8fa3b6'); g.save(); g.clip(); g.fillStyle = '#5b6c80'; g.fillRect(5.2, -16, 6, 30); g.fillStyle = '#eef6fb'; g.fillRect(-.2, -16, 2.2, 19); g.restore(); trace(g, T); g.strokeStyle = INK; g.lineWidth = 1.9; g.stroke(); g.restore();
  trace(g, P); g.strokeStyle = INK; g.lineWidth = 3.4; g.lineJoin = g.lineCap = 'round'; g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(w + 2, -17); g.quadraticCurveTo(w + 7, -11, w + 4, -5); g.stroke();
}
function sweat(g: G2, x: number, y: number, s: number): void { area(g, sp([[x, y - 6 * s, 1], [x + 3.4 * s, y + s], [x, y + 4.4 * s], [x - 3.4 * s, y + s]]), '#c4e4ec', 1.6); }

// ---------------------------------------------------------------- The sky
/** Night or day: soft colours down to the horizon, a glow around the sun or the moon, and long dry strokes of the brush. (0, my) is the sun. */
export function novelSky(g: G2, p: Palette, W: number, my: number, horizon: number): void {
  const C = p.sky.map(SN), x0 = -W / 2, high = horizon + 80, G = g.createLinearGradient(0, 0, 0, horizon); reseed(12); [C[0]!, C[0]!, C[1]!, C[2]!, C[3]!, mix(C[3]!, C[4]!, .7)].forEach((c, i) => G.addColorStop([0, .10, .34, .58, .82, 1][i]!, c)); g.fillStyle = G; g.fillRect(x0, 0, W, high);
  const glow = (r: number, c: string, a: number, y = my): void => { const B = g.createRadialGradient(0, y, 0, 0, y, r); B.addColorStop(0, rgba(c, a)); B.addColorStop(.35, rgba(c, a * .52)); B.addColorStop(1, rgba(c, 0)); g.fillStyle = B; g.fillRect(-r, 0, r * 2, high); };
  g.save(); g.scale(1.5, 1); glow(620, C[4]!, .62); glow(400, C[5]!, .55); g.restore(); glow(250, p.star ? C[6]! : p.sky[6]!, .85);
  // The brush goes along the horizon. Near the sun its strokes are bright, far away they are dark.
  for (let i = 0; i < 120; i++) { const x = rr(-1300, 1300), y = rr(60, horizon - 6), w = rr(90, 420), h = rr(1.5, 7), d = Math.hypot(x * .7, (y - my) * 1.3), near = sat(1 - d / 640); g.fillStyle = rgba(near > .3 ? C[6]! : i % 3 ? C[1]! : C[4]!, rr(.05, .16) + near * .08); g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * .2, y - h, x + w, y - h * .2); g.quadraticCurveTo(x + w * .1, y + h * .6, x - w, y); g.fill(); }
  if (p.star) for (let i = 0; i < 210; i++) { const x = rr(-1290, 1290), y = rr(10, horizon * .74) * rr(.5, 1), d = Math.hypot(x, y - my); if (d < 190) continue; const r = i % 11 ? rr(.9, 2.1) : rr(2.4, 3.6); g.fillStyle = rgba('#f4ecd8', rr(.35, .95) * sat(d / 420) * (1 - y / horizon * .5)); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); if (i % 23 === 0) { g.fillRect(x - r * 3.4, y - .7, r * 6.8, 1.4); g.fillRect(x - .7, y - r * 3.4, 1.4, r * 6.8); } }
  // The upper edge has one colour. The stage goes on with it above the picture.
  const T = g.createLinearGradient(0, 0, 0, 105); T.addColorStop(0, C[0]!); T.addColorStop(.12, C[0]!); T.addColorStop(1, rgba(C[0]!, 0)); g.fillStyle = T; g.fillRect(x0, 0, W, 105);
  const R = p.star ? 92 : 104, O = p.star ? SN(p.orb[0]!) : mix(p.orb[0]!, '#fff1cc', .5); g.fillStyle = O; g.beginPath(); g.arc(0, my, R, 0, TAU); g.fill();
  if (p.star) { g.save(); g.beginPath(); g.arc(0, my, R, 0, TAU); g.clip(); g.fillStyle = rgba(SN(p.spot ?? '#c9a86a'), .55); for (const [x, y, r] of [[-34, -26, 22], [22, 24, 30], [40, -36, 13], [-22, 44, 12], [-2, -52, 8]] as const) { trace(g, ell(x, my + y, r, r * .86, .3, 12)); g.fill(); } g.fillStyle = rgba(C[1]!, .34); g.beginPath(); g.arc(0, my, R + 2, 0, TAU); g.arc(-22, my - 10, R + 4, 0, TAU, true); g.fill(); g.restore(); }
}
/** Clouds with a hard shadow and a flat torn base. L: x, y, width, height, number of heads, seed. c: light, middle, dark */
export function novelClouds(g: G2, L: readonly (readonly number[])[], c: Tones, back: string): void {
  const [light, mid, dark] = [c[0], mix(c[0], c[1], .55), mix(c[1], c[2], .55)].map(SN) as [string, string, string];
  for (const [x, y, w, h, n, s] of L as readonly (readonly [number, number, number, number, number, number])[]) {
    reseed(s * 13 + 5); const m = n + 5, top = Array.from({ length: m }, (_, i) => { const k = (i + .5) / m; return { x: x + (k - .5) * w * .92 + rr(-.03, .03) * w, r: Math.min(h * .62, w / m * rr(.62, 1.15)) * (.66 + Math.sin(k * Math.PI) * .5), up: h * (.16 + Math.sin(k * Math.PI) ** 1.4 * rr(.52, .86)) }; });
    const heads = (dx: number, dy: number, k: number): void => { g.beginPath(); for (const q of top) { g.moveTo(q.x + dx + q.r * k, y - q.up + dy); g.ellipse(q.x + dx, y - q.up + dy, q.r * k, q.r * k * .74, 0, 0, TAU); } for (const q of top) g.rect(q.x + dx - q.r * .8 * k, y - q.up + dy, q.r * 1.6 * k, q.up - dy); g.fill(); };
    const tails = (c1: string, a: number, more: number): void => { g.fillStyle = rgba(c1, a); for (let i = 0; i < 7; i++) { const W = w * rr(.30, .62), X = x + rr(-.42, .42) * w, Y = y + rr(-h * .10, h * .16) + more, H = rr(5, 12); g.beginPath(); g.moveTo(X - W, Y); g.quadraticCurveTo(X, Y - H, X + W, Y - 1); g.quadraticCurveTo(X, Y + H * .8, X - W, Y); g.fill(); } };
    g.save(); g.fillStyle = rgba(SN(back), .55); heads(w * .07, -h * .05, 1.12); g.fillStyle = INK; g.globalAlpha = .55; heads(1.5, -1, 1.035); g.globalAlpha = 1; g.fillStyle = light; heads(0, 0, 1);
    g.save(); g.beginPath(); for (const q of top) { g.moveTo(q.x + q.r, y - q.up); g.ellipse(q.x, y - q.up, q.r, q.r * .74, 0, 0, TAU); } g.rect(x - w, y - h * .30, w * 2, h * .34); g.clip(); g.fillStyle = mid; heads(w * .012, h * .13, .97); g.fillRect(x - w * .44, y - h * .22, w * .88, h * .3); g.fillStyle = dark; heads(w * .03, h * .36, 1.0); g.fillRect(x - w * .42, y - h * .12, w * .88, h * .2); g.restore();
    tails(dark, .9, 2); tails(mid, .55, h * .04); g.restore();
  }
}
