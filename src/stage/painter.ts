// Paints the drawings of the figures in a second thread, for the TV and for the phones. So no picture waits for a brush.
import { PARROT_DRAWINGS, PIRATE_DRAWINGS, TALKERS, TALKER_DRAWINGS, artistOf, hardEdge, type Artist, type Order } from './cutout.ts';
import { setScale, useStyle } from './paintbox.js';
import { forgetParts } from './crew.ts';

/** A number starts or stops an order. The answer has the same number. */
export type ToPainter = { id: number; order: Order } | { id: number; stop: true };
export type FromPainter = { id: number; n: number; bitmap: ImageBitmap } | { broken: string };
/** done: so many of the drawings in the list are ready */
interface Job { id: number; order: Order; list: readonly number[]; done: number; artist: Artist }

const thread = globalThis as unknown as { document: unknown; onmessage: (e: MessageEvent<ToPainter>) => void; postMessage: (m: FromPainter, move: Transferable[]) => void };
thread.document = { createElement: () => new OffscreenCanvas(1, 1), getElementById: () => null };   // All that the paint box needs of a page
useStyle(1);

const jobs: Job[] = []; let busy = false;
/** The job is over. Its parts go too, because a player in the tavern tries many looks. */
function close(i: number): void { const [j] = jobs.splice(i, 1); if (j && !jobs.some(q => q.order.look === j.order.look)) forgetParts(j.order.look); }
const all = (look: string): number[] => Array.from({ length: look === 'parrot' ? PARROT_DRAWINGS : look in TALKERS ? TALKER_DRAWINGS : PIRATE_DRAWINGS }, (_, n) => n);
function begin(id: number, order: Order): Job { setScale(order.scale ?? 1.5); return { id, order, list: order.only ?? all(order.look), done: 0, artist: artistOf(order) }; }
/** All figures get their first drawings first. */
async function work(): Promise<void> {
  if (busy) return; busy = true;
  while (jobs.length) {
    const j = jobs.reduce((a, b) => b.done < a.done ? b : a), n = j.list[j.done++]!, { cut, setUp } = j.artist; setScale(j.order.scale ?? 1.5);
    setUp(n); cut.redraw(); const bitmap = await (j.order.flat ? createImageBitmap(hardEdge(cut.canvas)) : createImageBitmap(cut.canvas, { imageOrientation: 'flipY', premultiplyAlpha: 'none' })); thread.postMessage({ id: j.id, n, bitmap }, [bitmap]); if (j.done >= j.list.length && jobs.includes(j)) close(jobs.indexOf(j));
    await new Promise(ok => setTimeout(ok));   // A new order can come in between
  }
  busy = false;
}
const fail = (e: unknown) => thread.postMessage({ broken: String(e) }, []);
thread.onmessage = e => { const m = e.data; if ('stop' in m) { const i = jobs.findIndex(j => j.id === m.id); if (i >= 0) close(i); } else { try { jobs.push(begin(m.id, m.order)); } catch (f) { fail(f); } work().catch(fail); } };
