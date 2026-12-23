// Cut-out paper figures on a flat canvas. This file does not need 3D, so the phone uses the same figures as the TV.
import { paintAunt, type AuntPose } from './aunt.ts';
import { paintGhost } from './ghost.ts';
import { needParts } from './crew.ts';
import './people.ts';
import { INK, Puppet, TAU, parrotParts, type G2, type Sheet } from './paintbox.js';

/** read: somebody reads the pixels again, so the graphics card has nothing to do with it */
interface CutoutOptions { k?: number; border?: number; read?: boolean }
/** Paints something and glues it on cream paper with a small border. (ax, ay) is the pivot in drawing points, k: canvas pixels per point. */
export class Cutout {
  readonly canvas = document.createElement('canvas'); readonly k: number; private border: number;
  private t = document.createElement('canvas'); private g: G2; private q: G2;
  constructor(readonly w: number, readonly h: number, readonly ax: number, readonly ay: number, private paint: (g: G2) => void, o: CutoutOptions = {}) {
    const c = this.canvas; this.k = o.k || 1.45; this.border = o.border ?? 4.2; c.width = this.t.width = Math.ceil(w * this.k); c.height = this.t.height = Math.ceil(h * this.k); const how: CanvasRenderingContext2DSettings = { willReadFrequently: o.read }; this.g = c.getContext('2d', how)!; this.q = this.t.getContext('2d', how)!;
  }
  redraw(): void {
    const { g, q, k, t, canvas: c } = this; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, t.width, t.height); q.setTransform(k, 0, 0, k, this.ax * k, this.ay * k); q.lineCap = q.lineJoin = 'round'; this.paint(q);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height); const r = this.border * k; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.drawImage(t, Math.cos(a) * r, Math.sin(a) * r); }
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fbf0d6'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.drawImage(t, 0, 0);
  }
}
/** The soft shadows of a drawing also colour its cream border. A hard edge makes it paper again. In 3D the alpha test does the same. */
export function hardEdge(c: HTMLCanvasElement): ImageData { const D = c.getContext('2d')!.getImageData(0, 0, c.width, c.height), d = D.data; for (let i = 3; i < d.length; i += 4) { const a = d[i]!; if (a && a < 255) d[i] = Math.max(0, Math.min(255, (a - 128) * 4 + 128)); } return D; }
/**
 * What a figure looks like, in words that another thread understands too. look: a name in PART, berta or parrot.
 * scale: canvas pixels for each drawing point of its parts. flat: for a picture without 3D. only: just these drawings, the most important one first.
 */
export interface Order { look: string; i: number; k?: number; scale?: number; flat?: boolean; only?: readonly number[] }
/** Somebody who can paint all drawings of one figure */
export interface Artist { cut: Cutout; setUp: (n: number) => void }
export function artistOf({ look, i, k, flat: read }: Order): Artist {
  if (look === 'parrot') { const s = parrotState(); return { cut: parrotCutout(s, k, read), setUp: n => setUpParrot(s, n) }; }
  if (look in TALKERS) { let p = talker(look, 0); return { cut: talkerCutout(() => p, k, read), setUp: n => { p = talker(look, n); } }; }
  needParts(look); const p = new Puppet(look, 0, { S: 1, t: 0, ph: 0, blink: 1 }); return { cut: pirateCutout(p, k, read), setUp: n => setUpPirate(p, n, i) };
}
/** Below 0 the eyes are closed. s: a number for this figure */
export const blinkAt = (t: number, s: number): number => { const q = (t + s * 1.7) % (3.1 + s * .37); return q < .13 ? -.05 : 1; };

// ---------------------------------------------------------------- Pirates
/** mood: calm, grim, fear, sad, relief or joy. row: phase of the oar stroke, when the pirate sits in a boat. */
export interface Pose { asleep?: boolean; cheer?: boolean; look?: number; duck?: number; mood?: string; row?: number }
export const PIRATE_DRAWINGS = 27;
export const pirateCutout = (p: Puppet, k?: number, read?: boolean): Cutout => new Cutout(330, 330, 165, 312, g => p.draw(g), { k, read });
/**
 * 0 to 8 stand (three directions to look, three steps of a breath), 9 blinks, 10 to 13 cheer, 14 ducks.
 * 15 to 17 row, 18 rows and blinks, 19 to 21 row with full attention, 22 stands grim, 23 and 24 fear, 25 sad, 26 relief.
 */
