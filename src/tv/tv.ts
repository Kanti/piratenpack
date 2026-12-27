import { COLORS, type FromTv, type Held, type PlayerInfo, type ToTv, type TvNews } from '../shared/protocol.ts';
import { LENGTHS, LENGTH_NAMES, NAMES, type Paid, type Say, type Who } from '../shared/show.ts';
import { reefFor, type ReefWorld } from '../games/reef-slalom/rules.ts';
import { recordingsFor, recordingsOf } from '../games/lines.ts';
import type { ReefView } from '../games/reef-slalom/stage.ts';
import { Still, digits } from '../stage/digits.ts';
import { forgetPhotos, keepFace, photos } from '../stage/photos.ts';
import { CRY, unpackCry } from '../shared/keepsake.ts';
import { Ping } from '../shared/latency.ts';
import { Sound } from '../stage/sound.ts';
import { Meter } from './meter.ts';
import { BoardView, fit } from './board.ts';
import { openPicture, type Picture } from './pictures.ts';
import { Trials } from './trials.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const NO_WORLD: ReefWorld = { time: 0, distance: 0, speed: 9, boats: [], obstacles: [], last: null, reef: reefFor(3) };
let ws: WebSocket | null = null, crew: PlayerInfo[] = [], world = NO_WORLD, worldClock = 0, inputs: Record<string, number> = {}, over = false, measuring = true, attempt = 0;
/** The fame from the shipyard and the reef */
let paid: Paid | null = null;
let yard: ReefView['yard'] = null, drafts: ReefView['drafts'] = [], ship: ReefView['ship'] = {}, show: ReefView['show'] = null, shows = 0, live: unknown = null;
let phase: Extract<ToTv, { t: 'phase' }> = { t: 'phase', phase: 'tavern', clock: 0, at: 0, boats: [], waiting: [], ranking: [], next: null, length: 'middle', charts: false, trial: null };
/** The server writes this in: a new value when a recording is new */
declare const VOICES: string;
/** /tv?test opens the test mode at once. */
let testing = new URLSearchParams(location.search).has('test');
let version = '', room = '', host = '';
/** On the page /both a phone is next to this TV, on one small screen. That page has its own buttons and sends what they do. No other website can have us in a frame. */
const inside = parent !== window, PARTY = inside ? 'both' : 'party';
// The party of this tab, or else the last party of this browser. From the start page always a new one.
if (location.hash === '#new') history.replaceState(null, '', location.pathname);
else try { [room = '', host = ''] = (sessionStorage.getItem(PARTY) ?? localStorage.getItem(PARTY) ?? '').split(' '); } catch { /* it also works without storage */ }
const keep = (party: string) => { for (const s of ['sessionStorage', 'localStorage'] as const) try { window[s].setItem(PARTY, party); } catch { /* no problem */ } };

const send = (m: FromTv) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
document.body.classList.toggle('inside', inside);
if (inside) addEventListener('message', e => { if (e.origin === location.origin && e.source === parent) send(e.data as FromTv); });
let news = ''; const tell = (over = '') => { if (!inside) return; const m = { party: room && $<HTMLAnchorElement>('qr').hash, trial: phase.trial, waits: waits(), here: crew.some(c => c.here && !c.bot && !c.test), tests: crew.filter(c => c.test).length, forward: !$('forward').hidden, over } satisfies TvNews, now = JSON.stringify(m); if (now !== news) parent.postMessage(m, location.origin); news = now; };

// ---------------------------------------------------------------- The clock of the server
// Messages come a little early or late. The TV uses the average delay, so the picture runs smoothly between them.
let delay = 0; const seconds = () => performance.now() / 1000, serverClock = () => still ?? seconds() - delay;
function setClock(clock: number): void { const d = seconds() - clock; delay = Math.abs(d - delay) > .4 ? d : delay + (d - delay) * .04; }
/** A show waits until its stage stands. Then its clock stands still. */
let still: number | null = null, lastShow = -1;
function showClock(clock: number): void { if (clock === lastShow) still = clock; else { if (still !== null) { still = null; delay = seconds() - clock; } setClock(clock); } lastShow = clock; }

