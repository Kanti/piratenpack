// From the written text to the sounds that the speech model knows. The model is from the same family as the recordings in the repo, see tools/voices.py.
import { SOUNDS } from './sounds.ts';

/** Names can hold anything. Only what somebody can say stays, and nothing can look like an option of espeak. */
export function sayable(text: string): string {
  return text.normalize('NFC').replace(/(\d)\.(?=\d{3}\b)/g, '$1').replace(/&/g, ' und ').replace(/[–—]/g, ', ').replace(/…/g, '.').replace(/[^\p{L}\p{M}\p{N}\s.,!?;:'’-]/gu, ' ').replace(/’/g, "'").replace(/\s+([.,!?;:])/g, '$1').replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}]+/u, '').trim().slice(0, 240);
}

/** What this version of espeak writes in another way than the one that the model has learned from */
const learned = (ipa: string): string => ipa.normalize('NFC').replace(/\([a-z-]+\)/g, '').replace(/\uFFFD+|\?\?/g, 'ʊɐ').replace(/y(?!ː)/g, 'ʏ').replace(/(?<=[bdfɡkpt])ɾ(?=[ˈˌ]?\p{L})/gu, 'r');

/** Three signs of espeak that are not in the words that the model has learned from. With them "nicht" becomes "nit", and "Glück" becomes "Glick". The soft ch is too weak before a t, so it is there twice. */
const known = (sounds: string): string => sounds.replace(/ç(?=t)/g, 'cc').replace(/ç/g, 'c').replace(/ʏ/g, 'y').replace(/ʲ/g, '');

/** ipa: one line for each part of the text, from espeak. The answer: the sounds of each sentence */
export async function soundsOf(text: string, ipa: (text: string) => Promise<string[]>): Promise<string[]> {
  const done: string[] = [];
  for (const sentence of text.match(/[^.!?]+[.!?]*/g) ?? []) {
    const parts = sentence.match(/[^,;:.!?]+[,;:.!?]*/g) ?? [], all = (await ipa(sentence.trim())).map(learned), spoken = all.length === parts.length ? all : [all.join(' ')];
    let s = spoken.map((q, i) => q.trim() + (spoken.length === 1 ? sentence.trim().match(/[.!?]$/)?.[0] ?? '.' : parts[i]!.trim().match(/[,;:.!?]$/)?.[0] ?? (i === parts.length - 1 ? '.' : ','))).join(' ');
    for (const word of new Set((sentence.match(/\p{L}+/gu) ?? []).filter(w => Object.hasOwn(SOUNDS, w)))) {
      const alone = learned((await ipa(word)).join(' ').trim()), wrong = [...alone].map(c => c === 'ˈ' || c === 'ˌ' ? '[ˈˌ]?' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(''); s = s.replace(new RegExp(`(?<!\\S)[ˈˌ]?${wrong}(?!\\p{L})`, 'gu'), SOUNDS[word]!);
    }
    if (/\p{L}/u.test(s)) done.push(known(s));
  }
  return done;
}
