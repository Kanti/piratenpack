// The eye of stone. It asks, and who presses first may answer. A right answer gives a curse to somebody else, a wrong one is a curse for yourself.
import { callSeconds, type Script, type Show } from '../show/engine.ts';
import { WEIGHT, byPlace } from '../show/purse.ts';
import type { Panel, Slip } from '../../shared/show.ts';
import type { Line } from './lines.ts';
import { RIDDLES, choose, type Level, type Question } from './riddles.ts';

/** Seconds: to press, to press after somebody was wrong, to answer, to choose a victim, and the punishment for an early finger */
const PRESS = 9, AGAIN = 5, ANSWER = 8, CHOOSE = 8, EARLY = 1.6, TELLS = 40, LOOT = 15, MOST_TRIES = 2;
export const questionsFor = (n: number): number => n <= 4 ? 6 : 7;

/** The answer as a sentence of its own */
const right = (text: string): string => /[.!?]$/.test(text) ? text : `${text}.`;
export function oracle(s: Show, many = questionsFor(s.crew.length)): Script { const take = (level: Level) => s.mix(RIDDLES[level]).slice(0, many), riddles = { easy: take('easy'), normal: take('normal'), hard: take('hard') }; s.needs(...Object.values(riddles).flat().map(q => q.line!)); return gaze(s, many, riddles); }
function* gaze(s: Show, many: number, riddles: Record<Level, readonly Question[]>): Script {
  const { night } = s, watch = (title = 'Schau nach vorn!', small?: string): Panel => ({ kind: 'look', key: `watch-${title}`, title, small }), real = s.ids; s.panel = () => watch(); s.invite(3);
  const points = new Map(s.ids.map(id => [id, 0])), wrongs = new Map(s.ids.map(id => [id, 0])), got = new Map(s.ids.map(id => [id, 0])), add = (M: Map<string, number>, id: string) => M.set(id, (M.get(id) ?? 0) + 1), curses = () => Object.fromEntries(s.ids.map(id => [id, night.cursed(id)]));
  s.set({ curses: curses(), step: null, victim: null, teller: null, offering: null });

  // The rock opens its eye.
  s.play('rock'); s.mood('all', 'fear'); yield 1.6; yield* s.say('k1101'); s.play('opens'); yield 1.8; yield* s.say('o1102', 'k1103');
  yield* s.say('o1104');
  s.play('offer'); const offering = (['loot', 'story', 'challenge'] as const)[yield* s.decide('offering', 'Was bekommt das Auge?', [{ text: 'Beute geben', small: `Jeder zahlt ${LOOT} Dublonen, die Fragen sind leicht`, icon: 'loot' }, { text: 'Geschichte erzählen', small: 'Einer erzählt laut etwas Peinliches', icon: 'tale' }, { text: 'Herausfordern', small: 'Schwere Fragen, doppelter Ruhm', icon: 'dare' }], { says: 'o1141' })]!; night.choices.offering = offering; s.set({ offering });
  if (offering === 'loot') { s.play('loot'); yield* s.pay(new Map(real.map(id => [id, -LOOT])), 2); yield* s.say('o1105'); }
  else if (offering === 'story') {
    const L = s.active.filter(m => real.includes(m.id)), teller = (L.find(m => m.id === night.teased) ?? s.one(L.length ? L : s.crew)).id; s.play('story', { teller }); s.soon(`${s.name(teller)}!`, 'oracle'); s.tags({ [teller]: { text: 'Du!', tone: 'gold' } }); s.mood([teller], 'fear'); yield* s.say('o1106'); yield* s.call(`${s.name(teller)}!`, 'oracle', .2);
    yield* s.ask<true>({ seconds: TELLS, who: m => m.id === teller, once: true, least: 6, read: v => v === 0 ? true : undefined, bot: () => true, panel: () => ({ kind: 'choice', key: 'story', title: 'Erzähl etwas Peinliches!', small: 'Laut, damit es alle hören.', options: [{ text: 'Fertig' }, { text: 'Mir fällt nichts ein', off: true }], chosen: [] }), others: () => watch('Hör gut zu!', `${s.name(teller)} erzählt etwas Peinliches.`) });
    s.tags(null); s.play('laugh'); s.mood('all', 'joy'); yield .6; yield* s.say('o1107');
  } else { s.play('dare'); s.mood('all', 'grim'); yield* s.say('o1108'); }

  // Very slowly into the eye
  s.mood('all', 'fear'); s.play('zoom'); yield 1.2; yield* s.say('k1109'); yield 2; s.play('inside'); yield 1.6; yield* s.say('k1110', 'k1111');

  const level = offering === 'loot' ? 'easy' : offering === 'challenge' ? 'hard' : 'normal', questions = choose(night.moments, riddles[level], many, L => s.mix(L)), glad: Line[] = ['o1112', 'o1113', 'o1114'], angry: Line[] = ['o1115', 'o1116', 'o1117']; let rights = 0, fails = 0, stuck = false;
  const curse = function* (victim: string): Script { s.play('curse', { victim }); s.mood([victim], 'fear'); yield .7; const through = night.curse(victim); if (through) { add(got, victim); s.play('hit', { victim, curses: curses() }); s.mood([victim], 'sad'); s.panel = id => id === victim ? watch('Verflucht!', 'In der Höhle wird es schwerer für dich.') : watch(); if (stuck) yield 1.5; else yield* s.say('k1119'); stuck = true; } else { s.play('guard', { victim }); s.mood([victim], 'joy'); yield* s.say('k1120'); } };

  for (const id of s.ids) s.soon(`${s.name(id)}!`, 'oracle');
  for (const [i, q] of questions.entries()) {
    if (!q.line) s.soon(q.text, 'oracle'); s.soon(right(q.right), 'oracle');
    const slips = s.mix([q.right, ...s.mix(q.wrong).slice(0, offering === 'loot' ? 2 : 3)]), out = new Set<string>(), early = new Set<string>(), tried = new Set<number>();
    const board = (o: { answers?: boolean; now?: number; right?: boolean } = {}) => s.board({ big: q.text, small: q.more, ...(o.answers && { slips: slips.map((text, k): Slip => ({ text, tone: o.right && text === q.right ? 'gold' : o.now === k ? 'bad' : o.right || tried.has(k) ? 'dim' : undefined })), across: 2, split: true }) });
    const button = (id: string, state: 'wait' | 'go' | 'early' | 'out'): Panel => ({ kind: 'buzzer', key: `buzz${i}`, title: state === 'go' ? 'Wer weiß es?' : state === 'early' ? 'Zu früh gedrückt!' : state === 'out' ? 'Du warst schon dran' : 'Hör zu!', state, points: points.get(id) ?? 0, curses: night.cursed(id) });
    s.tags(null); s.mood('all', 'calm'); s.play('ask', { step: null, victim: null }); s.panel = id => button(id, early.has(id) ? 'early' : 'wait'); if (i === questions.length - 1) yield* s.say('o1124');
    // A finger that is on the button before the end of the question has to wait.
    s.onAct = (id, key, v) => { if (key === `buzz${i}` && v === true && !early.has(id)) { early.add(id); s.news = true; } }; board(); if (q.line) yield* s.say(q.line); else yield* s.call(q.text, 'oracle', callSeconds(q.text)); if (q.more) yield Math.min(3, 1 + q.more.length * .03); s.onAct = () => { };
    let solved = false, pressed = false;
    for (let k = 0; k < MOST_TRIES && !solved && s.active.some(m => !out.has(m.id)); k++) {
      const who = yield* race(s, k ? AGAIN : PRESS, out, k ? new Set() : early, button); if (!who) break; pressed = true;
      s.play('answer', { step: who }); s.mood([who], 'fear'); board({ answers: true }); const says = s.hail(`${s.name(who)}!`, 'oracle', .9); yield .4;
      const A = yield* s.ask<number>({ seconds: ANSWER, least: says - .4, who: m => m.id === who, once: true, read: v => typeof v === 'number' && slips[v] !== undefined && !tried.has(v) ? v : undefined, bot: () => s.random() < .55 ? slips.indexOf(q.right) : slips.findIndex((_, j) => slips[j] !== q.right && !tried.has(j)), panel: (_, a) => ({ kind: 'choice', key: `answer${i}-${k}`, title: 'Und? Was ist es?', options: slips.map((text, j) => ({ text, off: tried.has(j) })), chosen: a === undefined ? [] : [a], fixed: true }), others: () => watch('Schau nach vorn!', `${s.name(who)} antwortet.`) }), a = A.get(who);
      if (a !== undefined && slips[a] === q.right) {
        solved = true; add(points, who); s.panel = () => watch(); s.play('right'); board({ answers: true, right: true }); s.mood([who], 'joy'); yield .5; yield* s.call(right(q.right), 'oracle', .3); yield* s.say(glad[rights++ % glad.length]!); s.board(null); s.play('choose');
        const L = s.ids.filter(id => id !== who), V = yield* s.ask<number>({ seconds: CHOOSE, who: m => m.id === who, once: true, read: v => typeof v === 'number' && L[v] ? v : undefined, bot: () => Math.floor(s.random() * L.length), panel: (_, b) => ({ kind: 'choice', key: `curse${i}`, title: 'Wen verfluchst du?', options: L.map(id => ({ text: s.name(id), who: id, small: night.cursed(id) ? `${night.cursed(id)} ${night.cursed(id) > 1 ? 'Flüche' : 'Fluch'}` : undefined })), chosen: b === undefined ? [] : [b], fixed: true }), others: () => watch('Oh oh!', `${s.name(who)} sucht ein Opfer aus.`) }); yield* curse(L[V.get(who) ?? Math.floor(s.random() * L.length)]!);
      } else {
        out.add(who); add(wrongs, who); if (a !== undefined) tried.add(a); s.panel = () => watch(); s.play('wrong'); board({ answers: true, now: a }); s.mood([who], 'sad'); yield .4; yield* s.say(a === undefined ? 'o1118' : angry[fails++ % angry.length]!); yield* curse(who);
        if (k < MOST_TRIES - 1 && slips.length - tried.size > 1 && s.active.some(m => !out.has(m.id))) { s.play('ask', { step: null, victim: null }); board(); yield* s.say('k1123'); } else break;
      }
    }
    if (!solved) { s.panel = () => watch(); s.play('reveal', { step: null, victim: null }); board({ answers: true, right: true }); yield* s.say(pressed ? 'o1122' : 'o1121'); yield* s.call(right(q.right), 'oracle', 1); yield .4; } s.board(null);
  }

  // The eye has seen enough.
  s.panel = () => watch(); s.tags(null); s.play('end', { step: null, victim: null }); s.mood('all', 'relief'); yield* s.say('o1125'); const who = real.filter(id => s.ids.includes(id)), double = offering === 'challenge', pot = byPlace(who.map(id => ({ id, score: points.get(id)! * 10 - wrongs.get(id)! })), WEIGHT.late * (double ? 2 : 1));
  s.play('gold'); s.mood('all', 'joy'); yield* s.say(double ? 'k1127' : 'k1126'); yield* s.praise(pot);
  const own = (M: ReadonlyMap<string, number>) => [...M].filter(([id]) => who.includes(id)); if (who.length > 1) { night.medal('oracle', 'Rätselknacker', 'wusste beim Orakel am meisten', own(points), 0); night.medal('oracle', 'Fluchmagnet', 'hat die meisten Flüche abbekommen', own(got), 0); }
  s.mood('all', 'calm'); yield* answer(s); s.play('out'); yield 1; yield* s.say('o1128', 'o1133', 'k1134'); s.play('rolls'); yield 1.6; yield* s.say('k1129'); yield .6; yield* s.leave();
}

