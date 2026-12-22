// Zeichnet die Riff-Durchfahrt als Pop-up-Diorama. Bekommt die Welt vom Server und rechnet selbst keine Regeln.
import { FARBEN, type SpielerInfo } from '../gemeinsam/protokoll.ts';
import { SICHT, zufall, type Boot, type Hindernis, type RiffWelt } from '../spiele/riffslalom/regeln.ts';
import { blatt, form, INK, kringel, kurve, lerp, misch, oval, pappe, sanft, sat, spur, stempel, strich, TAU, wolke, type Bild, type G, type P } from '../papier/papier.ts';

const HORIZONT = 356, BUG = 868, TIEFE = .068, EINHEIT = 100, STREIFEN = 3.1;
const s_ = (d: number) => 1 / (1 + Math.max(-9, d) * TIEFE), y_ = (d: number) => HORIZONT + (BUG - HORIZONT) * s_(d), x_ = (x: number, d: number) => x * EINHEIT * s_(d);
const HAUT = ['#c47c50', '#fbd3ae', '#7e4732', '#eda878'];
const HUT = ['kopftuch', 'dreispitz', 'stroh', 'muetze', 'zylinder'] as const;
const MEER = ['#7cbcc4', '#5a9cb8', '#3f82a8', '#28508a', '#1c2f5c'];

interface Spritzer { x: number; y: number; vx: number; vy: number; r: number; vr: number; t: number; s: number; c: string }

export class Szene {
  private himmel!: Bild; private wolken: Bild[] = []; private streifen: Bild[][] = []; private fels: Bild[] = []; private flosse!: Bild; private gischt: Bild[] = []; private boote = new Map<string, Bild[]>(); private fass!: Bild; private ruder!: Bild;
  private W = 1920; private S = 1; private spritzer: Spritzer[] = []; private raus = new Set<string>(); private ruck = 0;
  /** wird bei jedem Krachen gerufen, z. B. für den Ton */
  beiKrach: () => void = () => { };

  constructor(private cv: HTMLCanvasElement) { this.groesse(); }

  groesse(): void {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
    this.S = h / 1080; this.W = w / this.S; this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.malen(Math.min(1.8, Math.max(.8, h * dpr / 1080)));
  }

