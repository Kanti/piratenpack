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
  ],
  normal: [
    R('o1401', 'Ein Loch', 'Ein Schatz', 'Ein Fass Rum', 'Ein Kuchen'), R('o1402', 'Dein Schatten', 'Dein Papagei', 'Der Mond', 'Dein Hunger'), R('o1403', 'Eine Kerze', 'Ein Baum', 'Ein Wal', 'Ein Kapitän'), R('o1404', 'Das Echo', 'Der Papagei', 'Der Fisch', 'Der Nebel'),
    R('o1405', 'Ein Sarg', 'Ein Holzbein', 'Ein Kissen', 'Ein Rettungsring'), R('o1406', 'Das Licht', 'Eine Kanonenkugel', 'Ein Enterhaken', 'Eine Möwe'), R('o1407', 'Hähne legen keine Eier', 'Nach links', 'Nach rechts', 'Es bleibt oben liegen'), R('o1408', 'Alle zwölf', 'Einer', 'Zwei', 'Keiner'),
    R('o1409', 'Beides ist gleich schwer', 'Die Federn', 'Die Kanonenkugeln', 'Das weiß keiner'), R('o1410', 'Ein Berg', 'Ein Wal', 'Ein Mast', 'Ein Pilz'), R('o1411', 'Auf dem zweiten', 'Auf dem ersten', 'Auf dem dritten', 'Auf dem letzten'), R('o1412', 'Eine Briefmarke', 'Eine Flaschenpost', 'Ein Anker', 'Ein Zugvogel'),
  ],
  hard: [
    R('o1501', 'Zehn, das Schiff schwimmt', 'Sieben', 'Dreizehn', 'Drei'), R('o1502', 'Eine halbe Dublone', 'Eine Dublone', 'Zwei Dublonen', 'Gar nichts'), R('o1503', 'Am achten Tag', 'Am siebten Tag', 'Am neunten Tag', 'Am zehnten Tag'), R('o1504', 'Fünf Minuten', 'Hundert Minuten', 'Zwanzig Minuten', 'Eine Stunde'),
    R('o1505', 'Nach 29 Tagen', 'Nach 15 Tagen', 'Nach 20 Tagen', 'Nach 28 Tagen'), R('o1506', 'Hinnerk', 'Tock', 'Tuck', 'Krakeel'), R('o1507', 'Drei', 'Zwei', 'Elf', 'Zwanzig'), R('o1508', 'Der Mensch', 'Der Krebs', 'Der Tisch', 'Der Papagei'),
    R('o1509', 'Acht', 'Vierzehn', 'Sieben', 'Fünfzehn'), R('o1510', 'Den rechten Ellenbogen', 'Den linken Fuß', 'Einen Säbel', 'Eine heiße Kartoffel'), R('o1511', 'Es sind Opa, Vater und Sohn', 'Einer hat keinen Hunger', 'Ein Fisch zählt doppelt', 'Einer hat geklaut'), R('o1512', 'Neun', 'Drei', 'Keiner', 'Zwölf'),
  ],
};
const SPOKEN = new Map<string, Line>(Object.entries(LINES).filter(([k]) => /^o12/.test(k)).map(([k, t]) => [t, k as Line]));
/** A question about the evening. The one about a story from the tavern has the story on the board. */
export function asked(m: Moment): Question { const [first, story] = m.question.split('? ', 2); return story ? { line: 'o1201', text: LINES.o1201, more: story, right: m.answer, wrong: m.wrong } : { line: SPOKEN.get(m.question) ?? null, text: first!.endsWith('?') ? first! : `${first}?`, right: m.answer, wrong: m.wrong }; }
/** Half of the questions are about the evening, when it has seen enough. The first and the last one always are, so everybody understands that the eye was watching. */
export function choose(moments: readonly Moment[], level: Level, many: number, mix: <T>(L: readonly T[]) => T[]): Question[] {
  const own = mix(moments).sort((a, b) => Math.min(2, b.wrong.length) - Math.min(2, a.wrong.length)).slice(0, Math.ceil(many / 2)).map(asked), other = mix(RIDDLES[level]).slice(0, many - own.length), out: Question[] = [];
  while (own.length || other.length) { if (own.length) out.push(own.shift()!); if (other.length) out.push(other.shift()!); } return out;
}
