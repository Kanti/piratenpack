import { COLORS, type ToTv, type Phase, type Placing, type PlayerInfo, type FromTv } from '../shared/protocol.ts';
import type { ReefWorld } from '../games/reef-slalom/rules.ts';
import { grain } from '../paper/paper.ts';
import { Scene } from './scene.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let ws: WebSocket | null = null, crew: PlayerInfo[] = [], world: ReefWorld | null = null, worldT = 0, inputs: Record<string, number> = {}, phase: Phase = 'lobby', remaining = 0, remainingT = 0, over = false, measuring = true, attempt = 0, counting = -1;
let pass = '', version = '', room = '', fresh = false;
try { pass = sessionStorage.getItem('host') ?? ''; room = sessionStorage.getItem('room') ?? ''; } catch { /* it also works without storage */ }
if (location.hash === '#new') { fresh = true; room = ''; history.replaceState(null, '', location.pathname); }   // From the start page

const send = (m: FromTv) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };

// ---------------------------------------------------------------- Sound: only from the TV, the phones stay silent
let audio: AudioContext | null = null;
const audioOn = () => { audio ??= new AudioContext(); void audio.resume(); };
addEventListener('pointerdown', audioOn); addEventListener('keydown', audioOn);
function beep(f: number, d: number, volume = .16): void { if (!audio || audio.state !== 'running') return; const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d); }
function noise(d: number, f: number, volume: number): void { if (!audio || audio.state !== 'running') return; const n = Math.floor(audio.sampleRate * d), b = audio.createBuffer(1, n, audio.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const q = audio.createBufferSource(), w = audio.createBiquadFilter(), g = audio.createGain(); q.buffer = b; w.type = 'lowpass'; w.frequency.value = f; g.gain.value = volume; q.connect(w).connect(g).connect(audio.destination); q.start(); }

// ---------------------------------------------------------------- User interface
const cv = $<HTMLCanvasElement>('view'), scene = new Scene(cv);
scene.onCrash = () => { noise(.5, 700, .7); beep(70, .3, .4); };
$('grain').style.backgroundImage = `url(${grain()})`;
let resizeTimer = 0; addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = window.setTimeout(() => scene.resize(), 150); });

const el = (t: string, k = '', s = '') => { const e = document.createElement(t); if (k) e.className = k; if (s) e.textContent = s; return e; };
const dot = (f: number) => { const e = el('span', 'dot'); e.style.background = COLORS[f] ?? '#fff'; return e; };

function showCrew(): void {
  $('crew').replaceChildren(...crew.map(c => { const l = el('li', c.here ? '' : 'gone'); l.append(dot(c.color), el('span', '', c.here ? c.name : `${c.name} (Handy weg)`)); return l; }));
  const measured = crew.filter(c => c.here && !c.bot), m = $('latency'); m.hidden = !measuring || !measured.length || phase === 'countdown';
  if (!m.hidden) { const tb = el('table'); for (const c of measured) { const r = el('tr'), a = el('td'); a.append(dot(c.color)); a.firstElementChild!.setAttribute('style', `background:${COLORS[c.color]};display:inline-block;vertical-align:-.12em;margin-right:.4em`); a.append(c.name); r.append(a, el('td', '', c.ms === null ? 'misst …' : `${c.ms} ms`), el('td', '', c.ms95 === null ? '' : `meist unter ${c.ms95}`)); tb.append(r); } m.replaceChildren(el('div', '', 'Vom Neigen bis zum Bild'), tb); }
  updateButtons();
}
function updateButtons(): void {
  const running = phase === 'countdown' || phase === 'race'; $('buttons').hidden = running; ($('go') as HTMLButtonElement).disabled = !crew.some(c => c.here);
  $('go').textContent = phase === 'result' ? 'Noch eine Runde' : 'Los geht’s'; $('bot').hidden = crew.filter(c => c.bot).length >= 4 || crew.length >= 10; $('test').hidden = crew.filter(c => c.test).length >= 3 || crew.length >= 10;
}
function showState(): void { const inRace = world?.boats.filter(b => b.out === null).length ?? 0, all = crew.filter(c => c.here).length; $('state').textContent = `Noch ${inRace} von ${Math.max(all, inRace)} im Rennen, ${Math.floor(world?.time ?? 0)} Sekunden`; }
function showPhase(list: Placing[]): void {
  $('lobby').hidden = phase !== 'lobby'; $('count').hidden = phase !== 'countdown'; $('state').hidden = phase !== 'race'; $('result').hidden = phase !== 'result';
  if (phase === 'countdown') { scene.newRound(); counting = -1; }
  if (phase === 'result') {
    const winners = list.filter(p => p.place === 1).map(p => crew.find(c => c.id === p.id)?.name ?? '?');
    $('result').querySelector('h1')!.textContent = list.length === 1 ? `${list[0]!.time.toLocaleString('de')} Sekunden!` : winners.length === 1 ? `${winners[0]} findet die Durchfahrt!` : 'Gleichstand!';
    $('result').querySelector('ol')!.replaceChildren(...list.map(p => { const c = crew.find(q => q.id === p.id), l = el('li'); l.append(el('span', '', `${p.place}.`), dot(c?.color ?? 0), el('span', '', c?.name ?? '?'), el('span', '', `${p.time.toLocaleString('de')} s`)); return l; }));
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, .35), i * 130));
  }
  showCrew();
}
function showNotice(text: string, password = false): void { $('notice').hidden = false; $('noticeText').textContent = text; $('hostForm').hidden = !password; if (password) $('hostPassword').focus(); }

