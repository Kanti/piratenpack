// One party: one TV, up to ten phones, its own key. Rooms know nothing about each other.
import { nextRun, prepare, runOf, type TrialState } from '../games/trial.ts';
import { isCry, isFace } from '../shared/keepsake.ts';
import { randomInt } from 'node:crypto';
import type { WebSocket } from 'ws';
import { COLORS, type Held, type ToPhone, type ToTv, type Load, type Phase, type Placing, type PlayerInfo } from '../shared/protocol.ts';
import { firstOutfit, packOutfit, readOutfit, withCaptainsHat } from '../shared/outfit.ts';
import { ReefSlalom, type ReefWorld } from '../games/reef-slalom/rules.ts';
import { Feeling, moodOf } from '../games/reef-slalom/mood.ts';
import { ALONE, CALL_EVERY, FILM_FROM, FIRST_CALL, LATEST_START, PUSH_OFF, RACE_FROM, THROUGH } from '../games/reef-slalom/timing.ts';
import { CURTAIN, CURTAIN_END, END, moodAt, spotAt } from '../games/harbor/timing.ts';
import { Shipyard, yardMood } from '../games/shipyard/rules.ts';
import { Evening, isStation } from '../games/evening.ts';
import { LENGTHS, REACTIONS, type GameId, type Length, type Panel, type Reaction, type Who } from '../shared/show.ts';
import { LINES } from '../games/words.ts';
import { Show, type Mate } from '../games/show/engine.ts';
import { ANSWERS } from '../games/show/lines.ts';
import { draw, drawnBy, launch, steer, welcome } from '../games/calls.ts';
import type { Clip, LiveVoice } from './voice/voice.ts';
import type { Drawing, ShipParts } from '../shared/drawing.ts';
import { randomKey, shortCode, type RoomKey } from './settings.ts';
import { FORMAT, copy, refill, type SavedRoom } from './saved.ts';
import { startTestPhone } from './test-phone.ts';

interface Player { id: string; device: string; name: string; color: number; outfit: string; dressed: boolean; ws: WebSocket | null; bot: boolean; test: boolean; ms: number | null; ms95: number | null; parts: PlayerInfo['parts']; load: PlayerInfo['load']; n: number; /** time when the last input came, or 0 when the TV has it */ at: number; /** so long the last input waited here, in ms */ hold: number; since: number; /** smallest and largest input in this practice, to the side and forward */ low: [number, number]; high: [number, number]; feeling: Feeling; /** for this evening, see keepsake.ts */ face: string | null; cry: string | null; /** when the last one came */ kept: number }

const TICK_MS = 1000 / 60, MAX_TEST_PHONES = 3;
/** An input does not wait for the next tick. The TV gets it at once, but not more often than this. */
const LEAST_MS = 7;
/** So much must an input change before it counts as steering. A phone in a quiet hand moves less. */
const FIRST_MOVE = .4;
/** Milliseconds between two reactions of one phone */
const REACTS = 350;
/** Milliseconds between two photos or cries of one phone */
const KEEPS = 500;
/** So long a show waits for the stage of the TV */
const LATEST_STAGE = 15;
/** After so many seconds without a phone the evening on the TV is over. */
const FORGETS = 30 * 60;
/** After a break of the crew the game goes on so many seconds after somebody has said it. */
const COUNTS = 3;
const BOT_NAMES = ['Hein Halunke', 'Rosi Klinge', 'Einauge Ede', 'Kalle Kerker'], MORE_BOTS = ['Anni Arsen', 'Piet Pleite', 'Karl Galgen', 'Hanna Haken'];

export function send(ws: WebSocket | null, m: ToPhone | ToTv): void {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(m));
}

/** Names come from unknown phones: no control characters, at most 14 visible characters. */
export function clean(name: unknown): string {
  const s = String(name ?? '').slice(0, 200).normalize('NFC').replace(/\s+/g, ' ').replace(/[\p{Cc}\p{Co}\p{Cn}\u200E\u200F\u202A-\u202E\u2066-\u2069]/gu, '').trim();
  return [...new Intl.Segmenter('de').segment(s)].slice(0, 14).map(q => q.segment).join('').trim() || 'Landratte';
}

const newYard = (): Shipyard => new Shipyard(() => randomInt(1 << 30) / (1 << 30));

