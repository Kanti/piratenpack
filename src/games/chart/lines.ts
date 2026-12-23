// The chart between the stations. k: Krakeel
import type { Station } from '../evening.ts';

export const LINES = {
  k1701: 'Das ist unsere Karte. Viel drauf ist nicht. Von da kam ja noch nie einer zurück!',
  k1702: 'Und das sind eure Steckbriefe. Wer die meisten Dublonen hat, hängt ganz vorne!',
  k1703: 'Leinen los! Erst mal geradeaus. Da kann ja nichts passieren.',
  k1704: 'Kurs nach Norden, in den Nebel. Wer noch etwas beichten will: jetzt.',
  k1705: 'Kurs nach Süden, zu den Haien. Die freuen sich über Besuch.',
  k1706: 'Also außen herum. Das dauert ewig. Bis dahin bin ich alt und grau.',
  k1707: 'Ab in den Hafen der Marine! Versteckt schon mal alles, was euch nicht gehört.',
  k1708: 'Seht ihr das schwarze Schiff da hinten? Fährt das etwa hinter uns her?',
  k1709: 'Das schwarze Schiff ist schon wieder da! Woher kennt der unseren Weg?',
  k1710: 'Die Schatzinsel. Es gibt sie wirklich! Äh, ich meine: Habe ich doch immer gesagt.',
} as const;
export type Line = keyof typeof LINES;

/** What Krakeel says on the way to each station */
export const ON_THE_WAY: Partial<Record<Station, Line>> = { wheel: 'k1703', fog: 'k1704', reef: 'k1705', storm: 'k1706', customs: 'k1707', glitter: 'k1708', spy: 'k1709', cave: 'k1710' };
