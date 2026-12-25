// Fog from round clouds. A stage puts many of them side by side, and each one can open for itself.
import * as THREE from 'three';
import { drawing, lambert, textureOf } from './cardboard.ts';
import { TAU, reseed, rr, type G2 } from './paintbox.js';

/** Smoke or fog from discs [x, y, radius]: a line of ink, a hard shadow below, light from the upper left, and a few dry strokes of the brush */
export function billow(g: G2, B: readonly (readonly [number, number, number])[], [light, mid, deep]: readonly string[], line = '#39445c'): void {
  const fill = (c: string, dx: number, dy: number, k: number, more = 0): void => { g.fillStyle = c; for (const [x, y, r] of B) { g.beginPath(); g.arc(x + dx * r, y + dy * r, r * k + more, 0, TAU); g.fill(); } };
  fill(line, 0, .04, 1, 3); fill(deep!, 0, .04, 1); fill(mid!, -.06, -.10, .95); fill(light!, -.17, -.29, .74);
  g.lineCap = 'round'; for (let k = 0; k < B.length * 2; k++) { const [x, y, r] = B[k % B.length]!, X = x + rr(-.7, .1) * r, Y = y + rr(-.6, .7) * r, w = rr(.2, .7) * r; g.strokeStyle = k % 3 ? 'rgba(60,64,92,.18)' : 'rgba(250,246,240,.26)'; g.lineWidth = rr(1.2, 3.4); g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + w * .5, Y - 5, X + w, Y); g.stroke(); }
}
const cloud = (g: G2, i: number): void => {
  reseed(500 + i * 7); const B = Array.from({ length: 9 }, (_, k) => { const a = k / 9 * TAU; return [Math.cos(a) * 96, Math.sin(a) * 62, 62 + rr(-8, 16)] as const; });
  billow(g, [...B, [0, 0, 100]], ([['#b4b6b6', '#90959b', '#5e6573'], ['#bcbdbb', '#999da1', '#676e7a'], ['#a7abae', '#848a93', '#565e6e']] as const)[i % 3]!);
};
/** Clouds of one kind (0, 1 or 2). Each one is 3.6 wide and 2.9 high. */
export function cloudsOf(kind: number, most: number): THREE.InstancedMesh {
  const map = textureOf(drawing(360, 290, g => { g.translate(180, 142); cloud(g, kind); }, 1)), m = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.6, 2.9), lambert({ map, alphaTest: .5, alphaToCoverage: true, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .10 }), most); m.frustumCulled = false; return m;
}
/** All clouds lean the same way. Two of them must never lie in one plane, or they flicker. This moves them apart, and rank is their order from the back to the front. */
export function spread(clouds: readonly { y: number; z: number; rank?: number }[], lean: number, gap = .04): void {
  const c = Math.cos(lean), s = Math.sin(lean), depth = (p: { y: number; z: number }) => p.z * c - p.y * s; let last = -99;
  for (const [i, p] of [...clouds].sort((a, b) => depth(a) - depth(b)).entries()) { const d = depth(p), to = Math.max(d, last + gap); p.y -= (to - d) * s; p.z += (to - d) * c; p.rank = i; last = to; }
}
