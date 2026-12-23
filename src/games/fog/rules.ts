// The way through the fog. First everybody draws a course from memory, and the best one counts. Then the crew rows, half of it on each side.
import type { Script, Show } from '../show/engine.ts';
import { WEIGHT, together, type Success } from '../show/purse.ts';
import { GOAL, SHIP, START, costOf, lengthOf, makeBay, placeOn, pointAt, readCourse, type Point } from './bay.ts';

/** So long the fog is open, with the telescope one second longer. So long the crew can draw, and so long it can row. */
export const OPEN = 2, DRAWS = 32, ROWS = 100;
/** Seconds between two beats of the drum */
export const EVERY = 1.35;
/** A stroke this near to the beat is perfect, and a stroke this near is still good. */
const PERFECT = .2, GOOD = .42;
/** What the TV gets many times in a second. a: the course of the ship, 0 is up and more is to the right. left, right: how strong this side rows. hits: the rocks that the ship has touched */
export interface LiveFog { x: number; y: number; a: number; left: number; right: number; beat: number; hits: number[]; strokes: Record<string, number> }

export function* fog(s: Show): Script {
  const { night } = s, { rocks, free } = makeBay(s.random), real = (id: string) => !id.startsWith('guest-'), telescope = night.owner('telescope');
  s.panel = () => ({ kind: 'look', key: 'watch', title: 'Schau nach vorn!' }); s.play('enter', { rocks, open: OPEN + (telescope ? 1 : 0), telescope }); s.mood('all', 'fear'); yield 1.6; yield* s.say('k501');
  s.play('rise'); s.mood('all', 'calm'); yield* s.say('k502'); if (telescope) { night.use(telescope, 'telescope'); yield* s.say('k516'); } s.play('open'); yield .5 + OPEN + (telescope ? 1 : 0) + .4;

  // Everybody draws. A new line replaces the old one.
  s.play('draw'); const said = s.start('k503'), bot = (): Point[] => free.map(([x, y], i) => i === 0 || i === free.length - 1 ? [x, y] : [x + (s.random() - .5) * 22, y + (s.random() - .5) * 8]);
  const ways = yield* s.ask<Point[]>({ seconds: DRAWS, least: Math.max(7, said), who: m => real(m.id), panel: (_, a) => ({ kind: 'path', key: 'course', title: 'Zeichne den Kurs!', small: 'Vom Schiff bis zur Lücke. Wo waren die Felsen?', done: !!a }), read: readCourse, bot });
  const L = [...ways].map(([id, way]) => ({ id, way, cost: costOf(way, rocks) })).sort((a, b) => a.cost - b.cost), best = L[0], course = best?.way ?? [START, GOAL];
  s.play('lines', { ways: L.map(({ id, way }) => ({ id, way })), best: best?.id ?? null }); s.mood('all', 'relief'); yield* s.say('k504'); s.play('best', { course }); if (best) { s.mood([best.id], 'joy'); s.tags({ [best.id]: { text: 'Bester Kurs!', tone: 'gold' } }); } yield .5; yield* s.say('k505'); s.tags(null); s.mood('all', 'calm');

  // The two sides. A sailor helps when one side is empty.
  s.invite(2); const order = s.mix(s.ids), side = new Map(order.map((id, i) => [id, i % 2 ? 1 as const : -1 as const])); s.play('seats', { side: Object.fromEntries(side) });
  const good = new Map<string, number[]>(), last = new Map<string, number>(), when = new Map<string, number>(), strokes = new Map<string, number>(), plans = new Map<string, { at: number; v: number }>(), hits: number[] = []; let x = START[0], y = START[1], a = 0, v = 0, left = 0, right = 0, beat = 0, clock = 0, calls = 0, spoke = -9, hurt = -1, through = false;
  const live = (): LiveFog => ({ x: r2(x), y: r2(y), a: r2(a), left: r2(left), right: r2(right), beat, hits, strokes: Object.fromEntries(strokes) }), panel = (id: string, go: boolean) => ({ kind: 'row' as const, key: 'row', title: side.get(id) === 1 ? 'Du ruderst rechts!' : 'Du ruderst links!', small: 'Wisch immer im Takt der Trommel!', side: side.get(id) ?? 1, beat, go, n: strokes.get(id) ?? 0, last: last.get(id) ?? 0 });
  const before = s.panel; s.panel = id => panel(id, false); s.live = live; yield* s.say('k506');
  const drum = () => { const n = Math.floor(clock / EVERY); if (n !== beat) { beat = n; s.news = true; return true; } return false; };
  // One stroke for each beat. How near it is to the beat decides how strong it is.
  const stroke = (id: string, hard: number) => {
    const n = Math.round(clock / EVERY), off = Math.abs(clock - n * EVERY); if (when.get(id) === n) return; when.set(id, n); const q = (off < PERFECT ? 1 : off < GOOD ? .7 : .3) * (.5 + .5 * hard); last.set(id, q); good.set(id, [...good.get(id) ?? [], q]); strokes.set(id, (strokes.get(id) ?? 0) + 1); s.news = true;
    const many = [...side].filter(([k, d]) => d === side.get(id) && s.ids.includes(k)).length; if (side.get(id) === 1) right = Math.min(1, right + q / Math.max(1, many) * .75); else left = Math.min(1, left + q / Math.max(1, many) * .75);
  };
  const long = lengthOf(course), aim = () => { const [tx, ty] = pointAt(course, Math.min(long, placeOn(course, x, y) + 9)); return turn(Math.atan2(tx - x, y - ty) - a); };
  s.play('row'); s.start('k507');
  yield* s.action({
    seconds: ROWS, clock: false, panel: id => panel(id, true), live, done: () => through, onAct: (id, v) => { if (typeof v === 'number' && v >= 0 && v <= 1) stroke(id, v); },
    onTick: dt => {
      clock += dt; const err = aim(); if (drum()) for (const m of s.crew) if (m.bot) { const want = .78 - (side.get(m.id) ?? 1) * err * 1.5; if (want > .22) plans.set(m.id, { at: beat * EVERY + s.random() * .3, v: Math.min(1, want) }); }
      for (const [id, p] of plans) if (clock >= p.at) { plans.delete(id); stroke(id, p.v); }
      // The current helps a little, so nobody goes in circles.
      const calm = Math.exp(-dt * .75); left *= calm; right *= calm; a += ((left - right) * 1.25 + err * .5) * dt; a = Math.max(-2.2, Math.min(2.2, a)); v += (.9 + (left + right) * 2.5 - v) * (1 - Math.exp(-dt * 1.6)); x += Math.sin(a) * v * dt; y -= Math.cos(a) * v * dt;
      for (const [i, r] of rocks.entries()) { const dx = x - r.x, dy = y - r.y, d = Math.hypot(dx, dy) || .01, most = r.r + SHIP; if (d >= most) continue; x = r.x + dx / d * most; y = r.y + dy / d * most; const out = Math.atan2(dx, -dy); a += turn(out - a) * Math.min(1, dt * 1.6); if (hits.includes(i)) continue; hits.push(i); v = -1.4; left *= .3; right *= .3; s.mood('all', 'fear'); hurt = clock; if (clock - spoke > 6) { spoke = clock; s.start((['k508', 'k509', 'k510'] as const)[calls++ % 3]!); } }
      if (hurt >= 0 && clock - hurt > 1.4) { hurt = -1; s.mood('all', 'calm'); } if (x < 6) { x = 6; a += dt; } if (x > 94) { x = 94; a -= dt; } y = Math.min(97, y); if (y < 12) a += turn(Math.atan2(GOAL[0] - x, y - GOAL[1] + 5) - a) * Math.min(1, dt * 3); if (y <= GOAL[1]) through = true;
    },
  });

  // How well it went. The gold depends on the strokes and on the course.
  const success: Success = through && hits.length <= 1 ? 'done' : hits.length <= 3 ? 'close' : 'failed', crew = s.crew.filter(m => real(m.id)), rate = (id: string) => { const G = good.get(id) ?? []; return G.length ? G.reduce((p, q) => p + q, 0) / Math.max(G.length, beat * .5) : 0; };
  s.panel = before; s.play('through', { success, hits: hits.length }); s.mood('all', success === 'failed' ? 'relief' : 'joy'); yield .8; yield* s.say(success === 'done' ? 'k511' : success === 'close' ? 'k512' : 'k513'); s.dismiss();
  s.start('k514'); yield* s.pay(together(crew.map(m => ({ id: m.id, score: .25 + rate(m.id) + (m.id === best?.id ? .6 : 0) })), WEIGHT.middle, success), 5);
  if (crew.length > 1) {
    const last = L.at(-1)!, more = [...new Set([hits.length + 1, hits.length + 3, Math.max(0, hits.length - 2), hits.length + 5])].map(rocksText); night.medal('fog', 'Adlerauge', 'hat den besten Kurs durch den Nebel gezeichnet', L.map(q => [q.id, -q.cost] as const)); if (L.length > 1) { night.medal('fog', 'Blindfisch', 'hat den schiefsten Kurs gezeichnet', L.map(q => [q.id, q.cost] as const)); night.teased = last.id; }
    if (best) night.remember('Wer hat euch den Weg aus dem Nebel gezeigt?', s.name(best.id), crew.map(m => m.name)); night.remember('Wie viele Felsen habt ihr im Nebel gerammt?', rocksText(hits.length), more);
  }
  s.play('dark'); s.mood('all', 'fear'); yield 1; yield* s.say('k515'); yield* s.leave();
}
const r2 = (n: number): number => Math.round(n * 100) / 100, turn = (d: number): number => Math.atan2(Math.sin(d), Math.cos(d)), rocksText = (n: number): string => n === 0 ? 'Keinen einzigen' : n === 1 ? 'Einen' : `${n} Felsen`;
