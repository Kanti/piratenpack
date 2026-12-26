// The looks of the players. Each part comes from the outfit of the player, and the coat always has exactly the colour of the player.
// The phone and the TV paint the same figure, so everybody finds the own one.
import { CREAM, CREW, GOLD, INK, PART, RED, SK, TAU, bandana, ell, form, keepColor, mix, paintParts, sp, strawHat, tricorn, type G2, type Hat, type Look, type Point, type Tones } from './paintbox.js';
import { COLORS } from '../shared/protocol.ts';
import { chinHeight, hatSeat, reach } from './novel.ts';
import { CAPTAINS_HAT, firstOutfit, packOutfit, readOutfit, type Outfit } from '../shared/outfit.ts';

const shape = (g: G2, P: readonly Point[], c: Tones, more: Partial<Parameters<typeof form>[2]> = {}) => form(g, sp(P), { c, ink: 5, n: 20, ...more });

// ---------------------------------------------------------------- Hats: w and h are half of the head
const knitCap = (c: Tones): Hat => (g, x, y, w, h) => {
  shape(g, [[x - w * .92, y - h * .42, 1], [x - w * .9, y - h * 1.1], [x, y - h * 1.75], [x + w * .9, y - h * 1.1], [x + w * .94, y - h * .42, 1]], c);
  shape(g, [[x - w * 1.04, y - h * .84, 1], [x + w * 1.04, y - h * .84, 1], [x + w * 1.0, y - h * .34, 1], [x - w * 1.0, y - h * .34, 1]], CREAM);
};
const topHat = (c: Tones): Hat => (g, x, y, w, h) => {
  const dark: Tones = ['#4a2648', '#4a2648', '#2c2140'];
  shape(g, [[x - w * .78, y - h * .5, 1], [x - w * .9, y - h * 2.05, 1], [x + w * .9, y - h * 2.05, 1], [x + w * .78, y - h * .5, 1]], dark);
  shape(g, [[x - w * .8, y - h * .98, 1], [x + w * .8, y - h * .98, 1], [x + w * .78, y - h * .62, 1], [x - w * .78, y - h * .62, 1]], c);
  shape(g, [[x - w * 1.5, y - h * .66, 1], [x + w * 1.5, y - h * .66, 1], [x + w * 1.4, y - h * .40, 1], [x - w * 1.4, y - h * .40, 1]], dark);
};
/** A cooking pot from the galley, upside down */
const pot = (): Hat => (g, x, y, w, h) => {
  const iron: Tones = ['#8c96b0', '#8c96b0', '#3a3f60'];
  shape(g, [[x + w * .92, y - h * .82, 1], [x + w * 2.0, y - h * 1.02, 1], [x + w * 2.0, y - h * .80, 1], [x + w * .92, y - h * .58, 1]], ['#7e4732', '#7e4732', '#4a2648']);
  shape(g, [[x - w * 1.0, y - h * .40, 1], [x - w * .96, y - h * 1.42], [x - w * .7, y - h * 1.60, 1], [x + w * .7, y - h * 1.60, 1], [x + w * .96, y - h * 1.42], [x + w * 1.0, y - h * .40, 1]], iron, { in: G => { G.fillStyle = 'rgba(27,24,54,.28)'; for (const [a, b, r] of [[-.3, -1.1, 9], [.42, -.8, 6]] as const) { G.beginPath(); G.arc(x + a * w, y + b * h, r, 0, TAU); G.fill(); } } });
  shape(g, [[x - w * 1.10, y - h * .60, 1], [x + w * 1.10, y - h * .60, 1], [x + w * 1.08, y - h * .36, 1], [x - w * 1.08, y - h * .36, 1]], iron);
};
/** An octopus that likes it up there */
const octopus = (c: Tones): Hat => (g, x, y, w, h) => {
  for (const [a, l] of [[-1.0, .55], [-.62, .30], [.62, .16], [1.0, .42]] as const) shape(g, [[x + a * w * .82, y - h * .86], [x + a * w * 1.16, y - h * .30], [x + a * w * (1.0 + l * .4), y + h * l], [x + a * w * 1.34, y + h * (l + .06)], [x + a * w * 1.46, y - h * .34], [x + a * w * 1.06, y - h * 1.0]], c);
  shape(g, [[x - w * 1.02, y - h * .50], [x - w * 1.02, y - h * 1.2], [x - w * .5, y - h * 1.92], [x + w * .5, y - h * 1.92], [x + w * 1.02, y - h * 1.2], [x + w * 1.02, y - h * .50], [x, y - h * .36]], c);
  for (const s of [-1, 1]) { form(g, ell(x + s * w * .34, y - h * 1.12, 10, 12), { c: ['#fffdf2', '#fffdf2', '#fffdf2'], raw: 1 }); g.fillStyle = INK; g.beginPath(); g.arc(x + s * w * .34 + 2, y - h * 1.10, 5, 0, TAU); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(x, y - h * .84, 8, .3, Math.PI - .3); g.stroke();
};
/** The hat that the crew gives to its captain: larger than all others, with gold and a white feather. h: half of the head, so the stage can also paint it alone. */
export const captainsHat: Hat = (g, x, y, w, h) => {
  tricorn(['#8a2f4a', '#641c3a', '#3a1230'], ['#fffdf2', '#fbf0d6', '#c9b8a0'])(g, x, y - h * .06, w * 1.22, h * 1.2);
  shape(g, [[x - w * 1.96, y - h * 1.42, 1], [x - w * .95, y - h * .98], [x + w * .2, y - h * 1.08], [x + w * 1.96, y - h * 1.35, 1], [x + w * 1.72, y - h * 1.12], [x + w * .2, y - h * .86], [x - w * .95, y - h * .78], [x - w * 1.74, y - h * 1.16]], GOLD, { ink: 4 });
  form(g, ell(x + w * .16, y - h * 1.36, h * .36, h * .36), { c: GOLD, ink: 4, n: 6 }); shape(g, [-90, -18, 54, 126, 198].flatMap((a, i): Point[] => { const q = a * Math.PI / 180, b = q + Math.PI / 5, r = h * .27; void i; return [[x + w * .16 + Math.cos(q) * r, y - h * 1.36 + Math.sin(q) * r, 1], [x + w * .16 + Math.cos(b) * r * .45, y - h * 1.36 + Math.sin(b) * r * .45, 1]]; }), RED, { ink: 0 });
};
/** The cap of the customs: a white top, a blue band with a gold badge, and a visor to the front */
export const customsCap: Hat = (g, x, y, w, h) => {
  const at = (P: readonly (readonly [number, number, 1?])[]): Point[] => P.map(([a, b, c]) => c ? [x + a * w, y + b * h, c] : [x + a * w, y + b * h]);
  shape(g, at([[-1.02, -.84], [-1.36, -1.20], [-.98, -1.52], [0, -1.68], [1.02, -1.60], [1.42, -1.26], [1.06, -.84], [0, -.78]]), ['#fffdf2', '#ece6da', '#a89f98']);
  shape(g, at([[-1.02, -.98, 1], [0, -.92], [1.06, -.98, 1], [1.02, -.40, 1], [.1, -.30], [-.98, -.38, 1]]), ['#46719f', '#33588e', '#1e2f60']);
  shape(g, at([[-.30, -.42, 1], [.5, -.50], [1.04, -.54, 1], [1.72, -.16], [1.36, -.10], [.6, -.24]]), ['#4a4468', '#2c2140', '#1b1836']);
  form(g, ell(x + w * .34, y - h * .68, h * .25, h * .27), { c: GOLD, ink: 4, n: 6 }); g.strokeStyle = INK; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + w * .34, y - h * .82); g.lineTo(x + w * .34, y - h * .54); g.moveTo(x + w * .20, y - h * .64); g.quadraticCurveTo(x + w * .34, y - h * .44, x + w * .48, y - h * .64); g.stroke();
};
const HATS: (((c: Tones) => Hat) | null)[] = [bandana, c => tricorn(['#45283f', '#2c2140', '#1b1836'], c), () => strawHat(['#ffe27a', '#e8b021', '#9a6428']), knitCap, topHat, pot, () => octopus(['#a694c8', '#a694c8', '#4a2648']), null, () => captainsHat, () => customsCap];

