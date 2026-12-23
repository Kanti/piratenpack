// What the crew does while the TV tells the story: it cheers, boos, throws tomatoes and holds up its mugs.
// All things are made at the start and used again, so a wild crew does not slow down the picture.
import * as THREE from 'three';
import { form, sat, sp, type G2 } from './paintbox.js';
import { piece, toColor, type Card } from './cardboard.ts';
import { twin } from './deck.ts';
import { paintIcon } from './icons.ts';
import { mug } from './inn.ts';
import { ease } from './path.ts';
import { h1, spring } from './reef.ts';
import type { Sound } from './sound.ts';

/** Seconds in the air, on the figure, and above a head */
const FLIES = .62, STICKS = 2.6, STAYS = 1.5;
const EACH = 14, BITS = 90, PAPERS = ['#e8693f', '#ffd670', '#1f9486', '#fffdf2', '#7cbcc4'].map(toColor);
type Kind = 'tomato' | 'splat' | 'cheer' | 'boo' | 'rum';
/** near: it comes from the lower edge, and nothing in the scene hides it */
interface Thing { kind: Kind; near: boolean; G: THREE.Group; age: number; from: THREE.Vector3; /** It moves with this figure. off: the place on it */ on: THREE.Object3D | null; off: THREE.Vector3; size: number; turn: number; hit?: () => void }

function bubble(word: string, dark: boolean): Card {
  return piece(190, 130, 95, 62, (g: G2) => { form(g, sp([[-82, -40, 1], [-30, -48], [78, -42, 1], [84, 6], [74, 32, 1], [14, 34, 1], [-6, 58, 1], [-12, 34, 1], [-76, 30, 1], [-86, -4]]), { c: dark ? ['#c9d2e4', '#a9b4d0', '#6a6a88'] : ['#fff5bc', '#ffd670', '#b07838'], ink: 5 }); g.fillStyle = '#1b1836'; g.font = '600 52px "Barlow Semi Condensed"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, 0, -4); }, { d: .05, k: 1.3, glow: .2 });
}
function splat(): Card {
  return piece(170, 170, 85, 78, (g: G2) => { form(g, sp(Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2, r = i % 2 ? 34 + h1(i) * 10 : 54 + h1(i + 7) * 20; return [Math.cos(a) * r, Math.sin(a) * r * (Math.sin(a) > 0 ? 1.15 : .9)] as [number, number]; })), { c: ['#ff8a6a', '#d8503c', '#8e2433'], ink: 4 }); g.fillStyle = '#ffd9a0'; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 10 + h1(i + 3) * 26; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, 5, 3, a, 0, 7); g.fill(); } }, { d: .03, k: 1.2 });
}

