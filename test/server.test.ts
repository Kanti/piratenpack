import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import test, { after, before } from 'node:test';
import { WebSocket } from 'ws';
import { readRooms, settings, writeRooms } from '../src/server/settings.ts';
import { Room, clean } from '../src/server/room.ts';
import { SCENES } from '../src/games/words.ts';
import { LEAVE } from '../src/games/shipyard/timing.ts';
import { CLOSED, DOOR, END, ON_THE_PHONES } from '../src/games/harbor/timing.ts';
import type { Evening } from '../src/games/evening.ts';
import { LATEST_START, RACE_FROM } from '../src/games/reef-slalom/timing.ts';
import { startServer, type Partybox } from '../src/server/server.ts';

const G1 = 'a'.repeat(32), G2 = 'b'.repeat(32), G3 = 'c'.repeat(32);
let box: Partybox;
type M = Record<string, any>;
class Wire {
  all: M[] = []; code: number | null = null; ws: WebSocket;
  constructor(origin = `http://localhost:${box.port}`) { this.ws = new WebSocket(`ws://localhost:${box.port}/ws`, { origin }); this.ws.on('message', b => this.all.push(JSON.parse(String(b)))); this.ws.on('close', c => { this.code = c; }); this.ws.on('error', () => { this.code ??= -1; }); }
  send(m: M) { const f = () => this.ws.send(JSON.stringify(m)); if (this.ws.readyState === 1) f(); else this.ws.once('open', f); }
  async until(f: (m: M) => boolean, ms = 3000): Promise<M> { const t = Date.now(); for (; ;) { const m = this.all.find(f); if (m) return m; if (Date.now() - t > ms) throw new Error('Message missing, last ones: ' + JSON.stringify(this.all.filter(q => q.t !== 'world').slice(-3))); await new Promise(r => setTimeout(r, 10)); } }
}
const link = (m: M) => new URLSearchParams(String(m.address).split('#')[1]);
let tv: Wire, r = '', k = '', host = '';

before(async () => {
  box = await startServer({ ...settings({ PARTYBOX_MAX_PLAYERS: '3' }, ['--local']), port: 0, speedFile: null, dataDir: null });
  tv = new Wire(); tv.send({ t: 'tv' }); const m = await tv.until(q => q.t === 'room'), l = link(m); host = m.host; r = l.get('r')!; k = l.get('k')!;
});
after(() => box.close());

test('Nobody gets in without the correct party key', async () => {
  for (const m of [{ room: r, key: 'wrong' }, { room: 'unknown', key: k }, { room: r }]) { const h = new Wire(); h.send({ t: 'hello', device: G1, name: 'X', ...m }); await h.until(q => q.t === 'refused'); }
  assert.equal(tv.all.filter(m => m.t === 'crew').at(-1)!.players.length, 0);
});

test('Other websites cannot connect', async () => { const h = new Wire('https://evil.example'); await new Promise(ok => setTimeout(ok, 200)); assert.equal(h.ws.readyState, 3); });

test('Only known files, no path tricks', async () => {
  for (const p of ['/../package.json', '/%2e%2e/package.json', '/src/server/main.ts', '/.env', '/voices/', '/voices/../rules.ts', '/voices/r99.mp3']) assert.equal((await fetch(`http://localhost:${box.port}${p}`)).status, 404);
  for (const p of ['/', '/tv', '/both', '/tv.js', '/phone.js', '/both.js', '/health', '/barlow.woff2', '/voices/r1.mp3', '/voices/r8.mp3', '/voices/b6.mp3', '/voices/h1.mp3']) assert.equal((await fetch(`http://localhost:${box.port}${p}`)).status, 200, p);
  const html = await (await fetch(`http://localhost:${box.port}/tv`)).text(); assert.ok(!html.includes(k) && !html.includes(host)); assert.match(await (await fetch(`http://localhost:${box.port}/`)).text(), /Lobby starten/);
});

