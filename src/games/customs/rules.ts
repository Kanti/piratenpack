// The customs. One of the crew wears the cap and searches the others. They have three secret crates each, and they may lie and bribe.
import type { Script, Show } from '../show/engine.ts';
import { MOST, WEIGHT } from '../show/purse.ts';
import type { Panel, Slip } from '../../shared/show.ts';
import type { Line } from './lines.ts';

export const HARMLESS = { apples: 'Äpfel', cloth: 'Stoffe', cabbage: 'Kohl', soap: 'Seife' } as const, FORBIDDEN = { rum: 'Rum', powder: 'Schießpulver', beards: 'Falsche Bärte', cards: 'Gezinkte Karten' } as const;
export type Ware = keyof typeof HARMLESS | keyof typeof FORBIDDEN;
export const isBad = (w: Ware): boolean => w in FORBIDDEN, nameOf = (w: Ware): string => ({ ...HARMLESS, ...FORBIDDEN })[w];
/** What one crate brings, the highest bribe, and what an honest one gets when the customs has searched for nothing. With more than two rounds all of it is smaller, so the chapter is worth the same. */
export const WORTH = { harmless: 12, bad: 50, bribe: 30, sorry: 40, catch: 20 }, shareOf = (rounds: number): number => rounds <= 2 ? 1 : rounds === 3 ? .7 : .55;
/** So many officers, and so many searches for each one */
export const officersFor = (n: number): { officers: number; most: number } => ({ officers: n >= 7 ? 2 : 1, most: n >= 4 ? 2 : 1 });
const CLAIMS = 20, BRIBES = 14, TALKS = 42;
interface Load { crates: Ware[]; claim: Ware; offer: number; officer: string }

const GOOD = Object.keys(HARMLESS) as Ware[], BAD = Object.keys(FORBIDDEN) as Ware[];
/** Three crates. Some have only one harmless thing in all of them, so the truth is possible. In others nothing fits together. */
export function loadOf(s: Pick<Show, 'random' | 'one' | 'mix'>): Ware[] {
  const luck = s.random(), good = s.one(GOOD), other = s.random() < .5 ? good : s.one(GOOD.filter(g => g !== good)); if (luck < .25) return [good, good, good];
  const count = luck < .35 ? 0 : luck < .65 ? 1 : luck < .85 ? 2 : 3, L: Ware[] = [good, count ? other : s.one(GOOD.filter(g => g !== good)), s.one(GOOD)]; return s.mix(L.map((g, i) => i >= 3 - count ? s.one(BAD) : g));
}
/** What somebody can say about these crates. When all are the same and harmless, the truth is there. Or else it is luck if one of the three words fits. */
export function claimsFor(s: Pick<Show, 'random' | 'one' | 'mix'>, crates: readonly Ware[]): Ware[] {
  const own = [...new Set(crates.filter(c => !isBad(c)))], rest = GOOD.filter(g => !own.includes(g)), honest = crates.every(c => c === crates[0]) && own.length > 0, fits = honest || s.random() < .5 || rest.length < 3; return s.mix([...fits ? s.mix(own).slice(0, 1) : [], ...s.mix(rest), ...s.mix(own)].filter((g, i, L) => L.indexOf(g) === i).slice(0, 3));
}

