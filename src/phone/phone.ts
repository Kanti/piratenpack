import { TRIALS, runOf } from '../games/trial.ts';
import { Keepsakes } from './keepsakes.ts';
import { SWIM } from '../games/reef-slalom/mood.ts';
import { COLORS, type ToPhone, type FromPhone } from '../shared/protocol.ts';
import { isWood } from '../shared/drawing.ts';
import type { PhoneYard } from '../games/shipyard/rules.ts';
import { LatencyMeter } from '../shared/latency.ts';
import { ForwardTilt, slope, steerValue, tilt } from './tilt.ts';
import { load, work } from './load.ts';
import { watchKeyboard } from './typing.ts';
import { PhoneView, type Place } from './view.ts';
import { feelMotion, motion } from './motion.ts';
import { PanelView, PurseView } from './panel.ts';
import { LENGTHS, LENGTH_NAMES, REACTIONS, type GameId, type Length, type Reaction } from '../shared/show.ts';
import { digits } from '../stage/digits.ts';
import { iconUrl } from '../stage/icons.ts';
import { PaintSheet } from './sheet.ts';
import { Wardrobe } from './wardrobe.ts';
import { Sound } from '../stage/sound.ts';
import { withCaptainsHat } from '../shared/outfit.ts';
import { me } from './poster.ts';
import './play.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const store = (k: string, v?: string): string => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k) ?? ''; } catch { return v ?? ''; } };

/** Notes for the next page in this tab */
const put = (k: string) => { try { sessionStorage.setItem(k, '1'); } catch { /* no problem */ } }, take = (k: string) => { try { const v = sessionStorage.getItem(k); sessionStorage.removeItem(k); return !!v; } catch { return false; } };

/** On the page /both this phone is in a frame next to the TV. Full screen and the start page are for the complete page. */
const page = parent;

// Room and key are behind the #. This part of the address never goes to a server or into a log.
const q = new URLSearchParams(location.hash.slice(1)), room = q.get('r') ?? '', key = q.get('k') ?? '';
if (key) document.querySelector('link[rel=canonical]')?.remove();   // Else some browsers share this address without the party.
let device = store('device'); if (!/^[\w-]{16,64}$/.test(device)) device = store('device', Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''));

let ws: WebSocket | null = null, version = '', name = '', over = false, attempt = 0, x = 0, y = 0, n = 0, sensor = false, finger: number | null = null, state: Extract<ToPhone, { t: 'state' }> | null = null, awake: { release(): Promise<void> } | null = null;
const send = (m: FromPhone) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
const view = new PhoneView($<HTMLCanvasElement>('view'), room || key ? 'counter' : 'home'); let color = 0, outfit = '', dressed = false;
/** The figure in the own clothes. The captain has the hat on. */
const wear = () => { me.color = color; me.outfit = state?.boss ? withCaptainsHat(outfit) : outfit; view.wear(color, me.outfit); };
view.onResize = () => { if (state) { view.player(color, name); wear(); } };
/** In a break everybody can change the own poster: first the clothes, then the name, the photo and the cry. The page of the game stays under it as it is. */
let edits: 'dress' | 'wanted' | null = null;
const covers = (page: typeof edits) => { edits = page; document.body.classList.toggle('edits', !!page); };
function edit(page: typeof edits): void {
  covers(page); $('dress').hidden = page !== 'dress'; $('wanted').hidden = page !== 'wanted'; if (page !== 'wanted') keepsakes.close(); if (!page) return showTexts();
  if (page === 'dress') { panel.lend(); view.show('wardrobe'); wardrobe.open(outfit, state?.boss); } else { view.show('bench'); keepsakes.open(name, !!state?.cried, true); }
}
$('edit').onclick = () => { navigator.vibrate?.(20); edit('dress'); };
const show = (id: 'home' | 'start' | 'dress' | 'wanted' | 'draw' | 'vote' | 'play' | 'ride' | 'over') => { covers(null); if (id !== 'play') panel.show(null); for (const k of ['home', 'start', 'dress', 'wanted', 'draw', 'vote', 'play', 'ride', 'over']) $(k).hidden = k !== id; if (id !== 'wanted') keepsakes.close(); sheet.visible = id === 'draw'; };
const panel = new PanelView($('play'), (key, v) => send({ t: 'act', key, v })), purse = new PurseView($('purse'));
const sheet = new PaintSheet(m => send(m));
const wardrobe = new Wardrobe(word => { outfit = word; wear(); }, (word, done) => { outfit = store('outfit', word); dressed = done || !!edits; if (done && !edits) posted = !Keepsakes.works; send({ t: 'outfit', outfit, done: dressed }); if (done && edits) edit('wanted'); else if (done) showTexts(); });
/** After the clothes comes the own poster. posted: the player has seen it */
let posted = true; const keepsakes = new Keepsakes(c => view.portrait(c), (what, data) => send({ t: 'keep', what, data }), to => { name = store('name', to); send({ t: 'name', name }); }, () => { posted = true; if (edits) edit(null); else showTexts(); }), poster = () => { view.show('bench'); if ($('wanted').hidden) { show('wanted'); keepsakes.open(name, !!state?.cried); } };
/** The poster is never lost: this button brings it back. While a game runs, it comes only when the own cry is still missing. A game that needs the player closes the poster again. */
let later = false; $('cry').onclick = () => { posted = false; later = true; showTexts(); };
const offerCry = (s: NonNullable<typeof state>, on: boolean) => { $('cry').hidden = !on || !Keepsakes.works || (s.cried && s.phase === 'show'); $('cry').textContent = s.cried ? 'Steckbrief' : 'Schrei fehlt!'; $('cry').classList.toggle('missing', !s.cried); };
watchKeyboard();
const finish = (reason: string) => { over = true; $('reason').textContent = reason; $('line').hidden = true; view.show('start'); show('over'); };

