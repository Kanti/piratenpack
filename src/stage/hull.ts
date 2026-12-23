// The shape of the hull, as numbers. The ship on the TV and the sheet on the phones use the same ones. The bow is at +x.
import { sat, smooth } from './paintbox.js';

export const XA = -7, XB = 7.4, KEEL = -1.1;
/** Place along the hull, from 0 (stern) to 1 (bow) */
export const along = (x: number): number => sat((x - XA) / (XB - XA));
export const halfWidth = (x: number): number => { const u = along(x); return 2.35 * (.80 + .20 * smooth(0, .28, u)) * (1 - Math.pow(sat((u - .56) / .44), 2.5)); };
/** Height of the main rail, and of the rail with the afterdeck */
export const mainY = (x: number): number => 2.62 + 1.05 * Math.pow(sat((along(x) - .62) / .38), 1.8);
export const railY = (x: number): number => mainY(x) + 1.55 * (1 - smooth(.27, .295, along(x)));
/** The side leans: The bow goes forward to the top, and the stern goes back. v: 0 is the keel, 1 is the rail */
export const lean = (x: number, v: number): number => x + v * 1.7 * Math.pow(sat((along(x) - .72) / .28), 1.5) + (1 - v) * .5 * (1 - smooth(0, .1, along(x)));

/** From a place on the ship to the sheet of the hull, 1000 wide and 390 high. The sheet is a little higher than the real hull, so a finger has more room. */
const LEFT = XA, WIDE = XB + 1.7 - XA, TOP = railY(XA), TALL = TOP - KEEL;
export const onSheet = (x: number, y: number): [number, number] => [8 + (x - LEFT) / WIDE * 984, 8 + (TOP - y) / TALL * 374];
/** The edge of the hull on the sheet */
export function hullOutline(): [number, number, number][] {
  const P: [number, number, number][] = [], n = 70; for (let i = 0; i <= n; i++) { const x = XA + (XB - XA) * i / n; P.push([...onSheet(lean(x, 1), railY(x)), i % n ? 0 : 1]); }
  for (let i = n; i >= 0; i--) { const x = XA + (XB - XA) * i / n; P.push([...onSheet(lean(x, 0), KEEL), i % n ? 0 : 1]); } return P;
}
/** Where the water is, when the ship swims */
export const WATER = onSheet(0, -.1)[1];
