// The storm. Each phone shows an order for somebody else, so everybody must shout. Big waves come in between, and then all phones tilt together.
import type { Script, Show } from '../show/engine.ts';
import { WEIGHT, together, type Success } from '../show/purse.ts';
import { CARGO, THINGS } from './things.ts';

/** Each member of the crew is there for so many orders. After so many seconds the storm ends in any case. */
export const EACH = 9, LONGEST = 150;
/** The storm gets worse in three steps. open: seconds for one order, gap: seconds until the next one, from: this part of the orders, or this second */
const LEVELS = [{ open: 14, gap: 1.4, from: 0, at: 0 }, { open: 11, gap: 1, from: .22, at: 26 }, { open: 9.5, gap: .8, from: .5, at: 54 }] as const;
const WAVE = 4.4, WAVES_EVERY = 11, HELD = .7, NEEDED = .6;
/** What the TV gets many times in a second. water and progress: from 0 to 1. lean: the ship falls to this side. done: how much each one has done. lost: things that fell off the deck */
export interface LiveStorm { water: number; progress: number; lean: number; level: number; done: Record<string, number>; lost: number; held: number }
interface Order { thing: number; to: string; age: number; long: number; /** a practice pirate hears it after this time */ hears: number }
interface Hand { things: number[]; n: number; ok: boolean; done: number; score: number; order: Order | null; next: number; tilt: number; held: number }

