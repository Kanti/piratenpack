// The deck of the own ship, seen from behind the crew: the planks, the rail that can break, and smoke made of cotton.
import * as THREE from 'three';
import { ell, form, reseed, rr, sp, type G2, type Point, type Tones } from './paintbox.js';
import { drawing, lambert, piece, textureOf, toColor, type Card } from './cardboard.ts';

const cut = (g: G2, P: readonly (readonly number[])[], c: Tones, ink = 5) => form(g, sp(P as readonly Point[]), { c, ink, n: 14 });
const box = (x: number, y: number, w: number, h: number): Point[] => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];
const WOOD: Tones = ['#b98258', '#96603f', '#4c2c48'], GOLD: Tones = ['#ffe28a', '#ffd670', '#b07838'];
const floor = (g: G2): void => { reseed(8); for (let y = 0, i = 0; y < 700; y += 100, i++) { g.fillStyle = ['#a8704a', '#b07a52', '#9c6644', '#ab7550'][i % 4]!; g.fillRect(0, y, 2600, 101); g.fillStyle = '#5a3440'; g.fillRect(0, y, 2600, 6); for (let k = 0; k < 5; k++) g.fillRect(rr(0, 2600), y, 6, 100); } };
/** One part of the own rail, and the same part after a ball has hit it */
const part = (broken: number) => (g: G2): void => {
  if (!broken) { cut(g, box(-92, -118, 184, 118), ['#4cb89c', '#1f9486', '#126068']); g.fillStyle = '#126068'; g.fillRect(-88, -62, 176, 6); cut(g, box(-96, -142, 192, 28), GOLD); cut(g, box(-92, -22, 184, 22), WOOD, 4); return; }
  reseed(broken * 9); const P: number[][] = [[-92, 0, 1]]; for (let i = 0; i <= 9; i++) P.push([-92 + i * 20.4, -(i % 2 ? rr(12, 40) : rr(34, i === 0 || i === 9 ? 112 : 72)), 1]); P.push([92, 0, 1]); cut(g, P, ['#4cb89c', '#1f9486', '#126068']); g.strokeStyle = '#dcae80'; g.lineWidth = 7; g.lineJoin = 'miter'; g.beginPath(); for (const [x, y] of P.slice(1, -1)) g.lineTo(x!, y! + 5); g.stroke(); cut(g, box(-92, -18, 184, 18), WOOD, 4);
};
/** Smoke made of cotton */
const puff = (c: Tones) => (g: G2): void => { reseed(6); for (const [x, y, r] of [[-52, 16, 54], [44, 22, 58], [-6, -34, 64], [0, 34, 60], [66, -20, 38], [-72, -22, 36]] as const) form(g, ell(x, y, r, r * .92, 0, 30), { c, ink: 0, n: 6 }); };
export const cotton = (c: Tones = ['#e6ead2', '#c4c8d0', '#8c96b0']): Card => piece(260, 240, 130, 120, puff(c), { d: .08, n: 2, glow: .16, cast: false });
/** A second card with the same picture */
export const twin = (c: Card): THREE.Group => { const G = new THREE.Group(), i = new THREE.Group(); i.position.copy(c.inner.position); for (const m of c.inner.children) i.add(m.clone()); G.add(i); return G; };


export interface Board { whole: THREE.Object3D; broken: THREE.Object3D }
/** The deck lies at y = 0 and goes to z = -1.4. The rail has 15 parts. */
export function buildDeck(): { all: THREE.Group; boards: Board[] } {
  const all = new THREE.Group(), deck = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), lambert({ map: textureOf(drawing(2600, 700, floor, .6)) })), side = new THREE.Mesh(new THREE.BoxGeometry(40, 4, .5), lambert({ color: toColor('#7e4732') })); deck.position.z = 5.8; deck.rotation.x = -Math.PI / 2; side.position.set(0, -2.04, -1.35); deck.receiveShadow = side.receiveShadow = true; all.add(deck, side);
  const whole = piece(200, 160, 100, 150, part(0), { d: .16 }), bad = [1, 2, 3].map(i => piece(200, 160, 100, 150, part(i), { d: .16 })), n = 15, boards = Array.from({ length: n }, (_, i) => { const x = (i - (n - 1) / 2) * 1.84, a = twin(whole), b = twin(bad[i % 3]!); for (const m of [a, b]) { m.position.set(x, 0, -1.15); all.add(m); } b.visible = false; return { whole: a, broken: b }; }); return { all, boards };
}
