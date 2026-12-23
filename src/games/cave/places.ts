// What waits in the cave, and what each player is good at. Each place has three ways. Which one is good and which one is a trap is new in each evening.
import type { Line } from './lines.ts';

export type Way = 'good' | 'fair' | 'bad';
export type Skill = 'strong' | 'thief' | 'map' | 'climber' | 'nose' | 'ear' | 'diver' | 'rat' | 'tinker' | 'lucky';
/** can: what the phone says about it. hints: what this one notices. {W} is the place at the start of a sentence, {w} inside of one. */
export const SKILLS: Record<Skill, { name: string; can: string; hints: Record<Way, string> }> = {
  strong: { name: 'Kraftprotz', can: 'Du hebst und schiebst alles.', hints: { bad: '{W} wackelt alles. Das hält nicht!', fair: '{W} hält es, aber nur knapp.', good: '{W} ist alles fest wie ein Fels.' } },
  thief: { name: 'Langfinger', can: 'Du spürst Fallen und nimmst dir alles.', hints: { bad: '{W} spürst du einen dünnen Draht. Eine Falle!', fair: '{W} fühlt es sich etwas komisch an.', good: '{W} spürst du keine einzige Falle.' } },
  map: { name: 'Kartennase', can: 'Du liest geheime Zeichen.', hints: { bad: '{W} siehst du ein Zeichen: einen Totenkopf.', fair: '{W} siehst du ein Zeichen: ein Fragezeichen.', good: '{W} siehst du ein Zeichen: eine Krone.' } },
  climber: { name: 'Kletteraffe', can: 'Du springst und kletterst überall hin.', hints: { bad: '{W} ist alles glatt wie Seife!', fair: '{W} findest du nur ein bisschen Halt.', good: '{W} findest du überall Halt.' } },
  nose: { name: 'Spürnase', can: 'Du riechst alles, sogar Gefahr.', hints: { bad: '{W} stinkt es nach alten Knochen!', fair: '{W} riecht es ein bisschen muffig.', good: '{W} riecht es nach frischer Luft.' } },
  ear: { name: 'Fledermausohr', can: 'Du hörst jede Mücke husten.', hints: { bad: '{W} hörst du ein gemeines Kichern!', fair: '{W} knackt es ab und zu.', good: '{W} ist es ganz still und friedlich.' } },
  diver: { name: 'Wasserratte', can: 'Du schwimmst und tauchst wie ein Fisch.', hints: { bad: '{W} tropft etwas Grünes. Bloß nicht anfassen!', fair: '{W} ist es etwas rutschig.', good: '{W} ist alles sauber und sicher.' } },
  rat: { name: 'Rattenfreund', can: 'Du redest mit Tieren und mit Knochen.', hints: { bad: 'Eine Ratte warnt dich: {w} kam noch keiner zurück!', fair: 'Eine Ratte piepst: {w} braucht man Glück.', good: 'Eine Ratte piepst: {w} ist alles gut!' } },
  tinker: { name: 'Bastelfinger', can: 'Du reparierst alles, was klemmt.', hints: { bad: '{W} siehst du rostige Zahnräder. Das geht schief!', fair: '{W} klemmt etwas, aber es könnte gehen.', good: '{W} läuft alles wie geölt.' } },
  lucky: { name: 'Glückspilz', can: 'Du hast einfach immer Glück.', hints: { bad: '{W} juckt deine Nase. Das bringt Pech!', fair: '{W} spürst du nichts, weder Glück noch Pech.', good: '{W} kribbelt dein Glückszeh!' } },
};
export interface Choice { text: string; /** where a hint finds it */ at: string; skill: Skill }
export type PlaceId = 'tunnels' | 'gorge' | 'levers' | 'crab' | 'lake' | 'bones' | 'door';
export interface Place { id: PlaceId; title: string; tells: Line; ways: readonly [Choice, Choice, Choice]; win: Line; lose: Line }
export const PLACES: readonly Place[] = [
  { id: 'tunnels', title: 'Welcher Gang?', tells: 'k1221', win: 'k1222', lose: 'k1223', ways: [{ text: 'Nach links', at: 'Links', skill: 'nose' }, { text: 'In die Mitte', at: 'In der Mitte', skill: 'ear' }, { text: 'Nach rechts', at: 'Rechts', skill: 'map' }] },
  { id: 'gorge', title: 'Wie kommen wir rüber?', tells: 'k1224', win: 'k1225', lose: 'k1226', ways: [{ text: 'An der Wand klettern', at: 'An der Wand', skill: 'climber' }, { text: 'Über die alte Brücke', at: 'Auf der Brücke', skill: 'lucky' }, { text: 'Am Seil schwingen', at: 'Am Seil', skill: 'strong' }] },
  { id: 'levers', title: 'Welcher Hebel?', tells: 'k1227', win: 'k1228', lose: 'k1229', ways: [{ text: 'Der rote Hebel', at: 'Am roten Hebel', skill: 'tinker' }, { text: 'Der gelbe Hebel', at: 'Am gelben Hebel', skill: 'thief' }, { text: 'Der blaue Hebel', at: 'Am blauen Hebel', skill: 'strong' }] },
  { id: 'crab', title: 'Wie kommen wir vorbei?', tells: 'k1230', win: 'k1231', lose: 'k1232', ways: [{ text: 'Leise vorbeischleichen', at: 'Neben der Krabbe', skill: 'thief' }, { text: 'Ein Schlaflied singen', at: 'Vor der Krabbe', skill: 'rat' }, { text: 'Über sie klettern', at: 'Auf der Krabbe', skill: 'climber' }] },
  { id: 'lake', title: 'Wie kommen wir rüber?', tells: 'k1233', win: 'k1234', lose: 'k1235', ways: [{ text: 'Mit dem alten Boot', at: 'Im Boot', skill: 'tinker' }, { text: 'Hindurchtauchen', at: 'Unter Wasser', skill: 'diver' }, { text: 'Über die Steine springen', at: 'Auf den Steinen', skill: 'lucky' }] },
  { id: 'bones', title: 'Wie holen wir den Schlüssel?', tells: 'k1236', win: 'k1237', lose: 'k1238', ways: [{ text: 'Höflich fragen', at: 'Beim Skelett', skill: 'rat' }, { text: 'Den Schlüssel klauen', at: 'An der Knochenhand', skill: 'thief' }, { text: 'Unter dem Thron suchen', at: 'Unter dem Thron', skill: 'nose' }] },
];
/** The last one, always */
export const DOOR: Place = { id: 'door', title: 'Wohin mit dem Arm?', tells: 'k1239', win: 'k1240', lose: 'k1241', ways: [{ text: 'Beim Mond', at: 'Beim Mond', skill: 'ear' }, { text: 'Beim Stern', at: 'Beim Stern', skill: 'map' }, { text: 'Bei der Sonne', at: 'Bei der Sonne', skill: 'tinker' }] };
export const hintOf = (skill: Skill, c: Choice, way: Way): string => SKILLS[skill].hints[way].replace('{W}', c.at).replace('{w}', c.at[0]!.toLowerCase() + c.at.slice(1));
/** Seconds: the crew goes out through a door and the picture gets dark, and then it comes into the next room. */
export const WALK = { leaves: 2, arrives: 2.4 } as const;
/** The number that is necessary */
export const NEEDS: Record<Way, number> = { good: 2, fair: 4, bad: 6 };
export const BONUS = 2;
