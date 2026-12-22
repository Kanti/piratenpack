// Writes measurements to measurements.txt next to the README. It contains no addresses, no keys and no names of real players.
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../../measurements.txt', import.meta.url));
export function note(line: string): void {
  try { appendFileSync(file, `${new Date().toLocaleString('sv')}  ${line}\n`); } catch { /* A read-only folder must not stop the game. */ }
}
