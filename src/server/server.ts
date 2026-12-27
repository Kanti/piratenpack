// HTTP for the two pages, WebSocket for everything that is live.
import { createServer, type IncomingMessage, type Server } from 'node:http';
import { createHash, timingSafeEqual } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import QRCode from 'qrcode';
import { WebSocketServer, type WebSocket } from 'ws';
import { SCENES } from '../games/words.ts';
import type { Placing, PlayerInfo, FromPhone, FromTv } from '../shared/protocol.ts';
import { randomKey, readShort, type RoomKey, type Settings } from './settings.ts';
import { Room, send } from './room.ts';
import { Store, type SavedRoom } from './saved.ts';
import { SpeedLog, machineLine, phoneLine, speedLine } from './speedlog.ts';
import { wifiNetwork, type Network } from './wifi.ts';
import type { LiveVoice } from './voice/voice.ts';

const fromHere = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const same = (a: string, b: string) => { const h = (s: string) => createHash('sha256').update(s).digest(); return timingSafeEqual(h(a), h(b)); };

/** All recordings are mp3 files with the same 56 kbit in each second. So the size tells the length. */
const VOICE_BYTES = 7000;
interface FileEntry { type: string; content: Buffer }

/** What is in src/site/: icons, the picture for link previews, and what search engines ask for. */
const SITE_TYPES: Record<string, string> = { '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
/** Link previews and search engines need full addresses. Without a public address, thus on the laptop, these lines go away. */
const withAddress = (html: string, address: string | null) => address ? html.replaceAll('{address}', () => address.replace(/[&"'<>]/g, c => `&#${c.charCodeAt(0)};`)) : html.replace(/^.*\{address\}.*\n/gm, '');

async function files(address: string | null): Promise<Map<string, FileEntry>> {
  const m = new Map<string, FileEntry>(), js = 'text/javascript; charset=utf-8', html = 'text/html; charset=utf-8', heard = createHash('sha256');
  for (const scene of Object.keys(SCENES)) { const voices = fromHere(`../games/${scene}/voices/`); for (const f of (await readdir(voices).catch(() => [])).sort()) { const content = await readFile(voices + f); m.set(`/voices/${f}`, { type: 'audio/mpeg', content }); heard.update(f).update(content); } }
  const r = await build({
    // The browser keeps a recording for a day. After a change the address is new, so nobody hears an old one.
    define: { VOICES: JSON.stringify(heard.digest('hex').slice(0, 10)) },
    entryPoints: { tv: fromHere('../tv/tv.ts'), phone: fromHere('../phone/phone.ts'), painter: fromHere('../stage/painter.ts'), both: fromHere('../both/both.ts') },
    bundle: true, minify: true, format: 'iife', target: ['es2020', 'safari15'], write: false, outdir: 'out',
  });
  for (const f of r.outputFiles) m.set('/' + f.path.split(/[\\/]/).pop()!, { type: js, content: Buffer.from(f.contents) });
  m.set('/', { type: html, content: Buffer.from(withAddress(await readFile(fromHere('../phone/index.html'), 'utf8'), address)) });
  m.set('/tv', { type: html, content: await readFile(fromHere('../tv/index.html')) });
  m.set('/both', { type: html, content: await readFile(fromHere('../both/index.html')) });
  m.set('/barlow.woff2', { type: 'font/woff2', content: await readFile(fileURLToPath(import.meta.resolve('@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-600-normal.woff2'))) });
  const site = fromHere('../site/'); for (const f of await readdir(site)) { const type = SITE_TYPES[extname(f)]; if (type) m.set(`/${f}`, { type, content: await readFile(site + f) }); }
  m.set('/health', { type: 'text/plain; charset=utf-8', content: Buffer.from('ahoi') });
  return m;
}

export interface Partybox {
  server: Server;
  port: number;
  rooms: Map<string, Room>;
  /** Takes over the parties of another server. */
  adopt(list: RoomKey[]): void;
  /** Writes all that is new to the disk, before the end. */
  save(): void;
  close(): Promise<void>;
  /** A room is new or gone. */
  onRooms: () => void;
  onResult: (players: PlayerInfo[], ranking: Placing[], picture: Room['picture']) => void;
  /** This address is in the QR code. */
  address: string;
  /** The entrance in the Wi-Fi, if there is one. */
  wifi: Network | null;
}

/** voice: speaks the sentences with names. The one who starts the server loads its model. */
export async function startServer(e: Settings, voice: LiveVoice | null = null): Promise<Partybox> {
  const pages = await files(e.address), rooms = new Map<string, Room>(), speed = new SpeedLog(e.speedFile), store = new Store(e.dataDir, e.idleMinutes);

  const server = createServer((req, res) => {
    const path = (req.url ?? '/').split('?')[0]!, f = req.method === 'GET' || req.method === 'HEAD' ? pages.get(path) : undefined;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');   // Only /both shows our pages in a frame.
    res.setHeader('Permissions-Policy', 'accelerometer=(self), gyroscope=(self), screen-wake-lock=(self), camera=(self), microphone=(self), geolocation=()');
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws: wss:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
    if (path === '/speed' && req.method === 'GET') { const n = Number(new URL(req.url!, 'http://x').searchParams.get('n')) || 60; res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }).end(speed.read(Math.min(1000, Math.max(1, n)))); return; }
    const clip = req.method === 'GET' && /^\/say\/([\w-]{16})\.wav$/.exec(path)?.[1], sound = clip ? voice?.file(clip) : undefined; if (sound) { res.writeHead(200, { 'Content-Type': 'audio/wav', 'Cache-Control': 'private, max-age=3600', 'Content-Length': sound.length }).end(sound); return; }
    if (!f) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Hier ist nur Wasser.'); return; }
    res.writeHead(200, { 'Content-Type': f.type, 'Cache-Control': /\.(woff2|mp3|svg|ico|png|jpg|webp|webmanifest|txt)$/.test(path) ? 'public, max-age=86400' : 'no-store', 'Content-Length': f.content.length });
    res.end(req.method === 'HEAD' ? undefined : f.content);
  });

  // On the server the reverse proxy adds the address of the phone at the end. Without a proxy only the real peer counts, because anybody can fake a header.
  const who = (req: IncomingMessage) => String((e.mode === 'server' && req.headers['x-forwarded-for']) || '').split(',').pop()!.trim() || req.socket.remoteAddress || '?';

  const wss = new WebSocketServer({
    server, path: '/ws', maxPayload: 24_576, perMessageDeflate: false,
    verifyClient: ({ origin, req }: { origin?: string; req: IncomingMessage }, answer: (ok: boolean, status?: number) => void) => {
      // Only our own pages can connect, not another website in the same browser.
      let own = false; try { own = !!origin && new URL(origin).host === req.headers.host; } catch { /* not an address */ }
      if (!own) return answer(false, 401);
      // During an update the router asks the old server first. With 404 the router goes to the new server.
      const asked = new URL(req.url ?? '/', 'http://x').searchParams; if (req.headers['x-old-server'] && !rooms.has(asked.get('r') ?? '') && !byShort(readShort(asked.get('c')))) return answer(false, 404);
      answer(true);
    },
  });

  const sendRoom = async (r: Room) => {
    const address = `${box.address}/#r=${r.code}&k=${r.key}`, reach = e.mode === 'server' ? 'internet' : box.wifi ? 'wifi' : 'here';
    send(r.tv, { t: 'room', code: r.code, short: r.short, home: new URL(box.address).host, host: r.host, address, reach, qr: await QRCode.toString(address, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1b1836', light: '#fbf0d6' } }) });
  };

  const byShort = (short: string) => [...rooms.values()].find(r => r.short === short);
  /** Wrong codes of each address. So nobody can try them all. */
  const wrong = new Map<string, { n: number; since: number }>(), MAX_WRONG = 20, WRONG_MS = 10 * 60_000;

  let near: Server | null = null, closed = false;
  const box: Partybox = {
    server, port: e.port, address: '', rooms, wifi: null, onRooms: () => { }, onResult: () => { },
    // Both servers can use one folder. Then the file is newer than what this server has read at its start.
    adopt(list) { for (const r of list) { const old = rooms.get(r.code); if (old && !old.empty) continue; const saved = store.one(r.code); if (old && !saved) continue; old?.shutDown(); store.cancel(r.code); newRoom('', r, saved); } },
    save() { store.flush(rooms.values()); },
    async close() { closed = true; voice?.close(); clearInterval(sweep); if (e.mode === 'laptop') for (const r of rooms.keys()) store.drop(r); else box.save(); for (const r of rooms.values()) r.shutDown(e.mode === 'laptop' ? { t: 'refused', reason: 'Die Party ist vorbei.' } : undefined); rooms.clear(); for (const c of wss.clients) c.terminate(); wss.close(); near?.closeAllConnections(); near?.close(); server.closeAllConnections(); await new Promise<void>(ok => server.close(() => ok())); },
  };

  const remove = (r: Room) => { r.shutDown({ t: 'end' }); rooms.delete(r.code); store.drop(r.code); box.onRooms(); };
  const newRoom = (owner: string, fixed?: RoomKey, saved?: SavedRoom | null): Room => {
    let r = new Room(e.maxPlayers, owner, fixed, saved); while (!fixed && byShort(r.short)) { r.shutDown(); r = new Room(e.maxPlayers, owner); }
    r.voice = voice; r.onResult = (s, l) => box.onResult(s, l, r.picture); r.seconds = line => (pages.get(`/voices/${line}.mp3`)?.content.length ?? 14_000) / VOICE_BYTES; rooms.set(r.code, r); r.onChange = now => store.changed(r, now); if (!saved) store.changed(r, true); box.onRooms(); return r;
  };
  /** Anybody can start a lobby. When there is no more space, the oldest empty one goes away. A party with people in it always stays. */
  const newLobby = (owner: string): Room | null => {
    const makeSpace = (list: Room[], max: number) => { if (list.length < max) return true; const old = list.filter(r => r.empty && Date.now() - r.emptySince > e.graceSeconds * 1000).sort((a, b) => a.emptySince - b.emptySince)[0]; if (old) remove(old); return !!old; };
    return makeSpace([...rooms.values()].filter(r => r.owner === owner), e.maxRoomsEach) && makeSpace([...rooms.values()], e.maxRooms) ? newRoom(owner) : null;
  };
  // They exist before the TV does, so that a fast phone finds its room after a restart.
  for (const s of store.load()) try { newRoom('', s.room, s); } catch (f) { console.error(`  Ein Spielstand ist unlesbar, diese Party beginnt neu: ${(f as Error).message}`); newRoom('', s.room); }
  for (const r of e.rooms) if (!rooms.has(r.code)) newRoom('', r);
  /** Id of a view. When it changes, the open page reloads itself. */
  const version = (...names: string[]) => { const h = createHash('sha256'); for (const n of names) h.update(pages.get(n)!.content); return h.digest('base64url').slice(0, 12); };

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const from = who(req);
    let room: Room | null = null, id: string | null = null, isTv = false, count = 0, windowStart = Date.now(), measured = 0, machine = false; const nr = randomKey(3);
    const refuse = (reason: string) => { send(ws, { t: 'refused', reason }); ws.close(4003); };
    const deadline = setTimeout(() => { if (!room) refuse('Zu lange nichts gesagt.'); }, 10_000);

    ws.on('error', () => ws.close());
    ws.on('message', (raw, binary) => {
      if (closed) return;   // A late message must not start a new lobby on a server that ends.
      const t = Date.now();
      if (t - windowStart > 1000) { windowStart = t; count = 0; }
      if (++count > (isTv ? 2000 : e.maxMessages)) { if (count > e.maxMessages * 20 && !isTv) ws.close(4008); return; }
      if (binary) return;
      let m: FromPhone | FromTv;
      try { m = JSON.parse(String(raw)); } catch { return; }
      const size = (raw as Buffer).length; if (size > 4096 && !(id && (m?.t === 'keep' || (m?.t === 'act' && size <= 12_288)))) { ws.close(1009); return; }   // Only a photo or a cry is larger.
      if (!m || typeof m !== 'object') return;

      if (!room) {
        if (m.t === 'tv') {
          // When the TV page reloads, its party continues. Only the TV that started it has the host key.
          const own = typeof m.room === 'string' ? rooms.get(m.room) : undefined;
          room = own && typeof m.host === 'string' && same(m.host, own.host) ? own : newLobby(from);
          if (!room) return refuse('Gerade laufen schon genug Partys. Versuch es später noch einmal.');
          isTv = true;
          send(ws, { t: 'version', f: version('/tv', '/tv.js', '/painter.js') });
          room.tvJoins(ws); room.wakeTestPhones(box.address);
          void sendRoom(room);
        } else if (m.t === 'find') {
          // Somebody typed the short code. The answer is the same link as in the QR code.
          const w = wrong.get(from), old = !w || t - w.since > WRONG_MS; if (!old && w.n >= MAX_WRONG) return refuse('Das war zu oft falsch. Scanne den QR-Code auf dem Fernseher.');
          const r = byShort(readShort(m.short)); if (r) { send(ws, { t: 'party', room: r.code, key: r.key }); ws.close(1000); return; }
          if (old) wrong.set(from, { n: 1, since: t }); else w.n++;
          return refuse('Diesen Code gibt es gerade nicht. Schau noch einmal auf den Fernseher.');
        } else if (m.t === 'hello') {
          const r = typeof m.room === 'string' ? rooms.get(m.room) : undefined;
          // The party key has 128 bits, so nobody can guess it. Thus an old QR code does not block the full Wi-Fi.
          if (!r || typeof m.key !== 'string' || !same(m.key, r.key)) return refuse('Diese Party gibt es nicht mehr. Scanne den QR-Code auf dem Fernseher noch einmal.');
          if (typeof m.device !== 'string' || !/^[\w-]{16,64}$/.test(m.device)) return refuse('Dein Handy hat sich nicht richtig gemeldet. Lade die Seite neu.');
          id = r.phoneJoins(ws, m.device, String(m.name ?? ''), m.outfit);
          if (!id) return refuse('Das Boot ist voll. Mehr passen nicht an Bord.');
          send(ws, { t: 'version', f: version('/', '/phone.js', '/painter.js') });
          room = r;
        }
        if (room) clearTimeout(deadline);
        return;
      }

      if (isTv) {
        if (room.tv !== ws) return;
        if (m.t === 'go') room.go(null, 'from' in m ? m.from : undefined);
        else if (m.t === 'trial') room.try(m.run);
        else if (m.t === 'forward') room.forward();
        else if (m.t === 'length') room.plan(null, m.length);
        else if (m.t === 'charts') room.chart(m.on);
        else if (m.t === 'staged') room.stands(m.n);
        else if (m.t === 'meant') room.meant(m.id, m.what, m.who);
        else if (m.t === 'skip') room.skip(null);
        else if (m.t === 'hold') room.halt(null, m.on);
        else if (m.t === 'bot') room.addBot();
        else if (m.t === 'testPhone') room.addTestPhone(box.address);
        else if (m.t === 'seen' && 'id' in m) room.seen(String(m.id), Number(m.n), Number(m.picture), Number(m.back));
        else if (m.t === 'ping') send(ws, { t: 'pong', z: Number(m.z) });
        else if (m.t === 'picture' && m.fps > 0 && m.fps < 1000 && m.lines > 0 && m.lines < 10000) room.picture = { fps: Math.round(m.fps), lines: Math.round(m.lines) };
        else if (m.t === 'speed' && t - measured > 3000) { measured = t; speed.add(nr, speedLine({ ...m })); }
        else if (m.t === 'machine') { if (!machine) speed.add(nr, machineLine({ ...m })); machine = true; }
        else if (m.t === 'end') remove(room);
      } else if (id) {
        if (m.t === 'steer') room.steer(id, m.n, m.x, m.y ?? 0);
        else if (m.t === 'ping') send(ws, { t: 'pong', z: Number(m.z) });
        else if (m.t === 'latency') room.latency(id, m);
        else if (m.t === 'load') { room.load(id, m); if (t - measured > 5000) { measured = t; speed.add(nr, phoneLine({ ...m, phase: room.state })); } }
        else if (m.t === 'outfit') room.dress(id, m.outfit, m.done === true);
        else if (m.t === 'name') room.rename(id, m.name);
        else if (m.t === 'keep') room.keep(id, m.what, m.data);
        else if (m.t === 'stroke') room.stroke(id, m.round, m.s);
        else if (m.t === 'undo') room.undo(id, m.round);
        else if (m.t === 'ready') room.handIn(id, m.round, m.done === true);
        else if (m.t === 'vote') room.vote(id, m.round, m.on);
        else if (m.t === 'act') room.act(id, m.key, m.v);
        else if (m.t === 'react') room.react(id, m.what);
        else if (m.t === 'go') room.go(id);
        else if (m.t === 'length') room.plan(id, m.length);
        else if (m.t === 'skip') room.skip(id);
        else if (m.t === 'hold') room.halt(id, m.on);
      }
    });
    ws.on('close', () => { clearTimeout(deadline); if (!room) return; if (isTv) room.tvLeaves(ws); else if (id) room.phoneLeaves(id, ws); if (room.empty) room.emptySince = Date.now(); });
  });

  // The server removes empty rooms.
  const sweep = setInterval(() => { for (const [a, w] of wrong) if (Date.now() - w.since > WRONG_MS) wrong.delete(a); for (const r of rooms.values()) if (r.empty && Date.now() - r.emptySince > e.idleMinutes * 60_000) remove(r); store.alive(rooms.values()); }, 30_000);
  sweep.unref();

  wss.on('error', () => { /* The server reports the same error again. It is handled there. */ });
  await new Promise<void>((ok, fail) => { server.once('error', (f: NodeJS.ErrnoException) => fail(f.code === 'EADDRINUSE' ? new Error(`Port ${e.port} ist belegt. Läuft Piratenpack schon in einem anderen Fenster? Dann schließ es zuerst.`) : f)); server.listen(e.port, e.bindAddress, () => { server.removeAllListeners('error'); server.on('error', () => { }); ok(); }); });
  const a = server.address();
  if (a && typeof a === 'object') box.port = a.port;
  box.address = e.address ?? `http://localhost:${box.port}`;
  // The entrance in the Wi-Fi works without internet. It listens only on the one Wi-Fi address and uses the same rules and keys.
  const network = e.wifi === 'find' ? await wifiNetwork() : e.wifi ? { name: 'feste IP', ip: e.wifi } : null;
  if (network) {
    const s = createServer((q, r) => { server.emit('request', q, r); }); s.on('upgrade', (q, k, h) => { server.emit('upgrade', q, k, h); });
    const works = await new Promise<boolean>(ok => { s.once('error', () => ok(false)); s.listen(box.port, network.ip, () => ok(true)); });
    if (works) { near = s; box.wifi = network; box.address = `http://${network.ip}:${box.port}`; for (const r of rooms.values()) void sendRoom(r); }
  }
  return box;
}
