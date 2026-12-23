// Drawings for those who have no hand: practice pirates, simulated phones, and Krakeel when nobody paints.
import { writeStroke, type Dot, type Drawing, type Part, type Tool } from '../../shared/drawing.ts';

const INK = 0, WHITE = 1, RED = 2, ORANGE = 3, GOLD = 4, GREEN = 5, BLUE = 6, VIOLET = 7;
type Random = () => number;

class Hand {
  strokes: string[] = [];
  constructor(private random: Random) { }
  between(a: number, b: number): number { return a + this.random() * (b - a); }
  one<T>(...L: T[]): T { return L[Math.floor(this.random() * L.length)]!; }
  fill(color: number): void { this.strokes.push(writeStroke({ tool: 'f', color, more: false, dots: [] })); }
  /** A line through these points. The hand shakes a little. */
  line(P: readonly Dot[], color: number, tool: Tool = 'b'): void { this.strokes.push(writeStroke({ tool, color, more: false, dots: P.map(([x, y]): Dot => [x + this.between(-4, 4), y + this.between(-4, 4)]) })); }
  ring(x: number, y: number, a: number, b: number, color: number, tool: Tool = 'b', from = 0, to = 6.5): void { const n = Math.max(5, Math.round((to - from) * 3)); this.line(Array.from({ length: n + 1 }, (_, i): Dot => { const q = from + (to - from) * i / n; return [x + Math.cos(q) * a, y + Math.sin(q) * b]; }), color, tool); }
  /** A full spot: a ring, and more rings inside it */
  blob(x: number, y: number, a: number, b: number, color: number): void { for (let r = 1; r > .05; r -= 50 / Math.max(a, b)) this.ring(x, y, Math.max(3, a * r - 30), Math.max(3, b * r - 30), color, 'c'); }
  dot(x: number, y: number, color: number, tool: Tool = 'c'): void { this.line([[x, y], [x + 1, y + 1]], color, tool); }
  waves(y: number, high: number, long: number, color: number, tool: Tool = 'b'): void { this.line(Array.from({ length: 41 }, (_, i): Dot => [i * 25, y + Math.sin(i * 25 / long * 6.28) * high]), color, tool); }
  zigzag(y: number, high: number, n: number, color: number, tool: Tool = 'b'): void { this.line(Array.from({ length: n + 1 }, (_, i): Dot => [i * 1000 / n, y + (i % 2 ? -high : high)]), color, tool); }
  skull(x: number, y: number, s: number, color: number, holes: number): void { this.blob(x, y, 105 * s, 90 * s, color); this.blob(x, y + 95 * s, 62 * s, 44 * s, color); for (const d of [-1, 1]) this.dot(x + d * 40 * s, y + 4 * s, holes, s > .8 ? 'c' : 'b'); this.dot(x, y + 45 * s, holes, 'b'); for (const d of [-26, 0, 26]) this.line([[x + d * s, y + 92 * s], [x + d * s, y + 122 * s]], holes, 'a'); }
  bones(x: number, y: number, s: number, color: number): void { for (const d of [-1, 1]) { this.line([[x - 150 * s, y - 80 * s * d], [x + 150 * s, y + 80 * s * d]], color, s > .8 ? 'c' : 'b'); } }
  heart(x: number, y: number, s: number, color: number): void { for (const q of [1, .66, .3]) this.line([[0, 90], [-95, 0], [-90, -70], [-40, -90], [0, -45], [40, -90], [90, -70], [95, 0], [0, 90]].map(([a, b]): Dot => [x + a! * s * q, y + b! * s * q]), color, 'c'); }
  anchor(x: number, y: number, s: number, color: number): void { this.ring(x, y - 120 * s, 24 * s, 24 * s, color); this.line([[x, y - 95 * s], [x, y + 110 * s]], color, 'c'); this.line([[x - 60 * s, y - 60 * s], [x + 60 * s, y - 60 * s]], color); this.ring(x, y + 10 * s, 100 * s, 100 * s, color, 'c', .35, 2.8); }
  fish(x: number, y: number, s: number, color: number, d = 1): void { this.blob(x, y, 100 * s, 62 * s, color); this.line([[x - 80 * s * d, y], [x - 150 * s * d, y - 55 * s], [x - 140 * s * d, y + 55 * s], [x - 80 * s * d, y]], color, 'c'); this.dot(x + 55 * s * d, y - 14 * s, WHITE, 'b'); this.dot(x + 58 * s * d, y - 14 * s, INK, 'a'); }
  smile(x: number, y: number, s: number, color: number): void { for (const d of [-1, 1]) this.dot(x + d * 55 * s, y - 40 * s, color); this.ring(x, y, 95 * s, 80 * s, color, 'b', .3, 2.85); }
  star(x: number, y: number, s: number, color: number): void { for (const q of [1, .55]) this.line(Array.from({ length: 11 }, (_, i): Dot => { const a = i / 10 * 6.283 - 1.571, r = (i % 2 ? 42 : 105) * s * q; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }), color, 'c'); }
}

