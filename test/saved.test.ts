// A restart of the server: the party comes back from its file, and its evening goes on at the same chapter.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { WebSocket as Socket, type WebSocket } from 'ws';
import { Evening } from '../src/games/evening.ts';
import { GEAR, Night } from '../src/games/show/night.ts';
import { LEAVE } from '../src/games/shipyard/timing.ts';
import { CLOSED } from '../src/games/harbor/timing.ts';
import { startControl } from '../src/server/control.ts';
import { Room } from '../src/server/room.ts';
import { FORMAT, Store, copy, refill, type SavedRoom } from '../src/server/saved.ts';
import { startServer } from '../src/server/server.ts';
import { settings } from '../src/server/settings.ts';

type M = Record<string, any>;
const FACE = `data:image/jpeg;base64,${'B'.repeat(300)}`, CRY = 'A'.repeat(800), STROKE = 'c1EsBkGQBkHzCWJxBkMABk';
const A = 'device-of-player-a', B = 'device-of-player-b';
const socket = (L: M[]) => ({ readyState: 1, send: (t: string) => { L.push(JSON.parse(t)); }, close() { } }) as unknown as WebSocket;
const inside = (r: Room) => r as unknown as { evening: Evening; yard: { ship: M; round: number; drawing(id: string): string[]; captain: string | null }; show: { view(): M } | null; phase: string; players: M[]; goOn(): void; shows: number };
const forward = (r: Room, s: number, until: () => boolean = () => false) => { for (let i = 0; i < s * 60 && !until(); i++) r.advance(1 / 60); };
/** The same party on a new server: only what a file can contain comes along. */
const restart = (r: Room): { room: Room; saved: SavedRoom } => { const dir = mkdtempSync(join(tmpdir(), 'piratenpack-')); try { const s = new Store(dir, 30); s.changed(r, true); const [saved] = new Store(dir, 30).load(); r.shutDown(); return { room: new Room(10, '', saved!.room, saved), saved: saved! }; } finally { rmSync(dir, { recursive: true, force: true }); } };
const join2 = (r: Room) => { const tv: M[] = [], a: M[] = [], b: M[] = []; r.tvJoins(socket(tv)); const ids = [r.phoneJoins(socket(a), A, 'Ada')!, r.phoneJoins(socket(b), B, 'Bo')!] as const; return { tv, a, b, ids, stage: () => r.stands(inside(r).shows) }; };

test('Everything that the evening remembers survives as JSON', () => {
  const e = new Evening('long'), n = e.night; e.clock = 77.5; n.meet([{ id: 'a', name: 'Ada', color: 1 }, { id: 'b', name: 'Bo', color: 2 }]); n.fame.add('a', 700); n.purse.add('a', 200); n.captain = n.crowned = 'a'; n.liar = n.teased = 'b'; n.patched = true; n.choices = { route: 'south', spies: ['b'], duel: 'won' };
  for (const g of GEAR.slice(0, 3)) n.give('b', g); n.curse('a'); n.medal('market', 'T', 'w', [['a', 1]]); n.remember('q', 'Ada', ['Bo']); n.answered.add('k1606'); n.dropped.add('yarn'); n.cries.add('a'); n.aboard.set('a', 3); n.tales = ['p338']; n.trust = 2; n.clues.add('moon'); for (let i = 0; i < 4; i++) e.next();
  // Each field must be different from its first value. So a new field cannot be forgotten here.
  const empty = copy(new Night()) as M; for (const [k, v] of Object.entries(copy(n) as M)) assert.notDeepEqual(v, empty[k], `This test does not fill night.${k}`);
  const back = refill(new Evening('short'), copy(e)); assert.deepEqual(copy(back), copy(e)); assert.ok(back.night instanceof Night); assert.equal(back.night.purse.of('a'), 250); assert.equal(back.night.fame.of('a'), 700); assert.ok(back.night.has('b', 'compass')); assert.equal(back.next(), e.next());
});
test('An old file with missing or strange values does not break a new version', () => {
  const e = refill(new Evening('middle'), { clock: 'x', length: 'long', night: { purse: { gold: [1, 2] }, moments: null, choices: { route: 'north' }, gone: 1 } }); assert.equal(e.clock, 0); assert.equal(e.length, 'long'); assert.equal(e.night.purse.of('a'), 0); assert.deepEqual(e.night.moments, []); assert.equal(e.night.choices.route, 'north'); assert.ok(!('gone' in e.night)); assert.equal(refill(new Evening('middle'), null).clock, 0);
});

