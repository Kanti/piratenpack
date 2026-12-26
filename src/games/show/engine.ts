// The director of a chapter. A chapter is a script: a function that goes from one thing to the next, and says how long each one takes.
// So everybody finishes the sentence before the next thing happens. The script never waits for real time, thus a test can run a whole evening in a moment.
import { CRY } from '../../shared/keepsake.ts';
import type { Mood } from '../reef-slalom/mood.ts';
import type { PlayerInfo } from '../../shared/protocol.ts';
import { CLOSES, type Board, type GameId, type Note, type Option, type Paid, type Panel, type Reaction, type ShowState, type Tag, type Who } from '../../shared/show.ts';
import { ANSWERS } from './lines.ts';
import type { Night } from './night.ts';
import { answerOf } from './bots.ts';

/** A script waits for some seconds, or until something is true. */
export type Step = number | (() => boolean);
export type Script<T = void> = Generator<Step, T, void>;
export type Chapter = (s: Show) => Script;
/** Somebody in the crew. here: the phone is connected, or it is a practice pirate */
export interface Mate { id: string; name: string; color: number; bot: boolean; here: boolean; /** a phone that only the server plays */ test?: boolean }

export interface Ask<T> {
  /** Who gets the question. Without it: everybody */
  who?: (m: Mate) => boolean;
  /** What the phone shows. answer: what this player has said so far */
  panel: (id: string, answer: T | undefined) => Panel;
  /** Checks what comes from a phone. undefined: it is no answer */
  read: (v: unknown, id: string) => T | undefined;
  seconds: number;
  /** What everybody else sees */
  others?: (id: string) => Panel | null;
  /** What a practice pirate says. Without it, it takes something from its panel. */
  bot?: (id: string) => T;
  /** It does not end before this time, also when all have answered. */
  least?: number;
  /** The stage shows these texts. On a server with a voice, Krakeel reads them aloud in the meantime. after: seconds until he begins. A sentence that has begun always comes to its end. */
  reads?: { after?: number; texts: readonly string[] };
  /** When all have answered, it waits so many seconds more. Who changes the answer in that time starts it again. */
  settle?: number;
  /** The first answer counts. */
  once?: boolean;
  onAnswer?: (id: string, v: T) => void;
}

const WHO: Record<string, Who> = { k: 'krakeel', b: 'berta', t: 'trader', e: 'ironTooth', m: 'master', a: 'aunt', o: 'oracle', g: 'ghost', p: 'guest' };
/** The first letter of a line tells who speaks it. */
export const speakerOf = (line: string): Who => WHO[line[0]!] ?? 'krakeel';
/** A line without a recording is as long as its text. */
export const callSeconds = (text: string): number => 1.6 + text.length * .055;
/** Seconds without a phone until Krakeel sees that somebody sleeps, and until it is worth a good morning */
const NAP = 9, LONG_NAP = 25;
/** After each sentence there is a short breath. */
const BREATH = .35;
/** So many seconds between two answers to the crew, so that the story goes on */
const CALM = 45;
/** So many seconds the crew can talk about a decision. When all have chosen, there is a short time to think again. */
export const DEBATE = 50, SETTLES = 3.5;
/** The server speaks a sentence with a name when it is made. When that takes longer than this, only the text shows. */
const LATE = 2.5;
/** The length of a sentence that the server speaks itself. null: it is not ready yet. undefined: nobody can speak it. The first question also orders the sentence. */
export type Aloud = (who: Who, text: string) => number | null | undefined;

export class Show {
  clock = 0; finished = false;
  /** Something changed that TV or phones must know. */
  news = true;
  private run: Script; private wakes = 0; private until: (() => boolean) | null = null; private count = 0; private pays = 0;
  private state: ShowState;
  /** What this player can do now. A chapter sets it, or ask does it. */
  panel: (id: string) => Panel | null = () => null;
  onAct: (id: string, key: string, v: unknown) => void = () => { };
  /** Runs in each step, for games in real time. */
  onTick: ((dt: number) => void) | null = null;
  /** Fast values for the TV, many times in a second */
  live: (() => unknown) | null = null;
  crew: readonly Mate[] = [];

