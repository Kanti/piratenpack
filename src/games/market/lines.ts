// The market at the quay. The first letter tells who speaks: k Krakeel, t the trader, e Ironteeth. tools/voices.py makes a recording of each line.
import type { Gear } from '../show/night.ts';

export const LINES = {
  k201: 'Sie schwimmt! Ich habe nie daran gezweifelt.',
  k202: 'Aber der Laderaum ist leer. Da wohnt nur eine Ratte.',
  k203: 'Pssst! Wer schleicht da um unser Schiff herum?',
  k204: 'Weg ist er! Der rennt schneller als eine Ratte.',
  k205: 'Er schreibt etwas in ein kleines Buch. Merkt euch seinen Mantel!',
  k206: 'Na gut. Aber er hat ein paar Dublonen verloren. Die nehmen wir!',
  k207: 'Das da ist Schlotter. Er hat alles, was wir brauchen. Und er hat Angst vor Lärm.',
  k208: 'Also brüllt in eure Handys, so laut ihr könnt!',
  k209: 'Kraaa! Das hat gesessen. Jetzt zittert sogar sein Bart.',
  k210: 'War das ein Schrei oder ein Schluckauf? Egal, es reicht.',
  k211: 'Je mehr Angst er vor euch hat, desto mehr könnt ihr bieten. Bietet geheim!',
  k212: 'Das goldene Fernrohr! Das beste Stück auf dem ganzen Markt!',
  k213: 'Kapitän Eisenzahn! Der schlimmste Pirat auf allen Meeren.',
  k214: 'Woher wusste er, dass wir hier sind?',
  k215: 'Ab in die Taverne! Dort kennt bestimmt jemand den Weg zum Gold.',
  t201: 'B-bitte nicht schreien! Ich g-gebe nichts her!',
  t202: 'N-nimm es! Nimm es und geh!',
  t203: 'Schon gut, schon gut! Es g-gehört dir!',
  t204: 'Und mein Mittagessen? W-wollt ihr das auch noch?',
  t205: 'Keiner? D-dann behalte ich es. Puh!',
  t206: 'Ich habe nur noch dieses hier. Es ist ein b-bisschen verbeult.',
  e201: 'Das goldene Fernrohr. Das nehme ich.',
  e202: 'Ihr habt geboten? Wie niedlich.',
  e203: 'Schrei nur. Auf See hört dich keiner.',
  e204: 'Das werdet ihr bereuen! Ich rieche nach Hering!',
  e205: 'Landratten. Die sind nicht einmal eine Kugel wert.',
  k221: 'Ein Kompass! Der hilft beim Kampf um das Steuerrad.',
  k222: 'Eine Flasche Rum! Die hilft zwischen den Riffen.',
  k223: 'Ein Ölmantel! Der hilft im Sturm.',
  k224: 'Eine Augenklappe! Die hilft beim Zoll.',
  k225: 'Papageienfutter! Das hilft bei meiner Tante. Fragt nicht.',
  k226: 'Ein Säbel! Der hilft gegen Verräter.',
  k227: 'Ein Fass Pulver! Das hilft gegen Eisenzahn.',
  k228: 'Ein Glücksamulett! Das hilft gegen Flüche.',
  k229: 'Ein Dietrich! Der hilft in dunklen Höhlen.',
  k230: 'Ein Fetzen Schatzkarte! Der hilft ganz am Ende.',
};
export type Line = keyof typeof LINES;

export interface Good { name: string; helps: string; line: Line | null }
/** What the trader sells. Each thing helps in exactly one later chapter. */
export const GOODS: Record<Gear, Good> = {
  compass: { name: 'Kompass', helps: 'Vorsprung im Kampf ums Steuerrad', line: 'k221' },
  telescope: { name: 'Fernrohr', helps: 'Länger freie Sicht im Nebel', line: null },
  rum: { name: 'Flasche Rum', helps: 'Eine Planke mehr im Riff', line: 'k222' },
  oilskin: { name: 'Ölmantel', helps: 'Im Sturm macht sich eine Arbeit von selbst', line: 'k223' },
  eyepatch: { name: 'Augenklappe', helps: 'Beim Zoll in eine fremde Kiste sehen', line: 'k224' },
  parrotFood: { name: 'Papageienfutter', helps: 'Bei Tante Kreischa eine Farbe überspringen', line: 'k225' },
  sabre: { name: 'Säbel', helps: 'Einmal sehen, was jemand eingepackt hat', line: 'k226' },
  powder: { name: 'Fass Pulver', helps: 'Schneller nachladen gegen Eisenzahn', line: 'k227' },
  amulet: { name: 'Glücksamulett', helps: 'Schützt einmal vor einem Fluch', line: 'k228' },
  lockpick: { name: 'Dietrich', helps: 'Ein Hinweis mehr in der Höhle', line: 'k229' },
  mapScrap: { name: 'Fetzen Schatzkarte', helps: 'Die Schatztruhe länger sehen', line: 'k230' },
};
