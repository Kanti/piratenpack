// Eine Party: ein TV, bis zu zehn Handys, ein eigener Schlüssel. Räume wissen nichts voneinander.
import { randomInt } from 'node:crypto';
import type { WebSocket } from 'ws';
import { FARBEN, type AnsHandy, type AnsTv, type Phase, type Platz, type SpielerInfo } from '../gemeinsam/protokoll.ts';
import { RiffSlalom } from '../spiele/riffslalom/regeln.ts';
import { schluessel } from './einstellungen.ts';
import { starteTesthandy } from './testhandy.ts';

interface Spieler { id: string; geraet: string; name: string; farbe: number; ws: WebSocket | null; bot: boolean; test: boolean; weg: SpielerInfo['weg']; ms: number | null; ms95: number | null; n: number; seit: number }

const COUNTDOWN = 4, TAKT_MS = 1000 / 60;
const MAX_TESTHANDYS = 3;
const BOTNAMEN = ['Holzbein-Hein', 'Rum-Rosi', 'Einauge Ede', 'Kiel-Kalle'];

export function sende(ws: WebSocket | null, m: AnsHandy | AnsTv): void {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(m));
}

/** Namen kommen von fremden Handys: keine Steuerzeichen, höchstens 14 sichtbare Zeichen. */
export function sauber(name: unknown): string {
  const s = String(name ?? '').slice(0, 200).normalize('NFC').replace(/\s+/g, ' ').replace(/[\p{Cc}\p{Co}\p{Cn}\u200E\u200F\u202A-\u202E\u2066-\u2069]/gu, '').trim();
  return [...new Intl.Segmenter('de').segment(s)].slice(0, 14).map(q => q.segment).join('').trim() || 'Landratte';
}

export class Raum {
  readonly code: string;
  readonly schluessel: string;
  /** Wird am Ende jeder Runde gerufen. */
  beiErgebnis: (spieler: SpielerInfo[], rangliste: Platz[]) => void = () => { };
  private testgeraete = new Set<string>();
  private testZu: (() => void)[] = [];
  tv: WebSocket | null = null;
  leerSeit = Date.now();
  private spieler: Spieler[] = [];
  private spiel = new RiffSlalom();
  private phase: Phase = 'lobby';
  private rest = 0;
  private rangliste: Platz[] = [];
  private dabei = new Set<string>();
  private uhr: NodeJS.Timeout;
  private letzte = performance.now();
  private crewAlt = false;

  constructor(private maxSpieler: number, fest?: { code: string; schluessel: string } | null) {
    this.code = fest?.code ?? schluessel(4); this.schluessel = fest?.schluessel ?? schluessel();
    this.uhr = setInterval(() => this.takt(), TAKT_MS);
  }

  // ---------------------------------------------------------------- TV
  tvDa(ws: WebSocket): void {
    if (this.tv && this.tv !== ws) sende(this.tv, { t: 'nein', grund: 'Die TV-Ansicht läuft jetzt in einem anderen Fenster.' });
    this.tv = ws;
    this.crew();
    this.phaseMelden();
  }

  tvWeg(ws: WebSocket): void { if (this.tv === ws) { this.tv = null; this.leerSeit = Date.now(); } }

  gesehen(id: string, n: number): void { sende(this.spieler.find(s => s.id === id)?.ws ?? null, { t: 'gesehen', n }); }

  botDazu(): void {
    if (this.phase === 'countdown' || this.phase === 'spiel' || this.spieler.length >= this.maxSpieler) return;
    const n = this.spieler.filter(s => s.bot).length;
    if (n >= BOTNAMEN.length) return;
    this.neu(`bot-${n}`, BOTNAMEN[n]!, null, true);
  }

  /** Startet ein simuliertes Handy. Es kommt wie alle anderen über das Netz herein: durch den Tunnel, oder über das WLAN, solange der Tunnel fehlt. */
  testhandyDazu(adresse: string): void {
    if (this.phase === 'countdown' || this.phase === 'spiel' || this.testgeraete.size >= MAX_TESTHANDYS || this.spieler.length >= this.maxSpieler) return;
    const geraet = schluessel(); this.testgeraete.add(geraet);
    this.testZu.push(starteTesthandy({ adresse, raum: this.code, schluessel: this.schluessel, geraet, name: `Testhandy ${this.testgeraete.size}`, lenkung: id => this.phase === 'spiel' ? this.spiel.botLenkung(id) : Math.sin(performance.now() / 700) * .6 }));
  }

  get stand(): Phase { return this.phase; }

  // ---------------------------------------------------------------- Handys
  /** Liefert die Spieler-ID oder null, wenn der Raum voll ist. Dasselbe Handy bekommt seinen alten Platz zurück. */
  handyDa(ws: WebSocket, geraet: string, name: string, weg: SpielerInfo['weg'] = null): string | null {
    const alt = this.spieler.find(s => !s.bot && s.geraet === geraet);
    if (alt) {
      if (alt.ws && alt.ws !== ws) { sende(alt.ws, { t: 'nein', grund: 'Du spielst jetzt in einem anderen Fenster weiter.' }); alt.ws.close(4001); }
      alt.ws = ws; alt.name = sauber(name); alt.weg = weg; alt.seit = Date.now();
      this.begruessen(alt);
      return alt.id;
    }
    if (this.spieler.length >= this.maxSpieler) {
      const bot = this.spieler.findIndex(s => s.bot && !this.dabei.has(s.id));
      if (bot < 0) return null;
      this.spieler.splice(bot, 1);
    }
    return this.neu(geraet, sauber(name), ws, false, weg).id;
  }

