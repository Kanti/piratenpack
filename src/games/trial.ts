// The test mode: each game alone, without the story before it. For each game there are some runs. All runs of a game together show everything that can happen in it.
import type { Station } from './evening.ts';
import type { Choices, Gear, Night } from './show/night.ts';

export type TrialGame = 'intro' | 'yard' | Station;
/** One way to play a game. todo: what to do, and what to look at. The rest is what the crew brings along from the earlier evening. */
export interface Run { name: string; todo: string[]; choices?: Choices; gear?: Gear; /** a short evening, on which the crew can leave out these stations */ short?: Station[]; /** curses on each player */ curses?: number; /** more practice pirates */ bots?: number; /** these stories come first in the tavern */ tales?: string[] }
/** done: the runs that are over. now: the one that runs. A run has the name of its game and its number, for example "duel/1". */
export interface TrialState { done: string[]; now: string | null }

export const TRIALS: Record<TrialGame, { name: string; runs: Run[] }> = {
  intro: { name: 'Vorspann', runs: [{ name: 'Ganz ansehen', todo: ['Tu nichts. Geht alles flüssig ineinander über, und spricht jeder aus?'] }, { name: 'Überspringen', todo: ['Tippe mittendrin auf „Überspringen“.'] }] },
  yard: { name: 'Werft', runs: [
    { name: 'Malen und abstimmen', todo: ['Mal jedes Teil fertig und gib ab.', 'Stimm ab und schau, was am Schiff hängt.'] },
    { name: 'Nichts malen', todo: ['Lass die Kerze herunterbrennen, ohne zu malen.', 'Danach malst du nur halb und gibst nicht ab.'] },
  ] },
  market: { name: 'Hafenmarkt', runs: [
    { name: 'Laut und reich', todo: ['Den Fremden: verjagen.', 'Brüll laut, biete immer viel.', 'Eisenzahn: hinterherrufen.'] },
    { name: 'Leise und geizig', todo: ['Den Fremden: beobachten.', 'Brüll nicht, biete nie.', 'Eisenzahn: Bein stellen.'] },
    { name: 'Alles egal', todo: ['Den Fremden: ignorieren.', 'Brüll kurz, biete mittel.', 'Eisenzahn: ignorieren.'] },
    { name: 'Markt auslassen', short: ['market'], todo: ['Wähle „In die Taverne“.'] },
  ] },
  yarn: { name: 'Seemannsgarn', runs: [
    { name: 'Gut lügen', choices: { telescope: 'shout' }, todo: ['Schreib eine Lüge, die echt klingt.', 'Such dann die Wahrheit.'] },
    { name: 'Die Wahrheit schreiben', choices: { telescope: 'trip' }, tales: ['p338', 'p330'], todo: ['Die erste Geschichte: Schreib „Pfeifen“.', 'Die zweite, mit Tippfehler: „Saurkraut“.', 'Dann will das Handy noch eine Lüge. Die Punkte hast du sicher.', 'Eisenzahn hat vorher Bier im Bart.'] },
    { name: 'Nichts schreiben', choices: { telescope: 'ignore' }, todo: ['Lass die Zeit ablaufen, beim Schreiben und beim Wählen.'] },
    { name: 'Taverne auslassen', short: ['yarn'], todo: ['Wähle, dass ihr nur die Karte holt.'] },
  ] },
  guess: { name: 'Schätzfragen', runs: [
    { name: 'Wenige Leute', bots: 2, todo: ['Berta fragt einen, die anderen schätzen.', 'Bist du dran: Antworte heimlich.'] },
    { name: 'Große Runde', bots: 7, todo: ['Alle antworten, dann schätzt jeder die Summe.', 'Passen alle Namen ins Bild?'] },
  ] },
  wheel: { name: 'Kampf ums Steuerrad', runs: [
    { name: 'Gewinnen, Nebel', gear: 'rum', todo: ['Kurbel, so schnell du kannst.', 'Dann: durch den Nebel. Krakeel kauft deinen Rum zurück.'] },
    { name: 'Mit Kompass, Riffe', gear: 'compass', todo: ['Startest du mit Vorsprung?', 'Dann: durch die Riffe.'] },
    { name: 'Verlieren', todo: ['Kurbel gar nicht. Ein anderer wird Kapitän und entscheidet.'] },
    { name: 'Abstimmen', short: ['wheel', 'reef'], todo: ['Wähle „Abstimmen“ und entscheide den Weg.'] },
    { name: 'Außen herum', short: ['reef'], gear: 'telescope', todo: ['Gewinn, dann: außen herum. Krakeel kauft dein Fernrohr zurück.'] },
  ] },
  fog: { name: 'Nebel', runs: [
    { name: 'Gut rudern', gear: 'telescope', todo: ['Zeichne einen Kurs um die Felsen.', 'Wisch genau im Takt der Trommel.'] },
    { name: 'Schlecht rudern', todo: ['Zeichne quer durch die Felsen.', 'Wisch falsch oder gar nicht.'] },
  ] },
  reef: { name: 'Haizahn-Riffe', runs: [
    { name: 'Weit kommen', gear: 'rum', todo: ['Lenk nach links, rechts, vor und zurück.', 'Dank Rum hältst du eine Planke mehr aus.', 'Komm bis zum Ende.'] },
    { name: 'Früh versinken', todo: ['Fahr dreimal gegen einen Felsen.', 'Schau zu, wie die anderen weiterfahren.'] },
  ] },
  storm: { name: 'Sturm', runs: [
    { name: 'Alles schaffen', gear: 'oilskin', todo: ['Mach jeden Befehl, der zu dir passt.', 'Lass einen aus: Der Ölmantel rettet dich.', 'Kipp bei der Riesenwelle das Handy.'] },
    { name: 'Nichts tun', todo: ['Mach gar nichts. Das Schiff läuft voll.'] },
    { name: 'Sturm auslassen', short: ['storm'], todo: ['Wähle „Umsegeln“.'] },
  ] },
  customs: { name: 'Zoll', runs: [
    { name: 'Heiles Schiff, lügen', choices: { storm: 'done' }, gear: 'eyepatch', todo: ['Als Zoll: Spick mit der Augenklappe, lass jemanden öffnen.', 'Als Schmuggler: Lüg und steck Dublonen zu.'] },
    { name: 'Krummer Mast, ehrlich', choices: { storm: 'close' }, todo: ['Als Zoll: Lass alle ohne Kontrolle durch.', 'Als Schmuggler: Sag die Wahrheit.'] },
    { name: 'Große Runde', choices: { storm: 'failed' }, bots: 7, todo: ['Zwei sind beim Zoll. Weiß jeder, zu wem er gehört?'] },
    { name: 'Zoll auslassen', short: ['customs'], choices: { storm: 'close' }, todo: ['Wähle, dass ihr das Schiff selbst flickt.'] },
  ] },
  glitter: { name: 'Farbensuche', runs: [
    { name: 'Alle Farben finden', gear: 'parrotFood', todo: ['Wird alles grau, Fernseher und Handy?', 'Halte die Kamera auf die Farbe: Das Foto kommt von allein.', 'Überspring eine Farbe mit dem Futter.'] },
    { name: 'Ohne Kamera', todo: ['Verbiete die Kamera. Dann suchst du im Papierhaufen.'] },
    { name: 'Farben auslassen', short: ['glitter'], todo: ['Wähle „Einfach raten“.'] },
  ] },
  spy: { name: 'Kistenpacken', runs: [
    { name: 'Verjagt, Säbel', choices: { stranger: 'chase' }, gear: 'sabre', bots: 4, todo: ['Spick mit dem Säbel, was jemand einpackt.', 'Stimm ab: Siehst du klar, wer wer ist?', 'Erwischt: über die Planke.'] },
    { name: 'Beobachtet', choices: { stranger: 'watch' }, bots: 4, todo: ['Krakeel nennt einen Buchstaben.', 'Erwischt: Doppelagent oder verzeihen.'] },
    { name: 'Ignoriert, falsch raten', choices: { stranger: 'ignore' }, bots: 4, todo: ['Einmal ist die Laterne aus.', 'Stimm für den Falschen. Wer lacht da?'] },
    { name: 'Zwei Verräter', choices: { stranger: 'chase' }, bots: 8, todo: ['Du zeigst auf zwei Piraten.'] },
  ] },
  duel: { name: 'Seeschlacht', runs: [
    { name: 'Gewinnen', choices: { spyFound: true, spyFate: 'mercy', telescope: 'shout' }, gear: 'powder', todo: ['Mach die Übung mit: zielen, feuern, nachladen, ducken.', 'Mit dem Pulver reicht einmal hochwischen.', 'Triff, bis der Mast fällt.'] },
    { name: 'Verlieren', choices: { spyFound: false, telescope: 'ignore' }, todo: ['Eisenzahn schießt zuerst.', 'Duck dich nie und feuere nicht.'] },
    { name: 'Mit Doppelagent', choices: { spyFound: true, spyFate: 'double', telescope: 'trip' }, todo: ['Dein Handy warnt dich vor jedem Schuss. Duck dich rechtzeitig.'] },
  ] },
  oracle: { name: 'Orakel', runs: [
    { name: 'Dublonen opfern', gear: 'amulet', todo: ['Opfer: Dublonen. Die Fragen sind leicht.', 'Antworte einmal falsch: Das Amulett hilft.', 'Drück einmal zu früh.'] },
    { name: 'Peinliche Geschichte', todo: ['Opfer: Geschichte.', 'Antworte richtig und verfluch jemanden.'] },
    { name: 'Herausfordern', todo: ['Opfer: herausfordern. Schwere Fragen, doppelte Dublonen.', 'Lass eine Frage ganz verstreichen.'] },
    { name: 'Orakel auslassen', short: ['oracle'], todo: ['Wähle „Vorbeischleichen“.'] },
  ] },
  cave: { name: 'Höhle', runs: [
    { name: 'Retten, richtig wählen', gear: 'lockpick', todo: ['Eisenzahn: retten.', 'Folge dem Hinweis auf deinem Handy.', 'Letzte Tür: Der Dietrich gibt einen Hinweis mehr.'] },
    { name: 'Liegen lassen, falsch wählen', curses: 2, todo: ['Eisenzahn: liegen lassen.', 'Wähle immer gegen den Hinweis.', 'Du bist verflucht. Merkst du das beim Würfeln?'] },
    { name: 'Ausrauben', todo: ['Eisenzahn: ausrauben.', 'Schüttel gar nicht, wenn du würfeln sollst.'] },
  ] },
  treasure: { name: 'Schatztruhe', runs: [
    { name: 'Eisenzahn gerettet', choices: { ironTooth: 'save' }, gear: 'mapScrap', bots: 3, todo: ['Schau mit der Karte länger durch das Schlüsselloch.', 'Eisenzahn verrät dir etwas.', 'Setz viel.'] },
    { name: 'Eisenzahn ausgeraubt', choices: { ironTooth: 'rob' }, bots: 1, todo: ['Du darfst nur ganz kurz schauen.', 'Setz wenig und schätz falsch.'] },
    { name: 'Allein', choices: { ironTooth: 'leave' }, bots: 0, todo: ['Spiel ohne Übungspiraten. Stimmen die Regeln dann noch?'] },
  ] },
  finale: { name: 'Siegerehrung', runs: [
    { name: 'Weitersegeln', choices: { ironTooth: 'save' }, todo: ['Die Möwe: weitersegeln.', 'Speicher deinen Steckbrief.'] },
    { name: 'Verkaufen', choices: { ironTooth: 'leave' }, todo: ['Die Möwe: verkaufen.'] },
    { name: 'Versenken', choices: { ironTooth: 'rob' }, bots: 7, todo: ['Die Möwe: versenken.', 'Passen alle Steckbriefe ins Bild?'] },
  ] },
};
export const TRIAL_GAMES = Object.keys(TRIALS) as TrialGame[];
/** The game and the run with this name, or null */
export function runOf(key: unknown): { game: TrialGame; run: Run } | null { if (typeof key !== 'string') return null; const [game, n] = key.split('/') as [TrialGame, string]; const run = Object.hasOwn(TRIALS, game) ? TRIALS[game].runs[Number(n)] : undefined; return run ? { game, run } : null; }
/** The first run that nobody has played yet, after this one. At the end it starts again at the top. */
export function nextRun({ done }: TrialState, after: string | null): string | null { const L = TRIAL_GAMES.flatMap(g => TRIALS[g].runs.map((_, i) => `${g}/${i}`)), at = after ? L.indexOf(after) + 1 : 0; return [...L.slice(at), ...L.slice(0, at)].find(k => !done.includes(k)) ?? null; }

/** What the crew brings along: some gold, and what the run says. who: the one who tests */
export function prepare(night: Night, run: Run, ids: readonly string[], who: string, game: TrialGame): void {
  // So much gold as a crew usually has when it gets here
  const gold = 90 * Math.max(1, TRIAL_GAMES.indexOf(game));
  Object.assign(night.choices, run.choices); ids.forEach((id, i) => { if (night.purse.of(id) < 1) night.purse.add(id, gold + i * 35 % 160); }); if (run.gear) night.give(who, run.gear); for (let k = 0; k < (run.curses ?? 0); k++) night.curse(who); night.tales = run.tales ?? [];
}
