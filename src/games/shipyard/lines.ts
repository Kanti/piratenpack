// What Krakeel says in the shipyard. Each line has a voice in the folder voices/. tools/voices.py makes it from the same text.
import type { Part } from '../../shared/drawing.ts';

export const LINES = {
  w1: 'Malt eure Planke an! Aus der schönsten bauen wir den Rumpf.',
  w2: 'Jetzt ein Segel! Passend zum Rumpf. Oder absichtlich nicht.',
  w3: 'Eine Flagge! Alle anderen Piraten sollen zittern!',
  w4: 'Und vorne dran eine Galionsfigur! So schön wie ich!',
  w5: 'Pinsel weg! Wählt das beste Teil. Aber nicht euer eigenes!',
  w6: 'Und? Welches nageln wir an?',
  w7: 'Schön ist anders. Aber eins davon müssen wir nehmen.',
  w8: 'Die Kerze ist fast aus! Beeilung!',
  w9: 'Gleich viele Nägel! Dann entscheidet die Münze.',
  w10: 'Gleich viele Nägel! Der Nagel vom Kapitän zählt doppelt.',
  w11: 'Keiner malt? Dann mache ich das eben selbst!',
  w12: 'Hält! Und die Dublonen hast du dir verdient.',
  w13: 'Sitzt! Hier sind deine Dublonen.',
  w14: 'Angenagelt! Dafür gibt es Dublonen.',
  w15: 'Tada! Die Rostige Möwe! Jetzt ist sie wirklich ein Schiff!',
  w16: 'Kapitän wird man nicht durch Malen. Kapitän ist, wer das Ruder hält.',
  w17: 'Dann taufe ich sie eben selbst!',
  w18: 'Alle an Bord! Und dann ab ins Wasser!',
  w19: 'Und jetzt Kanonen! Damit uns keiner mehr auslacht!',
  w20: 'Und welche davon macht am meisten Krach?',
  w21: 'Das kracht! Dafür gibt es Dublonen.',
  w22: 'Die Kerze brennt! Ihr habt nur so lange Zeit, bis sie aus ist.',
};
export type Line = keyof typeof LINES;
/** His command for each part. It is all that he explains. */
export const COMMANDS: Record<Part, Line> = { hull: 'w1', sail: 'w2', flag: 'w3', figure: 'w4', cannon: 'w19' };