// ---------------------------------------------------------------- Hair and beards
type Hair = (c: Tones) => { /** behind the head */ back?: (g: G2, x: number, y: number) => void; /** over the head, under the eyes */ beard?: Hat };
/** The hair on top. A hat covers it. */
const crown = (g: G2, x: number, y: number, w: number, h: number, c: Tones) => shape(g, [[x - w * 1.02, y + h * .02, 1], [x - w * 1.06, y - h * .72], [x - w * .5, y - h * 1.30], [x + w * .5, y - h * 1.28], [x + w * 1.04, y - h * .70], [x + w * 1.0, y - h * .22, 1], [x + w * .62, y - h * .62], [x + w * .1, y - h * .54], [x - w * .5, y - h * .66], [x - w * .82, y - h * .34]], c);
const braid = (g: G2, x: number, y: number, lean: number, n: number, c: Tones) => { for (let i = 0; i < n; i++) form(g, ell(x + lean * i, y + i * 19, 14 - i, 12, .5), { c, ink: 4, n: 6 }); form(g, ell(x + lean * n, y + n * 19 - 3, 7, 7), { c: RED, ink: 3, n: 2 }); };
const HAIRS: Hair[] = [
  () => ({}),
  c => ({ beard: (g, x, y, w, h) => shape(g, [[x - w * .98, y + h * .10], [x - w * .3, y + h * .34], [x + w * .5, y + h * .30], [x + w * .98, y + h * .06], [x + w * .92, y + h * .95], [x + w * .1, y + h * 1.62], [x - w * .85, y + h * 1.1]], c) }),
  c => ({ beard: (g, x, y, w, h) => { for (const s of [-1, 1]) shape(g, [[x + w * .22, y + h * .36], [x + w * .22 + s * w * .5, y + h * .26], [x + w * .22 + s * w * 1.10, y + h * .60], [x + w * .22 + s * w * .5, y + h * .58]], c); } }),
  c => ({ back: (g, x, y) => shape(g, [[x - 44, y - 30], [x, y - 52], [x + 44, y - 26], [x + 48, y + 40], [x + 38, y + 86, 1], [x + 18, y + 64, 1], [x, y + 92, 1], [x - 22, y + 66, 1], [x - 42, y + 94, 1], [x - 56, y + 36]], c), beard: (g, x, y, w, h) => crown(g, x, y, w, h, c) }),
  c => ({ back: (g, x, y) => { shape(g, [[x - 40, y - 24], [x, y - 44], [x + 38, y - 14], [x + 28, y + 30], [x - 10, y + 40], [x - 46, y + 30]], c); braid(g, x - 50, y + 26, -5, 4, c); }, beard: (g, x, y, w, h) => crown(g, x, y, w, h, c) }),
  c => ({ back: (g, x, y) => { for (let i = 0; i < 9; i++) { const a = -Math.PI * (1.18 - i * .17); form(g, ell(x + Math.cos(a) * 45, y - 8 + Math.sin(a) * 44, 21, 20), { c, ink: 4, n: 8 }); } }, beard: (g, x, y, w, h) => { for (const [a, b] of [[-.86, -.62], [-.42, -.98], [.12, -1.08], [.64, -.92], [.96, -.56]] as const) form(g, ell(x + a * w, y + b * h, 16, 14), { c, ink: 4, n: 6 }); } }),
  c => ({ beard: (g, x, y, w, h) => { shape(g, [[x - w * .96, y + h * .06], [x - w * .2, y + h * .36], [x + w * .5, y + h * .32], [x + w * .98, y + h * .04], [x + w * .8, y + h * .9], [x + w * .1, y + h * 1.08], [x - w * .8, y + h * .92]], c); for (const s of [-1, 0, 1]) { const q = x + w * .1 + s * w * .46; shape(g, [[q - 9, y + h * .80], [q + 9, y + h * .80], [q + 6, y + h * 1.72, 1], [q - 6, y + h * 1.72, 1]], c); form(g, ell(q, y + h * 1.50, 8, 7), { c: GOLD, ink: 3, n: 2 }); } } }),
  c => ({ back: (g, x, y) => shape(g, [[x - 40, y - 24], [x, y - 44], [x + 40, y - 20], [x + 36, y + 20], [x, y + 30], [x - 42, y + 20]], c), beard: (g, x, y, w, h) => { crown(g, x, y, w, h, c); braid(g, x - w * 1.04, y + h * .22, -2, 4, c); braid(g, x + w * 1.0, y + h * .20, 2, 4, c); } }),
];
const SHADES: Tones[] = [['#4a2a2a', '#4a2648', '#2c2140'], ['#e8693f', '#e8693f', '#7c2c44'], ['#ffd670', '#ffd670', '#b07838'], ['#8a5a4c', '#7e4732', '#4a2648'], ['#fbf0d6', '#e6ead2', '#8c96b0'], ['#4cb89c', '#1f9486', '#126068']];