/** With three players everybody is the officer once. */
export function* customs(s: Show, least = 2): Script {
  const { night } = s, rounds = Math.max(least, s.crew.length === 3 ? 3 : 2), rate = shareOf(rounds), W = Object.fromEntries(Object.entries(WORTH).map(([k, n]) => [k, Math.round(n * rate)])) as typeof WORTH, step = 5, bribe = Math.round(W.bribe / step) * step;
  const limit = Math.round(MOST * 100 * WEIGHT.middle), earned = new Map<string, number>();
  const watch = (): Panel => ({ kind: 'look', key: 'watch', title: 'Schau nach vorn!' }), through = new Map<string, number>(), innocent = new Map<string, number>(); let first: string | null = null, taken: Ware | null = null, sorted: string[] = []; s.panel = watch; const plus = (M: Map<string, number>, id: string, n: number) => { M.set(id, (M.get(id) ?? 0) + n); };

  // The navy looks at the ship, and then at each face.
  const state = night.choices.storm ?? 'done'; s.play('arrive', { state }); s.mood('all', 'calm'); yield 1.6; yield* s.say(state === 'done' ? 'm701' : state === 'close' ? 'm702' : 'm703', 'k701');
  s.play('faces'); yield .7; const long = Math.min(9, 1.6 + s.crew.length * .95); s.play('passes', { long }); yield long - .4; s.play('doubts'); s.mood('all', 'fear'); yield* s.say('m704');
  const real = s.ids; s.invite(3); const been: string[] = [], n = s.crew.length, { officers: many, most } = officersFor(n);

  for (let k = 0; k < rounds; k++) {
    // The cap goes to somebody who has not worn it. The one with the eyepatch is first, because it helps there.
    const seen = night.owner('eyepatch'), fresh = s.mix(s.active.map(m => m.id).filter(id => !been.includes(id))), order = [...fresh.filter(id => id === seen), ...fresh.filter(id => id !== seen && real.includes(id)), ...fresh.filter(id => !real.includes(id)), ...s.mix(s.ids.filter(id => !fresh.includes(id)))], officers = order.slice(0, many); been.push(...officers);
    const smugglers = s.mix(s.ids.filter(id => !officers.includes(id))), loads = new Map<string, Load>(); smugglers.forEach((id, i) => { loads.set(id, { crates: loadOf(s), claim: 'apples', offer: 0, officer: officers[i % many]! }); });
    const line = (o: string) => smugglers.filter(id => loads.get(id)!.officer === o), isOfficer = (id: string) => officers.includes(id), honest = (l: Load) => l.crates.every(c => c === l.claim), worth = (l: Load, bad: boolean) => l.crates.filter(c => isBad(c) === bad).length * (bad ? W.bad : W.harmless);
    s.tags(null); s.play('cap', { officers, lines: officers.map(line), crates: {}, seized: [], who: null }); s.mood('all', 'calm'); if (k) yield* s.say('m712'); else yield* s.say(many > 1 ? 'm706' : 'm705'); s.panel = id => isOfficer(id) ? { kind: 'look', key: 'watch', title: 'Du bist der Zoll!', small: 'Schau dir die Gesichter an. Wer lügt, hat oft etwas Verbotenes dabei. Findest du es, gehört es dir.' } : { ...watch(), small: 'Du bist ein Schmuggler. Der Zoll darf nichts merken.' }; s.mood(officers, 'grim'); yield .5;

    // In the first round Krakeel tells what it is all about: why they do it, what it brings, and what can go wrong. The papers show the same.
    if (!k) {
      const papers: Slip[] = [{ text: 'Erlaubt', small: `${W.harmless} Dublonen pro Kiste`, icon: 'apples', tone: 'good' }, { text: 'Verboten', small: `${W.bad} Dublonen pro Kiste`, icon: 'rum', tone: 'bad' }], show = (more: Slip[] = []) => s.board({ slips: [...papers, ...more], across: papers.length + more.length });
      yield* s.say('k702'); show(); yield* s.say('k714'); show([{ text: 'Durchsucht', small: most > 1 ? 'einer oder zwei' : 'nur einer', icon: 'stamp' }]); yield* s.say(Math.min(most, line(officers[0]!).length) > 1 ? 'k715' : 'k716', 'k719'); yield .3; s.board(null);
    }

    // What they say. Everybody can read it, and somebody must believe it.
    s.play('load'); if (!k) yield* s.say('k717'); let says = k ? 0 : s.start('k718'); const goods = new Map(smugglers.map(id => { const l = loads.get(id)!, words = claimsFor(s, l.crates); l.claim = words.find(w => l.crates.includes(w)) ?? words[0]!; return [id, words]; })), told = new Set<string>();
    const tell = () => s.tags(Object.fromEntries([...told].map(id => [id, { text: `3x ${nameOf(loads.get(id)!.claim)}` }])));
    /** What these crates mean for their owner */
    const hint = (L: readonly Ware[]): string => L.some(isBad) ? 'Rot ist verboten: Es bringt viel, aber der Zoll darf es nicht finden.' : L.every(c => c === L[0]) ? `Alles erlaubt. Sag die Wahrheit: Durchsucht er dich, zahlt er dir ${W.sorry} Dublonen.` : 'Alles erlaubt. Dir kann heute nichts passieren.';
    yield* s.ask<number>({ seconds: CLAIMS + says * .6, least: Math.max(2, says), who: m => loads.has(m.id), read: (v, id) => typeof v === 'number' && goods.get(id)![v] ? v : undefined, bot: id => goods.get(id)!.indexOf(loads.get(id)!.claim), onAnswer: (id, v) => { loads.get(id)!.claim = goods.get(id)![v]!; told.add(id); tell(); },
      panel: (id, a) => ({ kind: 'load', key: `load${k}`, title: 'Was sagst du dem Zoll?', small: hint(loads.get(id)!.crates), crates: loads.get(id)!.crates.map(c => ({ name: nameOf(c), icon: c, bad: isBad(c), worth: isBad(c) ? W.bad : W.harmless })), options: goods.get(id)!.map(g => ({ text: `3x ${nameOf(g)}` })), chosen: a ?? null }) });
    for (const id of smugglers) told.add(id); tell();

    // The bribe is a secret. In the same time, the eyepatch looks into one crate.
    s.play('bribe'); says = k ? 0 : s.start('k703'); const peeks = (id: string) => id === seen && isOfficer(id) && night.has(id, 'eyepatch'), peek = new Map<string, string>();
    yield* s.ask<number>({ seconds: BRIBES + says * .6, least: Math.max(2, says), who: m => loads.has(m.id) || peeks(m.id) || peek.has(m.id), read: (v, id) => typeof v !== 'number' || !Number.isInteger(v) ? undefined : isOfficer(id) ? (!peek.has(id) && line(id)[v] ? v : undefined) : v >= 0 && v <= bribe && v % step === 0 ? v : undefined, bot: id => isOfficer(id) ? Math.floor(s.random() * line(id).length) : s.random() < .3 ? 0 : Math.ceil(s.random() * bribe / step) * step,
      onAnswer: (id, v) => { if (!isOfficer(id)) { loads.get(id)!.offer = v; return; } const who = line(id)[v]!, l = loads.get(who)!, c = s.one(l.crates); night.use(id, 'eyepatch'); peek.set(id, `In einer Kiste von ${s.name(who)}: ${nameOf(c)}`); s.news = true; },
      panel: (id, a) => !isOfficer(id) ? { kind: 'number', key: `bribe${k}`, title: 'Willst du den Zoll bestechen?', small: 'Das sieht nur er. Lässt er dich durch, behält er das Geld. Durchsucht er dich, bekommst du es zurück.', min: 0, max: bribe, step, start: 0, unit: 'Dublonen', done: a ?? null, send: 'Zustecken' } : peek.has(id) ? { kind: 'secret', key: `peeked${k}`, title: 'Gesehen!', text: peek.get(id)!, more: 'Das weißt nur du.', icon: 'eyepatch' } : { kind: 'choice', key: `peek${k}`, title: 'Deine Augenklappe', small: 'In wessen Kiste willst du heimlich sehen?', options: line(id).map(q => ({ text: s.name(q), who: q, small: `3x ${nameOf(loads.get(q)!.claim)}` })), chosen: [] } });

    // Now they talk. The officer decides whose crates open.
    s.play('check'); s.mood(smugglers, 'fear'); if (!k) yield* s.say('m707'); s.start('k704'); s.panel = id => { const l = loads.get(id); return l ? { kind: 'look', key: 'talk', title: 'Überzeug den Zoll!', small: `Du sagst: 3x ${nameOf(l.claim)}. Red laut mit, damit er bei anderen sucht.` } : watch(); };
    const picks = yield* s.ask<number[]>({ seconds: TALKS, least: 7, once: true, who: m => isOfficer(m.id), read: (v, id) => { const L = line(id); return Array.isArray(v) && v.length >= 1 && v.length <= Math.min(most, L.length) && new Set(v).size === v.length && v.every(i => typeof i === 'number' && L[i]) ? v as number[] : undefined; }, bot: id => s.mix(line(id).map((_, i) => i)).slice(0, 1 + Math.floor(s.random() * Math.min(most, line(id).length))),
      panel: (id, a) => ({ kind: 'stamp', key: `stamp${k}`, title: 'Wen willst du durchsuchen?', small: `${most > 1 && line(id).length > 1 ? 'Einen oder zwei' : 'Genau einen'}. Verbotenes gehört dir. Wer ehrlich war, bekommt ${W.sorry} Dublonen von dir.`, people: line(id).map(q => ({ name: s.name(q), color: night.colors.get(q) ?? s.crew.find(m => m.id === q)?.color ?? 0, claim: `3x ${nameOf(loads.get(q)!.claim)}`, offer: loads.get(q)!.offer })), most: Math.min(most, line(id).length), done: a ?? null, note: peek.get(id) }) });
    s.panel = watch; if (picks.size < officers.length) yield* s.say('m708');
    const opened = officers.flatMap(o => (picks.get(o) ?? [Math.floor(s.random() * line(o).length)]).map(i => line(o)[i]!)), gold = new Map<string, number>(s.ids.map(id => [id, 0])), show: Record<string, Ware[]> = {}, seized: string[] = [], caught = new Map(officers.map(o => [o, 0]));

    for (const [i, id] of opened.entries()) {
      const l = loads.get(id)!, bad = worth(l, true); s.play('search', { who: id }); if (!i && !k) yield* s.say('k705'); else yield 1.3; show[id] = l.crates; s.play('open', { crates: { ...show } }); plus(gold, id, worth(l, false)); yield 1.2;
      if (bad) { if (!first) { first = s.name(id); if (new Set(l.crates.filter(isBad)).size === 1) taken = l.crates.find(isBad)!; } s.mood([id], 'sad'); s.mood([l.officer], 'joy'); seized.push(id); s.play('seized', { seized: [...seized] }); plus(gold, l.officer, bad); plus(caught, l.officer, bad); yield* s.say(i % 2 ? 'm710' : 'm709'); }
      else if (honest(l)) { s.mood([id], 'joy'); s.mood([l.officer], 'sad'); s.play('honest'); plus(gold, id, W.sorry); plus(gold, l.officer, -W.sorry); plus(innocent, id, 1); yield* s.say(innocent.size > 1 ? 'm711' : 'k706'); } else { s.mood([id], 'calm'); s.play('silly'); yield* s.say('k707'); }
    }
    // The others are through, and now they can laugh.
    const free = smugglers.filter(id => !opened.includes(id)); for (const id of free) { const l = loads.get(id)!; show[id] = l.crates; plus(gold, id, worth(l, false) + worth(l, true) - l.offer); plus(gold, l.officer, l.offer); plus(through, id, worth(l, true)); }
    if (free.length) { s.play('through', { who: null, crates: { ...show } }); const lucky = free.filter(id => worth(loads.get(id)!, true)); s.mood(lucky, 'joy'); s.mood(free.filter(id => !lucky.includes(id)), 'calm'); yield 1; yield* s.say(lucky.length ? 'k708' : 'k709'); } else s.play('through', { who: null });
    s.tags(null); if (many > 1) { sorted = [...officers].sort((a, b) => caught.get(b)! - caught.get(a)!); if (caught.get(sorted[0]!)! > caught.get(sorted[1]!)!) { plus(gold, sorted[0]!, W.catch); yield* s.say('m713'); } } for (const [id, g] of gold) { const now = Math.min(g, limit - (earned.get(id) ?? 0)); gold.set(id, now); plus(earned, id, now); } yield* s.pay(gold, 3);
  }

  s.play('stamp', { officers: [], lines: [], crates: {}, seized: [], who: null }); s.mood('all', 'relief'); s.dismiss(); yield 1; yield* form(s); yield* s.say('m714');
  const crew = s.crew.map(m => m.name); if (s.crew.length > 1) { night.medal('customs', 'Meisterschmuggler', 'hat die wertvollste Ladung durch den Zoll gebracht', through, 0); night.medal('customs', 'Unschuldslamm', 'war beim Zoll ehrlich und wurde trotzdem durchsucht', innocent, 0); }
  const [top] = [...through].filter(([id, v]) => v > 0 && real.includes(id)).sort((a, b) => b[1] - a[1]); if (top) night.remember('Wer hat am meisten am Zoll vorbei geschmuggelt?', s.name(top[0]), crew); if (first) night.remember('Wer wurde beim Zoll zuerst erwischt?', first, crew); if (taken) night.remember('Was hat der Zoll zuerst beschlagnahmt?', nameOf(taken), [...Object.values(FORBIDDEN), HARMLESS.soap]); if (many === 1 && real.includes(been[0]!)) night.remember('Wer hat beim Zoll zuerst die Mütze getragen?', s.name(been[0]!), crew);
  s.play('sail'); s.mood('all', 'joy'); yield .8; yield* s.say('k710'); yield* s.leave();
}
/** One question is left on the form. */
function* form(s: Show): Script {
  const { night } = s; yield* s.say('m715', 'k711', 'm716');
  const master = (['truth', 'invite', 'circle'] as const)[yield* s.decide('master', 'Was sagen wir dem Hafenmeister?', [{ text: 'Die Wahrheit', small: 'Wir suchen das Gold der Roten Margarete' }, { text: 'Komm doch mit!', small: 'Er sieht so einsam aus' }, { text: 'Wir fahren im Kreis', small: 'Genau wie Krakeel gesagt hat' }], { says: 'k720', hint: s.secrets('In seinem Schrank steht ein dicker Ordner. Auf dem Rücken steht: Margarete.', 'An seiner Wand hängt ein Bild von einem Schiff. Er hat es selbst gemalt.', 'Krakeel tritt dir auf den Fuß. Er will unbedingt, dass ihr lügt.') })]!; night.choices.master = master;
  if (master === 'truth') { s.mood('all', 'fear'); yield* s.say('m717', 'm718'); s.clue('file'); yield* s.say('k712'); } else if (master === 'invite') { s.mood('all', 'joy'); yield* s.say('m719', 'm720'); s.note('Der Hafenmeister ist auf eurer Seite.', 'good'); } else { yield* s.say('m721'); s.trust(1); yield* s.say('k713'); }
  s.mood('all', 'calm'); const D = { truth: 'Die Wahrheit', invite: 'Dass er mitkommen soll', circle: 'Dass wir im Kreis fahren' }; night.remember('Was habt ihr dem Hafenmeister über eure Reise gesagt?', D[master], [...Object.values(D), 'Dass wir Fische zählen']);
}
export type { Line };
