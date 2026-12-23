import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import test from 'node:test';
import { HIGH, MOST_DOTS, MOST_LETTERS, PARTS, fits, isPainted, isStroke, letters, readStroke, undone, writeStroke, type Dot } from '../src/shared/drawing.ts';
import { doodle } from '../src/games/shipyard/doodles.ts';
import { Shipyard, yardMood, type Mate } from '../src/games/shipyard/rules.ts';
import { LINES, type Line } from '../src/games/shipyard/lines.ts';
import { ASKS, BUILD, BURNS, CALLED, CALLS, CHOOSE, COMMAND, EXPLAINS, FIRST_LIGHT, GRACE, LATEST_LIGHT, LAUNCH, LEAST_DRAW, LEAST_VOTE, LEAVE, NAIL, NAMES_FOR, WARNING, WARNS_FOR, hungAt, nailsEnd, revealAt, tieAt } from '../src/games/shipyard/timing.ts';

const seeded = (n = 7) => () => { n = n * 16807 % 2147483647; return n / 2147483647; };
const LINE = writeStroke({ tool: 'b', color: 2, more: false, dots: [[10, 20], [500, 300.25]] });
/** A shipyard with its own clock. Nobody paints by itself, only bots do. */
class Yard {
  y: Shipyard; t = 100; crew: Mate[];
  constructor(names: string, bots = '', seed = 7) { this.crew = [...[...names].map(id => ({ id, bot: false, here: true })), ...[...bots].map(id => ({ id, bot: true, here: false }))]; this.y = new Shipyard(seeded(seed)); this.y.begin(this.t, this.crew); }
  wait(s: number, until?: string): this { for (let i = 0; i < s * 20 && this.y.step !== until; i++) this.y.update(this.t += .05, this.crew); return this; }
  paint(ids: string, ready = true): this { for (const id of ids) { this.y.stroke(id, this.y.round, LINE); if (ready) this.y.ready(id, this.y.round, true); } return this; }
  /** The number of the draft of this player */
  of(id: string): number { return this.y.drafts.findIndex(d => d.id === id); }
}

test('A stroke becomes text and comes back, and nobody can send anything else', () => {
  const s = readStroke(LINE); assert.deepEqual(s, { tool: 'b', color: 2, more: false, dots: [[10, 20], [500, 300.25]] }); assert.ok(isStroke(LINE)); assert.ok(isStroke('f3')); assert.equal(readStroke(LINE.toUpperCase()[0] + LINE.slice(1)).more, true);
  for (const no of ['', 'b', 'b2', 'b9AAAA', 'q2AAAA', 'b2AAA', 'f3AAAA', 'F3', 'b2AA<>', 5, null, {}, 'b2' + 'AAAA'.repeat(MOST_DOTS + 1)]) assert.ok(!isStroke(no), String(no).slice(0, 20));
  assert.ok(('b2' + 'AAAA'.repeat(MOST_DOTS)).length + 60 < 2048, 'the longest stroke fits into one message');
  assert.deepEqual(undone(['f1', 'b2AAAA', 'B2AAAA', 'B2AAAA']), ['f1'], 'undo removes all pieces of a long stroke'); assert.deepEqual(undone([]), []); assert.ok(!isPainted(['x0AAAA'])); assert.ok(isPainted(['f2']));
});

test('Each motif of the practice pirates is a correct drawing inside the sheet', () => {
  for (const part of PARTS) { const seen = new Set<number>(); for (let i = 0; i < 40; i++) { const { drawing, motif } = doodle(part, seeded(i + 1), i < 5 ? [...seen] : []); seen.add(motif); assert.ok(drawing.every(isStroke)); assert.ok(letters(drawing) < MOST_LETTERS); assert.ok(drawing.flatMap(s => readStroke(s).dots).every(([x, y]: Dot) => x <= 1024 && y <= HIGH[part] + 60), `${part} ${motif}`); } assert.equal(seen.size, 5, 'at first all motifs are different'); }
});

test('The candle waits for the first stroke of everybody, but not forever', () => {
  const e = new Yard('ab').paint('ab', false).wait(FIRST_LIGHT - .2); assert.equal(e.y.state().lit, null, 'first he gives the command'); e.wait(.3); assert.ok(e.y.state().lit);
  const a = new Yard('ab', 'z').wait(FIRST_LIGHT + .2); assert.equal(a.y.state().lit, null); assert.deepEqual(a.y.state().waiting, ['a', 'b']); a.paint('a', false).wait(.1); assert.equal(a.y.state().lit, null); a.paint('b', false).wait(.1); const { lit, out } = a.y.state(); assert.ok(lit); assert.ok(Math.abs(out! - lit - BURNS.hull) < .001);
  a.wait(BURNS.hull + GRACE - .3); assert.equal(a.y.step, 'draw'); a.wait(.5); assert.equal(a.y.step, 'vote'); assert.equal(a.y.drafts.length, 3);
  const b = new Yard('ab').wait(LATEST_LIGHT - .2); assert.equal(b.y.state().lit, null); b.wait(.4); assert.ok(b.y.state().lit);
  const c = new Yard('ab').wait(FIRST_LIGHT); c.crew[1]!.here = false; c.paint('a', false).wait(.1); assert.ok(c.y.state().lit, 'nobody waits for a phone that is away');
});

