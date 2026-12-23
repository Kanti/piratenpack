// What the oracle asks. Each riddle has exactly one answer that is right. The other questions come from the evening itself.
import type { Moment } from '../show/night.ts';
import { LINES, type Line } from './lines.ts';

/** line: the recording. text: on the board. more: a second text, when the recording does not say everything */
export interface Question { line: Line | null; text: string; right: string; wrong: readonly string[]; more?: string }
export type Level = 'easy' | 'normal' | 'hard';
const R = (line: Line, right: string, ...wrong: string[]): Question => ({ line, text: LINES[line], right, wrong });
export const RIDDLES: Record<Level, readonly Question[]> = {
  easy: [
    R('o1301', 'Der Kamm', 'Der Löffel', 'Der Hut', 'Das Segel'), R('o1302', 'Das Handtuch', 'Das Meer', 'Die Sonne', 'Der Anker'), R('o1303', 'Eine Landkarte', 'Ein Traum', 'Eine Insel', 'Ein Papagei'), R('o1304', 'Die Flasche', 'Der Papagei', 'Der Anker', 'Das Fass'),
    R('o1305', 'Dein Alter', 'Dein Rum', 'Dein Geld', 'Dein Hunger'), R('o1306', 'Dein Name', 'Dein Hut', 'Dein Boot', 'Dein Kopfkissen'), R('o1307', 'Der Tisch', 'Der Krebs', 'Der Pirat', 'Die Schiffsratte'), R('o1308', 'Der Schwamm', 'Das Sieb', 'Das Fischernetz', 'Die Rostige Möwe'),
    R('o1309', 'Ein Versprechen', 'Ein Mast', 'Ein Ei', 'Ein Holzbein'), R('o1310', 'Die Nase', 'Der Stuhl', 'Der Koch', 'Der Hering'), R('o1311', 'Der Kuckuck', 'Die Möwe', 'Der Pelikan', 'Das Huhn'), R('o1312', 'Das Buch', 'Der Anker', 'Das Ruder', 'Die Krake'),
    R('o1313', 'Der Wirbelsturm', 'Das Fernrohr', 'Der Fisch', 'Die Möwe'), R('o1314', 'Die Windmühle', 'Die Libelle', 'Die Möwe', 'Der Papagei'), R('o1315', 'Das Messer', 'Der Wal', 'Der Koch', 'Die Katze'), R('o1316', 'Der Wasserhahn', 'Der alte Hahn', 'Der bunte Hahn', 'Der dicke Hahn'),
    R('o1317', 'Die Warteschlange', 'Die Seeschlange', 'Die Klapperschlange', 'Die Riesenschlange'), R('o1318', 'Der Fahrstuhl', 'Der Küchenstuhl', 'Der Gartenstuhl', 'Der Kinderstuhl'), R('o1319', 'Der Hering', 'Der Rettungsring', 'Der Ohrring', 'Der Ehering'), R('o1320', 'Der Löwenzahn', 'Der Backenzahn', 'Der Goldzahn', 'Der Weisheitszahn'),
    R('o1321', 'Ein R', 'Der Strand', 'Eine Insel', 'Der Horizont'), R('o1322', 'Mit einem T', 'Mit Rum', 'Mit Kaffee', 'Mit Streit'), R('o1323', 'Die Tafel', 'Das Segel', 'Das Handtuch', 'Der Schornstein'), R('o1324', 'Die Uhr', 'Das Schiff', 'Die Schnecke', 'Der Kapitän'),
    R('o1325', 'Dein Schatten', 'Der Anker', 'Der Papagei', 'Der Matrose'), R('o1326', 'Der Schlüssel', 'Der Kapitän', 'Der Koch', 'Der Matrose'), R('o1327', 'Der Handschuh', 'Der Pirat', 'Der Affe', 'Die Krake'), R('o1328', 'Der Purzelbaum', 'Der Apfelbaum', 'Die Buche', 'Die Eiche'),
    R('o1329', 'Die Glühbirne', 'Die grüne Birne', 'Die reife Birne', 'Die gekochte Birne'), R('o1330', 'Der Schneemann', 'Der Steuermann', 'Der Seemann', 'Der Hampelmann'), R('o1331', 'Das Schaukelpferd', 'Das Seepferdchen', 'Das Zirkuspferd', 'Das Rennpferd'), R('o1332', 'Der Fluss', 'Der Koch', 'Das Baby', 'Der Kapitän'),
    R('o1333', 'Der Nagel', 'Der Papagei', 'Der Amboss', 'Die Trommel'), R('o1334', 'Schuppen', 'Haare', 'Läuse', 'Hüte'), R('o1335', 'Der Optiker', 'Der Koch', 'Der Schneider', 'Der Bäcker'), R('o1336', 'Der Spiegel', 'Das Bild', 'Die Uhr', 'Die Schatzkarte'),
  ],
  normal: [
    R('o1401', 'Ein Loch', 'Ein Schatz', 'Ein Fass Rum', 'Ein Kuchen'), R('o1402', 'Dein Schatten', 'Dein Papagei', 'Der Mond', 'Dein Hunger'), R('o1403', 'Eine Kerze', 'Ein Baum', 'Ein Wal', 'Ein Kapitän'), R('o1404', 'Das Echo', 'Der Leuchtturm', 'Der Fisch', 'Der Nebel'),
    R('o1405', 'Ein Sarg', 'Ein Holzbein', 'Ein Kissen', 'Ein Rettungsring'), R('o1406', 'Das Licht', 'Eine Kanonenkugel', 'Ein Enterhaken', 'Eine Möwe'), R('o1407', 'Hähne legen keine Eier', 'Nach links', 'Nach rechts', 'Es bleibt oben liegen'), R('o1408', 'Alle zwölf', 'Einer', 'Zwei', 'Keiner'),
    R('o1409', 'Beides ist gleich schwer', 'Die Federn', 'Die Kanonenkugeln', 'Das weiß keiner'), R('o1410', 'Ein Berg', 'Ein Wal', 'Eine Wolke', 'Ein Pilz'), R('o1411', 'Auf dem zweiten', 'Auf dem ersten', 'Auf dem dritten', 'Auf dem letzten'), R('o1412', 'Eine Briefmarke', 'Eine Flaschenpost', 'Ein Anker', 'Ein Zugvogel'),
    R('o1413', 'Der Buchstabe M', 'Ein Herzschlag', 'Eine Welle', 'Ein Atemzug'), R('o1414', 'Er hat eine Glatze', 'Er läuft sehr schnell', 'Er geht rückwärts', 'Er macht sich klein'), R('o1415', 'Dein Wort', 'Eine Dublone', 'Einen Apfel', 'Einen Brief'), R('o1416', 'Die Luft', 'Ein Strohhalm', 'Eine Socke', 'Ein Blatt Papier'),
    R('o1417', 'Die Zukunft', 'Der Horizont', 'Deine Nase', 'Das Meer'), R('o1418', 'Morgen', 'Die Flut', 'Der Winter', 'Der Regen'), R('o1419', 'Der Pilz', 'Der Storch', 'Der Leuchtturm', 'Der Stuhl'), R('o1420', 'Schläfst du schon?', 'Hast du Hunger?', 'Bist du ein Pirat?', 'Kannst du schwimmen?'),
    R('o1421', 'Einen Traum', 'Das Meer', 'Den Mond', 'Dein Handy'), R('o1422', 'Ein Ring', 'Ein Seil', 'Ein Fluss', 'Ein Buch'), R('o1423', 'Rentner', 'Kapitän', 'Papagei', 'Dublone'), R('o1424', 'Das Streichholz', 'Die Kerze', 'Die Lampe', 'Den Ofen'),
    R('o1425', 'Nirgends, sie leben ja', 'In England', 'In Frankreich', 'Im Meer'), R('o1426', 'Bis zur Mitte', 'Bis zum Ende', 'Hundert Schritte', 'Bis es dunkel wird'), R('o1427', 'Nur einen', 'Zehn', 'Hundert', 'Zwei'), R('o1428', 'Er wird nass', 'Er wird schwarz', 'Er wird blau', 'Er löst sich auf'),
    R('o1429', 'Im Kirchenschiff', 'Im Segelschiff', 'Im Piratenschiff', 'Im Dampfschiff'), R('o1430', 'Die Sechs', 'Die Acht', 'Die Neun', 'Die Null'), R('o1431', 'Sie spielen gegen andere', 'Beide schummeln', 'Eine Karte fehlt', 'Einer schläft ein'), R('o1432', 'Das Wort und', 'Der Mast', 'Die Wolken', 'Der Mond'),
    R('o1433', 'Die Stille', 'Das Glas', 'Der Spiegel', 'Das Fernrohr'), R('o1434', 'Am neunten Tag', 'Am zehnten Tag', 'Am elften Tag', 'Am achten Tag'), R('o1435', 'Keine mehr', 'Neun', 'Zehn', 'Eine'), R('o1436', 'Im Februar', 'Im Januar', 'Im August', 'Im Dezember'),
  ],
  hard: [
    R('o1501', 'Zehn, das Schiff schwimmt', 'Sieben', 'Dreizehn', 'Drei'), R('o1502', 'Eine halbe Dublone', 'Eine Dublone', 'Zwei Dublonen', 'Gar nichts'), R('o1503', 'Am achten Tag', 'Am siebten Tag', 'Am neunten Tag', 'Am zehnten Tag'), R('o1504', 'Fünf Minuten', 'Hundert Minuten', 'Zwanzig Minuten', 'Eine Stunde'),
    R('o1505', 'Nach 29 Tagen', 'Nach 15 Tagen', 'Nach 20 Tagen', 'Nach 28 Tagen'), R('o1506', 'Hinnerk', 'Tock', 'Tuck', 'Krakeel'), R('o1507', 'Drei', 'Zwei', 'Elf', 'Zwanzig'), R('o1508', 'Der Mensch', 'Der Krebs', 'Der Tisch', 'Der Papagei'),
    R('o1509', 'Acht', 'Vierzehn', 'Sieben', 'Fünfzehn'), R('o1510', 'Den rechten Ellenbogen', 'Den linken Fuß', 'Einen Säbel', 'Eine heiße Kartoffel'), R('o1511', 'Es sind Opa, Vater und Sohn', 'Einer hat keinen Hunger', 'Ein Fisch zählt doppelt', 'Ein Fisch war zu klein'), R('o1512', 'Neun', 'Drei', 'Keiner', 'Zwölf'),
    R('o1513', 'Dreimal', 'Zweimal', 'Viermal', 'Fünfmal'), R('o1514', 'Sechsmal', 'Viermal', 'Achtmal', 'Zwölfmal'), R('o1515', 'Zwei Kilo', 'Ein Kilo', 'Drei Kilo', 'Vier Kilo'), R('o1516', 'Drei', 'Sieben', 'Zehn', 'Keine'),
    R('o1517', 'Siebenundsechzig', 'Fünfunddreißig', 'Dreiundsiebzig', 'Vierundsechzig'), R('o1518', 'Dreizehn', 'Neun', 'Elf', 'Sechzehn'), R('o1519', 'Nur einmal', 'Viermal', 'Zwölfmal', 'Gar nicht'), R('o1520', 'Beide gleich nah', 'Das schnelle', 'Das langsame', 'Das kommt auf den Wind an'),
    R('o1521', 'Sein Sohn', 'Er selbst', 'Sein Vater', 'Sein Onkel'), R('o1522', 'Zweimal', 'Einmal', 'Viermal', 'Achtmal'), R('o1523', 'Am 31. Dezember', 'Am 1. Januar', 'Am 29. Februar', 'Am 24. Dezember'), R('o1524', 'Keins, das war Noah', 'Zwei', 'Eins', 'Sieben'),
    R('o1525', 'Zweiundzwanzigmal', 'Vierundzwanzigmal', 'Zwölfmal', 'Zwanzigmal'), R('o1526', 'Etwa 16 Zentimeter', 'Weniger als ein Haar', 'Etwa ein Millimeter', 'Genau einen Meter'), R('o1527', 'Klein', 'Lang', 'Riese', 'Seil'), R('o1528', 'Ein Zwanziger, ein Zehner', 'Zwei Fünfzehner', 'Drei Zehner', 'Das geht nicht'),
    R('o1529', 'Er kam am 29. Februar', 'Er feiert nicht gern', 'Er war oft auf See', 'Er hat sich verzählt'), R('o1530', 'Weiß', 'Braun', 'Schwarz', 'Grau'), R('o1531', 'Nach zwölf Tagen', 'Nach neun Tagen', 'Nach sechs Tagen', 'Nach 24 Tagen'), R('o1532', 'Das Seil ist nirgends fest', 'Sie hat eine lange Zunge', 'Das Gras wächst zu ihr', 'Sie hat großen Hunger'),
    R('o1533', 'Fünfzehn Minuten', 'Zwanzig Minuten', 'Eine Stunde', 'Fünf Minuten'), R('o1534', 'Fünfzig Sekunden', 'Vierzig Sekunden', 'Sechzig Sekunden', 'Dreißig Sekunden'), R('o1535', 'Nach einer Stunde', 'Nach anderthalb Stunden', 'Nach einer halben Stunde', 'Nach drei Stunden'), R('o1536', 'Einer bekommt den Korb dazu', 'Ein Apfel ist aus Holz', 'Ein Apfel wächst nach', 'Ein Apfel ist zu klein'),
  ],
};
const SPOKEN = new Map<string, Line>(Object.entries(LINES).filter(([k]) => /^o12/.test(k)).map(([k, t]) => [t, k as Line]));
/** A question about the evening. The one about a story from the tavern has the story on the board. */
export function asked(m: Moment): Question { const [first, story] = m.question.split('? ', 2); return story ? { line: 'o1201', text: LINES.o1201, more: story, right: m.answer, wrong: m.wrong } : { line: SPOKEN.get(m.question) ?? null, text: first!.endsWith('?') ? first! : `${first}?`, right: m.answer, wrong: m.wrong }; }
/** Half of the questions are about the evening, when it has seen enough. The first and the last one always are, so everybody understands that the eye was watching. */
export function choose(moments: readonly Moment[], riddles: readonly Question[], many: number, mix: <T>(L: readonly T[]) => T[]): Question[] {
  const own = mix(moments).sort((a, b) => Math.min(2, b.wrong.length) - Math.min(2, a.wrong.length)).slice(0, Math.ceil(many / 2)).map(asked), other = riddles.slice(0, many - own.length), out: Question[] = [];
  while (own.length || other.length) { if (own.length) out.push(own.shift()!); if (other.length) out.push(other.shift()!); } return out;
}
