// Measures the TV picture: how fast it is, and what takes how long. The server keeps the values, see /speed.
import { quantile } from '../shared/latency.ts';
import type { Machine } from '../shared/protocol.ts';

export class Meter {
  private frames: number[] = []; private sums = { stage: 0, draw: 0, page: 0 }; private blocked = 0;
  constructor() { try { new PerformanceObserver(l => { for (const e of l.getEntries()) this.blocked += e.duration; }).observe({ type: 'longtask' }); } catch { /* This browser does not tell it. */ } }
  /** dt: milliseconds since the last picture. The others: milliseconds of code for this one */
  frame(dt: number, stage: number, draw: number, page: number): void { if (dt > 1000) return; this.frames.push(dt); this.sums.stage += stage; this.sums.draw += draw; this.sums.page += page; }
  /** Values since the last call, or null when there were too few pictures */
  take() {
    const L = this.frames, n = L.length, time = L.reduce((a, b) => a + b, 0), { stage, draw, page } = this.sums, blocked = this.blocked; this.frames = []; this.sums = { stage: 0, draw: 0, page: 0 }; this.blocked = 0;
    return n < 10 ? null : { fps: n / time * 1000, middle: quantile(L, .5), slow: quantile(L, .95), worst: Math.max(...L), late: L.filter(x => x > 25).length, stage: stage / n, draw: draw / n, page: page / n, blocked: blocked / time * 1000 };
  }
}

export function machine(gl: WebGL2RenderingContext | null, paint: number, shaders: number): Machine {
  const ext = gl?.getExtension('WEBGL_debug_renderer_info'), card = gl ? String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : 'none';
  const browser = /(Edg|OPR|Firefox|Chrome|Version)\/(\d+)/.exec(navigator.userAgent.replace(/Chrome.*(Edg|OPR)/, '$1'))?.slice(1).join(' ') ?? '?';
  return { card, cores: navigator.hardwareConcurrency || 0, screen: `${innerWidth}x${innerHeight} @${Math.round(devicePixelRatio * 100) / 100}`, browser, paint, shaders };
}
