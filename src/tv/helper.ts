// The second thread that paints the figures for the stage. A browser without it paints them on the stage, a little slower.
import * as THREE from 'three';
import { Figure } from '../stage/cardboard.ts';
import { secondThread } from '../stage/second-thread.ts';

export function startHelper(): void {
  const ask = secondThread(() => { Figure.helper = null; }); if (!ask) return;
  Figure.helper = (order, take) => ask(order, (n, bitmap) => {
    const map = new THREE.Texture(bitmap); Object.assign(map, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 8, minFilter: THREE.LinearMipmapLinearFilter, needsUpdate: true }); map.onUpdate = () => bitmap.close(); take(n, map);
  });
}
