import { FARBEN, type AnsTv, type Phase, type Platz, type SpielerInfo, type VomTv } from '../gemeinsam/protokoll.ts';
import type { RiffWelt } from '../spiele/riffslalom/regeln.ts';
import { korn } from '../papier/papier.ts';
import { Szene } from './szene.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const ruhe = matchMedia('(prefers-reduced-motion: reduce)').matches;
let ws: WebSocket | null = null, crew: SpielerInfo[] = [], welt: RiffWelt | null = null, weltT = 0, nr: Record<string, number> = {}, phase: Phase = 'lobby', rest = 0, restT = 0, aus = false, messen = true, versuch = 0, zaehlt = -1, leitungFrei = false;
let pass = '', fassung = '';
try { pass = new URLSearchParams(location.hash.slice(1)).get('g') ?? sessionStorage.getItem('gastgeber') ?? ''; } catch { /* ohne Speicher geht es auch */ }
if (location.hash) history.replaceState(null, '', location.pathname);   // Schlüssel nicht in der Adresszeile stehen lassen

const sende = (m: VomTv) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };

// ---------------------------------------------------------------- Ton: nur vom TV, die Handys bleiben still
let ton: AudioContext | null = null;
const tonAn = () => { ton ??= new AudioContext(); void ton.resume(); };
addEventListener('pointerdown', tonAn); addEventListener('keydown', tonAn);
function piep(f: number, d: number, laut = .16): void { if (!ton || ton.state !== 'running') return; const t = ton.currentTime, o = ton.createOscillator(), g = ton.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ton.destination); o.start(t); o.stop(t + d); }
function rausch(d: number, f: number, laut: number): void { if (!ton || ton.state !== 'running') return; const n = Math.floor(ton.sampleRate * d), b = ton.createBuffer(1, n, ton.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const q = ton.createBufferSource(), w = ton.createBiquadFilter(), g = ton.createGain(); q.buffer = b; w.type = 'lowpass'; w.frequency.value = f; g.gain.value = laut; q.connect(w).connect(g).connect(ton.destination); q.start(); }

// ---------------------------------------------------------------- Oberfläche
const cv = $<HTMLCanvasElement>('bild'), szene = new Szene(cv);
szene.beiKrach = () => { rausch(.5, 700, .7); piep(70, .3, .4); };
$('korn').style.backgroundImage = `url(${korn()})`;
let warte = 0; addEventListener('resize', () => { clearTimeout(warte); warte = window.setTimeout(() => szene.groesse(), 150); });

const el = (t: string, k = '', s = '') => { const e = document.createElement(t); if (k) e.className = k; if (s) e.textContent = s; return e; };
const punkt = (f: number) => { const e = el('span', 'punkt'); e.style.background = FARBEN[f] ?? '#fff'; return e; };

function crewZeigen(): void {
  $('crew').replaceChildren(...crew.map(c => { const l = el('li', c.da ? '' : 'weg'); l.append(punkt(c.farbe), el('span', '', c.da ? c.name : `${c.name} (Handy weg)`)); return l; }));
  const mit = crew.filter(c => c.da && !c.bot), m = $('mess'); m.hidden = !messen || !mit.length || phase === 'countdown';
  if (!m.hidden) { const tb = el('table'); for (const c of mit) { const r = el('tr'), a = el('td'); a.append(punkt(c.farbe)); a.firstElementChild!.setAttribute('style', `background:${FARBEN[c.farbe]};display:inline-block;vertical-align:-.12em;margin-right:.4em`); a.append(c.name); r.append(a, el('td', '', c.ms === null ? 'misst …' : `${c.ms} ms`), el('td', '', c.ms95 === null ? '' : `meist unter ${c.ms95}`)); tb.append(r); } m.replaceChildren(el('div', '', 'Vom Neigen bis zum Bild'), tb); }
  knoepfe();
}
function knoepfe(): void {
  const lauf = phase === 'countdown' || phase === 'spiel'; $('knoepfe').hidden = lauf; ($('los') as HTMLButtonElement).disabled = !crew.some(c => c.da);
  $('los').textContent = phase === 'ergebnis' ? 'Noch eine Runde' : 'Los geht’s'; $('bot').hidden = crew.filter(c => c.bot).length >= 4 || crew.length >= 10; $('test').hidden = !leitungFrei || crew.filter(c => c.test).length >= 3 || crew.length >= 10;
}
function standZeigen(): void { const drin = welt?.boote.filter(b => b.raus === null).length ?? 0, alle = crew.filter(c => c.da).length; $('stand').textContent = `Noch ${drin} von ${Math.max(alle, drin)} im Rennen, ${Math.floor(welt?.zeit ?? 0)} Sekunden`; }
function phaseZeigen(liste: Platz[]): void {
  $('lobby').hidden = phase !== 'lobby'; $('zahl').hidden = phase !== 'countdown'; $('stand').hidden = phase !== 'spiel'; $('ergebnis').hidden = phase !== 'ergebnis';
  if (phase === 'countdown') { szene.neueRunde(); zaehlt = -1; }
  if (phase === 'ergebnis') {
    const erste = liste.filter(p => p.platz === 1).map(p => crew.find(c => c.id === p.id)?.name ?? '?');
    $('ergebnis').querySelector('h1')!.textContent = liste.length === 1 ? `${liste[0]!.zeit.toLocaleString('de')} Sekunden!` : erste.length === 1 ? `${erste[0]} findet die Durchfahrt!` : 'Gleichstand!';
    $('ergebnis').querySelector('ol')!.replaceChildren(...liste.map(p => { const c = crew.find(q => q.id === p.id), l = el('li'); l.append(el('span', '', `${p.platz}.`), punkt(c?.farbe ?? 0), el('span', '', c?.name ?? '?'), el('span', '', `${p.zeit.toLocaleString('de')} s`)); return l; }));
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => piep(f, .35), i * 130));
  }
  crewZeigen();
}
function melde(text: string, passwort = false): void { $('meldung').hidden = false; $('mtext').textContent = text; $('mform').hidden = !passwort; if (passwort) $('mpw').focus(); }

