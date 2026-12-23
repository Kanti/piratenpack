// The work on the deck. Each thing has its own shout, and one of four movements of the hand or of the phone.
import type { Move } from '../../shared/show.ts';
export interface Thing { name: string; call: string; move: Move }
export const THINGS: readonly Thing[] = [
  { name: 'Pumpe', call: 'Pumpen!', move: 'pump' }, { name: 'Glocke', call: 'Glocke läuten!', move: 'pump' }, { name: 'Eimer', call: 'Eimer ausleeren!', move: 'pump' }, { name: 'Butterfass', call: 'Butter stampfen!', move: 'pump' }, { name: 'Blasebalg', call: 'Blasebalg drücken!', move: 'pump' },
  { name: 'Großsegel', call: 'Großsegel runter!', move: 'pull' }, { name: 'Luke', call: 'Luke zu!', move: 'pull' }, { name: 'Flagge', call: 'Flagge runter!', move: 'pull' }, { name: 'Strickleiter', call: 'Strickleiter runter!', move: 'pull' }, { name: 'Unterhosen', call: 'Unterhosen reinholen!', move: 'pull' },
  { name: 'Steuerrad', call: 'Ruder herum!', move: 'turn' }, { name: 'Laterne', call: 'Laterne schwenken!', move: 'turn' }, { name: 'Rumfass', call: 'Rumfass rollen!', move: 'turn' }, { name: 'Suppentopf', call: 'Suppe umrühren!', move: 'turn' }, { name: 'Hängematte', call: 'Hängematte schaukeln!', move: 'turn' },
  { name: 'Leck', call: 'Leck zunageln!', move: 'tap' }, { name: 'Kanone', call: 'Kanone festbinden!', move: 'tap' }, { name: 'Holzbein', call: 'Holzbein festschrauben!', move: 'tap' }, { name: 'Ratten', call: 'Ratten verjagen!', move: 'tap' }, { name: 'Fische', call: 'Fische rauswerfen!', move: 'tap' },
];
/** What falls off the deck, one thing after each lost wave. The order is new in each evening. */
export const CARGO = ['Das Klavier', 'Die Hühner', 'Das Frühstück', 'Die Badewanne'] as const;
