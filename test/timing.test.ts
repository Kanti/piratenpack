import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import test from 'node:test';
import type { Line as HarborLine } from '../src/games/harbor/lines.ts';
import * as H from '../src/games/harbor/timing.ts';
import { SHOUTS, type Line } from '../src/games/reef-slalom/lines.ts';
import { ALONE, ANCHOR_DOWN, ANCHOR_UP, CUES, DARK, FIRST_CALL, LINE_UP, PUSH_OFF, RACE_FROM, THROUGH, filmTime } from '../src/games/reef-slalom/timing.ts';

const shout = (k: string) => statSync(new URL(`../src/games/reef-slalom/voices/${k}.mp3`, import.meta.url)).size / 7000 / .8;   // the lowest voice is the slowest
/** The voices have a constant 56 kbit/s, so the size gives the length. The tail of an mp3 file makes this a little too long. */
const seconds = (k: Line) => statSync(new URL(`../src/games/reef-slalom/voices/${k}.mp3`, import.meta.url)).size / 7000;
const fits = (from: number, k: Line, to: number, what: string) => assert.ok(from + seconds(k) + .1 <= to, `${k} starts at ${from}, takes ${seconds(k).toFixed(2)} s, but ${what} comes at ${to}`);

test('In the film Krakeel finishes each sentence before the next one starts', () => {
  for (let i = 1; i < CUES.length; i++) fits(CUES[i - 1]![0], CUES[i - 1]![1], CUES[i]![0], CUES[i]![1]);
  const [from, line] = CUES[CUES.length - 1]!; fits(from, line, RACE_FROM, 'the race'); fits(from, line, FIRST_CALL, 'the first call');
  const at = (k: Line) => CUES.find(c => c[1] === k)![0]; assert.ok(at('r3') <= ANCHOR_DOWN, 'the command comes before the anchor falls'); assert.ok(at('r4') > PUSH_OFF && at('r4') < LINE_UP, 'he explains the tilt while the boats already react');
  assert.ok(at('r21') <= ANCHOR_UP && ANCHOR_UP < at('r4'), 'the anchor goes up when he says that the ship follows');
});

test('In the ending each sentence is over before the next thing happens', () => {
  fits(THROUGH.say, 'r7', THROUGH.gold, 'the gold'); fits(THROUGH.gold, 'r11', THROUGH.boarding, 'the jump back on the ship'); fits(THROUGH.gold, 'r11', THROUGH.storm, 'the storm'); fits(THROUGH.storm + DARK, 'r8', THROUGH.end, 'the end');
  // Without a boat the ship needs some time through the last rocks. The clock of the ending starts long after it set sail.
  fits(ALONE.say, 'r12', ALONE.brave, 'the next sentence'); fits(ALONE.brave, 'r23', ALONE.sail + 2.5 + ALONE.done, 'the next sentence'); fits(ALONE.done, 'r13', ALONE.gold, 'the gold'); fits(ALONE.gold, 'r11', ALONE.storm, 'the storm'); fits(ALONE.storm + DARK, 'r8', ALONE.end, 'the end');
});

test('In the intro Berta and Krakeel finish each sentence before the next thing happens', () => {
  const takes = (k: HarborLine) => statSync(new URL(`../src/games/harbor/voices/${k}.mp3`, import.meta.url)).size / 7000, { CUES } = H, at = (k: HarborLine) => CUES.find(c => c[1] === k)![0];
  const fits = (k: HarborLine, to: number, what: string) => assert.ok(at(k) + takes(k) + .1 <= to, `${k} takes ${takes(k).toFixed(2)} s, but ${what} comes at ${to}`);
  for (let i = 1; i < CUES.length; i++) fits(CUES[i - 1]![1], CUES[i]![0], CUES[i]![1]);
  fits('b7', H.DOOR, 'the door'); fits('h4', H.TO_THE_SHIP, 'the way to the ship'); fits('h5', H.CRACK, 'the crack'); fits('h7', H.PLANKS, 'the planks'); assert.ok(H.PLASH < at('h6') && H.LANDS < at('h1') && H.AT_THE_SHIP < at('h5'));
  assert.ok(H.RUN + 9 * H.RUN_GAP + H.RUN_FOR <= H.SLAM + .1, 'all ten are outside before the door closes'); assert.ok(H.ON_THE_PHONES + 2 < H.CURTAIN, 'time to read the phone');
});

test('The film never stops and never jumps', () => {
  for (let t = -5; t < 40; t += .05) { const step = filmTime(t + .05) - filmTime(t); assert.ok(step > .013 && step < .0501, `at ${t}`); }
});

test('A pirate never shouts into the next sentence of the ending', () => {
  for (const k of Object.keys(SHOUTS)) assert.ok(shout(k) < 2.2, `${k} is too long for the race`);
  for (const E of [THROUGH, ALONE]) for (const k of ['s4', 's8', 's9']) assert.ok(E.storm - .9 + shout(k) < E.storm + DARK, k);
  assert.ok(THROUGH.gold + seconds('r11') < THROUGH.storm - .9 && ALONE.gold + seconds('r11') < ALONE.storm - 1.2, 'Krakeel is quiet before the shout');
});
