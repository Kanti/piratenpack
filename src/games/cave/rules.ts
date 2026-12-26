// The cave with the treasure. Everybody has one skill and gets secret hints. The crew talks, decides on a way, and then one of them throws the die.
import type { Script, Show } from '../show/engine.ts';
import { DIE } from '../calls.ts';
import { WEIGHT, together, type Success } from '../show/purse.ts';
import type { Panel, Tag } from '../../shared/show.ts';
import { BONUS, DOOR, NEEDS, PLACES, SKILLS, WALK, hintOf, type Place, type Skill, type Way } from './places.ts';

/** Seconds: for the first talk, for the next ones, and to throw the die. BOOTY: what everybody finds in the pockets of IronTooth */
const THROW = 10, BOOTY = 20, MOST_CURSES = 2, POINTS: Record<Way, number> = { good: 2, fair: 1, bad: 0 };
export const placesFor = (n: number): number => n <= 4 ? 3 : 4;
/** So good was the crew, when it has failed so many times */
export const successOf = (fails: number, all: number): Success => fails <= 1 ? 'done' : fails <= all / 2 ? 'close' : 'failed';

export function* cave(s: Show, places = placesFor(s.crew.length)): Script {
  const { night } = s, watch = (title = 'Schau nach vorn!', small?: string): Panel => ({ kind: 'look', key: `watch-${title}`, title, small }), all = s.ids; s.panel = () => watch();
  const way: readonly Place[] = [...s.mix(PLACES).slice(0, places), DOOR], useful = s.mix([...new Set(way.flatMap(p => p.ways.map(c => c.skill)))]), skills = new Map<string, Skill>(), rest = s.mix((Object.keys(SKILLS) as Skill[]).filter(k => !useful.includes(k))), deck = [...useful, ...rest];
  /** Who comes later gets a skill too. */
  const skillOf = (id: string): Skill => { let k = skills.get(id); if (!k) { skills.set(id, k = deck[skills.size % deck.length]!); } return k; };
  const points = new Map<string, number>(), throws = new Map<string, number[]>(), bitten = new Set<string>(), add = (id: string, n: number) => points.set(id, (points.get(id) ?? 0) + n);
  s.set({ path: way.map(p => p.id), at: -1, skills: {}, roller: null, way: null, curses: Object.fromEntries(all.map(id => [id, night.cursed(id)])) });

  // Through the jungle. Somebody was faster.
  s.play('jungle'); s.mood('all', 'joy'); yield 1.4; yield* s.say('k1201'); yield 1; s.play('stuck'); yield .9; yield* s.say('e1202'); s.mood('all', 'relief'); yield* s.say('k1203', 'e1214', 'k1215'); s.mood('all', 'calm'); yield* s.say('e1216', 'k1217');
  const fate = (['save', 'leave', 'rob'] as const)[yield* s.decide('ironTooth', 'Was machen wir mit Eisenzahn?', [{ text: 'Retten', small: 'Vielleicht hilft er euch später', icon: 'hands' }, { text: 'Liegen lassen', small: 'Er wollte es ja so', icon: 'stone' }, { text: 'Ausrauben', small: `Jeder bekommt ${BOOTY} Dublonen`, icon: 'loot' }], { says: 'k1263' })]!; night.choices.ironTooth = fate; s.set({ ironTooth: fate });
  if (fate === 'save') { s.play('save'); s.mood('all', 'grim'); yield 1.5; s.mood('all', 'joy'); yield* s.say('e1204'); } else if (fate === 'leave') { s.play('left'); yield* s.say('e1205'); } else { s.play('rob'); s.mood('all', 'joy'); yield* s.pay(new Map(all.map(id => [id, BOOTY])), .6); yield* s.say('e1206', 'k1207'); }

  // Everybody takes a torch, and with it a skill.
  s.mood('all', 'calm'); s.play('torches'); yield .8; for (const id of s.ids) skillOf(id); const tags = () => s.tags(Object.fromEntries(s.ids.map((id): [string, Tag] => [id, { text: SKILLS[skillOf(id)].name }])));
  s.set({ skills: Object.fromEntries(s.ids.map(id => [id, skillOf(id)])) }); tags(); s.panel = id => { const k = SKILLS[skillOf(id)]; return { kind: 'secret', key: 'skill', title: 'Das bist du:', text: k.name, more: k.can, icon: skillOf(id) }; }; yield* s.say('k1208'); yield 2.6; s.tags(null);

  let fails = 0; for (const [i, p] of way.entries()) {
    s.panel = () => watch(); s.mood('all', i ? 'calm' : 'fear'); s.play('walk', { at: i, roller: null, way: null, face: null, won: null }); yield i ? WALK.leaves + WALK.arrives : 3.6;
    const kinds = s.mix<Way>(['good', 'fair', 'bad']), picked = i === way.length - 1 && !!night.owner('lockpick'), hints = deal(s, kinds), told = (id: string) => (hints.get(id) ?? []).map(k => hintOf(skillOf(id), p.ways[k]!, kinds[k]!)).join(' ');
    s.play('tells'); s.panel = id => { const text = told(id); return text ? { kind: 'secret', key: `hint${i}`, title: 'Nur du weißt das:', text, more: SKILLS[skillOf(id)].name, icon: skillOf(id) } : watch(); }; yield* s.say(p.tells); if (picked) yield* s.say('k1213'); if (!i) yield* s.say('k1209'); else if (i === 1) yield* s.say('k1212'); else yield 1;

    s.mood('all', 'fear'); s.play('vote'); const at = yield* s.decide(`way${i}`, p.title, p.ways.map(c => ({ text: c.text })), { says: p.asks, hint: told, bot: id => { const H = hints.get(id) ?? [], good = H.find(k => kinds[k] === 'good'), free = [0, 1, 2].filter(k => !H.some(h => h === k && kinds[h] === 'bad')); return good ?? s.one(free); } }), kind = kinds[at]!; for (const [id, v] of s.votes) add(id, POINTS[kinds[v]!]);

    // One of them throws the die. Who can do this well comes first, but nobody has to do everything.
    const skill = p.ways[at]!.skill, who = thrower(s, skill, skillOf, throws), can = skillOf(who) === skill, curse = bitten.has(who) ? 0 : Math.min(MOST_CURSES, night.cursed(who)), plus = (can ? BONUS : 0) - curse, need = NEEDS[kind], face = 1 + Math.floor(s.random() * 6), sum = face + plus, won = sum >= need; if (curse) bitten.add(who); throws.set(who, [...throws.get(who) ?? [], face]);
    const small = [can && `${SKILLS[skill].name}: ${BONUS} dazu`, curse > 0 && `Fluch: ${curse} weniger`].filter(q => q).join(', ') || undefined; s.panel = () => watch(); s.mood([who], 'grim'); s.play('roller', { way: at, roller: who, plus, curse }); s.tags({ [who]: { text: can ? SKILLS[skill].name : 'Du!', tone: 'gold' } }); const task = `${s.name(who)}, du brauchst mindestens eine ${DIE[need]}!${can ? ` Als ${SKILLS[skill].name} bekommst du ${DIE[BONUS]!.toLowerCase()} dazu.` : ''}${curse ? ` Dein Fluch zieht ${DIE[curse]!.toLowerCase()} ab.` : ''}`, ends = `Eine ${DIE[face]}!${plus ? ` ${plus < 0 ? 'Weniger' : 'Und'} ${DIE[Math.abs(plus)]!.toLowerCase()}${plus < 0 ? '' : ' dazu'}: ${sum > 8 ? sum : DIE[Math.max(0, sum)]}!` : ''} ${won ? 'Geschafft!' : 'Das reicht nicht.'}`; s.soon(task); s.soon(ends); yield .7;
    s.board({ big: `Mindestens eine ${need}!`, small }); if (!i) yield* s.say('k1210'); yield* s.call(task, 'krakeel', small ? 1.4 : .3); if (i) yield* s.say('k1211'); s.play('throw'); yield* s.ask<true>({ seconds: THROW, who: m => m.id === who, once: true, read: v => typeof v === 'number' ? true : undefined, bot: () => true, panel: (_, a) => ({ kind: 'shake', key: `throw${i}`, title: 'Schüttel dein Handy!', small: `Mindestens eine ${need}${small ? `. ${small}` : ''}`, done: a ? face : null, plus }), others: () => watch('Hoffen hilft vielleicht.', `${s.name(who)} würfelt.`) });
    s.panel = id => id === who ? { kind: 'shake', key: `throw${i}`, title: won ? 'Geschafft!' : 'Verpatzt!', done: face, plus } : watch(); s.play('dice', { face }); yield 1.9; s.board({ big: plus ? `${face} ${plus < 0 ? '−' : '+'} ${Math.abs(plus)} = ${Math.max(0, sum)}` : `Eine ${face}!`, small: won ? 'Geschafft!' : `Ihr braucht mindestens eine ${need}.` }); s.set({ won }); s.mood('all', won ? 'joy' : 'fear'); yield* s.call(ends, 'krakeel', 1.6);

    // What comes of it
    s.board(null); s.tags(null); s.panel = () => watch(); if (won) add(who, can ? 3 : 2); else fails++; s.play(won ? 'win' : 'lose'); s.mood('all', won ? 'joy' : 'fear'); if (!won) s.mood([who], 'sad'); yield won ? .8 : 1.2; yield* s.say(won ? p.win : p.lose); yield .3;
  }

  // The chamber with the treasure
  const how = successOf(fails, way.length), who = all.filter(id => s.ids.includes(id)); s.play('chamber', { at: way.length, roller: null, way: null, how }); s.mood('all', 'joy'); yield WALK.leaves + WALK.arrives; yield* s.say(how === 'done' ? 'k1251' : how === 'close' ? 'k1252' : 'k1253');
  s.play('gold'); yield* s.say('k1254'); yield* s.praise(together(who.map(id => ({ id, score: points.get(id) ?? 0 })), WEIGHT.late, how));
  if (who.length > 1) { const own = [...throws].filter(([id]) => who.includes(id)); night.medal('cave', 'Höhlenfuchs', 'hat die eigene Fähigkeit am besten genutzt', who.map(id => [id, points.get(id) ?? 0] as const), 0); if (own.length > 1) night.medal('cave', 'Pechvogel', 'hatte die schlechtesten Würfe', own.map(([id, L]) => [id, -L.reduce((a, b) => a + b, 0) / L.length] as const)); }
  s.play('smoke'); s.mood('all', 'fear'); yield 1.4; yield* s.say('k1255'); yield .5; yield* s.leave();
}

