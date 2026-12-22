// Measures the way of one input: phone → server → TV picture → server → phone. The way back does not count. It is half the ping time of the TV and of the phone.
export const quantile = (L: number[], p: number): number => { const S = [...L].sort((a, b) => a - b); return S[Math.min(S.length - 1, Math.floor(S.length * p))] ?? 0; };

/** Where the time goes. server: from the input to the message for the TV. picture: from this message to the picture on the screen. back: the way back from the TV to the server. */
export interface Parts { server: number; picture: number; back: number }

/** Ping times of one connection */
export class Ping {
  private rtts: number[] = [];
  pong(z: number, t: number): void { this.rtts.push(t - z); if (this.rtts.length > 9) this.rtts.shift(); }
  clear(): void { this.rtts.length = 0; }
  /** Half the median, or null before the first answer */
  get half(): number | null { return this.rtts.length ? quantile(this.rtts, .5) / 2 : null; }
}

export class LatencyMeter {
  private inFlight = new Map<number, number>();
  private times: number[] = []; private server: number[] = []; private picture: number[] = [];
  private ping = new Ping();

  sent(n: number, t: number): void { this.inFlight.set(n, t); if (this.inFlight.size > 300) this.inFlight.delete(this.inFlight.keys().next().value!); }
  pong(z: number, t: number): void { this.ping.pong(z, t); }
  seen(n: number, t: number, p: Parts = { server: 0, picture: 0, back: 0 }): void {
    const since = this.inFlight.get(n), half = this.ping.half; if (since === undefined || half === null) return;
    for (const i of this.inFlight.keys()) if (i <= n) this.inFlight.delete(i);
    for (const [L, v] of [[this.times, t - since - half - p.back], [this.server, p.server], [this.picture, p.picture]] as const) { L.push(Math.max(0, v)); if (L.length > 50) L.shift(); }
  }
  /** Median and 95 percent value, and the medians of the parts, as soon as enough inputs are measured. */
  values(): { ms: number; ms95: number; server: number; picture: number } | null { return this.times.length < 8 ? null : { ms: quantile(this.times, .5), ms95: quantile(this.times, .95), server: quantile(this.server, .5), picture: quantile(this.picture, .5) }; }
  clear(): void { this.inFlight.clear(); this.ping.clear(); this.times.length = this.server.length = this.picture.length = 0; }
}
