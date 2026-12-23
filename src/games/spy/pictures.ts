// The pictures of this chapter: what somebody can put in a crate, and who somebody is.
import { INK, TAU, keepTones as keep, skullArt, type Tones } from '../../stage/paintbox.js';
import { DARK, WHITE, addIcons, cutIcon as cut, lineIcon as line, roundIcon as round } from '../../stage/icons.ts';

const MEAT: Tones = ['#e8a08c', '#c8705c', '#7c3440'], SLIME = keep('#b8c88a', '#8ea25e', '#4a5a38'), RED: Tones = ['#ef7a5a', '#d8503c', '#8a2a3c'], SKIN: Tones = ['#f8d0a8', '#eab088', '#a8603a'];
addIcons({
  ham: g => { cut(g, [[34, -44], [72, -82], [92, -70], [84, -48], [96, -28], [74, -22], [46, -28]], WHITE); cut(g, [[-78, 42], [-84, -8], [-46, -56], [14, -62], [52, -30], [44, 22], [4, 66], [-46, 74]], MEAT); round(g, -28, 22, 38, 32, ['#f8d0c0', '#eca898', '#a85a58'], 4, -.4); round(g, -28, 22, 11, 10, WHITE, 4); line(g, [[-8, -44], [24, -36], [36, -16]], '#f8d0c0', 8); },
  fish: g => {
    cut(g, [[56, -2], [96, -40, 1], [86, 2, 1], [98, 42, 1], [54, 14]], SLIME); cut(g, [[-92, 8], [-58, -34], [6, -42], [66, -6], [8, 40], [-56, 42]], SLIME); cut(g, [[-20, -36], [6, -66, 1], [26, -34]], SLIME, 4); line(g, [[-46, -30], [-34, 4], [-46, 38]], '#4a5a38', 5); for (const x of [-10, 14, 38]) line(g, [[x, -22], [x + 9, 2], [x, 24]], '#5a6a40', 5);
    for (const a of [-.8, .8]) { g.save(); g.translate(-66, -4); g.rotate(a); line(g, [[-11, 0], [11, 0]], INK, 6); g.restore(); } line(g, [[-90, 20], [-74, 14]], INK, 5); for (const [x, y] of [[-50, -62], [8, -86], [56, -58]] as const) line(g, [[x, y], [x + 9, y - 10], [x - 5, y - 20], [x + 6, y - 32]], '#8ea25e', 6);
  },
  spy: g => { round(g, 0, 22, 56, 60, SKIN); cut(g, [[-58, -2], [-30, -16], [0, -4], [30, -16], [58, -2], [44, 26], [14, 24], [0, 12], [-14, 24], [-44, 26]], ['#4a4468', '#2c2140', '#1b1836']); for (const x of [-27, 27]) { round(g, x, 6, 11, 8, WHITE, 0); g.fillStyle = INK; g.beginPath(); g.arc(x + 5, 6, 5, 0, TAU); g.fill(); } cut(g, [[-90, -26], [-46, -44], [-36, -88], [36, -92], [46, -44], [90, -26], [44, -22], [-44, -22]], DARK); line(g, [[-42, -46], [42, -48]], '#d8503c', 12); cut(g, [[0, 44], [22, 36], [46, 50], [20, 58], [0, 52], [-20, 58], [-46, 50], [-22, 36]], DARK, 4); },
  honest: g => { cut(g, [[0, 88], [-74, 20], [-84, -30], [-46, -66], [0, -36], [46, -66], [84, -30], [74, 20]], RED); skullArt(g, 0, 2, 66); },
});