/** The colours that a player can tap */
export const SWATCHES = { get skin() { return SKINS.map(t => t[0]); }, shade: SHADES.map(t => t[0]) };

// ---------------------------------------------------------------- Bodies, faces, extras
type Piece = Partial<Look>;
const BODIES: Piece[] = [{ h: 1.34, w: .74, stripes: '#fbf0d6' }, { h: .72, w: 1.36 }, { h: .70, w: .78 }, { h: 1.12, w: 1.10 }, { h: .96, w: .90, long: 1 }, { h: 1.06, w: 1.5, long: 1, shirt: '#fbf0d6' }];
const FACES: Piece[] = [{ hw: .82, hh: 1.18, nose: [38, 10], brow: .3, mouth: 5 }, { head: 1.08, hw: 1.16, hh: .92, nose: [18, 16], brow: -.3, mouth: 5 }, { head: .98, nose: [9, 8], brow: .35, mouth: 7 }, { nose: [17, 14], brow: -.1, mouth: 9 }, { nose: [20, 9], brow: .1, mouth: 5 }, { head: 1.04, jaw: 1.34, nose: [26, 18], brow: -.5, mouth: 4 }];
const SKINS = [SK.c, SK.a, SK.b, SK.d, SK.g], PANTS: Tones[] = [['#5a6aa8', '#34407c', '#1c2050'], ['#8a5a4a', '#5a3440', '#2c1a34'], ['#5a6aa8', '#34407c', '#1c2050'], ['#6a8a5a', '#3f5a4a', '#22304a'], ['#8a5a4a', '#5a3440', '#2c1a34'], ['#3a3458', '#221c3c', '#120e24']];
/** A small parrot. It is not a relative of Krakeel, and nobody may ask. */
const petParrot = (g: G2): void => {
  const C: Tones = ['#4cb89c', '#1f9486', '#126068']; shape(g, [[-10, -8, 1], [-26, 8, 1], [-14, 8, 1], [4, -8]], ['#7cbcc4', '#3f82a8', '#1c2f5c']); for (const x of [-4, 7]) { g.strokeStyle = '#f6a54e'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, -8); g.lineTo(x + 1, 2); g.stroke(); }
  shape(g, [[-17, -10], [-20, -44], [-12, -70], [8, -76], [24, -62], [20, -34], [12, -8]], C); shape(g, [[-17, -44], [-2, -48], [2, -26], [-12, -12]], ['#7cbcc4', '#3f82a8', '#1c2f5c']); shape(g, [[19, -68, 1], [35, -58], [29, -44, 1], [18, -50, 1]], GOLD);
  shape(g, [[-6, -72, 1], [-14, -92, 1], [2, -82, 1], [6, -98, 1], [12, -74, 1]], RED); g.fillStyle = '#fffdf2'; g.beginPath(); g.arc(9, -60, 7.5, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(11, -60, 3.6, 0, TAU); g.fill();
};
const EXTRAS: Piece[] = [{}, { patch: 1 }, { peg: 1 }, { hook: 1 }, { pet: petParrot }, { patch: 1, peg: 1, hook: 1, pet: petParrot }];

