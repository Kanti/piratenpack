// Asks the graphics card how long it needs for each part of a picture. Chrome and Edge allow it. In other browsers there are no values.
export type Part = 'shadow' | 'scene' | 'blur' | 'finish';
export type GpuTimes = Record<Part, number>;
interface Timer { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }
/** To ask costs a little time too, so it asks only for one of so many pictures. */
const EVERY = 6;

export class GpuClock {
  /** Milliseconds of the newest measured picture, or null */
  last: number | null = null;
  private ext: Timer | null; private n = 0; private asking = false; private open: [Part, WebGLQuery][] = []; private waiting: [Part, WebGLQuery][][] = []; private sums: GpuTimes = { shadow: 0, scene: 0, blur: 0, finish: 0 }; private pictures = 0;
  constructor(private gl: WebGL2RenderingContext) { this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as Timer | null; }

  /** A new picture starts. */
  frame(): void {
    if (!this.ext) return; if (this.waiting.length) this.read(); this.asking = this.n++ % EVERY === 0 && this.waiting.length < 4;
  }
  /** The next part starts, and the one before ends. null: the picture is ready. */
  part(name: Part | null): void {
    if (!this.asking || !this.ext) return; const { gl, ext } = this; if (this.open.length) gl.endQuery(ext.TIME_ELAPSED_EXT);
    if (!name) { this.waiting.push(this.open); this.open = []; this.asking = false; return; }
    const q = gl.createQuery(); if (!q) { this.asking = false; return; } gl.beginQuery(ext.TIME_ELAPSED_EXT, q); this.open.push([name, q]);
  }
  /** three.js draws the shadows at the start of the scene. This is where they end. */
  shadowsReady(): void { if (this.open.at(-1)?.[0] === 'shadow') this.part('scene'); }
  private read(): void {
    const { gl } = this, L = this.waiting[0]; if (!L || !L.every(([, q]) => gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE))) return;
    if (gl.getParameter(this.ext!.GPU_DISJOINT_EXT)) { for (const W of this.waiting.splice(0)) for (const [, q] of W) gl.deleteQuery(q); return; }   // The clock of the card has jumped. These values are wrong.
    this.waiting.shift(); let all = 0; for (const [k, q] of L) { const ms = Number(gl.getQueryParameter(q, gl.QUERY_RESULT)) / 1e6; this.sums[k] += ms; all += ms; gl.deleteQuery(q); } this.pictures++; this.last = all;
  }
  /** Mean times since the last call, or null */
  take(): GpuTimes | null {
    const n = this.pictures, s = this.sums; this.sums = { shadow: 0, scene: 0, blur: 0, finish: 0 }; this.pictures = 0;
    return n ? { shadow: s.shadow / n, scene: s.scene / n, blur: s.blur / n, finish: s.finish / n } : null;
  }
}
