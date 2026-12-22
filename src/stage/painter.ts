// Paints the drawings of the figures in a second thread. So the TV picture never waits for a brush.
import { PIRATE_DRAWINGS, PARROT_DRAWINGS, parrotCutout, parrotState, pirateCutout, setUpParrot, setUpPirate, type Cutout, type Order } from './cutout.ts';
import { Puppet, setScale, useStyle } from './paintbox.js';
import { forgetParts, needParts } from './crew.ts';

/** A number starts or stops an order. The answer has the same number. */
export type ToPainter = { id: number; order: Order } | { id: number; stop: true };
export interface FromPainter { id: number; n: number; bitmap: ImageBitmap }
interface Job { look: string; id: number; n: number; count: number; cut: Cutout; setUp: (n: number) => void }

const thread = globalThis as unknown as { document: unknown; onmessage: (e: MessageEvent<ToPainter>) => void; postMessage: (m: FromPainter, move: Transferable[]) => void };
thread.document = { createElement: () => new OffscreenCanvas(1, 1), getElementById: () => null };   // All that the paint box needs of a page
useStyle(1); setScale(1.5);

const jobs: Job[] = []; let busy = false;
/** The job is over. Its parts go too, because a player in the tavern tries many looks. */
function close(i: number): void { const [j] = jobs.splice(i, 1); if (j && !jobs.some(q => q.look === j.look)) forgetParts(j.look); }
function begin(id: number, { look, i, k }: Order): Job {
  if (look === 'parrot') { const s = parrotState(); return { look, id, n: 0, count: PARROT_DRAWINGS, cut: parrotCutout(s, k), setUp: n => setUpParrot(s, n) }; }
  needParts(look); const p = new Puppet(look, 0, { S: 1, t: 0, ph: 0, blink: 1 }); return { look, id, n: 0, count: PIRATE_DRAWINGS, cut: pirateCutout(p, k), setUp: n => setUpPirate(p, n, i) };
}
/** All figures get their first drawings first. */
async function work(): Promise<void> {
  if (busy) return; busy = true;
  while (jobs.length) {
    const j = jobs.reduce((a, b) => b.n < a.n ? b : a), n = j.n++;
    j.setUp(n); j.cut.redraw(); const bitmap = await createImageBitmap(j.cut.canvas, { imageOrientation: 'flipY', premultiplyAlpha: 'none' }); thread.postMessage({ id: j.id, n, bitmap }, [bitmap]); if (j.n >= j.count && jobs.includes(j)) close(jobs.indexOf(j));
    await new Promise(ok => setTimeout(ok));   // A new order can come in between
  }
  busy = false;
}
thread.onmessage = e => { const m = e.data; if ('stop' in m) { const i = jobs.findIndex(j => j.id === m.id); if (i >= 0) close(i); } else { jobs.push(begin(m.id, m.order)); void work(); } };
