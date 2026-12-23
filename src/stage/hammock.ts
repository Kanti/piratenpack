// The hammock. Who has no phone in the hand any more sleeps in it until the phone comes back. It hangs on two long threads, like everything in a paper theatre.
import * as THREE from 'three';
import { form, sp, type G2, type Point, type Tones } from './paintbox.js';
import { drawing, piece, textureOf, toColor } from './cardboard.ts';

const cut = (g: G2, P: readonly (readonly number[])[], c: Tones, ink = 5) => form(g, sp(P as readonly Point[]), { c, ink, n: 14 });

/** Only the cloth and its ropes. The zero point is the middle between the two ends. */
export const hammockPicture = (g: G2): void => { g.strokeStyle = '#dcae80'; g.lineWidth = 7; for (const d of [-1, 1]) for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(d * 250, -140); g.lineTo(d * 176, -20 + k * 18); g.stroke(); } cut(g, [[-186, -22], [-90, 44], [0, 60], [90, 44], [186, -22], [150, 40], [70, 92], [-70, 92], [-150, 40]], ['#7cbcc4', '#3f82a8', '#28508a']); };
const letter = (g: G2): void => { cut(g, [[-34, -44, 1], [36, -44, 1], [36, -24, 1], [-6, 24, 1], [38, 24, 1], [38, 46, 1], [-38, 46, 1], [-38, 26, 1], [4, -22, 1], [-34, -22, 1]], ['#fffaf0', '#f6e7c6', '#dcbf92'], 7); };

const LONG = 14;
export class Hammock extends THREE.Group {
  private letters: THREE.Object3D[];
  constructor() {
    super(); const rope = new THREE.MeshBasicMaterial({ color: toColor('#e8d3a8') }), g = new THREE.PlaneGeometry(.05, LONG); for (const d of [-1, 1]) { const m = new THREE.Mesh(g, rope); m.position.set(d * 2.5, 1.4 + LONG / 2, 0); this.add(m); }
    const cloth = piece(520, 260, 260, 150, hammockPicture, { d: .1 }); cloth.position.z = .34; this.add(cloth); const zzz = textureOf(drawing(110, 110, q => { q.translate(55, 55); letter(q); }, 1));
    this.letters = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), new THREE.MeshBasicMaterial({ map: zzz, transparent: true, alphaTest: .4 })); this.add(m); return m; });
  }
  /** side: where the head lies. The letters come from there and fly away. */
  act(t: number, side: number): void { this.letters.forEach((m, i) => { const k = (t * .3 + i / 3) % 1; m.position.set(side * (1.55 + Math.sin(k * 5 + i) * .22 + k * .5), .55 + k * 2, .5); m.scale.setScalar(Math.max(.001, Math.sin(Math.min(1, k * 1.15) * Math.PI) * (.55 + k * .55))); m.rotation.z = Math.sin(k * 7 + i) * .25; }); }
}