export class Reactions {
  private spare: Record<Kind, THREE.Group[]>; private front: Record<string, THREE.Group[]> = {}; private things: Thing[] = []; private bits: THREE.InstancedMesh; private flakes: { at: THREE.Vector3; v: THREE.Vector3; age: number; tone: number }[] = [];
  constructor(scene: THREE.Scene, private sound: Sound) {
    const many = (c: Card): THREE.Group[] => { const L: THREE.Group[] = [c, ...Array.from({ length: EACH - 1 }, () => twin(c))]; for (const q of L) { q.visible = false; scene.add(q); } return L; };
    this.spare = { tomato: many(piece(120, 120, 60, 60, g => { g.scale(.52, .52); paintIcon(g, 'tomato'); }, { d: .08, k: 1.2 })), splat: many(splat()), cheer: many(bubble('Bravo!', false)), boo: many(bubble('Buh!', true)), rum: many(piece(120, 130, 60, 110, g => mug(g, 0, 0, 1), { d: .08, k: 1.2 })) };
    for (const kind of ['tomato', 'cheer', 'boo', 'rum'] as const) this.front[kind] = this.spare[kind].splice(0, 1).flatMap(c => { this.spare[kind].push(c); const one = (c as Card).front, m = one.material.clone(); m.depthFunc = THREE.AlwaysDepth; return Array.from({ length: EACH }, () => { const G = new THREE.Group(), q = new THREE.Mesh(one.geometry, m); q.position.copy(one.position).add((c as Card).inner.position); q.renderOrder = 60; G.add(q); G.visible = false; scene.add(G); return G; }); });
    this.bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(.2, .13), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), BITS); this.bits.frustumCulled = false; this.bits.count = 0; for (let i = 0; i < BITS; i++) this.bits.setColorAt(i, PAPERS[i % PAPERS.length]!); scene.add(this.bits);
  }
  private start(kind: Kind, near: boolean, from: THREE.Vector3, on: THREE.Object3D | null, off: THREE.Vector3, size: number, hit?: () => void): void {
    const G = (near ? this.front[kind]! : this.spare[kind]).pop(); if (!G) return; this.things.push({ kind, near, G, age: 0, from: from.clone(), on, off: off.clone(), size, turn: Math.random() - .5, hit });
  }
  /** Above a head, or at the lower edge of the picture when the figure is not in it. on: it moves with this figure */
  show(kind: 'cheer' | 'boo' | 'rum', at: THREE.Vector3, on: THREE.Object3D | null, size: number): void {
    const S = this.sound; this.start(kind, !on, at, on, on ? AT.copy(at).sub(on.position) : AT.copy(at), size); if (kind === 'boo') S.boo(.8 + Math.random() * .5); else if (kind === 'rum') S.clink(); else S.clap();
    if (kind === 'cheer') for (let i = 0; i < 16; i++) { const a = Math.random() * 6.3, v = (1 + Math.random() * 1.6) * size; this.flakes.push({ at: at.clone(), v: new THREE.Vector3(Math.cos(a) * v, (2.6 + Math.random() * 2.4) * size, Math.sin(a) * v * .4 + .4), age: 0, tone: i }); } while (this.flakes.length > BITS) this.flakes.shift();
  }
  /** on: it sticks to this figure for a while. off: the place on it, or in the world */
  throw(from: THREE.Vector3, seen: boolean, on: THREE.Object3D | null, off: THREE.Vector3, size: number, hit?: () => void): void { this.sound.throws(); this.start('tomato', !seen, from, on, off, size, hit); }
  private aim(q: Thing): THREE.Vector3 { return q.on ? AT.copy(q.off).add(q.on.position) : AT.copy(q.off); }

  update(dt: number, camera: THREE.Camera): void {
    for (const q of [...this.things]) {
      const G = q.G; q.age += dt; const t = q.age; G.visible = true; G.quaternion.copy(camera.quaternion);
      if (q.on && !q.on.visible) { this.end(q); continue; }
      if (q.kind === 'tomato') {
        const k = t / FLIES; if (k >= 1 && q.hit) { this.sound.splat(); q.hit(); this.start('splat', false, q.from, q.on, q.off, q.size); this.end(q); continue; } if (k > 2.4) { this.end(q); continue; }
        G.position.copy(q.from).lerp(this.aim(q), k); G.position.y += Math.sin(Math.min(1.9, k) * Math.PI) * (1.2 + q.from.distanceTo(AT) * .1); G.rotateZ(-t * 13); G.scale.setScalar(q.size);
      } else if (q.kind === 'splat') {
        if (t > STICKS) { this.end(q); continue; } const k = sat((t - 1.1) / (STICKS - 1.1)); G.position.copy(this.aim(q)); G.position.y -= k * k * 1.1 * q.size; G.rotateZ(q.turn * 5); G.scale.set(q.size * spring(sat(t / .3)) * (1 - k * .5), q.size * spring(sat(t / .3)) * (1 + k * .35) * (1 - ease((t - STICKS + .35) / .35)) + .001, q.size);
      } else {
        if (t > STAYS) { this.end(q); continue; } const up = spring(sat(t / .35)), k = up * (1 - ease((t - STAYS + .22) / .22)); G.position.copy(this.aim(q)); G.position.y += (q.kind === 'rum' ? up * .5 + Math.abs(Math.sin(t * 5)) * .14 : t * .3) * q.size + (q.near ? (q.kind === 'rum' ? .15 : .75) * up * q.size : 0); G.rotateZ(q.kind === 'boo' ? Math.sin(t * 24) * .07 : q.kind === 'rum' ? Math.sin(t * 5) * .22 : q.turn * .3); G.scale.setScalar(Math.max(.001, k * q.size));
      }
    }
    let n = 0; this.flakes = this.flakes.filter(f => (f.age += dt) < 1.7); for (const f of this.flakes) { f.v.y -= 6.5 * dt; f.v.y = Math.max(f.v.y, -1.5); f.at.addScaledVector(f.v, dt); D.position.copy(f.at); D.rotation.set(f.age * 7 + f.tone, f.age * 5, f.tone); D.scale.setScalar(1 - ease((f.age - 1.3) / .4)); D.updateMatrix(); this.bits.setMatrixAt(n++, D.matrix); } this.bits.count = n; this.bits.instanceMatrix.needsUpdate = true;
  }
  private end(q: Thing): void { q.G.visible = false; this.things.splice(this.things.indexOf(q), 1); (q.near ? this.front[q.kind]! : this.spare[q.kind]).push(q.G); }
  dispose(): void { this.bits.dispose(); }
}
const AT = new THREE.Vector3(), D = new THREE.Object3D();
