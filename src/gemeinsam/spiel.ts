// Der kleinste gemeinsame Nenner aller Spiele. Jedes Spiel ist ein Modul,
// das auf dem Server rechnet und eine Welt liefert, die der TV zeichnet.
import type { Platz } from './protokoll.ts';

export interface Spiel<Welt> {
  start(spieler: string[], samen: number): void;
  eingabe(id: string, x: number): void;
  schritt(dt: number): void;
  welt(): Welt;
  raus(id: string): boolean;
  readonly fertig: boolean;
  rangliste(): Platz[];
}
