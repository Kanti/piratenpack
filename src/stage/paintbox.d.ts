// Types of the paint box. All sizes are drawing points, y goes down.
export type G2 = CanvasRenderingContext2D;
/** [x, y], or [x, y, 1] for a corner */
export type Point = readonly number[];
/** lit, base, dark */
export type Tones = readonly [string, string, string];
/** A canvas that knows its size and its foot point in drawing points. */
export interface Sheet extends HTMLCanvasElement { w: number; h: number; ox: number; oy: number }
export interface FormOptions { c: readonly string[]; raw?: 1 | boolean; in?: (g: G2, x: number, y: number, w: number, h: number) => void; ink?: number; ic?: string; n?: number; a?: number | ((x: number, y: number) => number); mid?: number; lx?: number; sl?: number; sw?: number; sa?: number; rim?: string; rw?: number; ra?: number; nodots?: 1; /** graphic novel: width of the hard shadow */ f?: number }

export const TAU: number;
export const lerp: (a: number, b: number, k: number) => number;
export const sat: (x: number) => number;
export const smooth: (a: number, b: number, x: number) => number;
export function rng(seed: number): () => number;
/** Random number from a to b. It uses the common sequence that reseed() starts. */
export const rr: (a: number, b: number) => number;
export const reseed: (seed: number) => void;
/** Canvas pixels per drawing point */
export const setScale: (k: number) => void;
export const scale: () => number;
export const mix: (a: string, b: string, k: number) => string;
export const rgba: (c: string, a: number) => string;
export function sheet(w: number, h: number, k?: number): [Sheet, G2];
export let sp: (P: readonly Point[], closed?: boolean, step?: number) => number[][];
export const trace: (g: G2, P: readonly Point[], closed?: boolean) => void;
export const box: (P: readonly Point[]) => [number, number, number, number];
export let form: (g: G2, P: readonly Point[], o: FormOptions) => void;
export let ink: (g: G2, P: readonly Point[], w?: number, col?: string, closed?: boolean, flat?: number) => void;
export const ell: (x: number, y: number, a: number, b: number, rot?: number, n?: number) => number[][];
export const lineP: (P: readonly Point[], step?: number) => number[][];
export const swirl: (x: number, y: number, r: number, turns: number, a0: number, dir?: number) => number[][];

/** Horizon and width of the backdrop */
export const HZ: number;
export const BW: number;
export let INK: string;
/** Changes a colour of the drawing to the colours of the painting style */
export let SN: (c: string) => string;
/** How bright a colour is, from 0 to 1 */
export const lum: (c: string) => number;
/** The shorter side of a shape */
export const vol: (P: readonly Point[]) => number;
/** The colour and the opacity of a line */
export const lineCol: (c: string) => [string, number];
export const WOOD: Tones, STONE: Tones, GREEN: Tones, RED: Tones, GOLD: Tones, CREAM: Tones;

export interface Palette { sky: string[]; orb: string[]; spot?: string; halo: string; cl: string[][]; sea: string[][]; crest: string; star: number; isl?: string[][]; front?: string[] }
export const SEA: (top: string[], bottom: string[]) => string[][];
export const PALETTES: [null, ...Record<string, Palette>[]];
export function skyS(p: Palette): Sheet;
export function cloudsS(p: Palette): Sheet[];

export function palm(g: G2, x: number, y: number, h: number, lean: number, c: Tones): void;
export const paperPalm: (g: G2, x: number, y: number, h: number, lean: number) => void;
export function house(g: G2, x: number, y: number, w: number, h: number, tilt: number, c: Tones, lamp?: unknown): void;
export function crate(g: G2, x: number, y: number, w: number, h: number): void;
export function barrel(g: G2, x: number, y: number, w: number, h: number): void;
export function mug(g: G2, x: number, y: number, s?: number, side?: 1 | -1): void;
export const beam: (g: G2, x0: number, y0: number, x1: number, y1: number, w: number, c?: Tones, ink?: number) => void;
export function bird(g: G2, x: number, y: number, c: Tones, s: number, k: number): void;
export function gullArt(g: G2, x: number, y: number, h: number): void;
export function skullArt(g: G2, x: number, y: number, h: number): void;

// ---------------------------------------------------------------- Figures
export type Hat = (g: G2, x: number, y: number, w: number, h: number) => void;
export const bandana: (c: Tones) => Hat;
export const tricorn: (c: Tones, feather: Tones | null) => Hat;
export const strawHat: (c: Tones) => Hat;
export const SK: Record<'a' | 'b' | 'c' | 'd' | 'g', Tones>;
/** h and w: size of the body. hw and hh: size of the head. brow: below 0 is angry. mouth: above 0 smiles. */
export interface Look { s: number; skin: Tones; coat: Tones; pants: Tones; h?: number; w?: number; head?: number; hw?: number; hh?: number; jaw?: number; long?: 1; patch?: 1; shirt?: string; stripes?: string; hair?: Tones; hat?: Hat; back?: (g: G2, x: number, y: number) => void; beard?: Hat; brow?: number; nose?: [number, number]; mouth?: number; grin?: (g: G2, x: number, y: number, w: number, open: number) => void; /** a wooden leg */ peg?: 1; /** a long skirt covers the legs */ skirt?: 1; hook?: 1; /** an animal on the shoulder. Its feet are at x, y. */ pet?: (g: G2, x: number, y: number) => void; /** paints over the coat in place of the belt. TH: height of the body */ front?: (g: G2, TH: number) => void }
export interface Parts { torso: Sheet; head: Sheet; nose: Sheet; hat: Sheet | null; boot: Sheet; pet: Sheet | null; tail: Sheet | null; W: number; TH: number; w: number; h: number; hd: number; ex: number; ey: number; fs: number; o: Look }
export const CREW: Record<string, Look>;
/** Painted parts of each figure. A puppet needs them. */
export const PART: Record<string, Parts>;
/** The ship of IronTooth as two pictures of the size SW x SH: masts with sails, and the hull with its iron jaw. Its bow is on the right. */
export const SW: number, SH: number;
export function paintRig(id: 'ironTooth' | 'gull'): Sheet;
export function paintHull(id: 'ironTooth' | 'gull'): Sheet;
export function paintGun(c: Tones): Sheet;
export function paintCart(c: { wood: Tones; wale: Tones; trim: Tones }): Sheet;
export const ART: { places: { wheel: Sheet; [n: number]: Sheet | undefined } };
export function paintParts(o: Look): Parts;
export function placePictures(): typeof ART.places;
export function parrotParts(): Record<'body' | 'wing' | 'head' | 'upper' | 'lower', Sheet>;
export class Puppet {
  constructor(id: string, x: number, o?: Partial<Puppet>);
  x: number; y: number; dir: number; S: number; t: number; v: number; ph: number; blink: number; cheer: number; duck: number; look: number; mood: string; row: number | null; arms: string; op: number; text: string; mode: string; said: number; vis: string; p: Parts; air: number; vy: number; sq: number; hatY: number;
  draw(g: G2): void;
  top(): number;
  /** The upper end of the head, below the hat, in points */
  crown(): number;
}
/** 0 picture book, 1 paper, 2 comic, 3 watercolour, 4 pixel, 5 graphic novel: the style of the game */
export function useStyle(id: number): void;
/** The paper style changes each colour to the nearest one of its own paper. These stay as they are. */
export const keepColor: (...colors: string[]) => string[];
/** Three tones of a colour that the paper style does not have */
export const keepTones: (light: string, base: string, dark: string) => Tones;