/** The crew can ask the oracle one question. */
function* answer(s: Show): Script {
  const { night } = s; yield* s.say('o1135', 'k1136');
  const asked = (['krakeel', 'ironTooth', 'gold'] as const)[yield* s.decide('asked', 'Was fragt ihr das Orakel?', [{ text: 'Was verschweigt Krakeel?', small: 'Er wird gerade sehr nervös' }, { text: 'Was sucht Eisenzahn?', small: 'Er ist euch immer voraus' }, { text: 'Wie viel Gold ist es?', small: 'Das hilft euch bei der Truhe', icon: 'loot' }], { says: 'k1140', hint: s.secrets('Krakeel schüttelt den Kopf. Er sieht dich an und schüttelt nur den Kopf.', 'Auf dem goldenen Fernrohr stand ein Buchstabe. Ein M.', 'Du kannst schlecht schätzen. Etwas Hilfe bei der Truhe wäre gut.') })]!; night.choices.asked = asked; s.mood('all', 'fear');
  if (asked === 'krakeel') { yield* s.say('o1137'); s.clue('moon'); yield* s.say('k1137'); s.trust(-1); } else if (asked === 'ironTooth') { yield* s.say('o1138'); s.clue('telescope'); yield* s.say('k1139'); } else { yield* s.say('o1140'); s.note('Die Truhe bleibt länger offen.', 'good'); } s.mood('all', 'calm');
}
/** Who presses first? The answer is null when nobody does. */
function* race(s: Show, seconds: number, out: ReadonlySet<string>, early: Set<string>, button: (id: string, state: 'wait' | 'go' | 'early' | 'out') => Panel): Script<string | null> {
  let first: string | null = null, t = 0; const plans = new Map(s.crew.filter(m => m.bot && !out.has(m.id)).map(m => [m.id, s.random() < .4 ? 2 + s.random() * (seconds - 2.5) : Infinity])); s.play('buzz'); s.mood(s.ids.filter(id => !out.has(id)), 'grim');
  yield* s.action({
    seconds, done: () => first !== null, panel: id => button(id, out.has(id) ? 'out' : early.has(id) ? 'early' : 'go'), onAct: (id, v) => { if (v === true && !first && !out.has(id) && !early.has(id)) first = id; },
    onTick: dt => { const was = t; t += dt; if (was < EARLY && t >= EARLY && early.size) { early.clear(); s.news = true; } for (const [id, at] of plans) if (t >= at) first ??= id; },
  }); return first;
}
