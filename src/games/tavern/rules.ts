// Two games at one table. First a guest tells a true story, and its last word is missing: Everybody invents one, then looks for the real one.
// Then Berta asks for a number about somebody in the room. The others guess it, and that one may lie.
import { TOOTH } from '../market/rules.ts';
import type { Script, Show } from '../show/engine.ts';
import { names } from '../calls.ts';
import { TRIP } from '../../shared/show.ts';
import { WEIGHT, byPlace } from '../show/purse.ts';
import type { Slip } from '../../shared/show.ts';
import { LINES, QUESTIONS, YARNS, type Question, type Yarn } from './lines.ts';

/** So long the crew can write, choose, ask and guess */
export const WRITES = 50, CHOOSES = 25, ANSWERS = 20, GUESSES = 45;
/** Points for the truth, for each one who believes the own lie, and one more for those who write the truth before they can know it */
export const TRUTH = 2, FOOLED = 1, SEER = 1;
/** With so many players the crew guesses the sum of all. Then nobody waits. */
export const MANY = 6;
/** A game about others needs at least three. */
const LEAST = 3;

// ---------------------------------------------------------------- The stories
/** The same words, without small differences */
export const plain = (t: string): string => t.toLowerCase().replace(/ß/g, 'ss').replace(/[^a-zäöü0-9 ]/g, '').replace(/^\s*(der|die|das|dem|den|des|ein|eine|einen|einem|einer|ne|nen|nem|ihre|ihren|seine|seinen)\s+/, '').replace(/\s+/g, ' ').trim();
/** How many letters are different */
function typos(a: string, b: string): number { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))); row = next; } return row[b.length]!; }
/** Is this the truth? A typing mistake does not matter, and more words around it do not matter. A year must be exact. */
export function isTruth(Y: Yarn, text: string): boolean {
  const t = plain(text), words = t.split(' '); return [Y.truth, ...Y.also ?? []].map(plain).some(r => t === r || (!/\d/.test(r) && ((r.length >= 5 && typos(t, r) <= (r.length >= 10 ? 2 : 1)) || (` ${t} `.includes(` ${r} `) && !words.some(w => /^(kein|nicht|ohne)/.test(w))))));
}
interface Paper { text: string; /** who has written it. Nobody: it comes from the tavern. */ by: string[]; true: boolean; votes: string[] }

