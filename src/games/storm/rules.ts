// The storm. For each wave one player shouts which tool the ship needs now, and the one who has this tool presses its button. The crew must be ready before the wave is there. At the end everybody holds on tight.
import type { Mate, Script, Show } from '../show/engine.ts';
import { WEIGHT, together, type Success } from '../show/purse.ts';
import { CARGO, TOOLS } from './things.ts';
import type { Panel, Tag } from '../../shared/show.ts';

/** So many waves come before the huge one. In a larger crew there are more, so that everybody can shout once. */
export const EACH = 5, MOST = 6;
/** Seconds that each wave gives as a present, then seconds for each tool: at first, and at the end. COSTS: a wrong tool costs so many. TRIES: so long the practice waits */
const AHEAD = 3, SLOW = 3.1, FAST = 2.5, COSTS = 1.5, TRIES = 26;
/** After a wrong button a phone waits so long. Two fast taps on the right button are not a mistake. */
const LOCKED = 1, TWICE = .45;
/** The huge wave needs so many seconds to go over the ship. HELD: this part of it a finger must stay on the button. NEEDED: this part of the crew must do it */
const HUGE = 5, HELD = .7, NEEDED = .6;
/** What the rum was worth for each one */
const RUM = 15;
/** The hull has so many places for a leak. */
export const LEAKS = 5;
/** What the TV gets many times in a second. water and progress: from 0 to 1. lean: the ship falls to this side. done: how much each one has done. lost and passed: the waves so far. slips: wrong tools so far. leaks: the places where water comes in now. wave: how near the next one is, from 0 to 1, and from which side it comes */
export interface LiveStorm { water: number; progress: number; lean: number; level: number; done: Record<string, number>; lost: number; passed: number; slips: number; leaks: readonly number[]; caller: string | null; wave: { near: number; dir: 1 | -1; huge: boolean } | null }
interface Hand { n: number; ok: boolean; tell: string; right: number; time: number; wrong: number; score: number; called: number; until: number; holds: boolean; held: number }

