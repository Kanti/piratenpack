// Schreibt Messwerte in messwerte.txt neben die README. Adressen, Schlüssel und Namen echter Spieler stehen nicht darin.
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const datei = fileURLToPath(new URL('../../messwerte.txt', import.meta.url));
export function notiere(zeile: string): void {
  try { appendFileSync(datei, `${new Date().toLocaleString('sv')}  ${zeile}\n`); } catch { /* Ein schreibgeschützter Ordner soll das Spiel nicht aufhalten. */ }
}