/** last: Berta has no time for her own game tonight, so the crew gets the two papers now. */
export function yarns(s: Show, rounds = 3, last = false): Script { const first = s.night.tales, tales = [...first.flatMap(k => YARNS.filter(Y => Y.story === k)), ...s.mix(YARNS.filter(Y => !first.includes(Y.story)))].slice(0, rounds); s.needs(...tales.flatMap(Y => [Y.story, Y.tells])); return tell(s, tales, last); }
function* tell(s: Show, tales: readonly Yarn[], last: boolean): Script {
  const { night } = s, rounds = tales.length, fooled = new Map<string, number>(), naive = new Map<string, number>(), seers = new Map<string, number>(); let first = true; s.invite(LEAST);
  s.panel = () => ({ kind: 'look', key: 'watch', title: 'Schau nach vorn!' });
  s.play('arrive', { round: 0, golden: night.dropped.has('market') }); s.mood('all', 'joy'); yield 1.4; yield* s.say('b301', 'k346', 'b346'); s.mood('all', 'calm'); if (night.dropped.has('market')) yield* snatch(s);
  yield* s.say('k301'); s.play('guest'); yield .5; yield* s.say('p300');
  for (const [i, Y] of tales.entries()) {
    if (i) { s.play('guest', { round: i }); yield .4; yield* s.say(i === rounds - 1 ? 'p302' : 'p301'); }
    s.play('story', { round: i }); s.board({ big: Y.text }); yield* s.say(Y.story); s.play('hiccup'); yield 1.1;
    if (first) yield* s.say('k302', 'k303');
    s.play('write'); const knows = new Set<string>(), lies = yield* write(s, Y, i, knows); s.play('papers'); const papers = mixPapers(s, Y, lies); for (const p of papers) s.soon(aloud(p.text)); show(s, Y, papers); yield .6; if (first) yield* s.say('k304'); first = false;
    const key = `yarn${i}`, options = (id: string) => papers.map(p => p.by.includes(id) ? { text: p.text, small: 'deine Lüge', off: true } : { text: p.text });
    s.play('choose'); const picks = yield* s.ask<number>({ seconds: CHOOSES, least: 2, reads: { texts: papers.map(p => aloud(p.text)) }, who: m => !knows.has(m.id), others: id => knows.has(id) ? { kind: 'look', key: 'watch', title: 'Psst! Du kennst die Wahrheit', small: 'Lass dir nichts anmerken.' } : null, panel: (id, a) => ({ kind: 'choice', key, title: 'Was ist wahr?', small: Y.text, options: options(id), chosen: a === undefined ? [] : [a] }), read: (v, id) => typeof v === 'number' && papers[v] && !papers[v]!.by.includes(id) ? v : undefined });
    for (const [id, v] of picks) papers[v]!.votes.push(id); const seen = s.ids.filter(id => knows.has(id)); for (const id of seen) { papers.find(p => p.true)!.votes.push(id); seers.set(id, (seers.get(id) ?? 0) + 1); }
    yield* reveal(s, Y, papers, fooled, naive, seen);
    const score = new Map(s.ids.map(id => [id, 0])); for (const p of papers) for (const id of p.votes) { if (p.true) score.set(id, score.get(id)! + TRUTH); else for (const liar of p.by) score.set(liar, score.get(liar)! + FOOLED); } for (const id of seen) score.set(id, score.get(id)! + SEER);
    yield* s.praise(byPlace([...score].map(([id, n]) => ({ id, score: n })), WEIGHT.early / rounds)); s.board(null); s.tags(null); s.mood('all', 'calm');
  }
  const crew = s.crew.filter(m => !m.id.startsWith('guest-')); night.liar = [...fooled].filter(([id]) => !id.startsWith('guest-')).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  if (crew.length > 1) {
    night.medal('yarn', 'Größter Lügner', 'hat die meisten auf eine Lüge hereinfallen lassen', fooled, 0); night.medal('yarn', 'Gutgläubiger', 'hat in der Taverne die meisten Lügen geglaubt', naive, 0); night.medal('yarn', 'Wahrsager', 'hat die Wahrheit aufgeschrieben, bevor alle sie hörten', seers, 0);
    if (night.liar) night.remember('Wer hat in der Taverne am besten gelogen?', s.name(night.liar), crew.map(m => m.name));
  }
  const Y = s.one(tales); night.remember(`Was war in der Taverne wahr? ${Y.text}`, Y.truth, Y.lies.slice(0, 4)); s.play('laugh'); s.mood('all', 'joy'); yield .3; yield* s.say('k307'); s.dismiss(); if (last) yield* papers(s);
}
/** The crew was not at the market. So Captain IronTooth takes the golden telescope from the wall of the tavern. */
function* snatch(s: Show): Script {
  yield* s.say('b343'); s.play('ironTooth'); s.mood('all', 'fear'); yield 2; yield* s.say('k213'); s.play('takes'); yield .7; yield* s.say('e201');
  const telescope = (['shout', 'trip', 'ignore'] as const)[yield* s.decide('telescope', 'Eisenzahn geht mit Bertas Fernrohr!', [{ text: 'Hinterherrufen' }, { text: 'Bein stellen' }, { text: 'Ignorieren' }], { says: 'k240' })]!; s.night.choices.telescope = telescope; s.night.remember(...TOOTH(telescope));
  const did = telescope === 'ignore' ? 'laughs' : telescope === 'trip' ? 'trips' : 'answers'; s.play(did, { did, tripper: s.one(s.active).id }); s.mood('all', telescope === 'trip' ? 'joy' : telescope === 'shout' ? 'grim' : 'sad'); yield telescope === 'trip' ? TRIP.says : .7; yield* s.say(telescope === 'trip' ? 'e301' : telescope === 'shout' ? 'e203' : 'e205');
  s.play('gone'); s.mood('all', 'calm'); yield 2.8; yield* s.say('k214');
}
/** Everybody writes a lie. Who hits the truth has its points at once, and writes a lie too, so nobody sees it. */
function* write(s: Show, Y: Yarn, i: number, knows: Set<string>): Script<Map<string, string>> {
  const spare = s.mix(Y.lies);
  return yield* s.ask<string>({
    seconds: WRITES, least: 3, bot: () => spare.pop() ?? '', panel: (id, a) => ({ kind: 'text', key: `lie${i}`, title: knows.has(id) && a === undefined ? 'Und jetzt eine Lüge!' : 'Denk dir eine Lüge aus!', small: Y.text, most: 32, hint: 'Deine Lüge', done: a ?? null, note: !knows.has(id) ? undefined : a === undefined ? 'Das stimmt sogar! Die Punkte hast du sicher. Verrat nichts und schreib noch eine Lüge.' : 'Psst! Du kennst die Wahrheit.' }),
    read: (v, id) => { if (typeof v !== 'string') return undefined; const t = [...v.replace(/\s+/g, ' ').trim()].slice(0, 32).join(''); if (!plain(t)) return undefined; if (isTruth(Y, t)) { knows.add(id); s.news = true; return undefined; } return t; },
  });
}
/** All papers on the wall. Equal lies hang there only once. When there are too few, the tavern adds some. */
function mixPapers(s: Show, Y: Yarn, lies: ReadonlyMap<string, string>): Paper[] {
  const L: Paper[] = [{ text: Y.truth, by: [], true: true, votes: [] }]; for (const [id, text] of lies) { if (!plain(text)) continue; const same = L.find(p => !p.true && plain(p.text) === plain(text)); if (same) same.by.push(id); else L.push({ text, by: [id], true: false, votes: [] }); }
  for (const text of s.mix(Y.lies)) if (L.length < 4 && !L.some(p => plain(p.text) === plain(text))) L.push({ text, by: [], true: false, votes: [] }); return s.mix(L);
}
/** A paper as a sentence of its own */
const aloud = (text: string): string => /[.!?]$/.test(text) ? text : `${text}.`;
/** shown: these papers have told who wrote them */
function show(s: Show, Y: Yarn, papers: readonly Paper[], shown: ReadonlySet<Paper> = new Set(), over = false): void {
  s.board({ big: Y.text, slips: papers.map((p): Slip => shown.has(p) ? { text: p.text, small: p.true ? 'die Wahrheit' : p.by.length ? `von ${p.by.map(id => s.name(id)).join(' und ')}` : 'vom Erzähler', by: p.votes, tone: p.true ? 'gold' : 'bad' } : { text: p.text, tone: over ? 'dim' : undefined }), across: papers.length > 4 ? 3 : 2 });
}
function* reveal(s: Show, Y: Yarn, papers: readonly Paper[], fooled: Map<string, number>, naive: Map<string, number>, seen: readonly string[]): Script {
  const shown = new Set<Paper>(), lies = papers.filter(p => !p.true && p.votes.length).sort((a, b) => a.votes.length - b.votes.length);
  const whose = (p: Paper, i: number): string => `${i ? 'Auch gelogen! ' : ''}${p.by.length ? `Das war von ${names(p.by.map(id => s.name(id)))}!` : 'Das war der Erzähler!'}`; for (const [i, p] of lies.entries()) s.soon(whose(p, i));
  for (const [i, p] of lies.entries()) {
    shown.add(p); show(s, Y, papers, shown); s.play('lie', { by: p.by, fooled: p.votes }); s.mood(p.votes, 'sad'); s.mood(p.by, 'joy'); for (const id of p.votes) naive.set(id, (naive.get(id) ?? 0) + 1); for (const id of p.by) fooled.set(id, (fooled.get(id) ?? 0) + p.votes.length);
    if (!i) yield* s.say('k305'); yield* s.call(whose(p, i), 'krakeel', i ? 2.3 : .6);
  }
  const T = papers.find(p => p.true)!; if (!lies.length && papers.some(p => p.votes.length)) yield* s.say('k306'); s.mood('all', 'calm');
  shown.add(T); show(s, Y, papers, shown, true); s.play('truth', { found: T.votes }); s.mood(T.votes, 'joy'); yield* s.say(Y.tells);
  if (seen.length) { s.tags(Object.fromEntries(seen.map(id => [id, { text: 'Hat es gewusst!', tone: 'gold' as const }]))); const who = names(seen.map(id => s.name(id))); s.soon(`${who} ${seen.length > 1 ? 'haben' : 'hat'} es gewusst!`); yield* s.say('k308'); yield* s.call(`${who} ${seen.length > 1 ? 'haben' : 'hat'} es gewusst!`, 'krakeel', .2); }
}

