// The hills of gold at the end of the cave, with the chest in the middle, and the red smoke. Two chapters play here.
import * as THREE from 'three';
import { keepTones, sat } from '../../stage/paintbox.js';
import { piece, toColor } from '../../stage/cardboard.ts';
import { buildChest, heap, type Chest } from '../../stage/chest.ts';
import { cotton, twin } from '../../stage/deck.ts';
import { ease } from '../../stage/path.ts';

const put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number, into: THREE.Object3D, size = 1): T => { m.position.set(x, y, z); m.scale.setScalar(size); into.add(m); return m; };
/** Where the chest stands, and how large it is */
export const CHEST_AT = { x: 0, y: .9, z: -5.4, size: 1.05 };
export interface Hoard { all: THREE.Group; chest: Chest; glow: THREE.PointLight }
export function buildHoard(into: THREE.Object3D): Hoard {
  const all = put(new THREE.Group(), 0, 0, 0, into), hills = [1, 2].map(k => piece(840, 420, 420, 400, heap(390, 340, k), { d: .16, n: 2, glow: .12 })), chest = buildChest(), glow = put(new THREE.PointLight(toColor('#ffd670'), 0, 26, 1), 0, 4.6, -2, all), low = piece(760, 200, 380, 180, heap(360, 150, 5), { d: .12, n: 2, glow: .12 }); for (const [x, z, s, k] of [[-8.6, -7.6, 1.25, 0], [8.4, -7.8, 1.3, 1], [-3.8, -8.8, 1.15, 1], [4.2, -9, 1.1, 0], [0, -9.4, 1.5, 0]] as const) put(twin(hills[k]!), x, 0, z, all, s);
  put(chest.all, CHEST_AT.x, CHEST_AT.y, CHEST_AT.z, all, CHEST_AT.size); put(twin(low), 0, 0, -3.5, all, .95); put(twin(low), -7.4, 0, -4.3, all, .8); put(twin(low), 7.6, 0, -4.15, all, .85); return { all, chest, glow };
}
/** Red smoke that rises out of the chest. The answer moves it. t: seconds since it started, 0 is no smoke. thick: from 0 to 1. behind: so far it goes back, to show who stands in it */
/** This colour fills the whole picture between the cave and the treasure. */
export const RED = toColor('#a82c38');
/** fills: from 0 to 1, the smoke comes so far to the camera, until there is nothing else to see. x: the middle of the room */
export function buildSmoke(into: THREE.Object3D): (w: number, t: number, thick: number, behind?: number, fills?: number) => void {
  const red = cotton(keepTones('#d8483c', '#a82c38', '#5a1a34')), puffs = Array.from({ length: 12 }, (_, k) => ({ g: put(twin(red), 0, 0, 0, into), k })), near = Array.from({ length: 14 }, (_, k) => ({ g: put(twin(red), 0, 0, 0, into), k }));
  return (w, t, thick, behind = 0, fills = 0) => {
    for (const { g, k } of near) { const q = ease((fills - (k % 7) * .05) / .62), a = k * 2.4; g.visible = q > 0; g.position.set(Math.cos(a) * (1 + k * .36) * q * 1.2, 4 + 1.2 * q + Math.sin(a) * (.6 + k * .2) * q, -3 + q * (9 + (k * 5 % 14) * .22)); g.scale.setScalar(.2 + q * 3.2); g.rotation.z = k + w * .3; }
    for (const { g, k } of puffs) { const u = t > .4 ? (t * .3 + k / 12) % 1 : 0; g.visible = t > .4 + k * .16 && thick > .02; g.position.set(Math.sin(k * 2.6 + w * .4) * (.6 + u * 3 + behind * .5), 3.6 + u * 5, -4.4 + Math.cos(k * 1.7) * .8 + u * 1.4 * (1 - sat(behind)) - behind); g.scale.setScalar((.35 + Math.sin(u * Math.PI) * 1.15) * thick + .001); g.rotation.z = k + w * .2; }
  };
}
