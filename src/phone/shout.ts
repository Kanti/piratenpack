// How loud somebody shouts into the phone. Nothing is recorded and nothing leaves the phone except one number.
// Without a microphone, or without permission for it, the player hits the screen instead.
const LISTENS = 2600, HITS = 16;
type How = 'waits' | 'listens' | 'hits' | 'done';
export class Shouter {
  private stream: MediaStream | null = null; private context: AudioContext | null = null; private frame = 0; private how: How | null = null; private hits = 0; private from = 0; private over = false;
  constructor(private level: (v: number) => void, private tell: (how: How, v: number) => void) { if (!navigator.mediaDevices?.getUserMedia) this.go('hits'); }
  private go(how: How, v = 0): void { this.how = how; this.tell(how, v); }
  /** The microphone needs a tap. */
  tap(): void { if (this.how === null) void this.listen(); }
  hit(): void {
    if (this.how !== 'hits' || this.over) return; navigator.vibrate?.(25); const now = performance.now(); if (!this.hits++) { this.from = now; setTimeout(() => this.finish(Math.min(1, this.hits / HITS)), LISTENS); } this.level(Math.min(1, .35 + this.hits / HITS * .65)); setTimeout(() => this.level(.1), 90);
  }
  private async listen(): Promise<void> {
    this.go('waits');
    try {
      const context = this.context = new AudioContext(); void context.resume(); const stream = this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (this.over) { this.end(); return; }
      const A = context.createAnalyser(); A.fftSize = 1024; context.createMediaStreamSource(stream).connect(A); const data = new Float32Array(A.fftSize), values: number[] = []; this.go('listens'); this.from = 0; const began = performance.now();
      const step = (now: number) => {
        if (this.over) return; A.getFloatTimeDomainData(data); let sum = 0; for (const x of data) sum += x * x; const v = loudness(Math.sqrt(sum / data.length)); this.level(v);
        // The time starts with the first noise. Who does not shout at all has some more seconds.
        if (!this.from && (v > .22 || now - began > 4000)) this.from = now; if (this.from) values.push(v); if (this.from && now - this.from > LISTENS) this.finish(score(values)); else this.frame = requestAnimationFrame(step);
      }; this.frame = requestAnimationFrame(step);
    } catch { if (!this.over) this.go('hits'); }
  }
  private finish(v: number): void { if (this.over) return; this.go('done', Math.round(v * 100) / 100); this.end(); }
  end(): void { this.over = true; cancelAnimationFrame(this.frame); for (const t of this.stream?.getTracks() ?? []) t.stop(); this.stream = null; void this.context?.close().catch(() => { /* already closed */ }); this.context = null; if (this.how !== 'done') this.level(0); }
}
/** From the effective value of the signal to 0 to 1. Normal speech is about .3, and only a real roar reaches 1. */
export const loudness = (rms: number): number => Math.min(1, Math.max(0, (20 * Math.log10(Math.max(1e-6, rms)) + 44) / 38));
/** Loud and long counts: half for the loudest moments, half for the whole time */
export function score(values: readonly number[]): number { if (!values.length) return 0; const L = [...values].sort((a, b) => b - a), top = L.slice(0, Math.max(1, Math.round(L.length * .12))), mean = (q: readonly number[]) => q.reduce((a, b) => a + b, 0) / q.length; return Math.min(1, mean(top) * .5 + mean(L) * .62); }