/** Each one knows something about one way, and all three ways are known when there are three players. In a small crew everybody knows two. At the last door the lockpick tells one more. */
function deal(s: Show, kinds: readonly Way[]): Map<string, number[]> {
  const out = new Map<string, number[]>(), order = s.mix([0, 1, 2]), each = s.crew.length < 3 ? 2 : 1; let k = 0; for (const m of s.mix(s.crew)) { const L: number[] = []; for (let j = 0; j < each; j++) L.push(order[k++ % 3]!); out.set(m.id, L); }
  if (s.view().data.at === ((s.view().data.path as unknown[]).length - 1)) for (const m of s.crew) if (s.night.use(m.id, 'lockpick')) { const L = out.get(m.id)!, more = [0, 1, 2].filter(q => !L.includes(q)).sort((a, b) => Number(kinds[b] === 'good') - Number(kinds[a] === 'good'))[0]; if (more !== undefined) L.push(more); } return out;
}
/** Who throws: the one with this skill, or somebody who has done it least */
function thrower(s: Show, skill: Skill, skillOf: (id: string) => Skill, throws: ReadonlyMap<string, readonly number[]>): string {
  const L = s.active, n = (id: string) => throws.get(id)?.length ?? 0, least = Math.min(...L.map(m => n(m.id))), can = L.filter(m => skillOf(m.id) === skill && n(m.id) <= least + 1); return s.one(can.length ? can : L.filter(m => n(m.id) === least)).id;
}