export class Room {
  readonly code: string;
  readonly key: string;
  /** The few letters that a player types on the start page */
  readonly short: string;
  /** Only the TV of this party knows it. With it the party continues after a reload. */
  readonly host: string;
  /** Speed of the TV picture, for the measurements */
  picture: { fps: number; lines: number } | null = null;
  /** Runs at the end of each race. */
  onResult: (players: PlayerInfo[], ranking: Placing[]) => void = () => { };
  private testDevices = new Set<string>();
  private stopTests: (() => void)[] = [];
  tv: WebSocket | null = null;
  emptySince = Date.now();
  private players: Player[] = [];
  private game = new ReefSlalom(); private felt = 0;
  /** The crew builds its ship only once. The painted parts stay on it for the whole evening. */
  private yard = newYard(); private sentDrafts: unknown = null; private sentShip: ShipParts = this.yard.ship;
  /** Fame, gold, gear and decisions of this evening, and the show that runs now */
  private evening = new Evening('middle'); private show: Show | null = null; private shows = 0; private staged = false; private waited = 0; private sentState = new Map<string, string>();
  /** Length of a recording in seconds */
  seconds: (line: string) => number = () => 2;
  /** Speaks the sentences with names, see voice/voice.ts */
  voice: LiveVoice | null = null;
  /** The sentences of this party. null: in work. undefined: nobody can speak it. */
  private clips = new Map<string, { who: Who; text: string; clip: Clip | null | undefined }>();
  /** Orders a sentence, and tells how long it is as soon as the TV can load it. */
  private aloud = (who: Who, text: string): number | null | undefined => {
    const k = `${who} ${text}`, old = this.clips.get(k); if (old) return old.clip ? old.clip.seconds : old.clip; if (!this.voice?.works) return undefined;
    const c: { who: Who; text: string; clip: Clip | null | undefined } = { who, text, clip: null }; this.clips.set(k, c); if (this.clips.size > 60) this.clips.delete(this.clips.keys().next().value!);
    void this.voice.make(who, text).then(q => { c.clip = q ?? undefined; if (q) send(this.tv, { t: 'clip', who, text, key: q.key }); }); return null;
  };
  private phase: Phase = 'tavern';
  private time = 0;        // the clock of the chapter
  private phaseAt = 0;     // the clock when this phase started
  private ranking: Placing[] = [];
  private racing = new Set<string>();
  private timer: NodeJS.Timeout;
  private soon: NodeJS.Timeout | null = null;
  private last = performance.now();
  private crewStale = false;
  /** Something is new that must survive a restart. now: it is important, for example the next chapter. */
  onChange: (now: boolean) => void = () => { };
  /** The evening before the chapter that runs now. After a restart this chapter begins again. */
  private mark: unknown = null;
  /** The server has started again, or all phones were away. The crew meets on the ship, and with the next command its evening goes on here. alone: so many seconds nobody is there */
  private paused: 'yard' | 'evening' | null = null; private alone = 0;

