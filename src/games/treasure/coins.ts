// Coins that fall into the chest. Each one is a flat ball, thus many hundred of them can push each other in every picture.
import { h1 } from '../../stage/reef.ts';

/** The inside of the chest: half of the width, half of the depth, the floor */
export interface Box { x: number; z: number; floor: number }
/** The size of a coin, and its height for the pushing. The height is a little larger than the coin, because the coins lie at an angle. */
export const RADIUS = .27, HIGH = .115;
const CELL = RADIUS * 2, FLAT = RADIUS / HIGH, GRAVITY = 26;

export class Coins {
  /** Three numbers for each coin: the place, and the turn */
  readonly at: Float32Array; readonly turn: Float32Array; /** so many have started */ out = 0; /** so many have just touched something */ hits = 0;
  private old: Float32Array; private spin: Float32Array; private calm: Uint8Array; private grid = new Map<number, number[]>();
  constructor(readonly n: number, private box: Box, seed: number) {
    this.at = new Float32Array(n * 3); this.old = new Float32Array(n * 3); this.turn = new Float32Array(n * 3); this.spin = new Float32Array(n * 3); this.calm = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const r = (k: number) => h1(seed * .37 + i * 3.1 + k) - .5; this.at.set([r(0) * box.x * 1.5, 9 + r(1), r(2) * box.z * 1.3], i * 3); this.old.set(this.at.subarray(i * 3, i * 3 + 3), i * 3); this.turn.set([r(3) * 6, r(4) * 6, r(5) * 6], i * 3); this.spin.set([r(6) * 18, r(7) * 6, r(8) * 18], i * 3); }
  }
  /** Moves all coins that have started. The step is small, so nothing falls through the floor. */
  step(dt: number, out: number): void { this.hits = 0; this.out = Math.min(this.n, Math.max(this.out, Math.floor(out))); const parts = Math.max(1, Math.ceil(dt / .012)); for (let i = 0; i < parts; i++) this.part(dt / parts); }
  private part(dt: number): void {
    const { at, old, turn, spin, calm, box, grid, out } = this; grid.clear();
    for (let i = 0; i < out; i++) {
      const a = i * 3, slow = calm[i] ? .86 : .998; for (let k = 0; k < 3; k++) { const p = at[a + k]!, v = (p - old[a + k]!) * slow; old[a + k] = p; at[a + k] = p + v - (k === 1 ? GRAVITY * dt * dt : 0); }
      if (calm[i]) { const q = Math.exp(-dt * 9); for (const k of [0, 2]) { const flat = (h1(i * 1.7 + k) - .5) * .7; turn[a + k] = flat + (near(turn[a + k]!) - flat) * q; } } else for (let k = 0; k < 3; k++) turn[a + k]! += spin[a + k]! * dt; calm[i] = 0;
      const key = this.key(at[a]!, at[a + 2]!), L = grid.get(key); if (L) L.push(i); else grid.set(key, [i]);
    }
    for (let i = 0; i < out; i++) { const a = i * 3, cx = Math.floor(at[a]! / CELL), cz = Math.floor(at[a + 2]! / CELL); for (let x = cx - 1; x <= cx + 1; x++) for (let z = cz - 1; z <= cz + 1; z++) for (const j of grid.get(x * 64 + z) ?? []) if (j > i) this.push(a, j * 3); }
    for (let i = 0; i < out; i++) { const a = i * 3, y = box.floor + HIGH * .6; if (at[a + 1]! > 3.4) continue; for (const [k, most] of [[0, box.x - RADIUS], [2, box.z - RADIUS]] as const) at[a + k] = Math.min(most, Math.max(-most, at[a + k]!)); if (at[a + 1]! < y) { this.touch(a); at[a + 1] = y; } }
  }
  private key(x: number, z: number): number { return Math.floor(x / CELL) * 64 + Math.floor(z / CELL); }
  private touch(a: number): void { const i = a / 3; if (!this.calm[i] && this.old[a + 1]! - this.at[a + 1]! > .05) this.hits++; this.calm[i] = 1; }
  private push(a: number, b: number): void {
    const { at } = this, dx = at[a]! - at[b]!, dy = (at[a + 1]! - at[b + 1]!) * FLAT, dz = at[a + 2]! - at[b + 2]!, d = Math.sqrt(dx * dx + dy * dy + dz * dz), least = RADIUS * 2; if (d >= least || d < 1e-5) return; this.touch(a); this.touch(b);
    const q = (least - d) / d * .46; at[a]! += dx * q; at[b]! -= dx * q; at[a + 1]! += dy * q / FLAT; at[b + 1]! -= dy * q / FLAT; at[a + 2]! += dz * q; at[b + 2]! -= dz * q;
  }
  /** Lets all of them fall at once, for a picture that starts late. */
  settle(): void { for (let i = 0; i < 90; i++) this.step(.033, this.n * i / 45); }
  /** From the highest coin to the lowest one: so they leave the chest. */
  order(): number[] { return Array.from({ length: this.n }, (_, i) => i).sort((a, b) => this.at[b * 3 + 1]! - this.at[a * 3 + 1]!); }
}
/** The same turn, but near 0: a coin looks the same after half of a turn. */
const near = (a: number): number => a - Math.round(a / Math.PI) * Math.PI;