  // ---------------------------------------------------------------- Kulisse einmal malen
  private malen(K: number): void {
    const W = Math.max(this.W, 1920) + 40;
    this.himmel = blatt(W, HORIZONT + 110, K, g => {
      const C = ['#101a3a', '#16264e', '#1c2f5c', '#28508a', '#3f82a8', '#7cbcc4', '#c4e2d6'], r = zufall(12); g.fillStyle = C[0]!; g.fillRect(-W / 2, -HORIZONT, W, HORIZONT + 110); g.translate(0, -140);
      for (let i = 1; i < 7; i++) { const R = [0, 1050, 800, 590, 420, 290, 196][i]!, n = 26 - i, q = r() * 6; pappe(g, Array.from({ length: n }, (_, k) => { const a = k / n * TAU, d = R * (1 + .055 * Math.sin(a * 5 + q) + (r() - .5) * .044); return [Math.cos(a) * d * 1.12, Math.sin(a) * d]; }), C[i]!); }
      pappe(g, oval(0, 0, 112, 110, 30), '#ffe9a8'); g.fillStyle = '#f2c766'; for (const [x, y, q] of [[-42, -30, 26], [26, 26, 34], [46, -42, 16], [-26, 50, 14]] as const) { spur(g, oval(x, y, q, q * .9, 13, .2)); g.fill(); }
      g.fillStyle = '#fbf0d6'; for (let i = 0; i < 60; i++) { const x = (r() - .5) * W, y = r() * 300 - 205, s = 4 + r() * 6; if (Math.hypot(x, y) < 420) continue; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - 1.5, d = k % 2 ? s * .42 : s; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); }
    }, 110);
    this.wolken = [1, 2, 3].map(i => blatt(620, 220, K, g => { const [c, d] = i === 2 ? ['#c4e2d6', '#7cbcc4'] as const : ['#7cbcc4', '#3f82a8'] as const; pappe(g, kurve(wolke(20, -14, 420, 120, 7, i + 20)), d); pappe(g, kurve(wolke(0, 0, 470, 96, 8, i)), c); for (let k = -1; k < 2; k++) strich(g, kringel(k * 120, -48, 24, 1.4, k ? 2.6 : .4, k ? 1 : -1), 8, d); }));
    // Wellenstreifen: zwei Schnitte, damit sich das Muster nicht wiederholt, in fünf Farbstufen nach Entfernung
    const B = Math.max(this.W, 1920) * 1.5;
    this.streifen = [0, 1].map(j => MEER.map((c, i) => blatt(B, 330, K * .72, g => {
      const Q: number[][] = [], n = j ? 13 : 11; for (let x = -B / 2 - 10; x <= B / 2 + 10; x += 14) { const f = ((x / B * n + j * .4) % 1 + 1) % 1; Q.push([x, -18 * (1 - Math.cos(Math.pow(f, 1.6) * TAU)) + 6 * Math.sin(x / 210 + j * 2)]); }
      const farbe = j ? misch(c, MEER[Math.min(4, i + 1)]!, .32) : c; Q.push([B / 2 + 10, 300], [-B / 2 - 10, 300]);
      g.save(); g.translate(0, -8); spur(g, Q); g.shadowColor = 'rgba(8,8,34,.5)'; g.shadowBlur = 12 * K; g.fillStyle = misch(farbe, '#c4e2d6', .42); g.fill(); g.restore(); pappe(g, Q, farbe);
    }, 290)));
    this.fels = Array.from({ length: 6 }, (_, i) => blatt(460, 330, K, g => {
      const r = zufall(40 + i), n = 2 + i % 3; for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 74 + (r() - .5) * 20, w = 92 + r() * 40, h = (k === (n >> 1) ? 210 : 130) + r() * 50, t = (r() - .5) * .22; form(g, [[x - w / 2, 14, 1], [x - w * .34 + t * h, -h * .5], [x + t * h, -h, 1], [x + w * .34 + t * h, -h * .5], [x + w / 2, 14, 1]], ['#e0dce4', '#c8ccd8', '#f3ecdf'][(k + i) % 3]!, q => { strich(q, [[x + t * h - 4, -h * .8], [x + t * h * .6 - 14, -h * .5], [x - 10, -h * .2]], 5, 'rgba(58,63,96,.28)'); }); }
    }, 60));
    this.flosse = blatt(240, 190, K, g => { form(g, [[-62, 24, 1], [-40, -34], [4, -104], [40, -124, 1], [30, -62], [58, 24, 1]], '#6d7a9c'); for (const k of [0, 1, 2]) strich(g, [[-22 + k * 13, -10], [-16 + k * 13, 8]], 5, '#3a3f60'); }, 40);
    this.gischt = [0, 1].map(j => blatt(330, 80, K, g => { const Q: number[][] = []; for (let x = -146; x <= 146; x += 8) Q.push([x, -15 * Math.abs(Math.sin((x + 146) / 292 * Math.PI * (4 + j))) * (1 - (x / 190) ** 2) - 2]); pappe(g, Q.concat([[96, 20], [0, 26], [-96, 20]]), j ? '#7cbcc4' : '#a9d3cf'); }, 34));
    this.fass = blatt(120, 120, K, g => { form(g, [[-34, 0], [-42, -34], [-34, -70], [34, -70], [42, -34], [34, 0]], '#b98258', q => { q.strokeStyle = '#4c2c48'; q.lineWidth = 7; for (const y of [-54, -16]) { q.beginPath(); q.moveTo(-50, y); q.lineTo(50, y); q.stroke(); } }); }, 24);
    this.ruder = blatt(220, 60, K, g => { pappe(g, [[0, -4], [96, -4], [96, 4], [0, 4]], '#a8704a'); form(g, [[84, -13], [104, -15, 1], [106, 14, 1], [84, 12]], '#dcae80'); }, 30);
    this.boote.clear();
  }

  /** Beiboot von hinten: Heck in der Spielerfarbe, darin ein Pirat mit eigenem Hut. */
  private boot(sp: SpielerInfo): Bild[] {
    const k = `${sp.farbe}`, da = this.boote.get(k); if (da) return da; const c = FARBEN[sp.farbe]!, h = HUT[sp.farbe % HUT.length]!, K = this.himmel.c.width / this.himmel.w, dunkel = misch(c, INK, .45);
    const pirat = blatt(200, 230, K, g => {
      form(g, [[-34, 24, 1], [-40, -24], [-24, -52], [24, -52], [40, -24], [34, 24, 1]], dunkel); form(g, oval(0, -76, 27, 29, 18) as P[], HAUT[sp.farbe % HAUT.length]!);
      if (h === 'kopftuch') { form(g, [[-31, -78, 1], [-28, -106], [0, -116], [28, -106], [31, -78, 1], [0, -84]], c); form(g, [[8, -84], [34, -76], [44, -52, 1], [24, -60], [14, -50, 1]], c); }
      if (h === 'dreispitz') { form(g, [[-62, -86, 1], [-36, -100], [-24, -128], [24, -128], [36, -100], [62, -86, 1], [0, -78]], INK); strich(g, [[-54, -88], [0, -82], [54, -88]], 6, '#ffd670'); }
      if (h === 'stroh') { form(g, oval(0, -90, 56, 13, 22) as P[], '#f6d58a'); form(g, [[-28, -92, 1], [-22, -122], [22, -122], [28, -92, 1]], '#ffe9a8', q => { q.fillStyle = dunkel; q.fillRect(-40, -104, 80, 9); }); }
      if (h === 'muetze') { form(g, [[-30, -80, 1], [-30, -108], [0, -132], [30, -108], [30, -80, 1]], c, q => { q.fillStyle = misch(c, '#fbf0d6', .55); q.fillRect(-40, -92, 80, 14); }); pappe(g, oval(0, -134, 11, 11, 14), '#fbf0d6'); }
      if (h === 'zylinder') { form(g, [[-46, -84, 1], [46, -84, 1], [44, -94, 1], [-44, -94, 1]], '#4a2648'); form(g, [[-26, -92, 1], [-30, -138, 1], [30, -138, 1], [26, -92, 1]], '#4a2648', q => { q.fillStyle = c; q.fillRect(-40, -108, 80, 10); }); }
    }, 60);
    const rumpf = blatt(260, 170, K, g => {
      form(g, [[-84, -62, 1], [-78, -10], [-46, 26], [0, 34], [46, 26], [78, -10], [84, -62, 1], [0, -50]], c, q => { for (const y of [-34, -10, 12]) strich(q, [[-90, y - 8], [0, y], [90, y - 8]], 4, 'rgba(27,24,54,.30)'); });
      form(g, [[-94, -74, 1], [0, -60], [94, -74, 1], [92, -56, 1], [0, -42], [-92, -56, 1]], '#7e4732');
    }, 60);
    const b = [pirat, rumpf]; this.boote.set(k, b); return b;
  }

  // ---------------------------------------------------------------- Bild
  zeichne(w: RiffWelt | null, crew: SpielerInfo[], t: number, dt: number, ruhe: boolean): void {
    const g = this.cv.getContext('2d', { alpha: false })!, W = this.W, k = this.cv.height / 1080, weg = w ? w.weg : t * 2.2;
    this.ruck = Math.max(0, this.ruck - dt * 2.6); const ru = ruhe ? 0 : this.ruck * this.ruck * 16;
    g.setTransform(k, 0, 0, k, this.cv.width / 2 + Math.sin(t * 61) * ru * k, Math.sin(t * 47) * ru * k);
    stempel(g, this.himmel, 0, HORIZONT);
    for (let i = 0; i < 3; i++) { const b = W + 900; stempel(g, this.wolken[i]!, ((t * (5 + i * 3) + i * 900) % b + b) % b - b / 2, [330, 250, 350][i]!, [.8, .6, 1][i]!); }

    // Alles nach Tiefe: Wellen, Hindernisse, Boote
    const L: [number, () => void][] = [], erste = Math.floor(weg / STREIFEN) - 2;
    for (let i = 0; i < 28; i++) { const nr = erste + i, d = nr * STREIFEN - weg; if (d < -6) continue; L.push([d + STREIFEN * .5, () => this.welle(g, nr, d, t)]); }
    if (w) {
      for (const h of w.hindernisse) L.push([h.d, () => this.hindernis(g, h, t)]);
      const nach = new Map(crew.map(c => [c.id, c]));
      for (const b of w.boote) {
        const c = nach.get(b.id); if (!c) continue;
        if (b.raus !== null && !this.raus.has(b.id)) { this.raus.add(b.id); this.krach(x_(b.x, b.d), y_(b.d) - 30, FARBEN[c.farbe]!); } else if (b.raus === null) this.raus.delete(b.id);
        L.push([b.d - .1, () => this.bootZeichnen(g, b, c, w.zeit, t)]);
      }
    }
    L.sort((a, b) => b[0] - a[0]); for (const [, f] of L) f();
    if (w) this.schilder(g, w.boote, crew);
    for (const p of this.spritzer) { p.t += dt; p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = 1 - sanft(.6, 1.1, p.t); g.fillStyle = p.c; g.beginPath(); g.moveTo(-p.s, -p.s * .5); g.lineTo(p.s * .8, -p.s * .7); g.lineTo(p.s, p.s * .6); g.lineTo(-p.s * .7, p.s * .7); g.fill(); g.restore(); }
    this.spritzer = this.spritzer.filter(p => p.t < 1.1);
  }

  private welle(g: G, nr: number, d: number, t: number): void {
    const s = s_(d), f = sat((1 - s) / .78) * 4, i = 4 - Math.min(4, f), a = Math.floor(i), S = this.streifen[((nr % 2) + 2) % 2]!, x = Math.sin(nr * 2.4 + t * .5) * 60 * s, y = y_(d) + 26 * s + Math.sin(t * 1.3 + nr) * 4 * s, z = Math.max(s, .72);
    stempel(g, S[a]!, x, y, z, s); if (i > a && a < 4) { g.globalAlpha = i - a; stempel(g, S[a + 1]!, x, y, z, s); g.globalAlpha = 1; }
  }

  private hindernis(g: G, h: Hindernis, t: number): void {
    const s = s_(h.d), x = x_(h.x, h.d), y = y_(h.d), auf = sanft(SICHT + 1, SICHT - 5, h.d), klapp = auf >= 1 ? 1 : auf * (1 + .25 * Math.sin(auf * Math.PI));
    if (h.art === 'fels') { const b = this.fels[h.id % this.fels.length]!, q = h.r * EINHEIT * 2 / 210 * s; stempel(g, b, x, y + 12 * s, h.id % 2 ? q : -q, q * klapp); stempel(g, this.gischt[h.id % 2]!, x, y + 16 * s, q * .92, q * .92); }
    else { const q = s * .92, sch = Math.sin(t * 7 + h.id) * .06; stempel(g, this.flosse, x, y + 16 * s, h.v > 0 ? q : -q, q * klapp, sch); stempel(g, this.gischt[1]!, x, y + 16 * s, q * .5, q * .6); }
  }

  private bootZeichnen(g: G, b: Boot, c: SpielerInfo, zeit: number, t: number): void {
    const [pirat, rumpf] = this.boot(c) as [Bild, Bild], s = s_(b.d) * .66, x = x_(b.x, b.d), y = y_(b.d);
    if (b.raus !== null) {                               // Boot sinkt, der Pirat treibt auf einem Fass nach hinten weg
      const q = zeit - b.raus; g.save(); g.beginPath(); g.rect(x - 300, y - 400, 600, 414); g.clip(); if (q < 1.2) stempel(g, rumpf, x - 40 * q, y + 20 + q * q * 190 * s, s, s, -.5 * q); const bob = Math.sin(t * 4) * 5; stempel(g, this.fass, x + 6, y + 30 * s + bob, s * 1.2, s * 1.2, Math.sin(t * 2.4) * .12); stempel(g, pirat, x + 6, y - 52 * s + bob, s, s, Math.sin(t * 2.4) * .16); g.restore(); stempel(g, this.gischt[1]!, x, y + 12, s * .8); return;
    }
    const lage = b.v / 10, bob = Math.sin(t * 3.1 + c.farbe * 1.7) * 4, dreh = lage * .24 + Math.sin(t * 1.9 + c.farbe) * .03, schlag = Math.sin(t * 5.2 + c.farbe);
    for (const k of [-1, 1]) { g.save(); g.translate(x + k * 62 * s, y - 26 * s + bob); g.scale(k * s, s); g.rotate(.30 + schlag * .22 + lage * k * .3); g.drawImage(this.ruder.c, -this.ruder.ox, -this.ruder.oy, this.ruder.w, this.ruder.h); g.restore(); }
    stempel(g, pirat, x + Math.sin(dreh) * 26, y - 30 * s + bob, s, s, dreh * 1.5); stempel(g, rumpf, x, y + bob, s, s, dreh); stempel(g, this.gischt[0]!, x, y + 14 * s, s * .72);
  }

  /** Namensschilder liegen unter allen Booten, die hintere Reihe eine Zeile tiefer. So verdecken sie keine Figur. */
  private schilder(g: G, boote: Boot[], crew: SpielerInfo[]): void {
    for (const b of boote) {
      const c = crew.find(q => q.id === b.id); if (!c || b.raus !== null) continue;
      const n = c.da ? c.name : `${c.name} …`, y = BUG + (b.d > .4 ? 74 : 36);
      g.save(); g.translate(x_(b.x, b.d), y); g.font = '27px "Londrina Solid", sans-serif'; const w = g.measureText(n).width / 2 + 26;
      pappe(g, [[-w, 0], [w - 2, -2], [w, 32], [-w + 3, 34]], '#fbf0d6', undefined, .7); g.fillStyle = FARBEN[c.farbe]!; g.strokeStyle = 'rgba(27,24,54,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(-w + 17, 16, 9, 0, TAU); g.fill(); g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; g.fillText(n, 10, 26); g.restore();
    }
  }

  private krach(x: number, y: number, c: string): void {
    this.ruck = 1; this.beiKrach();
    for (let i = 0; i < 34; i++) { const a = -Math.PI * Math.random(), v = 260 + Math.random() * 640; this.spritzer.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - .5) * 14, t: 0, s: 6 + Math.random() * 14, c: [c, '#a8704a', '#c4e2d6', '#7cbcc4', '#fbf0d6'][i % 5]! }); }
  }

  neueRunde(): void { this.raus.clear(); this.spritzer = []; }
}
