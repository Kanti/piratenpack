// What waits in the cave, and what each player is good at. Each place has three ways. Which one is good and which one is a trap is new in each evening.
import type { Line } from './lines.ts';

export type Way = 'good' | 'fair' | 'bad';
export type Skill = 'strong' | 'thief' | 'map' | 'climber' | 'nose' | 'ear' | 'diver' | 'rat' | 'tinker' | 'lucky';
/** can: what the phone says about it. hints: what this one notices. {W} is the place at the start of a sentence, {w} inside of one. */
export const SKILLS: Record<Skill, { name: string; can: string; hints: Record<Way, string> }> = {
  strong: { name: 'Muskelpaket', can: 'Du hebst und schiebst alles.', hints: { bad: '{W} wackelt alles. Das hält nicht!', fair: '{W} hält es, aber nur knapp.', good: '{W} ist alles fest wie ein Fels.' } },
  thief: { name: 'Langfinger', can: 'Du spürst Fallen und nimmst dir alles.', hints: { bad: '{W} spürst du einen dünnen Draht. Eine Falle!', fair: '{W} fühlt es sich nicht ganz sauber an.', good: '{W} spürst du keine einzige Falle.' } },
  map: { name: 'Kartenleser', can: 'Du liest geheime Zeichen.', hints: { bad: '{W} siehst du ein Zeichen: einen Totenkopf.', fair: '{W} siehst du ein Zeichen: ein Fragezeichen.', good: '{W} siehst du ein Zeichen: eine Krone.' } },
  climber: { name: 'Kletterer', can: 'Du kommst jede Wand hinauf.', hints: { bad: '{W} ist alles spiegelglatt.', fair: '{W} findest du kaum Halt.', good: '{W} findest du überall Halt.' } },
  nose: { name: 'Spürnase', can: 'Du riechst alles, sogar Gefahr.', hints: { bad: '{W} riecht es nach Verwesung.', fair: '{W} riecht es muffig.', good: '{W} riecht es nach frischer Luft.' } },
  ear: { name: 'Lauscher', can: 'Du hörst auch, was nicht für dich bestimmt ist.', hints: { bad: '{W} atmet etwas. Etwas Großes.', fair: '{W} knackt es ab und zu.', good: '{W} ist es totenstill. Im guten Sinne.' } },
  diver: { name: 'Taucher', can: 'Du bleibst länger unter Wasser als andere.', hints: { bad: '{W} siehst du frisches Blut.', fair: '{W} ist es verdächtig feucht.', good: '{W} ist alles sauber. Kein Tropfen Blut.' } },
  rat: { name: 'Rattenflüsterer', can: 'Du redest mit Ratten und mit Toten.', hints: { bad: 'Eine Ratte sagt: {w} kam noch keiner zurück.', fair: 'Eine Ratte sagt: {w} braucht man Glück.', good: 'Eine Ratte sagt: {w} ist es sicher. Sie wohnt da.' } },
  tinker: { name: 'Mechaniker', can: 'Du reparierst alles, was klemmt.', hints: { bad: '{W} siehst du kaputte Zahnräder. Das geht schief.', fair: '{W} klemmt etwas, aber es könnte gehen.', good: '{W} läuft alles wie geölt.' } },
  lucky: { name: 'Glücksritter', can: 'Du hast unverschämt viel Glück.', hints: { bad: '{W} hast du ein ganz mieses Gefühl.', fair: '{W} hast du gar kein Gefühl.', good: '{W} hast du ein richtig gutes Gefühl.' } },
};
export interface Choice { text: string; /** where a hint finds it */ at: string; skill: Skill }
export type PlaceId = 'tunnels' | 'gorge' | 'levers' | 'crab' | 'lake' | 'bones' | 'door';
export interface Place { id: PlaceId; title: string; tells: Line; /** the same question with all three ways, aloud */ asks: Line; ways: readonly [Choice, Choice, Choice]; win: Line; lose: Line; /** after a bad throw the way stays closed, until everybody pays */ toll: Line }
export const PLACES: readonly Place[] = [
  { id: 'tunnels', title: 'Welcher Gang?', tells: 'k1221', asks: 'k1256', win: 'k1222', lose: 'k1223', toll: 'k1272', ways: [{ text: 'Nach links', at: 'Links', skill: 'nose' }, { text: 'In die Mitte', at: 'In der Mitte', skill: 'ear' }, { text: 'Nach rechts', at: 'Rechts', skill: 'map' }] },
  { id: 'gorge', title: 'Wie kommen wir rüber?', tells: 'k1224', asks: 'k1257', win: 'k1225', lose: 'k1226', toll: 'k1273', ways: [{ text: 'An der Wand klettern', at: 'An der Wand', skill: 'climber' }, { text: 'Über die alte Brücke', at: 'Auf der Brücke', skill: 'lucky' }, { text: 'Am Seil schwingen', at: 'Am Seil', skill: 'strong' }] },
  { id: 'levers', title: 'Welcher Hebel?', tells: 'k1227', asks: 'k1258', win: 'k1228', lose: 'k1229', toll: 'k1274', ways: [{ text: 'Der rote Hebel', at: 'Am roten Hebel', skill: 'tinker' }, { text: 'Der gelbe Hebel', at: 'Am gelben Hebel', skill: 'thief' }, { text: 'Der blaue Hebel', at: 'Am blauen Hebel', skill: 'strong' }] },
  { id: 'crab', title: 'Wie kommen wir vorbei?', tells: 'k1230', asks: 'k1259', win: 'k1231', lose: 'k1232', toll: 'k1275', ways: [{ text: 'Leise vorbeischleichen', at: 'Neben der Krabbe', skill: 'thief' }, { text: 'Ein Schlaflied singen', at: 'Vor der Krabbe', skill: 'rat' }, { text: 'Über sie klettern', at: 'Auf der Krabbe', skill: 'climber' }] },
  { id: 'lake', title: 'Wie kommen wir rüber?', tells: 'k1233', asks: 'k1260', win: 'k1234', lose: 'k1235', toll: 'k1276', ways: [{ text: 'Mit dem alten Boot', at: 'Im Boot', skill: 'tinker' }, { text: 'Hindurchtauchen', at: 'Unter Wasser', skill: 'diver' }, { text: 'Über die Steine springen', at: 'Auf den Steinen', skill: 'lucky' }] },
  { id: 'bones', title: 'Wie holen wir den Schlüssel?', tells: 'k1236', asks: 'k1261', win: 'k1237', lose: 'k1238', toll: 'k1277', ways: [{ text: 'Höflich fragen', at: 'Beim Skelett', skill: 'rat' }, { text: 'Den Schlüssel klauen', at: 'An der Knochenhand', skill: 'thief' }, { text: 'Unter dem Thron suchen', at: 'Unter dem Thron', skill: 'nose' }] },
];
/** The last one, always */
export const DOOR: Place = { id: 'door', title: 'Wohin mit dem Arm?', tells: 'k1239', asks: 'k1262', win: 'k1240', lose: 'k1241', toll: 'k1278', ways: [{ text: 'Beim Mond', at: 'Beim Mond', skill: 'ear' }, { text: 'Beim Stern', at: 'Beim Stern', skill: 'map' }, { text: 'Bei der Sonne', at: 'Bei der Sonne', skill: 'tinker' }] };
export const hintOf = (skill: Skill, c: Choice, way: Way): string => SKILLS[skill].hints[way].replace('{W}', c.at).replace('{w}', c.at[0]!.toLowerCase() + c.at.slice(1));
/** Seconds: the crew goes out through a door and the picture gets dark, and then it comes into the next room. */
export const WALK = { leaves: 2, arrives: 2.4 } as const;
/** So many sides of the die are enough. Who has the skill gets some more, but one side always fails. */
export const GREEN: Record<Way, number> = { good: 5, fair: 3, bad: 1 };
export const BONUS = 2, MOST = 5;
/** So much gold each player pays after a bad throw. */
export const TOLL = 20;
/** Seconds after a bad throw: The room stops here, until the crew has paid. Then the way opens. */
export const HOLD: Record<PlaceId, number> = { tunnels: 2.6, gorge: 5.4, levers: 3.4, crab: 2.2, lake: 3.2, bones: 1.3, door: 2.1 };
