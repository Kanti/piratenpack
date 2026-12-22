// Measures the way of one input: phone → server → TV picture → server → phone. The way back is half the ping time. It is subtracted.
const quantile = (L: number[], p: number) => { const S = [...L].sort((a, b) => a - b); return S[Math.min(S.length - 1, Math.floor(S.length * p))] ?? 0; };

export class LatencyMeter {
  private inFlight = new Map<number, number>();
  private times: number[] = [];
  private rtts: number[] = [];

  sent(n: number, t: number): void { this.inFlight.set(n, t); if (this.inFlight.size > 300) this.inFlight.delete(this.inFlight.keys().next().value!); }
  pong(z: number, t: number): void { this.rtts.push(t - z); if (this.rtts.length > 9) this.rtts.shift(); }
  seen(n: number, t: number): void {
    const since = this.inFlight.get(n); if (since === undefined || !this.rtts.length) return;
    for (const i of this.inFlight.keys()) if (i <= n) this.inFlight.delete(i);
    this.times.push(Math.max(0, t - since - quantile(this.rtts, .5) / 2)); if (this.times.length > 50) this.times.shift();
  }
  /** Median and 95 percent value, as soon as enough inputs are measured. */
  values(): { ms: number; ms95: number } | null { return this.times.length < 8 ? null : { ms: quantile(this.times, .5), ms95: quantile(this.times, .95) }; }
  clear(): void { this.inFlight.clear(); this.times.length = this.rtts.length = 0; }
}
