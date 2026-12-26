// Sentences with a name that the stage says by itself, without a script. The server uses the same words, so it can speak them in time.

const WELCOME = [(n: string) => `Noch eine Landratte! Willkommen an Bord, ${n}!`, (n: string) => `${n}! Fass hier bloß nichts an.`, (n: string) => `Aha, ${n}. Kannst du wenigstens schwimmen?`, (n: string) => `${n} an Bord! Jetzt liegt die Möwe tiefer.`];
const STEER = [(n: string) => `${n}! Links, rechts! Wir warten!`, (n: string) => `${n}! Schläfst du? Beweg dein Boot!`, (n: string) => `Ohne ${n} fahren wir nicht. Noch nicht.`];

/** Somebody comes on board while the evening waits. */
export const welcome = (name: string): string => WELCOME[[...name].reduce((s, c) => s + c.codePointAt(0)!, 0) % WELCOME.length]!(name);
/** This boat does not move. called: how often he has called before */
export const steer = (name: string, called: number): string => STEER[called % STEER.length]!(name);
/** Who still has an empty sheet in the shipyard */
export const draw = (name: string): string => `${name}! Mal einfach drauflos!`;
export const drawnBy = (name: string): string => `Das ist von ${name}!`;
export const launch = (name: string): string => `${name} tauft sie! Als Kapitän auf Probe.`;

/** Several names in one sentence */
export const names = (L: readonly string[]): string => L.length < 2 ? L[0] ?? '' : `${L.slice(0, -1).join(', ')} und ${L.at(-1)}`;
/** The numbers of a die, and what is left of them */
export const DIE = ['Null', 'Eins', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht'] as const;
