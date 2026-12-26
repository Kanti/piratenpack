// The fight against Captain IronTooth. Everybody has a cannon: aim, fire, load again, and duck when he fires back. The crew plays together.
import type { Script, Show } from '../show/engine.ts';
import { WEIGHT, together, type Success } from '../show/purse.ts';
import type { Panel } from '../../shared/show.ts';

/** Seconds that a ball flies: to his ship, and back to the crew. So long a hit cannon does nothing. */
export const FLIGHT = 1.05, BACK = 1.7, OUT = 4.2;
/** Half of his ship, when the way from side to side goes from -1 to 1. A ball near the middle counts double. */
export const HALF = .46, MIDDLE = .13;
/** He warns nobody. But a spy who works for the crew does it so many seconds before the shot. */
const WARNS = 2.4, LONGEST = 135, LOADING = .9, QUICK = .3, EACH = 14;
/** The fight gets harder in three steps. speed: his ship, gap: seconds between his shots, part: he fires at so many cannons */
const LEVELS = [{ speed: .26, gap: 7.4, part: .22 }, { speed: .4, gap: 6.2, part: .28 }, { speed: .54, gap: 5.2, part: .36 }] as const;
/** One ball in the air. by: who has fired it, '' is IronTooth. to: the place, from -1 to 1. at: he fires at this cannon. how: 0 flies, 1 missed, 2 hit, 3 hit the middle */
export interface Ball { n: number; by: string; to: number; at: string; t: number; how: 0 | 1 | 2 | 3 }
export type Gun = 'empty' | 'ready' | 'out';
/** What the TV gets many times in a second. x: his ship. hp and hull: from 1 to 0, how good the two ships still are */
export interface LiveDuel { x: number; hp: number; hull: number; level: number; aims: Record<string, number>; guns: Record<string, Gun>; ducks: string[]; warned: string[]; balls: Ball[] }
interface Hand { aim: number; gun: Gun; fired: number; loaded: boolean; out: number; duck: boolean; shots: number; balls: number; hits: number; middles: number; got: number; last: 0 | 1 | 2 | 3; /** he has loaded it again, and has gone down, at least once */ loads: number; low: boolean; /** The finger was faster than the powder: it fires as soon as it can. */ wants: boolean; /** a practice pirate */ off: number; next: number; ducks: number }