  constructor(game: GameId, chapter: Chapter, readonly night: Night, crew: readonly Mate[], readonly random: () => number = Math.random, private seconds: (line: string) => number = () => 2, private text: (line: string) => string = l => l, private aloud: Aloud = () => undefined) {
    this.crew = crew; this.state = { game, beat: '', at: 0, say: null, board: null, tags: {}, time: null, waiting: [], paid: null, cry: null, captain: night.captain, patched: night.patched, moods: {}, guests: [], closes: null, next: null, needs: [], data: {} }; this.run = chapter(this); if (!night.aboard.size) night.welcome(crew);
  }

  // ---------------------------------------------------------------- The clock
  update(dt: number, crew: readonly Mate[]): void {
    this.crew = this.state.guests.length ? [...crew, ...this.guestMates] : crew; this.clock += dt; this.night.meet(crew); this.watch(dt, crew); this.onTick?.(dt);
    // More than one step can be due. The limit is only there for a script that never waits.
    for (let i = 0; i < 200 && !this.finished; i++) {
      if (this.until) { if (!this.until()) return; } else if (this.clock < this.wakes) return;
      const from = this.until ? this.clock : Math.max(this.wakes, this.clock - .1), q = this.run.next(); if (q.done) { this.finished = true; this.news = true; return; }
      if (typeof q.value === 'number') { this.until = null; this.wakes = from + q.value; } else { this.until = q.value; }
    }
  }
  act(id: string, key: unknown, v: unknown): void { if (typeof key === 'string' && this.crew.some(m => m.id === id)) this.onAct(id, key, v); }
  view(): ShowState { return this.state; }

  // ---------------------------------------------------------------- What the TV shows
  get beat(): string { return this.state.beat; } get at(): number { return this.state.at; }
  /** The next thing happens. more: new values in data */
  play(beat: string, more?: Record<string, unknown>): void { this.state = { ...this.state, beat, at: this.clock, ...(more && { data: { ...this.state.data, ...more } }) }; this.news = true; }
  /** A chapter that takes some questions from a long list chooses them when it is made, before its first step. So the TV can load the voices in time. */
  needs(...lines: readonly string[]): void { this.state = { ...this.state, needs: [...this.state.needs, ...lines] }; this.news = true; }
  set(more: Record<string, unknown>): void { this.state = { ...this.state, data: { ...this.state.data, ...more } }; this.news = true; }
  board(b: Board | null): void { this.state = { ...this.state, board: b }; this.news = true; }
  tags(t: Record<string, Tag> | null): void { this.state = { ...this.state, tags: t ?? {} }; this.news = true; }
  /** The names hang above the figures as long as somebody must know who is who. */
  names(on: boolean): void { this.state = { ...this.state, names: on }; this.news = true; }
  time(seconds: number | null): void { this.state = { ...this.state, time: seconds === null ? null : { from: this.clock, to: this.clock + seconds } }; this.news = true; }
  mood(ids: readonly string[] | 'all', m: Mood): void { const moods = { ...this.state.moods }; for (const id of ids === 'all' ? this.crew.map(c => c.id) : ids) moods[id] = m; this.state = { ...this.state, moods }; this.news = true; }
  waiting(ids: readonly string[]): void { this.state = { ...this.state, waiting: [...ids] }; this.news = true; }
  /** The hat goes on this head, and it stays there for the evening. */
  captain(id: string): void { this.night.captain = this.night.crowned = id; this.state = { ...this.state, captain: id }; this.news = true; }

  /** The crew mends its ship with what it finds. */
  patch(): void { this.night.patched = true; this.state = { ...this.state, patched: true }; this.news = true; }

