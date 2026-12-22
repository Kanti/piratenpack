// Alles, was über die Leitung geht. Server, TV und Handy benutzen dieselben Typen.
import type { RiffWelt } from '../spiele/riffslalom/regeln.ts';

export type Phase = 'lobby' | 'countdown' | 'spiel' | 'ergebnis';

export interface SpielerInfo {
  id: string;
  name: string;
  farbe: number;
  da: boolean;                 // Handy gerade verbunden?
  bot: boolean;
  test: boolean;               // vom Laptop simuliertes Handy, kommt über dieselbe Adresse wie ein echtes
  weg: 'WLAN' | 'Tunnel' | null; // wie das Handy hereinkommt
  ms: number | null;           // Median: vom Neigen bis zum Bild
  ms95: number | null;         // 95 Prozent der Eingaben sind schneller
}

export interface Platz { id: string; platz: number; zeit: number }

export type VomHandy =
  | { t: 'hallo'; raum: string; schluessel: string; geraet: string; name: string }
  | { t: 'lenk'; n: number; x: number }        // x von -1 (links) bis 1 (rechts)
  | { t: 'los' }
  | { t: 'ping'; z: number }
  | { t: 'mess'; ms: number; ms95: number };

export type AnsHandy =
  | { t: 'willkommen'; id: string; farbe: number; name: string }
  | { t: 'stand'; phase: Phase; rest: number; chef: boolean; chefName: string; dabei: boolean; raus: boolean; platz: number | null; vonWievielen: number; spieler: number }
  | { t: 'gesehen'; n: number }                // der TV hat Eingabe n gezeichnet
  | { t: 'pong'; z: number }
  | { t: 'fassung'; f: string }                // Kennung der Seite, bei einer neuen lädt sie sich selbst neu
  | { t: 'nein'; grund: string };

export type VomTv =
  | { t: 'tv'; schluessel: string }
  | { t: 'los' }
  | { t: 'bot' }
  | { t: 'testhandy' }
  | { t: 'gesehen'; id: string; n: number }
  | { t: 'ende' };

export type AnsTv =
  | { t: 'raum'; adresse: string | null; qr: string | null; hinweis: string; wlan: { adresse: string; qr: string } | null }
  | { t: 'crew'; spieler: SpielerInfo[] }
  | { t: 'phase'; phase: Phase; rest: number; rangliste: Platz[] }
  | { t: 'welt'; w: RiffWelt; n: Record<string, number> }
  | { t: 'ende' }
  | { t: 'fassung'; f: string }                // Kennung der Seite, bei einer neuen lädt sie sich selbst neu
  | { t: 'nein'; grund: string };

export const FARBEN = ['#e8693f', '#ffd670', '#1f9486', '#a694c8', '#fbf0d6', '#7cbcc4', '#bd3b3a', '#8fb84a', '#eda0b4', '#8c96b0'] as const;
