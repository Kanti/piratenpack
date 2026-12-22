// Misst den Weg einer Eingabe: Handy → Server → TV-Bild → Server → Handy. Der Rückweg ist die halbe Ping-Zeit und wird abgezogen.
const teil = (L: number[], p: number) => { const S = [...L].sort((a, b) => a - b); return S[Math.min(S.length - 1, Math.floor(S.length * p))] ?? 0; };

export class Messung {
  private unterwegs = new Map<number, number>();
  private zeiten: number[] = [];
  private rtts: number[] = [];

  gesendet(n: number, t: number): void { this.unterwegs.set(n, t); if (this.unterwegs.size > 300) this.unterwegs.delete(this.unterwegs.keys().next().value!); }
  pong(z: number, t: number): void { this.rtts.push(t - z); if (this.rtts.length > 9) this.rtts.shift(); }
  gesehen(n: number, t: number): void {
    const ab = this.unterwegs.get(n); if (ab === undefined || !this.rtts.length) return;
    for (const i of this.unterwegs.keys()) if (i <= n) this.unterwegs.delete(i);
    this.zeiten.push(Math.max(0, t - ab - teil(this.rtts, .5) / 2)); if (this.zeiten.length > 50) this.zeiten.shift();
  }
  /** Median und 95-Prozent-Wert, sobald genug Eingaben gemessen sind. */
  werte(): { ms: number; ms95: number } | null { return this.zeiten.length < 8 ? null : { ms: teil(this.zeiten, .5), ms95: teil(this.zeiten, .95) }; }
  leeren(): void { this.unterwegs.clear(); this.zeiten.length = this.rtts.length = 0; }
}
