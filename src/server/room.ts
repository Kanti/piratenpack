// One party: one TV, up to ten phones, its own key. Rooms know nothing about each other.
import { randomInt } from 'node:crypto';
import type { WebSocket } from 'ws';
import { COLORS, type ToPhone, type ToTv, type Phase, type Placing, type PlayerInfo } from '../shared/protocol.ts';
import { ReefSlalom } from '../games/reef-slalom/rules.ts';
import { randomKey } from './settings.ts';
import { startTestPhone } from './test-phone.ts';

interface Player { id: string; device: string; name: string; color: number; ws: WebSocket | null; bot: boolean; test: boolean; via: PlayerInfo['via']; ms: number | null; ms95: number | null; n: number; since: number }

const COUNTDOWN = 4, TICK_MS = 1000 / 60;
const MAX_TEST_PHONES = 3;
const BOT_NAMES = ['Holzbein-Hein', 'Rum-Rosi', 'Einauge Ede', 'Kiel-Kalle'];

export function send(ws: WebSocket | null, m: ToPhone | ToTv): void {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(m));
}

/** Names come from unknown phones: no control characters, at most 14 visible characters. */
export function clean(name: unknown): string {
  const s = String(name ?? '').slice(0, 200).normalize('NFC').replace(/\s+/g, ' ').replace(/[\p{Cc}\p{Co}\p{Cn}\u200E\u200F\u202A-\u202E\u2066-\u2069]/gu, '').trim();
  return [...new Intl.Segmenter('de').segment(s)].slice(0, 14).map(q => q.segment).join('').trim() || 'Landratte';
}

export class Room {
  readonly code: string;
  readonly key: string;
  /** Runs at the end of each round. */
  onResult: (players: PlayerInfo[], ranking: Placing[]) => void = () => { };
  private testDevices = new Set<string>();
  private stopTests: (() => void)[] = [];
  tv: WebSocket | null = null;
  emptySince = Date.now();
  private players: Player[] = [];
  private game = new ReefSlalom();
  private phase: Phase = 'lobby';
  private remaining = 0;
  private ranking: Placing[] = [];
  private racing = new Set<string>();
  private clock: NodeJS.Timeout;
  private last = performance.now();
  private crewStale = false;

  constructor(private maxPlayers: number, fixed?: { code: string; key: string } | null) {
    this.code = fixed?.code ?? randomKey(4); this.key = fixed?.key ?? randomKey();
    this.clock = setInterval(() => this.tick(), TICK_MS);
  }

  // ---------------------------------------------------------------- TV
  tvJoins(ws: WebSocket): void {
    if (this.tv && this.tv !== ws) send(this.tv, { t: 'refused', reason: 'Die TV-Ansicht läuft jetzt in einem anderen Fenster.' });
    this.tv = ws;
    this.crew();
    this.sendPhase();
  }

  tvLeaves(ws: WebSocket): void { if (this.tv === ws) { this.tv = null; this.emptySince = Date.now(); } }

  seen(id: string, n: number): void { send(this.players.find(s => s.id === id)?.ws ?? null, { t: 'seen', n }); }

  addBot(): void {
    if (this.phase === 'countdown' || this.phase === 'race' || this.players.length >= this.maxPlayers) return;
    const n = this.players.filter(s => s.bot).length;
    if (n >= BOT_NAMES.length) return;
    this.create(`bot-${n}`, BOT_NAMES[n]!, null, true);
  }

  /** Starts a simulated phone. It comes in through the network like all others: through the tunnel, or through the Wi-Fi while there is no tunnel. */
  addTestPhone(address: string): void {
    if (this.phase === 'countdown' || this.phase === 'race' || this.testDevices.size >= MAX_TEST_PHONES || this.players.length >= this.maxPlayers) return;
    const device = randomKey(); this.testDevices.add(device);
    this.stopTests.push(startTestPhone({ address, room: this.code, key: this.key, device, name: `Testhandy ${this.testDevices.size}`, steering: id => this.phase === 'race' ? this.game.botSteering(id) : Math.sin(performance.now() / 700) * .6 }));
  }

  get state(): Phase { return this.phase; }

  // ---------------------------------------------------------------- Phones
  /** Returns the player id, or null when the room is full. The same phone gets its old place back. */
  phoneJoins(ws: WebSocket, device: string, name: string, via: PlayerInfo['via'] = null): string | null {
    const old = this.players.find(s => !s.bot && s.device === device);
    if (old) {
      if (old.ws && old.ws !== ws) { send(old.ws, { t: 'refused', reason: 'Du spielst jetzt in einem anderen Fenster weiter.' }); old.ws.close(4001); }
      old.ws = ws; old.name = clean(name); old.via = via; old.since = Date.now();
      this.greet(old);
      return old.id;
    }
    if (this.players.length >= this.maxPlayers) {
      const bot = this.players.findIndex(s => s.bot && !this.racing.has(s.id));
      if (bot < 0) return null;
      this.players.splice(bot, 1);
    }
    return this.create(device, clean(name), ws, false, via).id;
  }