// ---------------------------------------------------------------- Tilt
type WithPermission = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };
const forward = new ForwardTilt(); let turned = -1;
async function enableSensor(): Promise<void> {
  const D = window.DeviceOrientationEvent as WithPermission | undefined;
  if (!D || !isSecureContext) return;                 // Without HTTPS, thus with the Wi-Fi code, no browser gives access to the sensor.
  // iPhones ask for permission, and only directly after a tap. The answer does not matter here: Without permission no event comes, and the finger steers.
  if (typeof D.requestPermission === 'function') { try { await D.requestPermission(); } catch { /* no permission */ } }
  await feelMotion();
  addEventListener('deviceorientation', e => work(() => {
    if (e.beta === null || e.gamma === null) return;
    if (!sensor) { sensor = true; showTexts(); }
    const angle = screen.orientation?.angle ?? (window as { orientation?: number }).orientation ?? 0; if (angle !== turned) { turned = angle; forward.reset(); }
    motion.tilts = true; motion.tilt = steerValue(tilt(e.beta, e.gamma, angle)); if (finger === null) setSteer(motion.tilt, forward.value(slope(e.beta, e.gamma, angle), performance.now()));
  }));
}
// Without a sensor: a finger on the screen or the arrow keys
// To the side the place on the screen counts. Forward and back count from the place of the first touch.
let touchY = 0; const swipe = (e: PointerEvent) => { if (finger === null) touchY = e.clientY; finger = e.pointerId; const up = (touchY - e.clientY) / (innerHeight * .16), limit = (v: number) => Math.max(-1, Math.min(1, v)); setSteer(limit((e.clientX / innerWidth - .5) * 2.6), Math.sign(up) * limit(Math.max(0, Math.abs(up) - .2) / .8)); };
$('ride').addEventListener('pointerdown', e => { if (sensor || (e.target as Element).closest('button')) return; swipe(e); });
$('ride').addEventListener('pointermove', e => { if (finger === e.pointerId) swipe(e); });
for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, e => { if (finger === e.pointerId) { finger = null; if (!sensor) setSteer(0, 0); } });
const keys = new Set<string>(); const onKey = (e: KeyboardEvent, on: boolean) => { if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return; const held = (k: string) => keys.has(`Arrow${k}`) ? 1 : 0; if (on) keys.add(e.key); else keys.delete(e.key); setSteer(held('Right') - held('Left'), held('Up') - held('Down')); };
addEventListener('keydown', e => onKey(e, true)); addEventListener('keyup', e => onKey(e, false));

