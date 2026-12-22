// Riff-Slalom: Alle fahren gleichzeitig, Felsen und Haie kommen von vorne.
// Wer kracht, ist raus. Der Letzte gewinnt. Diese Datei zeichnet nichts und kennt kein Netz.
import type { Spiel } from '../../gemeinsam/spiel.ts';
import type { Platz } from '../../gemeinsam/protokoll.ts';

export const BREITE = 16;            // Fahrwasser von -8 bis 8
export const SICHT = 46;             // so weit voraus tauchen Hindernisse auf
export const HINTEN = -5;            // ab hier sind sie aus dem Bild
const RAND = BREITE / 2 - .6, BOOT_R = .5, TEMPO_SEIT = 10, WEICH = 9, MAX_ZEIT = 150;

export interface Hindernis { id: number; art: 'fels' | 'hai'; x: number; d: number; r: number; v: number }
export interface Boot { id: string; x: number; d: number; v: number; raus: number | null; platz: number | null }
export interface RiffWelt { zeit: number; weg: number; tempo: number; boote: Boot[]; hindernisse: Hindernis[] }

interface BootIntern extends Boot { lenk: number }

export function zufall(samen: number): () => number {
  let s = samen | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const klemm = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export class RiffSlalom implements Spiel<RiffWelt> {
  private boote: BootIntern[] = [];
  private hind: Hindernis[] = [];
  private r = zufall(1);
  private zeit = 0;
  private weg = 0;
  private naechste = 0;            // Wegmarke der nächsten Reihe
  private luecke = 0;              // Mitte der sicheren Durchfahrt
  private nr = 0;
  fertig = false;

  start(spieler: string[], samen: number): void {
    this.r = zufall(samen);
    this.zeit = 0; this.weg = 0; this.naechste = 52; this.luecke = 0; this.nr = 0; this.hind = []; this.fertig = false;
    const n = spieler.length, abstand = Math.min(2.4, (BREITE - 3) / Math.max(1, n - 1));
    this.boote = spieler.map((id, i) => ({
      id, x: (i - (n - 1) / 2) * abstand, d: i % 2 ? .9 : 0, v: 0, lenk: 0, raus: null, platz: null,
    }));
  }

  eingabe(id: string, x: number): void {
    const b = this.boote.find(q => q.id === id);
    if (b && Number.isFinite(x)) b.lenk = klemm(x, -1, 1);
  }

  /** Tempo in Einheiten pro Sekunde: anfangs gemütlich, nach einer Minute sportlich. */
  get tempo(): number { return 9 + 13 * (1 - Math.exp(-this.zeit / 38)); }

  schritt(dt: number): void {
    if (this.fertig) return;
    dt = klemm(dt, 0, .05);
    this.zeit += dt;
    const vor = this.tempo * dt;
    this.weg += vor;
    while (this.weg + SICHT > this.naechste) this.reihe();
    for (const h of this.hind) {
      h.d -= vor;
      if (h.art === 'hai') { h.x += h.v * dt; if (Math.abs(h.x) > RAND) { h.x = klemm(h.x, -RAND, RAND); h.v = -h.v; } }
    }
    this.hind = this.hind.filter(h => h.d > HINTEN);

    for (const b of this.boote) {
      if (b.raus !== null) { b.d -= vor * .55; continue; }
      b.v += (b.lenk * TEMPO_SEIT - b.v) * Math.min(1, dt * WEICH);
      b.x += b.v * dt;
      if (Math.abs(b.x) > RAND) { b.x = klemm(b.x, -RAND, RAND); b.v = 0; }
    }
    this.schubsen();
    this.krachen();
  }

  /** Boote schieben sich gegenseitig weg, statt ineinander zu stecken. */
  private schubsen(): void {
    const L = this.boote.filter(b => b.raus === null);
    for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) {
      const a = L[i]!, b = L[k]!, dx = b.x - a.x, nah = BOOT_R * 2 - Math.abs(dx);
      if (nah <= 0) continue;
      const s = (dx || (i % 2 ? 1 : -1)) > 0 ? 1 : -1;
      a.x = klemm(a.x - s * nah / 2, -RAND, RAND);
      b.x = klemm(b.x + s * nah / 2, -RAND, RAND);
    }
  }

  private krachen(): void {
    const drin = this.boote.filter(b => b.raus === null);
    const weg = drin.filter(b => this.hind.some(h => Math.hypot(h.x - b.x, (h.d - b.d) * 1.1) < h.r * .86 + BOOT_R * .72));
    if (weg.length) {
      const platz = drin.length - weg.length + 1;
      for (const b of weg) { b.raus = this.zeit; b.platz = platz; }
    }
    const rest = this.boote.filter(b => b.raus === null);
    const letzter = this.boote.length > 1 && rest.length <= 1;
    if (letzter || rest.length === 0 || this.zeit > MAX_ZEIT) {
      for (const b of rest) b.platz = 1;
      this.fertig = true;
    }
  }

  /** Eine Reihe quer über das Fahrwasser. Die Lücke wandert nur so weit, wie ein Boot in der Zeit fahren kann. */
  private reihe(): void {
    const r = this.r, t = this.naechste / 12, schwer = klemm(t / 55, 0, 1);
    const abstand = 11 - 2.6 * schwer, zeitBisDahin = abstand / this.tempo;
    const reicht = TEMPO_SEIT * zeitBisDahin * .55;
    this.luecke = klemm(this.luecke + (r() * 2 - 1) * reicht, -RAND + 1.4, RAND - 1.4);
    const halb = 2.9 - 1.25 * schwer, dichte = .32 + .56 * schwer, d = this.naechste - this.weg;
    for (let x = -RAND; x <= RAND; ) {
      const g = .62 + r() * .62;
      if (Math.abs(x - this.luecke) > halb + g && r() < dichte) this.hind.push({ id: this.nr++, art: 'fels', x, d: d + (r() - .5) * 2.2, r: g, v: 0 });
      x += g * 2 + .5 + r() * 1.5;
    }
    if (this.naechste > 130 && r() < .30 + .35 * schwer) {
      const s = r() < .5 ? -1 : 1;
      this.hind.push({ id: this.nr++, art: 'hai', x: s * RAND * r(), d: d + abstand / 2, r: .55, v: -s * (1.6 + 2 * r()) });
    }
    this.naechste += abstand;
  }

  /** Einfacher Steuermann für Übungsboote: sucht die freieste Spur vor sich. */
  botLenkung(id: string): number {
    const b = this.boote.find(q => q.id === id);
    if (!b || b.raus !== null) return 0;
    let best = b.x, wert = -1e9;
    for (let x = -RAND; x <= RAND; x += .4) {
      let w = -Math.abs(x - b.x) * .22;
      for (const h of this.hind) {
        const vor = h.d - b.d;
        if (vor < -.8 || vor > 20) continue;
        const hx = h.x + h.v * Math.max(0, vor) / this.tempo, frei = Math.abs(hx - x) - h.r - BOOT_R;
        if (frei < .45) w -= (.45 - frei) * 14 / (1 + Math.max(0, vor) * .22);
      }
      if (w > wert) { wert = w; best = x; }
    }
    return klemm((best - b.x) * .9, -1, 1);
  }

  raus(id: string): boolean { const b = this.boote.find(q => q.id === id); return !b || b.raus !== null; }

  welt(): RiffWelt {
    const z = (x: number) => Math.round(x * 1000) / 1000;
    return {
      zeit: z(this.zeit), weg: z(this.weg), tempo: z(this.tempo),
      boote: this.boote.filter(b => b.d > HINTEN).map(b => ({ id: b.id, x: z(b.x), d: z(b.d), v: z(b.v), raus: b.raus, platz: b.platz })),
      hindernisse: this.hind.map(h => ({ ...h, x: z(h.x), d: z(h.d), r: z(h.r), v: z(h.v) })),
    };
  }

  rangliste(): Platz[] {
    return this.boote.map(b => ({ id: b.id, platz: b.platz ?? 1, zeit: Math.round((b.raus ?? this.zeit) * 10) / 10 }))
      .sort((a, b) => a.platz - b.platz);
  }
}