test('Only our own pages can show our pages in a frame, and the page with TV and phone is not for searching', async () => {
  const a = await fetch(`http://localhost:${box.port}/both`); assert.equal(a.headers.get('x-frame-options'), 'SAMEORIGIN'); assert.match(a.headers.get('content-security-policy')!, /frame-ancestors 'self'/); assert.match(await a.text(), /<meta name="robots" content="noindex">/); assert.match(await (await fetch(`http://localhost:${box.port}/`)).text(), /href="\/both"/);
});

test('The TV asks for the recordings with an address that changes with them, because browsers keep them for a day', async () => {
  const js = await (await fetch(`http://localhost:${box.port}/tv.js`)).text(); assert.match(js, /\.mp3\?v=[0-9a-f]{10}`/); assert.doesNotMatch(js, /\bVOICES\b/); assert.equal((await fetch(`http://localhost:${box.port}/voices/h2.mp3?v=0123456789`)).status, 200);
});

test('Each line has a voice, and no two lines share a name', () => {
  const all = Object.entries(SCENES).flatMap(([scene, L]) => Object.keys(L).map(id => [scene, id] as const));
  assert.ok(all.length >= 40); assert.equal(new Set(all.map(l => l[1])).size, all.length);
  for (const [scene, id] of all) assert.ok(statSync(new URL(`../src/games/${scene}/voices/${id}.mp3`, import.meta.url)).size > 3000, id);
});

test('Icons, link preview and search engines: all files are there, only the start page is for searching', async () => {
  const get = (p: string) => fetch(`http://localhost:${box.port}${p}`);
  const types = { '/favicon.svg': 'image/svg+xml', '/favicon.ico': 'image/x-icon', '/apple-touch-icon.png': 'image/png', '/icon-192.png': 'image/png', '/icon-512.png': 'image/png', '/icon-maskable.png': 'image/png', '/preview.jpg': 'image/jpeg', '/site.webmanifest': 'application/manifest+json', '/robots.txt': 'text/plain; charset=utf-8' };
  for (const [p, type] of Object.entries(types)) { const a = await get(p); assert.equal(a.status, 200, p); assert.equal(a.headers.get('content-type'), type); assert.match(a.headers.get('cache-control')!, /max-age=86400/); }
  for (const i of (await (await get('/site.webmanifest')).json()).icons) assert.ok(i.src in types, i.src);
  const start = await (await get('/')).text(), view = await (await get('/tv')).text();
  for (const html of [start, view]) { assert.match(html, /<html lang="de">/); assert.match(html, /<title>Piratenpack/); for (const [, p] of html.matchAll(/<link[^>]* href="([^"]+)"/g)) assert.ok(p! in types, p); }
  assert.match(view, /<meta name="robots" content="noindex">/); assert.doesNotMatch(start, /noindex/); assert.doesNotMatch(await (await get('/robots.txt')).text(), /^Disallow: *\S/m, 'a search engine must read /tv to see the noindex');
  assert.match(start, /og:title/); assert.doesNotMatch(start, /\{address\}|canonical|og:image|og:url|ld\+json/, 'the laptop has no public address');
});

test('On the server the pages know their full address', async () => {
  const page = async (address: string) => { const own = await startServer({ ...settings({ PARTYBOX_MODE: 'server', PARTYBOX_ADDRESS: address }, []), port: 0, speedFile: null, dataDir: null }); try { return await (await fetch(`http://localhost:${own.port}/`)).text(); } finally { await own.close(); } };
  const html = await page('https://party.example.de/'); assert.doesNotMatch(html, /\{address\}/);
  for (const line of ['<link rel="canonical" href="https://party.example.de/">', '<meta property="og:url" content="https://party.example.de/">', '<meta property="og:image" content="https://party.example.de/preview.jpg">']) assert.ok(html.includes(line), line);
  assert.equal(JSON.parse(/<script type="application\/ld\+json">(.*)<\/script>/.exec(html)![1]!).url, 'https://party.example.de/');
  assert.doesNotMatch(await page('https://party.example.de/"><b>$&'), /<b>|\{address\}/);
});

test('Two phones race, one drops out for a moment and gets its place back', async () => {
  const a = new Wire(); let b = new Wire();
  a.send({ t: 'hello', room: r, key: k, device: G1, name: '  Anna\u0000 <b> ' }); const wa = await a.until(m => m.t === 'welcome'); assert.equal(wa.name, 'Anna <b>');
  b.send({ t: 'hello', room: r, key: k, device: G2, name: 'Ben' }); const wb = await b.until(m => m.t === 'welcome'); assert.notEqual(wa.color, wb.color);
  // The clothes: Everybody starts with own ones. The TV gets a change, and nobody can send nonsense.
  assert.notEqual(wa.outfit, wb.outfit); assert.equal(wa.dressed, false); a.send({ t: 'outfit', outfit: 'x'.repeat(7), done: true }); a.send({ t: 'outfit', outfit: '5141555', done: true }); await tv.until(m => m.t === 'crew' && m.players.some((s: M) => s.id === wa.id && s.outfit === '5141555' && s.dressed) && m.players.some((s: M) => s.id === wb.id && !s.dressed)); assert.ok(!tv.all.some(m => m.t === 'crew' && m.players.some((s: M) => s.outfit.includes('x'))));
  await a.until(m => m.t === 'state' && m.leader); assert.ok(!b.all.some(m => m.t === 'state' && m.leader));
  b.send({ t: 'go' }); await new Promise(ok => setTimeout(ok, 150)); assert.ok(!tv.all.some(m => m.t === 'phase' && m.phase !== 'tavern'), 'Ben is not the leader');
  a.send({ t: 'go' }); await tv.until(m => m.t === 'phase' && m.phase === 'intro'); await a.until(m => m.t === 'state' && m.phase === 'intro' && m.spot === 'inn');
  b.send({ t: 'skip' }); await new Promise(ok => setTimeout(ok, 150)); assert.equal(box.rooms.get(r)!.state, 'intro', 'Ben cannot end the intro');
  a.send({ t: 'skip' }); await tv.until(m => m.t === 'phase' && m.phase === 'yard'); await a.until(m => m.t === 'state' && m.yard?.part === 'hull');
  // In the shipyard: The TV hears that Ben has painted something, but not what. After a break his phone gets his strokes back.
  b.send({ t: 'stroke', round: 0, s: 'b2AAAAZZZZ' }); b.send({ t: 'stroke', round: 0, s: '<b>' }); await tv.until(m => m.t === 'yard' && m.yard.waiting.join() === wa.id); assert.ok(!tv.all.some(m => JSON.stringify(m).includes('b2AAAA')));
  b.ws.terminate(); await tv.until(m => m.t === 'crew' && m.players.some((s: M) => s.id === wb.id && !s.here)); b = new Wire(); b.send({ t: 'hello', room: r, key: k, device: G2, name: 'Ben' }); assert.deepEqual((await b.until(m => m.t === 'sheet')).strokes, ['b2AAAAZZZZ']); assert.ok(b.all.findIndex(m => m.t === 'state' && m.yard?.round === 0) < b.all.findIndex(m => m.t === 'sheet'), 'the phone knows the round first');
  a.send({ t: 'skip' }); await new Promise(ok => setTimeout(ok, 100)); assert.equal(box.rooms.get(r)!.state, 'yard', 'only the TV can end it'); tv.send({ t: 'skip' });
  // The market is a show: The TV says when its stage stands, each phone gets a panel, and an answer counts.
  const show = await tv.until(m => m.t === 'show' && m.show.game === 'market'); tv.send({ t: 'staged', n: show.n }); await a.until(m => m.t === 'state' && m.phase === 'show' && m.game === 'market' && m.panel?.kind === 'look' && m.purse.of === 2); await tv.until(m => m.t === 'live' && m.clock > 0);
  // Who has nothing to do can throw something: not too often, and only things that exist. The TV says who got it.
  const until = async (f: (m: M) => boolean) => { for (let i = 0; i < 60 * 30 && !tv.all.some(f); i++) { box.rooms.get(r)!.advance(1 / 60); if (i % 30 === 0) await new Promise(ok => setTimeout(ok, 1)); } await tv.until(f); }; await until(m => m.t === 'show' && !!m.show.say);
  for (const what of ['tomato', 'tomato', 'tomato', '<b>']) a.send({ t: 'react', what }); assert.deepEqual(await tv.until(m => m.t === 'react'), { t: 'react', id: wa.id, what: 'tomato' }); tv.send({ t: 'meant', id: wa.id, what: 'tomato', who: 'toString' }); tv.send({ t: 'meant', id: wa.id, what: 'tomato', who: 'krakeel' }); await new Promise(ok => setTimeout(ok, 60)); await until(m => m.t === 'show' && m.show.say?.line === 'k1601'); assert.equal(tv.all.filter(m => m.t === 'react').length, 1);
  { const R = box.rooms.get(r)!; for (let i = 0; i < 60 * 60 && !a.all.some(m => m.t === 'state' && m.panel?.kind === 'choice'); i++) { R.advance(1 / 60); if (i % 60 === 0) await new Promise(ok => setTimeout(ok, 1)); } const p = (await a.until(m => m.t === 'state' && m.panel?.kind === 'choice')).panel; a.send({ t: 'act', key: p.key, v: 99 }); a.send({ t: 'act', key: p.key, v: 1 }); await a.until(m => m.t === 'state' && m.panel?.kind === 'choice' && m.panel.chosen.join() === '1'); await tv.until(m => m.t === 'show' && m.show.board?.slips?.[1]?.by?.join() === wa.id); await new Promise(ok => setTimeout(ok, 380)); a.send({ t: 'react', what: 'boo' }); await new Promise(ok => setTimeout(ok, 60)); assert.ok(!tv.all.some(m => m.t === 'react' && m.what === 'boo'), 'there is a question now'); }
  while (box.rooms.get(r)!.state !== 'film') { tv.send({ t: 'skip' }); await new Promise(ok => setTimeout(ok, 40)); } await tv.until(m => m.t === 'phase' && m.phase === 'film' && m.boats.length === 2);   // no practice boat, nobody asked for one
  const room = box.rooms.get(r)!, forward = (s: number) => { for (let i = 0; i < s * 60; i++) room.advance(1 / 60); };
  forward(20); assert.equal(room.state, 'practice'); await tv.until(m => m.t === 'phase' && m.phase === 'practice' && m.waiting.length === 2);
  a.send({ t: 'steer', n: 1, x: 0, y: 0 }); a.send({ t: 'steer', n: 2, x: 1, y: 0 }); await tv.until(m => m.t === 'phase' && m.waiting.join() === wb.id); await a.until(m => m.t === 'state' && m.steered && m.phase === 'practice');
  forward(7); assert.equal(room.state, 'practice', 'Ben has not steered yet'); await tv.until(m => m.t === 'world' && m.n[wa.id] === 2 && m.w.boats.find((q: M) => q.id === wa.id).v > 1);
  tv.send({ t: 'seen', id: wa.id, n: 2 }); await a.until(m => m.t === 'seen' && m.n === 2);
  b.ws.terminate(); while (room.infos().find(s => s.id === wb.id)!.here) await new Promise(ok => setTimeout(ok, 10));
  forward(.1); assert.equal(room.state, 'race', 'nobody waits for a phone that is gone');
  const b2 = new Wire(); b2.send({ t: 'hello', room: r, key: k, device: G2, name: 'Ben' }); assert.equal((await b2.until(m => m.t === 'welcome')).id, wb.id);
  for (let i = 0; i < 4200 * 60 && room.state !== 'tavern'; i++) room.advance(1 / 60); assert.equal(room.state, 'tavern');
  a.ws.close(); b2.ws.close();
});

/** Ends all shows up to the reef, as the button on the TV does it */
const skipShows = (room: Room) => { for (let i = 0; i < 20 && room.state === 'show'; i++) room.skip(null); };

test('Only the first player and the TV choose the length of the evening, and only in the tavern', () => {
  const room = new Room(10), got = new Map<string, M>(), socket = (who: string) => ({ readyState: 1, send: (t: string) => { const m = JSON.parse(t); if (m.t === 'state' || m.t === 'phase') got.set(who, m); }, close() { } }) as unknown as WebSocket;
  room.tvJoins(socket('tv')); const a = room.phoneJoins(socket('a'), 'device-of-player-a', 'Ada')!, b = room.phoneJoins(socket('b'), 'device-of-player-b', 'Bo')!; assert.equal(got.get('tv')!.length, 'middle'); room.plan(b, 'long'); assert.equal(got.get('a')!.length, 'middle');
  room.plan(a, 'short'); assert.equal(got.get('tv')!.length, 'short'); assert.equal(got.get('b')!.length, 'short'); room.plan(null, 'long'); assert.equal(got.get('a')!.length, 'long'); for (const wrong of ['', 'toString', 3, null, undefined]) room.plan(a, wrong); assert.equal(got.get('a')!.length, 'long'); room.go(a); room.plan(a, 'short'); assert.equal(got.get('a')!.length, 'long'); room.shutDown();
});
test('One evening: tavern, intro, shipyard, shows, film, practice, race, ending, the storm, and then a new evening in the tavern', () => {
  const room = new Room(10), forward = (s: number, until?: string) => { for (let i = 0; i < s * 60 && room.state !== until; i++) room.advance(1 / 60); };
  const phases: string[] = [], tv = { readyState: 1, send: (t: string) => { const m = JSON.parse(t); if (m.t === 'phase' && !(m.phase === 'show' && phases.at(-1) === 'show')) phases.push(m.phase); if (m.t === 'show') room.stands(m.n); if (m.t === 'world') last = m; if (m.t === 'yard') yards.push(m.yard); if (m.t === 'ship') ships.push(m.parts); }, close() { } } as unknown as WebSocket; let last: M = {}, result: M[] = []; const yards: M[] = [], ships: M[] = [];
  // The captain always takes the way through the reef.
  Object.defineProperty((room as unknown as { evening: Evening }).evening.night.choices, 'route', { get: () => 'south', set() { } });
  room.onResult = (_, l) => { result = l; }; room.tvJoins(tv); room.go(null); assert.equal(room.state, 'tavern', 'nobody is on board');
  room.addBot(); room.go(null); assert.equal(room.state, 'intro'); forward(END - .1); assert.equal(room.state, 'intro'); assert.equal(last.w.boats.length, 0); forward(1, 'yard'); assert.equal(room.state, 'yard'); assert.equal(yards.at(-1)!.step, 'draw'); forward(400, 'show'); assert.equal(room.state, 'show'); forward(3000, 'film'); assert.deepEqual([...new Set(yards.map(y => y.step))], ['draw', 'nails', 'build', 'launch']); assert.equal(Object.keys(ships.at(-1)!).length, 4, 'the ship is ready'); assert.equal(room.state, 'film'); forward(1); assert.equal(last.w.boats.length, 1, 'one alone is enough');
  forward(60, 'race'); assert.ok(last.clock >= RACE_FROM && last.clock < RACE_FROM + .3, `race from ${last.clock}`); assert.ok(last.w.distance > 13);
  forward(200, 'ending'); assert.equal(result.length, 1); assert.equal(result[0]!.place, 1); room.go(null); assert.equal(room.state, 'ending');
  forward(11); assert.equal(room.state, 'ending', 'first the open sea, then the storm'); forward(9, 'show'); assert.equal(room.state, 'show', 'the storm on the deck, then the harbour of the navy'); forward(4200, 'tavern'); forward(.1); assert.equal(last.w.boats.length, 0); assert.deepEqual(phases, ['tavern', 'intro', 'yard', 'show', 'film', 'practice', 'race', 'ending', 'show', 'tavern']);
  assert.equal(Object.keys(ships.at(-1)!).length, 0, 'the next crew gets an old ship without paint'); assert.equal((room as unknown as { evening: Evening }).evening.night.crowned, null); room.go(null); assert.equal(room.state, 'intro'); forward(END + 1, 'yard'); assert.equal(room.state, 'yard', 'the next evening starts from the front'); room.shutDown();
});

test('The intro: each phone shows the place of its pirate, and clothes can still change', () => {
  const room = new Room(10), all: M[] = [], phone = { readyState: 1, send: (t: string) => { all.push(JSON.parse(t)); }, close() { } } as unknown as WebSocket, id = room.phoneJoins(phone, G1, 'Anna')!;
  const forward = (s: number) => { for (let i = 0; i < s * 60; i++) room.advance(1 / 60); }, spots = () => all.filter(m => m.t === 'state' && m.phase === 'intro').map(m => m.spot).filter((q, i, l) => q !== l[i - 1]);
  room.go(id); room.dress(id, '5141555', true); assert.equal(room.infos()[0]!.outfit, '5141555'); forward(DOOR - .5); assert.deepEqual(spots(), ['inn']); forward(1); assert.deepEqual(spots(), ['inn', 'quay']); forward(ON_THE_PHONES - DOOR); assert.deepEqual(spots(), ['inn', 'quay', 'plank']);
  room.phoneLeaves(id, phone); forward(END - ON_THE_PHONES); assert.equal(room.state, 'tavern', 'without a crew the ship does not leave');
  room.phoneJoins(phone, G1, 'Anna'); room.go(id); room.skip('somebody'); forward(.1); assert.equal(room.state, 'intro'); room.skip(id); forward(CLOSED - .1); assert.equal(room.state, 'intro', 'first the clouds close'); forward(.4); assert.equal(room.state, 'yard');
  room.skip(id); forward(LEAVE + .1); assert.equal(room.state, 'yard', 'only the TV can end the shipyard'); room.skip(null); forward(LEAVE + .1); assert.equal(room.state, 'show'); skipShows(room); assert.equal(room.state, 'film'); room.shutDown();
});

test('The race does not wait forever', () => {
  const room = new Room(10), phone = { readyState: 1, send() { }, close() { } } as unknown as WebSocket; const id = room.phoneJoins(phone, G1, 'Anna')!; room.go(id); room.skip(id);
  const forward = (s: number) => { for (let i = 0; i < s * 60; i++) room.advance(1 / 60); }; forward(CLOSED + .3); room.skip(null); forward(LEAVE + .1); skipShows(room); forward(5 + LATEST_START - 1); assert.equal(room.state, 'practice'); forward(2); assert.equal(room.state, 'race'); room.shutDown();
});

test('The boat has a limit', async () => {
  const c = new Wire(); c.send({ t: 'hello', room: r, key: k, device: G3, name: 'C' }); await c.until(m => m.t === 'welcome');
  const d = new Wire(); d.send({ t: 'hello', room: r, key: k, device: 'd'.repeat(32), name: 'D' }); assert.match((await d.until(m => m.t === 'refused')).reason, /voll/); c.ws.close();
});

test('Messages that are too large close the connection', async () => { const h = new Wire(); h.send({ t: 'hello', name: 'x'.repeat(5000) }); await new Promise(ok => setTimeout(ok, 200)); assert.equal(h.code, 1009); const q = new Wire(); q.send({ t: 'hello', name: 'x'.repeat(20000) }); await new Promise(ok => setTimeout(ok, 200)); assert.equal(q.code, 1009); });

test('After the end of the party the QR code is dead', async () => {
  const p = new Wire(); p.send({ t: 'hello', room: r, key: k, device: G1, name: 'Anna' }); await p.until(m => m.t === 'welcome');
  tv.send({ t: 'end' }); await tv.until(m => m.t === 'end'); await p.until(m => m.t === 'end');
  const h = new Wire(); h.send({ t: 'hello', room: r, key: k, device: G1, name: 'Anna' }); await h.until(m => m.t === 'refused'); assert.ok(!box.rooms.has(r));
});

test('The short code from the TV opens the party, nobody can try all codes', async () => {
  const own = await startServer({ ...settings({ PARTYBOX_MODE: 'server', PARTYBOX_ADDRESS: 'https://party.example.de' }, []), port: 0, speedFile: null, dataDir: null });
  const ask = async (from: string, first: M): Promise<M> => { const w = new WebSocket(`ws://localhost:${own.port}/ws`, { origin: `http://localhost:${own.port}`, headers: { 'x-forwarded-for': from } }); w.on('open', () => w.send(JSON.stringify(first))); return new Promise(ok => w.on('message', b => { const m = JSON.parse(String(b)); if (['room', 'party', 'refused'].includes(m.t)) ok(m); })); };
  try {
    const room = await ask('1.1.1.1', { t: 'tv' }), l = link(room), find = (from: string, short: unknown) => ask(from, { t: 'find', short });
    assert.match(room.short, /^[BCDFGHJKLMNPRSTWXZ]{4}$/); assert.equal(room.home, 'party.example.de');
    assert.deepEqual(await find('2.2.2.2', ` ${room.short.toLowerCase().slice(0, 2)} ${room.short.slice(2)}`), { t: 'party', room: l.get('r'), key: l.get('k') });
    for (const wrong of [undefined, '', 'AAAA', { a: 1 }]) assert.match((await find('3.3.3.3', wrong)).reason, /gibt es gerade nicht/);
    for (let i = 0; i < 16; i++) await find('3.3.3.3', 'AAAA');
    assert.match((await find('3.3.3.3', room.short)).reason, /zu oft falsch/); assert.equal((await find('4.4.4.4', room.short)).t, 'party', 'The others can still come in');
    const text = writeRooms(own.rooms.values()); assert.equal(readRooms(text)[0]!.short, room.short, 'The code stays the same after an update'); assert.equal(readRooms(text.slice(0, -5)).length, 1, 'Parties of an older version have no short code');
  } finally { await own.close(); }
});

test('Anybody can start a lobby, nobody can take over the lobby of somebody else', async () => {
  const own = await startServer({ ...settings({ PARTYBOX_MODE: 'server', PARTYBOX_ADDRESS: 'https://party.example.de', PARTYBOX_MAX_ROOMS: '4', PARTYBOX_MAX_ROOMS_EACH: '2' }, []), port: 0, speedFile: null, dataDir: null, graceSeconds: .2 });
  const open = async (from: string, m: M = {}): Promise<{ m: M; close(): void }> => { const w = new WebSocket(`ws://localhost:${own.port}/ws`, { origin: `http://localhost:${own.port}`, headers: { 'x-forwarded-for': `9.9.9.9, ${from}` } }); w.on('open', () => w.send(JSON.stringify({ t: 'tv', ...m }))); return { m: await new Promise<M>(ok => w.on('message', b => { const q = JSON.parse(String(b)); if (q.t === 'room' || q.t === 'refused') ok(q); })), close: () => w.close() }; };
  const pause = (ms: number) => new Promise(ok => setTimeout(ok, ms));
  try {
    const a = await open('1.1.1.1'), b = await open('2.2.2.2'); assert.notEqual(a.m.code, b.m.code);
    a.close(); await pause(50);
    for (const wrong of [undefined, 'x', link(a.m).get('k')]) { const t = await open(`3.3.3.${String(wrong).length}`, { room: a.m.code, host: wrong }); assert.notEqual(t.m.code, a.m.code, 'Also the key from the QR code does not open the TV view'); own.rooms.get(t.m.code)!.shutDown(); own.rooms.delete(t.m.code); }
    const again = await open('1.1.1.1', { room: a.m.code, host: a.m.host }); assert.equal(again.m.address, a.m.address, 'A reload continues the party');
    const second = await open('1.1.1.1'); assert.match((await open('1.1.1.1')).m.reason, /genug Partys/, 'One address cannot use all the space');
    const third = await open('4.4.4.4'); assert.match((await open('5.5.5.5')).m.reason, /genug Partys/);
    second.close(); await pause(300); assert.equal((await open('5.5.5.5')).m.t, 'room', 'An empty lobby makes space'); assert.ok(!own.rooms.has(second.m.code) && own.rooms.has(third.m.code)); assert.equal(own.rooms.size, 4);
  } finally { await own.close(); }
});

test('On the server an HTTPS address is mandatory', () => {
  assert.throws(() => settings({ PARTYBOX_MODE: 'server' }, []), /ADDRESS/); assert.throws(() => settings({ PARTYBOX_MODE: 'server', PARTYBOX_ADDRESS: 'http://x.de' }, []), /https/); assert.throws(() => settings({ PORT: 'abc' }, []), /PORT/);
  const e = settings({ PARTYBOX_MODE: 'server', PARTYBOX_ADDRESS: 'https://party.example.de/' }, []); assert.equal(e.bindAddress, '0.0.0.0'); assert.equal(e.address, 'https://party.example.de'); assert.equal(settings({}, []).bindAddress, '127.0.0.1');
});

test('Names are cleaned', () => { assert.equal(clean('\u202Eabc\n\tdef'), 'abc def'); assert.equal(clean(''), 'Landratte'); assert.equal(clean('🏴‍☠️'.repeat(20)), '🏴‍☠️'.repeat(14)); });

test('A test phone comes in through the address, measures and never leads', async () => {
  const own = await startServer({ ...settings({}, ['--local']), port: 0, speedFile: null, dataDir: null });
  try {
    const f = new WebSocket(`ws://localhost:${own.port}/ws`, { origin: `http://localhost:${own.port}` }), all: M[] = [];
    f.on('message', b => { const m = JSON.parse(String(b)); all.push(m); if (m.t === 'world') for (const [id, n] of Object.entries(m.n)) f.send(JSON.stringify({ t: 'seen', id, n, picture: 5, back: 0 })); });
    await new Promise(ok => f.once('open', ok)); f.send(JSON.stringify({ t: 'tv' })); await new Promise(ok => setTimeout(ok, 200)); f.send(JSON.stringify({ t: 'testPhone' })); f.send(JSON.stringify({ t: 'bot' }));
    await new Promise(ok => setTimeout(ok, 2500)); const crew = all.filter(m => m.t === 'crew').at(-1)!.players, h = crew.find((s: M) => s.test);
    assert.equal(crew.length, 2); assert.ok(h && !h.bot && h.here); assert.ok(h.ms !== null && h.ms < 100, `measured: ${h.ms}`);
    assert.ok(h.parts.picture === 5 && h.parts.server < 8, `An input does not wait for the next tick: ${JSON.stringify(h.parts)}`);
    const e = new WebSocket(`ws://localhost:${own.port}/ws`, { origin: `http://localhost:${own.port}` }), l = link(all.find(m => m.t === 'room' && m.address)!), got: M[] = []; e.on('message', b => got.push(JSON.parse(String(b))));
    await new Promise(ok => e.once('open', ok)); e.send(JSON.stringify({ t: 'hello', room: l.get('r'), key: l.get('k'), device: G1, name: 'Echt' })); await new Promise(ok => setTimeout(ok, 200));
    assert.ok(got.some(m => m.t === 'state' && m.leader), 'The real phone is the leader, although the test phone was first'); f.close(); e.close();
  } finally { await own.close(); }
});

test('The measurements of the TV are readable and contain only known values', async () => {
  const get = async (q = '') => (await (await fetch(`http://localhost:${box.port}/speed${q}`)).text()).split('\n').filter(Boolean).map(l => JSON.parse(l) as M);
  const tv = new Wire(); tv.send({ t: 'tv' }); const { host } = await tv.until(q => q.t === 'room');
  tv.send({ t: 'machine', card: 'Card <b>\u0007 1', cores: 8, screen: '1920x1080 @1', browser: 'Chrome 140', paint: 100, shaders: 200, secret: host });
  tv.send({ t: 'speed', phase: 'race', fps: 59.987, lines: 900, middle: 16.7, stage: -4, gpu: { shadow: 1, scene: 2.345, evil: 'x' }, name: 'Anna' }); tv.send({ t: 'speed', phase: 'race', fps: 1 });
  for (let i = 0; i < 100 && (await get()).length < 2; i++) await new Promise(ok => setTimeout(ok, 10));
  const [a, b, ...rest] = await get(); assert.equal(rest.length, 0, 'one TV cannot fill the list');
  assert.equal(a!.card, 'Card <b> 1'); assert.equal(b!.fps, 59.99); assert.equal(b!.stage, 0); assert.deepEqual(b!.gpu, { shadow: 1, scene: 2.35, blur: 0, finish: 0 }); assert.equal((await get('?n=1')).length, 1);
  const all = JSON.stringify([a, b]); for (const no of [host, k, 'Anna', 'evil', 'secret']) assert.ok(!all.includes(no), no);
});
