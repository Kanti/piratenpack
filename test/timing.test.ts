import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import test from 'node:test';
import { SHOUTS, type Line } from '../src/games/reef-slalom/lines.ts';
import { ALONE, ANCHOR_DOWN, BOARDING, CUES, DARK, DONE, FIRST_CALL, GOLD, LINE_UP, PUSH_OFF, RACE_FROM, THROUGH, filmTime } from '../src/games/reef-slalom/timing.ts';

const shout = (k: string) => statSync(new URL(`../src/games/reef-slalom/voices/${k}.mp3`, import.meta.url)).size / 7000 / .8;   // the lowest voice is the slowest
/** The voices have a constant 56 kbit/s, so the size gives the length. The tail of an mp3 file makes this a little too long. */
const seconds = (k: Line) => statSync(new URL(`../src/games/reef-slalom/voices/${k}.mp3`, import.meta.url)).size / 7000;
const fits = (from: number, k: Line, to: number, what: string) => assert.ok(from + seconds(k) + .1 <= to, `${k} starts at ${from}, takes ${seconds(k).toFixed(2)} s, but ${what} comes at ${to}`);

test('In the film Krakeel finishes each sentence before the next one starts', () => {
  for (let i = 1; i < CUES.length; i++) fits(CUES[i - 1]![0], CUES[i - 1]![1], CUES[i]![0], CUES[i]![1]);
  const [from, line] = CUES[CUES.length - 1]!; fits(from, line, RACE_FROM, 'the race'); fits(from, line, FIRST_CALL, 'the first call');
  const at = (k: Line) => CUES.find(c => c[1] === k)![0]; assert.ok(at('r3') <= ANCHOR_DOWN, 'the command comes before the anchor falls'); assert.ok(at('r4') > PUSH_OFF && at('r4') < LINE_UP, 'he explains the tilt while the boats already react');
});

test('In the ending each sentence is over before the next thing happens', () => {
  fits(THROUGH.say, 'r7', GOLD, 'the gold'); fits(GOLD, 'r11', BOARDING, 'the jump back on the ship'); fits(GOLD, 'r11', THROUGH.storm, 'the storm'); fits(THROUGH.storm + DARK, 'r8', THROUGH.end, 'the end');
  // Alone the ship needs some time through the last rocks. The clock of the ending starts later than the crash, never before the cut is over.
  fits(ALONE.say, 'r12', ALONE.cutTo + DONE, 'the next sentence'); fits(DONE, 'r13', ALONE.storm + DARK, 'the dark sky'); fits(ALONE.storm + DARK, 'r8', ALONE.end, 'the end');
});

test('The film never stops and never jumps', () => {
  for (let t = -5; t < 40; t += .05) { const step = filmTime(t + .05) - filmTime(t); assert.ok(step > .04 && step < .0501, `at ${t}`); }
});

test('A pirate never shouts into the next sentence of the ending', () => {
  for (const k of Object.keys(SHOUTS)) assert.ok(shout(k) < 2.2, `${k} is too long for the race`);
  for (const E of [THROUGH, ALONE]) for (const k of ['s4', 's8', 's9']) assert.ok(E.storm - .9 + shout(k) < E.storm + DARK, k);
  assert.ok(GOLD + seconds('r11') < THROUGH.storm - .9 && DONE + seconds('r13') < ALONE.storm - .9, 'Krakeel is quiet before the shout');
});
