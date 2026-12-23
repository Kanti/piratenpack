// High above the sea: only sky and clouds. Krakeel flies from the left to the right and pulls a banner. The colour of the sky goes from the last station to the next one, so nobody sees a cut.
import * as THREE from 'three';
import { INK, form, reseed, rr, sat, sp, type G2, type Point } from '../../stage/paintbox.js';
import { piece, toColor, type Card } from '../../stage/cardboard.ts';
import { billow } from '../../stage/mist.ts';
import { ease, easeMore } from '../../stage/path.ts';
import { h1 } from '../../stage/reef.ts';
import { cover } from '../../stage/renderer.ts';
import { ShowStage, type Kit, type Perch, type Place, type Pose } from '../../stage/show-stage.ts';
import type { Mood as Music } from '../../stage/sound.ts';
import { CLOSES } from '../../shared/show.ts';

/** The colour of the sky at the next station, and how bright the clouds are there */
const SKIES: Record<string, readonly [sky: string, light: string, stars: number]> = { wheel: ['#b88a98', '#ffe2d0', 0], fog: ['#a9b9d2', '#eef2fa', 0], reef: ['#7cbcc4', '#ffffff', 0], storm: ['#3a3f66', '#8a90b4', 0], customs: ['#8c7ca0', '#ffdcc8', 0], glitter: ['#8c7ca0', '#ffe6d4', 0], spy: ['#16264e', '#8ea4d8', 1], cave: ['#16264e', '#8ea4d8', 1] };
const MANY = 13, WIDE = 34;
function cloud(k: number): (g: G2) => void {
  return g => { reseed(70 + k * 3); const n = 5 + k, B: [number, number, number][] = []; for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, r = 46 + (1 - u * u) * rr(34, 52); B.push([u * 196, 34 - (1 - u * u) * rr(34, 74), r]); } for (let i = 0; i < 4; i++) B.push([-120 + i * 80, 36, 42]); billow(g, B, ['#dedcd8', '#b7bac6', '#7f86a0'], '#363d54'); };
}
interface Puff { all: THREE.Group; x: number; y: number; z: number; speed: number }

