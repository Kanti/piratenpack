// The photo for the poster and the own cry: how they are packed, who may send them, and that nothing stays after the evening.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { WebSocket } from 'ws';
import { CRY, FACE, isCry, isFace, packCry, unpackCry } from '../src/shared/keepsake.ts';
import { Room } from '../src/server/room.ts';
import { startServer } from '../src/server/server.ts';
import { settings } from '../src/server/settings.ts';
import { WebSocket as Socket } from 'ws';

type M = Record<string, any>;
/** quiet seconds, a cry, and quiet seconds again */
const sound = (before: number, long: number, after: number, rate = 48_000, loud = .2): Float32Array => Float32Array.from({ length: Math.round((before + long + after) * rate) }, (_, i) => { const t = i / rate - before; return t >= 0 && t < long ? Math.sin(t * 2 * Math.PI * 220) * loud : Math.sin(i * 7.7) * .0008; });
const FACE_OK = `data:image/jpeg;base64,${'B'.repeat(300)}`, CRY_OK = packCry(sound(.5, 1, .5), 48_000)!;

test('A cry loses its silence, becomes loud, and is never too long', () => {
  for (const rate of [44_100, 48_000, 16_000]) for (const loud of [.05, .9]) { const x = unpackCry(packCry(sound(.8, .7, 1, rate, loud), rate)!), s = x.length / CRY.rate, top = Math.max(...x); assert.ok(s > .68 && s < .9, `${s} s`); assert.ok(top > .8 && top <= 1, `${top}`); }
  const long = packCry(sound(.2, 6, .2), 48_000)!; assert.ok(isCry(long)); assert.ok(unpackCry(long).length <= CRY.most * CRY.rate); assert.equal(packCry(sound(1, 0, 1), 48_000), null, 'nobody has shouted'); assert.equal(packCry(new Float32Array(0), 48_000), null);
});
test('The tone of a cry stays the same', () => { const x = unpackCry(CRY_OK); let n = 0, up = false; for (const v of x) { if (!up && v > .3) { up = true; n++; } else if (v < -.3) up = false; } assert.ok(n > 212 && n < 224, `${n} waves in one second`); });
test('Only a small JPEG is a face, and only a short text is a cry', () => {
  assert.ok(isFace(FACE_OK)); for (const no of [null, 3, '', 'data:image/svg+xml;base64,AAAA', `${FACE_OK}"`, `data:image/jpeg;base64,${'B'.repeat(FACE.longest)}`]) assert.ok(!isFace(no)); for (const no of [null, '', 'AAAA', `${'A'.repeat(400)}<`, 'A'.repeat(CRY.longest + 4)]) assert.ok(!isCry(no));
});

const socket = (L: M[]) => ({ readyState: 1, send: (t: string) => { L.push(JSON.parse(t)); }, close() { } }) as unknown as WebSocket;
test('The TV gets the photo and the cry, also after a reload, and after the evening both are gone', () => {
  const room = new Room(10), tv: M[] = [], kept = (L: M[]) => L.filter(m => m.t === 'keep'); room.tvJoins(socket(tv)); const phone: M[] = [], a = room.phoneJoins(socket([]), 'device-of-player-a', 'Ada')!, b = room.phoneJoins(socket(phone), 'device-of-player-b', 'Bo')!, cried = () => phone.filter(m => m.t === 'state').at(-1)!.cried; assert.equal(cried(), false, 'The phone reminds its player');
  room.keep(a, 'face', FACE_OK); room.keep(a, 'cry', CRY_OK); assert.equal(kept(tv).length, 1, 'not so fast'); room.keep(b, 'cry', CRY_OK); room.keep(b, 'name', 'x'); room.keep(b, 'face', '<b>'); room.keep('nobody', 'face', FACE_OK); assert.deepEqual(kept(tv).map(m => [m.id, m.what, m.fresh]), [[a, 'face', true], [b, 'cry', true]]);
  assert.equal(cried(), true); const again: M[] = []; room.tvJoins(socket(again)); assert.deepEqual(kept(again).map(m => [m.id, m.what, m.fresh]), [[a, 'face', false], [b, 'cry', false]]);
  const { cries } = (room as unknown as { evening: { night: { cries: Set<string> } } }).evening.night; assert.deepEqual([...cries], [b]); room.keep(b, 'cry', null); assert.equal(cries.size, 0); assert.equal(kept(again).at(-1)!.data, null);
  (room as unknown as { startAgain(): void }).startAgain(); assert.deepEqual([kept(again).at(-1)!.id, kept(again).at(-1)!.data], [a, null]); const third: M[] = []; room.tvJoins(socket(third)); assert.equal(kept(third).length, 0); room.shutDown();
});
test('A cry fits through the connection, but nothing else of this size', async () => {
  const box = await startServer({ ...settings({}, ['--local']), port: 0, speedFile: null, dataDir: null }), open = async (first: M) => { const got: M[] = [], s = new Socket(`ws://localhost:${box.port}/ws`, { origin: `http://localhost:${box.port}` }); let code = 0; s.on('message', d => got.push(JSON.parse(String(d)))); s.on('close', c => { code = c; }); await new Promise(ok => s.once('open', ok)); s.send(JSON.stringify(first)); return { got, s, code: () => code }; }, until = async (f: () => unknown) => { for (let i = 0; i < 200 && !f(); i++) await new Promise(ok => setTimeout(ok, 10)); assert.ok(f()); };
  try {
    const tv = await open({ t: 'tv' }); await until(() => tv.got.some(m => m.t === 'room')); const l = new URLSearchParams(String(tv.got.find(m => m.t === 'room')!.address).split('#')[1]), phone = await open({ t: 'hello', room: l.get('r'), key: l.get('k'), device: 'e'.repeat(32), name: 'E' }); await until(() => phone.got.some(m => m.t === 'welcome'));
    const long = packCry(sound(0, 4, 0), 48_000)!; assert.ok(long.length > 20_000); phone.s.send(JSON.stringify({ t: 'keep', what: 'cry', data: long })); await until(() => tv.got.some(m => m.t === 'keep' && m.data === long)); phone.s.send(JSON.stringify({ t: 'act', key: 'x', v: long })); await until(() => phone.code() === 1009);
  } finally { await box.close(); }
});
