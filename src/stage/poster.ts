// A wanted poster on the TV: the figure, the name, and the fame as the reward. It hangs on the chart, and at the end of the evening on the rope.
import * as THREE from 'three';
import { lambert, piece, textureOf, type Card, type Pirate } from './cardboard.ts';
import { chinOf, tallOf } from './crew.ts';
import { form, reseed, rr, sp, type G2, type Point, type Tones } from './paintbox.js';
import { faces } from './photos.ts';
import { starPicture } from './reef.ts';

const cut = (g: G2, P: readonly Point[], c: Tones, ink = 5) => form(g, sp(P), { c, ink, n: 14 });
const PAPER: Tones = ['#fffdf2', '#fbf0d6', '#d9c49c'], GOLD: Tones = ['#ffe28a', '#ffd670', '#b07838'];
let star: HTMLCanvasElement | null = null;

/** Torn paper with a nail at the top */
const sheet = (name: string) => (g: G2): void => {
  reseed(name.length + 3); const P: Point[] = []; for (let i = 0; i <= 8; i++) P.push([-120 + i * 30, -170 + rr(-3, 3), 1]); for (let i = 0; i <= 10; i++) P.push([120 + rr(-4, 4), -160 + i * 33, 1]); for (let i = 0; i <= 8; i++) P.push([120 - i * 30, 172 + rr(-7, 7), 1]); for (let i = 0; i <= 10; i++) P.push([-120 + rr(-4, 4), 170 - i * 33, 1]); cut(g, P, PAPER, 5);
  g.fillStyle = '#1b1836'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 50px "Barlow Semi Condensed"'; g.fillText('GESUCHT', 0, -134); g.fillStyle = 'rgba(176,120,56,.20)'; g.fillRect(-92, -104, 184, 156); g.fillStyle = '#1b1836'; g.font = '600 40px "Barlow Semi Condensed"'; const w = g.measureText(name).width; if (w > 208) g.font = `600 ${Math.floor(40 * 208 / w)}px "Barlow Semi Condensed"`; g.fillText(name, 0, 78);
};

/** Its size is 2.6 x 3.7, and (0, 0) is its middle. */
export class Poster extends THREE.Group {
  /** A golden frame for the best one */
  frame: Card; private paper: Card; private face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial>; private ink: CanvasRenderingContext2D; private number: THREE.CanvasTexture; private shown: number | null = -1; private of: object | null = null;
  constructor(name: string, cast = true, glow = .16) {
    super(); this.frame = piece(290, 400, 145, 200, g => cut(g, [[-138, -188, 1], [138, -188, 1], [138, 188, 1], [-138, 188, 1]], GOLD, 7), { d: .06, n: 1, glow: glow + .04, cast }); this.frame.position.z = -.06; this.frame.visible = false; this.paper = piece(260, 370, 130, 185, sheet(name), { d: .04, n: 2, k: 1.5, glow, cast });
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.55), lambert({ alphaTest: .5, emissive: 0xffffff, emissiveIntensity: glow * .75 })); this.face.position.set(0, .26, .03); this.face.visible = false; this.face.userData.borrowed = true;
    const c = document.createElement('canvas'); c.width = 320; c.height = 84; this.ink = c.getContext('2d')!; this.number = textureOf(c); const price = new THREE.Mesh(new THREE.PlaneGeometry(2.1, .55), new THREE.MeshBasicMaterial({ map: this.number, transparent: true, depthWrite: false })); price.position.set(0, -1.3, .04); this.add(this.frame, this.paper, this.face, price);
  }
  /** The photo of this player, or else this figure, from the belt up to the top of the hat. Call it in each picture: the face on the paper moves with the figure, and after new clothes the old picture is gone. */
  show(p: Pirate, id: string): void {
    const m = this.face.material, photo = faces.get(id), map = photo ?? p.G.map; if (m.map !== map) { if (!m.map) m.needsUpdate = true; m.map = m.emissiveMap = map; } if (this.of === (photo ?? p)) return;
    this.of = photo ?? p; this.face.visible = true; const U = this.face.geometry.attributes.uv as THREE.BufferAttribute, { w, h, ax, ay } = p.cut, low = chinOf(p.id) - .23, high = tallOf(p.id) + .03, half = (high - low) * 1.8 / 1.55 / 2; for (let k = 0; k < 4; k++) if (photo) U.setXY(k, k % 2, k < 2 ? 1 : 0); else U.setXY(k, (ax + (k % 2 ? half : -half) * 100) / w, 1 - (ay - (k < 2 ? high : low) * 100) / h); U.needsUpdate = true;
  }
  /** The reward. null: nobody knows it yet */
  price(n: number | null): void {
    if (n === this.shown) return; this.shown = n; const g = this.ink; g.clearRect(0, 0, 320, 84); g.fillStyle = '#c4452e'; g.font = '600 66px "Barlow Semi Condensed"'; g.textAlign = 'center'; g.textBaseline = 'middle'; const text = n === null ? '?' : `${n}`, half = g.measureText(text).width / 2; g.fillText(text, n === null ? 160 : 188, 44); if (n !== null) g.drawImage(star ??= starPicture(), 188 - half - 66, 13, 56, 56); this.number.needsUpdate = true;
  }
}