  /** The end of the chapter: the picture closes, and behind it the stage changes. */
  *leave(): Script { this.state = { ...this.state, closes: this.clock, board: null, tags: {} }; this.news = true; yield CLOSES + .15; }

  // ---------------------------------------------------------------- What the figures remember
  /** The TV tells that this decision counts later. */
  note(text: string, tone: Note['tone'] = 'gold'): void { this.state = { ...this.state, note: { n: ++this.notes, at: this.clock, text, tone } }; this.news = true; }
  private notes = 0;
  /** Krakeel trusts the crew more, or less. */
  trust(n: number): void { this.night.trust += n; this.note(n > 0 ? 'Krakeel vertraut euch mehr.' : 'Krakeel merkt sich das.', n > 0 ? 'good' : 'bad'); }
  /** The crew has found a clue. */
  clue(id: string): void { if (!this.night.clues.has(id)) { this.night.clues.add(id); this.note('Neue Spur: die Nacht vor der Insel', 'gold'); this.traced = !this.night.answered.has('k1608'); } }
  private traced = false;
  /** Krakeel does not like the first clue at all. He says so after the next sentence, or now. */
  *doubt(): Script { if (this.traced) { this.traced = false; this.night.answered.add('k1608'); yield this.start('k1608'); } }
  /** Each secret goes to another player, so that all have something to say. One or two players get all of them. */
  secrets(...L: readonly string[]): (id: string) => string | undefined { const ids = this.mix(this.ids.filter(id => !id.startsWith('guest-'))), M = this.mix(L); return ids.length <= 2 ? id => M.filter((_, i) => ids[i % ids.length] === id).slice(0, 2).join(' ') || undefined : id => M[ids.indexOf(id)]; }

  // ---------------------------------------------------------------- Photos
  /** Photos of this chapter, and the ones that the TV does not have yet. They are too large for the state. */
  readonly pictures = new Map<string, string>(); fresh: string[] = [];
  picture(key: string, url: string): void { this.pictures.set(key, url); this.fresh.push(key); this.news = true; }

