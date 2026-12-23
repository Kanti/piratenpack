// The ship of Captain IronTooth: torn sails with a skull, and an iron jaw at the bow. It looks to the left, to the crew.
import * as THREE from 'three';
import { SH, SW, paintHull, paintRig } from './paintbox.js';
import { cardboard, type Card } from './cardboard.ts';

/** The water line in the picture, in points */
const WATER = 866;
export class Enemy extends THREE.Group {
  declare hull: Card; declare rig: Card;
  /** Goes up and down with the waves */
  body = new THREE.Group();
  rock(w: number): void { this.body.position.y = Math.sin(w * .9) * .1; this.body.rotation.z = Math.sin(w * .7 + 1) * .022; this.rig.rotation.z = Math.sin(w * .7) * .008; }
}
export function buildEnemy(): Enemy {
  const E = new Enemy(), F = new THREE.Group(); F.scale.x = -1; E.rig = cardboard(paintRig('ironTooth'), SW, SH, 520, 760, { d: .12 }); E.hull = cardboard(paintHull('ironTooth'), SW, SH, 520, WATER, { d: .3, n: 4 }); E.rig.position.set(0, (WATER - 760) / 100, -.35); F.add(E.rig, E.hull); E.body.add(F); E.add(E.body); return E;
}