$('go').onclick = () => send({ t: 'go' });
$('bot').onclick = () => send({ t: 'bot' });
$('test').onclick = () => send({ t: 'testPhone' });
$('end').onclick = () => { if (confirm('Party beenden? Danach kommt niemand mehr über den QR-Code herein.')) send({ t: 'end' }); };
$('hostForm').onsubmit = e => { e.preventDefault(); pass = ($('hostPassword') as HTMLInputElement).value; $('notice').hidden = true; over = false; connect(); };
$('again').onclick = () => { location.hash = 'new'; location.reload(); };
addEventListener('keydown', e => { if (e.target instanceof HTMLInputElement) return; if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) send({ t: 'go' }); if (e.key === 'm') { measuring = !measuring; showCrew(); } if (e.key === 'f') void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()); });

// ---------------------------------------------------------------- Connection
const HOW = {
  internet: 'Das Handy braucht nur Internet. Du lenkst durch Neigen.',
  wifi: 'Das Handy muss im selben WLAN sein. Du lenkst mit dem Finger.',
  here: 'Handys kommen hier nicht herein. Klick auf den Code, dann öffnet sich eines als Fenster. Du lenkst mit den Pfeiltasten.',
};
/** A click on the QR code opens a phone in its own window. In a second tab the browser would stop the TV view. */
$('qr').onclick = e => { e.preventDefault(); open($<HTMLAnchorElement>('qr').href, '_blank', 'popup,noopener,width=420,height=800'); };
function connect(): void {
  const s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  s.onopen = () => { attempt = 0; s.send(JSON.stringify({ t: 'tv', key: pass, room, fresh } satisfies FromTv)); };
  s.onmessage = e => {
    const m = JSON.parse(e.data as string) as ToTv;
    if (m.t === 'world') { world = m.w; inputs = m.n; worldT = performance.now(); if (phase === 'race') showState(); }
    else if (m.t === 'crew') { crew = m.players; showCrew(); }
    else if (m.t === 'phase') { phase = m.phase; remaining = m.remaining; remainingT = performance.now(); showPhase(m.ranking); }
    else if (m.t === 'room') { room = m.code; fresh = false; try { sessionStorage.setItem('host', pass); sessionStorage.setItem('room', room); } catch { /* no problem */ } $('notice').hidden = true; const q = $<HTMLAnchorElement>('qr'); q.innerHTML = m.qr; q.href = m.address; $('how').textContent = HOW[m.reach]; }
    else if (m.t === 'version') { if (version && version !== m.f) location.reload(); version = m.f; }
    else if (m.t === 'refused') { over = true; const wrong = m.reason.includes('Passwort'); if (wrong) { pass = ''; try { sessionStorage.removeItem('host'); } catch { /* no problem */ } } showNotice(m.reason, wrong); }
    else if (m.t === 'end') { over = true; showNotice('Die Party ist vorbei. Der QR-Code gilt nicht mehr.'); $('again').hidden = !m.again; }
  };
  s.onclose = () => { if (ws !== s || over) return; setTimeout(connect, Math.min(4000, 400 * ++attempt)); };
}
connect();

// ---------------------------------------------------------------- Frame loop
const reported = new Map<string, { n: number; t: number }>(); let before = performance.now(), pending: [string, number][] = [];
function frame(now: number): void {
  // The last picture is on the screen now: Only now an input counts as seen.
  for (const [id, n] of pending) send({ t: 'seen', id, n }); pending = [];
  const dt = Math.min(.05, (now - before) / 1000); before = now;
  let w = world;
  if (w && phase === 'race') {                          // Continue the motion between two server pictures, so that it looks smooth
    const q = Math.min(.05, Math.max(0, (performance.now() - worldT) / 1000)), v = w.speed * q;
    w = { ...w, distance: w.distance + v, boats: w.boats.map(b => b.out === null ? { ...b, x: b.x + b.v * q } : b), obstacles: w.obstacles.map(h => ({ ...h, d: h.d - v, x: h.x + h.v * q })) };
  }
  scene.draw(phase === 'lobby' ? null : w, crew, now / 1000, dt, calm);
  for (const id in inputs) { const g = reported.get(id), n = inputs[id]!; if (n > 0 && (!g || (g.n !== n && now - g.t > 100))) { reported.set(id, { n, t: now }); pending.push([id, n]); } }
  if (phase === 'countdown') { const z = Math.max(1, Math.ceil(remaining - (performance.now() - remainingT) / 1000)); if (z !== counting) { counting = z; $('count').querySelector('b')!.textContent = z > 3 ? '' : String(z); if (z <= 3) beep(330, .16); } }
  requestAnimationFrame(frame);
}
void document.fonts.load('27px "Londrina Solid"').finally(() => requestAnimationFrame(frame));
