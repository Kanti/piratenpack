// What the players paint in the shipyard, as short text. The phone makes it, the server only checks it, and phone and TV paint it.
// A drawing is a list of strokes. A stroke is a tool, a colour, and its points with two letters for each coordinate.

/** The parts of the ship, in the order of the rounds */
export const PARTS = ['hull', 'sail', 'flag', 'figure', 'cannon'] as const;
export type Part = (typeof PARTS)[number];
/** Only wood gets nails. A sail and a flag go up on a rope, and cannons roll to their holes. */
export const isWood = (part: Part): boolean => part === 'hull' || part === 'figure';
/** Each sheet is 1000 wide. This is its height. */
export const HIGH: Record<Part, number> = { hull: 390, sail: 684, flag: 667, figure: 1000, cannon: 400 };
export type Drawing = readonly string[];
/** The parts that the crew has made for its ship */
export type ShipParts = Partial<Record<Part, Drawing>>;

export const PAINTS = ['#1b1836', '#fffdf2', '#bd3b3a', '#e8693f', '#ffd670', '#1f9486', '#3f82a8', '#8a63b4'] as const;
/** Width of the three pens, in units of the sheet */
export const PENS = [13, 30, 66] as const;
/** A pen or the rubber with one of the three widths, or the bucket: It gives the whole part a colour, below all strokes. */
export type Tool = 'a' | 'b' | 'c' | 'x' | 'y' | 'z' | 'f';
export type Dot = readonly [x: number, y: number];
export interface Stroke { tool: Tool; color: number; /** It goes on with the stroke before. A long one is cut, because a message has a largest size. */ more: boolean; dots: Dot[] }

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', VALUE = new Map([...LETTERS].map((c, i) => [c, i]));
/** Points in one stroke at most, and letters in one drawing at most */
export const MOST_DOTS = 400, MOST_LETTERS = 16_000;
const FORM = new RegExp(`^(?:f[0-7]|[abcxyzABCXYZ][0-7](?:[\\w-]{4}){1,${MOST_DOTS}})$`);

const pair = (v: number): string => { const n = Math.max(0, Math.min(4095, Math.round(v * 4))); return LETTERS[n >> 6]! + LETTERS[n & 63]!; };
export const writeStroke = (s: Stroke): string => (s.more ? s.tool.toUpperCase() : s.tool) + s.color + s.dots.map(([x, y]) => pair(x) + pair(y)).join('');
export function readStroke(s: string): Stroke {
  const at = (i: number) => (VALUE.get(s[i]!)! * 64 + VALUE.get(s[i + 1]!)!) / 4, dots: Dot[] = []; for (let i = 2; i < s.length; i += 4) dots.push([at(i), at(i + 2)]);
  return { tool: s[0]!.toLowerCase() as Tool, color: Number(s[1]), more: s[0] !== s[0]!.toLowerCase(), dots };
}
/** The messages of a phone can contain anything. */
export const isStroke = (s: unknown): s is string => typeof s === 'string' && FORM.test(s);
export const letters = (d: Drawing): number => d.reduce((n, s) => n + s.length, 0);
/** Is there still room for this stroke? */
export const fits = (d: Drawing, s: string): boolean => letters(d) + s.length <= MOST_LETTERS;
/** Without the last stroke, with all its pieces */
export function undone(d: Drawing): string[] { const L = [...d]; while (L.length && L.pop()![0]! < 'a'); return L; }
/** Something is on the sheet. */
export const isPainted = (d: Drawing): boolean => d.some(s => !'xyzXYZ'.includes(s[0]!));
