// HTTP for the two pages, WebSocket for everything that is live.
import { createServer, type IncomingMessage, type Server } from 'node:http';
import { createHash, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import QRCode from 'qrcode';
import { WebSocketServer, type WebSocket } from 'ws';
import type { Placing, PlayerInfo, FromPhone, FromTv } from '../shared/protocol.ts';
import type { RoomKey, Settings } from './settings.ts';
import { Room, send } from './room.ts';
import { wifiNetwork, type Network } from './wifi.ts';

const fromHere = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const same = (a: string, b: string) => { const h = (s: string) => createHash('sha256').update(s).digest(); return timingSafeEqual(h(a), h(b)); };

interface FileEntry { type: string; content: Buffer }

async function files(): Promise<Map<string, FileEntry>> {
  const r = await build({
    entryPoints: { tv: fromHere('../tv/tv.ts'), phone: fromHere('../phone/phone.ts') },
    bundle: true, minify: true, format: 'iife', target: ['es2020', 'safari15'], write: false, outdir: 'out',
  });
  const m = new Map<string, FileEntry>(), js = 'text/javascript; charset=utf-8', html = 'text/html; charset=utf-8';
  for (const f of r.outputFiles) m.set('/' + f.path.split(/[\\/]/).pop()!, { type: js, content: Buffer.from(f.contents) });
  m.set('/', { type: html, content: await readFile(fromHere('../phone/index.html')) });
  m.set('/tv', { type: html, content: await readFile(fromHere('../tv/index.html')) });
  m.set('/londrina.woff2', { type: 'font/woff2', content: await readFile(fileURLToPath(import.meta.resolve('@fontsource/londrina-solid/files/londrina-solid-latin-400-normal.woff2'))) });
  m.set('/health', { type: 'text/plain; charset=utf-8', content: Buffer.from('ahoi') });
  return m;
}

/** Counts wrong passwords per address. After too many it blocks the address for one minute. */
class Lockout {
  private z = new Map<string, { n: number; until: number }>();
  constructor(private max: number) { setInterval(() => { const t = Date.now(); for (const [k, v] of this.z) if (v.until < t) this.z.delete(k); }, 60_000).unref(); }
  blocked(who: string): boolean { const v = this.z.get(who); return !!v && v.until > Date.now() && v.n >= this.max; }
  wrong(who: string): void { const v = this.z.get(who), t = Date.now(); if (!v || v.until < t) this.z.set(who, { n: 1, until: t + 60_000 }); else { v.n++; v.until = t + 60_000; } }
}

export interface Partybox {
  server: Server;
  port: number;
  /** New public address, as soon as the tunnel is up. */
  setAddress(a: string | null, hint: string): void;
  rooms: Map<string, Room>;
  close(): Promise<void>;
  onEnd: () => void;
  /** A room is new or gone. */
  onRooms: () => void;
  onResult: (players: PlayerInfo[], ranking: Placing[]) => void;
  readonly address: string | null;
  /** The entrance in the Wi-Fi, if there is one. */
  wifi: (Network & { address: string }) | null;
}

export async function startServer(e: Settings): Promise<Partybox> {
  const pages = await files(), rooms = new Map<string, Room>(), lockout = new Lockout(e.maxWrong);
  let address = e.address ?? (e.tunnel === 'off' ? `http://localhost:${e.port}` : null), hint = e.tunnel === 'off' ? '' : 'Der Tunnel wird aufgebaut …';

  const server = createServer((req, res) => {
    const path = (req.url ?? '/').split('?')[0]!, f = req.method === 'GET' || req.method === 'HEAD' ? pages.get(path) : undefined;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Permissions-Policy', 'accelerometer=(self), gyroscope=(self), screen-wake-lock=(self), camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    if (!f) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Hier ist nur Wasser.'); return; }
    res.writeHead(200, { 'Content-Type': f.type, 'Cache-Control': path.endsWith('.woff2') ? 'public, max-age=86400' : 'no-store', 'Content-Length': f.content.length });
    res.end(req.method === 'HEAD' ? undefined : f.content);
  });

  // The laptop itself needs no password. The Host check stops a website that points its own name to this computer.
  const local = (req: IncomingMessage) => e.mode === 'laptop' && fromLaptop(req) && !req.headers['cf-connecting-ip'] && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? '');
  // Behind the tunnel Cloudflare sets the address, on the server the reverse proxy does. Anybody can fake other headers.
  // The entrance counts, not the sender: Only the laptop itself reaches 127.0.0.1, and in WSL the sender can look different.
  const fromLaptop = (req: IncomingMessage) => /^(::1|(::ffff:)?127\.0\.0\.1)$/.test(req.socket.localAddress ?? '');
  const who = (req: IncomingMessage) => {
    // In the Wi-Fi there is no proxy. Only the real peer counts.
    if (e.mode === 'laptop' && !fromLaptop(req)) return req.socket.remoteAddress || '?';
    const header = e.mode === 'server' ? req.headers['x-forwarded-for'] : e.tunnel !== 'off' ? req.headers['cf-connecting-ip'] : undefined;
    return String(header ?? '').split(',').pop()!.trim() || req.socket.remoteAddress || '?';
  };

  const wss = new WebSocketServer({
    server, path: '/ws', maxPayload: 2048, perMessageDeflate: false,
    // Only our own pages can connect, not another website in the same browser.
    verifyClient: ({ origin, req }: { origin?: string; req: IncomingMessage }) => { try { return !!origin && new URL(origin).host === req.headers.host; } catch { return false; } },
  });

  const sendRoom = async (r: Room) => {
    const link = (a: string) => `${a}/#r=${r.code}&k=${r.key}`, qr = (l: string) => QRCode.toString(l, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1b1836', light: '#fbf0d6' } });
    const network = address ? link(address) : null, near = box.wifi ? link(box.wifi.address) : null, h = hint;
    send(r.tv, { t: 'room', code: r.code, address: network, qr: network ? await qr(network) : null, hint: h, wifi: near ? { address: near, qr: await qr(near) } : null });
  };

  let near: Server | null = null;
  const box: Partybox = {
    server, port: e.port, rooms, wifi: null, onEnd: () => { }, onRooms: () => { }, onResult: () => { }, get address() { return address; },
    setAddress(a, h) { address = a; hint = h; for (const r of rooms.values()) void sendRoom(r); },
    async close() { clearInterval(sweep); for (const r of rooms.values()) r.shutDown('Die Party ist vorbei.'); rooms.clear(); for (const c of wss.clients) c.terminate(); wss.close(); near?.closeAllConnections(); near?.close(); server.closeAllConnections(); await new Promise<void>(ok => server.close(() => ok())); },
  };

  const newRoom = (fixed?: RoomKey): Room => {
    const r = new Room(e.maxPlayers, fixed);
    r.onResult = (s, l) => box.onResult(s, l); rooms.set(r.code, r); box.onRooms(); return r;
  };
  for (const r of e.rooms) newRoom(r);   // They exist before the TV does, so that a fast phone finds its room after a restart.
  /** Id of a view. When it changes, the open page reloads itself. */
  const version = (...names: string[]) => { const h = createHash('sha256'); for (const n of names) h.update(pages.get(n)!.content); return h.digest('base64url').slice(0, 12); };

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const from = who(req), via = e.mode === 'server' ? null : !fromLaptop(req) ? 'wifi' : req.headers['cf-connecting-ip'] ? 'tunnel' : null;
    let room: Room | null = null, id: string | null = null, isTv = false, count = 0, windowStart = Date.now();
    const refuse = (reason: string) => { send(ws, { t: 'refused', reason }); ws.close(4003); };
    const deadline = setTimeout(() => { if (!room) refuse('Zu lange nichts gesagt.'); }, 10_000);

    ws.on('error', () => ws.close());
    ws.on('message', (raw, binary) => {
      const t = Date.now();
      if (t - windowStart > 1000) { windowStart = t; count = 0; }
      if (++count > (isTv ? 2000 : e.maxMessages)) { if (count > e.maxMessages * 20 && !isTv) ws.close(4008); return; }
      if (binary) return;
      let m: FromPhone | FromTv;
      try { m = JSON.parse(String(raw)); } catch { return; }
      if (!m || typeof m !== 'object') return;

      if (!room) {
        if (m.t === 'tv') {
          if (lockout.blocked(from)) return refuse('Zu viele falsche Versuche. Warte eine Minute.');
          if (!m.key && !local(req)) return refuse('Hier startet die Lobby für den großen Bildschirm. Gib das Gastgeber-Passwort ein.');
          if (m.key && (typeof m.key !== 'string' || !same(m.key, e.hostKey))) { lockout.wrong(from); return refuse('Das Gastgeber-Passwort stimmt nicht.'); }
          // When the TV page reloads, its party continues. A new lobby takes an old one only when there is no more space. On the laptop there is exactly one party.
          const own = typeof m.room === 'string' ? rooms.get(m.room) : undefined, fresh = m.fresh === true && rooms.size < e.maxRooms;
          const free = own ?? (fresh ? undefined : [...rooms.values()].find(r => !r.tv)) ?? (e.maxRooms === 1 ? [...rooms.values()][0] : undefined);
          if (!free && rooms.size >= e.maxRooms) return refuse('Gerade laufen schon genug Partys.');
          room = free ?? newRoom();
          isTv = true;
          send(ws, { t: 'version', f: version('/tv', '/tv.js') });
          room.tvJoins(ws);
          void sendRoom(room);
        } else if (m.t === 'hello') {
          const r = typeof m.room === 'string' ? rooms.get(m.room) : undefined;
          // The party key has 128 bits, so nobody can guess it. Thus an old QR code does not block the full Wi-Fi.
          if (!r || typeof m.key !== 'string' || !same(m.key, r.key)) return refuse('Diese Party gibt es nicht mehr. Scanne den QR-Code auf dem Fernseher noch einmal.');
          if (typeof m.device !== 'string' || !/^[\w-]{16,64}$/.test(m.device)) return refuse('Dein Handy hat sich nicht richtig gemeldet. Lade die Seite neu.');
          id = r.phoneJoins(ws, m.device, String(m.name ?? ''), via);
          if (!id) return refuse('Das Boot ist voll. Mehr passen nicht an Bord.');
          send(ws, { t: 'version', f: version('/', '/phone.js') });
          room = r;
        }
        if (room) clearTimeout(deadline);
        return;
      }

      if (isTv) {
        if (room.tv !== ws) return;
        if (m.t === 'go') room.go(null);
        else if (m.t === 'bot') room.addBot();
        else if (m.t === 'testPhone' && (address || box.wifi)) room.addTestPhone(address ?? box.wifi!.address);
        else if (m.t === 'seen' && 'id' in m) room.seen(String(m.id), Number(m.n));
        else if (m.t === 'end') { room.shutDown('Die Party ist vorbei. Danke fürs Mitsegeln!', e.mode === 'server'); rooms.delete(room.code); box.onRooms(); if (e.mode === 'laptop') setTimeout(() => box.onEnd(), 300); }
      } else if (id) {
        if (m.t === 'steer') room.steer(id, m.n, m.x);
        else if (m.t === 'ping') send(ws, { t: 'pong', z: Number(m.z) });
        else if (m.t === 'latency') room.latency(id, Number(m.ms), Number(m.ms95));
        else if (m.t === 'go') room.go(id);
      }
    });
    ws.on('close', () => { clearTimeout(deadline); if (!room) return; if (isTv) room.tvLeaves(ws); else if (id) room.phoneLeaves(id, ws); if (room.empty) room.emptySince = Date.now(); });
  });

  // The server removes empty rooms.
  const sweep = setInterval(() => { for (const [k, r] of rooms) if (r.empty && Date.now() - r.emptySince > e.idleMinutes * 60_000) { r.shutDown(''); rooms.delete(k); box.onRooms(); } }, 30_000);
  sweep.unref();

  wss.on('error', () => { /* The server reports the same error again. It is handled there. */ });
  await new Promise<void>((ok, fail) => { server.once('error', (f: NodeJS.ErrnoException) => fail(f.code === 'EADDRINUSE' ? new Error(`Port ${e.port} ist belegt. Läuft Piratenpack schon in einem anderen Fenster? Dann schließ es zuerst.`) : f)); server.listen(e.port, e.bindAddress, () => { server.removeAllListeners('error'); server.on('error', () => { }); ok(); }); });
  const a = server.address();
  if (a && typeof a === 'object') { box.port = a.port; if (e.tunnel === 'off' && !e.address) address = `http://localhost:${a.port}`; }
  // The entrance in the Wi-Fi is ready immediately, also without internet. It listens only on the one Wi-Fi address and uses the same rules and keys.
  const network = e.wifi === 'find' ? await wifiNetwork() : e.wifi ? { name: 'feste IP', ip: e.wifi } : null;
  if (network) {
    const s = createServer((q, r) => { server.emit('request', q, r); }); s.on('upgrade', (q, k, h) => { server.emit('upgrade', q, k, h); });
    const works = await new Promise<boolean>(ok => { s.once('error', () => ok(false)); s.listen(box.port, network.ip, () => ok(true)); });
    if (works) { near = s; box.wifi = { ...network, address: `http://${network.ip}:${box.port}` }; }
  }
  return box;
}
