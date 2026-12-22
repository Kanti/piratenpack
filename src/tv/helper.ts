// The second thread that paints the figures. A browser without it paints them on the stage, a little slower.
import * as THREE from 'three';
import { Figure } from '../stage/cardboard.ts';
import type { FromPainter, ToPainter } from '../stage/painter.ts';

export function startHelper(): void {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return;
  let next = 0; const waiting = new Map<number, (n: number, map: THREE.Texture) => void>(), worker = new Worker('/painter.js'), tell = (m: ToPainter) => worker.postMessage(m);
  worker.onerror = e => { console.warn('The second thread does not work, the stage paints the figures itself.', e.message); Figure.helper = null; worker.terminate(); };
  worker.onmessage = (e: MessageEvent<FromPainter>) => {
    const { id, n, bitmap } = e.data, take = waiting.get(id); if (!take) { bitmap.close(); return; }
    const map = new THREE.Texture(bitmap); Object.assign(map, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 8, minFilter: THREE.LinearMipmapLinearFilter, needsUpdate: true }); map.onUpdate = () => bitmap.close(); take(n, map);
  };
  Figure.helper = (order, take) => { const id = next++; waiting.set(id, take); tell({ id, order }); return () => { waiting.delete(id); tell({ id, stop: true }); }; };
}