  private create(device: string, name: string, ws: WebSocket | null, bot: boolean, via: PlayerInfo['via'] = null): Player {
    const color = COLORS.findIndex((_, i) => !this.players.some(s => s.color === i));
    const s: Player = { id: randomKey(6), device, name, color: Math.max(0, color), ws, bot, test: this.testDevices.has(device), via, ms: null, ms95: null, n: 0, since: Date.now() };
    this.players.push(s);
    this.greet(s);
    return s;
  }

  private greet(s: Player): void {
    send(s.ws, { t: 'welcome', id: s.id, color: s.color, name: s.name });
    this.crew();
    this.sendStates();
  }

  phoneLeaves(id: string, ws: WebSocket): void {
    const s = this.players.find(q => q.id === id);
    if (!s || s.ws !== ws) return;
    s.ws = null; s.since = Date.now(); s.ms = s.ms95 = null;
    this.game.input(id, 0);
    this.crew();
    this.sendStates();
  }

  steer(id: string, n: number, x: number): void {
    const s = this.players.find(q => q.id === id);
    if (!s || !Number.isSafeInteger(n) || !Number.isFinite(x)) return;
    s.n = n;
    this.game.input(id, x);
  }

  latency(id: string, ms: number, ms95: number): void {
    const s = this.players.find(q => q.id === id);
    if (!s || !(ms >= 0 && ms < 10000 && ms95 >= 0 && ms95 < 10000)) return;
    s.ms = Math.round(ms); s.ms95 = Math.round(ms95); this.crewStale = true;
  }

  private get leader(): Player | undefined { return this.players.find(s => !s.bot && !s.test && s.ws); }

  /** The TV can start, and the player who enlisted first. */
  go(id: string | null): void {
    if (this.phase === 'countdown' || this.phase === 'race') return;
    if (id !== null && this.leader?.id !== id) return;
    const drivers = this.players.filter(s => s.bot || s.ws);
    if (!drivers.length) return;
    this.racing = new Set(drivers.map(s => s.id));
    this.game.start(drivers.map(s => s.id), randomInt(1 << 30));
    this.ranking = [];
    this.switchTo('countdown', COUNTDOWN);
  }

  // ---------------------------------------------------------------- Tick
  private switchTo(p: Phase, remaining = 0): void { this.phase = p; this.remaining = remaining; this.sendPhase(); this.sendStates(); }

  private tick(): void {
    const now = performance.now(), dt = Math.min(.1, (now - this.last) / 1000);
    this.last = now;
    if (this.phase === 'countdown') { this.remaining -= dt; if (this.remaining <= 0) this.switchTo('race'); }
    if (this.phase === 'race') {
      const before = this.countInRace();
      for (const s of this.players) if (s.bot && this.racing.has(s.id)) this.game.input(s.id, this.game.botSteering(s.id));
      this.game.step(dt);
      if (this.game.finished) { this.ranking = this.game.ranking(); this.switchTo('result'); this.onResult(this.infos(), this.ranking); }
      else if (this.countInRace() !== before) this.sendStates();
    }
    if (this.tv) {
      const n: Record<string, number> = {};
      for (const s of this.players) if (s.ws) n[s.id] = s.n;
      send(this.tv, { t: 'world', w: this.game.world(), n });
      if (this.crewStale) this.crew();
    }
  }

  private countInRace(): number { let k = 0; for (const id of this.racing) if (!this.game.out(id)) k++; return k; }

  // ---------------------------------------------------------------- Messages
  infos(): PlayerInfo[] { return this.players.map(s => ({ id: s.id, name: s.name, color: s.color, here: s.bot || !!s.ws, bot: s.bot, test: s.test, via: s.via, ms: s.ms, ms95: s.ms95 })); }
  private crew(): void { this.crewStale = false; send(this.tv, { t: 'crew', players: this.infos() }); }
  private sendPhase(): void { send(this.tv, { t: 'phase', phase: this.phase, remaining: this.remaining, ranking: this.ranking }); }

  private sendStates(): void {
    const leader = this.leader, boats = this.game.world().boats;
    for (const s of this.players) {
      if (!s.ws) continue;
      const racing = this.racing.has(s.id), place = this.ranking.find(p => p.id === s.id)?.place ?? boats.find(b => b.id === s.id)?.place ?? null;
      send(s.ws, {
        t: 'state', phase: this.phase, remaining: this.remaining, leader: leader?.id === s.id, leaderName: leader?.name ?? '', racing,
        out: racing && this.phase !== 'lobby' && this.game.out(s.id), place: racing ? place : null, outOf: this.racing.size, players: this.players.length,
      });
    }
  }

  get empty(): boolean { return !this.tv && !this.players.some(s => s.ws); }

  shutDown(reason: string, again = false): void {
    clearInterval(this.clock);
    for (const close of this.stopTests) close();
    send(this.tv, { t: 'end', again });
    this.tv?.close(4000);
    for (const s of this.players) { send(s.ws, { t: 'refused', reason }); s.ws?.close(4000); }
    this.players = []; this.tv = null;
  }
}
