import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { WebSocket } from 'ws';
import { settings } from '../src/server/settings.ts';
import { clean } from '../src/server/room.ts';
import { startServer, type Partybox } from '../src/server/server.ts';

const HOST_KEY = 'secret-secret-123', G1 = 'a'.repeat(32), G2 = 'b'.repeat(32), G3 = 'c'.repeat(32);
let box: Partybox;
type M = Record<string, any>;
class Wire {
  all: M[] = []; code: number | null = null; ws: WebSocket;
  constructor(origin = `http://localhost:${box.port}`) { this.ws = new WebSocket(`ws://localhost:${box.port}/ws`, { origin }); this.ws.on('message', b => this.all.push(JSON.parse(String(b)))); this.ws.on('close', c => { this.code = c; }); this.ws.on('error', () => { this.code ??= -1; }); }
  send(m: M) { const f = () => this.ws.send(JSON.stringify(m)); if (this.ws.readyState === 1) f(); else this.ws.once('open', f); }
  async until(f: (m: M) => boolean, ms = 3000): Promise<M> { const t = Date.now(); for (; ;) { const m = this.all.find(f); if (m) return m; if (Date.now() - t > ms) throw new Error('Message missing, last ones: ' + JSON.stringify(this.all.filter(q => q.t !== 'world').slice(-3))); await new Promise(r => setTimeout(r, 10)); } }
}
const link = (m: M) => new URLSearchParams(String(m.address).split('#')[1]);
let tv: Wire, r = '', k = '';

before(async () => {
  box = await startServer({ ...settings({ PARTYBOX_PASSWORD: HOST_KEY, PARTYBOX_MAX_PLAYERS: '3' }, ['--local']), port: 0 });
  tv = new Wire(); tv.send({ t: 'tv', key: HOST_KEY }); const l = link(await tv.until(m => m.t === 'room' && m.address)); r = l.get('r')!; k = l.get('k')!;
});
after(() => box.close());

test('Nobody gets in without the correct party key', async () => {
  for (const m of [{ room: r, key: 'wrong' }, { room: 'unknown', key: k }, { room: r }]) { const h = new Wire(); h.send({ t: 'hello', device: G1, name: 'X', ...m }); await h.until(q => q.t === 'refused'); }
  assert.equal(tv.all.filter(m => m.t === 'crew').at(-1)!.players.length, 0);
});

test('Other websites cannot connect', async () => { const h = new Wire('https://evil.example'); await new Promise(ok => setTimeout(ok, 200)); assert.equal(h.ws.readyState, 3); });

test('Only known files, no path tricks', async () => {
  for (const p of ['/../package.json', '/%2e%2e/package.json', '/src/server/main.ts', '/.env']) assert.equal((await fetch(`http://localhost:${box.port}${p}`)).status, 404);
  for (const p of ['/', '/tv', '/tv.js', '/phone.js', '/health', '/londrina.woff2']) assert.equal((await fetch(`http://localhost:${box.port}${p}`)).status, 200, p);
  const html = await (await fetch(`http://localhost:${box.port}/tv`)).text(); assert.ok(!html.includes(k) && !html.includes(HOST_KEY));
});

