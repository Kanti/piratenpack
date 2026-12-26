// The speech model runs in its own thread, so the game never waits for it.
import { createRequire } from 'node:module';
import { setPriority } from 'node:os';
import { join } from 'node:path';
import { parentPort, workerData } from 'node:worker_threads';
import type { Who } from '../../shared/show.ts';
import { figureOf, perform, wav } from './figures.ts';
import { sayable, soundsOf } from './words.ts';

interface Model { sampleRate: number; generateWithConfig(text: string, o: { sid: number; speed: number; phonemeCodepoints: number[][]; silenceScale: number }): { samples: Float32Array; sampleRate: number } }
type Espeak = (o: { arguments: string[]; print: () => void; printErr: () => void }) => Promise<{ FS: { readFile(name: string, o: { encoding: 'utf8' }): string } }>;

if (process.platform === 'linux') try { setPriority(10); } catch { /* Then it is as important as the game. */ }   // Only on Linux this is for one thread. Elsewhere it would be the whole game.
const dir = (workerData as { dir: string }).dir, quiet = () => { };
const { createOfflineTts } = createRequire(import.meta.url)('sherpa-onnx') as { createOfflineTts(o: object): Model }, espeak = ((await import('espeak-ng' as string)) as { default: Espeak }).default;
const model = createOfflineTts({ offlineTtsModelConfig: { offlineTtsVitsModelConfig: { model: join(dir, 'krakeel.onnx'), tokens: join(dir, 'tokens.txt'), lexicon: '', dataDir: '', dictDir: '', noiseScale: .35, noiseScaleW: .4, lengthScale: 1.15 }, numThreads: 1, debug: 0, provider: 'cpu' }, ruleFsts: '', ruleFars: '', maxNumSentences: 1 });

const ipa = async (text: string): Promise<string[]> => { const e = await espeak({ arguments: ['--phonout', 'sounds', '--ipa', '-q', '-b', '1', '-v', 'de', text], print: quiet, printErr: quiet }); return e.FS.readFile('sounds', { encoding: 'utf8' }).split('\n').map(q => q.trim()).filter(Boolean); };
async function speak(who: Who, text: string): Promise<{ data: string; seconds: number }> {
  const words = sayable(text), sounds = await soundsOf(words, ipa); if (!sounds.length) throw new Error('nothing to say');
  const raw = model.generateWithConfig(words, { sid: 0, speed: 1, silenceScale: 1, phonemeCodepoints: sounds.map(s => [...s].map(c => c.codePointAt(0)!)) }), { sound, rate } = perform(raw.samples, raw.sampleRate, figureOf(who));
  return { data: wav(sound, rate).toString('base64'), seconds: sound.length / rate };
}

let last: Promise<unknown> = Promise.resolve();
parentPort!.on('message', (m: { n: number; who: Who; text: string }) => { last = last.then(() => speak(m.who, m.text)).then(r => parentPort!.postMessage({ n: m.n, ...r }), e => parentPort!.postMessage({ n: m.n, error: String(e) })); });
parentPort!.postMessage({ ready: true });