export function setUpPirate(p: Puppet, n: number, i: number): void {
  const cheer = n >= 10 && n < 14, stands = n < 9, row = n >= 15 && n < 22;
  Object.assign(p, {
    v: 0, ph: i * .3, op: 0, text: '', dir: 1, blink: n === 9 || n === 18 ? -.05 : 1, cheer: cheer ? 1 : 0, duck: n === 14 ? 1 : 0, look: stands ? Math.floor(n / 3) - 1 : 0, row: row ? [.25, 0, -.25][n === 18 ? 1 : n < 18 ? n - 15 : n - 19] : null,
    mood: n >= 19 && n < 23 ? 'grim' : n === 23 || n === 24 ? 'fear' : n === 25 ? 'sad' : n === 26 ? 'relief' : '', t: cheer ? (n - 10) / 4 * TAU / 17 : stands ? Math.asin((n % 3 - 1) * .8) / 2.3 : n === 24 ? .1 : 0,
  });
}
export function pirateDrawing(t: number, i: number, o: Pose): number {
  const u = t + i * 2.3, m = o.mood; if (o.asleep) return 9; if (o.duck) return 14; if (o.cheer || m === 'joy') return 10 + Math.floor(u * 17 / TAU * 4) % 4;
  if (m === 'fear') return 23 + Math.floor(u * 11) % 2; if (m === 'sad') return 25; if (m === 'relief') return 26;
  if (o.row !== undefined) { const step = Math.round(Math.sin(o.row) * 1.2) + 1; return m === 'grim' ? 19 + step : blinkAt(t, i) < 0 ? 18 : 15 + step; }
  return m === 'grim' ? 22 : blinkAt(t, i) < 0 ? 9 : (Math.round((o.look ?? 0) * 1.2) + 1) * 3 + Math.round(Math.sin(u * 2.3) * 1.2) + 1;
}