test('Two phones race, one drops out for a moment and gets its place back', async () => {
  const a = new Wire(), b = new Wire();
  a.send({ t: 'hello', room: r, key: k, device: G1, name: '  Anna\u0000 <b> ' }); const wa = await a.until(m => m.t === 'welcome'); assert.equal(wa.name, 'Anna <b>');
  b.send({ t: 'hello', room: r, key: k, device: G2, name: 'Ben' }); const wb = await b.until(m => m.t === 'welcome'); assert.notEqual(wa.color, wb.color);
  await a.until(m => m.t === 'state' && m.leader); assert.ok(!b.all.some(m => m.t === 'state' && m.leader));
  b.send({ t: 'go' }); await new Promise(ok => setTimeout(ok, 150)); assert.ok(!tv.all.some(m => m.t === 'phase' && m.phase === 'countdown'), 'Ben is not the leader');
  a.send({ t: 'go' }); await tv.until(m => m.t === 'phase' && m.phase === 'countdown');
  await tv.until(m => m.t === 'phase' && m.phase === 'race', 6000);
  a.send({ t: 'steer', n: 1, x: 1 }); await tv.until(m => m.t === 'world' && m.n[wa.id] === 1 && m.w.boats.find((q: M) => q.id === wa.id).v > 1);
  tv.send({ t: 'seen', id: wa.id, n: 1 }); await a.until(m => m.t === 'seen' && m.n === 1);
  b.ws.terminate(); await tv.until(m => m.t === 'crew' && m.players.some((s: M) => s.id === wb.id && !s.here));
  const b2 = new Wire(); b2.send({ t: 'hello', room: r, key: k, device: G2, name: 'Ben' }); assert.equal((await b2.until(m => m.t === 'welcome')).id, wb.id);
  a.ws.close(); b2.ws.close();
});

test('The boat has a limit', async () => {
  const c = new Wire(); c.send({ t: 'hello', room: r, key: k, device: G3, name: 'C' }); await c.until(m => m.t === 'welcome');
  const d = new Wire(); d.send({ t: 'hello', room: r, key: k, device: 'd'.repeat(32), name: 'D' }); assert.match((await d.until(m => m.t === 'refused')).reason, /voll/); c.ws.close();
});

test('Messages that are too large close the connection', async () => { const h = new Wire(); h.send({ t: 'hello', name: 'x'.repeat(5000) }); await new Promise(ok => setTimeout(ok, 200)); assert.equal(h.code, 1009); });

test('After too many wrong passwords the TV is blocked for a while, phones still get in', async () => {
  for (let i = 0; i < 8; i++) { const h = new Wire(); h.send({ t: 'tv', key: 'x' + i }); await h.until(m => m.t === 'refused'); }
  const h = new Wire(); h.send({ t: 'tv', key: HOST_KEY }); assert.match((await h.until(m => m.t === 'refused')).reason, /Zu viele/);
  const a = new Wire(); a.send({ t: 'hello', room: r, key: k, device: G1, name: 'Anna' }); await a.until(m => m.t === 'welcome'); a.ws.close();
});

test('After the end of the party the QR code is dead', async () => {
  let called = false; box.onEnd = () => { called = true; }; tv.send({ t: 'end' }); await tv.until(m => m.t === 'end');
  const h = new Wire(); h.send({ t: 'hello', room: r, key: k, device: G1, name: 'Anna' }); await h.until(m => m.t === 'refused'); await new Promise(ok => setTimeout(ok, 400)); assert.ok(called);
});

test('The start page opens a lobby: on the laptop without a password, on the server with it, and each time a new one', async () => {
  const start = async (env: Record<string, string>, args: string[]) => {
    const own = await startServer({ ...settings({ PARTYBOX_PASSWORD: HOST_KEY, ...env }, args), port: 0 });
    const ask = async (m: M, host = `localhost:${own.port}`): Promise<M> => { const w = new WebSocket(`ws://localhost:${own.port}/ws`, { origin: `http://${host}`, headers: { host } }); w.on('open', () => w.send(JSON.stringify({ t: 'tv', ...m }))); const a = await new Promise<M>(ok => w.on('message', b => { const q = JSON.parse(String(b)); if (q.t === 'room' || q.t === 'refused') ok(q); })); w.close(); await new Promise(ok => setTimeout(ok, 50)); return a; };
    return { own, ask };
  };
  const laptop = await start({}, ['--local']);
  try {
    assert.match(await (await fetch(`http://localhost:${laptop.own.port}/`)).text(), /Lobby starten/);
    assert.equal((await laptop.ask({ key: '', fresh: true })).t, 'room');
    assert.match((await laptop.ask({ key: '' }, 'evil.example')).reason, /Passwort/, 'Another name for this computer does not help');
  } finally { await laptop.own.close(); }
  const server = await start({ PARTYBOX_MODE: 'server', PARTYBOX_ADDRESS: 'https://party.example.de', PARTYBOX_MAX_ROOMS: '2' }, []);
  try {
    for (let i = 0; i < 12; i++) assert.match((await server.ask({ key: '', fresh: true })).reason, /Passwort/);
    const one = await server.ask({ key: HOST_KEY, fresh: true }), two = await server.ask({ key: HOST_KEY, fresh: true }); assert.notEqual(one.code, two.code);
    assert.equal((await server.ask({ key: HOST_KEY, room: two.code })).code, two.code, 'A reload continues the party');
    assert.equal((await server.ask({ key: HOST_KEY, fresh: true })).code, one.code, 'With no space left it takes an empty lobby'); assert.equal(server.own.rooms.size, 2);
  } finally { await server.own.close(); }
});

