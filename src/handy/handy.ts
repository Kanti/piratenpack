import { FARBEN, type AnsHandy, type VomHandy } from '../gemeinsam/protokoll.ts';
import { Messung } from '../gemeinsam/messung.ts';
import { lenkwert, neigung } from './neigung.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const merke = (k: string, v?: string): string => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k) ?? ''; } catch { return v ?? ''; } };

// Raum und Schlüssel stehen hinter dem #. Dieser Teil der Adresse geht nie an einen Server oder in ein Protokoll.
const q = new URLSearchParams(location.hash.slice(1)), raum = q.get('r') ?? '', schluessel = q.get('k') ?? '';
let geraet = merke('geraet'); if (!/^[\w-]{16,64}$/.test(geraet)) geraet = merke('geraet', Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''));

let ws: WebSocket | null = null, fassung = '', name = '', aus = false, versuch = 0, x = 0, n = 0, sensor = false, finger: number | null = null, stand: Extract<AnsHandy, { t: 'stand' }> | null = null, wach: { release(): Promise<void> } | null = null;
const sende = (m: VomHandy) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
const zeige = (id: 'start' | 'fahrt' | 'aus') => { for (const k of ['start', 'fahrt', 'aus']) $(k).hidden = k !== id; };
const schluss = (grund: string) => { aus = true; $('grund').textContent = grund; $('leitung').hidden = true; zeige('aus'); };

// ---------------------------------------------------------------- Neigen
type MitErlaubnis = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };
async function sensorAn(): Promise<void> {
  const D = window.DeviceOrientationEvent as MitErlaubnis | undefined;
  if (!D || !isSecureContext) return;                 // Ohne HTTPS, also über den WLAN-Code, gibt kein Browser den Sensor frei.
  // iPhones fragen nach, und nur direkt nach einem Tippen.
  if (typeof D.requestPermission === 'function') { try { if (await D.requestPermission() !== 'granted') return; } catch { return; } }
  addEventListener('deviceorientation', e => {
    if (e.beta === null || e.gamma === null) return;
    if (!sensor) { sensor = true; texte(); }
    if (finger === null) setzen(lenkwert(neigung(e.beta, e.gamma, screen.orientation?.angle ?? (window as { orientation?: number }).orientation ?? 0)));
  });
}
// Ersatz ohne Sensor: Finger auf dem Bildschirm oder Pfeiltasten
const wisch = (e: PointerEvent) => { finger = e.pointerId; setzen(Math.max(-1, Math.min(1, (e.clientX / innerWidth - .5) * 2.6))); };
$('fahrt').addEventListener('pointerdown', e => { if (sensor || (e.target as Element).closest('button')) return; wisch(e); });
$('fahrt').addEventListener('pointermove', e => { if (finger === e.pointerId) wisch(e); });
for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, e => { if (finger === e.pointerId) { finger = null; if (!sensor) setzen(0); } });
const tasten = new Set<string>(); const taste = (e: KeyboardEvent, an: boolean) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; if (an) tasten.add(e.key); else tasten.delete(e.key); setzen((tasten.has('ArrowRight') ? 1 : 0) - (tasten.has('ArrowLeft') ? 1 : 0)); };
addEventListener('keydown', e => taste(e, true)); addEventListener('keyup', e => taste(e, false));

// ---------------------------------------------------------------- Senden und messen
let letzte = 0, letztesX = 9; const mess = new Messung();
function setzen(v: number): void { x = v; $('boot').style.transform = `rotate(${(v * 26).toFixed(1)}deg)`; senden(); }
function senden(): void {
  const t = performance.now(); if (!stand || ws?.readyState !== 1 || t - letzte < 18 || (Math.abs(x - letztesX) < .008 && t - letzte < 120)) return;
  letzte = t; letztesX = x; n++; mess.gesendet(n, t);
  sende({ t: 'lenk', n, x: Math.round(x * 1000) / 1000 });
}
setInterval(senden, 40);
setInterval(() => sende({ t: 'ping', z: performance.now() }), 700);
setInterval(() => { const w = mess.werte(); if (!w) return; $('ms').textContent = `${Math.round(w.ms)} ms bis zum Bild`; sende({ t: 'mess', ...w }); }, 1000);