test('In the shipyard the finished parts and the unfinished drawings survive', () => {
  const old = new Room(10), { ids: [a, b], tv } = join2(old); old.keep(a, 'face', FACE); old.keep(b, 'cry', CRY); old.plan(null, 'middle'); old.go(null); forward(old, 1); old.skip(null); forward(old, CLOSED + 1, () => old.state === 'yard');
  const paint = (r: Room, round: number, s = STROKE) => { for (const id of [a, b]) r.stroke(id, round, s); }; paint(old, 0); for (const id of [a, b]) old.handIn(id, 0, true); forward(old, 200, () => inside(old).yard.round === 1); const part = Object.keys(inside(old).yard.ship)[0]!; assert.ok(part); paint(old, 1); assert.equal(old.state, 'yard'); const ship = structuredClone(inside(old).yard.ship);
  const { room } = restart(old); assert.equal(room.state, 'lobby'); assert.ok(room.waiting); assert.equal(room.key, old.key); const now = join2(room); assert.deepEqual(now.ids, [a, b], 'The same phones are the same players');
  assert.deepEqual(now.tv.filter(m => m.t === 'keep').map(m => [m.id, m.what, m.data]), [[a, 'face', FACE], [b, 'cry', CRY]]); assert.deepEqual(now.tv.find(m => m.t === 'ship')!.parts, ship); forward(room, 5); assert.equal(room.state, 'lobby', 'It waits for the crew');
  room.go(null); assert.equal(room.state, 'yard'); assert.equal(inside(room).yard.round, 1); assert.deepEqual(inside(room).yard.drawing(a), [STROKE]); assert.deepEqual(now.a.filter(m => m.t === 'sheet').at(-1), { t: 'sheet', round: 1, strokes: [STROKE] });
  for (const id of [a, b]) room.handIn(id, 1, true); forward(room, 200, () => inside(room).yard.round === 2); assert.equal(Object.keys(inside(room).yard.ship).length, 2); room.skip(null); forward(room, LEAVE + 1, () => room.state === 'show'); assert.equal(room.state, 'show'); assert.ok(tv.length); room.shutDown();
});

test('In a file from before the fame, the gold was the fame', () => {
  const old = new Room(10), { ids: [a, b] } = join2(old); old.go(null, 'wheel'); inside(old).evening.night.meet([a, b].map((id, i) => ({ id, name: `${i}`, color: i }))); inside(old).evening.night.purse.add(a, 400); inside(old).goOn(); const night = (old.save().evening as M).night as M, had = (night.purse.gold as Map<string, number>).get(a)!; assert.equal(had, 450);
  const saved = old.save(), { fame: _, ...before } = night; void _; old.shutDown(); const room = new Room(10, '', saved.room, { ...saved, evening: { ...saved.evening as M, night: before } }), n = inside(room).evening.night;
  assert.equal(n.fame.of(a), had); assert.equal(n.fame.of(b), 50); assert.equal(n.purse.of(a), 50); room.shutDown();
});
test('In a show the chapter begins again, and nobody gets the fame twice', () => {
  const old = new Room(10), { ids: [a, b], stage } = join2(old), e = inside(old).evening; old.go(null, 'wheel'); stage(); assert.equal(old.state, 'show'); e.night.fame.add(a, 500); forward(old, 20); const before = inside(old).show!.view().game, clock = e.clock, n = inside(old).shows; assert.ok(clock > 0);
  old.keep(b, 'cry', CRY); const { room } = restart(old), now = join2(room); assert.equal(room.state, 'lobby'); assert.deepEqual([...inside(room).evening.night.cries], [b]); assert.ok(Math.abs(inside(room).evening.clock - clock) < .1, 'The time of the evening goes on');
  room.go(now.ids[1]); assert.equal(room.state, 'lobby', 'Only one phone gives the command'); room.go(now.ids[0]); assert.equal(room.state, 'show'); assert.equal(inside(room).show!.view().game, before); assert.ok(inside(room).shows > n, 'The TV must see that it is another show'); assert.equal(inside(room).evening.night.fame.of(a), 0, 'This fame came during the chapter');
  // The next chapter keeps all fame of the one before.
  inside(room).evening.night.fame.add(b, 300); inside(room).goOn(); const next = inside(room).show!.view().game, again = restart(room).room; join2(again); again.go(null); assert.equal(inside(again).show!.view().game, next); assert.equal(inside(again).evening.night.fame.of(b), 300); again.shutDown();
});

