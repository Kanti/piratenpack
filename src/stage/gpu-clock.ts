// Asks the graphics card how long it needs for each part of a picture. Chrome and Edge allow it.
// Firefox and Safari do not. There it puts a mark behind the picture and looks again and again until the card has reached it. That takes some ms longer than the work of the card, so the value is only an upper limit.
export type Part = 'shadow' | 'scene' | 'blur' | 'finish';
export type GpuTimes = Record<Part, number>;
interface Timer { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }
/** To ask costs a little time too, so it asks only for one of so many pictures. */
const EVERY = 6, EVERY_MARK = 10;
/** From so many marks the shortest time counts. The others had to wait for something else. */
const MARKS = 4, GIVE_UP = 300;

export class GpuClock {
  /** Milliseconds of the newest measured picture, or null */
  last: number | null = null;
  private marks: number[] = []; private start = 0; private marking = false;
  /** Not more than so many milliseconds for one picture of this size, or null */
  get atMost(): number | null { return this.marks.length < 2 ? null : Math.min(...this.marks); }
  /** The pictures have another size or another scene now. */
  forget(): void { this.marks = []; this.last = null; }
  private ext: Timer | null; private n = 0; private asking = false; private open: [Part, WebGLQuery][] = []; private waiting: [Part, WebGLQuery][][] = []; private sums: GpuTimes = { shadow: 0, scene: 0, blur: 0, finish: 0 }; private pictures = 0;
  constructor(private gl: WebGL2RenderingContext) { this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as Timer | null; }

  /** A new picture starts. */
  frame(): void {
    if (!this.ext) { this.start = this.n++ % EVERY_MARK === 0 && !this.marking ? performance.now() : 0; return; } if (this.waiting.length) this.read(); this.asking = this.n++ % EVERY === 0 && this.waiting.length < 4;
  }
  /** The next part starts, and the one before ends. null: the picture is ready. */
  part(name: Part | null): void {
    if (!name && this.start) this.mark();
    if (!this.asking || !this.ext) return; const { gl, ext } = this; if (this.open.length) gl.endQuery(ext.TIME_ELAPSED_EXT);
    if (!name) { this.waiting.push(this.open); this.open = []; this.asking = false; return; }
    const q = gl.createQuery(); if (!q) { this.asking = false; return; } gl.beginQuery(ext.TIME_ELAPSED_EXT, q); this.open.push([name, q]);
  }
  private mark(): void {
    const { gl, start } = this, sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), size = gl.drawingBufferWidth; this.start = 0; if (!sync) return; gl.flush(); this.marking = true;
    const look = (): void => {
      const ms = performance.now() - start, ready = gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.SIGNALED; if (!ready && ms < GIVE_UP) { setTimeout(look, 1); return; }
      gl.deleteSync(sync); this.marking = false; if (size === gl.drawingBufferWidth) { this.marks.push(ms); if (this.marks.length > MARKS) this.marks.shift(); }
    }; setTimeout(look, 1);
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