test('On the server a password and an HTTPS address are mandatory', () => {
  assert.throws(() => settings({ PARTYBOX_MODE: 'server' }, []), /PASSWORD/); assert.throws(() => settings({ PARTYBOX_MODE: 'server', PARTYBOX_PASSWORD: 'long-enough-1234' }, []), /ADDRESS/);
  assert.throws(() => settings({ PARTYBOX_MODE: 'server', PARTYBOX_PASSWORD: 'long-enough-1234', PARTYBOX_ADDRESS: 'http://x.de' }, []), /https/); assert.throws(() => settings({ PORT: 'abc' }, []), /PORT/);
  const e = settings({ PARTYBOX_MODE: 'server', PARTYBOX_PASSWORD: 'long-enough-1234', PARTYBOX_ADDRESS: 'https://party.example.de/' }, []); assert.equal(e.bindAddress, '0.0.0.0'); assert.equal(e.tunnel, 'off'); assert.equal(e.address, 'https://party.example.de'); assert.equal(settings({}, []).bindAddress, '127.0.0.1');
});

test('Names are cleaned', () => { assert.equal(clean('\u202Eabc\n\tdef'), 'abc def'); assert.equal(clean(''), 'Landratte'); assert.equal(clean('🏴‍☠️'.repeat(20)), '🏴‍☠️'.repeat(14)); });

test('A test phone comes in through the address, measures and never leads', async () => {
  const own = await startServer({ ...settings({ PARTYBOX_PASSWORD: HOST_KEY }, ['--local']), port: 0 });
  try {
    const f = new WebSocket(`ws://localhost:${own.port}/ws`, { origin: `http://localhost:${own.port}` }), all: M[] = [];
    f.on('message', b => { const m = JSON.parse(String(b)); all.push(m); if (m.t === 'world') for (const [id, n] of Object.entries(m.n)) f.send(JSON.stringify({ t: 'seen', id, n })); });
    await new Promise(ok => f.once('open', ok)); f.send(JSON.stringify({ t: 'tv', key: HOST_KEY })); await new Promise(ok => setTimeout(ok, 200)); f.send(JSON.stringify({ t: 'testPhone' })); f.send(JSON.stringify({ t: 'bot' }));
    await new Promise(ok => setTimeout(ok, 2500)); const crew = all.filter(m => m.t === 'crew').at(-1)!.players, h = crew.find((s: M) => s.test);
    assert.equal(crew.length, 2); assert.ok(h && !h.bot && h.here); assert.ok(h.ms !== null && h.ms < 100, `measured: ${h.ms}`);
    const e = new WebSocket(`ws://localhost:${own.port}/ws`, { origin: `http://localhost:${own.port}` }), l = link(all.find(m => m.t === 'room' && m.address)!), got: M[] = []; e.on('message', b => got.push(JSON.parse(String(b))));
    await new Promise(ok => e.once('open', ok)); e.send(JSON.stringify({ t: 'hello', room: l.get('r'), key: l.get('k'), device: G1, name: 'Echt' })); await new Promise(ok => setTimeout(ok, 200));
    assert.ok(got.some(m => m.t === 'state' && m.leader), 'The real phone is the leader, although the test phone was first'); f.close(); e.close();
  } finally { await own.close(); }
});