test('When all are ready the crew does not wait for the candle', () => {
  const a = new Yard('abc').wait(1).paint('abc').wait(FIRST_LIGHT + EXPLAINS - 1.2); assert.equal(a.y.step, 'draw', 'Krakeel finishes what he says about the candle'); a.wait(.4); assert.equal(a.y.step, 'vote');
  const d = new Yard('ab').paint('a').wait(CALLS + 1).paint('b').wait(CALLED + EXPLAINS - CALLS - 1.2); assert.equal(d.y.step, 'draw', 'he has called somebody first'); d.wait(.4); assert.equal(d.y.step, 'vote');
  const b = new Yard('ab').paint('ab'); b.y.ready('a', 0, false); b.wait(FIRST_LIGHT + EXPLAINS + 1); assert.equal(b.y.step, 'draw', 'somebody wants to change something'); b.y.ready('a', 0, true); b.wait(.1); assert.equal(b.y.step, 'vote');
});

test('When the candle is out every drawing counts, also without “ready”', () => {
  const a = new Yard('abc').wait(1).paint('ab', false).paint('c').wait(FIRST_LIGHT), { out } = a.y.state(); a.crew[1]!.here = false; a.wait(out! + GRACE / 2 - a.t); assert.equal(a.y.step, 'draw');
  a.y.stroke('a', 0, LINE); a.wait(GRACE, 'vote'); assert.deepEqual(a.y.drafts.map(d => d.id).sort(), ['a', 'b', 'c'], 'also the drawing of a phone that is away'); assert.equal(a.y.drafts[a.of('a')]!.drawing.length, 2, 'the last stroke comes a moment late, but it counts');
});

test('One nail for each player, never for the own part, and the most nails win', () => {
  const a = new Yard('abcd').paint('abcd').wait(9, 'vote'), { y } = a; assert.deepEqual(y.state().authors, [], 'nobody knows who made what');
  assert.equal(y.vote('a', 0, a.of('a')), false); assert.equal(y.vote('a', 0, 9), false); assert.equal(y.vote('a', 1, a.of('b')), false); assert.equal(y.vote('a', 0, '1'), false); assert.equal(y.vote('b', 0, a.of('a')), true); assert.deepEqual(y.state().nails, []); assert.deepEqual(y.state().voted, ['b']);
  y.vote('a', 0, a.of('c')); y.vote('a', 0, a.of('b')); y.vote('c', 0, a.of('b')); y.vote('d', 0, a.of('b')); a.wait(20, 'nails'); const s = y.state(); assert.equal(s.authors[s.winner!], 'b'); assert.equal(s.nails.length, 4); assert.equal(s.tie, null); assert.equal(y.phone('b').nails, 3);
  assert.equal(yardMood('b', s, s.at + 1.5), 'grim'); assert.equal(yardMood('b', s, s.at + 6), 'joy');
  a.wait(20, 'build'); assert.deepEqual(y.ship.hull, y.drafts[a.of('b')]!.drawing); assert.equal(y.captain, 'b'); a.wait(BUILD.end + .2); assert.equal(y.round, 1); assert.equal(y.part, 'sail'); assert.ok(y.state().lit, 'from now on the candle burns at once'); assert.equal(y.stroke('a', 0, LINE), false, 'too late for the hull');
});

test('With equal nails the captain decides, and before there is one, Krakeel does', () => {
  const a = new Yard('ab').paint('ab').wait(9, 'vote'), { y } = a; y.vote('a', 0, a.of('b')); y.vote('b', 0, a.of('a')); a.wait(30, 'nails'); assert.equal(y.state().tie, 'coin'); a.wait(30, 'build'); const captain = y.captain!, other = captain === 'a' ? 'b' : 'a';
  a.wait(9, 'draw').paint('ab').wait(9, 'vote'); y.vote('a', 1, a.of('b')); y.vote('b', 1, a.of('a')); a.wait(30, 'nails'); const s = y.state(); assert.equal(s.tie, 'captain'); assert.equal(s.authors[s.winner!], other, 'the captain cannot choose the own part');
});