$('los').onclick = () => sende({ t: 'los' });
$('bot').onclick = () => sende({ t: 'bot' });
$('test').onclick = () => sende({ t: 'testhandy' });
$('ende').onclick = () => { if (confirm('Party beenden? Danach kommt niemand mehr über den QR-Code herein.')) sende({ t: 'ende' }); };
$('mform').onsubmit = e => { e.preventDefault(); pass = ($('mpw') as HTMLInputElement).value; $('meldung').hidden = true; verbinde(); };
addEventListener('keydown', e => { if (e.target instanceof HTMLInputElement) return; if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) sende({ t: 'los' }); if (e.key === 'm') { messen = !messen; crewZeigen(); } if (e.key === 'f') void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()); });

// ---------------------------------------------------------------- Leitung
function code(id: string, qr: string | null, link: string | null, hinweis: string): void { const q = $(id); q.className = qr ? 'qr' : 'qr wartet'; if (qr) q.innerHTML = qr; else q.textContent = hinweis; q.dataset.link = link ?? ''; }
function verbinde(): void {
  if (!pass) return melde('Diese Ansicht gehört auf den großen Bildschirm. Gib das Gastgeber-Passwort ein.', true);
  const s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  s.onopen = () => { versuch = 0; s.send(JSON.stringify({ t: 'tv', schluessel: pass } satisfies VomTv)); };
  s.onmessage = e => {
    const m = JSON.parse(e.data as string) as AnsTv;
    if (m.t === 'welt') { welt = m.w; nr = m.n; weltT = performance.now(); if (phase === 'spiel') standZeigen(); }
    else if (m.t === 'crew') { crew = m.spieler; crewZeigen(); }
    else if (m.t === 'phase') { phase = m.phase; rest = m.rest; restT = performance.now(); phaseZeigen(m.rangliste); }
    else if (m.t === 'raum') { try { sessionStorage.setItem('gastgeber', pass); } catch { /* egal */ } $('meldung').hidden = true; leitungFrei = !!(m.adresse || m.wlan); knoepfe(); code('qr', m.qr, m.adresse, m.hinweis); $('nah').hidden = $('fern').querySelector<HTMLElement>('figcaption')!.hidden = !m.wlan; if (m.wlan) code('qrnah', m.wlan.qr, m.wlan.adresse, ''); }
    else if (m.t === 'fassung') { if (fassung && fassung !== m.f) location.reload(); fassung = m.f; }
    else if (m.t === 'nein') { aus = true; const falsch = m.grund.includes('Passwort'); if (falsch) { aus = false; pass = ''; try { sessionStorage.removeItem('gastgeber'); } catch { /* egal */ } } melde(m.grund, falsch); }
    else if (m.t === 'ende') { aus = true; melde('Die Party ist vorbei. Die Adresse ist jetzt tot.'); }
  };
  s.onclose = () => { if (ws !== s || aus || !pass) return; setTimeout(verbinde, Math.min(4000, 400 * ++versuch)); };
}
verbinde();

// ---------------------------------------------------------------- Bildschleife
const gemeldet = new Map<string, { n: number; t: number }>(); let vorher = performance.now(), offen: [string, number][] = [];
function bild(jetzt: number): void {
  // Das letzte Bild ist jetzt auf dem Schirm: Erst hier gilt eine Eingabe als gesehen.
  for (const [id, n] of offen) sende({ t: 'gesehen', id, n }); offen = [];
  const dt = Math.min(.05, (jetzt - vorher) / 1000); vorher = jetzt;
  let w = welt;
  if (w && phase === 'spiel') {                          // zwischen zwei Serverbildern weiterrechnen, damit es nicht ruckelt
    const q = Math.min(.05, Math.max(0, (performance.now() - weltT) / 1000)), v = w.tempo * q;
    w = { ...w, weg: w.weg + v, boote: w.boote.map(b => b.raus === null ? { ...b, x: b.x + b.v * q } : b), hindernisse: w.hindernisse.map(h => ({ ...h, d: h.d - v, x: h.x + h.v * q })) };
  }
  szene.zeichne(phase === 'lobby' ? null : w, crew, jetzt / 1000, dt, ruhe);
  for (const id in nr) { const g = gemeldet.get(id), n = nr[id]!; if (n > 0 && (!g || (g.n !== n && jetzt - g.t > 100))) { gemeldet.set(id, { n, t: jetzt }); offen.push([id, n]); } }
  if (phase === 'countdown') { const z = Math.max(1, Math.ceil(rest - (performance.now() - restT) / 1000)); if (z !== zaehlt) { zaehlt = z; $('zahl').querySelector('b')!.textContent = z > 3 ? '' : String(z); if (z <= 3) piep(330, .16); } }
  requestAnimationFrame(bild);
}
void document.fonts.load('27px "Londrina Solid"').finally(() => requestAnimationFrame(bild));
