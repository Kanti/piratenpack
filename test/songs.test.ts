// The songs: Each one fills its bars, and the next one comes after a while.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Jukebox, PLAYS, SONGS, notes, type Place } from '../src/stage/songs.ts';

const PLACES = Object.keys(SONGS) as Place[];
test('Each song fills its bars and has a chord for each half of a bar', () => {
  assert.deepEqual(notes("c . C# | Bb d'"), [60, 0, 49, 58, 74]); assert.throws(() => notes('h'));
  for (const p of PLACES) { assert.ok(SONGS[p].length >= 3, p); assert.equal(new Set(SONGS[p].map(s => s.name)).size, SONGS[p].length); for (const s of SONGS[p]) { assert.equal(s.tune.length % s.bar, 0, s.name); assert.equal(s.chords.length, s.tune.length / (s.bar / 2), s.name); assert.ok(s.tune.every(n => n === 0 || n >= 55 && n <= 79), s.name); assert.ok(s.chords.every(c => c.root >= 36 && c.root < 48), s.name); } }
});
test('After a while the next song starts, and no song comes twice in a row', () => {
  for (const p of PLACES) for (const first of [0, .5, .99]) { const box = new Jukebox(() => first), heard: string[] = []; let since = 0; for (let t = 0; t < 400; t += .2) { const i = box.next(p, .2); since += .2; assert.ok(i >= -box.song.bar && i < box.song.tune.length); if (box.song.name !== heard.at(-1)) { if (heard.length) { assert.ok(since > PLAYS); assert.equal(i, -box.song.bar, 'one bar without the melody'); } heard.push(box.song.name); since = 0; } } assert.equal(new Set(heard).size, SONGS[p].length, p); }
});
test('A new place starts with an other song', () => { const box = new Jukebox(() => 0); let was = ''; for (let k = 0; k < 40; k++) { box.next(PLACES[k % PLACES.length]!, .2); assert.notEqual(box.song.name, was); was = box.song.name; for (let i = 0; i < 9; i++) box.next(PLACES[k % PLACES.length]!, .2); } });