// ---------------------------------------------------------------- Ansicht
function texte(): void {
  const s = stand; if (!s) return; const G = $('gross'), K = $('klein'), F = $('fahrt'), wie = sensor ? 'Neige dein Handy, dann kippt dein Boot.' : isSecureContext ? 'Kein Neigesensor. Halte den Finger links oder rechts auf den Bildschirm.' : 'Du lenkst mit dem Finger. Halte ihn links oder rechts auf den Bildschirm.';
  F.classList.toggle('raus', s.phase === 'spiel' && s.raus); $('los').hidden = !(s.chef && (s.phase === 'lobby' || s.phase === 'ergebnis')); $('los').textContent = s.phase === 'ergebnis' ? 'Noch eine Runde' : 'Los geht’s';
  const warte = s.chef ? 'Du hast zuerst angeheuert. Du gibst das Kommando.' : `${s.chefName || 'Der Gastgeber'} gibt das Kommando.`;
  if (s.phase === 'lobby') { G.textContent = `${name}, an Bord!`; K.textContent = `${wie} ${warte}`; }
  else if (s.phase === 'countdown') { G.textContent = 'Festhalten!'; K.textContent = 'Schau auf den Fernseher.'; }
  else if (s.phase === 'spiel') { G.textContent = !s.dabei ? 'Gleich bist du dran' : s.raus ? 'Gekracht!' : 'Ausweichen!'; K.textContent = !s.dabei ? 'Diese Runde läuft schon. In der nächsten fährst du mit.' : s.raus ? (s.platz ? `Platz ${s.platz} von ${s.vonWievielen}.` : 'Du treibst auf einem Fass.') : 'Schau auf den Fernseher.'; }
  else { G.textContent = !s.dabei ? 'Gleich bist du dran' : s.vonWievielen > 1 ? (s.platz === 1 ? 'Gewonnen!' : `Platz ${s.platz}`) : 'Runde vorbei'; K.textContent = warte; }
}
function empfang(m: AnsHandy): void {
  if (m.t === 'gesehen') return mess.gesehen(m.n, performance.now());
  if (m.t === 'pong') return mess.pong(m.z, performance.now());
  if (m.t === 'willkommen') { name = m.name; document.documentElement.style.setProperty('--farbe', FARBEN[m.farbe] ?? '#fbf0d6'); document.querySelectorAll('.hut').forEach((h, i) => h.classList.toggle('an', i === m.farbe % 5)); $('kopf').setAttribute('fill', ['#c47c50', '#fbd3ae', '#7e4732', '#eda878'][m.farbe % 4]!); $('leitung').hidden = true; versuch = 0; zeige('fahrt'); return; }
  if (m.t === 'stand') { const krach = m.raus && stand && !stand.raus && m.phase === 'spiel'; stand = m; if (krach) navigator.vibrate?.([90, 40, 160]); if (m.phase === 'countdown') navigator.vibrate?.(40); texte(); return; }
  if (m.t === 'fassung') { if (fassung && fassung !== m.f) { try { sessionStorage.setItem('neu', '1'); } catch { /* egal */ } location.reload(); } fassung = m.f; return; }
  if (m.t === 'nein') schluss(m.grund);
}

// ---------------------------------------------------------------- Leitung
function verbinde(): void {
  const s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  s.onopen = () => { mess.leeren(); s.send(JSON.stringify({ t: 'hallo', raum, schluessel, geraet, name } satisfies VomHandy)); s.send(JSON.stringify({ t: 'ping', z: performance.now() } satisfies VomHandy)); };
  s.onmessage = e => empfang(JSON.parse(e.data as string) as AnsHandy);
  s.onclose = () => { if (ws !== s || aus) return; $('leitung').hidden = false; $('leitung').textContent = versuch < 6 ? 'Verbindung weg. Ich versuche es weiter …' : 'Diese Adresse antwortet nicht mehr. Scanne den QR-Code auf dem Fernseher neu.'; setTimeout(verbinde, Math.min(3000, 300 * ++versuch)); };
}
async function wachBleiben(): Promise<void> { try { wach = await (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen') ?? null; } catch { wach = null; } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !name || aus) return; void wachBleiben(); if (ws && ws.readyState > 1) { versuch = 0; verbinde(); } });

($('name') as HTMLInputElement).value = merke('name');
try { if (sessionStorage.getItem('neu')) { sessionStorage.removeItem('neu'); $('hinweis').textContent = 'Das Spiel hat sich gerade erneuert. Tippe noch einmal auf „Anheuern“.'; } } catch { /* egal */ }
async function anheuern(): Promise<void> {
  const f = $<HTMLInputElement>('name'); name = f.value.trim(); if (!name) { $('hinweis').textContent = 'Ohne Namen kommst du nicht an Bord.'; f.focus(); return; }
  f.blur(); merke('name', name); ($('anheuern') as HTMLButtonElement).disabled = true; const an = sensorAn(); void wachBleiben(); await an; verbinde();
}
// Vollbild beim ersten Tippen. Wer es verlässt, bekommt es beim nächsten Knopf zurück. Kann der Browser es nicht, bleibt die Seite, wie sie ist.
// Der Horcher sitzt am Dokument und kommt damit nach den Knöpfen dran: Die Frage nach dem Neigesensor braucht dasselbe Tippen und muss zuerst kommen.
let getippt = false;
document.addEventListener('click', e => {
  if (document.fullscreenElement || (getippt && !(e.target as Element).closest('button'))) return; getippt = true;
  (document.documentElement as { requestFullscreen?: (o: FullscreenOptions) => Promise<void> }).requestFullscreen?.({ navigationUI: 'hide' }).catch(() => { /* Ohne Vollbild geht es auch. */ });
});
$('anheuern').onclick = () => void anheuern(); $('name').onkeydown = e => { if (e.key === 'Enter') void anheuern(); };
$('los').onclick = () => sende({ t: 'los' }); $('neu').onclick = () => location.reload();
addEventListener('contextmenu', e => e.preventDefault());
if (!raum || !schluessel) schluss('Hier fehlt der Schlüssel zur Party. Scanne den QR-Code auf dem Fernseher.');