test('In the reef the race begins again. After the race its fame is safe', () => {
  const old = new Room(10), { ids: [a] } = join2(old); old.go(null, 'reef'); assert.equal(old.state, 'film'); const { room } = restart(old); join2(room); room.go(null); assert.equal(room.state, 'film');
  forward(room, 400, () => { room.steer(a, 1, Math.sin(performance.now()), 0); return room.state === 'ending'; }); assert.equal(room.state, 'ending'); const fame = inside(room).evening.night.fame.of(a); assert.ok(fame > 0); const { room: third } = restart(room); join2(third); third.go(null); assert.equal(third.state, 'show'); assert.equal(inside(third).evening.night.fame.of(a), fame); third.shutDown();
});

test('When all phones are away at the end of a chapter, the evening waits for them. But not forever', () => {
  const room = new Room(10), tv: M[] = [], w = socket([]); room.tvJoins(socket(tv)); const a = room.phoneJoins(w, A, 'Ada')!; room.go(null, 'wheel'); inside(room).evening.night.fame.add(a, 500); room.keep(a, 'face', FACE); room.phoneLeaves(a, w); inside(room).goOn(); assert.equal(room.state, 'lobby'); forward(room, 60); room.go(null); assert.equal(room.state, 'lobby', 'Nobody is there');
  room.phoneJoins(socket([]), A, 'Ada'); room.go(null); assert.equal(room.state, 'show'); assert.equal(inside(room).evening.night.fame.of(a), 500);
  const last = inside(room).players[0]!.ws as WebSocket; room.phoneLeaves(a, last); inside(room).goOn(); forward(room, 31 * 60, () => room.state === 'tavern'); assert.equal(room.state, 'tavern'); assert.equal(inside(room).players[0]!.face, null); assert.equal(inside(room).evening.night.fame.of(a), 0); room.shutDown();
});

test('A file of another format brings back only the crew', () => {
  const old = new Room(10), { ids } = join2(old); old.go(null, 'wheel'); const saved = { ...copy(old.save()) as SavedRoom, format: FORMAT + 1 }; old.shutDown(); const room = new Room(10, '', saved.room, saved); assert.equal(room.state, 'tavern'); assert.deepEqual(join2(room).ids, ids); room.shutDown();
});

test('Broken and old files go away, and only the user of the server can read the others', () => {
  const dir = mkdtempSync(join(tmpdir(), 'piratenpack-')), warn = console.error, said: string[] = []; try {
    const rooms = [new Room(10), new Room(10), new Room(10)] as const, s = new Store(join(dir, 'new'), 30), files = () => readdirSync(join(dir, 'new')).sort(), of = (r: Room) => `party-${r.code}.json`; for (const r of rooms) s.changed(r, true); assert.deepEqual(files(), rooms.map(of).sort());
    if (process.platform !== 'win32') { assert.equal(statSync(join(dir, 'new', of(rooms[0]))).mode & 0o777, 0o600); assert.equal(statSync(join(dir, 'new')).mode & 0o777, 0o700); }
    writeFileSync(join(dir, 'new', of(rooms[1])), '{"room"'); const past = new Date(Date.now() - 31 * 60_000); utimesSync(join(dir, 'new', of(rooms[2])), past, past); writeFileSync(join(dir, 'new', 'party-x.json.new'), '{'); writeFileSync(join(dir, 'new', 'other.txt'), 'x');
    assert.deepEqual(new Store(join(dir, 'new'), 30).load().map(q => q.room.code), [rooms[0].code]); assert.deepEqual(files(), ['other.txt', of(rooms[0])].sort()); s.drop(rooms[0].code); assert.deepEqual(files(), ['other.txt']); for (const bad of ['../x', '', 'a/b']) assert.equal(s.one(bad), null);
    console.error = (t: string) => { said.push(t); }; const no = new Store(join(dir, 'new', 'other.txt'), 30); no.changed(rooms[0], true); no.changed(rooms[0], true); assert.deepEqual(no.load(), []); assert.equal(said.length, 1, 'One warning is enough'); for (const r of rooms) r.shutDown();
  } finally { console.error = warn; rmSync(dir, { recursive: true, force: true }); }
});