/** So much of his ship the one ball of the harbour master breaks */
const NAVY = .14;
/** each: so many hits for each cannon until his mast breaks */
export function* duel(s: Show, each = EACH): Script {
  const { night } = s, C = night.choices, real = (id: string) => !id.startsWith('guest-'), watch = (): Panel => ({ kind: 'look', key: 'watch', title: 'Schau nach vorn!' }); s.panel = watch; s.invite(3);
  const known = C.spyFound === false, helper = C.spyFate === 'double', quick = night.owner('powder'); s.set({ powder: quick, known });
  // A ball makes a hole in the dark wall. Through it the crew sees his ship.
  s.play('dark'); s.mood('all', 'calm'); yield 1.5; s.play('hole'); s.mood('all', 'fear'); yield .7; yield* s.say('k1001');
  s.play('tooth'); yield .6; yield* s.say(known ? 'e1003' : 'e1002'); if (C.telescope) yield* s.say(C.telescope === 'trip' ? 'e1004' : C.telescope === 'shout' ? 'e1005' : 'e1006');

  // The fight comes with each answer. The answer changes the trust and the targets.
  s.mood('all', 'calm'); yield* s.say('e1032', 'k1033'); const parley = (['never', 'why', 'take'] as const)[yield* s.decide('parley', 'Eisenzahn will Krakeel haben!', [{ text: 'Niemals!', small: 'Krakeel gehört zu uns' }, { text: 'Was willst du von ihm?', small: 'Erst reden, dann schießen' }, { text: 'Nimm ihn!', small: 'Vielleicht lässt er uns dann fahren' }], { says: 'k1043', hint: s.secrets('Eisenzahn sieht gar nicht auf euer Gold. Er sieht nur Krakeel an.', 'Krakeel sitzt zum ersten Mal heute ganz still.', 'Auf der Zahnfee sind alle Kanonen schon geladen. Er schießt sowieso.') })]!; C.parley = parley;
  if (parley === 'never') { s.mood('all', 'grim'); yield* s.say('e1034', 'k1035'); s.trust(2); } else if (parley === 'why') { yield* s.say('e1036', 'e1037'); s.clue('helm'); yield* s.say('k1038'); } else { yield* s.say('e1039'); s.trust(-2); yield* s.say('k1040'); }
  { const D = { never: 'Niemals', why: 'Was willst du von ihm?', take: 'Nimm ihn!' }; night.remember('Was habt ihr geantwortet, als Eisenzahn Krakeel haben wollte?', D[parley], [...Object.values(D), 'Erst nach dem Essen']); }

  const hands = new Map<string, Hand>(), of = (id: string): Hand => { let h = hands.get(id); if (!h) hands.set(id, h = { aim: 0, gun: 'ready', fired: -9, loaded: true, out: 0, duck: false, shots: 0, balls: 0, hits: 0, middles: 0, got: 0, last: 0, loads: 0, low: false, wants: false, off: (s.random() - .5) * .5, next: 3 + s.random() * 2, ducks: -9 }); return h; }; for (const id of s.ids) of(id);
  const size = () => Math.max(1, s.active.length), goal = each * s.crew.length * (C.overboard === 'balls' ? 1.15 : 1), mood = C.telescope === 'trip' ? .86 : C.telescope === 'ignore' ? 1.18 : 1, balls: Ball[] = []; let clock = 0, x = 0, v = 0, to = .7, wait = 0, hp = goal, hull = 1, level = 0, n = 0, shot = 0, spoke = 0, targets: string[] = [], fires = Infinity, hitsOnUs = 0, final = '', told = { duck: false, wall: false, hit: false, navy: C.master !== 'invite' }, drills = true, warmUp = 0;
  const speak = (line: string, quiet = 4) => { if (clock - spoke < quiet) return false; spoke = clock + s.start(line); return true; };
  /** He looks for cannons that he did not hit a moment ago. */
  const choose = (part: number): string[] => { const L = s.mix(s.active.map(m => m.id)).sort((a, b) => (of(a).gun === 'out' ? 1 : 0) - (of(b).gun === 'out' ? 1 : 0) || of(a).got - of(b).got + (s.random() - .5) * 2.4); return L.slice(0, Math.max(1, Math.round(size() * part + (C.telescope === 'trip' && size() > 3 ? .3 : 0)))); };
  const salvo = (L: readonly string[]) => { for (const at of L) balls.push({ n: ++n, by: '', to: x, at, t: 0, how: 0 }); shot++; };
  const breaks = (id: string, much = 1) => { const h = of(id); h.gun = 'out'; h.out = OUT; h.got++; h.duck = false; hitsOnUs++; hull = Math.max(0, hull - much / (16 * Math.max(1, size() * .27))); s.mood([id], 'sad'); s.news = true; };
  const fire = (id: string) => { const h = of(id); if (h.gun === 'empty' && h.loaded) h.wants = true; if (h.gun !== 'ready' || h.duck) return; h.wants = false; h.gun = 'empty'; h.loaded = false; h.fired = clock; h.shots++; balls.push({ n: ++n, by: id, to: h.aim, at: '', t: 0, how: 0 }); s.news = true; };
  const loaded = (id: string) => { const h = of(id); if (h.gun === 'empty') h.loaded = true; };
  const live = (): LiveDuel => ({ x: r3(x), hp: r3(hp / goal), hull: r3(hull), level, aims: Object.fromEntries([...hands].map(([id, h]) => [id, r3(h.aim)])), guns: Object.fromEntries([...hands].map(([id, h]) => [id, h.gun])), ducks: [...hands].filter(([, h]) => h.duck).map(([id]) => id), warned: helper ? targets : [], balls: balls.map(b => ({ ...b, to: r3(b.to), t: r3(b.t) })) });

  const onAct = (id: string, a: unknown): void => { if (typeof a !== 'object' || a === null) return; const h = of(id), { aim, fire: f, loaded: l, duck } = a as Record<string, unknown>; if (typeof aim === 'number' && Math.abs(aim) <= 1) h.aim = aim; if (typeof duck === 'boolean' && h.gun !== 'out') { h.duck = duck; if (duck && !h.low) { h.low = true; s.news = true; } } if (l === true) loaded(id); if (f === true) fire(id); };
  const base = (id: string, warn = false) => { const h = of(id); return { kind: 'cannon' as const, key: 'gun', gun: h.gun, n: h.shots, balls: h.balls, quick: id === quick, warn, last: h.last }; }, LOAD = (id: string) => id === quick ? 'Wisch die Kugel nach oben ins Rohr!' : 'Kugel nach oben ins Rohr wischen, dann zweimal nach unten!';
  /** The cannons and the hands of the practice pirates */
  const guns = (dt: number): void => {
    clock += dt; for (const m of s.active) {
      const h = of(m.id); if (h.gun === 'out') { h.out -= dt; if (h.out <= 0) { h.gun = h.loaded ? 'ready' : 'empty'; h.next = clock + .8; s.news = true; s.mood([m.id], 'grim'); } continue; } if (h.gun === 'empty' && h.loaded && clock - h.fired > (m.id === quick ? QUICK : LOADING)) { h.gun = 'ready'; h.loads++; s.news = true; if (h.wants) fire(m.id); }
      if (!m.bot) continue; const want = Math.max(-1, Math.min(1, x + v * FLIGHT * .8 + h.off)); h.aim += Math.max(-dt * 1.1, Math.min(dt * 1.1, want - h.aim)); h.duck = clock < h.ducks; h.low ||= h.duck; if (clock < h.next) continue; if (h.gun === 'ready') { fire(m.id); h.off = (s.random() + s.random() - 1) * .85; h.next = clock + 2.4 + s.random() * 1.8; } else { loaded(m.id); h.next = clock + .6 + s.random() * 1.4; }
    }
  };
  /** Our ball comes down. In the drill it breaks nothing. */
  const lands = (b: Ball): void => { const h = of(b.by), d = Math.abs(b.to - x); b.how = d < MIDDLE ? 3 : d < HALF ? 2 : 1; h.last = b.how; s.news = true; h.balls++; if (b.how < 2) return; if (drills) { warmUp++; return; } h.hits++; if (b.how === 3) h.middles++; hp = Math.max(0, hp - (b.how - 1)); if (!hp) final ||= b.by; if (!told.hit && real(b.by)) told.hit = speak('k1013', 3); };

  // Nobody here has ever fired a cannon. So he waits until each one has done each movement once.
  const drill = function* (line: string, title: string, small: (id: string) => string, done: (h: Hand) => boolean, most: number): Script {
    const says = s.start(line), from = s.clock; yield* s.action({ seconds: Math.max(most, says + 5), clock: false, live, onAct, done: () => s.clock - from > says && s.active.every(m => done(of(m.id))), panel: id => done(of(id)) ? { ...base(id), title: 'Gut gemacht!', small: 'Die anderen üben noch.' } : { ...base(id), title, small: small(id) }, onTick: dt => { guns(dt); for (const b of balls) { b.t += dt; if (!b.how && b.t >= FLIGHT) lands(b); } while (balls[0]?.how && balls[0].t > 3) balls.shift(); } }); s.live = live;
  };
  yield* s.say('k1026', 'e1027'); s.play('drill'); s.mood('all', 'calm'); s.live = live; yield* drill('k1007', 'Zielen und feuern!', () => 'Kippen zielt. Tippen feuert.', h => h.shots > 0, 14); yield* drill('k1008', 'Nachladen!', LOAD, h => h.loads > 0, 18); if (quick && s.ids.includes(quick)) yield* s.say('k1031'); for (const m of s.active) if (m.bot) of(m.id).ducks = clock + 5; yield* drill('k1028', 'Ducken!', () => 'Halte „Ducken“ gedrückt.', h => h.low, 12);
  if (warmUp) yield* s.say('e1029'); drills = false; balls.length = 0; for (const id of s.ids) { const h = of(id); Object.assign(h, { shots: 0, balls: 0, last: 0, wants: false, duck: false, ducks: -9, gun: 'ready', loaded: true, next: clock + 1 + s.random() * 2 }); } clock = 0; for (const h of hands.values()) { h.next = 1 + s.random() * 2; h.fired = -9; }

  s.play('fight'); s.mood('all', 'grim'); s.live = live; if (known) { yield 1.5; salvo(choose(.5)); yield .2; const from = s.clock; yield () => { const t = s.clock - from; for (const b of balls) b.t = t; return t >= BACK; }; for (const b of balls.splice(0)) { b.how = 2; breaks(b.at, 1.3); } yield* s.say('k1011'); } else if (C.spyFound) yield* s.say('k1012');
  if (C.overboard === 'balls') yield* s.say('k1042'); spoke = s.start('k1030'); fires = (known ? 6 : C.spyFound ? 11 : 8) + (parley === 'take' ? 5 : 0);
  yield* s.action({
    seconds: LONGEST * Math.max(1, each / EACH), clock: false, live, done: () => hp <= 0 || hull <= 0,
    panel: id => {
      const h = of(id), warn = helper && targets.includes(id) || !!balls.find(b => b.at === id && helper && !b.how), now = base(id, warn);
      if (h.gun === 'out') return { ...now, title: 'Getroffen!', small: 'Deine Kanone qualmt noch.', left: h.out, long: OUT, burn: `out${h.got}` }; if (warn) return { ...now, title: 'Er zielt auf dich!', small: 'Schnell ducken!' };
      return h.gun === 'ready' ? { ...now, title: 'Zielen und feuern!', small: 'Kippen zielt. Tippen feuert.' } : { ...now, title: 'Nachladen!', small: LOAD(id) };
    },
    onAct,
    onTick: dt => {
      guns(dt); const L = LEVELS[level]!; if (hp / goal < [.66, .33, -1][level]!) { level++; s.news = true; if (level === 1) speak('k1014', 1); }
      // The harbour master helps with one ball.
      if (!told.navy && hp / goal < .55) { told.navy = true; balls.push({ n: ++n, by: 'navy', to: x + v * FLIGHT, at: '', t: 0, how: 0 }); }
      // His ship goes from side to side. It slows down before it turns.
      if (wait > 0) wait -= dt; else { const d = to - x, want = Math.sign(d) * L.speed * Math.min(1, .25 + Math.abs(d) * 2.4); v += (want - v) * (1 - Math.exp(-dt * 2.2)); if (Math.abs(d) < .05) { to = -Math.sign(x || 1) * (.25 + s.random() * .7); if (level && s.random() < .3) to = x > 0 ? Math.max(-.2, x - .6) : Math.min(.2, x + .6); wait = s.random() < .4 ? .5 : 0; } } if (wait > 0) v *= Math.exp(-dt * 2.4); x = Math.max(-1, Math.min(1, x + v * dt));
      // His cannons
      if (helper && !targets.length && clock > fires - WARNS && (told.duck || clock >= spoke)) { targets = choose(L.part); s.news = true; if (!told.duck) { told.duck = true; speak('k1010', 0); fires = clock + WARNS + 2.2; } }
      // The first shot waits until the last sentence is over, so that everybody hears the warning.
      if (clock > fires && (told.duck || clock >= spoke)) { salvo(targets.length ? targets : choose(L.part)); targets = []; fires = clock + L.gap * mood * (.85 + s.random() * .3); s.news = true; if (!told.duck) { told.duck = true; speak('k1009', 0); } for (const b of balls) if (!b.by && !b.t) { const m = s.crew.find(q => q.id === b.at); if (m?.bot && s.random() < (helper ? .7 : .35)) of(b.at).ducks = clock + BACK + .3; } }
      for (const b of balls) {
        b.t += dt; if (b.how || b.t < (b.by ? FLIGHT : BACK)) continue;
        if (b.by === 'navy') { b.how = 3; hp = Math.max(1, hp - goal * NAVY); s.news = true; s.mood('all', 'joy'); spoke = clock + s.start('k1041'); } else if (b.by) lands(b);
        else if (of(b.at).duck || !s.ids.includes(b.at)) b.how = 1; else { b.how = 2; breaks(b.at); if (hull < .4 && !told.wall) told.wall = speak('k1015', 1); }
      }
      while (balls[0] && balls[0].how && balls[0].t > 3) balls.shift();
    },
  });

  // Who wins, and why both ways end the same: His mast is broken, and he shouts about the oracle.
  const won = hp <= 0, success: Success = won ? hull > .4 ? 'done' : 'close' : 'failed', end = live(); end.balls = []; C.duel = won ? 'won' : 'lost'; s.live = () => end; s.panel = watch; s.dismiss();
  s.set({ won, final }); if (won) { s.play('mast'); s.mood('all', 'joy'); yield 1.3; yield* s.say('k1016'); s.play('tangled'); yield .8; yield* s.say('e1017'); }
  else { s.play('beaten'); s.mood('all', 'sad'); yield .8; yield* s.say('k1018'); s.play('boast'); yield .5; yield* s.say('e1019'); s.play('mast'); s.mood('all', 'joy'); yield 2.6; s.play('tangled'); yield .4; yield* s.say('e1020', 'k1021'); }
  s.play('threat'); yield* s.say('e1022'); s.play('gold'); const crew = s.crew.filter(m => real(m.id)), says = s.start(won ? 'k1023' : 'k1024'); s.mood('all', 'joy'); yield* s.praise(together(crew.map(m => ({ id: m.id, score: .5 + of(m.id).hits + of(m.id).middles })), WEIGHT.late, success), Math.max(3, says)); if (quick) night.use(quick, 'powder');
  if (crew.length > 1) { night.medal('duel', 'Volltreffer', 'hat Eisenzahns Schiff am häufigsten getroffen', crew.map(m => [m.id, of(m.id).hits + of(m.id).middles / 9] as const), 0); night.medal('duel', 'Kanonenfutter', 'wurde von Eisenzahn am häufigsten getroffen', crew.map(m => [m.id, of(m.id).got] as const), 0); }
  if (won && crew.length > 2 && crew.some(m => m.id === final)) night.remember('Wer hat Eisenzahns großen Mast getroffen?', s.name(final), crew.map(m => s.name(m.id))); const best = [...crew].sort((a, b) => of(b.id).got - of(a.id).got)[0]; if (crew.length > 2 && best && of(best.id).got > Math.max(...crew.filter(m => m !== best).map(m => of(m.id).got))) night.remember('Wen hat Eisenzahn am häufigsten getroffen?', s.name(best.id), crew.map(m => s.name(m.id)));
  s.play('rock'); s.mood('all', 'fear'); yield 2.6; yield* s.say('k1025'); yield .6; yield* s.leave();
}
const r3 = (n: number): number => Math.round(n * 1000) / 1000;
