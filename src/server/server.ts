// HTTP für die beiden Seiten, WebSocket für alles Lebendige.
import { createServer, type IncomingMessage, type Server } from 'node:http';
import { createHash, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import QRCode from 'qrcode';
import { WebSocketServer, type WebSocket } from 'ws';
import type { Platz, SpielerInfo, VomHandy, VomTv } from '../gemeinsam/protokoll.ts';
import type { Einstellungen } from './einstellungen.ts';
import { Raum, sende } from './raum.ts';
import { wlanNetz, type Netz } from './wlan.ts';

const hier = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const gleich = (a: string, b: string) => { const h = (s: string) => createHash('sha256').update(s).digest(); return timingSafeEqual(h(a), h(b)); };

interface Datei { typ: string; inhalt: Buffer }

async function dateien(): Promise<Map<string, Datei>> {
  const r = await build({
    entryPoints: { tv: hier('../tv/tv.ts'), handy: hier('../handy/handy.ts') },
    bundle: true, minify: true, format: 'iife', target: ['es2020', 'safari15'], write: false, outdir: 'aus',
  });
  const m = new Map<string, Datei>(), js = 'text/javascript; charset=utf-8', html = 'text/html; charset=utf-8';
  for (const f of r.outputFiles) m.set('/' + f.path.split(/[\\/]/).pop()!, { typ: js, inhalt: Buffer.from(f.contents) });
  m.set('/', { typ: html, inhalt: await readFile(hier('../handy/index.html')) });
  m.set('/tv', { typ: html, inhalt: await readFile(hier('../tv/index.html')) });
  m.set('/londrina.woff2', { typ: 'font/woff2', inhalt: await readFile(fileURLToPath(import.meta.resolve('@fontsource/londrina-solid/files/londrina-solid-latin-400-normal.woff2'))) });
  m.set('/gesund', { typ: 'text/plain; charset=utf-8', inhalt: Buffer.from('ahoi') });
  return m;
}

/** Zählt falsche Passwörter je Adresse und sperrt nach zu vielen für eine Minute. */
class Sperre {
  private z = new Map<string, { n: number; bis: number }>();
  constructor(private max: number) { setInterval(() => { const t = Date.now(); for (const [k, v] of this.z) if (v.bis < t) this.z.delete(k); }, 60_000).unref(); }
  zu(wer: string): boolean { const v = this.z.get(wer); return !!v && v.bis > Date.now() && v.n >= this.max; }
  falsch(wer: string): void { const v = this.z.get(wer), t = Date.now(); if (!v || v.bis < t) this.z.set(wer, { n: 1, bis: t + 60_000 }); else { v.n++; v.bis = t + 60_000; } }
}

export interface Partybox {
  server: Server;
  port: number;
  /** Neue öffentliche Adresse, sobald der Tunnel steht. */
  adresseSetzen(a: string | null, hinweis: string): void;
  raeume: Map<string, Raum>;
  zu(): Promise<void>;
  beimEnde: () => void;
  beiErgebnis: (spieler: SpielerInfo[], rangliste: Platz[]) => void;
  readonly adresse: string | null;
  /** Der Eingang im WLAN, wenn es einen gibt. */
  wlan: (Netz & { adresse: string }) | null;
}

export async function starteServer(e: Einstellungen): Promise<Partybox> {
  const seiten = await dateien(), raeume = new Map<string, Raum>(), sperre = new Sperre(e.maxFalsche);
  let adresse = e.adresse ?? (e.tunnel === 'aus' ? `http://localhost:${e.port}` : null), hinweis = e.tunnel === 'aus' ? '' : 'Der Tunnel wird aufgebaut …';

  const server = createServer((req, res) => {
    const pfad = (req.url ?? '/').split('?')[0]!, f = req.method === 'GET' || req.method === 'HEAD' ? seiten.get(pfad) : undefined;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Permissions-Policy', 'accelerometer=(self), gyroscope=(self), screen-wake-lock=(self), camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    if (!f) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Hier ist nur Wasser.'); return; }
    res.writeHead(200, { 'Content-Type': f.typ, 'Cache-Control': pfad.endsWith('.woff2') ? 'public, max-age=86400' : 'no-store', 'Content-Length': f.inhalt.length });
    res.end(req.method === 'HEAD' ? undefined : f.inhalt);
  });

  // Hinter dem Tunnel setzt Cloudflare die Adresse, auf dem Server der Reverse Proxy. Andere Kopfzeilen kann jeder fälschen.
  const vomLaptop = (req: IncomingMessage) => /^(::1|(::ffff:)?127\.0\.0\.1)$/.test(req.socket.remoteAddress ?? '');
  const wer = (req: IncomingMessage) => {
    // Im WLAN steht nichts davor. Dort zählt nur die echte Gegenstelle.
    if (e.modus === 'laptop' && !vomLaptop(req)) return req.socket.remoteAddress || '?';
    const kopf = e.modus === 'server' ? req.headers['x-forwarded-for'] : e.tunnel !== 'aus' ? req.headers['cf-connecting-ip'] : undefined;
    return String(kopf ?? '').split(',').pop()!.trim() || req.socket.remoteAddress || '?';
  };

  const wss = new WebSocketServer({
    server, path: '/ws', maxPayload: 2048, perMessageDeflate: false,
    // Nur die eigenen Seiten dürfen sich verbinden, keine fremde Website im selben Browser.
    verifyClient: ({ origin, req }: { origin?: string; req: IncomingMessage }) => { try { return !!origin && new URL(origin).host === req.headers.host; } catch { return false; } },
  });

  const raumMelden = async (r: Raum) => {
    const link = (a: string) => `${a}/#r=${r.code}&k=${r.schluessel}`, qr = (l: string) => QRCode.toString(l, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1b1836', light: '#fbf0d6' } });
    const netz = adresse ? link(adresse) : null, nah = box.wlan ? link(box.wlan.adresse) : null, h = hinweis;
    sende(r.tv, { t: 'raum', adresse: netz, qr: netz ? await qr(netz) : null, hinweis: h, wlan: nah ? { adresse: nah, qr: await qr(nah) } : null });
  };

  let nah: Server | null = null;
  const box: Partybox = {
    server, port: e.port, raeume, wlan: null, beimEnde: () => { }, beiErgebnis: () => { }, get adresse() { return adresse; },
    adresseSetzen(a, h) { adresse = a; hinweis = h; for (const r of raeume.values()) void raumMelden(r); },
    async zu() { clearInterval(putzen); for (const r of raeume.values()) r.beenden('Die Party ist vorbei.'); raeume.clear(); for (const c of wss.clients) c.terminate(); wss.close(); nah?.closeAllConnections(); nah?.close(); server.closeAllConnections(); await new Promise<void>(ok => server.close(() => ok())); },
  };

  const neuerRaum = (): Raum => {
    const r = new Raum(e.maxSpieler, e.raum && !raeume.has(e.raum.code) ? e.raum : null);
    r.beiErgebnis = (s, l) => box.beiErgebnis(s, l); raeume.set(r.code, r); return r;
  };
  if (e.raum) neuerRaum();                                 // Schon vor dem Fernseher da, damit nach einem Neustart auch ein schnelles Handy hineinfindet.
  /** Kennung einer Ansicht. Ändert sie sich, lädt sich die offene Seite selbst neu. */
  const fassung = (...namen: string[]) => { const h = createHash('sha256'); for (const n of namen) h.update(seiten.get(n)!.inhalt); return h.digest('base64url').slice(0, 12); };

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const von = wer(req), weg = e.modus === 'server' ? null : !vomLaptop(req) ? 'WLAN' : req.headers['cf-connecting-ip'] ? 'Tunnel' : null;
    let raum: Raum | null = null, id: string | null = null, istTv = false, zahl = 0, fenster = Date.now();
    const nein = (grund: string) => { sende(ws, { t: 'nein', grund }); ws.close(4003); };
    const frist = setTimeout(() => { if (!raum) nein('Zu lange nichts gesagt.'); }, 10_000);

    ws.on('error', () => ws.close());
    ws.on('message', (roh, binaer) => {
      const t = Date.now();
      if (t - fenster > 1000) { fenster = t; zahl = 0; }
      if (++zahl > (istTv ? 2000 : e.maxNachrichten)) { if (zahl > e.maxNachrichten * 20 && !istTv) ws.close(4008); return; }
      if (binaer) return;
      let m: VomHandy | VomTv;
      try { m = JSON.parse(String(roh)); } catch { return; }
      if (!m || typeof m !== 'object') return;

      if (!raum) {
        if (m.t === 'tv') {
          if (sperre.zu(von)) return nein('Zu viele falsche Versuche. Warte eine Minute.');
          if (typeof m.schluessel !== 'string' || !gleich(m.schluessel, e.gastgeberSchluessel)) { sperre.falsch(von); return nein('Das Gastgeber-Passwort stimmt nicht.'); }
          // Auf dem Laptop gibt es genau eine Party. Lädt man die TV-Seite neu, läuft sie weiter.
          const frei = [...raeume.values()].find(r => !r.tv) ?? (e.maxRaeume === 1 ? [...raeume.values()][0] : undefined);
          if (!frei && raeume.size >= e.maxRaeume) return nein('Gerade laufen schon genug Partys.');
          raum = frei ?? neuerRaum();
          istTv = true;
          sende(ws, { t: 'fassung', f: fassung('/tv', '/tv.js') });
          raum.tvDa(ws);
          void raumMelden(raum);
        } else if (m.t === 'hallo') {
          const r = typeof m.raum === 'string' ? raeume.get(m.raum) : undefined;
          // Der Party-Schlüssel hat 128 Bit, Raten ist aussichtslos. Darum sperrt ein alter QR-Code nicht das ganze WLAN aus.
          if (!r || typeof m.schluessel !== 'string' || !gleich(m.schluessel, r.schluessel)) return nein('Diese Party gibt es nicht mehr. Scanne den QR-Code auf dem Fernseher noch einmal.');
          if (typeof m.geraet !== 'string' || !/^[\w-]{16,64}$/.test(m.geraet)) return nein('Dein Handy hat sich nicht richtig gemeldet. Lade die Seite neu.');
          id = r.handyDa(ws, m.geraet, String(m.name ?? ''), weg);
          if (!id) return nein('Das Boot ist voll. Mehr passen nicht an Bord.');
          sende(ws, { t: 'fassung', f: fassung('/', '/handy.js') });
          raum = r;
        }
        if (raum) clearTimeout(frist);
        return;
      }

      if (istTv) {
        if (raum.tv !== ws) return;
        if (m.t === 'los') raum.los(null);
        else if (m.t === 'bot') raum.botDazu();
        else if (m.t === 'testhandy' && e.modus === 'laptop' && (adresse || box.wlan)) raum.testhandyDazu(adresse ?? box.wlan!.adresse);
        else if (m.t === 'gesehen' && 'id' in m) raum.gesehen(String(m.id), Number(m.n));
        else if (m.t === 'ende') { raum.beenden('Die Party ist vorbei. Danke fürs Mitsegeln!'); raeume.delete(raum.code); if (e.modus === 'laptop') setTimeout(() => box.beimEnde(), 300); }
      } else if (id) {
        if (m.t === 'lenk') raum.lenk(id, m.n, m.x);
        else if (m.t === 'ping') sende(ws, { t: 'pong', z: Number(m.z) });
        else if (m.t === 'mess') raum.mess(id, Number(m.ms), Number(m.ms95));
        else if (m.t === 'los') raum.los(id);
      }
    });
    ws.on('close', () => { clearTimeout(frist); if (!raum) return; if (istTv) raum.tvWeg(ws); else if (id) raum.handyWeg(id, ws); if (raum.leer) raum.leerSeit = Date.now(); });
  });

  // Verlassene Räume räumt der Server selbst auf.
  const putzen = setInterval(() => { for (const [k, r] of raeume) if (r.leer && Date.now() - r.leerSeit > e.leerlaufMinuten * 60_000) { r.beenden(''); raeume.delete(k); } }, 30_000);
  putzen.unref();

  wss.on('error', () => { /* Der Server meldet denselben Fehler gleich noch einmal, dort wird er behandelt. */ });
  await new Promise<void>((ok, fehler) => { server.once('error', (f: NodeJS.ErrnoException) => fehler(f.code === 'EADDRINUSE' ? new Error(`Port ${e.port} ist belegt. Läuft Piratenpack schon in einem anderen Fenster? Dann schließ es zuerst.`) : f)); server.listen(e.port, e.bindung, () => { server.removeAllListeners('error'); server.on('error', () => { }); ok(); }); });
  const a = server.address();
  if (a && typeof a === 'object') { box.port = a.port; if (e.tunnel === 'aus' && !e.adresse) adresse = `http://localhost:${a.port}`; }
  // Der Eingang im WLAN ist sofort da, auch ohne Internet. Er lauscht nur auf der einen WLAN-Adresse und benutzt dieselben Regeln und Schlüssel.
  const netz = e.wlan === 'suchen' ? await wlanNetz() : e.wlan ? { name: 'fest', ip: e.wlan } : null;
  if (netz) {
    const s = createServer((q, r) => { server.emit('request', q, r); }); s.on('upgrade', (q, k, h) => { server.emit('upgrade', q, k, h); });
    const geht = await new Promise<boolean>(ok => { s.once('error', () => ok(false)); s.listen(box.port, netz.ip, () => ok(true)); });
    if (geht) { nah = s; box.wlan = { ...netz, adresse: `http://${netz.ip}:${box.port}` }; }
  }
  return box;
}
