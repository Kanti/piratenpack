// The paper medals at the end of the evening. Everybody gets one, and no two are the same.
import type { Medal } from '../show/night.ts';

/** line: what Krakeel says when he pins it on. icon: the picture on the medal */
export interface Title { line: string; icon: string }
export const TITLES: Record<string, Title> = {
  'Meisterkritzler': { line: 'k1430', icon: 'pencil' }, 'Krummer Kiel': { line: 'k1431', icon: 'nail' }, 'Lauteste Kehle': { line: 'k1432', icon: 'horn' }, 'Geizhals': { line: 'k1433', icon: 'sack' }, 'Größter Lügner': { line: 'k1434', icon: 'liar' }, 'Gutgläubiger': { line: 'k1435', icon: 'duck' },
  'Wahrsager': { line: 'k1462', icon: 'crystal' }, 'Menschenkenner': { line: 'k1436', icon: 'eye' }, 'Pokergesicht': { line: 'k1437', icon: 'mask' }, 'Schaumschläger': { line: 'k1438', icon: 'mug' }, 'Drehwurm': { line: 'k1439', icon: 'helm' }, 'Bleiarm': { line: 'k1440', icon: 'weight' }, 'Adlerauge': { line: 'k1441', icon: 'telescope' }, 'Blindfisch': { line: 'k1442', icon: 'blind' },
  'Riffkönig': { line: 'k1443', icon: 'reefWay' }, 'Landratte des Abends': { line: 'k1444', icon: 'plank' }, 'Sturmbezwinger': { line: 'k1445', icon: 'bolt' }, 'Nasse Socke': { line: 'k1446', icon: 'sock' }, 'Meisterschmuggler': { line: 'k1447', icon: 'crate' }, 'Unschuldslamm': { line: 'k1448', icon: 'lamb' },
  'Elster': { line: 'k1449', icon: 'gem' }, 'Spätzünder': { line: 'k1450', icon: 'snail' }, 'Spürnase': { line: 'k1451', icon: 'glass' }, 'Plankentaucher': { line: 'k1452', icon: 'splash' }, 'Sündenbock': { line: 'k1453', icon: 'goat' }, 'Volltreffer': { line: 'k1454', icon: 'target' }, 'Kanonenfutter': { line: 'k1455', icon: 'ball' },
  'Rätselknacker': { line: 'k1456', icon: 'question' }, 'Fluchmagnet': { line: 'k1457', icon: 'eye' }, 'Höhlenfuchs': { line: 'k1458', icon: 'torch' }, 'Pechvogel': { line: 'k1459', icon: 'die' }, 'Goldnase': { line: 'k1460', icon: 'coin' }, 'Margaretes Liebling': { line: 'k1461', icon: 'heart' },
};
/** For players who have won nothing tonight. There are enough for a full crew. */
export const SPARE: Record<string, Title & { why: string }> = {
  'Treue Seele': { line: 'k1470', icon: 'heart', why: 'hat bis zum Schluss durchgehalten' }, 'Harter Magen': { line: 'k1471', icon: 'biscuit', why: 'isst sogar den alten Zwieback' }, 'Seebär': { line: 'k1472', icon: 'anchor', why: 'war kein einziges Mal seekrank' }, 'Keksdieb': { line: 'k1473', icon: 'biscuit', why: 'hat den letzten Keks gegessen' }, 'Schönste Nase': { line: 'k1474', icon: 'liar', why: 'hat die schönste Nase an Bord' },
  'Papageienfreund': { line: 'k1475', icon: 'feather', why: 'darf Krakeel kraulen, aber nur kurz' }, 'Zäher Hund': { line: 'k1476', icon: 'skull', why: 'wird mit jedem Hai fertig' }, 'Gute Laune': { line: 'k1477', icon: 'sun', why: 'lacht sogar beim Putzen' }, 'Glückspilz': { line: 'k1478', icon: 'mushroom', why: 'hat alles ohne Holzbein überstanden' }, 'Stilles Wasser': { line: 'k1479', icon: 'wave', why: 'sagt nicht viel und sieht alles' },
};
export const titleOf = (name: string): Title => TITLES[name] ?? SPARE[name] ?? SPARE['Treue Seele']!;
export interface Award { title: string; why: string }

/**
 * Shares out the medals. Each candidate can wait for a title, and a title moves to another candidate when that helps somebody.
 * So as many players as possible get something that they have really done. The others get one of the spare titles.
 */
export function awards(ids: readonly string[], medals: readonly Medal[], mix: <T>(L: readonly T[]) => T[]): Map<string, Award> {
  const known = medals.filter(m => m.title in TITLES && ids.includes(m.id)), rare = (t: string) => new Set(known.filter(m => m.title === t).map(m => m.id)).size, owner = new Map<string, string>();
  // A title that only one player can have is the best one.
  const wishes = new Map(ids.map(id => [id, mix([...new Set(known.filter(m => m.id === id).map(m => m.title))]).sort((a, b) => rare(a) - rare(b))]));
  const find = (id: string, seen: Set<string>): boolean => { for (const t of wishes.get(id)!) { if (seen.has(t)) continue; seen.add(t); const has = owner.get(t); if (has === undefined || find(has, seen)) { owner.set(t, id); return true; } } return false; };
  for (const id of [...ids].sort((a, b) => wishes.get(a)!.length - wishes.get(b)!.length)) find(id, new Set());
  const out = new Map<string, Award>(); for (const [title, id] of owner) out.set(id, { title, why: known.find(m => m.title === title)!.why }); const spare = mix(Object.keys(SPARE)); for (const id of ids) if (!out.has(id)) { const title = spare.pop() ?? 'Treue Seele'; out.set(id, { title, why: SPARE[title]!.why }); } return out;
}
