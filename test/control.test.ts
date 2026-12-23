import assert from 'node:assert/strict';
import test from 'node:test';
import { WebSocket } from 'ws';
import { startControl } from '../src/server/control.ts';
import { startServer } from '../src/server/server.ts';
import { settings } from '../src/server/settings.ts';

type M = Record<string, any>;

test('In an update the race ends on the old server, and its party moves to the new one', async () => {
  const start = async () => { const box = await startServer({ ...settings({}, ['--local']), port: 0, speedFile: null, dataDir: null }), control = await startControl(box, 0); return { box, control, ask: (path: string, body?: string) => fetch(`http://127.0.0.1:${control.port}${path}`, body === undefined ? {} : { method: 'POST', body }).then(a => a.text()) }; };
  const old = await start(), next = await start();
  /** The result is the first message of this type, or the HTTP status that refused the connection. */
  const say = (port: number, room: string, m: M, type: string, headers: Record<string, string> = {}) => new Promise<M | number>((ok, fail) => {
    const ws = new WebSocket(`ws://localhost:${port}/ws?r=${room}`, { origin: `http://localhost:${port}`, headers });
    ws.on('open', () => ws.send(JSON.stringify(m))); ws.on('message', b => { const a = JSON.parse(String(b)) as M; if (a.t === type) { ok(a); ws.close(); } else if (a.t === 'refused') { ok(a); ws.close(); } });
    ws.on('unexpected-response', (_, res) => { ok(res.statusCode!); ws.terminate(); }); ws.on('error', fail);
  });
  try {
    const room = await say(old.box.port, '', { t: 'tv' }, 'room') as M, k = new URLSearchParams(room.address.split('#')[1]).get('k'), asOld = { 'x-old-server': '1' };
    const hello = { t: 'hello', room: room.code, key: k, device: 'a'.repeat(32), name: 'Anna' };

    assert.equal(((await say(old.box.port, room.code, hello, 'welcome', asOld)) as M).t, 'welcome', 'The old server keeps its party');
    assert.equal(await say(old.box.port, '', { t: 'tv' }, 'room', asOld), 404, 'A new party goes to the new server');
    assert.equal(await say(old.box.port, 'unknown', hello, 'welcome', asOld), 404);
    assert.equal(((await say(next.box.port, room.code, hello, 'welcome')) as M).t, 'refused', 'Without an update the phone gets the reason');

    assert.equal(await old.ask('/racing'), 'no');
    const party = old.box.rooms.get(room.code)!; party.tvJoins({ readyState: 1, send() { }, close() { } } as unknown as Parameters<typeof party.tvJoins>[0]); party.addBot(); party.go(null); assert.equal(party.state, 'intro');
    assert.equal(await old.ask('/racing'), 'yes');

    assert.equal(await next.ask('/rooms', await old.ask('/rooms')), 'ok');
    assert.equal(((await say(next.box.port, room.code, hello, 'welcome')) as M).t, 'welcome', 'The QR code stays valid');
    assert.equal(((await say(next.box.port, room.code, { t: 'tv', room: room.code, host: room.host }, 'room')) as M).code, room.code, 'The TV keeps its party');
    await next.ask('/rooms', 'nonsense,,a.b.c'); assert.equal(next.box.rooms.size, 1);
  } finally { for (const s of [old, next]) { s.control.close(); await s.box.close(); } }
});