test('A new server with the same folder takes over the party, and the end of the party deletes its file', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'piratenpack-')), start = () => startServer({ ...settings({ PARTYBOX_MODE: 'server', PARTYBOX_ADDRESS: 'https://party.example.de', PARTYBOX_DATA: dir }, []), port: 0, speedFile: null });
  const open = async (port: number, first: M) => { const got: M[] = [], s = new Socket(`ws://localhost:${port}/ws`, { origin: `http://localhost:${port}` }); s.on('message', d => got.push(JSON.parse(String(d)))); await new Promise(ok => s.once('open', ok)); s.send(JSON.stringify(first)); return { send: (m: M) => s.send(JSON.stringify(m)), get: async (t: string) => { for (let i = 0; i < 300; i++) { const m = [...got].reverse().find(q => q.t === t); if (m) return m; await new Promise(ok => setTimeout(ok, 10)); } throw new Error(`${t} is missing`); } }; };
  try {
    const first = await start(), tv = await open(first.port, { t: 'tv' }), room = await tv.get('room'), key = new URLSearchParams(String(room.address).split('#')[1]).get('k'), hello = { t: 'hello', room: room.code, key, device: 'a'.repeat(32), name: 'Ada' }, a = await open(first.port, hello), me = await a.get('welcome'); a.send({ t: 'keep', what: 'face', data: FACE }); await tv.get('keep'); tv.send({ t: 'go', from: 'wheel' }); await tv.get('show'); await first.close();
    const [file] = readdirSync(dir); writeFileSync(join(dir, 'party-strange.json'), JSON.stringify({ format: FORMAT, room: { code: 'strange', key: 'k'.repeat(22), host: 'h'.repeat(22) }, players: [null], place: 'evening' })); assert.ok(readFileSync(join(dir, file!), 'utf8').includes(FACE));
    const second = await start(), tv2 = await open(second.port, { t: 'tv', room: room.code, host: room.host }), a2 = await open(second.port, hello); assert.equal((await a2.get('welcome')).id, me.id); assert.equal((await tv2.get('phase')).phase, 'lobby'); assert.equal((await tv2.get('keep')).data, FACE); assert.equal((await tv2.get('room')).short, room.short);
    tv2.send({ t: 'end' }); await tv2.get('end'); assert.deepEqual(readdirSync(dir), ['party-strange.json'], 'A strange file does not stop the server, and its room begins again'); assert.equal(second.rooms.get('strange')!.state, 'tavern'); await second.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('Two servers with one folder: a party moves with its evening, also when it began after the start of the new server', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'piratenpack-')), start = async () => { const box = await startServer({ ...settings({ PARTYBOX_MODE: 'server', PARTYBOX_ADDRESS: 'https://party.example.de', PARTYBOX_DATA: dir }, []), port: 0, speedFile: null }), control = await startControl(box, 0); return { box, control, rooms: (body?: string) => fetch(`http://127.0.0.1:${control.port}/rooms`, body === undefined ? {} : { method: 'POST', body }).then(a => a.text()) }; };
  const party = (box: { rooms: Map<string, Room> }, code: string) => { const r = box.rooms.get(code)!, w = socket([]), tv = socket([]); r.tvJoins(tv); const id = r.phoneJoins(w, A, 'Ada')!; r.keep(id, 'face', FACE); r.go(null, 'wheel'); inside(r).evening.clock = 99; r.phoneLeaves(id, w); r.tvLeaves(tv); return id; };
  const old = await start(), code = async () => { const s = new Socket(`ws://localhost:${old.box.port}/ws`, { origin: `http://localhost:${old.box.port}` }), got = new Promise<string>(ok => s.on('message', d => { const m = JSON.parse(String(d)); if (m.t === 'room') ok(m.code); })); await new Promise(ok => s.once('open', ok)); s.send('{"t":"tv"}'); const c = await got; s.close(); await new Promise(ok => s.once('close', ok)); return c; };
  let next: Awaited<ReturnType<typeof start>> | null = null;
  try {
    const before = await code(), a = party(old.box, before); next = await start(); const after = await code(), b = party(old.box, after); assert.equal(next.box.rooms.has(after), false);
    assert.equal(await next.rooms(await old.rooms()), 'ok'); old.control.close(); await old.box.close();
    for (const [c, id] of [[before, a], [after, b]] as const) { const r: Room = next.box.rooms.get(c)!, w = socket([]); assert.equal(r.state, 'lobby'); assert.equal(inside(r).players[0]!.face, FACE); assert.equal(r.phoneJoins(w, A, 'Ada'), id); r.tvJoins(socket([])); r.go(null); assert.equal(r.state, 'show', 'The evening goes on'); }
  } finally { if (next) { next.control.close(); await next.box.close(); } rmSync(dir, { recursive: true, force: true }); }
});
