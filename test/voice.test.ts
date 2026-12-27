// The sentences with names, which the server speaks itself. The speech model is not in the repo, so a small copy takes its place here.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { WebSocket } from 'ws';
import { Evening } from '../src/games/evening.ts';
import { Show, callSeconds } from '../src/games/show/engine.ts';
import { startServer } from '../src/server/server.ts';
import { settings } from '../src/server/settings.ts';
import { figureOf, perform, stretch, wav } from '../src/server/voice/figures.ts';
import { sayable, soundsOf } from '../src/server/voice/words.ts';
import { LiveVoice, type Clip } from '../src/server/voice/voice.ts';
import { Speaker } from '../src/stage/speaker.ts';
import type { Sound } from '../src/stage/sound.ts';
import type { Who } from '../src/shared/show.ts';

const tone = (seconds: number, rate = 16000, fq = 180): Float32Array => Float32Array.from({ length: Math.round(seconds * rate) }, (_, i) => .3 * Math.sin(2 * Math.PI * fq * i / rate));

test('Only words get to the speech model, whatever a player types as a name', () => {
  assert.equal(sayable('Willkommen an Bord, 😀 Zoë!'), 'Willkommen an Bord, Zoë!'); assert.equal(sayable('1.196 Dublonen für Ann-Kathrin'), '1196 Dublonen für Ann-Kathrin'); assert.equal(sayable('--phonout=x'), 'phonout x');
  assert.equal(sayable('😀😀'), ''); assert.equal(sayable('Tom & Jerry'), 'Tom und Jerry'); assert.ok(sayable('a'.repeat(5000)).length <= 240);
});

test('Difficult words get their correct sound, and each part keeps its comma', async () => {
  const words: Record<string, string> = { 'Krakeel, komm!': 'kɾˈɑkeːl\nkˈɔm', Krakeel: 'kɾˈɑkeːl' }, ipa = async (t: string) => (words[t] ?? t).split('\n');
  assert.deepEqual(await soundsOf('Krakeel, komm!', ipa), ['krakˈeːl, kˈɔm!']);
  assert.deepEqual(await soundsOf('Nicht!', async () => ['nˈɪçt']), ['nˈɪcct!'], 'the model has learned only this sign for the soft ch'); assert.deepEqual(await soundsOf('Glück!', async () => ['ɡlˈʏk']), ['ɡlˈyk!']);
});

test('A figure has its own pitch and tempo, and is never too loud', () => {
  for (const who of ['krakeel', 'ironTooth', 'oracle', 'berta'] as const) {
    const f = figureOf(who), { sound, rate } = perform(tone(2), 16000, f), long = 2 / f.pitch / f.tempo + (f.echo ? .21 : 0); assert.ok(Math.abs(sound.length / rate - long) < .1, `${who} ${sound.length / rate} ${long}`);
    assert.ok(sound.every(v => Math.abs(v) <= .93)); assert.ok(Math.abs(sound[0]!) < .01 && Math.abs(sound.at(-1)!) < .01, 'no click at the ends');
  }
  const x = stretch(tone(1), .75, 16000); let n = 0; for (let i = 1; i < x.length; i++) if (x[i - 1]! < 0 && x[i]! >= 0) n++; assert.ok(Math.abs(n / (x.length / 16000) - 180) < 8, 'longer, but not lower');
  const b = wav(tone(.5), 16000); assert.equal(b.toString('latin1', 0, 4), 'RIFF'); assert.equal(b.length, 44 + 16000); assert.equal(perform(new Float32Array(400), 16000, figureOf('krakeel')).sound.length, 0, 'silence');
});

test('The story waits until a sentence with a name is over, and it does not wait for a voice that never comes', () => {
  const when = (aloud: ConstructorParameters<typeof Show>[7]) => { const e = new Evening(), crew = [{ id: 'a', name: 'Anna', color: 0, bot: false, here: true }]; e.night.meet(crew); let said = -1, over = -1; const s = new Show('wheel', function* (q) { q.soon('Hallo Anna!'); yield 1; yield* q.call('Hallo Anna!'); over = q.clock; }, e.night, crew, Math.random, () => 2, l => l, aloud); for (let i = 0; i < 900 && !s.finished; i++) { s.update(1 / 60, crew); if (said < 0 && s.view().say) said = s.view().say!.at; } return [said, over - said] as const; };
  const near = (a: number, b: number, why: string) => assert.ok(Math.abs(a - b) < .06, `${why}: ${a}, not ${b}`), plain = callSeconds('Hallo Anna!') + .35;
  { const [at, long] = when(undefined); near(at, 1, 'at once'); near(long, plain, 'as long as its text'); }
  { const [at, long] = when(() => 4); near(at, 1, 'it was ready before'); near(long, 4.6, 'the whole recording'); }
  { let n = 0; const [at, long] = when(() => ++n > 60 ? 4 : null); near(at, 2, 'it waits for the voice'); near(long, 4.6, 'the whole recording'); }
  { const [at, long] = when(() => null); near(at, 3.5, 'not longer than this'); near(long, plain, 'then only the text'); }
});