/** each: more orders for a longer evening */
export function* storm(s: Show, each = EACH): Script {
  const { night } = s, real = (id: string) => !id.startsWith('guest-');
  s.panel = () => ({ kind: 'look', key: 'watch', title: 'Schau nach vorn!' }); s.play('enter'); s.mood('all', 'fear'); yield 1.7; yield* s.say('k601'); if (night.teased && s.ids.includes(night.teased)) yield* s.call(`${s.name(night.teased)}, du bleibst weg vom Steuer! Wir wissen beide, warum.`);
  if (night.asks.has('storm')) s.play('doubt'); if (yield* s.skip('storm', 'k617', 'Was machen wir mit dem Sturm?', { text: 'Mitten durch', small: 'Alle Mann an Deck' }, { text: 'Umsegeln', small: 'Das ist schneller' })) { night.choices.storm = 'done'; s.play('around', { success: 'done', lost: 0 }); s.mood('all', 'relief'); yield 1.4; yield* s.say('k618'); return yield* port(s); }
  s.invite(3);

  // Everybody gets two things with different movements. The second one comes later.
  const hands = new Map<string, Hand>(), used = new Set<number>(), free = (not?: number): number => { const L = THINGS.flatMap((t, i) => used.has(i) || t.move === THINGS[not ?? -1]?.move ? [] : [i]), i = s.one(L.length ? L : THINGS.map((_, k) => k)); used.add(i); return i; };
  const of = (id: string): Hand => { let h = hands.get(id); if (!h) { const a = free(); hands.set(id, h = { things: [a, free(a)], n: 0, ok: true, done: 0, score: 0, order: null, next: 0, tilt: 0, held: 0 }); } return h; };
  for (const id of s.ids) of(id);
  let clock = 0, level = 0, water = .1, orders = 0, missed = 0, spoke = 0, lost = 0, kept = 0, told = false, nextWave = Infinity, wave: { dir: 1 | -1; t: number; long: number } | null = null, waves = 0; const goal = Math.max(each * 2, each * s.crew.length), longest = LONGEST * Math.max(1, each / EACH), size = () => Math.max(1, s.active.length);
  const mine = (h: Hand) => h.things.slice(0, level ? 2 : 1), speak = (line: string, quiet = 5) => { if (clock - spoke < quiet) return false; spoke = clock + s.start(line); return true; };
  const live = (): LiveStorm => ({ water: r3(Math.min(1, water)), progress: r3(Math.min(1, orders / goal)), lean: wave ? wave.dir : 0, level, done: Object.fromEntries([...hands].map(([id, h]) => [id, h.done])), lost, held: kept });
  /** The practice pirates have no phone, so the TV shows what they shout. */
  const tags = () => s.tags(Object.fromEntries(s.crew.flatMap(m => { const o = hands.get(m.id)?.order; return m.bot && o && !wave ? [[m.id, { text: THINGS[o.thing]!.call }]] : []; })));
  const give = (id: string, h: Hand) => {
    const asked = new Set([...hands.values()].flatMap(q => q.order ? [q.order.thing] : [])), all = s.active.filter(m => m.id !== id).flatMap(m => mine(of(m.id)).map(thing => ({ thing, to: m.id }))), L = all.filter(q => !asked.has(q.thing)), q = s.one(L.length ? L : all); if (!q) return;
    h.order = { ...q, age: 0, long: LEVELS[level]!.open, hears: 1.4 + s.random() * 2.8 + (s.random() < .1 ? 9 : 0) }; s.news = true; tags();
  };
  const work = (id: string, thing: number) => {
    const h = of(id); let n = 0; for (const [by, q] of hands) if (by !== id && q.order?.thing === thing) { q.order = null; q.next = clock + LEVELS[level]!.gap * (.6 + s.random() * .8); q.score += .5; n++; }
    h.n++; h.ok = n > 0; s.news = true; if (!n) return; h.done++; h.score += n; orders += n; water = Math.max(.05, water - .032 * n / size()); tags();
  };

  const watch = s.panel, cargo = s.mix([0, 1, 2, 3]), GONE = ['k607', 'k608', 'k609', 'k622'] as const;
  // First he explains it, and each phone shows its work. The storm waits so long.
  s.panel = id => { const h = of(id); return { kind: 'deck', key: 'deck', things: mine(h).map(i => ({ name: THINGS[i]!.name, move: THINGS[i]!.move })), n: 0, ok: true, lean: 0, title: 'Das ist deine Arbeit!', small: 'Gleich geht es los.' }; };
  s.play('storm', { cargo }); s.live = live; yield* s.say('k602', 'k621');
  yield* s.action({
    seconds: longest, clock: false, live, done: () => !wave && orders >= goal || water >= 1,
    panel: id => {
      const h = of(id), o = h.order, things = mine(h).map(i => ({ name: THINGS[i]!.name, move: THINGS[i]!.move })), base = { kind: 'deck' as const, key: 'deck', things, n: h.n, ok: h.ok };
      if (wave) return { ...base, title: wave.dir > 0 ? 'Nach links kippen!' : 'Nach rechts kippen!', small: 'Alle zusammen!', lean: wave.dir > 0 ? -1 as const : 1 as const };
      return { ...base, lean: 0 as const, title: o ? THINGS[o.thing]!.call : 'Hör gut zu!', small: o ? 'Ruf das ganz laut!' : 'Was rufen die anderen?', ...(o && { left: Math.max(0, o.long - o.age), long: o.long, burn: `${id}${h.n}${o.thing}` }) };
    },
    onAct: (id, v) => { if (typeof v !== 'object' || v === null) return; const h = of(id), { did, tilt } = v as { did?: unknown; tilt?: unknown }; if (typeof tilt === 'number' && Math.abs(tilt) <= 1) h.tilt = tilt; if (typeof did === 'number' && !wave) { const t = mine(h)[did]; if (t !== undefined) work(id, t); } },
    onTick: dt => {
      clock += dt; const next = LEVELS[level + 1]; if (next && !wave && (orders / goal >= next.from || clock > next.at)) { level++; s.news = true; if (level === 1) speak('k603', 0); else nextWave = clock + 1.5; }
      water += dt / [150, 105, 90][level]!;
      if (wave) {
        // While the wave comes, the orders wait.
        wave.t += dt; for (const m of s.active) { const h = of(m.id); if (m.bot) h.tilt = wave.t > .8 + (m.color % 5) * .3 ? -wave.dir * .8 : 0; if (h.tilt * -wave.dir > .35) h.held += dt; }
        if (wave.t < wave.long) return; const L = s.active.filter(m => of(m.id).held >= HELD), held = L.length >= s.active.length * NEEDED; for (const m of L) of(m.id).score += 1; wave = null; nextWave = clock + WAVES_EVERY; s.news = true;
        if (held) { kept++; s.mood('all', 'relief'); } else { lost++; water += .11; s.mood('all', 'sad'); const line = GONE[cargo[lost - 1] ?? -1]; if (line) speak(line, -9); } tags(); return;
      }
      if (clock > nextWave && orders < goal) { waves++; const says = s.start(waves === 1 ? 'k604' : waves % 2 ? 'k606' : 'k605'); wave = { dir: s.random() < .5 ? 1 : -1, t: 0, long: Math.max(WAVE, says + 1.4) }; for (const h of hands.values()) h.held = h.tilt = 0; s.mood('all', 'fear'); spoke = clock + 3; s.tags(null); return; }
      for (const m of s.active) { const h = of(m.id); if (!h.order && clock >= h.next && orders < goal) give(m.id, h); }
      for (const [id, h] of hands) {
        const o = h.order; if (!o) continue; const to = s.crew.find(m => m.id === o.to); if (!to || !to.here || !s.ids.includes(id)) { h.order = null; h.next = clock; tags(); continue; }
        o.age += dt; if (to.bot && o.age >= o.hears) { work(o.to, o.thing); continue; } if (o.age < o.long) continue;
        if (night.use(o.to, 'oilskin')) { work(o.to, o.thing); continue; } h.order = null; h.next = clock + LEVELS[level]!.gap; missed++; water += .15 / size(); s.news = true; tags(); if (missed % 3 === 2) speak('k611', 9);
      }
      if (water > .68 && !told && speak('k610')) told = true;
    },
  });
  s.tags(null);

  const success: Success = water >= 1 || orders < goal ? 'failed' : water < .62 && lost < 2 ? 'done' : 'close'; night.choices.storm = success; s.panel = watch;
  s.play('calm', { success, lost }); s.mood('all', success === 'failed' ? 'relief' : 'joy'); yield 2.2; yield* s.say(success === 'done' ? 'k612' : success === 'close' ? 'k613' : 'k614'); s.dismiss();
  const crew = s.crew.filter(m => real(m.id)); s.start('k615'); yield* s.pay(together(crew.map(m => ({ id: m.id, score: .5 + of(m.id).score })), WEIGHT.middle, success), 5);
  if (crew.length > 1) { const L = crew.map(m => [m.id, of(m.id).done] as const); night.medal('storm', 'Sturmbezwinger', 'hat im Sturm die meisten Befehle ausgeführt', L); night.medal('storm', 'Ballast', 'hat im Sturm die wenigsten Befehle ausgeführt', L.map(([id, n]) => [id, -n] as const)); }
  if (lost) night.remember('Was ist im Sturm zuerst über Bord gegangen?', CARGO[cargo[0]!]!, ['Der Anker', ...CARGO]); const best = [...crew].sort((a, b) => of(b.id).done - of(a.id).done)[0]; if (best && crew.length > 2) night.remember('Wer hat im Sturm am meisten gearbeitet?', s.name(best.id), crew.map(m => s.name(m.id)));
  yield* port(s);
}
/** There is a harbour in front, but it belongs to the navy. */
function* port(s: Show): Script {
  s.play('port'); s.mood('all', 'calm'); yield 1; yield* s.say('k616');
  if (yield* s.skip('customs', 'k619', 'Wer flickt unser Schiff?', { text: 'Die Marine', small: 'Da gibt es Ersatzteile' }, { text: 'Wir selbst', small: 'Mit Teer und viel Zuversicht' })) { s.play('patched'); s.patch(); s.mood('all', 'joy'); yield 3.4; yield* s.say('k620'); }
  yield* s.leave();
}
const r3 = (n: number): number => Math.round(n * 1000) / 1000;
