// The ship of Captain IronTooth: torn sails with a skull, and an iron jaw at the bow. It looks to the left, to the crew.
import * as THREE from 'three';
import { SH, SW, paintHull, paintRig, type Point } from './paintbox.js';
import { cardboard, type Card } from './cardboard.ts';

/** The water line in the picture, in points. The masts are two pictures, so that each one can fall. */
const WATER = 866, CUT: Point[] = [[452, -10], [474, 180], [458, 330], [478, 480], [462, 640], [470, 1010]], MASTS = [[330, 752], [615, 776]] as const;
export class Enemy extends THREE.Group {
  declare hull: Card; masts: Card[] = [];
  /** Goes up and down with the waves. In side, x goes to the bow, and the picture is the other way round. */
  body = new THREE.Group(); side = new THREE.Group();
  /** list: the ship leans to one side, because it is damaged. */
  rock(w: number, list = 0): void { this.body.position.y = Math.sin(w * .9) * .1 - Math.abs(list) * 2.4; this.body.rotation.z = Math.sin(w * .7 + 1) * .022 + list; }
  /** A mast falls: k from 0 (it stands) to 1 (it is gone). */
  fall(i: number, k: number, w = 0): void { const m = this.masts[i]!; m.visible = k < 1; m.rotation.z = Math.sin(w * .7 + i) * .008 + (i ? -1 : 1) * k * k * 1.75; m.position.y = (WATER - MASTS[i]![1]) / 100 - Math.max(0, k - .6) * 9; }
}
/** Where the captain stands, in the coordinates of body: on the deck between the masts, behind the rail, so his boots are hidden */
export const ON_DECK = { x: .3, y: 1.22, z: -.5 };
/** A place in the picture, in the coordinates of side */
export const onEnemy = (x: number, y: number): readonly [number, number] => [(x - 520) / 100, (WATER - y) / 100];
export function buildEnemy(): Enemy {
  const E = new Enemy(), F = E.side, all = paintRig('ironTooth'), k = all.width / SW; F.scale.x = -1;
  E.masts = MASTS.map(([x, y], i) => { const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = all.width; c.height = all.height; g.scale(k, k); g.beginPath(); for (const p of CUT) g.lineTo(p[0]!, p[1]!); g.lineTo(i ? SW : 0, SH); g.lineTo(i ? SW : 0, 0); g.clip(); g.drawImage(all, 0, 0, SW, SH); const m = cardboard(c, SW, SH, x, y, { d: .12 }); m.position.set((x - 520) / 100, (WATER - y) / 100, i ? -.8 : -.9); F.add(m); return m; });
  E.hull = cardboard(paintHull('ironTooth'), SW, SH, 520, WATER, { d: .3, n: 4 }); F.add(E.hull); E.body.add(F); E.add(E.body); return E;
}
