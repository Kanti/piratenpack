// Speaks the sentences that no recording can know, because there are names and numbers in them.
// The speech model is not in the repo. The server loads it once, and it stays in the data folder.
import { createHash, randomBytes } from 'node:crypto';
import { createWriteStream, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { Worker } from 'node:worker_threads';
import type { Who } from '../../shared/show.ts';

/** One sentence as a sound file. key: its name in the address. Only who gets the key can load it. */
export interface Clip { key: string; seconds: number; data: Buffer }

/** Voice "thorsten" for piper, CC0. A fixed version, and the server checks the content. */
const FROM = 'https://huggingface.co/csukuangfj/vits-piper-de_DE-thorsten-low/resolve/1a9ef57726e4d4bb98d4cf3864528f4648e35650/';
const FILES = [
  { name: 'tokens.txt', from: 'tokens.txt', hash: '42d1a69ed2b91a51928a711aa228ed9f3dc021c6d359a3e9c4f37eb1d20f80bd' },
  { name: 'krakeel.onnx', from: 'de_DE-thorsten-low.onnx', hash: '4f11143425275494083771094721a28c818dba9b5b6b148554a44f733cb4b53f' },
];
/** The model needs about 350 MB of memory. So its thread ends after some minutes without a sentence. */
const IDLE_MS = 10 * 60_000, AGAIN_MS = 10 * 60_000;
/** So many sentences stay in the memory, and so many can wait. When a thread has failed so often, it stays off. */
const KEEPS = 240, WAITS = 80, FAILS = 3;

export class LiveVoice {
  private ready = false; private closed = false; private fails = 0; private worker: Worker | null = null; private idle: NodeJS.Timeout | null = null; private again: NodeJS.Timeout | null = null; private count = 0;
  private clips = new Map<string, Promise<Clip | null>>(); private files = new Map<string, Buffer>(); private open = new Map<number, (r: { data: string; seconds: number } | null) => void>();
  constructor(private dir: string, private say: (text: string) => void = () => { }) { }

  /** False: nobody can speak live. Then everything goes on as without a voice. */
  get works(): boolean { return this.ready && this.fails < FAILS; }

  /** Loads what is missing. Without internet it tries again later. */
  async start(): Promise<void> {
    try { mkdirSync(this.dir, { recursive: true }); for (const f of FILES) if (!existsSync(join(this.dir, f.name))) { if (f.name.endsWith('.onnx')) this.say('Krakeels Stimme für Namen und Zahlen wird geladen (63 MB, nur einmal) …'); await this.load(f); } if (!this.ready) { this.ready = true; this.say('Krakeels Stimme für Namen und Zahlen ist bereit.'); } }
    catch (e) { if (this.closed) return; this.say(`Krakeels Stimme für Namen und Zahlen fehlt noch: ${(e as Error).message}. Neuer Versuch in zehn Minuten.`); this.again = setTimeout(() => void this.start(), AGAIN_MS); this.again.unref(); }
  }
  private async load(f: typeof FILES[number]): Promise<void> {
    const part = join(this.dir, `${f.name}.${randomBytes(4).toString('hex')}.part`), h = createHash('sha256');
    try {
      const r = await fetch(FROM + f.from, { signal: AbortSignal.timeout(20 * 60_000) }); if (!r.ok || !r.body) throw new Error(`Antwort ${r.status}`);
      await pipeline(Readable.fromWeb(r.body as Parameters<typeof Readable.fromWeb>[0]), new Transform({ transform(c, _, next) { h.update(c); next(null, c); } }), createWriteStream(part)); if (h.digest('hex') !== f.hash) throw new Error('Die Datei hat einen falschen Inhalt'); renameSync(part, join(this.dir, f.name));
    } finally { rmSync(part, { force: true }); }
  }

  /** Starts the thread before the first sentence, so that nobody waits for it. */
  wake(): void { if (!this.works || this.closed) return; this.thread(); }
  /** Makes this sentence, or takes it from the memory. null: it does not work. */
  make(who: Who, text: string): Promise<Clip | null> {
    const k = `${who} ${text}`, old = this.clips.get(k); if (old) { this.clips.delete(k); this.clips.set(k, old); return old; } if (!this.works || this.closed || this.open.size >= WAITS) return Promise.resolve(null);
    const p = new Promise<{ data: string; seconds: number } | null>(ok => { const n = ++this.count; this.open.set(n, ok); this.thread().postMessage({ n, who, text }); })
      .then(r => { if (!r) { this.clips.delete(k); return null; } const c = { key: randomBytes(12).toString('base64url'), seconds: r.seconds, data: Buffer.from(r.data, 'base64') }; this.files.set(c.key, c.data); while (this.files.size > KEEPS) this.files.delete(this.files.keys().next().value!); return c; });
    this.clips.set(k, p); while (this.clips.size > KEEPS) this.clips.delete(this.clips.keys().next().value!); return p;
  }
  file(key: string): Buffer | undefined { return this.files.get(key); }
  close(): void { this.closed = true; if (this.again) clearTimeout(this.again); this.end(); }

  private thread(): Worker {
    if (this.idle) clearTimeout(this.idle); this.idle = setTimeout(() => this.end(), IDLE_MS); this.idle.unref(); if (this.worker) return this.worker;
    const w = this.worker = new Worker(new URL('./worker.ts', import.meta.url), { workerData: { dir: this.dir } }); w.unref();
    w.on('message', (m: { n?: number; data?: string; seconds?: number }) => { if (m.n === undefined) return; const ok = this.open.get(m.n); this.open.delete(m.n); ok?.(m.data ? { data: m.data, seconds: m.seconds! } : null); });
    w.on('error', e => { this.fails++; this.say(`Krakeels Stimme für Namen und Zahlen ist abgestürzt: ${e.message}`); }); w.on('exit', () => { if (this.worker === w) this.end(); }); return w;
  }
  private end(): void { const w = this.worker; this.worker = null; if (this.idle) clearTimeout(this.idle); this.idle = null; for (const ok of this.open.values()) ok(null); this.open.clear(); void w?.terminate(); }
}
