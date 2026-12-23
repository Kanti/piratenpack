// Everybody who is not in the crew: the trader on the market, Captain Ironteeth, the master of the harbour, and an old sailor in the tavern.
// Each one has two looks, a normal one and one with strong feelings. cutout.ts knows which ones belong together.
import { CREAM, CREW, GOLD, RED, SK, ell, form, sp, type G2, type Look, type Point, type Tones } from './paintbox.js';

const shape = (g: G2, P: readonly Point[], c: Tones, ink = 5) => form(g, sp(P), { c, ink, n: 14 });
const GREY: Tones = ['#e6ead2', '#c4bcd8', '#77729a'], NAVY: Tones = ['#5a6aa8', '#28508a', '#1c2050'], WHITE: Tones = ['#fffdf2', '#fbf0d6', '#d9c49c'];

/** Thin, pale, with a long beard that trembles. He sells everything and is afraid of everybody. */
const trader: Look = {
  s: 50, skin: ['#f4ead2', '#d9c8a8', '#8a7a9a'], coat: ['#9a8a4c', '#7c6a3a', '#3f3a3a'], pants: ['#5a3440', '#4a2648', '#2c1a34'], h: 1.24, w: .78, hw: .80, hh: 1.16, long: 1, shirt: '#e8693f', nose: [36, 10], brow: .75, mouth: -4, hair: GREY,
  back: (g, x, y) => shape(g, [[x - 36, y - 6], [x - 52, y + 14], [x - 44, y + 40], [x - 26, y + 30], [x + 10, y + 34], [x + 30, y + 8]], GREY),
  beard: (g, x, y, w, h) => shape(g, [[x - w * .3, y + h * .44], [x + w * .3, y + h * .40], [x + w * .8, y + h * .44], [x + w * .62, y + h * 1.1], [x + w * .30, y + h * 2.1, 1], [x + w * .02, y + h * 1.2]], GREY),
  hat: (g, x, y, w, h) => { shape(g, [[x - w * .80, y - h * .56, 1], [x - w * .62, y - h * 1.44, 1], [x + w * .58, y - h * 1.52, 1], [x + w * .84, y - h * .60, 1], [x, y - h * .44]], RED); form(g, ell(x + w * .02, y - h * 1.54, 8, 6), { c: GOLD, ink: 3, n: 2 }); shape(g, [[x + w * .04, y - h * 1.56], [x + w * 1.0, y - h * 1.30], [x + w * 1.06, y - h * .84, 1], [x + w * .90, y - h * .86, 1], [x + w * .86, y - h * 1.2]], GOLD, 3); },
};
/** Fat, blue and gold, with a hat like a boat. He looks at the clock more than at people. */
const master: Look = {
  s: 52, skin: SK.c, coat: NAVY, pants: WHITE, h: 1.0, w: 1.42, head: 1.1, hw: 1.08, hh: .98, long: 1, shirt: '#fffdf2', nose: [18, 14], brow: -.2, mouth: 4, hair: GREY,
  beard: (g, x, y, w, h) => { for (const s of [-1, 1]) shape(g, [[x + w * .2, y + h * .34], [x + w * .2 + s * w * .6, y + h * .24], [x + w * .2 + s * w * 1.24, y + h * .30], [x + w * .2 + s * w * 1.18, y + h * .52], [x + w * .2 + s * w * .5, y + h * .56]], GREY); },
  hat: (g, x, y, w, h) => { shape(g, [[x - w * 1.7, y - h * .60, 1], [x - w * .9, y - h * 1.36], [x, y - h * 1.70], [x + w * .9, y - h * 1.36], [x + w * 1.7, y - h * .60, 1], [x + w * .8, y - h * .56], [x, y - h * .44], [x - w * .8, y - h * .56]], ['#3a4a80', '#1c2f5c', '#101a3a']); shape(g, [[x - w * 1.6, y - h * .64], [x - w * .8, y - h * 1.22], [x, y - h * 1.54], [x + w * .8, y - h * 1.22], [x + w * 1.6, y - h * .64], [x + w * .8, y - h * 1.04], [x, y - h * 1.34], [x - w * .8, y - h * 1.04]], GOLD, 3); form(g, ell(x, y - h * 1.0, 11, 11), { c: RED, ink: 3, n: 3 }); },
  front: (g, TH) => { for (const x of [-18, 26]) for (let i = 0; i < 3; i++) form(g, ell(x, -TH * .74 + i * 24, 5, 5), { c: GOLD, ink: 2.5, n: 2 }); form(g, ell(-30, -TH * .55, 9, 11), { c: RED, ink: 3, n: 3 }); form(g, ell(-30, -TH * .55 + 17, 10, 10), { c: GOLD, ink: 3, n: 3 }); },
};
/** An old sailor who knows all stories, and always forgets the most important word */
const guest: Look = {
  s: 54, skin: SK.a, coat: ['#5a94b4', '#3f82a8', '#1c2f5c'], pants: ['#8a5a4a', '#5a3440', '#2c1a34'], h: .96, w: 1.2, head: 1.06, stripes: '#fbf0d6', shirt: '#3f82a8', nose: [24, 16], brow: .2, mouth: 6, hair: GREY, patch: 1, hook: 1,
  beard: (g, x, y, w, h) => shape(g, [[x - w * 1.0, y - h * .1], [x - w * .4, y + h * .34], [x + w * .5, y + h * .30], [x + w * 1.0, y - h * .1], [x + w * .98, y + h * .9], [x + w * .1, y + h * 1.5], [x - w * .92, y + h * 1.0]], ['#8d95ab', '#79819a', '#3c4058']),
  hat: (g, x, y, w, h) => { shape(g, [[x - w * .96, y - h * .44, 1], [x - w * .92, y - h * 1.2], [x, y - h * 1.6], [x + w * .92, y - h * 1.2], [x + w * .98, y - h * .44, 1]], ['#28508a', '#1c2f5c', '#101a3a']); shape(g, [[x - w * 1.06, y - h * .84, 1], [x + w * 1.06, y - h * .84, 1], [x + w * 1.02, y - h * .36, 1], [x - w * 1.02, y - h * .36, 1]], CREAM); },
};
Object.assign(CREW, {
  trader, scaredTrader: { ...trader, brow: 1.1, mouth: -9 }, master, strictMaster: { ...master, brow: -.85, mouth: -5 }, guest, loudGuest: { ...guest, brow: .7, mouth: 11 }, furiousTooth: { ...CREW.ironTooth!, brow: -1.0 },
});
