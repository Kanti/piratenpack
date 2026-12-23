// The fight for the wheel: Everybody turns circles with a finger. Who turns most is the captain for the rest of the evening, and chooses the way alone.
import type { Script, Show } from '../show/engine.ts';
import { BUY_BACK } from '../market/rules.ts';
import { WEIGHT, byPlace } from '../show/purse.ts';

/** So long all turn, and so many circles the compass is worth at the start */
export const TURNS = 20, HEAD_START = 6;
/** Nobody can turn faster than this, in circles per second. */
export const FASTEST = 8;
/** The captain has this long to choose the way. */
export const CHOOSES = 25;
/** What the TV gets many times in a second. order: from the first to the last one */
export interface LiveWheel { turns: Record<string, number>; order: string[] }

export function* wheel(s: Show): Script {
  const { night } = s, turns = new Map<string, number>(), may = new Map<string, number>(), of = (id: string) => turns.get(id) ?? 0, real = (id: string) => !id.startsWith('guest-');
  s.panel = () => ({ kind: 'look', key: 'watch', title: 'Schau nach vorn!' }); if (s.crew.length < 2) s.invite(3);

  // Nobody is at the wheel, and it turns alone.
  s.play('drift'); yield 1.7; yield* s.say('k401'); s.play('fork'); s.mood('all', 'fear'); yield .5; yield* s.say('k402');
  if (yield* s.skip('wheel', 'k415', 'Wer steuert das Schiff?', { text: 'Ums Steuer kämpfen', small: 'Wer am meisten kurbelt' }, { text: 'Abstimmen', small: 'Der Kapitän auf Probe bleibt' })) return yield* vote(s);
  s.play('quarrel'); s.mood('all', 'grim'); yield* s.say('k403');

  let order = s.mix(s.ids), changed = -9; const pace = new Map(s.crew.map(m => [m.id, 1.5 + s.random() * 1.5])), live = (): LiveWheel => ({ turns: Object.fromEntries(s.crew.map(m => [m.id, Math.round(of(m.id) * 100) / 100])), order });
  const panel = (go: boolean) => ({ kind: 'spin' as const, key: 'spin', title: go ? 'Kurbeln!' : 'Finger bereit!', go }), before = s.panel; s.panel = () => panel(false); s.live = live; s.play('grab'); yield* s.say('k404');
  const compass = night.owner('compass'); if (compass) { night.use(compass, 'compass'); turns.set(compass, HEAD_START); s.tags({ [compass]: { text: 'Kompass', tone: 'gold' } }); yield* s.say('k421'); s.tags(null); }
  let hurried = false; s.play('crank', { compass });
  yield* s.action({
    seconds: TURNS, panel: () => panel(true), live,
    onAct: (id, v) => { if (typeof v !== 'number' || !(v > 0)) return; const n = Math.min(v, may.get(id) ?? 0); may.set(id, (may.get(id) ?? 0) - n); turns.set(id, of(id) + n); },
    onTick: (dt, left) => {
      const best = Math.max(0, ...s.ids.filter(real).map(of));
      for (const m of s.crew) {
        may.set(m.id, Math.min(FASTEST, (may.get(m.id) ?? 2) + FASTEST * dt));
        // A sailor who only helps never wins.
        if (m.bot) { const v = pace.get(m.id) ?? 2, n = v * dt * (1 + .5 * Math.sin(s.clock * 1.3 + v * 9)); turns.set(m.id, real(m.id) ? of(m.id) + n : Math.max(of(m.id), Math.min(of(m.id) + n, best * .93))); }
      }
      // The first one stands at the wheel. Nobody pushes him away for a hair.
      if (s.clock - changed > .7) { const L = [...s.ids].sort((a, b) => of(b) - of(a) || order.indexOf(a) - order.indexOf(b)), boss = order[0]!; if (L[0] !== boss && s.ids.includes(boss) && of(L[0]!) - of(boss) < .6) { L.splice(L.indexOf(boss), 1); L.unshift(boss); } if (L.join() !== order.join()) { order = L; changed = s.clock; } }
      if (!hurried && left < 7) { hurried = true; s.start('k405'); }
    },
  });

  // The hat falls on the head of the winner.
  const crew = s.crew.filter(m => real(m.id)), sum = new Map(crew.map(m => [m.id, of(m.id)])), L = [...sum].sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0])), boss = L[0]![0]; order = [...L.map(([id]) => id), ...order.filter(id => !real(id))]; s.panel = before;
  s.play('stop', { captain: boss }); s.mood('all', 'calm'); yield* s.say('k406'); s.tags(Object.fromEntries(s.crew.map(m => [m.id, { text: rounds(of(m.id)), tone: m.id === boss ? 'gold' as const : undefined }]))); yield 1.5;
  s.tags(null); s.play('crown'); s.panel = id => ({ kind: 'look', key: 'crown', glad: id === boss, title: id === boss ? 'Du bist Kapitän!' : `${s.name(boss)} ist Kapitän!`, small: id === boss ? 'Der Hut gehört dir bis zum Ende der Reise.' : `Du hast ${rounds(of(id))} geschafft.` });
  yield 1.05; s.captain(boss); s.mood([boss], 'joy'); yield .8; yield* s.say('k407'); yield* s.call(`Aye aye, Kapitän ${s.name(boss)}!`); if (crew.length > 2) yield* s.say('k408');
  s.start('k409'); yield* s.pay(byPlace(crew.map(m => ({ id: m.id, score: Math.round(of(m.id) * 10) })), WEIGHT.early), 4.6);
  if (crew.length > 1) { night.medal('wheel', 'Drehwurm', 'hat am Steuerrad am meisten gekurbelt', sum); night.medal('wheel', 'Bleiarm', 'hat am Steuerrad am wenigsten gekurbelt', L.map(([id, n]) => [id, -n] as const)); night.remember('Wer hat den Kampf ums Steuerrad gewonnen?', s.name(boss), crew.map(m => m.name)); }

  // Only the captain has a word now.
  const around = night.asks.has('reef'), options = around ? [...WAYS, AROUND] : WAYS, across = options.length; s.play('question'); s.mood([boss], 'calm'); yield* s.say('k410'); s.board({ slips: options.map(o => ({ ...o })), across }); if (around) yield* s.say('k416');
  const answers = yield* s.ask<number>({ seconds: CHOOSES, once: true, least: 1, who: m => m.id === boss, panel: (_, a) => ({ kind: 'choice', key: 'route', title: 'Wohin, Kapitän?', options, chosen: a === undefined ? [] : [a], fixed: true }), read: v => typeof v === 'number' && options[v] ? v : undefined, others: () => ({ kind: 'look', key: 'waits', title: 'Der Kapitän entscheidet!', small: 'Ruf laut, wohin du willst!' }) });
  const way = answers.get(boss) ?? Math.floor(s.random() * 2); s.board({ slips: options.map((o, i) => ({ ...o, tone: i === way ? 'gold' as const : 'dim' as const })), across }); yield 1.2; s.board(null); s.panel = before; yield* turn(s, way);
}
/** The one who was captain on trial stays it, and all vote for the way. */
function* vote(s: Show): Script {
  s.dismiss(); const boss = s.ids.find(id => id === s.night.captain) ?? s.one(s.active).id, order = [boss, ...s.ids.filter(id => id !== boss)]; s.live = (): LiveWheel => ({ turns: {}, order }); s.play('crown', { captain: boss }); yield 1.05; s.captain(boss); s.mood([boss], 'joy'); yield .8; yield* s.say('k417'); yield* s.call(`Aye aye, Kapitän ${s.name(boss)}!`);
  s.play('question'); s.mood('all', 'calm'); yield* s.say('k418'); yield* turn(s, yield* s.decide('route', 'Wohin fahren wir?', WAYS));
}
/** The ship turns, and the choice stays for the evening. */
function* turn(s: Show, way: number): Script {
  const { night } = s, route = (['north', 'south', 'around'] as const)[way]!; night.choices.route = route; s.play(route); s.mood('all', 'joy'); yield 1; yield* s.say(route === 'north' ? 'k411' : route === 'south' ? 'k412' : 'k419');
  // The thing for the other way is of no use now.
  const good = route === 'north' ? 'rum' as const : 'telescope' as const, owner = night.owner(good); if (owner) { night.use(owner, good); s.start(route === 'north' ? 'k414' : route === 'south' ? 'k413' : 'k420'); yield 1.2; yield* s.pay(new Map([[owner, BUY_BACK]]), 3.2); }
  night.remember('Wohin ist die Crew am Wegweiser gefahren?', { north: 'In den Nebel', south: 'In die Riffe', around: 'Außen herum' }[route], ['In den Nebel', 'In die Riffe', 'Zurück in die Taverne', 'Im Kreis']);
  yield* s.leave();
}
const WAYS = [{ text: 'Durch den Nebel', icon: 'fogWay' }, { text: 'Durch die Riffe', icon: 'reefWay' }], AROUND = { text: 'Außen herum', icon: 'openWay' };
const rounds = (n: number): string => { const k = Math.round(n); return `${k} ${k === 1 ? 'Runde' : 'Runden'}`; };
