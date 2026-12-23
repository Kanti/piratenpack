// The chest with the treasure: thick boards, bands of gold and a round lid that opens. It is empty inside, so coins can fall into it.
import * as THREE from 'three';
import { ell, form, reseed, rr, skullArt, sp, type G2, type Point, type Tones } from './paintbox.js';
import { drawing, lambert, textureOf, toColor } from './cardboard.ts';

const cut = (g: G2, P: readonly (readonly number[])[], c: Tones, ink = 5) => form(g, sp(P as readonly Point[]), { c, ink, n: 14 });
const GOLD: Tones = ['#ffe28a', '#ffd670', '#b07838'], COIN: Tones = ['#fff0b0', '#ffd670', '#c88a3c'];
/** Red boards with bands of gold. lock: the front has a skull. */
const planks = (w: number, h: number, bands: readonly number[], lock = false) => (g: G2): void => {
  reseed(w + h); const n = Math.max(2, Math.round(h / 52)); for (let i = 0; i < n; i++) { g.fillStyle = ['#a03a3c', '#b04440', '#96343a'][i % 3]!; g.fillRect(0, h / n * i, w, h / n + 1); g.fillStyle = '#4a1f38'; g.fillRect(0, h / n * i, w, 5); g.globalAlpha = .35; for (let k = 0; k < w / 90; k++) g.fillRect(rr(0, w), h / n * (i + rr(.3, .8)), rr(30, 80), 3); g.globalAlpha = 1; }
  for (const x of bands) { g.fillStyle = '#4a1f38'; g.fillRect(x * w - 23, 0, 46, h); g.fillStyle = GOLD[1]; g.fillRect(x * w - 18, 0, 36, h); g.fillStyle = GOLD[0]; g.fillRect(x * w - 18, 0, 9, h); for (let y = 22; y < h; y += 44) form(g, ell(x * w, y, 7, 7), { c: ['#ffe28a', '#c88a3c', '#7e4732'], ink: 2, n: 1 }); }
  g.fillStyle = GOLD[2]; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12); if (lock) { cut(g, [[w / 2 - 52, 0, 1], [w / 2 + 52, 0, 1], [w / 2 + 44, 84], [w / 2, 112], [w / 2 - 44, 84]], GOLD); skullArt(g, w / 2, 46, 66); }
};
const paint = (w: number, h: number, bands: readonly number[], lock = false) => lambert({ map: textureOf(drawing(w, h, planks(w, h, bands, lock), 1.2)) });
export interface Chest { all: THREE.Group; lid: THREE.Group; /** from 0 to 1 */ open(k: number): void }
/** 5 wide, 3 deep, 2.5 high without the lid. It stands on y = 0, and its front is at z = 1.5. */
export const CHEST = { w: 5, d: 3, h: 2.5, thick: .22 };
export function buildChest(): Chest {
  const all = new THREE.Group(), lid = new THREE.Group(), { w, d, h, thick } = CHEST, long = paint(500, 250, [.14, .86], true), back = paint(500, 250, [.14, .86]), side = paint(300, 250, [.5]), rim = lambert({ color: toColor('#7e4732') }), dark = lambert({ color: toColor('#4a2a3c') }), wall = (sx: number, sy: number, sz: number, x: number, y: number, z: number, m: THREE.Material[]) => { const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; return q; };
  // The faces of a box: right, left, top, bottom, front, back
  all.add(wall(w, h, thick, 0, h / 2, d / 2 - thick / 2, [rim, rim, rim, rim, long, dark]), wall(w, h, thick, 0, h / 2, -d / 2 + thick / 2, [rim, rim, rim, rim, dark, back]), wall(thick, h, d - thick * 2, -w / 2 + thick / 2, h / 2, 0, [dark, side, rim, rim, rim, rim]), wall(thick, h, d - thick * 2, w / 2 - thick / 2, h / 2, 0, [side, dark, rim, rim, rim, rim]), wall(w - .1, thick, d - .1, 0, thick / 2, 0, [dark, dark, dark, dark, dark, dark]));
  // Half of a barrel. Its axis is the back edge.
  const R = d / 2, top = paint(500, 470, [.14, .86]); top.side = THREE.DoubleSide; const bow = new THREE.Mesh(new THREE.CylinderGeometry(R, R, w, 26, 1, true, 0, Math.PI), top); bow.rotation.set(0, 0, Math.PI / 2); bow.scale.set(.72, 1, 1); bow.position.set(0, 0, R); bow.castShadow = true; lid.add(bow);
  { const map = top.map!; map.center.set(.5, .5); map.rotation = Math.PI / 2; } const inner = new THREE.Mesh(new THREE.CylinderGeometry(R * .94, R * .94, w * .98, 26, 1, true, 0, Math.PI), lambert({ color: toColor('#7a3a44'), side: THREE.BackSide })); inner.rotation.copy(bow.rotation); inner.scale.copy(bow.scale); inner.position.copy(bow.position); lid.add(inner);
  for (const s of [-1, 1]) { const cap = new THREE.Mesh(new THREE.CircleGeometry(R, 24, 0, Math.PI), lambert({ color: toColor('#a03a3c'), side: THREE.DoubleSide })); cap.rotation.y = Math.PI / 2; cap.scale.y = .72; cap.position.set(s * (w / 2 - .02), 0, R); cap.castShadow = true; lid.add(cap); }
  lid.position.set(0, h, -R); all.add(lid); return { all, lid, open(k) { lid.rotation.x = -k * 1.9; } };
}
/** A hill of gold, 0 is the middle of its foot. */
export const heap = (w: number, h: number, seed: number) => (g: G2): void => {
  reseed(seed); cut(g, [[-w, 6, 1], [-w * .7, -h * .42], [-w * .2, -h * .94], [w * .2, -h * .94], [w * .7, -h * .42], [w, 6, 1]], ['#e8b050', '#c88a3c', '#8a5a3c'], 6);
  for (let i = 0; i < w * h / 210; i++) { const y = -Math.sqrt(rr(0, 1)) * h * .92, k = 1 - Math.pow(-y / h, 1.3), x = rr(-1, 1) * w * k * .96, r = rr(13, 19); form(g, ell(x, y, r, r * rr(.35, .95), rr(-.6, .6)), { c: COIN, ink: 3, n: 1 }); }
  for (let i = 0; i < 5; i++) { const x = rr(-.6, .6) * w, y = -rr(.1, .5) * h, c = (['#d8503c', '#3f82a8', '#4cb89c'] as const)[i % 3]!; cut(g, [[x - 15, y, 1], [x - 8, y - 14, 1], [x + 8, y - 14, 1], [x + 15, y, 1], [x, y + 17, 1]], ['#fffdf2', c, '#2c2140'], 3); }
};