keepColor(...COLORS);
export function playerLook(color: number, o: Outfit = firstOutfit(color)): Look {
  const c = COLORS[color] ?? COLORS[0], T: Tones = [c, c, mix(c, '#1b1836', .45)], hair = SHADES[o.shade]!, body = BODIES[o.body]!, light = color === 4 || color === 1;
  return {
    s: 20 + color, ...body, ...FACES[o.face]!, ...EXTRAS[o.extra]!, ...HAIRS[o.hair]!(hair), skin: SKINS[o.skin]!, pants: PANTS[o.body]!, coat: T, hair: o.hair ? hair : undefined, hat: HATS[o.hat]?.(T),
    ...(body.stripes && { shirt: c, stripes: light ? '#bd3b3a' : body.stripes }), ...(body.shirt && light && { shirt: '#bd3b3a' }),
  };
}

// ---------------------------------------------------------------- Names of the looks
/** The name of a figure for the paint box: its colour and its outfit. Another thread can paint it from this name alone. */
export const lookName = (color: number, outfit: string): string => `player${color}-${readOutfit(outfit, true) ? outfit : packOutfit(firstOutfit(color))}`;
const lookOf = (look: string): Look => { const m = /^player(\d+)(?:-(\d+))?$/.exec(look); return CREW[look] ?? playerLook(Number(m?.[1] ?? 0), readOutfit(m?.[2], true) ?? undefined); };
/** Whether a figure with this name has this hat on */
export const wearsHat = (look: string, hat: number): boolean => readOutfit(/-(\d+)$/.exec(look)?.[1], true)?.hat === hat;
/** Paints the parts of a look, when nobody has done it yet. */
export function needParts(look: string): void { if (!PART[look]) PART[look] = paintParts(lookOf(look)); }
/** How high the chin is above the feet, in units of the scene. A picture of the face needs that, because some bodies are long and some are short. */
export const chinOf = (look: string): number => chinHeight(lookOf(look)) / 100;
/** The highest point of this figure above the feet, with the largest hat that it can have now. In units of the scene. */
export const tallOf = (look: string): number => chinOf(look) + (wearsHat(look, CAPTAINS_HAT) ? 1.51 : 1.33);
/** Where the hat of this figure sits, in units of the scene: its height above the feet, and the size of a loose hat that fits exactly. A loose hat is painted for a head of HAT_SIZE. */
export const HAT_SIZE = [44, 52] as const;
export const seatOf = (look: string) => { const { up, w, h } = hatSeat(lookOf(look)); return { up: up / 100, wide: w / HAT_SIZE[0], high: h / HAT_SIZE[1] }; };
/** Where the hands of this figure hold something: [to the front, above the feet] */
export const reachOf = (look: string) => { const r = reach(lookOf(look)), at = ([x, y]: readonly [number, number]) => [x / 100, y / 100] as const; return { hold: at(r.hold), raise: at(r.raise), paint: at(r.paint) }; };
/** Nobody wears this any more. */
export function forgetParts(look: string): void { if (look.startsWith('player')) delete PART[look]; }

