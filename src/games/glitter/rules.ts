// The glitter tribute. Krakeel's aunt knows the way, but first she wants all colours for her nest. Everybody runs through the real room with the phone.
import type { Script, Show } from '../show/engine.ts';
import type { Panel } from '../../shared/show.ts';
import { WEIGHT, byPlace } from '../show/purse.ts';
import { EASY, HARD, TINTS, colorsFor, isPhoto, type TintName } from './colors.ts';
import { AUNTS, type Line } from './lines.ts';

/** Something in the nest. key: the name of its photo */
export interface Find { id: string; tint: TintName; key: string }
interface Hunter { list: TintName[]; k: number; done: number | null; last: number }
/** So long the hunt lasts for each colour, and so long the others have when the first one is ready */
const EACH = 19, SHORTEST = 80, LAST_CALL = 40, QUICKEST = .8, TALKS_EVERY = 11;

/** colors: so many are on the list of each player */
export function* glitter(s: Show, colors = colorsFor(s.crew.length)): Script {
  const { night } = s, watch = (): Panel => ({ kind: 'look', key: 'watch', title: 'Schau nach vorn!' }), count = colors, palette = [...s.mix(EASY), ...s.mix(HARD)].slice(0, count), hunters = new Map<string, Hunter>(); s.panel = watch;
  // All get the same colours, but nobody starts with the colour of the neighbour.
  const of = (id: string): Hunter => { let h = hunters.get(id); if (!h) { const first = palette[hunters.size % count]!; hunters.set(id, h = { list: [first, ...s.mix(palette.filter(t => t !== first))], k: 0, done: null, last: 0 }); } return h; };
  s.play('sail', { finds: [], count }); s.mood('all', 'calm'); yield 1.4; yield* s.say('k801'); s.play('island'); yield 1.2; s.mood('all', 'joy'); yield 2.2;
  s.play('aunt'); yield .8; yield* s.say('a801'); s.play('shy'); const [aunt, hello] = s.one(AUNTS); yield* s.say(hello); s.play('wish'); yield* s.say('a802'); const pretty = s.one(s.active).id; s.play('pretty', { who: pretty }); s.mood([pretty], 'fear'); yield .5; yield* s.say('a803'); s.mood('all', 'grim');

  let go = false, start = 0, end = Infinity, long = 1, hurry = false, spoke = 0, said = 0, alone = false; const finds: Find[] = [], left = () => Math.max(0, end - s.clock), size = () => s.active.length;
  const lens = (id: string): Panel => {
    const h = of(id); if (h.done !== null) return { kind: 'look', key: 'ready', title: 'Alle Farben!', small: 'Du kannst dich zurücklehnen.', glad: true }; const t = TINTS[h.list[h.k]!], hint = 'hint' in t ? t.hint : undefined;
    return { kind: 'camera', key: 'camera', title: go ? `Such ${t.ask}!` : 'Mach deine Kamera bereit!', small: go ? hint : 'Gleich nennt dir dein Handy eine Farbe.', go, tint: h.list[h.k]!, found: h.list.slice(0, h.k), n: h.k, of: count, skip: go && night.has(id, 'parrotFood'), ...(go && { left: left(), long, burn: hurry ? 'hurry' : 'hunt' }) };
  };
  s.play('rules'); s.panel = lens; yield* s.say('k803', 'k813'); s.set({ grey: true }); yield* s.say('a804');   // Nobody can take the colours from the TV or from the phone of somebody else.
 
  go = true; start = s.clock; long = Math.max(SHORTEST, count * EACH); end = start + long; s.play('hunt'); spoke = start + 6;
  const talk = (line: Line) => { spoke = s.clock + s.start(line) + TALKS_EVERY; }, CHAT: readonly Line[] = ['a805', 'k804', 'a806', 'a807'];
  const found = (id: string, photo?: string) => {
    const h = of(id), find = { id, tint: h.list[h.k]!, key: `${id} ${h.k}` }; if (photo) s.picture(find.key, photo); finds.push(find); s.set({ finds: [...finds] }); h.k++; h.last = s.clock; if (h.k < count) { if (s.clock > spoke && said < CHAT.length) talk(CHAT[said++]!); return; }
    h.done = s.clock; s.mood([id], 'joy'); const open = s.active.filter(m => of(m.id).done === null).length; if (hurry || !open) { if (open === 1 && size() > 2 && !alone && s.clock > spoke - TALKS_EVERY) { alone = true; talk('k806'); } return; }
    // The first one is ready. Now the nest fills up faster.
    hurry = true; end = Math.min(end, s.clock + LAST_CALL); long = left(); s.time(left()); s.set({ first: id }); talk('k805');
  };
  yield* s.action({
    seconds: long, clock: false, panel: lens, done: () => left() <= 0 || s.active.every(m => of(m.id).done !== null),
    onAct: (id, v) => {
      if (typeof v !== 'object' || v === null) return; const h = of(id), { n, photo, skip } = v as { n?: unknown; photo?: unknown; skip?: unknown }; if (h.done !== null || n !== h.k || s.clock - Math.max(h.last, start) < QUICKEST) return;
      if (skip) { if (night.use(id, 'parrotFood')) found(id); return; } found(id, isPhoto(photo) ? photo : undefined);
    },
    // A practice pirate finds something every few seconds.
    onTick: dt => { for (const m of s.active) if (m.bot) { const h = of(m.id); if (h.done === null && s.clock - Math.max(h.last, start) > 4 && s.random() < dt * (.09 + m.color % 4 * .02)) found(m.id); } },
  });
  s.panel = watch; for (const m of s.crew) of(m.id);
  s.play('full', { grey: false }); s.mood('all', 'relief'); yield .4; yield* s.say('a808');

  // The parrots carry it all away, so everybody sees what the others have found.
  const shown = s.mix(finds.filter(f => s.pictures.has(f.key))), per = new Map<string, number>(), carried = [...shown, ...s.mix(finds.filter(f => !s.pictures.has(f.key)))].filter(f => { const k = (per.get(f.id) ?? 0) + 1; per.set(f.id, k); return k <= (s.crew.length > 4 ? 2 : 3); }).slice(0, 12);
  s.play('parade', { carried }); s.mood('all', 'joy'); yield 1; yield* s.say('k807'); yield Math.max(0, 1.5 + carried.length * .75 - (s.clock - s.at));
  const L = s.crew.map(m => { const h = of(m.id); return { id: m.id, score: h.done !== null ? 1e6 - h.done : h.k * 1e3 - (h.last ? h.last - start : 0) }; }), ranked = [...L].sort((a, b) => b.score - a.score), names = s.crew.map(m => m.name);
  s.play('thanks'); const says = s.start('k808'); yield* s.praise(byPlace(L, WEIGHT.middle), Math.max(3, says));
  if (s.crew.length > 1) { night.medal('glitter', 'Elster', 'hatte als Erster alle Farben für das Nest', L.filter(r => of(r.id).done !== null).map(r => [r.id, r.score] as const)); night.medal('glitter', 'Spätzünder', 'hat für die Farben am längsten gebraucht', L.map(r => [r.id, -r.score] as const)); if (s.crew.length > 2) night.remember('Wer hatte zuerst alle Farben für das Nest?', s.name(ranked[0]!.id), names); }
  night.remember('Wie heißt die Tante von Krakeel?', aunt, s.mix(AUNTS).map(q => q[0]).filter(n => n !== aunt).slice(0, 4)); night.remember('Wen findet die Tante von Krakeel so schön bunt?', s.name(pretty), names);
  s.play('asks'); s.mood('all', 'calm'); yield .8; yield* nephew(s); s.play('map'); yield 1; yield* s.say('a809'); s.play('off'); yield .6; yield* s.say('k809'); yield* s.leave();
}
/** The aunt asks a question. The answer changes how much Krakeel trusts the crew. */
function* nephew(s: Show): Script {
  const { night } = s; yield* s.say('a810', 'k810');
  const aunt = (['hero', 'ours', 'liar'] as const)[yield* s.decide('aunt', 'Was ist aus Krakeel geworden?', [{ text: 'Ein Held', small: 'Das will er hören' }, { text: 'Ein Feigling, aber unserer', small: 'Das ist die Wahrheit' }, { text: 'Ein Lügner', small: 'Vielleicht weiß sie mehr' }], { says: 'a815', hint: s.secrets('Krakeel hat sich vorhin hinter dir versteckt. Du hast sein Herz klopfen gehört.', 'Bei Vollmond zieht Krakeel immer den Kopf ein. Du hast ihn nie gefragt, warum.', 'Die Tante sieht nicht böse aus. Sie sieht aus, als macht sie sich seit Jahren Sorgen.') })]!; night.choices.aunt = aunt;
  if (aunt === 'hero') { yield* s.say('a811'); s.trust(1); yield* s.say('k811'); } else if (aunt === 'ours') { s.mood('all', 'joy'); yield* s.say('a812'); s.trust(2); yield* s.say('k812'); } else { s.mood('all', 'fear'); yield* s.say('a813', 'a814'); s.clue('moon'); yield* s.say('k814'); s.trust(-1); }
  s.mood('all', 'calm'); const D = { hero: 'Ein Held', ours: 'Ein Feigling, aber unserer', liar: 'Ein Lügner' }; night.remember('Was habt ihr der Tante über Krakeel erzählt?', D[aunt], [...Object.values(D), 'Ein Brathähnchen']);
}
