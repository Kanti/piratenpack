// The ten looks of the players. Hat, skin and colour are the same on the phone, so everybody finds the own figure.
import { CREAM, CREW, PART, SK, bandana, form, keepColor, mix, paintParts, sp, strawHat, tricorn, type Hat, type Look, type Tones } from './paintbox.js';
import { COLORS } from '../shared/protocol.ts';

const knitCap = (c: Tones): Hat => (g, x, y, w, h) => {
  form(g, sp([[x - w * .92, y - h * .42, 1], [x - w * .9, y - h * 1.1], [x, y - h * 1.75], [x + w * .9, y - h * 1.1], [x + w * .94, y - h * .42, 1]]), { c });
  form(g, sp([[x - w * 1.04, y - h * .84, 1], [x + w * 1.04, y - h * .84, 1], [x + w * 1.0, y - h * .34, 1], [x - w * 1.0, y - h * .34, 1]]), { c: CREAM });
  form(g, sp([[x - 13, y - h * 1.78], [x, y - h * 1.78 - 13], [x + 13, y - h * 1.78], [x, y - h * 1.78 + 13]]), { c: CREAM });
};
const topHat = (c: Tones): Hat => (g, x, y, w, h) => {
  const dark: Tones = ['#4a2648', '#4a2648', '#2c2140'];
  form(g, sp([[x - w * .78, y - h * .5, 1], [x - w * .9, y - h * 2.05, 1], [x + w * .9, y - h * 2.05, 1], [x + w * .78, y - h * .5, 1]]), { c: dark });
  form(g, sp([[x - w * .8, y - h * .98, 1], [x + w * .8, y - h * .98, 1], [x + w * .78, y - h * .62, 1], [x - w * .78, y - h * .62, 1]]), { c });
  form(g, sp([[x - w * 1.5, y - h * .66, 1], [x + w * 1.5, y - h * .66, 1], [x + w * 1.4, y - h * .40, 1], [x - w * 1.4, y - h * .40, 1]]), { c: dark });
};
const HATS: ((c: Tones) => Hat)[] = [bandana, c => tricorn(['#45283f', '#2c2140', '#1b1836'], c), () => strawHat(['#ffe27a', '#e8b021', '#9a6428']), knitCap, topHat];
const SKINS = [SK.b, SK.a, SK.d, SK.c], SHAPES = ['a', 'b', 'c', 'd', 'e', 'c', 'd', 'a', 'e', 'b'];

keepColor(...COLORS);
/** The coat has exactly the colour of the player. */
export function playerLook(color: number): Look {
  const c = COLORS[color] ?? COLORS[0], shape = CREW[SHAPES[color % 10]!]!, T: Tones = [c, c, mix(c, '#1b1836', .45)], dark = color === 4 || color === 1 ? '#bd3b3a' : '#fbf0d6';
  return { ...shape, mouth: Math.max(5, shape.mouth ?? 6), s: 20 + color, skin: SKINS[color % 4]!, coat: T, hat: HATS[color % 5]!(T), shirt: shape.stripes ? c : undefined, stripes: shape.stripes ? dark : undefined };
}

/** Paints the parts of a look, when nobody has done it yet. */
export function needParts(look: string): void { if (!PART[look]) PART[look] = paintParts(CREW[look] ?? playerLook(Number(look.slice(6)))); }