// ---------------------------------------------------------------- Berta's round
export function guesses(s: Show, rounds = 3): Script { const sum = s.crew.length >= MANY, questions = s.mix(QUESTIONS.filter(q => q.most || s.crew.length > 3)).slice(0, sum ? Math.max(1, Math.round(rounds * .67)) : rounds); s.needs(...questions.map(q => q.line)); return ask(s, questions, sum); }
function* ask(s: Show, questions: readonly Question[], sum: boolean): Script {
  const { night } = s; s.invite(LEAST); const n = questions.length, real = s.mix(s.crew.filter(m => !m.id.startsWith('guest-'))).map(m => m.id), asked = [...real, ...s.mix(s.crew.filter(m => m.id.startsWith('guest-'))).map(m => m.id)];
  const off = new Map<string, number>(), far = new Map<string, number>();
  s.panel = () => ({ kind: 'look', key: 'watch', title: 'Schau nach vorn!' }); s.play('sits', { target: null }); yield 1.6; yield* s.say('b310'); if (sum) yield* s.say('b313'); else yield* s.say('b311');
  for (const [i, q] of questions.entries()) {
    const who = asked[i % asked.length]!, most = q.most || s.crew.length - 1; s.tags(null); s.mood('all', 'calm');
    const result = sum ? yield* together(s, q, i, most) : yield* one(s, q, i, most, who), { truth, guess } = result;
    // Who is nearest?
    const miss = (id: string) => Math.abs((guess.get(id) ?? -1e6) - truth), L = s.ids.filter(id => sum || id !== who), best = Math.min(...[...guess.keys()].map(miss)), near = L.filter(id => guess.has(id) && miss(id) === best);
    s.play('truth', { target: sum ? null : who }); s.board({ big: `${truth.toLocaleString('de')} ${q.unit}`, small: sum ? `${LINES[q.line].replace('äh, ', '')} Alle zusammen.` : `${s.name(who)}: „${q.what}“` }); s.tags(Object.fromEntries([...guess].map(([id, v]) => [id, { text: v.toLocaleString('de'), tone: near.includes(id) ? 'gold' as const : undefined }]))); s.mood(near, 'joy');
    const wide = L.filter(id => !guess.has(id) || miss(id) > Math.max(most * .02, 1, truth * .5)); if (!sum && wide.length * 2 > L.length) s.mood([who], 'joy'); yield .2; yield* s.call(told(q, truth), 'krakeel', 1); yield* s.say(best <= Math.max(1, truth * .15) ? 'b315' : 'b316');
    for (const id of L) off.set(id, (off.get(id) ?? 0) + Math.min(3, miss(id) / Math.max(1, truth))); if (!sum) far.set(who, wide.length / L.length);
    // The one with the secret beats everybody who is far away.
    const rank = [...L].sort((a, b) => miss(a) - miss(b)), score = new Map(L.map(id => [id, -rank.findIndex(o => miss(o) === miss(id))])); if (!sum) score.set(who, -(L.length - wide.length) + .5 - (wide.length ? 0 : 1));
    yield* s.praise(byPlace([...score].map(([id, x]) => ({ id, score: x })), WEIGHT.early / n)); s.board(null); s.tags(null);
  }
  s.mood('all', 'calm'); if (real.length > 1) { night.medal('guess', 'Menschenkenner', 'kennt die Crew am besten', [...off].map(([id, x]) => [id, -x] as const)); if (sum) night.medal('guess', 'Schaumschläger', 'hat am weitesten danebengeschätzt', off); else night.medal('guess', 'Pokergesicht', 'hat die Crew am besten getäuscht', far, 0); } s.dismiss();

  yield* papers(s);
}
/** Two papers, two ways. Who has lied best gets only water. */
function* papers(s: Show): Script {
  const { night } = s; s.play('past', { target: null }); yield 1.6; yield* past(s); s.play('notes'); yield 1.4; yield* s.say('b340', 'k340'); if (night.liar && s.ids.includes(night.liar)) { s.play('water', { target: night.liar }); s.mood([night.liar], 'sad'); yield .5; yield* s.say('b341'); s.mood([night.liar], 'calm'); }
  s.play('leave', { target: null }); yield* s.say('k341'); yield* s.leave();
}
/** Berta asks the crew a question. The answer comes back at the treasure. */
function* past(s: Show): Script {
  const { night } = s; yield* s.say('b344', 'b347', 'b348', 'b349', 'b350', 'k347', 'b391');
  const berta = (['promise', 'gold', 'silent'] as const)[yield* s.decide('berta', 'Was macht ihr, wenn ihr Margarete findet?', [{ text: 'Wir bringen sie heim', small: 'Das ist ein Versprechen', icon: 'hands' }, { text: 'Wir wollen nur das Gold', small: 'Ehrlich, aber hart', icon: 'loot' }, { text: 'Das geht dich nichts an', small: 'Krakeel würde das gefallen' }], { says: 'b396', hint: s.secrets('Am Fenster steht ein Teller. Er ist sauber, und Berta lässt keinen dort sitzen.', 'Seit Berta erzählt, schwitzt Krakeel. Du wusstest gar nicht, dass Papageien schwitzen.', 'Berta dreht einen kleinen Beutel mit Dublonen in der Hand. Sie sieht ihn böse an.') })]!; night.choices.berta = berta;
  if (berta === 'promise') { s.mood('all', 'calm'); yield* s.say('b392'); s.note('Ihr habt einen Brief für Margarete.'); yield* s.say('k348'); } else if (berta === 'gold') { yield* s.say('b393'); yield* s.pay(new Map(s.ids.map(id => [id, WAGE]))); } else { s.mood('all', 'fear'); yield* s.say('b394'); s.mood('all', 'calm'); s.trust(1); yield* s.say('k349'); }
  const D = { promise: 'Dass wir Margarete heimbringen', gold: 'Dass wir nur das Gold wollen', silent: 'Dass es sie nichts angeht' }; night.remember('Was habt ihr Berta über Margarete gesagt?', D[berta], [...Object.values(D), 'Dass Margarete längst reich ist']);
}
/** What Berta gives to each one who is honest */
const WAGE = 25;
interface Result { truth: number; guess: Map<string, number> }
const told = (q: Question, n: number): string => n === 1 ? 'Nur eins!' : `${n} ${q.unit}!`;
const usual = (s: Show, q: Question, most: number): number => { const a = Math.min(most, q.usual[0]), b = Math.min(most, Math.max(q.usual[1], q.most ? 0 : most)); return Math.round(a + (b - a) * s.random() ** 1.8); };