// ---------------------------------------------------------------- Send and measure
let last = 0, lastX = 9, lastY = 9; const latency = new LatencyMeter();
function setSteer(toX: number, toY: number): void { x = toX; y = toY; view.steer(x, y); sendSteer(); }
function sendSteer(): void {
  const t = performance.now(); if (!state || ws?.readyState !== 1 || t - last < 12 || (Math.abs(x - lastX) < .008 && Math.abs(y - lastY) < .008 && t - last < 120)) return;
  last = t; lastX = x; lastY = y; n++; latency.sent(n, t);
  send({ t: 'steer', n, x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 });
}
setInterval(() => work(sendSteer), 40);
setInterval(() => send({ t: 'ping', z: performance.now() }), 700);
const number = (x: number) => x.toLocaleString('de', { maximumFractionDigits: 1 });
setInterval(() => {
  const w = latency.values(), l = load(); if (!state) return;
  digits($('ms'), `${w ? `${Math.round(w.ms)} ms bis zum Bild · ` : ''}${l.fps} FPS · JS ${number(l.js)} ms (${number(l.busy)} %)`);
  if (w) send({ t: 'latency', ...w }); send({ t: 'load', ...l, lines: view.lines });
}, 1000);

// ---------------------------------------------------------------- View
const SWIM_MS = SWIM * 1000; let swimUntil = 0;
/** The button at the top left stops the game for all. The page under the note stays as it is, and its clocks stand still too. */
let counting = 0;
function showHeld(s: NonNullable<typeof state>): void {
  const h = s.held; $('hold').hidden = s.phase === 'lobby' || s.phase === 'tavern' || !!h; $('rest').hidden = !h; document.body.classList.toggle('running', !$('hold').hidden); document.body.classList.toggle('held', !!h); panel.hold(!!h); sheet.hold(!!h); clearInterval(counting); if (!h) return;
  const back = h.back === null ? 0 : performance.now() + h.back * 1000, show = () => digits($('restTitle'), back ? String(Math.max(1, Math.ceil((back - performance.now()) / 1000))) : 'Pause'); show(); if (back) counting = window.setInterval(show, 100);
  $('restText').textContent = back ? 'Gleich geht es weiter!' : h.by === name ? 'Das Spiel wartet auf euch.' : `${h.by || 'Der Fernseher'} hat das Spiel angehalten.`; $('resume').textContent = back ? 'Doch noch warten' : 'Weiter geht’s'; $('edit').hidden = !!back;
}
/** The players look at the TV. So the phone shows only what this player needs now: one movement as a picture, or some words. */
function showTexts(): void {
  const s = state; if (!s) return; showHeld(s); if (edits) { if (s.held?.back !== null) edit(null); return; } if (s.phase === 'yard' && s.yard) return showYard(s.yard); $('more').hidden = true; const lost = s.racing && s.out, wins = s.place === 1, waits = s.phase === 'lobby' || s.phase === 'tavern', atSea = !waits && s.racing;
  purse.show(s.phase === 'show' || s.phase === 'ending' || (s.phase === 'lobby' && !!s.purse?.fame) ? s.purse : null); if (s.phase === 'show') return showPanel(s);
  // Before the ship leaves, everybody can change the clothes.
  if (waits && !dressed) { view.show('wardrobe'); if ($('dress').hidden) { show('dress'); wardrobe.open(outfit); } return; }
  if (waits && !posted) return poster();
  show('ride'); $('react').hidden = true; showLength(s.leader && s.phase === 'tavern' ? s.length : null); $('change').hidden = !waits; offerCry(s, waits); $('go').hidden = !(s.leader && waits); $('go').textContent = s.trial ? 'Nächster Test' : s.phase === 'tavern' ? 'Alle da? Los!' : 'Weiter geht’s'; $('skip').hidden = !(s.leader && s.phase === 'intro');
  // The boat comes only when the player steers it. Before that, the own pirate stands on the ship. At the end the ship picks up everybody.
  // After a crash the pirate swims for a moment, and then the ship picks this one up.
  const ending = s.phase === 'ending', swims = lost && !ending && performance.now() < swimUntil; view.show(s.phase === 'tavern' || s.phase === 'intro' ? s.spot : swims ? 'wreck' : !atSea || s.phase === 'film' || lost ? 'deck' : 'boat', ending && wins);
  $('move').toggleAttribute('hidden', !(s.phase === 'practice' && s.racing && !s.steered)); $('move').classList.toggle('finger', !sensor);
  const test = runOf(s.trial), [big, small] = s.phase === 'tavern' && test ? [TRIALS[test.game].name, `${test.run.name}: ${test.run.todo.join(' ')}`] : s.phase === 'tavern' ? ['Angeheuert!', s.leader ? 'Zuerst da! Du gibst das Kommando.' : `${s.leaderName || 'Der Fernseher'} gibt das Kommando.`]
    : s.phase === 'intro' ? s.spot === 'inn' ? ['Schau nach vorn!', ''] : s.spot === 'quay' ? ['Rausgeflogen!', ''] : ['Deine Planke!', 'Halt sie gut fest. Die Möwe braucht sie.']
    : s.phase === 'lobby' ? ['Kurze Flaute!', s.leader ? 'Euer Abend ist noch da. Sind alle wieder an Bord, gibst du das Kommando.' : `${s.leaderName || 'Der Fernseher'} gibt das Kommando.`]
    : !atSea ? ['Gleich bist du dran', 'Diese Fahrt läuft schon. Bei der nächsten bist du dabei.']
    : s.phase === 'film' ? ['Schau nach vorn!', s.planks > 3 ? 'Der Rum macht dein Boot stark: Es hat eine Planke mehr.' : '']
    : s.phase === 'race' && lost ? swims ? ['Gekracht!', `Du bist ${s.way} m weit gekommen.`] : ['Wieder an Bord!', s.outOf > 1 ? 'Die Möwe hat dich herausgefischt. Feuere die anderen an!' : 'Die Möwe hat dich herausgefischt.']
    : s.phase === 'ending' ? s.outOf < 2 ? [lost ? 'Knapp vorbei!' : 'Riffkönig!', `${s.way} m weit gekommen.${lost ? '' : ' Dafür gibt es Ruhm.'}`]
      : [wins ? 'Riffkönig!' : s.place === s.outOf ? 'Landratte!' : `Platz ${s.place}`, `${s.way} m weit gekommen.${wins ? ' Am weitesten von allen, dafür gibt es den meisten Ruhm.' : ` Platz ${s.place} von ${s.outOf}.`}`]
    : ['', ''];
  words(big!, small!);
}
/** In a chapter that the server directs: the panel, or else some words next to the own pirate */
const PLACES: Partial<Record<GameId, Place>> = { market: 'market', yarn: 'inn', guess: 'inn', wheel: 'deck', chart: 'deck', flight: 'deck', customs: 'market', cave: 'bench', treasure: 'bench', finale: 'market' };
function showPanel(s: NonNullable<typeof state>): void {
  const p = s.panel; if (p && p.kind !== 'look') { if (later) { posted = true; later = false; } view.show('bench'); show('play'); panel.show(p); return; }   // The fuse only burns on a page that is on the screen.
  // Who comes in the middle of the evening also gets clothes, as soon as there is nothing else to do.
  if (!dressed) { view.show('wardrobe'); if ($('dress').hidden) { show('dress'); wardrobe.open(outfit); } return; }
  if (!posted) return poster();
  show('ride'); for (const k of ['change', 'go', 'skip', 'length']) $(k).hidden = true; $('move').toggleAttribute('hidden', true); view.show(PLACES[s.game ?? 'storm'] ?? 'deck', p?.kind === 'look' && !!p.glad); words(p?.title ?? 'Schau nach vorn!', p?.small ?? ''); offerCry(s, true); showReactions();
}
/** While the TV tells the story, everybody can cheer, boo, throw a tomato and hold up a mug. */
const REACTS: Record<Reaction, string> = { cheer: 'Bravo!', boo: 'Buh!', tomato: 'Tomate werfen', rum: 'Rum hochhalten' };
function showReactions(): void {
  const box = $('react'); box.hidden = false; if (box.childElementCount) return; let last = 0;
  box.append(...REACTIONS.map(what => {
    const b = document.createElement('button'), icon = what === 'tomato' ? 'tomato' : what === 'rum' ? 'mug' : ''; b.className = 'paper'; b.dataset.what = what; b.setAttribute('aria-label', REACTS[what]); if (icon) { const i = document.createElement('img'); i.alt = ''; i.src = iconUrl(icon, 160); b.append(i); } else b.textContent = REACTS[what];
    // The thing flies up to the TV. That is only for the eye, the server does the rest.
    b.onpointerdown = () => { const now = performance.now(); if (now - last < 380) return; last = now; send({ t: 'react', what }); navigator.vibrate?.(18); const r = b.getBoundingClientRect(), f = document.createElement('div'); f.className = `thrown${icon ? '' : ' paper'}`; f.style.setProperty('--sheet', getComputedStyle(b).getPropertyValue('--sheet')); f.append(...[...b.childNodes].map(q => q.cloneNode(true))); f.style.left = `${r.left + r.width / 2 - 29}px`; f.style.top = `${r.top}px`; document.body.append(f); f.animate([{ transform: 'none' }, { transform: `translate(${(innerWidth / 2 - r.left - r.width / 2) * .7}px,${-r.top - 90}px) rotate(${icon ? 500 : 14}deg) scale(.6)` }], { duration: 520, easing: 'cubic-bezier(.3,.1,.6,1)' }).onfinish = () => f.remove(); };
    return b;
  }));
}
/** In the shipyard: paint, choose, and look at the TV for everything else */
let told = 0, wonAt = -1;
function showYard(y: PhoneYard): void {
  purse.show(y.step === 'build' || y.step === 'launch' ? state?.purse ?? null : null); sheet.update(y); if (y.step === 'draw' && !y.done) { view.show('bench'); show('draw'); return; }
  if (y.step === 'vote' && Array.from({ length: y.drafts }).some((_, i) => i !== y.own)) {
    const cards = $('cards'); if (cards.childElementCount !== y.drafts) cards.replaceChildren(...Array.from({ length: y.drafts }, (_, i) => { const b = document.createElement('button'); b.className = 'paper'; b.innerHTML = '<svg viewBox="0 0 44 44"><g class="nail"><path d="M19 20H25L23 44H21Z" fill="#6a6a88" stroke="#1b1836" stroke-width="3"/><circle cx="22" cy="14" r="12"/></g><path class="peg" d="M15 2H29V44H24V24H20V44H15Z"/></svg><span></span>'; b.onclick = () => { navigator.vibrate?.(20); for (const q of cards.children) q.setAttribute('aria-pressed', String(q === b)); send({ t: 'vote', round: state?.yard?.round ?? 0, on: i }); }; return b; }));
    cards.style.setProperty('--across', String(innerWidth > innerHeight ? y.drafts <= 4 ? y.drafts : Math.ceil(y.drafts / 2) : y.drafts <= 4 ? 2 : 3)); [...cards.children].forEach((q, i) => { const b = q as HTMLButtonElement; b.disabled = i === y.own; b.lastElementChild!.textContent = i === y.own ? 'Deins' : String(i + 1); b.setAttribute('aria-pressed', String(i === y.vote)); }); { const wood = isWood(y.part); $('vote').classList.toggle('wood', wood); $('vote').firstElementChild!.textContent = wood ? 'Nagel ins beste Teil!' : 'Klammer ans beste Teil!'; } view.show('bench'); show('vote'); return;
  }
  // The TV shows first who has won.
  clearTimeout(told); const secret = y.tells > 0; if (secret) told = window.setTimeout(() => { if (state?.yard === y && !state.held) { y.tells = 0; showTexts(); } }, y.tells * 1000 + 100);
  const known = !secret && (y.step === 'nails' || y.step === 'build'), won = known && y.winner !== null && y.winner === y.own, captain = y.step === 'launch' && !secret && y.captain; if (won && wonAt !== y.round) { wonAt = y.round; navigator.vibrate?.([60, 40, 60, 40, 140]); }
  show('ride'); for (const k of ['change', 'cry', 'go', 'skip', 'length', 'react']) $(k).hidden = true; $('move').toggleAttribute('hidden', true); $('more').hidden = y.step !== 'draw'; view.show('quay', won || captain);
  words(...(y.step === 'draw' ? ['Abgegeben!', 'Gleich hängt dein Teil an der Leine.'] : won ? ['Dein Teil gewinnt!', 'Es kommt ans Schiff. Dafür gibt es Ruhm.'] : captain ? ['Kapitän auf Probe!', 'Du hast die meisten Teile gebaut.'] : known && y.own !== null && y.drafts > 1 ? [y.nails === 0 ? 'Keine Stimme für dich' : y.nails === 1 ? 'Eine Stimme für dich' : `${y.nails} Stimmen für dich`, y.last ? '' : 'Das nächste Teil wird deins!'] : ['Schau nach vorn!', '']) as [string, string]);
}
/** Who gives the command also says how long the evening is. null: there is nothing to choose now */
function showLength(now: Length | null): void {
  const box = $('length'); box.hidden = !now; if (!box.childElementCount) box.append(...LENGTHS.map(length => { const b = document.createElement('button'), [name, time] = LENGTH_NAMES[length], small = document.createElement('small'); b.className = 'paper'; small.textContent = time; b.append(name, small); b.onclick = () => { navigator.vibrate?.(20); send({ t: 'length', length }); }; return b; }));
  LENGTHS.forEach((length, i) => box.children[i]!.setAttribute('aria-pressed', String(length === now)));
}
function words(big: string, small: string): void { for (const [id, text] of [['big', big], ['small', small]] as const) { $(id).textContent = text; $(id).classList.toggle('empty', !text); } }
function receive(m: ToPhone): void {
  if (m.t === 'seen') return latency.seen(m.n, performance.now(), m);
  if (m.t === 'mood') { view.mood = m.m; return; }
  if (m.t === 'pong') return latency.pong(m.z, performance.now());
  if (m.t === 'welcome') { name = m.name; color = m.color; outfit = m.outfit; dressed = m.dressed; view.player(color, name); wear(); document.documentElement.style.setProperty('--color', COLORS[m.color] ?? '#fbf0d6'); $('line').hidden = true; attempt = 0; return; }
  if (m.t === 'state') { if (m.phase === 'practice' && state?.phase !== 'practice') forward.reset(); const crash = m.out && state && !state.out && m.phase === 'race', hit = !m.out && !!state && m.phase === 'race' && m.planks < state.planks; if (m.spot === 'plank' && state?.spot === 'quay') setTimeout(() => navigator.vibrate?.([70, 40, 130]), 330); if (m.phase === 'tavern' && state && state.phase !== 'tavern') keepsakes.forget(); const hat = m.boss !== !!state?.boss; state = m; if (hat) { wear(); if (m.boss) navigator.vibrate?.([60, 60, 60, 60, 260]); } view.planks = m.planks; if (hit) navigator.vibrate?.(110); if (crash) { navigator.vibrate?.([90, 40, 160]); swimUntil = performance.now() + SWIM_MS; setTimeout(showTexts, SWIM_MS + 50); } showTexts(); return; }
  if (m.t === 'sheet') { sheet.restore(m.round, m.strokes); return; }
  if (m.t === 'version') { if (version && version !== m.f) { put('again'); location.reload(); } version = m.f; return; }
  if (m.t === 'end') { over = true; put('ended'); if (page !== window) { page.location.replace('/'); return; } history.replaceState(null, '', '/'); location.reload(); return; }
  if (m.t === 'refused') finish(m.reason);
}