test('Nobody has to vote, and nobody has to paint', () => {
  const a = new Yard('ab').paint('ab').wait(9, 'vote').wait(hungAt(2) + CHOOSE - .3); assert.equal(a.y.step, 'vote'); a.wait(.6); assert.equal(a.y.step, 'nails'); assert.ok(a.y.state().winner !== null);
  const b = new Yard('ab').wait(LATEST_LIGHT + BURNS.hull + GRACE + 1); assert.equal(b.y.step, 'nails'); assert.deepEqual(b.y.state().authors, [null], 'Krakeel paints it himself'); b.wait(20, 'build'); assert.ok(b.y.ship.hull); assert.equal(b.y.captain, null);
  const c = new Yard('a').paint('a').wait(9, 'nails'); assert.equal(c.y.step, 'nails', 'a single draft wins without a vote'); assert.deepEqual(c.y.state().authors, ['a']);
});

test('With practice pirates the ship is ready after five parts, and the crew has a captain', () => {
  const a = new Yard('', 'wxyz'); a.wait(500, 'launch'); assert.deepEqual(Object.keys(a.y.ship).sort(), [...PARTS].sort()); assert.ok(a.y.captain); assert.ok(!a.y.finished); a.wait(LAUNCH.end + .1); assert.ok(a.y.finished);
  const b = new Yard('a', 'z').wait(2); assert.ok(b.y.leave()); assert.ok(!b.y.leave()); b.wait(LEAVE + .1); assert.ok(b.y.finished);
});

test('The sheet has an end, and undo makes room again', () => {
  const y = new Yard('a').y, long = 'c1' + 'AAAA'.repeat(MOST_DOTS); let n = 0; while (fits(y.drawing('a'), long)) { y.stroke('a', 0, long); n++; } y.stroke('a', 0, long); assert.equal(y.drawing('a').length, n); y.undo('a', 0); assert.equal(y.drawing('a').length, n - 1);
  y.ready('a', 0, true); y.undo('a', 0); const e = new Yard('a').y; e.stroke('a', 0, LINE); e.ready('a', 0, true); assert.equal(e.undo('a', 0), true); assert.equal(e.phone('a').done, false, 'who takes a stroke away goes on'); assert.equal(e.ready('a', 0, true), false, 'an empty sheet is not ready');
});

test('Krakeel finishes each sentence before the next thing happens', () => {
  // The voices are MP3 files with a constant bit rate of 56 kbit/s, so the size tells the length. The speaker waits .2 s after each one. A line with a name has no recording.
  const long = (k: Line) => statSync(new URL(`../src/games/shipyard/voices/${k}.mp3`, import.meta.url)).size * 8 / 56_000 + .2, call = (text: string) => 1.6 + text.length * .055, name = 'Kapitän Wolfga';
  const until = (from: number, k: Line | number, to: number, what: string) => { const n = typeof k === 'number' ? k : long(k); assert.ok(from + n <= to, `${what}: ${from} + ${n.toFixed(2)} > ${to}`); }; assert.equal(Object.keys(LINES).length, 23); assert.equal(name.length, 14, 'the longest name');
  for (const k of ['w1', 'w2', 'w3', 'w4', 'w19'] as const) until(COMMAND, k, LEAST_DRAW, k); until(CALLS, call(`${name}! Mal einfach drauflos!`), CALLED, 'call'); assert.ok(CALLED < LATEST_LIGHT); until(COMMAND, 'w1', FIRST_LIGHT, 'w1'); until(0, 'w22', EXPLAINS, 'w22'); until(0, 'w8', WARNS_FOR, 'w8'); assert.ok(WARNS_FOR < WARNING);
  for (const k of ['w5', 'w6', 'w7', 'w20', 'w23'] as const) until(ASKS, k, LEAST_VOTE, k); until(tieAt(3), 'w9', revealAt(3, true), 'w9'); until(tieAt(3), 'w10', revealAt(3, true), 'w10'); until(.2, 'w11', nailsEnd(0, false), 'w11'); until(.25, call(`Das ist von ${name}!`), NAMES_FOR, 'name'); assert.ok(NAIL.from > .5);
  for (const k of ['w12', 'w13', 'w14', 'w21'] as const) until(BUILD.say, k, BUILD.gold, k); assert.ok(BUILD.gold + 1.6 < BUILD.end);
  until(LAUNCH.tada, 'w15', LAUNCH.name, 'w15'); until(LAUNCH.name, call(`${name} tauft sie! Als Kapitän auf Probe.`), LAUNCH.throws + .5, 'baptism'); until(LAUNCH.name, 'w17', LAUNCH.throws, 'w17'); until(LAUNCH.say, 'w16', LAUNCH.call, 'w16'); until(LAUNCH.call, 'w18', LAUNCH.board, 'w18');
});