/** One is asked. The answer and the guesses come at the same time, while the crew talks. */
function* one(s: Show, q: Question, i: number, most: number, who: string): Script<Result> {
  const name = s.name(who), key = `guess${i}`, target = s.crew.find(m => m.id === who)!; let truth: number | null = null; s.play('ask', { target: who, round: i }); s.mood([who], 'fear'); s.soon(`${name}, sie meint dich!`); yield .7; if (i) yield* s.say('b317'); yield* s.call(`${name}, sie meint dich!`, 'krakeel', 0); s.board({ big: LINES[q.line], small: `Berta fragt ${name}` }); yield* s.say(q.line);
  if (!i) yield* s.say('b312', 'b319'); s.play('question'); s.mood([who], 'calm'); s.board({ big: LINES[q.line], small: `Fragt ${name} aus!` });
  // A sailor of the server says something too. It is a lie, or not.
  if (target.bot) { truth = usual(s, q, most); const says = s.random() < .5 ? Math.min(most, Math.round(truth * (.85 + s.random() * .3))) : usual(s, q, most); s.tags({ [who]: { text: `„${s.one(['Nur', 'Bestimmt', 'Höchstens'])} ${says}!“` } }); }
  const answers = yield* s.ask<number>({
    seconds: GUESSES, least: 10, read: v => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= most ? v : undefined, bot: id => id === who ? truth! : usual(s, q, most),
    panel: (id, a) => id === who ? { kind: 'number', key: `${key}-me`, title: 'Nur du siehst das!', small: LINES[q.line], min: 0, max: most, step: 1, start: 0, curved: most > 60, unit: q.unit, done: a ?? null, send: 'Ehrlich!' } : { kind: 'number', key, title: `Was sagt ${name}?`, small: `„${q.what}“`, min: 0, max: most, step: 1, start: 0, curved: most > 60, unit: q.unit, done: a ?? null, send: 'Schätzen' },
  });
  // Somebody who does not answer has an average secret.
  truth = answers.get(who) ?? usual(s, q, most); answers.delete(who); s.soon(told(q, truth)); s.tags(null); s.play('hush'); yield* s.say('b314'); return { truth, guess: answers };
}
/** Everybody is asked. Then the crew guesses the sum. */
function* together(s: Show, q: Question, i: number, most: number): Script<Result> {
  const read = (max: number) => (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max ? v : undefined; s.play('ask', { target: null, round: i }); if (i) yield* s.say('b318'); s.board({ big: LINES[q.line], small: 'Antwortet heimlich und ehrlich!' }); yield* s.say(q.line);
  const mine = yield* s.ask<number>({ seconds: ANSWERS, read: read(most), bot: () => usual(s, q, most), panel: (_, a) => ({ kind: 'number', key: `mine${i}`, title: 'Nur du siehst das!', small: LINES[q.line], min: 0, max: most, step: 1, start: 0, curved: most > 60, unit: q.unit, done: a ?? null, send: 'Ehrlich!' }) });
  const all = most * s.crew.length, truth = s.ids.reduce((a, id) => a + (mine.get(id) ?? usual(s, q, most)), 0); s.play('question', { target: null }); s.board({ big: 'Und alle zusammen?', small: `Fragt euch aus! ${LINES[q.line].replace('äh, ', '')}` }); const says = s.start('b395');
  const guess = yield* s.ask<number>({ seconds: GUESSES, least: Math.max(10, says), read: read(all), bot: () => { const k = truth * (.4 + s.random() * 1.4); return Math.min(all, Math.round(k)); }, panel: (_, a) => ({ kind: 'number', key: `sum${i}`, title: 'Und alle zusammen?', small: LINES[q.line], min: 0, max: all, step: 1, start: 0, curved: all > 60, unit: q.unit, done: a ?? null, send: 'Schätzen' }) });
  s.soon(told(q, truth)); s.play('hush'); yield* s.say('b314'); return { truth, guess };
}
