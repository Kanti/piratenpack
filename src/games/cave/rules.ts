// The cave with the treasure. Everybody has one skill and gets secret hints. The crew talks, decides on a way, and then one of them throws the die.
import type { Script, Show } from '../show/engine.ts';
import { DIE } from '../calls.ts';
import { isEnough, rollOf, throwFor, type Odds, type Turn } from '../../shared/dice.ts';
import { WEIGHT, together, type Success } from '../show/purse.ts';
import type { Panel, Tag } from '../../shared/show.ts';
import type { Line } from './lines.ts';
import { BONUS, DOOR, GREEN, MOST, PLACES, SKILLS, TOLL, WALK, hintOf, type Place, type Skill, type Way } from './places.ts';

/** Seconds: for the first talk, for the next ones, and to throw the die. BOOTY: what everybody finds in the pockets of IronTooth */
const THROW = 12, BOOTY = 20, MOST_CURSES = 2, POINTS: Record<Way, number> = { good: 2, fair: 1, bad: 0 };
/** What Krakeel says about the way, once like this and once like that */
const WAYS: Record<Way, { title: string; says: readonly [Line, Line] }> = { good: { title: 'Ein sicherer Weg', says: ['k1264', 'k1267'] }, fair: { title: 'Ein riskanter Weg', says: ['k1265', 'k1268'] }, bad: { title: 'Der schlimmste Weg', says: ['k1266', 'k1269'] } };
const RULE = `Grün ist gut. Bei Rot zahlt jeder ${TOLL} Dublonen.`;
export const placesFor = (n: number): number => n <= 4 ? 3 : 4;
/** What the board says about the fame at the end */
const LESS: Record<Success, string> = { done: 'Voller Ruhm für die Crew', close: 'Ein Viertel weniger Ruhm für die Crew', failed: 'Nur der halbe Ruhm für die Crew' };
/** So good was the crew, when it has failed so many times */
export const successOf = (fails: number, all: number): Success => fails <= 1 ? 'done' : fails <= all / 2 ? 'close' : 'failed';

