import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { WebSocket } from 'ws';
import { einstellungen } from '../src/server/einstellungen.ts';
import { sauber } from '../src/server/raum.ts';
import { starteServer, type Partybox } from '../src/server/server.ts';

const GAST = 'geheim-geheim-123', G1 = 'a'.repeat(32), G2 = 'b'.repeat(32), G3 = 'c'.repeat(32);
let box: Partybox;
type M = Record<string, any>;
class Draht {
  alle: M[] = []; code: number | null = null; ws: WebSocket;
  constructor(origin = `http://localhost:${box.port}`) { this.ws = new WebSocket(`ws://localhost:${box.port}/ws`, { origin }); this.ws.on('message', b => this.alle.push(JSON.parse(String(b)))); this.ws.on('close', c => { this.code = c; }); this.ws.on('error', () => { this.code ??= -1; }); }
  sende(m: M) { const f = () => this.ws.send(JSON.stringify(m)); if (this.ws.readyState === 1) f(); else this.ws.once('open', f); }
  async bis(f: (m: M) => boolean, ms = 3000): Promise<M> { const t = Date.now(); for (; ;) { const m = this.alle.find(f); if (m) return m; if (Date.now() - t > ms) throw new Error('Nachricht fehlt, zuletzt: ' + JSON.stringify(this.alle.filter(q => q.t !== 'welt').slice(-3))); await new Promise(r => setTimeout(r, 10)); } }
}
const link = (m: M) => new URLSearchParams(String(m.adresse).split('#')[1]);
let tv: Draht, r = '', k = '';

before(async () => {
  box = await starteServer({ ...einstellungen({ PARTYBOX_PASSWORT: GAST, PARTYBOX_MAX_SPIELER: '3' }, ['--lokal']), port: 0 });
  tv = new Draht(); tv.sende({ t: 'tv', schluessel: GAST }); const l = link(await tv.bis(m => m.t === 'raum' && m.adresse)); r = l.get('r')!; k = l.get('k')!;
});
after(() => box.zu());

test('Ohne den richtigen Party-Schlüssel kommt niemand herein', async () => {
  for (const m of [{ raum: r, schluessel: 'falsch' }, { raum: 'gibtsnicht', schluessel: k }, { raum: r }]) { const h = new Draht(); h.sende({ t: 'hallo', geraet: G1, name: 'X', ...m }); await h.bis(q => q.t === 'nein'); }
  assert.equal(tv.alle.filter(m => m.t === 'crew').at(-1)!.spieler.length, 0);
});

test('Fremde Websites dürfen sich nicht verbinden', async () => { const h = new Draht('https://boese.example'); await new Promise(ok => setTimeout(ok, 200)); assert.equal(h.ws.readyState, 3); });

test('Nur bekannte Dateien, keine Pfadtricks', async () => {
  for (const p of ['/../package.json', '/%2e%2e/package.json', '/src/server/main.ts', '/.env']) assert.equal((await fetch(`http://localhost:${box.port}${p}`)).status, 404);
  for (const p of ['/', '/tv', '/tv.js', '/handy.js', '/gesund', '/londrina.woff2']) assert.equal((await fetch(`http://localhost:${box.port}${p}`)).status, 200, p);
  const html = await (await fetch(`http://localhost:${box.port}/tv`)).text(); assert.ok(!html.includes(k) && !html.includes(GAST));
});

test('Zwei Handys fahren ein Rennen, einer fällt kurz aus und bekommt seinen Platz zurück', async () => {
  const a = new Draht(), b = new Draht();
  a.sende({ t: 'hallo', raum: r, schluessel: k, geraet: G1, name: '  Anna\u0000 <b> ' }); const wa = await a.bis(m => m.t === 'willkommen'); assert.equal(wa.name, 'Anna <b>');
  b.sende({ t: 'hallo', raum: r, schluessel: k, geraet: G2, name: 'Ben' }); const wb = await b.bis(m => m.t === 'willkommen'); assert.notEqual(wa.farbe, wb.farbe);
  await a.bis(m => m.t === 'stand' && m.chef); assert.ok(!b.alle.some(m => m.t === 'stand' && m.chef));
  b.sende({ t: 'los' }); await new Promise(ok => setTimeout(ok, 150)); assert.ok(!tv.alle.some(m => m.t === 'phase' && m.phase === 'countdown'), 'Ben ist nicht der Chef');
  a.sende({ t: 'los' }); await tv.bis(m => m.t === 'phase' && m.phase === 'countdown');
  await tv.bis(m => m.t === 'phase' && m.phase === 'spiel', 6000);
  a.sende({ t: 'lenk', n: 1, x: 1 }); await tv.bis(m => m.t === 'welt' && m.n[wa.id] === 1 && m.w.boote.find((q: M) => q.id === wa.id).v > 1);
  tv.sende({ t: 'gesehen', id: wa.id, n: 1 }); await a.bis(m => m.t === 'gesehen' && m.n === 1);
  b.ws.terminate(); await tv.bis(m => m.t === 'crew' && m.spieler.some((s: M) => s.id === wb.id && !s.da));
  const b2 = new Draht(); b2.sende({ t: 'hallo', raum: r, schluessel: k, geraet: G2, name: 'Ben' }); assert.equal((await b2.bis(m => m.t === 'willkommen')).id, wb.id);
  a.ws.close(); b2.ws.close();
});