/** Somebody has stopped the game. Voices, music and picture stand still, and later they go on from the same place. */
let held: Held | null = null, goesOn = 0, drawn = 0;
function hold(h: Held | null, clock: number): void {
  if (h) { still = clock; goesOn = h.back === null ? 0 : performance.now() + h.back * 1000; } else { still = null; lastShow = -1; delay = seconds() - clock; }
  held = h; sound.pause(!!h || document.hidden); $('pause').hidden = !h; showCount(); updateButtons();
}
function showCount(): void {
  if (!held) return; const left = Math.ceil((goesOn - performance.now()) / 1000), texts = held.back === null ? ['Pause', held.by ? `${held.by} hat das Spiel angehalten. Weiter geht es mit jedem Handy.` : 'Weiter geht es mit jedem Handy oder mit einem Klick.'] : [String(Math.max(1, left)), 'Gleich geht es weiter!'];
  ['pauseTitle', 'pauseText'].forEach((id, i) => digits($(id), texts[i]!));
}

/** The world at this moment: the last one of the server, moved on by the time since then */
function worldNow(): ReefWorld {
  if (phase.phase !== 'practice' && phase.phase !== 'race') return world;
  const q = Math.max(-.05, Math.min(.12, serverClock() - worldClock)), v = world.speed * q;
  const last = world.last && { exit: world.last.exit - v, lost: world.last.lost === null ? null : world.last.lost + q, gaps: world.last.gaps.map(([d, x]): [number, number] => [d - v, x]) };
  return { ...world, last, distance: world.distance + v, boats: world.boats.map(b => b.out === null ? { ...b, x: b.x + b.v * q, d: b.d + b.f * q } : { ...b, d: b.d - v * .55 }), obstacles: world.obstacles.map(h => ({ ...h, d: h.d - v, x: h.x + h.v * q })) };
}

// ---------------------------------------------------------------- Sound: only from the TV, the phones stay silent
const sound = new Sound(), soundOn = () => { if (held) return; sound.start(); setTimeout(updateButtons, 300); };
for (const t of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(t, soundOn);   // The first one that the browser accepts. A finger counts only when it goes up.
document.addEventListener('visibilitychange', () => sound.pause(document.hidden || !!held));
/** Only the voices for now and for the next chapter. All of them together would fill the memory of a small laptop. */
let voicesFor = ''; function loadVoices(): void {
  if (phase.phase === 'show' && !show) return;   // The show itself comes in the next message.
  const game = show?.game ?? null, next = show ? show.next : phase.next, needs = show?.needs, k = `${phase.phase} ${game} ${next} ${needs}`; if (k === voicesFor) return; voicesFor = k;
  sound.keep(recordingsFor(phase.phase, game, next, needs), async v => { const r = await fetch(`/voices/${v}.mp3?v=${VOICES}`); if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); });
}

// ---------------------------------------------------------------- User interface
const el = (t: string, k = '', s = '') => { const e = document.createElement(t); if (k) e.className = k; if (s) e.textContent = s; return e; };
const dot = (f: number) => { const e = el('span', 'dot'); e.style.background = COLORS[f] ?? '#fff'; return e; };
let fps = 0; const number = (x: number) => x.toLocaleString('de', { maximumFractionDigits: 1 });