  // ---------------------------------------------------------------- Speaking
  /** One sentence. The script goes on when it is over. */
  *say(...lines: string[]): Script { for (const line of lines) { this.start(line); yield this.seconds(line) + BREATH; yield* this.doubt(); yield* this.answer(); yield* this.greet(); } }
  /** Starts a sentence, and the script goes on at once. The answer is how long it takes. */
  start(line: string): number { this.speak(speakerOf(line), line, this.text(line)); return this.seconds(line) + BREATH; }
  /** Somebody in the crew cheers, boos or throws something. who: for this figure. The TV says it, because it knows who is in the picture. */
  react(id: string, what: Reaction, who: Who): void { this.thrown.set(`${who} ${what}`, { id, at: this.clock }); }
  private thrown = new Map<string, { id: string; at: number }>(); private answered = -CALM;
  /** Sometimes one of them answers, when the sentence is over. */
  private *answer(): Script {
    if (this.thrown.size && this.clock - this.answered > CALM) for (const what of ['tomato', 'boo', 'cheer', 'rum'] as const) for (const [who, A] of Object.entries(ANSWERS)) {
      const T = this.thrown.get(`${who} ${what}`), line = A[what]; if (!T || !line || T.at < this.state.say!.at || this.night.answered.has(line)) continue;
      this.night.answered.add(line); this.answered = this.clock; this.thrown.clear(); yield this.start(line); if (line === 'e1601') yield* this.call(`Das war ${this.name(T.id)}!`); return;
    }
  }
  /** Who was away for a long time, and is here again */
  private woke = new Set<string>();
  private watch(dt: number, crew: readonly Mate[]): void { const { aboard } = this.night; for (const m of crew) { const away = aboard.get(m.id); if (away === undefined) continue; if (!m.here) aboard.set(m.id, away + dt); else if (away) { if (away > LONG_NAP) this.woke.add(m.id); aboard.set(m.id, 0); } } }
  /** Somebody is new on board, sleeps, or is awake again. Krakeel tells it between two sentences. */
  private *greet(): Script {
    if (this.state.time) return;   // A clock for the players runs. That can wait.
    const { night } = this, real = this.crew.filter(m => !m.id.startsWith('guest-')), fresh = real.filter(m => m.here && !night.aboard.has(m.id)), woke = real.filter(m => m.here && this.woke.has(m.id)), L = fresh.length ? fresh : woke; night.welcome(fresh);
    if (L.length) { if (!fresh.length) this.woke.clear(); const before = this.state.moods, ids = L.map(m => m.id), names = ids.length > 2 ? 'ihr Halunken' : ids.map(id => this.name(id)).join(' und '); this.mood(ids, 'joy'); yield this.start(fresh.length ? 'k1605' : 'k1607'); yield* this.call(fresh.length ? `Willkommen an Bord, ${names}!` : `Guten Morgen, ${names}!`); for (const id of ids) this.mood([id], before[id] ?? 'calm'); return; }
    if (!night.answered.has('k1606') && real.some(m => m.here) && real.some(m => (night.aboard.get(m.id) ?? 0) > NAP)) { night.answered.add('k1606'); yield this.start('k1606'); }
  }
  /** A sentence with a name or a number in it. It has no recording. Only a server with a voice speaks it (PARTYBOX_VOICE=on). shown: The stage shows this already. So without a voice nothing more appears, and the crew gets so many seconds to read. */
  *call(text: string, who: Who = 'krakeel', shown?: number): Script {
    let s = this.aloud(who, text); if (s === null) { const from = this.clock; yield () => (s = this.aloud(who, text)) !== null || this.clock - from > LATE; }
    yield this.hail(text, who, shown);
  }
  /** Starts such a sentence, and the script goes on at once. The answer is how long it takes. */
  hail(text: string, who: Who = 'krakeel', shown?: number): number { const s = this.aloud(who, text); if (s === undefined && shown !== undefined) return shown; this.speak(who, null, text); return (typeof s === 'number' ? s + .25 : callSeconds(text)) + BREATH; }
  /** This sentence comes in some seconds. So the server can make it now, and nobody waits. */
  soon(text: string, who: Who = 'krakeel'): void { this.aloud(who, text); }
  private speak(who: Who, line: string | null, text: string): void { this.state = { ...this.state, say: { n: ++this.count, at: this.clock, who, line, text } }; this.news = true; }

  // ---------------------------------------------------------------- The crew
  get ids(): string[] { return this.crew.map(m => m.id); }
  /** Everybody who can play now. When nobody is connected, all count. */
  get active(): Mate[] { const L = this.crew.filter(m => m.here); return L.length ? L : [...this.crew]; }
  name(id: string | null | undefined): string { return this.crew.find(m => m.id === id)?.name ?? this.night.names.get(id ?? '') ?? 'Jemand'; }
  one<T>(L: readonly T[]): T { return L[Math.floor(this.random() * L.length)]!; }
  mix<T>(L: readonly T[]): T[] { const M = [...L]; for (let i = M.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [M[i], M[j]] = [M[j]!, M[i]!]; } return M; }
  /** Fills up the crew with sailors of the server, so that a game works that needs more people. They get no fame and no gold. */
  invite(least: number): void {
    const n = least - this.crew.length; if (n <= 0) return; const used = new Set(this.crew.map(m => m.color)), names = GUESTS.filter(q => !this.crew.some(m => m.name === q));
    this.state = { ...this.state, guests: Array.from({ length: n }, (_, i): PlayerInfo => { const color = [6, 5, 7, 3, 8, 2, 9, 4, 1, 0].find(c => !used.has(c)) ?? i; used.add(color); return { id: `guest-${i}`, name: names[i]!, color, outfit: '', dressed: true, here: true, bot: true, test: false, ms: null, ms95: null, parts: null, load: null }; }) };
    this.crew = [...this.crew, ...this.guestMates]; this.news = true;
  }
  /** The sailors go again. */
  dismiss(): void { if (!this.state.guests.length) return; this.state = { ...this.state, guests: [] }; this.crew = this.crew.filter(m => !m.id.startsWith('guest-')); this.news = true; }
  private get guestMates(): Mate[] { return this.state.guests.map(g => ({ id: g.id, name: g.name, color: g.color, bot: true, here: true })); }

