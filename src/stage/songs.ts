// The songs. Each place has some of them, and after a while the next one starts. Drunken Sailor is a very old shanty, the others are our own.

/** Where a song belongs: the tavern, work in a harbour, the night, the chart, a calm scene at sea, or a race */
export type Place = 'tavern' | 'work' | 'night' | 'sail' | 'calm' | 'race';
export type Lead = 'lute' | 'accordion' | 'whistle' | 'fiddle';
export interface Chord { root: number; third: number }
/** bar: eighth notes in one bar, 8 for a march and 6 for a jig. tune: one note for each eighth, 0 is a pause. long: how many eighths each note lasts. chords: one for each half of a bar */
export interface Song { name: string; bar: 6 | 8; lead: Lead; tune: readonly number[]; long: readonly number[]; chords: readonly Chord[] }

const STEPS: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** "c d ." means two notes and a pause. Small letters are the middle octave, capital letters the one below, and ' is the one above. */
export function notes(text: string): number[] {
  return text.split(/[\s|]+/).filter(Boolean).map(t => { if (t === '.') return 0; const q = /^([a-gA-G])([#b]?)('*)$/.exec(t); if (!q) throw new Error(`Not a note: ${t}`); const low = q[1]!.toLowerCase(); return (q[1] === low ? 60 : 48) + STEPS[low]! + (q[2] === '#' ? 1 : q[2] === 'b' ? -1 : 0) + 12 * q[3]!.length; });
}
/** "Dm C" means two chords. Each root is between C and B in the low octave. */
export function chords(text: string): Chord[] {
  return text.split(/[\s|]+/).filter(Boolean).map(t => { const q = /^([A-G])(b?)(m?)$/.exec(t); if (!q) throw new Error(`Not a chord: ${t}`); return { root: 36 + STEPS[q[1]!.toLowerCase()]! - (q[2] ? 1 : 0), third: q[3] ? 3 : 4 }; });
}
function song(name: string, bar: 6 | 8, lead: Lead, tune: string, under: string): Song { const T = notes(tune); return { name, bar, lead, tune: T, long: T.map((n, i) => { if (!n) return 0; let k = 1; while (k < bar && i + k < T.length && !T[i + k]) k++; return k; }), chords: chords(under) }; }

const MOEWE = 'd . f a . g f . | e c . e g . f e | d . f a . d\' c\' . | a f g . e . d . |', MOEWE_CHORDS = 'Dm Dm C C Dm Bb A Dm';
const gull = (lead: Lead) => song('Die rostige Möwe', 8, lead, `${MOEWE} ${MOEWE} a . a c' . a g . | f . f a . g f . | e . g c' . g e . | d f e c# . e d . | a . a c' . a g . | f . f a . d' c' . | bb a g f e . c# . | d . . . d . . .`, `${MOEWE_CHORDS} ${MOEWE_CHORDS} F F Dm Dm C C Dm A F F Dm Bb Gm A Dm Dm`);
const drunken = (lead: Lead) => song('Drunken Sailor', 8, lead, "a . a a a . a a | a . d . f . a . | g . g g g . g g | g . c . e . g . | a . a a a . a a | a . b . c' . d' . | c' . a . g . e . | d . . . d . . . | a . . . a . . a | a . d . f . a . | g . . . g . . g | g . c . e . g . | a . . . a . . a | a . b . c' . d' . | c' . a . g . e . | d . . . d . . .", 'Dm Dm Dm Dm C C C C Dm Dm Dm Dm C C Dm Dm Dm Dm Dm Dm C C C C Dm Dm Dm Dm C C Dm Dm');
const jig = (lead: Lead) => song('Bertas Holzbein', 6, lead, "d . f a . f | g . e c . e | f . a d' . a | g . f e . . | d . f a . f | g . e c . e | f . d e . c# | d . . d . . | d' . d' d' . a | c' . a g . . | f . g a . c' | a . g e . . | d' . d' d' . a | c' . a g . e | f . d e . c# | d . . d . .", 'Dm Dm C C Dm Dm C A Dm Dm C C Dm A Dm Dm Dm Dm F C F F F C Dm Dm F C Dm A Dm Dm');
const march = (lead: Lead) => song('Elf Mann und ein Huhn', 8, lead, "c . f f . g a . | a . g f . g . . | a . a bb . a g . | g . f e . c . . | c . f f . g a . | c' . a f . d . . | e . f g . bb a g | f . . . f . . .", 'F F F C F Bb C C F F F Dm C C F F');
const haul = (lead: Lead) => song('Zieht an, ihr faulen Hunde', 8, lead, "d . d d f . g . | a . . a g . f . | g . g g e . f . | g . . . . . . . | d . d d f . g . | a . c' . a . g . | f . e . d . c# . | d . . . . . . .", 'Dm Dm Dm C C C C C Dm Dm F F Dm A Dm Dm');
const wide = (lead: Lead) => song('Hinter dem Horizont', 8, lead, "d . . a . . g . | f . . e f . d . | c . . g . . f . | e . . d e . c# . | d . . a . . c' . | d' . . c' a . f . | g . f . e . c# . | d . . . . . . .", 'Dm Dm Bb Bb C C A A Dm Dm Bb F Gm A Dm Dm');
const letter = (lead: Lead) => song('Ein Brief nach Hause', 8, lead, "a . g f . g a . | f . . d . . . . | bb . a g . a bb . | g . . e . . . . | c' . bb a . bb c' . | a . . f . . g . | a . g f . e c# . | d . . . . . . .", 'Dm Dm Dm Dm Gm Gm C C F F Dm Dm A A Dm Dm');
const lullaby = song('Schlaf, du Halunke', 6, 'lute', "a . . f . . | g . . e . . | f . . d . e | f . . . . . | a . . c' . . | bb . . g . . | a . g f . e | d . . . . .", 'Dm Dm C C Bb Bb F F F F Gm Gm A A Dm Dm');
const sails = song('Segel am Rand der Karte', 6, 'accordion', "d . f a . a | g . e c . e | f . a d' . c' | a . . . . a | bb . a g . f | a . f d . f | e . f e . c# | d . . . . .", 'Dm Dm C C F Bb F F Gm Gm Dm Dm A A Dm Dm');
const calmSea = song('Rückenwind', 6, 'whistle', "c . f f . g | a . f c . . | d . g g . a | bb . g d . . | c' . a f . a | g . e c . e | f . g e . c | f . . . . .", 'F F F F Gm Gm Bb Gm F F C C F C F F');
const islands = song('Die Insel ohne Namen', 6, 'fiddle', "d . a a . g | f . g a . . | c . g g . f | e . f g . . | d . a a . g | f . a d' . . | c' . a g . e | d . . . . .", 'Dm Dm F F C C C C Dm Dm Dm Bb F C Dm Dm');
const gallop = song('Volle Fahrt', 8, 'fiddle', "d d f d a d f d | c c e c g c e c | d d f d a d c' a | g f e c d . . . | d d f d a d f d | c c e c g c e c | f f a f d' a f a | g e c# e d . . . | d' . a f d' . a f | c' . g e c' . g e | bb . f d bb . f d | a e c# e a . . . | d' . a f d' . a f | c' . g e c' . g e | bb a g f e g f e | d . . . d . . .", 'Dm Dm C C Dm Dm C Dm Dm Dm C C Dm Dm A Dm Dm Dm C C Bb Bb A A Dm Dm C C Bb A Dm Dm');

export const SONGS: Record<Place, readonly Song[]> = {
  tavern: [gull('accordion'), drunken('fiddle'), jig('whistle'), march('accordion')], work: [haul('lute'), gull('lute'), march('whistle'), drunken('accordion')], night: [lullaby, letter('lute'), gull('lute')],
  sail: [sails, calmSea, islands], calm: [gull('lute'), wide('fiddle'), letter('whistle'), islands], race: [gull('lute'), drunken('fiddle'), gallop, wide('lute')],
};
/** After so many seconds the next song waits only for the end of this one. */
export const PLAYS = 50;

/** Chooses the songs. No song comes twice in a row, also when the place changes. */
export class Jukebox {
  private place: Place | null = null; private i = 0; private played = 0; private turn = new Map<Place, number>(); song: Song = SONGS.tavern[0]!;
  constructor(private random: () => number = Math.random) { }
  /** The place of the next eighth in the song. Below 0 there is only the bass, for one bar. seconds: how long the eighth before was */
  next(place: Place, seconds: number): number {
    this.played += seconds; if (place !== this.place) { this.place = place; this.change(place); this.i = 0; } else if (++this.i >= this.song.tune.length) { this.i = 0; if (this.played > PLAYS) { this.change(place); this.i = -this.song.bar; } } return this.i;
  }
  /** Starts the song again, for example after a silence */
  again(): void { this.i = -1; }
  private change(place: Place): void { const L = SONGS[place]; let k = this.turn.get(place) ?? Math.floor(this.random() * L.length); if (L[k % L.length]!.name === this.song.name && this.played > 0) k++; this.song = L[k % L.length]!; this.turn.set(place, k + 1); this.played = 0; }
}