// ---------------------------------------------------------------- Connection
function connect(): void {
  const s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?r=${encodeURIComponent(room)}`);
  s.onopen = () => { latency.clear(); s.send(JSON.stringify({ t: 'hello', room, key, device, name, outfit: store('outfit') } satisfies FromPhone)); s.send(JSON.stringify({ t: 'ping', z: performance.now() } satisfies FromPhone)); };
  s.onmessage = e => work(() => receive(JSON.parse(e.data as string) as ToPhone));
  s.onclose = () => { if (ws !== s || over) return; $('line').hidden = false; $('line').textContent = attempt < 6 ? 'Verbindung weg. Ich versuche es weiter …' : 'Diese Adresse antwortet nicht mehr. Scanne den QR-Code auf dem Fernseher neu.'; setTimeout(connect, Math.min(3000, 300 * ++attempt)); };
}
async function stayAwake(): Promise<void> { try { awake = await (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen') ?? null; } catch { awake = null; } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !name || over) return; void stayAwake(); if (ws && ws.readyState > 1) { attempt = 0; connect(); } });

($('name') as HTMLInputElement).value = store('name');
if (take('again')) $('hint').textContent = 'Das Spiel hat sich gerade erneuert. Tippe noch einmal auf „Anheuern“.';
if (take('ended')) $('welcome').textContent = 'Die Party ist vorbei. Danke fürs Mitsegeln!';
async function enlist(): Promise<void> {
  const f = $<HTMLInputElement>('name'); name = f.value.trim(); if (!name) { $('hint').textContent = 'Ohne Namen kommst du nicht an Bord.'; f.focus(); return; }
  f.blur(); store('name', name); ($('enlist') as HTMLButtonElement).disabled = true; const on = enableSensor(); fullScreen(); void stayAwake(); await on; connect();   // The sensor and the full screen need the same tap. The sensor must come first.
}
$('open').onclick = () => location.assign('/tv#new');
/** A laptop with a mouse is going to be the TV, so its start page has music too. A browser allows it only after a click or a key. Phones stay silent. */
function music(): void {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const sound = new Sound(), on = () => sound.start(); for (const t of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(t, on);
  document.addEventListener('visibilitychange', () => sound.pause(document.hidden)); setInterval(() => sound.music({ speed: 9, race: false, ending: -1, storm: 0, film: false, wood: .8 }), 50); sound.start();
}
// The short code from the TV leads to the same link as the QR code
let asking: WebSocket | null = null;
function find(short: string): void {
  if (asking) return; const s = asking = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?c=${short}`), hint = (text: string) => { $('joinHint').textContent = text; };
  hint(''); s.onopen = () => s.send(JSON.stringify({ t: 'find', short } satisfies FromPhone));
  s.onmessage = e => { const m = JSON.parse(e.data as string) as ToPhone; if (m.t === 'party') location.hash = `r=${m.room}&k=${m.key}`; else if (m.t === 'refused') { hint(m.reason); $<HTMLInputElement>('short').select(); } };
  s.onerror = () => hint('Der Server antwortet nicht. Versuch es gleich noch einmal.'); s.onclose = () => { asking = null; };
}
$('short').oninput = () => { const short = $<HTMLInputElement>('short').value.toUpperCase().replace(/[^A-Z]/g, ''); $('joinHint').textContent = ''; if (short.length === 4) find(short); };
$('back').onclick = () => { history.replaceState(null, '', '/'); location.reload(); };
// Full screen needs a tap, no page can start it alone. A question of the browser or the keyboard can end it, so each later tap brings it back.
// iPhones cannot do it for a web page. There the page stays as it is.
let asked = -9999;
function fullScreen(): void {
  if (!key || page.document.fullscreenElement || performance.now() - asked < 800) return; asked = performance.now();   // One tap gives only one try.
  (page.document.documentElement as { requestFullscreen?: (o: FullscreenOptions) => Promise<void> }).requestFullscreen?.({ navigationUI: 'hide' }).catch(() => { /* It also works without full screen. */ });
}
document.addEventListener('click', () => { if (name) fullScreen(); });
$('enlist').onclick = () => void enlist(); $('name').onkeydown = e => { if (e.key === 'Enter') void enlist(); };
$('hold').onclick = () => { navigator.vibrate?.(30); send({ t: 'hold', on: true }); }; $('resume').onclick = () => { navigator.vibrate?.(30); send({ t: 'hold', on: state?.held?.back != null }); };
$('go').onclick = () => send({ t: 'go' }); $('skip').onclick = () => send({ t: 'skip' }); $('more').onclick = () => { if (state?.yard) send({ t: 'ready', round: state.yard.round, done: false }); }; $('change').onclick = () => { dressed = false; showTexts(); }; $('again').onclick = () => location.reload();
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('hashchange', () => location.reload());   // Somebody opened a party link in the tab of the start page
if (!room && !key) { show('home'); music(); } else if (!room || !key) finish('Hier fehlt der Schlüssel zur Party. Scanne den QR-Code auf dem Fernseher.'); else show('start');