// ---------------------------------------------------------------- Berta, who owns the tavern
const apron = (g: G2, TH: number): void => { form(g, sp([[-26, 8 - TH, 1], [34, 8 - TH, 1], [32, 71, 1], [-29, 71, 1]]), { c: CREAM, ink: 4, n: 10 }); g.strokeStyle = 'rgba(27,24,54,.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-40, -22); g.lineTo(60, -24); g.stroke(); };
const BERTA: Look = {
  s: 40, skirt: 1, skin: SK.c, coat: ['#7c5a8a', '#6d5a9a', '#4a2648'], pants: ['#4a2648', '#2c2140', '#1b1836'], h: 1.06, w: 1.5, long: 1, head: 1.12, hw: 1.12, hh: .96, nose: [15, 14], brow: -.15, mouth: 7, hair: ['#e8693f', '#e8693f', '#7c2c44'], front: apron,
  back: (g, x, y) => { const c: Tones = ['#e8693f', '#e8693f', '#7c2c44']; form(g, ell(x - 52, y - 26, 21, 23, .4), { c, ink: 5, n: 10 }); shape(g, [[x - 50, y - 20], [x - 20, y - 56], [x + 26, y - 54], [x + 50, y - 14], [x + 44, y + 22], [x, y + 30], [x - 50, y + 24]], c); },
  beard: (g, x, y, w, h) => crown(g, x, y, w, h, ['#e8693f', '#e8693f', '#7c2c44']),
  hat: (g, x, y, w, h) => { shape(g, [[x - w * 1.05, y - h * .60, 1], [x - w * .55, y - h * 1.16], [x + w * .5, y - h * 1.18], [x + w * 1.04, y - h * .62, 1], [x + w * .5, y - h * .86], [x - w * .5, y - h * .84]], RED); },
};
Object.assign(CREW, { berta: BERTA, furiousBerta: { ...BERTA, brow: -.95, mouth: -5 } });