  private neu(geraet: string, name: string, ws: WebSocket | null, bot: boolean, weg: SpielerInfo['weg'] = null): Spieler {
    const farbe = FARBEN.findIndex((_, i) => !this.spieler.some(s => s.farbe === i));
    const s: Spieler = { id: schluessel(6), geraet, name, farbe: Math.max(0, farbe), ws, bot, test: this.testgeraete.has(geraet), weg, ms: null, ms95: null, n: 0, seit: Date.now() };
    this.spieler.push(s);
    this.begruessen(s);
    return s;
  }

  private begruessen(s: Spieler): void {
    sende(s.ws, { t: 'willkommen', id: s.id, farbe: s.farbe, name: s.name });
    this.crew();
    this.staende();
  }

  handyWeg(id: string, ws: WebSocket): void {
    const s = this.spieler.find(q => q.id === id);
    if (!s || s.ws !== ws) return;
    s.ws = null; s.seit = Date.now(); s.ms = s.ms95 = null;
    this.spiel.eingabe(id, 0);
    this.crew();
    this.staende();
  }

  lenk(id: string, n: number, x: number): void {
    const s = this.spieler.find(q => q.id === id);
    if (!s || !Number.isSafeInteger(n) || !Number.isFinite(x)) return;
    s.n = n;
    this.spiel.eingabe(id, x);
  }

  mess(id: string, ms: number, ms95: number): void {
    const s = this.spieler.find(q => q.id === id);
    if (!s || !(ms >= 0 && ms < 10000 && ms95 >= 0 && ms95 < 10000)) return;
    s.ms = Math.round(ms); s.ms95 = Math.round(ms95); this.crewAlt = true;
  }

  private get chef(): Spieler | undefined { return this.spieler.find(s => !s.bot && !s.test && s.ws); }

  /** Starten darf der TV oder wer zuerst angeheuert hat. */
  los(id: string | null): void {
    if (this.phase === 'countdown' || this.phase === 'spiel') return;
    if (id !== null && this.chef?.id !== id) return;
    const fahrer = this.spieler.filter(s => s.bot || s.ws);
    if (!fahrer.length) return;
    this.dabei = new Set(fahrer.map(s => s.id));
    this.spiel.start(fahrer.map(s => s.id), randomInt(1 << 30));
    this.rangliste = [];
    this.wechsel('countdown', COUNTDOWN);
  }

  // ---------------------------------------------------------------- Takt
  private wechsel(p: Phase, rest = 0): void { this.phase = p; this.rest = rest; this.phaseMelden(); this.staende(); }

  private takt(): void {
    const jetzt = performance.now(), dt = Math.min(.1, (jetzt - this.letzte) / 1000);
    this.letzte = jetzt;
    if (this.phase === 'countdown') { this.rest -= dt; if (this.rest <= 0) this.wechsel('spiel'); }
    if (this.phase === 'spiel') {
      const vorher = this.lebende();
      for (const s of this.spieler) if (s.bot && this.dabei.has(s.id)) this.spiel.eingabe(s.id, this.spiel.botLenkung(s.id));
      this.spiel.schritt(dt);
      if (this.spiel.fertig) { this.rangliste = this.spiel.rangliste(); this.wechsel('ergebnis'); this.beiErgebnis(this.infos(), this.rangliste); }
      else if (this.lebende() !== vorher) this.staende();
    }
    if (this.tv) {
      const n: Record<string, number> = {};
      for (const s of this.spieler) if (s.ws) n[s.id] = s.n;
      sende(this.tv, { t: 'welt', w: this.spiel.welt(), n });
      if (this.crewAlt) this.crew();
    }
  }

  private lebende(): number { let k = 0; for (const id of this.dabei) if (!this.spiel.raus(id)) k++; return k; }

  // ---------------------------------------------------------------- Melden
  infos(): SpielerInfo[] { return this.spieler.map(s => ({ id: s.id, name: s.name, farbe: s.farbe, da: s.bot || !!s.ws, bot: s.bot, test: s.test, weg: s.weg, ms: s.ms, ms95: s.ms95 })); }
  private crew(): void { this.crewAlt = false; sende(this.tv, { t: 'crew', spieler: this.infos() }); }
  private phaseMelden(): void { sende(this.tv, { t: 'phase', phase: this.phase, rest: this.rest, rangliste: this.rangliste }); }

  private staende(): void {
    const chef = this.chef, boote = this.spiel.welt().boote;
    for (const s of this.spieler) {
      if (!s.ws) continue;
      const dabei = this.dabei.has(s.id), platz = this.rangliste.find(p => p.id === s.id)?.platz ?? boote.find(b => b.id === s.id)?.platz ?? null;
      sende(s.ws, {
        t: 'stand', phase: this.phase, rest: this.rest, chef: chef?.id === s.id, chefName: chef?.name ?? '', dabei,
        raus: dabei && this.phase !== 'lobby' && this.spiel.raus(s.id), platz: dabei ? platz : null, vonWievielen: this.dabei.size, spieler: this.spieler.length,
      });
    }
  }

  get leer(): boolean { return !this.tv && !this.spieler.some(s => s.ws); }

  beenden(grund: string): void {
    clearInterval(this.uhr);
    for (const zu of this.testZu) zu();
    sende(this.tv, { t: 'ende' });
    this.tv?.close(4000);
    for (const s of this.spieler) { sende(s.ws, { t: 'nein', grund }); s.ws?.close(4000); }
    this.spieler = []; this.tv = null;
  }
}
