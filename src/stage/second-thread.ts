// Asks a second thread to paint the drawings of the figures. The page never waits for a brush.
import type { Order } from './cutout.ts';
import type { FromPainter, ToPainter } from './painter.ts';

/** take gets each drawing when it is ready. The answer stops the work. */
export type Ask = (order: Order, take: (n: number, bitmap: ImageBitmap) => void) => () => void;

/** Gives null when this browser cannot do it. broken: it looked good, but it does not work. Then the page must paint the figures itself. */
export function secondThread(broken: () => void): Ask | null {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null;
  let next = 0; const waiting = new Map<number, (n: number, bitmap: ImageBitmap) => void>(), worker = new Worker('/painter.js'), tell = (m: ToPainter) => worker.postMessage(m);
  const fail = (why: string) => { console.warn('The second thread does not work, the page paints the figures itself.', why); waiting.clear(); worker.terminate(); broken(); };
  worker.onerror = e => fail(e.message);
  worker.onmessage = (e: MessageEvent<FromPainter>) => { const m = e.data; if ('broken' in m) return fail(m.broken); const take = waiting.get(m.id); if (take) take(m.n, m.bitmap); else m.bitmap.close(); };
  return (order, take) => { const id = next++; waiting.set(id, take); tell({ id, order }); return () => { waiting.delete(id); tell({ id, stop: true }); }; };
}