  // ---------------------------------------------------------------- Questions
  /** Shows a panel on the phones and collects the answers. It ends when all have answered, or when the time is over. */
  *ask<T>(q: Ask<T>): Script<Map<string, T>> {
    const answers = new Map<string, T>(), plans = new Map<string, number>(), start = this.clock; let changed = start; const asked = (m: Mate) => q.who?.(m) ?? true, open = () => this.active.filter(m => asked(m) && !answers.has(m.id)).map(m => m.id);
    const before = this.panel, left = () => Math.max(0, start + q.seconds - this.clock), news = () => this.waiting(open()), take = (id: string, v: T) => { if (answers.get(id) !== v) changed = this.clock; answers.set(id, v); q.onAnswer?.(id, v); news(); };
    this.panel = id => { const m = this.crew.find(c => c.id === id); return m && asked(m) ? { left: left(), long: q.seconds, ...q.panel(id, answers.get(id)) } : q.others?.(id) ?? before(id); };
    this.onAct = (id, key, v) => { const m = this.crew.find(c => c.id === id); if (!m || !asked(m) || (q.once && answers.has(id)) || q.panel(id, answers.get(id)).key !== key) return; const a = q.read(v, id); if (a !== undefined) take(id, a); };
    this.time(q.seconds); news();
    const texts = [...q.reads?.texts ?? []]; for (const text of texts) this.soon(text); let free = start + (q.reads?.after ?? 0), wanted: number | null = null;
    const reading = (): boolean => {
      if (this.clock < free) return true; const text = texts[0]; if (text === undefined || this.clock - start >= q.seconds) return false;
      const s = this.aloud('krakeel', text); if (s === undefined) { texts.shift(); return texts.length > 0; }
      wanted ??= this.clock; if (s === null && this.clock - wanted <= LATE) return true; texts.shift(); wanted = null; free = this.clock + this.hail(text); return true;
    };
    yield () => {
      for (const m of this.crew) if (m.bot && asked(m) && !answers.has(m.id)) { let p = plans.get(m.id); if (p === undefined) plans.set(m.id, p = Math.min(q.seconds * .8, 1.5 + this.random() * Math.min(9, q.seconds * .55))); if (this.clock - start >= p) { const v = q.bot ? q.bot(m.id) : q.read(answerOf(q.panel(m.id, undefined), this.random), m.id); if (v !== undefined) take(m.id, v); else plans.set(m.id, p + 1); } }
      if (reading()) return false; return this.clock - start >= q.seconds || (this.clock - start >= (q.least ?? .5) && this.clock - changed >= (q.settle ?? 0) && !open().length);
    };
    yield .5; this.time(null); this.onAct = () => { }; this.panel = before; this.waiting([]); return answers;
  }
  /** Who has voted for what in the last decision */
  votes: ReadonlyMap<string, number> = new Map();
  /** The crew decides by majority, without the sailors who only help. When all are equal, the captain decides, or else luck. */
  *decide(key: string, title: string, options: readonly Option[], more: { /** the recording that asks the question and tells the options */ says: string; /** a secret for this one */ hint?: (id: string) => string | undefined; bot?: (id: string) => number }): Script<number> {
    const show = (A: Map<string, number>, won?: number) => this.board({ big: title, slips: options.map((o, i) => ({ text: o.text, small: o.small, icon: o.icon, by: [...A].filter(([, v]) => v === i).map(([id]) => id), tone: won === undefined ? undefined : won === i ? 'gold' : 'dim' })), across: options.length });
    const A = new Map<string, number>(); show(A); const long = this.start(more.says);
    const answers = yield* this.ask<number>({ seconds: DEBATE, least: Math.max(2, long), settle: SETTLES, who: m => !m.id.startsWith('guest-'), panel: (id, a) => ({ kind: 'choice', key, title, small: 'Redet darüber! Ihr habt Zeit.', options, chosen: a === undefined ? [] : [a], hint: more.hint?.(id) }), bot: more.bot, read: v => typeof v === 'number' && options[v] ? v : undefined, onAnswer: (id, v) => { A.set(id, v); show(A); } }); this.votes = answers;
    const n = options.map((_, i) => [...answers.values()].filter(v => v === i).length), most = Math.max(...n), best = n.flatMap((q, i) => q === most ? [i] : []), boss = answers.get(this.night.captain ?? ''), won = best.length === 1 ? best[0]! : boss !== undefined && best.includes(boss) ? boss : this.one(best);
    show(answers, won); yield 1.5; this.board(null); return won;
  }

