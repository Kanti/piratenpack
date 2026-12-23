// The list of the test mode: all games, and for each game the runs with what somebody can do and see in it.
import { TRIALS, TRIAL_GAMES, nextRun, runOf, type TrialGame, type TrialState } from '../games/trial.ts';

const $ = (id: string) => document.getElementById(id)!;
const el = (t: string, k = '', s = '') => { const e = document.createElement(t); if (k) e.className = k; if (s) e.textContent = s; return e; };

export class Trials {
  private open: TrialGame = 'intro'; private last = ''; private was: string | null = null;
  constructor(private start: (run: string) => void) { }
  /** inList: the crew waits in the tavern, so the list is on the screen. Else the paper at the bottom tells what to do in this run. */
  show(t: TrialState | null, inList: boolean): void {
    $('trials').hidden = !t || !inList; $('todo').hidden = !t?.now; document.body.classList.toggle('trial', !!t); const now = JSON.stringify([t, inList]); if (!t || now === this.last) return; this.last = now;
    const R = runOf(t.now); if (R) { this.was = t.now; this.open = R.game; $('todo').replaceChildren(el('b', '', `${TRIALS[R.game].name}: ${R.run.name}`), ...R.run.todo.map(q => el('span', '', q))); return; }
    const next = nextRun(t, this.was); if (next) this.open = runOf(next)!.game; this.draw(t, next);
  }
  private draw(t: TrialState, next: string | null): void {
    const all = TRIAL_GAMES.flatMap(g => TRIALS[g].runs.map((_, i) => `${g}/${i}`)); $('trialDone').textContent = `${all.filter(k => t.done.includes(k)).length} von ${all.length} geschafft`;
    $('trialGames').replaceChildren(...TRIAL_GAMES.map(g => { const { name, runs } = TRIALS[g], n = runs.filter((_, i) => t.done.includes(`${g}/${i}`)).length, b = el('button', 'paper'); b.append(el('span', '', name), el('small', '', `${n}/${runs.length}`)); b.setAttribute('aria-pressed', String(g === this.open)); b.classList.toggle('done', n === runs.length); b.onclick = () => { this.open = g; this.draw(t, next); }; return b; }));
    $('trialRuns').replaceChildren(...TRIALS[this.open].runs.map((r, i) => { const key = `${this.open}/${i}`, d = el('div', 'paper note run'), words = el('div'), b = el('button', key === next ? 'paper primary' : 'paper', t.done.includes(key) ? 'Nochmal' : 'Los!'); words.append(el('b', '', `${t.done.includes(key) ? '✓ ' : ''}${r.name}`), ...r.todo.map(q => el('p', '', q))); b.onclick = () => this.start(key); d.append(words, b); return d; }));
  }
}