function showCrew(): void {
  const measured = measuring ? crew.filter(c => c.here && !c.bot) : [];
  $('crew').replaceChildren(...crew.map(c => { const l = el('li', c.here ? 'paper' : 'paper gone'); l.append(dot(c.color), el('span', '', c.here ? c.name : `${c.name} (Handy weg)`)); if (measured.includes(c) && c.ms !== null) l.append(el('small', '', `${c.ms} ms`)); if (measured.includes(c) && c.load) l.append(el('small', '', `${c.load.fps} FPS · JS ${number(c.load.js)} ms (${number(c.load.busy)} %)`)); return l; }));
  const s = measured.reduce<PlayerInfo | null>((a, b) => (b.ms ?? -1) > (a?.ms ?? -1) ? b : a, null); $('latency').hidden = !s?.ms;
  if (s?.ms) digits($('latency'), `Vom Neigen bis zum Bild ${s.ms} ms${s.parts ? `: Netz ${Math.max(0, s.ms - s.parts.server - s.parts.picture)}, Server ${s.parts.server}, Fernseher ${s.parts.picture}` : ''}`);
  updateButtons();
}
/** The small counter in the corner. When the computer is too slow, the picture gets fewer pixels, and the counter tells it. */
function showSpeed(): void {
  $('fps').hidden = !measuring || !fps; digits($('fps'), `${Math.round(fps)} FPS · ${picture?.lines ?? 0}p`);
}
const trials = new Trials(run => send({ t: 'trial', run }));
function updateButtons(): void {
  const lobby = waits(), full = crew.length >= 10; $('skip').hidden = phase.phase !== 'intro' && phase.phase !== 'yard' && phase.phase !== 'show'; $('go').textContent = phase.phase === 'tavern' ? 'Alle da? Los!' : 'Weiter geht’s'; showInvite(phase.phase === 'lobby'); for (const id of ['go', 'end']) $(id).hidden = !lobby; $('buttons').hidden = !lobby && sound.on; $('buttons').classList.toggle('silent', !lobby); $('lobby').hidden = !room || $('notice').hidden === false; $('lobby').classList.toggle('late', !lobby); $('length').hidden = phase.phase !== 'tavern'; const [name, time] = LENGTH_NAMES[phase.length]; $('length').replaceChildren(name, el('small', '', time)); $('charts').hidden = phase.phase !== 'tavern'; $('charts').replaceChildren('Seekarte', el('small', '', phase.charts ? 'an' : 'aus')); ($('go') as HTMLButtonElement).disabled = !crew.some(c => c.here);
  $('bot').hidden = !lobby || full || crew.filter(c => c.bot).length >= 4; $('test').hidden = !lobby || full || crew.filter(c => c.test).length >= 3; $('sound').hidden = sound.on || !!held; const { trial } = phase, runs = !!trial?.now && !lobby; if (runs) $('skip').hidden = false; $('skip').textContent = runs ? 'Zurück zur Liste' : 'Überspringen'; $('forward').hidden = !runs || !!held || (phase.phase !== 'show' && phase.phase !== 'film'); if (held) $('skip').hidden = true;
  $('trial').hidden = phase.phase !== 'tavern'; $('trial').textContent = trial ? 'Testmodus beenden' : 'Testmodus'; if (trial) for (const id of ['go', 'bot', 'end']) $(id).hidden = true; trials.show(trial, lobby); tell();
}
/** After a break the same sheet tells that nothing is lost, and who is missing can come back. */
function showInvite(pause: boolean): void { for (const [id, text] of [['title', pause ? 'Kurze Flaute!' : 'Piratenpack'], ['ask', pause ? 'Euer Abend ist noch da, mit allem Ruhm und allen Dublonen. Wer fehlt, scannt den Code und tippt auf „Anheuern“.' : 'Scanne den Code mit der Handykamera und tippe auf „Anheuern“.']] as const) if ($(id).textContent !== text) $(id).textContent = text; }
/** The party waits for the command: in the tavern, or later on the ship */
/** After the evening only two things stay here: what the crew has decided, and how its ship looks. */
let saved = -1; const remember = (choices: unknown) => { try { localStorage.setItem('voyage', JSON.stringify({ version: 1, choices, ship })); } catch { /* The next voyage starts without it. */ } };
const waits = () => phase.phase === 'tavern' || phase.phase === 'lobby';
function showNotice(text: string): void { over = true; $('notice').hidden = false; $('noticeText').textContent = text; tell(text); }
let text = '', place = '', across = 0, wide = 0, below = false; const beside = new Still();
/** The line of Krakeel. In the lobby it is under the ship, later at the top next to him. So it covers no figure. */
/** Who says which sentence. A sentence can wait until the one before it is over. */
const speakers = new Map<string, Who>();
function showCaption(p: Picture, onBoard?: string, say?: Say | null): void {
  // What stands on the board does not come twice. A line keeps its place and its size until its end, also when the evening goes on.
  if (say && speakers.get(say.text) !== say.who) speakers.set(say.text, say.who);
  const c = $('caption'), who = speakers.get(p.caption), says = p.caption === onBoard ? '' : p.caption; if (says !== text) { text = says; place = ''; below = waits(); c.classList.toggle('low', phase.phase === 'lobby'); c.classList.toggle('inn', phase.phase === 'tavern'); beside.reset(); c.hidden = !text; if (text) { const words = document.createElement('span'); words.style.display = 'inline-block'; words.textContent = text; c.replaceChildren(...(who ? [Object.assign(document.createElement('small'), { textContent: NAMES[who] })] : []), words); fit(words); wide = c.offsetWidth; } } if (!text) return;
  const lobby = below, x = Math.max(.12, Math.min(.88, p.speakerX));
  // It stands still while he moves his head, and it glides after him when he flies away. A new left or right would make the browser paint the text again in each picture.
  const side = lobby ? 'low' : place && place !== 'low' && Math.abs(x - .5) < .1 ? place : x < .5 ? 'left' : 'right'; if (side !== place) { place = side; beside.reset(); c.style.left = side === 'left' ? '0' : ''; c.style.right = side === 'right' ? '0' : ''; }
  const room = Math.max(0, innerWidth * .985 - wide), to = lobby ? 0 : Math.round(beside.next(side === 'left' ? Math.min(room, (x + .06) * innerWidth) : Math.max(-room, (x - 1.06) * innerWidth), innerWidth * .035, performance.now())); if (to !== across) { across = to; c.style.translate = `${to}px 0`; }
}