  constructor(private maxPlayers: number, readonly owner = '', fixed?: RoomKey, saved?: SavedRoom | null) {
    this.code = fixed?.code ?? randomKey(4); this.key = fixed?.key ?? randomKey(); this.host = fixed?.host ?? randomKey(); this.short = fixed?.short ?? shortCode();
    if (saved) this.restore(saved);
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  // ---------------------------------------------------------------- Before and after a restart, see saved.ts
  save(): SavedRoom {
    const { phase, code, key, host, short } = this, place = this.paused ?? (phase === 'tavern' || phase === 'intro' ? 'tavern' : phase === 'yard' ? 'yard' : 'evening');
    return {
      format: FORMAT, room: { code, key, host, short }, place, time: place === 'yard' ? this.time : 0, shows: this.shows, yard: this.yard, evening: place === 'evening' && !this.paused ? { ...this.mark as object, clock: this.evening.clock } : this.evening,
      ...(this.trial && { tested: this.trial.done }), players: this.players.map(({ id, device, name, color, outfit, dressed, bot, test, face, cry }) => ({ id, device, name, color, outfit, dressed, bot, test, face, cry })),
    };
  }
  private restore(s: SavedRoom): void {
    this.players = s.players.slice(0, this.maxPlayers).map(q => ({ ...this.stranger(q.id, q.device), ...q, outfit: packOutfit(readOutfit(q.outfit) ?? firstOutfit(q.color)) })); for (const q of this.players) if (q.test) this.testDevices.add(q.device);
    this.shows = (Number(s.shows) || 0) + 1;   // The TV still knows the old number. The next show needs another one.
    if (s.format === FORMAT) { refill(this.evening, s.evening); if (!(s.evening as { night?: { fame?: unknown } } | null)?.night?.fame) this.evening.night.older(); refill(this.yard, s.yard); if (s.place === 'yard' || s.place === 'evening') { this.paused = s.place; this.time = Number(s.time) || 0; this.phase = 'lobby'; } }
    if (s.tested) { this.trial = { done: s.tested, now: null }; if (this.phase === 'lobby') { this.paused = null; this.time = 0; this.phase = 'tavern'; this.evening = this.nextEvening(); this.yard = newYard(); } }
    const { cries } = this.evening.night; cries.clear(); for (const q of this.players) if (q.cry) cries.add(q.id);
  }
  private resume(): void {
    const at = this.paused; this.paused = null; if (at === 'evening') return this.goOn(); this.yard.resume(this.time, this.mates); this.sendYard(); this.switchTo('yard'); for (const s of this.players) this.sendSheet(s);
  }

  private tick(): void { const now = performance.now(), ms = now - this.last; if (ms < LEAST_MS) return; this.last = now; this.advance(Math.min(.1, ms / 1000)); }
  /** Sends a new input to the TV now, or as soon as the last message is old enough */
  private tickSoon(): void { const wait = this.last + LEAST_MS - performance.now(); if (wait <= 0) this.tick(); else this.soon ??= setTimeout(() => { this.soon = null; this.tick(); }, Math.ceil(wait)); }

  // ---------------------------------------------------------------- TV
  tvJoins(ws: WebSocket): void {
    if (this.tv && this.tv !== ws) send(this.tv, { t: 'refused', reason: 'Die TV-Ansicht läuft jetzt in einem anderen Fenster.' });
    this.tv = ws;
    this.voice?.wake(); for (const { who, text, clip } of this.clips.values()) if (clip) send(ws, { t: 'clip', who, text, key: clip.key });
    this.crew();
    this.sentDrafts = this.sentShip = null!; this.sendYard(); this.sendKeepsakes();
    this.sendPhase(); this.staged = false; this.waited = 0; if (this.show) this.show.fresh = [...this.show.pictures.keys()]; this.sendShow(); if (this.held) this.sendHeld();
  }

  tvLeaves(ws: WebSocket): void { if (this.tv === ws) { this.tv = null; this.emptySince = Date.now(); } }

  seen(id: string, n: number, picture: number, back: number): void { const s = this.players.find(q => q.id === id), ms = (x: number) => x >= 0 && x < 10000 ? Math.round(x * 10) / 10 : 0; if (s) send(s.ws, { t: 'seen', n, server: ms(s.hold), picture: ms(picture), back: ms(back) }); }

  addBot(many = false): void {
    const name = (many ? [...BOT_NAMES, ...MORE_BOTS] : BOT_NAMES).find(q => !this.players.some(s => s.bot && s.name === q));
    if (this.waiting && this.players.length < this.maxPlayers && name) this.create(`bot-${name}`, name, null, true);
  }

  /** Starts a simulated phone. It comes in through the network like all others. */
  addTestPhone(address: string): void {
    if (!this.waiting || this.testDevices.size >= MAX_TEST_PHONES || this.players.length >= this.maxPlayers) return;
    const device = randomKey(); this.testDevices.add(device);
    this.startTest(address, device, `Testhandy ${this.testDevices.size}`);
  }
  /** After a restart they come back like the real phones, as soon as the TV is there. */
  wakeTestPhones(address: string): void { if (!this.stopTests.length) for (const s of this.players) if (s.test && !s.ws) this.startTest(address, s.device, s.name); }
  private startTest(address: string, device: string, name: string): void {
    this.stopTests.push(startTestPhone({ address, room: this.code, key: this.key, device, name, random: () => randomInt(1 << 30) / (1 << 30), steering: id => this.phase === 'race' ? this.game.botSteering(id) : { x: Math.sin(performance.now() / 700) * .6, y: Math.sin(performance.now() / 1100) * .5 } }));
  }

  get state(): Phase { return this.phase; }
  /** Nothing runs now. The next thing is the command. */
  get waiting(): boolean { return this.phase === 'tavern' || this.phase === 'lobby'; }

  // ---------------------------------------------------------------- Phones
  /** Returns the player id, or null when the room is full. The same phone gets its old place back. */
  phoneJoins(ws: WebSocket, device: string, name: string, outfit?: string): string | null {
    const old = this.players.find(s => !s.bot && s.device === device);
    if (old) {
      if (old.ws && old.ws !== ws) { send(old.ws, { t: 'refused', reason: 'Du spielst jetzt in einem anderen Fenster weiter.' }); old.ws.close(4001); }
      old.ws = ws; old.name = clean(name); old.since = Date.now();
      this.greet(old); this.onChange(false);
      return old.id;
    }
    if (this.players.length >= this.maxPlayers) {
      const bot = this.players.findIndex(s => s.bot && !this.racing.has(s.id));
      if (bot < 0) return null;
      this.players.splice(bot, 1);
    }
    return this.create(device, clean(name), ws, false, outfit).id;
  }

  private create(device: string, name: string, ws: WebSocket | null, bot: boolean, outfit?: string): Player {
    const color = Math.max(0, COLORS.findIndex((_, i) => !this.players.some(s => s.color === i))), test = this.testDevices.has(device);
    const s: Player = { ...this.stranger(randomKey(6), device), name, color, outfit: packOutfit(readOutfit(outfit) ?? firstOutfit(color)), dressed: bot || test, ws, bot, test };
    this.players.push(s); if (this.phase === 'lobby') this.aloud('krakeel', welcome(name));
    this.greet(s); this.onChange(false);
    return s;
  }
  private stranger(id: string, device: string): Player { return { id, device, name: '', color: 0, outfit: '', dressed: false, ws: null, bot: false, test: false, ms: null, ms95: null, parts: null, load: null, n: 0, at: 0, hold: 0, since: Date.now(), low: [0, 0], high: [0, 0], feeling: new Feeling(), face: null, cry: null, kept: 0 }; }

  private welcome(s: Player): void { send(s.ws, { t: 'welcome', id: s.id, color: s.color, name: s.name, outfit: s.outfit, dressed: s.dressed }); }
  private greet(s: Player): void {
    this.sentState.delete(s.id);
    this.welcome(s); s.feeling = new Feeling();
    this.crew();
    if (this.phase === 'practice') this.sendPhase();
    this.sendStates();
    this.sendSheet(s);   // after the state, because the phone must know the round first
  }
  private sendSheet(s: Player): void { if (this.phase === 'yard' && this.yard.step === 'draw') send(s.ws, { t: 'sheet', round: this.yard.round, strokes: this.yard.drawing(s.id) }); }

  phoneLeaves(id: string, ws: WebSocket): void {
    const s = this.players.find(q => q.id === id);
    if (!s || s.ws !== ws) return;
    s.ws = null; s.since = Date.now(); s.ms = s.ms95 = s.parts = s.load = null;
    this.game.input(id, 0, 0);
    this.crew();
    if (this.phase === 'practice') this.sendPhase();   // The race does not wait for this phone any more.
    this.sendStates();
  }

  /** A player chooses clothes. done: the figure is ready. While the boats are in the water nobody changes it, except in a break. */
  dress(id: string, outfit: unknown, done: boolean): void {
    const s = this.players.find(q => q.id === id), o = readOutfit(outfit); if (!s || !o || (!this.held && (this.phase === 'practice' || this.phase === 'race' || this.phase === 'ending'))) return;
    s.outfit = packOutfit(o); s.dressed = done; this.crewStale = true; this.onChange(false);
  }

  /** A new name on the own poster. The phone gets back what is left of it. */
  rename(id: string, name: unknown): void {
    const s = this.players.find(q => q.id === id); if (!s || typeof name !== 'string' || !name.trim()) return; const to = clean(name);
    if (to !== s.name) { const own = this.held?.by === s.name; s.name = to; this.crewStale = true; this.onChange(false); if (own) { this.held = { ...this.held!, by: to }; this.sendHeld(); } else this.sendStates(); } this.welcome(s);
  }

  /** A photo for the poster, or an own cry. Nothing of it goes into a log. The file of the party has it only until the evening ends. */
  keep(id: string, what: unknown, data: unknown): void {
    const s = this.players.find(q => q.id === id), now = Date.now(); if (!s || (what !== 'face' && what !== 'cry') || !(data === null || (what === 'face' ? isFace(data) : isCry(data))) || (data && now - s.kept < KEEPS)) return; if (data) s.kept = now;
    const kept = s[what] = data as string | null; send(this.tv, { t: 'keep', id, what, data: kept, fresh: !this.held }); if (what === 'cry') { const { cries } = this.evening.night; if (data) cries.add(id); else cries.delete(id); this.sendStates(); } this.onChange(!data);
  }
  private sendKeepsakes(): void { for (const s of this.players) for (const what of ['face', 'cry'] as const) if (s[what]) send(this.tv, { t: 'keep', id: s.id, what, data: s[what], fresh: false }); }
  /** After the evening all photos and cries are gone. */
  private forgetKeepsakes(): void { for (const s of this.players) for (const what of ['face', 'cry'] as const) if (s[what]) { s[what] = null; send(this.tv, { t: 'keep', id: s.id, what, data: null, fresh: false }); } }

  steer(id: string, n: number, x: number, y: number): void {
    const s = this.players.find(q => q.id === id);
    if (!s || !Number.isSafeInteger(n) || !Number.isFinite(x) || !Number.isFinite(y)) return;
    s.n = n; s.at = performance.now();
    this.game.input(id, x, y);
    this.tickSoon();
    if (this.phase !== 'practice') return;
    const waited = this.waitsFor(s); s.low = [Math.min(s.low[0], x), Math.min(s.low[1], y)]; s.high = [Math.max(s.high[0], x), Math.max(s.high[1], y)];
    if (waited && !this.waitsFor(s)) { this.sendPhase(); this.sendStates(); }
  }

  latency(id: string, m: { ms: number; ms95: number; server: number; picture: number }): void {
    const s = this.players.find(q => q.id === id), L = [m.ms, m.ms95, m.server, m.picture].map(Number);
    if (!s || !L.every(x => x >= 0 && x < 10000)) return;
    const [ms, ms95, server, picture] = L.map(Math.round) as [number, number, number, number];
    s.ms = ms; s.ms95 = ms95; s.parts = { server, picture }; this.crewStale = true;
  }

  load(id: string, m: Load): void {
    const s = this.players.find(q => q.id === id), L = [m.fps, m.js, m.busy, m.worst, m.lines].map(x => Number(x ?? 0));
    if (!s || !L.every(x => x >= 0 && x < 10000)) return;
    s.load = { fps: Math.round(L[0]!), js: Math.round(L[1]! * 10) / 10, busy: Math.round(L[2]! * 10) / 10, worst: Math.round(L[3]!), lines: Math.round(L[4]!) }; this.crewStale = true;
  }

  private get leader(): Player | undefined { return this.players.find(s => !s.bot && !s.test && s.ws); }

  /** The TV can give the command, and the player who enlisted first. In the tavern it starts the intro, on the ship the next race. */
  go(id: string | null, from?: unknown): void {
    if (!this.waiting || !this.commands(id) || !this.ready.length) return; if (this.paused) return this.resume(); if (id === null && isStation(from)) { this.evening.jump(from); return this.goOn(); }
    if (this.trial) return this.try(this.nextTest); this.time = 0; this.switchTo('intro');
  }
  // ---------------------------------------------------------------- The test mode, see src/games/trial.ts
  private trial: TrialState | null = null;
  /** true: the TV shows the list of all games. false: a normal evening again. A name: this run begins. */
  try(run: unknown): void {
    if (!this.waiting) return; if (typeof run === 'boolean') { if (run === !!this.trial) return; this.trial = run ? { done: [], now: null } : null; return this.fresh(); }
    const R = runOf(run), who = this.leader ?? this.ready[0]; if (!this.trial || !R) return; this.fill(R.run.bots ?? 3); const { ready } = this; if (!ready.length) return;
    this.trial = { ...this.trial, now: run as string }; const { night } = this.evening, ids = ready.map(s => s.id), first = who?.id ?? ids[0]!; this.time = 0; if (R.game === 'intro') return this.switchTo('intro'); night.meet(this.mates);
    if (R.game === 'yard') { this.yard.begin(0, this.mates, this.evening.rounds('yard')); this.sendYard(); return this.switchTo('yard'); } prepare(night, R.run, ids, first, R.game); this.evening.jump(R.game); this.goOn();
  }
  /** So many practice pirates come along. */
  private fill(many: number): void { const L = this.players.filter(s => s.bot); for (const s of L.slice(many)) this.players.splice(this.players.indexOf(s), 1); for (let k = L.length; k < many; k++) this.addBot(true); this.crewStale = true; }
  /** The run is over, and the list comes again. */
  private tested(done: boolean): void { const { now, done: D } = this.trial!; this.trial = { done: done && now && !D.includes(now) ? [...D, now] : D, now: null }; this.tried = now; this.held = null; this.sendHeld(); this.racing.clear(); this.ranking = []; this.game = new ReefSlalom(); this.show = null; this.fresh(); }
  /** The run before this one */
  private tried: string | null = null;
  private get nextTest(): string | null { return this.trial && nextRun(this.trial, this.tried); }
  /** Goes on until a player has something new to do. The TV sees only the end of it. */
  forward(): void {
    if (!this.trial || this.held) return; if (this.phase === 'film') { this.time = Math.max(this.time, PUSH_OFF); return this.sendPhase(); } const s = this.show; if (this.phase !== 'show' || !s || !this.staged) return;
    const sees = () => this.ready.filter(q => !q.bot).map(q => { const p = s.panel(q.id); return !p || p.kind === 'look' ? '' : `${p.kind} ${p.key}`; }).join(), from = sees(); let now = from;
    for (let k = 0; k < 9000 && !s.finished && (now === from || !now.replaceAll(',', '')); k++) { this.time += 1 / 50; s.update(1 / 50, this.mates); now = sees(); } if (s.finished) this.goOn(); else this.sendShow();
  }

  private nextEvening(): Evening { const e = new Evening(this.length); e.charts = this.evening?.charts ?? false; return e; }
  private get length(): Length { return this.evening.length ?? 'middle'; }
  /** How long the crew wants to play. Who gives the command chooses it in the tavern. */
  plan(id: string | null, length: unknown): void { if (this.phase === 'tavern' && this.commands(id) && LENGTHS.includes(length as Length) && length !== this.evening.length) { this.evening.length = length as Length; this.sendPhase(); this.sendStates(); this.onChange(false); } }
  /** With or without the chart between the stations. Only the TV can choose it, before the evening starts. */
  chart(on: unknown): void { if (this.phase === 'tavern' && this.evening.charts !== (on === true)) { this.evening.charts = on === true; this.sendPhase(); this.onChange(false); } }
  /** Ends the intro. The clouds close at once. Only the TV can also end the shipyard. */
  skip(id: string | null): void {
    if (this.trial?.now && !this.waiting && this.commands(id)) return this.tested(false); if (this.held) return;
    if (this.phase === 'intro' && this.commands(id) && this.time < CURTAIN) { this.time = CURTAIN; this.sendPhase(); this.sendStates(); }
    if (this.phase === 'yard' && id === null && this.yard.leave()) this.yardNews();
    if (this.phase === 'show' && id === null) this.goOn();
  }
  private held: Held | null = null;
  /** Everybody can stop the game, and everybody can let it go on. Nothing moves then, and no time runs. Before it goes on, there are some seconds to pick up the phone again. */
  halt(id: string | null, on: unknown): void {
    const stands = !!this.held && this.held.back === null, by = id === null ? '' : this.players.find(s => s.id === id)?.name; if (this.waiting || typeof on !== 'boolean' || by === undefined || on === stands || (!on && !this.held)) return;
    this.held = { by, back: on ? null : COUNTS }; this.sendHeld();
  }
  private sendHeld(): void { send(this.tv, { t: 'hold', held: this.held, clock: this.time }); this.sentState.clear(); this.sendStates(); }
  private commands(id: string | null): boolean { return id === null || this.leader?.id === id; }
  private get ready(): Player[] { return this.players.filter(s => s.bot || s.ws); }
  /** One player alone is enough. Practice boats come only when somebody asks for them. */
  private castOff(): void {
    const drivers = this.ready.map(s => s.id), { night } = this.evening; night.meet(this.mates); this.racing = new Set(drivers); this.game.start(drivers, randomInt(1 << 30), new Set(drivers.filter(id => night.use(id, 'rum')))); this.ranking = [];
    this.time = FILM_FROM; this.switchTo('film');
  }

  // ---------------------------------------------------------------- One chapter after the other
  private goOn(): void {
    if (this.trial?.now && (this.show?.finished || this.phase === 'yard' || this.phase === 'ending')) return this.tested(true);
    this.show = null; if (!this.ready.length) { this.paused = 'evening'; this.time = this.alone = 0; return this.switchTo('lobby'); }   // All phones are asleep. The evening waits for them.
    this.remember(); const next = this.evening.next(); if (next === 'reef') return this.castOff(); if (!next) return this.startAgain(); this.begin(next);
  }
  private remember(): void { this.mark = copy(this.evening); }
  /** A new evening for the same crew: an old ship without paint, an empty purse, and no captain */
  private startAgain(): void { this.forgetKeepsakes(); this.fresh(); }
  private fresh(): void { this.paused = null; this.time = 0; this.evening = this.nextEvening(); this.yard = newYard(); const { cries } = this.evening.night; for (const s of this.players) if (s.cry) cries.add(s.id); this.sendYard(); this.crewStale = true; this.switchTo('tavern'); }
  private begin(game: GameId): void {
    const { night } = this.evening; night.captain ??= this.yard.captain; this.show = new Show(game, this.evening.script(game), night, this.mates, () => randomInt(1 << 30) / (1 << 30), this.seconds, l => (LINES as Record<string, string>)[l] ?? l, this.aloud);
    this.shows++; this.staged = false; this.waited = 0; this.time = 0; this.switchTo('show'); this.sendShow();
  }
  private sendPhotos(): void { const s = this.show!; for (const key of s.fresh.splice(0)) send(this.tv, { t: 'photo', key, url: s.pictures.get(key)! }); }
  private sendShow(): void { if (this.show && this.phase === 'show') { this.show.news = false; this.sendPhotos(); send(this.tv, { t: 'show', n: this.shows, show: { ...this.show.view(), next: this.evening.after } }); this.sendStates(); } }
  act(id: string, key: unknown, v: unknown): void { if (this.phase === 'show') this.show?.act(id, key, v); }
  /** Who has nothing to do can cheer, boo or throw a tomato. It decides nothing. */
  react(id: string, what: unknown): void {
    const s = this.show, p = s?.panel(id), now = performance.now(); if (!s || this.phase !== 'show' || !this.staged || (p && p.kind !== 'look') || !REACTIONS.includes(what as Reaction) || now - (this.reacted.get(id) ?? -1e9) < REACTS) return;
    this.reacted.set(id, now); send(this.tv, { t: 'react', id, what: what as Reaction });
  }
  /** The TV knows for whom it was, so that this figure can answer. */
  meant(id: unknown, what: unknown, who: unknown): void { if (this.phase === 'show' && typeof id === 'string' && REACTIONS.includes(what as Reaction) && typeof who === 'string' && who in ANSWERS) this.show?.react(id, what as Reaction, who as Who); }
  private reacted = new Map<string, number>(); private heard = 0; private tricks: { id: string; what: Reaction; at: number }[] = [];
  /** The practice pirates do it too, now and then. */
  private botsReact(s: Show): void {
    const say = s.view().say; for (const q of this.tricks.filter(k => k.at <= this.time)) this.react(q.id, q.what); this.tricks = this.tricks.filter(k => k.at > this.time && k.at < this.time + 9); if (!say || say.n === this.heard) return; this.heard = say.n;
    const bad = say.who === 'ironTooth', bots = this.players.filter(p => p.bot); if (bots.length && Math.random() < (bad ? .4 : .08)) this.tricks.push({ id: bots[randomInt(bots.length)]!.id, what: (bad ? ['tomato', 'boo'] : ['cheer', 'rum'])[randomInt(2)] as Reaction, at: this.time + .4 + Math.random() * 2 });
  }
  /** The TV has built the stage for this show. */
  stands(n: unknown): void { if (n === this.shows) this.staged = true; }

  // ---------------------------------------------------------------- The shipyard
  private get mates(): Mate[] { return this.players.map(s => ({ id: s.id, name: s.name, color: s.color, bot: s.bot, here: s.bot || !!s.ws, test: s.test })); }
  private yardNews(): void { this.sendYard(); this.sendStates(); this.onChange(false); }
  stroke(id: string, round: unknown, s: unknown): void { if (this.phase !== 'yard') return; if (this.yard.stroke(id, round, s)) this.sendYard(); this.onChange(false); }
  undo(id: string, round: unknown): void { if (this.phase !== 'yard') return; if (this.yard.undo(id, round)) this.sendYard(); this.onChange(false); }
  handIn(id: string, round: unknown, done: boolean): void { if (this.phase === 'yard' && this.yard.ready(id, round, done)) this.yardNews(); }
  vote(id: string, round: unknown, on: unknown): void { if (this.phase === 'yard' && this.yard.vote(id, round, on)) this.yardNews(); }
  /** In the shipyard the stage calls the names by itself. The server makes these sentences some seconds before. */
  private yardCalls(): void {
    const y = this.yard, s = y.state(), name = (id: string | null | undefined) => this.players.find(q => q.id === id)?.name, say = (n: string | undefined, f: (name: string) => string) => { if (n) this.aloud('krakeel', f(n)); };
    if (s.step === 'draw' && !s.round) for (const id of s.waiting.slice(0, 3)) say(name(id), draw); else if (s.step === 'nails') say(name(s.authors[s.winner ?? 0]), drawnBy); else if (s.step === 'build' || s.step === 'launch') say(name(s.captain), launch);
  }
  /** The drawings are large, so the TV gets them only when they change. */
  private sendYard(): void {
    const y = this.yard; if (!this.tv) return; this.yardCalls(); if (this.sentShip !== y.ship) { this.sentShip = y.ship; send(this.tv, { t: 'ship', parts: y.ship }); }
    if (this.sentDrafts !== y.drafts) { this.sentDrafts = y.drafts; send(this.tv, { t: 'drafts', drafts: y.drafts.map((d): Drawing => d.drawing) }); } send(this.tv, { t: 'yard', yard: y.state() });
  }

  // ---------------------------------------------------------------- The clock
  private switchTo(p: Phase): void { this.phase = p; this.phaseAt = this.time; this.sendPhase(); this.sendStates(); this.onChange(true); }

  /** The race waits for a connected phone that has not steered yet. */
  private waitsFor(s: Player): boolean { return !s.bot && !!s.ws && this.racing.has(s.id) && Math.max(s.high[0] - s.low[0], s.high[1] - s.low[1]) < FIRST_MOVE; }

  /** Goes forward by a short time. The timer calls it 60 times per second. */
  advance(dt: number): void {
    if (this.held) { if (this.crewStale && this.tv) this.crew(); if (this.held.back === null || (this.held.back -= dt) > 0) return; this.held = null; this.sendHeld(); }
    if (!this.waiting && this.tv) this.evening.clock += dt;
    if (this.phase === 'show') return this.play(dt);
    if (this.paused && (this.alone = this.ready.length ? 0 : this.alone + dt) > FORGETS) return this.startAgain();
    const spot = spotAt(this.time); if (!this.waiting) this.time += dt;
    if (this.phase === 'intro') {
      if (this.time >= (this.time < CURTAIN ? END : CURTAIN_END)) { if (this.trial) this.tested(true); else if (this.ready.length) { this.yard.begin(this.time, this.mates, this.evening.rounds('yard')); this.sendYard(); this.switchTo('yard'); } else { this.time = 0; this.switchTo('tavern'); } }
      else if (spotAt(this.time) !== spot) this.sendStates();
    } else if (this.phase === 'yard') {
      if (this.yard.update(this.time, this.mates)) this.yardNews();
      const { yard } = this, ids = () => this.ready.map(s => s.id); if (yard.pays) { this.evening.night.meet(this.mates); const list = this.evening.payParts(yard.scoresNow(ids()), 1 / yard.rounds); yard.paid++; this.showFame(list); }
      // Who ends it early still gets the rest of the fame.
      if (yard.finished) { const rest = yard.rounds - yard.paid; this.evening.night.meet(this.mates); if (rest > 0) this.evening.payParts(yard.scores(ids()), rest / yard.rounds); this.evening.leaveYard(yard.scores(ids()), yard.makers); this.goOn(); }
    } else if (this.phase === 'film' && this.time >= PUSH_OFF) { for (const s of this.players) { s.low = [Infinity, Infinity]; s.high = [-Infinity, -Infinity]; } this.switchTo('practice'); }
    else if (this.phase === 'practice') {
      if (this.time > FIRST_CALL - 4) for (const s of this.players) if (this.waitsFor(s)) this.aloud('krakeel', steer(s.name, Math.max(0, Math.ceil((this.time - FIRST_CALL) / CALL_EVERY))));   // He calls them soon.
      this.players.forEach((s, i) => { if (s.bot) this.game.input(s.id, Math.sin(this.time * 1.9 + i * 2.1) * .6, Math.sin(this.time * 1.3 + i * 1.7) * .4); });
      this.game.step(dt);
      if (this.time >= LATEST_START || (this.time >= RACE_FROM && !this.players.some(s => this.waitsFor(s)))) { this.game.begin(); this.switchTo('race'); }
    } else if (this.phase === 'race') {
      const before = this.planksLeft();
      for (const s of this.players) if (s.bot && this.racing.has(s.id)) { const { x, y } = this.game.botSteering(s.id); this.game.input(s.id, x, y); }
      this.game.step(dt);
      if (this.game.finished) { this.ranking = this.game.ranking(); this.owed = this.evening.payReef(this.ranking); this.remember(); this.switchTo('ending'); this.onResult(this.infos(), this.ranking); }
      else if (this.planksLeft() !== before) this.sendStates();
    } else if (this.phase === 'ending' && this.owed && this.time - this.phaseAt >= this.ends.fame + .5) { const list = this.owed; this.owed = null; this.showFame(list); }
    else if (this.phase === 'ending' && this.time - this.phaseAt >= this.ends.end) { this.racing.clear(); this.ranking = []; this.game = new ReefSlalom(); this.goOn(); }
    const world = this.game.world(), now = performance.now();
    if (now - this.felt > 90) { this.felt = now; this.sendMoods(world, now / 1000); }
    if (this.tv) {
      const n: Record<string, number> = {};
      for (const s of this.players) if (s.ws) { n[s.id] = s.n; if (s.at) { s.hold = performance.now() - s.at; s.at = 0; } }
      send(this.tv, { t: 'world', clock: Math.round(this.time * 1000) / 1000, w: world, n });
      if (this.crewStale) this.crew();
    }
  }

  private get ends(): { fame: number; end: number } { return this.game.world().last?.lost === null ? THROUGH : ALONE; }
  /** Fame that the players have already, but nobody has seen it yet. It comes at the right moment of the film. */
  private owed: ReadonlyMap<string, number> | null = null;
  private showFame(list: ReadonlyMap<string, number>): void { send(this.tv, { t: 'paid', paid: { n: 0, at: this.time, kind: 'fame', list: [...list] } }); this.sendStates(); }

  /** A show stands still when the TV is away, because nobody would see the story. It begins when its stage stands. */
  private play(dt: number): void {
    const s = this.show!; if (!this.tv) return; const now = performance.now(); if (!this.staged) { this.waited += dt; if (this.waited > LATEST_STAGE) this.staged = true; }
    else { const boss = this.evening.night.crowned; this.time += dt; s.update(dt, this.mates); this.botsReact(s); if (this.evening.night.crowned !== boss) this.crewStale = true; if (s.finished) return this.goOn(); if (s.news) this.sendShow(); }
    if (now - this.felt > 90) { this.felt = now; const moods = s.view().moods; for (const p of this.players) if (p.ws && p.feeling.set(moods[p.id] ?? 'calm', now / 1000)) send(p.ws, { t: 'mood', m: p.feeling.mood }); }
    send(this.tv, { t: 'live', clock: Math.round(this.time * 1000) / 1000, live: s.live?.() ?? null }); if (this.crewStale) this.crew();
  }

  /** The phone shows the same face as the TV. */
  private sendMoods(world: ReefWorld, now: number): void {
    const yard = this.phase === 'yard' ? this.yard.state() : null, moment = { phase: this.phase, clock: this.time, at: this.phaseAt, world, winner: this.ranking[0]?.id ?? null };
    for (const s of this.players) if (s.ws && s.feeling.set(this.phase === 'intro' ? moodAt(this.time) : yard ? yardMood(s.id, yard, this.time) : moodOf(s.id, moment, this.game.outSince(s.id)), now)) send(s.ws, { t: 'mood', m: s.feeling.mood });
  }

  private planksLeft(): number { let k = 0; for (const id of this.racing) k += this.game.planks(id); return k; }

  // ---------------------------------------------------------------- Messages
  infos(): PlayerInfo[] { const boss = this.evening.night.crowned; return this.players.map(s => ({ id: s.id, name: s.name, color: s.color, outfit: s.id === boss ? withCaptainsHat(s.outfit) : s.outfit, dressed: s.dressed, here: s.bot || !!s.ws, bot: s.bot, test: s.test, ms: s.ms, ms95: s.ms95, parts: s.parts, load: s.load })); }
  private crew(): void { this.crewStale = false; send(this.tv, { t: 'crew', players: this.infos() }); }
  private sendPhase(): void { send(this.tv, { t: 'phase', phase: this.phase, clock: this.time, at: this.phaseAt, boats: [...this.racing], waiting: this.phase === 'practice' ? this.players.filter(s => this.waitsFor(s)).map(s => s.id) : [], ranking: this.ranking, next: this.evening.after, length: this.length, charts: this.evening.charts, trial: this.trial }); }

  private sendStates(): void {
    const leader = this.leader, { fame, purse } = this.evening.night, ids = this.players.map(s => s.id);
    for (const s of this.players) {
      if (!s.ws) continue;
      const racing = this.racing.has(s.id), place = this.ranking.find(p => p.id === s.id)?.place ?? null;
      const m: ToPhone = {
        t: 'state', phase: this.phase, held: this.held && { ...this.held }, spot: spotAt(this.phase === 'intro' ? this.time : 0), steered: !this.waitsFor(s), cried: !!s.cry, leader: leader?.id === s.id, leaderName: leader?.name ?? '', trial: this.nextTest, length: this.length, racing,
        planks: this.game.planks(s.id), out: racing && this.game.out(s.id), way: this.game.way(s.id), place: racing ? place : null, outOf: this.racing.size, players: this.players.length, yard: this.phase === 'yard' ? this.yard.phone(s.id) : null,
        game: this.phase === 'show' ? this.show?.view().game ?? null : null, panel: this.phase === 'show' ? this.figures(this.show?.panel(s.id) ?? null) : null, boss: this.evening.night.crowned === s.id, purse: fame.has(s.id) ? { fame: fame.of(s.id) - (this.owed?.get(s.id) ?? 0), place: fame.place(s.id, ids), of: ids.length, gold: purse.of(s.id) } : null,
      };
      // In a show the news is often for somebody else. A clock that goes on is no news.
      const text = JSON.stringify(m, (k, v) => k === 'left' || k === 'since' ? undefined : v as unknown); if (this.phase === 'show' && this.sentState.get(s.id) === text) continue; this.sentState.set(s.id, text); send(s.ws, m);
    }
  }

  /** Where the options are players, the phone also gets their clothes and colours. */
  private figures(p: Panel | null): Panel | null {
    if (p?.kind !== 'choice' || !p.options.some(o => o.who)) return p; const crew = [...this.infos(), ...this.show?.view().guests ?? []];
    return { ...p, options: p.options.map(o => { const c = crew.find(q => q.id === o.who); return c ? { ...o, figure: { color: c.color, outfit: c.outfit } } : o; }) };
  }

  get empty(): boolean { return !this.tv && !this.players.some(s => s.ws); }

  /** Closes all connections. last: what everybody hears before. Without it the pages look for the party again, it can be on another server. */
  shutDown(last?: { t: 'end' } | { t: 'refused'; reason: string }): void {
    clearInterval(this.timer); clearTimeout(this.soon ?? undefined);
    for (const close of this.stopTests) close();
    for (const ws of [this.tv, ...this.players.map(s => s.ws)]) { if (last) send(ws, last); ws?.close(4000); }
    this.players = []; this.tv = null;
  }
}