export class FlightStage extends ShowStage {
  private puffs: Puff[] = []; private paper: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; private ink: G2; private words = ''; private strings: THREE.Mesh[]; private stars: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>; private old = new THREE.Color(); private to = new THREE.Color(); private shone = new THREE.Color('#fff'); private lit = new THREE.Color('#fff'); private began = -1; private gone = 0;
  constructor(kit: Kit) {
    super(kit); const sc = this.scene; this.amb.intensity = 2.2; this.sun.intensity = 1.2; this.sunFrom.set(-8, 20, 24);
    const kinds: (() => Card)[] = [0, 1, 2].map(k => piece(560, 300, 280, 210, cloud(k), { d: .03, n: 1, cast: false }) as Card).map(c => () => c.clone() as Card);
    for (let i = 0; i < MANY; i++) { const z = -26 + i * 2.9, all = new THREE.Group(); all.add(kinds[i % 3]!()); all.scale.setScalar(1.5 + h1(i) * .9); sc.add(all); this.puffs.push({ all, x: h1(i + 5) * WIDE * 2, y: (h1(i + 11) - .5) * 15 + (i % 2 ? 4 : -4), z, speed: 3.4 + h1(i + 3) * 1.6 }); }
    const [c, g] = (() => { const c = document.createElement('canvas'); c.width = 900; c.height = 260; return [c, c.getContext('2d')!] as const; })(); this.ink = g as unknown as G2; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; this.paper = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.6, 24, 1), new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: .4, side: THREE.DoubleSide })); sc.add(this.paper);
    this.strings = [0, 1, 2].map(i => { const L = new THREE.Mesh(new THREE.PlaneGeometry(1, i < 2 ? .07 : .1), new THREE.MeshBasicMaterial({ color: toColor(i < 2 ? '#dcae80' : '#7e4732') })); L.frustumCulled = false; sc.add(L); return L; });
    const P = new Float32Array(90 * 3); for (let i = 0; i < 90; i++) P.set([(h1(i) - .5) * 90, (h1(i + 200) - .5) * 50, -40], i * 3); this.stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(P, 3)), new THREE.PointsMaterial({ color: toColor('#ffe9a8'), size: .3, transparent: true, opacity: 0 })); this.stars.frustumCulled = false; sc.add(this.stars);
  }
  protected override get still(): boolean { return true; }
  protected camera(): Pose { return { p: [0, 0, 18], b: [0, 0, 0], move: 0, push: 0 }; }
  protected place(): Place { return { x: 0, z: 40, gone: true, jump: true }; }
  /** He comes from the left, stays in the middle while he speaks, and leaves to the right. */
  private get flies(): number { return -19 + 21.6 * easeMore(this.t / 1.7) + this.gone * 16; }
  private get high(): number { return Math.sin(this.w * 1.3) * .5 - .6; }
  protected perch(): Perch { return { at: [this.flies, this.high, 0], fly: true, turn: 1, size: 1.9, jump: true }; }
  protected music(): Music { return { speed: 10, race: false, ending: -1, storm: 0, film: true, wood: 0 }; }
  protected play(dt: number): void {
    const t = this.t, w = this.w, D = this.data, [sky, light, stars] = SKIES[String(D.to)] ?? SKIES.wheel!, closes = this.v.show.closes; if (this.began !== this.v.show.at || t < .02) { this.began = this.v.show.at; if (t < .5) { this.old.copy(cover.color); this.sky.copy(this.old); this.shone.copy(this.lit); } }
    const k = ease((t - .5) / 2.4); this.to.copy(toColor(sky)); this.sky.copy(this.old).lerp(this.to, k); this.lit.copy(this.shone).lerp(toColor(light), k); this.stars.material.opacity += (stars * k - this.stars.material.opacity) * (1 - Math.exp(-dt * 4)); this.amb.color.copy(this.lit); this.amb.groundColor.copy(this.lit).multiplyScalar(.7); this.sun.color.copy(this.lit);
    // The camera still goes up at the start, and at the end it goes down again. So the clouds go down first, and then up.
    this.gone = closes === null ? 0 : sat((this.v.clock - closes) / CLOSES); const high = (1 - sat(t / 1.6)) ** 2 * 26 + this.gone ** 2 * 26; for (const p of this.puffs) { const x = ((p.x - w * p.speed) % (WIDE * 2) + WIDE * 2) % (WIDE * 2) - WIDE; p.all.position.set(x, p.y + high + Math.sin(w * .5 + p.x) * .2, p.z); }
    const words = (D.banner as string[] | undefined ?? []).join('|'); if (words !== this.words) this.write(this.words = words);
    const M = this.paper, X = this.flies, y = Math.sin(w * 1.3 - .5) * .5 - .6, A = M.geometry.attributes.position!; M.visible = !!words; for (let i = 0; i < A.count; i++) { const u = A.getX(i) / 9 + .5, wave = (1.15 - u) * .42; A.setY(i, (i < 25 ? 1.3 : -1.3) + Math.sin(w * 6 + u * 7) * wave); A.setZ(i, Math.cos(w * 6 + u * 7) * wave * .8); } A.needsUpdate = true; M.position.set(X - 7.4, y, -.3); // Two strings go from the banner to a belt around his belly. They follow each beat of his wings.
    const by = this.parrot.G.position.y + .92, belt = X - .36, end = X - 2.95; this.strings.forEach((L, i) => { const [ax, ay, bx, cy] = i < 2 ? [end, y + (i ? -1.05 : 1.05) + Math.sin(w * 6 + 7) * .06, belt, by] : [belt - .05, by, X + .4, by - .06]; L.visible = M.visible; L.position.set((ax + bx) / 2, (ay + cy) / 2, i < 2 ? -.1 : .25); L.rotation.z = Math.atan2(cy - ay, bx - ax); L.scale.x = Math.hypot(bx - ax, cy - ay); });
    if (this.is('fly') && this.once(.2)) this.sound.whoosh();
  }
  private write(words: string): void {
    const g = this.ink, [big = '', small = ''] = words.split('|'); g.clearRect(0, 0, 900, 260); reseed(8); form(g, sp([[8, 14, 1], [300, 8], [600, 12], [892, 10, 1], [886, 130], [892, 250, 1], [600, 246], [300, 252], [10, 246, 1], [46, 130, 1]] as Point[]), { c: ['#fffdf2', '#fbf0d6', '#dcae80'], ink: 7, n: 10 }); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${small ? 104 : 130}px "Barlow Semi Condensed"`; g.fillText(big, 470, small ? 96 : 134, 780); if (small) { g.fillStyle = '#a8542e'; g.font = '600 72px "Barlow Semi Condensed"'; g.fillText(small, 470, 190, 780); } (this.paper.material.map as THREE.Texture).needsUpdate = true;
  }
}