const board = new BoardView();
/** ?from=name starts the evening with this chapter. That is for tests. */
const asked = new URLSearchParams(location.search), from = asked.get('from') ?? undefined, go = () => send({ t: 'go', from });
$('go').onclick = go;
$('charts').onclick = () => send({ t: 'charts', on: !phase.charts });
/** Each click takes the next length. */
$('length').onclick = () => send({ t: 'length', length: LENGTHS[(LENGTHS.indexOf(phase.length) + 1) % LENGTHS.length]! });
$('skip').onclick = () => send({ t: 'skip' });
$('trial').onclick = () => send({ t: 'trial', run: !phase.trial });
$('forward').onclick = () => send({ t: 'forward' });
$('pause').onclick = () => send({ t: 'hold', on: false });
$('bot').onclick = () => send({ t: 'bot' });
$('test').onclick = () => send({ t: 'testPhone' });
$('end').onclick = () => { if (confirm('Party beenden? Alle Handys gehen zurück zur Startseite.')) send({ t: 'end' }); };
$('again').onclick = () => { location.hash = 'new'; location.reload(); };
$('buttons').addEventListener('click', e => { if (e.detail) (document.activeElement as HTMLElement | null)?.blur(); });   // After a mouse click, Enter must give the command and not press this button again.
addEventListener('keydown', e => { if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) go(); if (e.key === 'p') send({ t: 'hold', on: !held || held.back !== null }); if (e.key === 'm') { measuring = !measuring; showCrew(); showSpeed(); } if (e.key === 'ArrowRight' && phase.trial) send({ t: 'forward' }); if (e.key === 'f') void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()); });

// The button for the impatient shows only when somebody moves the mouse.
let awake = 0; addEventListener('pointermove', () => { document.body.classList.add('awake'); clearTimeout(awake); awake = window.setTimeout(() => document.body.classList.remove('awake'), 2500); });

