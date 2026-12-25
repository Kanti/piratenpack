// What a player can choose in the tavern. An outfit travels as one short word: one digit for each part, always in the same order.
// This file knows only numbers, so the server needs no drawings. src/stage/crew.ts paints them.
/** Each part, and how many of it there are */
export const PARTS = { body: 6, face: 6, skin: 5, hair: 8, shade: 6, hat: 8, extra: 6 } as const;
export type Part = keyof typeof PARTS;
export type Outfit = Record<Part, number>;
const ORDER = Object.keys(PARTS) as Part[];

export const packOutfit = (o: Outfit): string => ORDER.map(p => o[p]).join('');
/** The hat of the captain. Nobody can choose it in the tavern. */
export const CAPTAINS_HAT = PARTS.hat;
export const withCaptainsHat = (word: string): string => { const o = readOutfit(word); return o ? packOutfit({ ...o, hat: CAPTAINS_HAT }) : word; };
/** The cap of the customs. The one who searches the crates wears it in place of the own hat, also in place of the hat of the captain. */
export const CUSTOMS_CAP = CAPTAINS_HAT + 1;
export const withCustomsCap = (word: string): string => { const o = readOutfit(word, true); return o ? packOutfit({ ...o, hat: CUSTOMS_CAP }) : word; };
/** Reads the word from a phone. Anything that is not an outfit gives null. all: also with the hats that nobody can choose */
export function readOutfit(word: unknown, all = false): Outfit | null {
  if (typeof word !== 'string' || word.length !== ORDER.length || !/^\d+$/.test(word)) return null;
  const o = Object.fromEntries(ORDER.map((p, i) => [p, Number(word[i])])) as Outfit; return ORDER.every(p => o[p] < PARTS[p] || (all && p === 'hat' && o.hat <= CUSTOMS_CAP)) ? o : null;
}
/** The next one of a part, or with step -1 the one before. After the last one comes the first one again. */
export const turnPart = (o: Outfit, part: Part, step: number): Outfit => ({ ...o, [part]: (o[part] + step + PARTS[part]) % PARTS[part] });
/** random: numbers from 0 to 1, like Math.random */
export const randomOutfit = (random: () => number = Math.random): Outfit => Object.fromEntries(ORDER.map(p => [p, Math.floor(random() * PARTS[p])])) as Outfit;

/** Without a choice each colour has its own look, so nobody is mixed up. */
const FIRST = ['0010000', '1102010', '2220020', '3330031', '4413040', '2241103', '3332310', '0024424', '4405132', '1107254'];
export const firstOutfit = (color: number): Outfit => readOutfit(FIRST[color % FIRST.length])!;