test('The TV plays the sound when it is there, waits for one that is on its way, and never breaks it off', () => {
  const played: string[] = [], ready: Record<string, number> = {}, coming = new Set<string>(), sound = { seconds: (k: string) => ready[k] ?? null, coming: (k: string) => coming.has(k), voice: (k: string) => played.push(k), squawk: () => played.push('squawk'), mumble: () => played.push('mumble'), loudness: {} } as unknown as Sound;
  const V = new Speaker(sound, { r1: 'Los!' }), step = (t: number) => V.update(t); ready['krakeel Hallo Anna!'] = 3; ready.r1 = 1;
  step(0); V.call('Hallo Anna!', 4); assert.deepEqual(played, ['krakeel Hallo Anna!']); V.hush(); V.say('r1', 9); step(3); assert.equal(V.caption, 'Hallo Anna!'); step(3.3); assert.equal(V.caption, 'Los!');
  step(5); coming.add('krakeel Hallo Ben!'); V.call('Hallo Ben!'); assert.equal(played.length, 2); step(5.5); assert.equal(V.caption, ''); ready['krakeel Hallo Ben!'] = 2; step(5.6); assert.equal(played.at(-1), 'krakeel Hallo Ben!');
  step(9); coming.add('oracle Ben'); V.call('Ben', 0, 'oracle'); step(10); assert.equal(V.caption, ''); step(10.6); assert.equal(V.caption, 'Ben'); assert.equal(played.at(-1), 'mumble'); step(20); V.call('Cem!'); assert.equal(played.at(-1), 'squawk');
});

/** Speaks at once, without a model */
class Quick extends LiveVoice {
  made: string[] = []; private sounds = new Map<string, Buffer>();
  constructor() { super(''); } override get works(): boolean { return true; } override wake(): void { } override file(key: string): Buffer | undefined { return this.sounds.get(key); }
  override async make(who: Who, text: string): Promise<Clip | null> { this.made.push(`${who} ${text}`); const c = { key: String(this.made.length).padStart(16, 'k'), seconds: 1, data: wav(tone(1), 16000) }; this.sounds.set(c.key, c.data); return c; }
}

test('The TV gets the sentences with names as files, also after it has connected again. Nobody can load others.', async () => {
  const voice = new Quick(), box = await startServer({ ...settings({}, ['--local']), port: 0, speedFile: null, dataDir: null }, voice), at = `localhost:${box.port}`;
  type M = Record<string, any>; const open = async (first: M) => { const got: M[] = [], s = new WebSocket(`ws://${at}/ws`, { origin: `http://${at}` }); s.on('message', d => got.push(JSON.parse(String(d)))); await new Promise(ok => s.once('open', ok)); s.send(JSON.stringify(first)); return { got, send: (m: M) => s.send(JSON.stringify(m)), until: async (f: (m: M) => boolean) => { for (let i = 0; i < 400; i++) { const m = got.find(f); if (m) return m; await new Promise(ok => setTimeout(ok, 20)); } throw new Error('Message missing'); } }; };
  try {
    const tv = await open({ t: 'tv' }), room = await tv.until(m => m.t === 'room'), k = new URLSearchParams(String(room.address).split('#')[1]).get('k'); await open({ t: 'hello', room: room.code, key: k, device: 'phone-phone-phone-1', name: 'Anna' }); tv.send({ t: 'trial', run: true }); await tv.until(m => m.t === 'phase' && m.trial); tv.send({ t: 'trial', run: 'yard/0' }); const clip = await tv.until(m => m.t === 'clip');
    assert.equal(clip.text, 'Anna! Mal einfach drauflos!'); assert.ok(voice.made.includes(`${clip.who} ${clip.text}`)); const r = await fetch(`http://${at}/say/${clip.key}.wav`); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'audio/wav'); assert.equal((await r.arrayBuffer()).byteLength, 32044);
    for (const p of ['/say/', '/say/kkkkkkkkkkkkkkkk.wav', `/say/${clip.key}`, `/say/../${clip.key}.wav`]) assert.equal((await fetch(`http://${at}${p}`)).status, 404, p);
    const again = await open({ t: 'tv', room: room.code, host: room.host }); assert.equal((await again.until(m => m.t === 'clip')).key, clip.key);
  } finally { await box.close(); }
});

test('Without its model the voice stays silent, and only the switch turns it on', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'piratenpack-')), v = new LiveVoice(dir); assert.equal(v.works, false); assert.equal(await v.make('krakeel', 'Hallo'), null); v.close();
  for (const PARTYBOX_VOICE of [undefined, 'off', '']) assert.equal(settings({ PARTYBOX_VOICE }, []).voiceDir, null); assert.equal(settings({ PARTYBOX_VOICE: 'on', PARTYBOX_DATA: '/x' }, []).voiceDir, join('/x', 'voice')); assert.match(settings({ PARTYBOX_VOICE: 'on', PARTYBOX_DATA: 'off' }, []).voiceDir!, /voice$/);
});