  // ---------------------------------------------------------------- Games in real time
  /** Runs a game in real time, until the time is over or done says so. The phones send something again and again. live: what the TV gets many times in a second */
  *action(q: { seconds: number; panel: (id: string) => Panel; onAct: (id: string, v: unknown) => void; onTick: (dt: number, left: number) => void; live?: () => unknown; done?: () => boolean; clock?: boolean }): Script {
    const start = this.clock, before = this.panel, left = () => Math.max(0, start + q.seconds - this.clock), fuse = q.clock !== false; this.panel = id => ({ ...(fuse && { left: left(), long: q.seconds }), ...q.panel(id) });
    this.onAct = (id, key, v) => { if (this.panel(id)?.key === key) q.onAct(id, v); }; this.onTick = dt => q.onTick(dt, left()); if (q.live) this.live = q.live; this.time(q.seconds); this.news = true;
    yield () => left() <= 0 || !!q.done?.(); this.time(null); this.onAct = () => { }; this.onTick = null; this.panel = before; this.news = true;
  }

  // ---------------------------------------------------------------- Fame and gold
  /** Fame for what the players have done. It decides the evening. The TV shows how much each one gets. */
  *praise(list: ReadonlyMap<string, number>, wait = 2.8, cheer = true): Script { yield* this.give('fame', list, wait, cheer); }
  /** Gold, only for real loot. It flies into the pockets. */
  *pay(list: ReadonlyMap<string, number>, wait = 2.8): Script { yield* this.give('gold', list, wait); }
  private *give(kind: Paid['kind'], list: ReadonlyMap<string, number>, wait: number, cheer = true): Script {
    const to = kind === 'fame' ? this.night.fame : this.night.purse, all = [...list].filter(([id, n]) => !id.startsWith('guest-') && Math.round(n) !== 0).map(([id, n]) => [id, to.add(id, n)] as const);
    this.state = { ...this.state, paid: { n: ++this.pays, at: this.clock, kind, list: all } }; this.news = true; if (all.length) yield wait;
    // Who has won this alone cheers with the own cry, as soon as nobody speaks any more.
    const best = [...all].sort((a, b) => b[1] - a[1]), won = best[0]; if (cheer && won && won[1] > 0 && won[1] > (best[1]?.[1] ?? 0) && (all.length > 1 || this.ids.length < 2) && this.night.cries.has(won[0])) { this.state = { ...this.state, cry: { n: this.pays, at: this.clock, id: won[0] } }; this.news = true; yield CRY.most + CRY.pause; }
  }
}
const GUESTS = ['Der lange Olaf', 'Bootsmaat Brandt', 'Smutje Trine', 'Der stille Tim', 'Witwe Thea'];
