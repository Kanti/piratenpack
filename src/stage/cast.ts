// The figures of the players. All scenes use the same ones, so each figure is painted only once and nobody waits for it at a change of the scene.
import * as THREE from 'three';
import { Pirate } from './cardboard.ts';
import { forgetParts, lookName } from './crew.ts';
import type { PlayerInfo } from '../shared/protocol.ts';

interface Actor { look: string; pirate: Pirate }
export class Cast {
  private all = new Map<string, Actor & { next: Actor | null }>();
  /** The figure of this player. After a change of the clothes the old one stays until the second thread has painted the new one. */
  get(c: PlayerInfo): Pirate {
    const look = lookName(c.color, c.outfit), make = (): Actor => ({ look, pirate: new Pirate(look, c.color + 1, 1.15) }); let a = this.all.get(c.id);
    if (!a) this.all.set(c.id, a = { ...make(), next: null });
    if (a.look === look) { if (a.next) this.drop(a.next); a.next = null; } else if (a.next?.look !== look) { if (a.next) this.drop(a.next); a.next = make(); a.next.pirate.prepare(); }
    if (a.next?.pirate.painted) { const old = { look: a.look, pirate: a.pirate }, from = old.pirate.G, to = a.next.pirate.G; to.position.copy(from.position); to.rotation.copy(from.rotation); from.parent?.add(to); Object.assign(a, a.next, { next: null }); this.drop(old); }
    return a.pirate;
  }
  /** Forgets everybody who is not in the crew any more. */
  keep(crew: readonly PlayerInfo[]): void { for (const [id, a] of this.all) if (!crew.some(c => c.id === id)) { this.all.delete(id); this.drop(a); if (a.next) this.drop(a.next); } }
  private drop(a: Actor): void { a.pirate.dispose(); a.pirate.G.removeFromParent(); a.pirate.G.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose(); o.customDepthMaterial?.dispose(); } }); if (![...this.all.values()].some(q => q.look === a.look || q.next?.look === a.look)) forgetParts(a.look); }
}

/** The place above each head on the screen, from 0 to 1. The names, the fame and the gold hang there. */
export function headsOf(L: Iterable<readonly [id: string, G: THREE.Object3D, /** where the figure stands, without its hops */ at?: THREE.Vector3]>, cam: THREE.Camera): { id: string; x: number; y: number }[] {
  return [...L].filter(([, G]) => G.visible).map(([id, G, at = G.position]) => { AIM.set(at.x, at.y + 2.95 * G.scale.y, at.z).project(cam); return { id, x: AIM.x / 2 + .5, y: .5 - AIM.y / 2 }; });
}
const AIM = new THREE.Vector3();
