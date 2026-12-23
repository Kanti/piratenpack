// The pictures of this chapter: the three ways to please the eye.
import { INK, TAU, ell, form, keepTones, skullArt, type Tones } from '../../stage/paintbox.js';
import { WHITE, addIcons, cutIcon as cut, lineIcon as line, roundIcon as round } from '../../stage/icons.ts';

const SACK: Tones = ['#c88a5c', '#a8704a', '#5a3450'], COIN: Tones = ['#ffe28a', '#ffd670', '#b07838'], BLUSH = keepTones('#f8c0b4', '#ee9a90', '#b05a5c'), FIRE: Tones = ['#ffd670', '#f6a54e', '#d8503c'];
addIcons({
  loot: g => { cut(g, [[-28, -58, 1], [-46, -92, 1], [0, -78], [46, -92, 1], [28, -58, 1], [80, 10], [74, 78], [0, 92], [-74, 78], [-80, 10]], SACK); line(g, [[-36, -56], [0, -48], [36, -56]], '#e6c388', 13); round(g, 0, 26, 38, 38, COIN); skullArt(g, 0, 26, 44); for (const [x, y] of [[-72, 84], [62, 88], [88, 66]] as const) round(g, x, y, 17, 9, COIN, 4); },
  tale: g => { form(g, ell(0, 10, 72, 76), { c: BLUSH, ink: 6, n: 10 }); for (const x of [-30, 30]) { round(g, x, -8, 14, 17, WHITE, 5); g.fillStyle = INK; g.beginPath(); g.arc(x - 6, -2, 6, 0, TAU); g.fill(); form(g, ell(x * 1.5, 26, 15, 9), { c: ['#ef7a5a', '#e0604c', '#e0604c'], ink: 0, n: 1 }); } line(g, [[-50, -34], [-18, -30]], INK, 7); line(g, [[18, -34], [50, -28]], INK, 7); line(g, [[-20, 44], [-8, 38], [4, 45], [16, 38], [26, 44]], INK, 7); cut(g, [[66, -84], [80, -58], [66, -42], [52, -58]], ['#9ccfca', '#7cbcc4', '#3f82a8'], 5); },
  dare: g => { cut(g, [[-76, 56], [-88, 0], [-56, -34], [-52, -78, 1], [-20, -48], [4, -98, 1], [30, -50], [58, -76, 1], [62, -28], [90, 6], [74, 58], [0, 92]], FIRE); skullArt(g, 0, 18, 104); },
});
