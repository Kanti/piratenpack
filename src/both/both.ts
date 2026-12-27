// One device shows the TV and a phone at the same time. So one person can test everything alone, without a laptop.
// Both are the normal pages, each in its own frame. This page only gives them their places, and it has larger buttons for what the TV has.
import { TRIALS, TRIAL_GAMES, runOf, type TrialGame } from '../games/trial.ts';
import type { FromTv, TvNews } from '../shared/protocol.ts';
import { places, type Look, type Place } from './places.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const tv = $<HTMLIFrameElement>('tv'), phone = $<HTMLIFrameElement>('phone'), list = $('list');
let news: TvNews | null = null, look: Look = 'both', typing = false, open: TrialGame | null = null, /** starts as soon as the crew is back in the tavern */ wanted: string | null = null, /** the list has come once by itself */ greeted = false, party = '';
const address = () => location.hash === '#evening' ? '/tv' : '/tv?test', say = (m: FromTv) => tv.contentWindow?.postMessage(m, location.origin);

// ---------------------------------------------------------------- Places
const LOOKS: Record<Look, string> = { both: 'Nur TV', tv: 'Nur Handy', phone: 'Beides' }, NEXT: Record<Look, Look> = { both: 'tv', tv: 'phone', phone: 'both' };
function put(e: HTMLElement, p: Place): void { Object.assign(e.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${p.w / p.scale}px`, height: `${p.h / p.scale}px`, transform: p.turned ? `translateX(${p.h}px) rotate(90deg)` : p.scale === 1 ? '' : `scale(${p.scale})` }); }
function place(): void {
  const p = places(innerWidth, innerHeight, look, typing); put(tv, p.tv); put(phone, p.phone); Object.assign($('bar').style, { left: `${p.bar.x}px`, top: `${p.bar.y}px`, width: `${p.bar.w}px`, height: `${p.bar.h}px` });
  tv.className = look === 'phone' ? 'under' : ''; phone.className = look === 'tv' && !typing ? 'under' : typing ? 'over' : ''; $('look').textContent = LOOKS[look];
}
$('look').onclick = () => { look = NEXT[look]; place(); };
/** A tap on the small TV makes it large, and the next tap makes it small again. */
tv.onload = () => tv.contentWindow!.addEventListener('click', e => { if (!e.isTrusted || (e.target as Element).closest('button')) return; look = look === 'tv' ? 'both' : 'tv'; place(); });
addEventListener('resize', place); place();

// ---------------------------------------------------------------- The two pages
/** A browser allows sound only after a tap. The TV hears no taps on the phone, so they go to it from here. */
const wake = () => { tv.contentWindow?.dispatchEvent(new Event('click')); };
for (const t of ['pointerup', 'click', 'keydown']) addEventListener(t, wake);
phone.onload = () => {
  const w = phone.contentWindow; if (!w || !party) return; for (const t of ['pointerup', 'click', 'keydown']) w.addEventListener(t, wake);
  // The keyboard covers half of the screen. The phone page knows what to do, but only when it has the complete screen.
  if (!matchMedia('(any-pointer: coarse)').matches) return; let timer = 0; const type = (on: boolean) => { typing = on; place(); };
  w.addEventListener('focusin', e => { clearTimeout(timer); if ((e.target as Element).tagName === 'INPUT') type(true); }); w.addEventListener('focusout', () => { clearTimeout(timer); timer = window.setTimeout(() => type(false), 300); });
};
addEventListener('message', e => {
  if (e.origin !== location.origin || e.source !== tv.contentWindow) return; const old = news, n = news = e.data as TvNews;
  if (n.party && n.party !== party) { party = n.party; typing = false; phone.src = `/${party}`; }
  if (n.waits && wanted) { const run = wanted; wanted = null; return say({ t: 'trial', run }); }
  // The list comes by itself when somebody can choose: after the phone is there, and after each run.
  if (n.waits && n.trial && n.here && (!greeted || old?.trial?.now)) { greeted = true; open = runOf(old?.trial?.now)?.game ?? open; show(true); }
  draw();
});

// ---------------------------------------------------------------- The buttons and the list
const el = (t: string, k = '', s = '') => { const e = document.createElement(t); if (k) e.className = k; if (s) e.textContent = s; return e; };
function show(on: boolean): void { list.hidden = !on; if (on) draw(); }
function start(run: string): void { if (news?.waits) say({ t: 'trial', run }); else { wanted = run; say({ t: 'skip' }); } show(false); }
function draw(): void {
  const n = news, t = n?.trial ?? null, R = runOf(t?.now), over = !!n?.over; $('now').textContent = over ? n!.over : R ? `${TRIALS[R.game].name}: ${R.run.name}` : ''; $('forward').hidden = !n?.forward; $('open').textContent = over ? 'Neu starten' : t ? 'Spiele' : 'Menü'; if (list.hidden) return;
  const all = TRIAL_GAMES.flatMap(g => TRIALS[g].runs.map((_, i) => `${g}/${i}`)), done = (k: string) => !!t?.done.includes(k); $('count').textContent = t ? `${all.filter(done).length} von ${all.length} Durchgängen geschafft` : 'Ganzer Abend';
  $('hint').textContent = !n?.here ? 'Tippe zuerst auf dem Handy auf „Anheuern“.' : ''; $('stop').hidden = !t || !!n?.waits; $('mate').hidden = !n?.waits || n.tests >= 3; $('bot').hidden = !n?.waits || !!t; $('mode').textContent = t ? 'Ganzen Abend spielen' : 'Einzelne Spiele testen'; $('mode').hidden = !n?.waits;
  $('games').replaceChildren(...(t ? TRIAL_GAMES : []).map(g => {
    const { name, runs } = TRIALS[g], d = el('div', 'game'), b = el('button'), made = runs.filter((_, i) => done(`${g}/${i}`)).length; b.append(el('span', '', name), el('small', '', `${made}/${runs.length}`)); b.setAttribute('aria-expanded', String(g === open)); b.onclick = () => { open = g === open ? null : g; draw(); }; d.classList.toggle('done', made === runs.length); d.append(b); if (g !== open) return d;
    d.append(...runs.map((r, i) => { const key = `${g}/${i}`, l = el('div', key === t!.now ? 'run now' : 'run'), words = el('div'), go = el('button', 'go', done(key) || key === t!.now ? 'Nochmal' : 'Los!') as HTMLButtonElement; go.disabled = !n?.here; go.onclick = () => start(key); words.append(el('b', '', `${done(key) ? '✓ ' : ''}${r.name}`), ...r.todo.map(q => el('p', '', q))); l.append(words, go); return l; })); return d;
  }));
}
/** The mode is in the address, so it is still the same after a new version. */
$('mode').onclick = () => { const run = !news?.trial, to = run ? '' : '#evening'; history.replaceState(null, '', `/both${to}`); tv.contentWindow?.history.replaceState(null, '', address()); say({ t: 'trial', run }); if (!run) show(false); };
$('open').onclick = () => { if (news?.over) { const w = tv.contentWindow!; w.location.hash = 'new'; w.location.reload(); } else show(true); };
$('close').onclick = () => show(false); $('forward').onclick = () => say({ t: 'forward' }); $('stop').onclick = () => say({ t: 'skip' }); $('mate').onclick = () => say({ t: 'testPhone' }); $('bot').onclick = () => say({ t: 'bot' });
$('end').onclick = () => { if (confirm('Party beenden und zurück zur Startseite?')) say({ t: 'end' }); };
tv.src = address(); draw();