export function* cave(s: Show, places = placesFor(s.crew.length)): Script {
  const { night } = s, watch = (title = 'Schau nach vorn!', small?: string): Panel => ({ kind: 'look', key: `watch-${title}`, title, small }), all = s.ids; s.panel = () => watch();
  const way: readonly Place[] = [...s.mix(PLACES).slice(0, places), DOOR], useful = s.mix([...new Set(way.flatMap(p => p.ways.map(c => c.skill)))]), skills = new Map<string, Skill>(), rest = s.mix((Object.keys(SKILLS) as Skill[]).filter(k => !useful.includes(k))), deck = [...useful, ...rest];
  /** Who comes later gets a skill too. */
  const skillOf = (id: string): Skill => { let k = skills.get(id); if (!k) { skills.set(id, k = deck[skills.size % deck.length]!); } return k; };
  const said = new Map<Way, number>(), heard = new Set<string>(), points = new Map<string, number>(), throws = new Map<string, number[]>(), bitten = new Set<string>(), add = (id: string, n: number) => points.set(id, (points.get(id) ?? 0) + n);
  s.set({ path: way.map(p => p.id), at: -1, skills: {}, roller: null, way: null, curses: Object.fromEntries(all.map(id => [id, night.cursed(id)])) });

  // Through the jungle. Somebody was faster.
  s.play('jungle'); s.mood('all', 'joy'); yield 1.4; yield* s.say('k1201'); yield 1; s.play('stuck'); yield .9; yield* s.say('e1202'); s.mood('all', 'relief'); yield* s.say('k1203', 'e1214', 'k1215'); s.mood('all', 'calm'); yield* s.say('e1216', 'k1217');
  const fate = (['save', 'leave', 'rob'] as const)[yield* s.decide('ironTooth', 'Was machen wir mit Eisenzahn?', [{ text: 'Retten', small: 'Vielleicht hilft er euch später', icon: 'hands' }, { text: 'Liegen lassen', small: 'Er wollte es ja so', icon: 'stone' }, { text: 'Ausrauben', small: `Jeder bekommt ${BOOTY} Dublonen`, icon: 'loot' }], { says: 'k1263' })]!; night.choices.ironTooth = fate; s.set({ ironTooth: fate });
  if (fate === 'save') { s.play('save'); s.mood('all', 'grim'); yield 1.5; s.mood('all', 'joy'); yield* s.say('e1204'); } else if (fate === 'leave') { s.play('left'); yield* s.say('e1205'); } else { s.play('rob'); s.mood('all', 'joy'); yield* s.pay(new Map(all.map(id => [id, BOOTY])), .6); yield* s.say('e1206', 'k1207'); }

  // Everybody takes a torch, and with it a skill.
  s.mood('all', 'calm'); s.play('torches'); yield .8; for (const id of s.ids) skillOf(id); const tags = () => s.tags(Object.fromEntries(s.ids.map((id): [string, Tag] => [id, { text: SKILLS[skillOf(id)].name }])));
  s.set({ skills: Object.fromEntries(s.ids.map(id => [id, skillOf(id)])) }); tags(); s.panel = id => { const k = SKILLS[skillOf(id)]; return { kind: 'secret', key: 'skill', title: 'Das bist du:', text: k.name, more: k.can, icon: skillOf(id) }; }; yield* s.say('k1208'); yield 2.6; s.tags(null);

  /** After a bad throw the way stays closed. It opens when everybody has paid, and who has too little gold gets a curse. since: when the throw was lost */
  const pays = function* (p: Place, since: number): Script {
    const L = s.ids.filter(id => !id.startsWith('guest-')), poor = L.filter(id => night.purse.of(id) < TOLL), title = 'Verpatzt!', small = `Jeder zahlt ${TOLL} Dublonen.`; s.board({ big: title, small }); s.panel = () => watch(title, small); yield* s.say(p.toll); s.mood('all', 'sad');
    s.set({ toll: s.clock - since + 1 }); yield* s.pay(new Map(L.map(id => [id, -TOLL])), 2.4); s.board(null); const hit = poor.filter(id => night.curse(id)); if (hit.length) { s.set({ curses: Object.fromEntries(all.map(id => [id, night.cursed(id)])) }); s.tags(Object.fromEntries(hit.map((id): [string, Tag] => [id, { text: 'Fluch', tone: 'bad' }]))); s.mood(hit, 'fear'); yield* s.say('k1279'); s.tags(null); } yield 1;
  };
  let fails = 0; for (const [i, p] of way.entries()) {
    s.panel = () => watch(); s.mood('all', i ? 'calm' : 'fear'); s.play('walk', { at: i, roller: null, way: null, face: null, won: null }); yield i ? WALK.leaves + WALK.arrives : 3.6;
    const kinds = s.mix<Way>(['good', 'fair', 'bad']), picked = i === way.length - 1 && !!night.owner('lockpick'), hints = deal(s, kinds), told = (id: string) => (hints.get(id) ?? []).map(k => hintOf(skillOf(id), p.ways[k]!, kinds[k]!)).join(' ');
    s.play('tells'); s.panel = id => { const text = told(id); return text ? { kind: 'secret', key: `hint${i}`, title: 'Nur du weißt das:', text, more: SKILLS[skillOf(id)].name, icon: skillOf(id) } : watch(); }; yield* s.say(p.tells); if (picked) yield* s.say('k1213'); if (!i) yield* s.say('k1209'); else if (i === 1) yield* s.say('k1212'); else yield 1;

    s.mood('all', 'fear'); s.play('vote'); const at = yield* s.decide(`way${i}`, p.title, p.ways.map(c => ({ text: c.text })), { says: p.asks, hint: told, bot: id => { const H = hints.get(id) ?? [], good = H.find(k => kinds[k] === 'good'), free = [0, 1, 2].filter(k => !H.some(h => h === k && kinds[h] === 'bad')); return good ?? s.one(free); } }), kind = kinds[at]!; for (const [id, v] of s.votes) add(id, POINTS[kinds[v]!]);

    // One of them throws the die. Who can do this well comes first, but nobody has to do everything. The better the way, the more sides of the die are green.
    const skill = p.ways[at]!.skill, who = thrower(s, skill, skillOf, throws), can = skillOf(who) === skill, base = GREEN[kind], helped = can ? Math.min(MOST, base + BONUS) : base, sides = Math.max(1, helped - (bitten.has(who) ? 0 : Math.min(MOST_CURSES, night.cursed(who)))), bites = helped - sides, face = 1 + Math.floor(s.random() * 6), won = isEnough(face, sides), name = s.name(who); if (bites) bitten.add(who); throws.set(who, [...throws.get(who) ?? [], face]);
    const big = WAYS[kind].title, says = WAYS[kind].says[said.get(kind) ?? 0]!, ends = `Eine ${DIE[face]}! ${won ? 'Geschafft!' : 'Das reicht nicht.'}`; said.set(kind, ((said.get(kind) ?? 0) + 1) % 2); s.panel = () => watch(); s.mood([who], 'grim'); s.play('roller', { way: at, roller: who, throw: null }); s.soon(`${name} würfelt!`); s.soon(ends); yield .5;
    s.board({ big, odds: { sides: base } }); yield* s.say(says); s.tags({ [who]: { text: can ? SKILLS[skill].name : 'Du!', tone: 'gold' } }); yield .4;
    if (helped > base) { s.board({ big, small: `${SKILLS[skill].name}: ${helped - base} ${helped - base === 1 ? 'Seite' : 'Seiten'} mehr grün`, odds: { sides: helped } }); if (!heard.has('skill')) { heard.add('skill'); yield* s.say('k1270'); } else yield 1.8; }
    if (bites) { s.board({ big, small: `Fluch: ${bites} ${bites === 1 ? 'Seite wird' : 'Seiten werden'} rot`, odds: { sides } }); if (!heard.has('curse')) { heard.add('curse'); yield* s.say('k1271'); } else yield 1.8; }
    s.board({ big: `${name} würfelt`, small: RULE, odds: { sides } }); yield* s.call(`${name} würfelt!`, 'krakeel', .4); yield* s.say(i ? 'k1211' : 'k1210'); s.play('throw');

    // While somebody shakes the phone, the TV shows the same die. Then the server calculates the throw, and TV and phone show it at the same time.
    const others = watch(`${name} würfelt.`, RULE), shakes = (more: Partial<Extract<Panel, { kind: 'shake' }>>, title = 'Schüttel dein Handy!', small = RULE) => (id: string): Panel => id === who ? { kind: 'shake', key: `throw${i}`, title, small, odds: { sides }, roll: null, ...more } : others; let held: Shaken | null = null, power: number | null = null; const from = s.clock, bot = s.crew.find(m => m.id === who)?.bot ? 1.2 + s.random() * 1.6 : Infinity;
    yield* s.action({ seconds: THROW, panel: shakes({}), live: () => held?.pose ?? null, onAct: (id, v) => { const a = id === who && power === null ? shakenOf(v) : null; if (!a) return; held = a.pose ? a : held; if (a.power !== undefined) power = a.power; }, onTick: () => { if (s.clock - from > bot) power ??= .3 + s.random() * .6; }, done: () => power !== null || !s.active.some(m => m.id === who) });
    const q = (held as Shaken | null)?.pose?.slice(3) ?? [1, 2, 3, 4].map(() => s.random() - .5), t = throwFor(face, power ?? .3, q as unknown as Turn, s.random), start = s.clock; s.live = null; const lies = (more: Partial<Odds>, title: string, small?: string) => { const f = shakes({ odds: { sides, ...more }, roll: t }, title, small); s.panel = id => { const o = f(id); return o.kind === 'shake' ? { ...o, since: s.clock - start } : o; }; };
    lies({}, 'Daumen drücken!'); s.play('dice', { throw: t, won: null }); yield rollOf(t).seconds + .15; const result = won ? `Eine ${face} reicht.` : `Eine ${face} reicht nicht. Das kostet jeden ${TOLL} Dublonen.`, word = won ? 'Geschafft!' : 'Verpatzt!'; lies({ hit: face }, word, result); s.board({ big: word, small: result, odds: { sides, hit: face } }); s.set({ won }); s.mood('all', won ? 'joy' : 'fear'); yield* s.call(ends, 'krakeel', 2);

    // What comes of it
    s.board(null); s.tags(null); s.panel = () => watch(); if (won) add(who, can ? 3 : 2); else fails++; s.play(won ? 'win' : 'lose', { toll: null }); const lost = s.clock; s.mood('all', won ? 'joy' : 'fear'); if (!won) s.mood([who], 'sad'); yield won ? .8 : 1.2; yield* s.say(won ? p.win : p.lose); yield .3; if (!won) yield* pays(p, lost);
  }

  // The chamber with the treasure
  const how = successOf(fails, way.length), who = all.filter(id => s.ids.includes(id)); s.play('chamber', { at: way.length, roller: null, way: null, how }); s.mood('all', 'joy'); yield WALK.leaves + WALK.arrives; s.board({ big: fails ? `${way.length - fails} von ${way.length} Würfen geschafft` : 'Alle Würfe geschafft!', small: LESS[how] }); yield* s.say(how === 'done' ? 'k1251' : how === 'close' ? 'k1252' : 'k1253');
  s.board(null); s.play('gold'); yield* s.say('k1254'); yield* s.praise(together(who.map(id => ({ id, score: points.get(id) ?? 0 })), WEIGHT.late, how));
  if (who.length > 1) { const own = [...throws].filter(([id]) => who.includes(id)); night.medal('cave', 'Höhlenfuchs', 'hat die eigene Fähigkeit am besten genutzt', who.map(id => [id, points.get(id) ?? 0] as const), 0); if (own.length > 1) night.medal('cave', 'Pechvogel', 'hatte die schlechtesten Würfe', own.map(([id, L]) => [id, -L.reduce((a, b) => a + b, 0) / L.length] as const)); }
  s.play('smoke'); s.mood('all', 'fear'); yield 1.4; yield* s.say('k1255'); yield .5; yield* s.leave();
}

/** What the phone sends while somebody shakes it: the place and the turn of the die. With a power at the end, or with only a number, the die flies. */
interface Shaken { pose: readonly number[] | null; power?: number }
export function shakenOf(v: unknown): Shaken | null {
  const power = (n: number) => Math.min(1, Math.max(0, n)); if (typeof v === 'number' && Number.isFinite(v)) return { pose: null, power: power(v) }; if (!Array.isArray(v) || v.length < 7 || v.length > 8 || !v.every((n): n is number => typeof n === 'number' && Math.abs(n) <= 9)) return null; return { pose: v.slice(0, 7), ...(v.length === 8 && { power: power(v[7]!) }) };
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
