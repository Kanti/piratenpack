// The oars follow the real movement: forward they pull, back they push, and in a turn the outer oar works more than the inner one.
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export class Oars {
  /** Phase of the stroke, and the work: 1 is a strong pull, below 0 the oar pushes back. [left, right] */
  readonly phase: [number, number] = [0, .5]; readonly work: [number, number] = [.3, .3];
  /** side: from -1 (left) to 1 (right). ahead: from -1 (back) to 1 (forward) */
  row(dt: number, side: number, ahead: number): void {
    const want = [.3 + .9 * ahead + .9 * side, .3 + .9 * ahead - .9 * side], quick = 1 - Math.exp(-dt * 11);
    for (const i of [0, 1] as const) { this.work[i] += (clamp(want[i]!, -1.2, 1.5) - this.work[i]) * quick; this.phase[i] += this.work[i] * 7.5 * dt; }
  }
  /** So far the oar swings, in radians */
  reach(i: 0 | 1): number { return .14 + .26 * Math.min(1.2, Math.abs(this.work[i])); }
  /** The body follows the oar that works more. */
  get body(): number { return this.phase[Math.abs(this.work[0]) > Math.abs(this.work[1]) ? 0 : 1]; }
}