// ---------------------------------------------------------------- Krakeel, the parrot
export const parrotState = () => ({ t: 0, op: 0, flight: 0, turn: 0, blink: 1, dir: 1, head: 0 });
export type ParrotState = ReturnType<typeof parrotState>;
export const PARROT_DRAWINGS = 24;
export function parrotCutout(s: ParrotState, k?: number, read?: boolean): Cutout { const Q = parrotParts(); return new Cutout(400, 430, 200, 380, g => paintParrot(g, Q, s), { border: 5, k, read }); }
/** 0 to 2 sit, 3 blinks, 4 to 11 talk (two sizes of the open beak, four steps), 12 to 23 fly (closed or open beak, six steps). */
export function setUpParrot(s: ParrotState, n: number): void {
  const fly = n >= 12, talk = n >= 4 && !fly; Object.assign(s, { dir: 1, turn: 0, head: 0, flight: fly ? 1 : 0, blink: n === 3 ? -.05 : 1, op: fly ? (n >= 18 ? .8 : 0) : talk ? (n >= 8 ? 1 : .4) : 0, t: fly ? n % 6 / 6 * TAU / 26 : talk ? n % 4 / 4 * TAU / 7 : n < 3 ? Math.asin((n - 1) * .8) / 2.1 : 0 });
}
export function parrotDrawing(o: ParrotState): number {
  const open = o.op > .55, step = (speed: number, n: number) => Math.floor(o.t * speed / TAU * n) % n;
  return o.flight > .02 ? (open ? 18 : 12) + step(26, 6) : o.op > .05 ? (open ? 8 : 4) + step(7, 4) : o.blink < 0 ? 3 : Math.round(Math.sin(o.t * 2.1) * 1.2) + 1;
}
function paintParrot(g: G2, Q: ReturnType<typeof parrotParts>, s: ParrotState): void {
  const im = (b: Sheet, a: number, c: number, r = 0, sx = 1) => { g.save(); g.translate(a, c); g.rotate(r); g.scale(sx, 1); g.drawImage(b, -b.ox, -b.oy, b.w, b.h); g.restore(); }, t = s.t, hp = s.op > .05 ? Math.abs(Math.sin(t * 7)) * 5 : 0, fl = Math.sin(t * 26) * s.flight;
  g.save(); g.scale(s.dir, 1); g.rotate(s.turn); if (s.flight > .02) im(Q.wing, 30, -150 - hp, -.5 - fl * 1.3, -1); im(Q.body, 0, -hp - 6, Math.sin(t * 1.6) * .015); g.save(); g.translate(8, -196 - hp + Math.sin(t * 2.1) * 2); g.rotate((s.op > .05 ? Math.sin(t * 6.3) * .07 : Math.sin(t * .9) * .05) - s.op * .05 + s.head); im(Q.lower, 46, 16, s.op * .42); im(Q.head, 0, 0); im(Q.upper, 50, -8, -s.op * .20);
  g.fillStyle = INK; g.beginPath(); g.arc(24, -16, 15, 0, TAU); g.fill(); g.fillStyle = s.blink < 0 ? '#d84a34' : '#fffdf2'; g.beginPath(); g.arc(24, -16, 12, 0, TAU); g.fill(); if (s.blink >= 0) { g.fillStyle = INK; g.beginPath(); g.arc(28, -15, 6, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(30, -18, 2.2, 0, TAU); g.fill(); } g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(6, -38 - s.op * 5); g.lineTo(38, -32 - s.op * 7); g.stroke(); g.restore(); im(Q.wing, -34, -138 - hp, .12 + (s.flight > .02 ? .9 + fl * 1.3 : s.op > .05 ? Math.sin(t * 9) * .22 + .2 : Math.sin(t * 1.6) * .04)); g.restore();
}

// ---------------------------------------------------------------- Berta and all others who speak on the stage
/** Each one has a second look for strong feelings: Berta gets furious, the trader is afraid. */
export const TALKERS: Record<string, string> = { berta: 'furiousBerta', trader: 'scaredTrader', ironTooth: 'furiousTooth', master: 'strictMaster', guest: 'loudGuest', aunt: 'aunt', ghost: 'ghost' };
/** Everything that can draw itself on the paper of somebody who speaks */
export interface Drawn { draw(g: G2): void }
/** op: how far the mouth is open. furious: the second look */
export interface Temper { op: number; furious?: boolean; armsUp?: boolean }
export const TALKER_DRAWINGS = 14;
export const talkerCutout = (who: () => Drawn, k?: number, read?: boolean): Cutout => new Cutout(330, 330, 165, 312, g => who().draw(g), { k, read });
/** 0 to 2 stand (Berta polishes a mug), 3 blinks, 4 to 7 talk, 8 to 11 talk with strong feelings, 12 has them in silence, 13 throws up the arms. */
export function talker(name: string, n: number): Drawn {
  if (name === 'aunt' || name === 'ghost') { const talks = n >= 4 && n < 12, s: AuntPose = { open: talks ? [.95, .35, .75, .15][n % 4]! : n === 13 ? .8 : 0, shut: n === 3, wild: n >= 8 && n < 13, up: n === 13, sway: talks ? Math.sin(n % 4 / 4 * TAU) : n < 3 ? n - 1 : 0 }; return { draw: g => (name === 'ghost' ? paintGhost : paintAunt)(g, s) }; }
  const talks = n >= 4 && n < 12, k = n % 4, look = n < 8 ? name : TALKERS[name]!; needParts(look);
  return new Puppet(look, 0, { S: 1, ph: 0, v: 0, blink: n === 3 ? -.05 : 1, mode: n < 4 && name === 'berta' ? 'mug' : 'idle', text: talks ? 'talk' : '', said: 0, vis: 'A', op: talks ? [.95, .3, .7, .1][k]! : 0, cheer: n === 13 ? 1 : 0, t: talks ? k / 4 * TAU / 6.1 : n < 3 ? Math.asin((n - 1) * .8) / 2.3 : 0 });
}
export function talkerDrawing(t: number, o: Temper): number {
  if (o.armsUp) return 13; if (o.op > .04) return (o.furious ? 8 : 4) + Math.floor(t * 5) % 2 * 2 + (o.op > .4 ? 0 : 1);
  return o.furious ? 12 : blinkAt(t, 3) < 0 ? 3 : Math.round(Math.sin(t * 2.3) * 1.2) + 1;
}