const HULL: ((h: Hand) => void)[] = [
  h => { h.fill(h.one(BLUE, GREEN, VIOLET)); h.waves(150, 26, 210, WHITE, 'c'); h.waves(235, 22, 170, h.one(GOLD, ORANGE), 'c'); for (let i = 0; i < 5; i++) h.dot(190 + i * 150, 320, WHITE); },
  h => { h.fill(RED); h.line([[620, 200], [700, 250], [800, 262], [950, 200]], WHITE, 'c'); h.line(Array.from({ length: 11 }, (_, i): Dot => [640 + i * 30, i % 2 ? 292 : 232]), WHITE); h.dot(790, 150, WHITE); h.dot(795, 150, INK, 'b'); h.line([[730, 100], [830, 128]], INK); },   // a shark at the bow
  h => { const [a, b] = h.one([ORANGE, GOLD], [VIOLET, GOLD], [GREEN, WHITE], [INK, RED]) as [number, number]; h.fill(a); for (let x = 60; x < 1000; x += 118) h.line([[x, 30], [x - 26, 380]], b, 'c'); },
  h => { h.fill(h.one(GOLD, ORANGE)); h.zigzag(225, 44, 14, INK, 'b'); h.zigzag(300, 40, 14, RED, 'c'); for (let i = 0; i < 6; i++) h.star(130 + i * 140, 150, .28, WHITE); },
  h => { for (let i = 0; i < 4; i++) h.fish(200 + i * 200, h.between(170, 270), .72, h.one(ORANGE, BLUE, RED, VIOLET), i % 2 ? 1 : -1); h.waves(345, 14, 130, BLUE, 'c'); },
];
const SAIL: ((h: Hand) => void)[] = [
  h => { h.fill(INK); h.bones(500, 345, 1.6, WHITE); h.skull(500, 290, 1.5, WHITE, INK); },
  h => { for (let y = 60; y < 684; y += 128) h.line([[0, y], [1000, y + 6]], h.one(RED, RED, ORANGE), 'c'); h.anchor(500, 350, 1.5, INK); },
  h => { h.fill(h.one(GOLD, ORANGE, GREEN)); h.smile(500, 350, 2.1, INK); },
  h => { h.heart(500, 345, 2.3, RED); h.line([[250, 560], [760, 150]], INK, 'b'); h.line([[700, 140], [765, 146], [750, 210]], INK, 'b'); },
  h => { h.fill(BLUE); h.fish(520, 330, 2.0, ORANGE); for (const [x, y] of [[790, 220], [840, 140], [800, 70]] as const) h.ring(x, y, 24, 24, WHITE, 'a'); },
];
const FLAG: ((h: Hand) => void)[] = [
  h => { h.fill(INK); h.bones(500, 340, 1.5, h.one(WHITE, RED)); h.skull(500, 290, 1.35, WHITE, INK); },
  h => { h.fill(RED); h.star(500, 335, 2.2, GOLD); },
  h => { h.fill(GREEN); h.line([[0, 0], [1000, 667]], WHITE, 'c'); h.line([[0, 667], [1000, 0]], WHITE, 'c'); h.blob(500, 333, 150, 150, GOLD); },
  h => { h.fill(GOLD); h.anchor(500, 330, 1.7, BLUE); },
  h => { h.fill(VIOLET); h.smile(500, 340, 2.2, WHITE); h.ring(500, 330, 290, 270, WHITE, 'c'); },
];
const FIGURE: ((h: Hand) => void)[] = [
  h => { const c = h.one(GREEN, VIOLET, ORANGE); h.blob(500, 330, 230, 220, c); for (let i = 0; i < 5; i++) { const x = 320 + i * 90; h.line([[x, 470], [x + 26, 620], [x - 26, 740], [x + 20, 880]], c, 'c'); } for (const d of [-1, 1]) { h.blob(500 + d * 84, 310, 62, 66, WHITE); h.dot(505 + d * 80, 318, INK); } h.ring(500, 400, 70, 50, INK, 'b', .3, 2.85); },   // an octopus
  h => { const c = h.one(BLUE, ORANGE, RED); h.fish(560, 500, 2.9, c); h.ring(690, 560, 60, 40, INK, 'a', .4, 2.4); },
  h => { h.blob(500, 380, 210, 230, RED); h.line([[620, 330], [800, 380], [770, 470], [640, 450], [780, 400]], GOLD, 'c'); h.dot(560, 300, WHITE); h.dot(566, 300, INK, 'b'); h.blob(470, 700, 190, 230, RED); h.line([[330, 640], [420, 760], [360, 880]], BLUE, 'c'); h.line([[430, 180], [400, 60]], GOLD, 'c'); h.line([[490, 170], [500, 40]], GREEN, 'c'); },   // a parrot
  h => { h.skull(500, 380, 2.4, WHITE, INK); h.line([[270, 260], [500, 180], [730, 260]], h.one(RED, BLUE), 'c'); h.line([[290, 220], [500, 130], [710, 220]], h.one(RED, VIOLET), 'c'); },
  h => { h.line([[260, 240], [300, 520], [480, 720], [760, 780]], GOLD, 'c'); h.line([[310, 230], [350, 480], [520, 660], [770, 730]], GOLD, 'c'); h.line([[360, 240], [400, 440], [560, 600], [790, 690]], GOLD, 'c'); h.dot(260, 215, INK, 'b'); h.dot(500, 560, INK, 'b'); h.dot(590, 640, INK, 'b'); h.ring(560, 590, 80, 60, INK, 'a', .6, 2.6); },   // a banana with a face
];
const CANNON: ((h: Hand) => void)[] = [
  h => { h.fill(h.one(INK, RED)); for (let i = 0; i < 3; i++) h.line([[190, 90 + i * 110], [380, 60 + i * 110], [520, 120 + i * 90], [640, 90 + i * 100], [760, 150 + i * 60]], [GOLD, ORANGE, GOLD][i]!, 'c'); },   // flames
  h => { h.fill(BLUE); h.blob(820, 130, 40, 34, WHITE); h.dot(826, 132, INK, 'b'); h.line([[700, 290], [740, 230], [780, 290], [820, 230], [860, 290], [900, 230], [940, 290]], WHITE, 'b'); h.line([[330, 110], [400, 40], [440, 130]], WHITE, 'b'); },   // a shark
  h => { h.fill(h.one(GREEN, VIOLET)); for (const x of [270, 380, 560, 670, 760]) h.line([[x, 30], [x + 20, 200], [x, 370]], WHITE, 'c'); },
  h => { h.fill(h.one(VIOLET, BLUE)); for (const [x, y] of [[270, 200], [370, 130], [560, 230], [660, 160], [750, 220]] as const) h.star(x, y, .42, GOLD); },
  h => { h.fill(h.one(ORANGE, GOLD)); for (const x of [600, 730]) { h.blob(x, 150, 48, 46, WHITE); h.dot(x + 8, 156, INK); } h.ring(665, 220, 90, 60, INK, 'b', .3, 2.85); h.dot(270, 140, RED); h.dot(340, 230, RED); h.dot(270, 300, RED); },   // a face
];
const ALL: Record<Part, ((h: Hand) => void)[]> = { hull: HULL, sail: SAIL, flag: FLAG, figure: FIGURE, cannon: CANNON };

/** not: numbers of motifs that somebody else has already. Gives the drawing and the number of its motif. */
export function doodle(part: Part, random: Random, not: readonly number[] = []): { drawing: Drawing; motif: number } {
  const free = ALL[part].map((_, i) => i).filter(i => !not.includes(i)), motif = free.length ? free[Math.floor(random() * free.length)]! : Math.floor(random() * ALL[part].length), h = new Hand(random); ALL[part][motif]!(h); return { drawing: h.strokes, motif };
}
