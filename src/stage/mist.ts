// Fog from round paper clouds. A stage puts many of them side by side, and each one can open for itself.
import * as THREE from 'three';
import { drawing, lambert, textureOf } from './cardboard.ts';
import { TAU, reseed, rr, type G2 } from './paintbox.js';

/** A round cloud from paper. The dark edge below makes it look thick. */
const cloud = (g: G2, i: number): void => {
  reseed(500 + i * 7); const [light, mid, deep] = ([['#eef2f8', '#ccd6e6', '#8a9ab8'], ['#f6f6f8', '#d8dfea', '#97a5c0'], ['#e2e8f2', '#bcc9de', '#7d8eb0']] as const)[i % 3]!, B = Array.from({ length: 9 }, (_, k) => { const a = k / 9 * TAU; return [Math.cos(a) * 96, Math.sin(a) * 62, 62 + rr(-8, 16)] as const; }); B.push([0, 0, 100]);
  for (const [c, dx, dy, k] of [[deep, 4, 14, 1], [mid, 0, 0, 1], [light, -10, -14, .78]] as const) for (const [x, y, r] of B) { g.fillStyle = c; g.beginPath(); g.arc(x + dx, y + dy, r * k, 0, TAU); g.fill(); }
  g.strokeStyle = mid; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k <= 26; k++) { const a = k / 26 * 8, q = 40 * (1 - k / 32); g.lineTo(-20 + Math.cos(a) * q, -16 + Math.sin(a) * q); } g.stroke();
};
/** Clouds of one kind (0, 1 or 2). Each one is 3.6 wide and 2.9 high. */
export function cloudsOf(kind: number, most: number): THREE.InstancedMesh {
  const map = textureOf(drawing(360, 290, g => { g.translate(180, 142); cloud(g, kind); }, 1)), m = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.6, 2.9), lambert({ map, alphaTest: .5, alphaToCoverage: true, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .16 }), most); m.frustumCulled = false; return m;
}