// ---------------------------------------------------------------- Connection
const HOW = {
  internet: 'Das Handy braucht nur Internet. Du lenkst durch Neigen.',
  wifi: 'Das Handy muss im selben WLAN sein. Du lenkst mit dem Finger.',
  here: 'Handys kommen hier nicht herein. Klick auf den Code: Dann öffnet sich eines als Fenster für die Pfeiltasten.',
};
/** A click on the QR code opens a phone in its own window. In a second tab the browser would stop the TV view. */
$('qr').onclick = e => { e.preventDefault(); open($<HTMLAnchorElement>('qr').href, '_blank', 'popup,noopener,width=420,height=800'); };
const ping = new Ping(), arrived = new Map<string, number>();   // when the newest input of each player came here
setInterval(() => send({ t: 'ping', z: performance.now() }), 700);
let known: () => void; const firstPhase = new Promise<void>(ok => { known = ok; });
function connect(): void {
  const s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?r=${encodeURIComponent(room)}`);
  s.onopen = () => { attempt = 0; told = false; staged = 0; ping.clear(); s.send(JSON.stringify({ t: 'tv', room, host } satisfies FromTv)); };
  s.onmessage = e => {
    const m = JSON.parse(e.data as string) as ToTv;
    if (m.t === 'world') { for (const id in m.n) if (inputs[id] !== m.n[id]) arrived.set(id, performance.now()); world = m.w; worldClock = m.clock; inputs = m.n; setClock(m.clock); }
    else if (m.t === 'pong') ping.pong(m.z, performance.now());
    else if (m.t === 'crew') { crew = m.players; showCrew(); }
    else if (m.t === 'phase') { if (testing && m.phase === 'tavern') { testing = false; if (!m.trial) send({ t: 'trial', run: true }); } phase = m; paid = null; still = null; lastShow = -1; if (m.phase !== 'show') { show = null; forgetPhotos(); known(); } setClock(m.clock); showCrew(); loadVoices(); }
    else if (m.t === 'show') { show = m.show; shows = m.n; known(); if (show.data.saved && saved !== m.n) { saved = m.n; remember(show.data.saved); } loadVoices(); }
    else if (m.t === 'react') { const who = picture?.react(m.id, m.what); if (who) send({ t: 'meant', id: m.id, what: m.what, who }); }
    else if (m.t === 'keep') { if (m.what === 'face') keepFace(m.id, m.data); else { sound.keepCry(m.id, m.data ? unpackCry(m.data) : null, CRY.rate); if (m.fresh && m.data) picture?.cry(m.id); } }
    else if (m.t === 'photo') photos.set(m.key, m.url);
    else if (m.t === 'clip') void sound.bring(`${m.who} ${m.text}`, async () => { const r = await fetch(`/say/${m.key}.wav`); if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); });
    else if (m.t === 'live') { live = m.live; showClock(m.clock); }
    else if (m.t === 'hold') hold(m.held, m.clock);
    else if (m.t === 'yard') yard = m.yard;
    else if (m.t === 'paid') paid = m.paid;
    else if (m.t === 'drafts') drafts = m.drafts;
    else if (m.t === 'ship') ship = m.parts;
    else if (m.t === 'room') { room = m.code; host = m.host; keep(`${room} ${host}`); const q = $<HTMLAnchorElement>('qr'); q.innerHTML = m.qr; q.href = m.address; $('how').textContent = HOW[m.reach]; $('address').textContent = m.home; $('short').textContent = m.short; updateButtons(); }
    else if (m.t === 'version') { if (version && version !== m.f) (inside ? parent : window).location.reload(); version = m.f; }
    else if (m.t === 'refused') showNotice(m.reason);
    else if (m.t === 'end') { over = true; keep(''); try { sessionStorage.setItem('ended', '1'); } catch { /* no problem */ } (inside ? parent : window).location.replace('/'); }   // The start page says thank you
  };
  s.onclose = () => { if (ws !== s || over) return; setTimeout(connect, Math.min(4000, 400 * ++attempt)); };
}
connect();

// ---------------------------------------------------------------- Frame loop
/** The show that the TV has told the server that its stage stands */
let staged = 0;
const view = (): ReefView => ({ clock: serverClock(), phase: phase.phase, at: phase.at, world: worldNow(), boats: phase.boats, waiting: phase.waiting, crew: show?.guests.length ? [...crew, ...show.guests] : crew, winner: phase.ranking[0]?.id ?? null, yard, drafts, ship, show, shows, live, charts: phase.charts });
/** What hangs in the picture as text */
const papers = (v: ReefView) => v.show ? picture?.staged === shows ? v.show : null : paid && (v.phase === 'yard' || v.phase === 'ending') ? { paid } : null;
const reported = new Map<string, { n: number; t: number }>(); let picture: Picture | null = null, before = 0, pending: [string, number, number][] = [], count = 0, countSince = 0;
function frame(now: number): void {
  requestAnimationFrame(frame); if (!picture) return;
  // While the game stands still, some pictures in a minute are enough, for example after a new size of the window.
  if (held) { showCount(); before = now; if (now - drawn < 400) return; drawn = now; const v = view(); picture.draw(v, .0001); board.draw(papers(v), v.clock, v.crew, picture.heads()); return; }
  // The last picture is on the screen now: Only now an input counts as seen.
  for (const [id, n, came] of pending) send({ t: 'seen', id, n, picture: performance.now() - came, back: ping.half ?? 0 }); pending = [];
  const start = performance.now(), dt = before ? (now - before) / 1000 : .016; before = now; count++;
  if (now - countSince > 1000) { fps = countSince ? count / (now - countSince) * 1000 : 0; count = 0; countSince = now; if (fps > 0) send({ t: 'picture', fps, lines: picture.lines }); showSpeed(); }
  if (now - speedSince > 5000) { speedSince = now; report(picture); }
  const v = view(); picture.draw(v, dt); showCaption(picture, v.show?.board?.big, v.show?.say); board.draw(papers(v), v.clock, v.crew, picture.heads()); if (v.show && picture.staged === shows && staged !== shows && sound.has(recordingsOf(v.show.game, v.show.needs))) send({ t: 'staged', n: staged = shows });
  for (const id in inputs) { const g = reported.get(id), n = inputs[id]!; if (n > 0 && (!g || (g.n !== n && now - g.t > 100))) { reported.set(id, { n, t: now }); pending.push([id, n, arrived.get(id) ?? now]); } }
  const { stage, draw } = picture.times; meter.frame(dt * 1000, stage, draw, performance.now() - start - stage - draw);
}
/** Every five seconds the server gets what took how long. */
const meter = new Meter(); let speedSince = 0, told = false;
function report(p: Picture): void {
  if (p.machine && !told && ws?.readyState === 1) { told = true; send({ t: 'machine', ...p.machine }); }
  const m = meter.take(); if (m && !document.hidden) send({ t: 'speed', phase: phase.phase, boats: phase.boats.length || crew.length, lines: p.lines, ...m, ...p.card });
}
// The invitation is on the screen at once. The paper theatre needs some seconds, then the light goes on behind it.
// It builds the stage for the place where the party is now.
void Promise.all([document.fonts.load('600 27px "Barlow Semi Condensed"').catch(() => []), Promise.race([firstPhase, new Promise(ok => setTimeout(ok, 5000))])]).then(() => setTimeout(() => {
  picture = openPicture($<HTMLCanvasElement>('view'), sound, view()); let timer = 0; addEventListener('resize', () => { clearTimeout(timer); timer = window.setTimeout(() => picture?.resize(), 150); });
  sound.start(); setTimeout(updateButtons, 500); requestAnimationFrame(frame);
}, 60));