/** each: more waves for a longer evening */
export function* storm(s: Show, each = EACH): Script {
  const { night } = s, real = (id: string) => !id.startsWith('guest-');
  s.panel = () => ({ kind: 'look', key: 'watch', title: 'Schau nach vorn!' }); s.play('enter'); s.mood('all', 'fear'); const teased = night.teased && s.ids.includes(night.teased) ? `${s.name(night.teased)}, du bleibst weg vom Steuer! Wir wissen beide, warum.` : null; if (teased) s.soon(teased); yield 1.7; yield* s.say('k601'); if (teased) yield* s.call(teased);
  // The ship is too heavy. What the crew throws away now, somebody will miss later.
  yield* s.say('k624', 'k625'); const over = (['rum', 'balls', 'box'] as const)[yield* s.decide('overboard', 'Was werfen wir über Bord?', [{ text: 'Das Fass Rum', small: `Jeder verliert ${RUM} Dublonen` }, { text: 'Die Kanonenkugeln', small: 'Vielleicht fehlen sie euch später' }, { text: 'Krakeels Kiste', small: 'Angeblich ist nur Wäsche drin' }], { says: 'k647', hint: s.secrets('Nachts redet Krakeel mit seiner Kiste. Er sagt immer: Es tut mir leid.', 'Du hast die Kugeln gezählt. Es sind nicht besonders viele.', 'Den Rum wolltest du im nächsten Hafen teuer verkaufen.') })]!; night.choices.overboard = over;
  s.play('throws', { over }); yield 1.5; if (over === 'rum') { s.start('k626'); yield* s.pay(new Map(s.ids.map(id => [id, -RUM])), 3); } else if (over === 'balls') yield* s.say('k627'); else { s.trust(-2); yield* s.say('k628'); s.clue('box'); yield* s.doubt(); }
  { const D = { rum: 'Das Fass Rum', balls: 'Die Kanonenkugeln', box: 'Krakeels Kiste' }; night.remember('Was habt ihr vor dem Sturm über Bord geworfen?', D[over], [...Object.values(D), 'Den Anker']); }

  const hands = new Map<string, Hand>(), of = (id: string): Hand => { let h = hands.get(id); if (!h) hands.set(id, h = { n: 0, ok: true, tell: '', right: 0, time: 0, wrong: 0, score: 0, called: 0, until: 0, holds: false, held: 0 }); return h; };
  /** The server plays for these. A practice pirate has no ears, and a test phone neither. */
  const auto = (m: Mate) => m.bot || !!m.test, humans = () => s.active.filter(m => !auto(m)), mate = (id: string) => s.active.find(m => m.id === id);
  const order = s.mix(TOOLS.map((_, i) => i)), uses = TOOLS.map(() => 0), cargo = s.mix([0, 1, 2, 3]), GONE = ['k607', 'k608', 'k609', 'k622'] as const, rounds = Math.min(MOST, Math.max(each, humans().length)), total = rounds + 1;
  /** caller: who shouts. null: Krakeel does it. slots: who has the tools */
  let caller: string | null = null, slots: string[] = [], steps: number[] = [], at = 0, open = false, since = 0, heard = Infinity, quiet = 0, t = 0, long = 1, slip = 0, now = -1, ready = true;
  let water = .1, lost = 0, passed = 0, slips = 0, lean = 0, full = false, after = '', near: LiveStorm['wave'] = null, first: string | null = null; const leaks: number[] = [], flash = new Map<string, Tag & { until: number }>();
  const live = (): LiveStorm => ({ water: r3(Math.min(1, water)), progress: r3(Math.min(1, (Math.max(0, now) + (steps.length && now >= 0 ? at / steps.length : 0)) / total)), lean, level: Math.max(0, Math.min(2, Math.floor(now / rounds * 3))), done: Object.fromEntries([...hands].map(([id, h]) => [id, h.right])), lost, passed, slips, leaks: [...leaks], caller, wave: near && { ...near, near: r3(near.near) } });

  // ---- Who has which tool
  const many = () => Math.min(TOOLS.length, Math.max(4, slots.length)), kit = (id: string): number[] => { const i = slots.indexOf(id), n = many(); return i < 0 ? [] : i >= n ? [order[i % n]!] : order.slice(0, n).filter((_, k) => k % slots.length === i); }, owners = (tool: number): Mate[] => slots.filter(id => kit(id).includes(tool)).flatMap(id => mate(id) ?? []);
  /** The next one shouts. The one who has shouted so far takes the tools of the new one, so all others keep theirs. A single player hears Krakeel, and with practice pirates they take turns. */
  const turn = (): void => {
    const H = humans(), L = H.filter(m => m.id !== caller), few = Math.min(...L.map(m => of(m.id).called)), was: string | null = caller; caller = H.length > 1 ? s.one(L.filter(m => of(m.id).called === few)).id : H.length && s.active.length > 1 && !was && now >= 0 ? H[0]!.id : null; if (caller) of(caller).called++;
    const W = s.active.filter(m => m.id !== caller).map(m => m.id), rest = W.filter(id => !slots.includes(id)); slots = slots.flatMap(id => W.includes(id) ? [id] : rest.splice(0, 1)).concat(rest); flash.clear(); ready = true; after = ''; tags(); s.news = true;
  };
  /** Everybody gets about the same number of tools to use, and nobody twice in a row. */
  const plan = (n: number): number[] => { const L: number[] = [], all = order.slice(0, many()), helps = (q: number) => owners(q).every(auto), some = slots.some(id => { const m = mate(id); return m && !auto(m); }); while (L.length < n) { const last = L.at(-1), other = all.filter(q => q !== last), fair = other.filter(q => last === undefined || !(slots.length > 1 && owners(q).some(m => kit(m.id).includes(last))) && !(some && helps(last) && helps(q))), pool = (fair.length ? fair : other).map(q => ({ q, k: uses[q]! + s.random() * 1.5 })), q = pool.reduce((a, b) => b.k < a.k ? b : a).q; uses[q]!++; L.push(q); } return L; };

  // ---- What TV and phones show
  const shouts = () => caller ? s.name(caller) : 'Krakeel';
  /** In a large crew there is no room for words over the heads, only for pictures. */
  const large = s.active.length > 5, short = (text: string, tone: Tag['tone'], icon: string): Tag => large ? { text: '', tone, icon } : { text, tone };
  /** Over each head hangs the own tool. For a short time it shows what somebody has just done. */
  const tags = (): void => s.tags(Object.fromEntries(s.active.flatMap((m): [string, Tag][] => { const f = flash.get(m.id), K = kit(m.id); return f ? [[m.id, { text: f.text, tone: f.tone, icon: f.icon }]] : m.id === caller ? [[m.id, { text: large ? '' : 'Ruft!', tone: 'gold', icon: 'trumpet' }]] : K.length === 1 ? [[m.id, { text: large ? '' : TOOLS[K[0]!]!.name, icon: TOOLS[K[0]!]!.icon }]] : K.length && slots.length > 1 ? [[m.id, { text: '', icon: K.map(i => TOOLS[i]!.icon).join(' ') }]] : []; })));
  const show = (id: string, tag: Tag, secs: number) => { flash.set(id, { ...tag, until: s.clock + secs }); tags(); }, old = () => { let gone = false; for (const [id, f] of flash) if (s.clock > f.until) { flash.delete(id); gone = true; } if (gone) tags(); };
  /** In the practice the TV says who must do what. After that the crew must listen. */
  const board = (): void => { const tool = TOOLS[steps[at] ?? -1], who = tool && owners(steps[at]!)[0]; s.board(now < 0 ? { big: 'Übung', small: !tool ? 'Geschafft!' : slots.length > 1 && who ? `${shouts()} ruft „${tool.name}“, ${who.name} drückt` : `${shouts()} ruft „${tool.name}“`, icon: tool?.icon } : { big: `Welle ${now + 1} von ${total}`, small: `${shouts()} ruft. ${at} von ${steps.length} geschafft` }); };
  const tell = (h: Hand, ok: boolean, text: string) => { h.n++; h.ok = ok; h.tell = text; s.news = true; };
  const panel = (id: string): Panel => {
    const h = of(id), tool = TOOLS[steps[at] ?? -1], K = kit(id), base = { kind: 'deck' as const, key: 'deck', wait: ready, n: h.n, ok: h.ok, tell: h.tell, water: Math.round(Math.min(1, water) * 20) / 20, ...(!ready && now >= 0 && { left: Math.max(0, long - t), long, burn: `${now} ${slip}` }) }, card = (i: number) => ({ name: TOOLS[i]!.name, icon: TOOLS[i]!.icon });
    if (id === caller) { const deaf = !ready && tool && heard === Infinity ? owners(steps[at]!) : [], taps = deaf.length > 0 && deaf.every(auto); return { ...base, role: 'call', tools: ready || !tool ? [] : [card(steps[at]!)], title: after || (ready ? 'Du rufst!' : 'Ruf ganz laut!'), small: after ? 'Gleich geht es weiter.' : ready ? 'Gleich steht hier ein Werkzeug. Brüll es!' : taps ? `Tipp drauf, dann hört dich ${deaf[0]!.name}.` : `${at} von ${steps.length} geschafft`, ...(taps && { taps }) }; }
    if (!K.length) return { kind: 'look', key: 'watch', title: 'Halt dich fest!', small: 'Ab der nächsten Welle machst du mit.' };
    return { ...base, role: 'work', tools: K.map(card), title: after || (ready ? K.length > 1 ? 'Deine Werkzeuge' : 'Dein Werkzeug' : `Hör auf ${shouts()}!`), small: after ? 'Gleich geht es weiter.' : ready ? `Gleich ruft ${shouts()}.` : K.length > 1 ? 'Drück, was gerufen wird!' : 'Drück, sobald es gerufen wird!' };
  };

  // ---- One wave
  const begins = (): void => { open = !!caller; since = s.clock; heard = Infinity; s.news = true; board(); };
  const press = (id: string, tool: number): void => {
    const h = of(id); if (!open || s.clock < h.until) return;
    if (tool !== steps[at]) { h.until = s.clock + LOCKED; if (now >= 0) { h.wrong++; slips++; slip++; t += COSTS; } tell(h, false, now < 0 ? 'Noch nicht!' : 'Daneben!'); show(id, short(now < 0 ? 'Noch nicht!' : 'Daneben!', 'bad', TOOLS[tool]!.icon), 1.2); return; }
    const took = s.clock - since; h.until = s.clock + TWICE; if (now >= 0) { h.right++; h.time += took; h.score += 1 + Math.max(0, Math.min(1, 1.5 - took / 4)); if (caller) of(caller).score += 1.6 / slots.length; } tell(h, true, 'Geschafft!'); show(id, short(`${TOOLS[tool]!.name}!`, 'good', TOOLS[tool]!.icon), .9); at++; open = false; if (at < steps.length) begins(); else board();
  };
  /** k: which wave. A negative one is the practice, which has no end and costs nothing. */
  const wave = function* (k: number): Script<boolean> {
    now = k; const part = rounds > 1 ? Math.max(0, k) / (rounds - 1) : 1, n = k < 0 ? Math.min(5, Math.max(3, slots.length)) : Math.round(3 + part * 3) + Number(slots.length > 5), dir = s.random() < .5 ? 1 as const : -1 as const; steps = plan(n); at = slip = t = 0; long = AHEAD + n * (SLOW + (FAST - SLOW) * part); ready = false; after = ''; if (k >= 0) near = { near: 0, dir, huge: false }; s.mood('all', 'grim'); begins();
    yield* s.action({
      seconds: k < 0 ? TRIES : long + 1, clock: false, live, panel, done: () => at >= steps.length || k >= 0 && t >= long,
      onAct: (id, v) => { if (typeof v !== 'object' || v === null) return; const { did, call } = v as { did?: unknown; call?: unknown }, m = mate(id); if (!m || auto(m)) return; if (call === true && id === caller && heard === Infinity && owners(steps[at] ?? -1).some(auto)) { heard = s.clock + .5 + s.random() * .7; s.news = true; } if (typeof did === 'number') { const tool = kit(id)[did]; if (tool !== undefined) press(id, tool); } },
      onTick: dt => {
        t += dt; if (near) near = { ...near, near: Math.min(1, t / long) }; old(); const tool = steps[at]; if (tool === undefined) return;
        // Who has just gone away does not stop the crew: Krakeel shouts, or the ship does without this tool.
        if (caller && !mate(caller)) { caller = null; begins(); return; } const O = owners(tool); if (!O.length) { at++; begins(); return; }
        if (!caller && s.clock >= quiet + (open ? 2.6 : 0)) { quiet = s.clock + s.start(TOOLS[tool]!.line); if (!open) { open = true; since = s.clock; if (O.some(auto)) heard = s.clock + 1.1 + s.random() * 1.2 + (s.random() < .08 ? 4 : 0); } }
        if (s.clock >= heard) { heard = Infinity; const m = O.find(auto); if (m) press(m.id, tool); }
      },
    }); open = false; ready = true; after = at >= steps.length ? 'Geschafft!' : 'Zu langsam!'; s.news = true; if (quiet > s.clock) yield quiet - s.clock; return at >= steps.length;
  };
  /** The wave is there, and the crew was not ready. Something falls off the deck, and the hull breaks. */
  const breaks = function* (): Script { lost++; water = Math.min(.97, water + 1.8 / total); for (let i = 0; i < 2; i++) { const L = Array.from({ length: LEAKS }, (_, q) => q).filter(q => !leaks.includes(q)); if (L.length) leaks.push(s.one(L)); } s.mood('all', 'sad'); yield .9; const line = GONE[cargo[lost - 1] ?? -1]; if (line) yield* s.say(line); if (water > .6 && !full) { full = true; yield* s.say('k610'); } };
  const holds = (): void => { passed++; water = Math.max(.08, water - .08); leaks.splice(0, 1); s.mood('all', 'relief'); };

  // First he explains it, and each phone already shows what its player has. Then comes a wave to try it.
  const watch = s.panel; turn(); first = caller; s.panel = panel; s.board({ big: `${shouts()} ruft`, small: slots.length > 1 ? 'Die anderen haben die Werkzeuge' : 'Du hast die Werkzeuge' }); s.play('storm', { cargo }); s.live = live;
  /** Which wave comes now, and who shouts. The server makes all these sentences during the explanation, so that no wave waits for them. */
  const count = (k: number) => `Welle ${k + 1} von ${total}!`, shouter = (id: string) => `${s.name(id)} ruft!`, next = function* (k: number): Script { yield* s.call(count(k), 'krakeel', .4); if (caller) yield* s.call(shouter(caller), 'krakeel', 0); }, begin = caller ? `${s.name(caller)}, du rufst zuerst!` : null;
  if (begin) s.soon(begin); for (let k = 0; k < rounds; k++) s.soon(count(k)); if (humans().length > 1) for (const m of humans()) s.soon(shouter(m.id));
  yield* s.say(caller ? 'k602' : 'k631'); if (begin) yield* s.call(begin, 'krakeel', .3); yield* s.say(...(caller ? ['k621'] : []), 'k623', 'k629'); const learnt = yield* wave(-1); yield .8; yield* s.say(learnt ? 'k630' : 'k645'); yield* next(0);
  let quietly = true; for (let k = 0; k < rounds; k++) {
    if (k) { const was: string | null = caller; now = k; turn(); s.board({ big: `Welle ${k + 1} von ${total}`, small: `${shouts()} ruft` }); if (k === Math.ceil(rounds / 2)) yield* s.say('k603'); if (caller !== was) yield* s.say(!caller ? 'k646' : k === 1 ? 'k632' : k % 2 ? 'k634' : 'k633'); if (caller && lost && quietly) { quietly = false; yield* s.say('k611'); } yield* next(k); }
    const ok = yield* wave(k), dry = ok ? undefined : s.ids.find(id => night.has(id, 'oilskin')); near = null; flash.clear(); tags();
    if (dry !== undefined && night.use(dry, 'oilskin')) { of(dry).score += 2; show(dry, { text: 'Ölmantel!', tone: 'good' }, 4); holds(); yield .5; yield* s.say('k635'); } else if (ok) { holds(); yield 1.2; } else yield* breaks();
  }
  // The huge wave: nobody shouts any more. Everybody holds on, and nobody may let go.
  now = rounds; caller = null; slots = []; steps = []; flash.clear(); s.tags(null); s.board({ big: 'Die Riesenwelle', small: s.active.length > 1 ? 'Alle festhalten!' : 'Festhalten!' }); s.mood('all', 'fear');
  { const says = s.start(s.active.length > 1 ? 'k604' : 'k605'), dir = s.random() < .5 ? 1 as const : -1 as const, crowd = () => humans().length ? humans() : s.active; t = 0; near = { near: 0, dir, huge: true }; let hold = '-';
    yield* s.action({
      seconds: says + HUGE, clock: false, live, panel: id => ({ kind: 'deck', key: 'hold', role: 'hold', tools: [], n: 0, ok: true, tell: '', water: Math.round(water * 20) / 20, title: 'Die Riesenwelle!', small: of(id).holds ? 'Nicht loslassen!' : 'Drück auf den Knopf und bleib drauf!' }),
      onAct: (id, v) => { const on = (v as { hold?: unknown } | null)?.hold; if (typeof on === 'boolean' && on !== of(id).holds) { of(id).holds = on; s.news = true; } },
      onTick: dt => { t += dt; const over = t > says; near = { near: over ? 1 : t / says * .85, dir, huge: true }; lean = over ? dir : 0; for (const m of s.active) { const h = of(m.id); if (auto(m)) h.holds = t > says - 1; if (over && h.holds) h.held += dt; } const seen = s.active.filter(m => of(m.id).holds).map(m => m.id).join(); if (seen !== hold) { hold = seen; s.tags(Object.fromEntries(s.active.map((m): [string, Tag] => [m.id, of(m.id).holds ? short('Hält!', 'good', 'grip') : short('Festhalten!', 'bad', 'grip')]))); } },
    });
    lean = 0; near = null; const L = crowd(), firm = (m: Mate) => of(m.id).held >= HUGE * HELD; for (const m of s.active) if (firm(m)) of(m.id).score += 1.5; s.tags(Object.fromEntries(s.active.map((m): [string, Tag] => [m.id, firm(m) ? short('Hält!', 'good', 'grip') : short('Umgefallen!', 'bad', 'grip')]))); s.panel = watch;
    if (L.filter(firm).length >= L.length * NEEDED) { holds(); yield 1; yield* s.say('k606'); } else yield* breaks(); }
  s.tags(null);

  const success: Success = lost <= 1 ? 'done' : lost <= total / 2 ? 'close' : 'failed'; night.choices.storm = success; const right = [...hands.values()].reduce((n, h) => n + h.right, 0), gone = cargo.slice(0, lost).map(i => CARGO[i]!);
  s.play('calm', { success, lost }); s.board({ across: 2, slips: [{ text: `${passed} von ${total} Wellen überstanden`, tone: success === 'failed' ? 'bad' : 'good' }, { text: right === 1 ? '1 richtiger Griff' : `${right} richtige Griffe`, tone: 'good' }, { text: slips ? `${slips}-mal danebengegriffen` : 'Nie danebengegriffen', tone: slips ? 'bad' : 'good' }, { text: gone.length ? 'Über Bord' : 'Nichts über Bord', small: gone.join(', ') || undefined, tone: gone.length ? 'bad' : 'good' }] });
  s.mood('all', success === 'failed' ? 'relief' : 'joy'); yield .6; yield* s.call(`${passed} von ${total} Wellen überstanden! ${right === 1 ? 'Ein richtiger Griff' : `${right} richtige Griffe`}, und ${slips === 1 ? 'nur einmal' : slips ? `${slips} Mal` : 'nie'} danebengegriffen.`, 'krakeel', 2.2); yield* s.say(success === 'done' ? 'k612' : success === 'close' ? 'k613' : 'k614'); s.board(null);
  const crew = s.crew.filter(m => real(m.id)); s.start('k615'); yield* s.praise(together(crew.map(m => ({ id: m.id, score: .5 + of(m.id).score })), WEIGHT.middle, success), 5);
  if (crew.length > 1) { night.medal('storm', 'Sturmbezwinger', 'hat im Sturm am schnellsten zugepackt', crew.flatMap(m => { const h = of(m.id); return h.right ? [[m.id, -h.time / h.right] as const] : []; })); night.medal('storm', 'Ballast', 'hat im Sturm am häufigsten danebengegriffen', crew.map(m => [m.id, of(m.id).wrong] as const), 0); }
  if (lost) night.remember('Was ist im Sturm zuerst über Bord gegangen?', CARGO[cargo[0]!]!, ['Der Anker', ...CARGO]); if (first && crew.length > 2) night.remember('Wer hat im Sturm zuerst gerufen?', s.name(first), crew.map(m => s.name(m.id)));
  yield* port(s);
}
/** There is a harbour in front, but it belongs to the navy. */
function* port(s: Show): Script {
  s.play('port'); s.mood('all', 'calm'); yield 1; yield* s.say('k616');
  yield* s.leave();
}
const r3 = (n: number): number => Math.round(n * 1000) / 1000;
