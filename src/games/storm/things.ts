// The tools on the deck. One player shouts the name of a tool, and the one who has it presses its button.
import type { Line } from './lines.ts';

/** icon: the picture on the phone and on the TV. line: Krakeel shouts it when nobody else can. The names all start with another sound, so nobody mixes them up. */
export interface Tool { name: string; icon: string; line: Line }
export const TOOLS: readonly Tool[] = [
  { name: 'Pumpe', icon: 'pump', line: 'k636' }, { name: 'Segel', icon: 'canvas', line: 'k637' }, { name: 'Ruder', icon: 'rudder', line: 'k638' }, { name: 'Anker', icon: 'hook', line: 'k639' }, { name: 'Glocke', icon: 'bell', line: 'k640' },
  { name: 'Eimer', icon: 'bucket', line: 'k641' }, { name: 'Laterne', icon: 'lantern', line: 'k642' }, { name: 'Kanone', icon: 'gun', line: 'k643' }, { name: 'Hammer', icon: 'hammer', line: 'k644' },
];
/** What falls off the deck, one thing after each lost wave. The order is new in each evening. */
export const CARGO = ['Das Klavier', 'Die Hühner', 'Das Frühstück', 'Die Badewanne'] as const;