test('Das Boot hat eine Grenze', async () => {
  const c = new Draht(); c.sende({ t: 'hallo', raum: r, schluessel: k, geraet: G3, name: 'C' }); await c.bis(m => m.t === 'willkommen');
  const d = new Draht(); d.sende({ t: 'hallo', raum: r, schluessel: k, geraet: 'd'.repeat(32), name: 'D' }); assert.match((await d.bis(m => m.t === 'nein')).grund, /voll/); c.ws.close();
});

test('Zu große Nachrichten beenden die Verbindung', async () => { const h = new Draht(); h.sende({ t: 'hallo', name: 'x'.repeat(5000) }); await new Promise(ok => setTimeout(ok, 200)); assert.equal(h.code, 1009); });

test('Nach zu vielen falschen Passwörtern ist kurz Schluss, Handys kommen weiter herein', async () => {
  for (let i = 0; i < 8; i++) { const h = new Draht(); h.sende({ t: 'tv', schluessel: 'x' + i }); await h.bis(m => m.t === 'nein'); }
  const h = new Draht(); h.sende({ t: 'tv', schluessel: GAST }); assert.match((await h.bis(m => m.t === 'nein')).grund, /Zu viele/);
  const a = new Draht(); a.sende({ t: 'hallo', raum: r, schluessel: k, geraet: G1, name: 'Anna' }); await a.bis(m => m.t === 'willkommen'); a.ws.close();
});

test('Nach dem Ende der Party ist der QR-Code tot', async () => {
  let gerufen = false; box.beimEnde = () => { gerufen = true; }; tv.sende({ t: 'ende' }); await tv.bis(m => m.t === 'ende');
  const h = new Draht(); h.sende({ t: 'hallo', raum: r, schluessel: k, geraet: G1, name: 'Anna' }); await h.bis(m => m.t === 'nein'); await new Promise(ok => setTimeout(ok, 400)); assert.ok(gerufen);
});

test('Auf dem Server sind Passwort und HTTPS-Adresse Pflicht', () => {
  assert.throws(() => einstellungen({ PARTYBOX_MODUS: 'server' }, []), /PASSWORT/); assert.throws(() => einstellungen({ PARTYBOX_MODUS: 'server', PARTYBOX_PASSWORT: 'lang-genug-1234' }, []), /ADRESSE/);
  assert.throws(() => einstellungen({ PARTYBOX_MODUS: 'server', PARTYBOX_PASSWORT: 'lang-genug-1234', PARTYBOX_ADRESSE: 'http://x.de' }, []), /https/); assert.throws(() => einstellungen({ PORT: 'abc' }, []), /PORT/);
  const e = einstellungen({ PARTYBOX_MODUS: 'server', PARTYBOX_PASSWORT: 'lang-genug-1234', PARTYBOX_ADRESSE: 'https://party.example.de/' }, []); assert.equal(e.bindung, '0.0.0.0'); assert.equal(e.tunnel, 'aus'); assert.equal(e.adresse, 'https://party.example.de'); assert.equal(einstellungen({}, []).bindung, '127.0.0.1');
});

test('Namen werden gesäubert', () => { assert.equal(sauber('\u202Eabc\n\tdef'), 'abc def'); assert.equal(sauber(''), 'Landratte'); assert.equal(sauber('🏴‍☠️'.repeat(20)), '🏴‍☠️'.repeat(14)); });

test('Ein Testhandy kommt über die Adresse herein, misst mit und gibt nie das Kommando', async () => {
  const eigen = await starteServer({ ...einstellungen({ PARTYBOX_PASSWORT: GAST }, ['--lokal']), port: 0 });
  try {
    const f = new WebSocket(`ws://localhost:${eigen.port}/ws`, { origin: `http://localhost:${eigen.port}` }), alle: M[] = [];
    f.on('message', b => { const m = JSON.parse(String(b)); alle.push(m); if (m.t === 'welt') for (const [id, n] of Object.entries(m.n)) f.send(JSON.stringify({ t: 'gesehen', id, n })); });
    await new Promise(ok => f.once('open', ok)); f.send(JSON.stringify({ t: 'tv', schluessel: GAST })); await new Promise(ok => setTimeout(ok, 200)); f.send(JSON.stringify({ t: 'testhandy' })); f.send(JSON.stringify({ t: 'bot' }));
    await new Promise(ok => setTimeout(ok, 2500)); const crew = alle.filter(m => m.t === 'crew').at(-1)!.spieler, h = crew.find((s: M) => s.test);
    assert.equal(crew.length, 2); assert.ok(h && !h.bot && h.da); assert.ok(h.ms !== null && h.ms < 100, `gemessen: ${h.ms}`);
    const e = new WebSocket(`ws://localhost:${eigen.port}/ws`, { origin: `http://localhost:${eigen.port}` }), l = link(alle.find(m => m.t === 'raum' && m.adresse)!), an: M[] = []; e.on('message', b => an.push(JSON.parse(String(b))));
    await new Promise(ok => e.once('open', ok)); e.send(JSON.stringify({ t: 'hallo', raum: l.get('r'), schluessel: l.get('k'), geraet: G1, name: 'Echt' })); await new Promise(ok => setTimeout(ok, 200));
    assert.ok(an.some(m => m.t === 'stand' && m.chef), 'Das echte Handy ist der Chef, obwohl das Testhandy zuerst da war'); f.close(); e.close();
  } finally { await eigen.zu(); }
});
