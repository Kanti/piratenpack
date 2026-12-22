// ================================================================ Karton: aus einer Zeichnung wird ein Teil mit Dicke, Rückseite und Schatten
// 1 Einheit in der Szene = 100 Zeichenpunkte. Die Figuren werden jede Zehntelsekunde neu gezeichnet und stehen als Papierpuppen im Raum.
const EDGE_C = 0xd9c49c, BACK_C = 0xb79f78, texOf = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
const lamb = (o = {}) => new THREE.MeshLambertMaterial(o), farbe = c => new THREE.Color(c);
function einfarbig(map, col, side = THREE.DoubleSide) { const m = lamb({ map, alphaTest: .5, side }), u = { value: farbe(col) }; m.onBeforeCompile = s => { s.uniforms.uEin = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uEin;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = uEin;'); }; m.customProgramCacheKey = () => 'ein'; return m; }
const tiefe = map => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .5 });
/** Pappteil aus einer Leinwand. (ax, ay) ist der Drehpunkt in Zeichenpunkten. d = Dicke */
function pappe3(c, w, h, ax, ay, o = {}) {
  const G = new THREE.Group(), map = o.map || texOf(c), geo = o.geo || new THREE.PlaneGeometry(w / 100, h / 100), d = o.d ?? .055, n = o.n ?? 3, inner = new THREE.Group(); inner.position.set((w / 2 - ax) / 100, (ay - h / 2) / 100, 0); G.add(inner);
  const front = new THREE.Mesh(geo, lamb({ map, alphaTest: .5, alphaToCoverage: true, side: THREE.FrontSide, emissive: o.glow ? 0xffffff : 0, emissiveMap: o.glow ? map : null, emissiveIntensity: o.glow || 0 })); front.castShadow = o.cast !== false; front.receiveShadow = o.recv !== false; front.customDepthMaterial = tiefe(map); inner.add(front);
  const em = einfarbig(map, o.edge || EDGE_C); for (let i = 1; i <= n; i++) { const m = new THREE.Mesh(geo, i === n ? einfarbig(map, o.back || BACK_C) : em); m.position.z = -d * i / n; m.receiveShadow = true; inner.add(m); }
  G.map = map; G.front = front; G.inner = inner; return G;
}
const blatt = (w, h, fn, k = 1.4) => { const [c, g] = sheet(w, h, k); fn(g); return c; };
const teil = (w, h, ax, ay, fn, o = {}) => pappe3(blatt(w, h, g => { g.translate(ax, ay); fn(g); }, o.k || 1.4), w, h, ax, ay, o);
// ---------------------------------------------------------------- Bewegte Puppen
class Figur {
  constructor(w, h, ax, ay, malen, o = {}) { this.w = w; this.h = h; this.k = o.k || 1.45; this.malen = malen; this.c = document.createElement('canvas'); this.c.width = Math.ceil(w * this.k); this.c.height = Math.ceil(h * this.k); this.t = document.createElement('canvas'); this.t.width = this.c.width; this.t.height = this.c.height; this.g = this.c.getContext('2d'); this.q = this.t.getContext('2d'); this.ax = ax; this.ay = ay; this.G = pappe3(this.c, w, h, ax, ay, { d: .06, n: 3 }); this.rand = o.rand ?? 4.2; }
  zeichne() {
    const { g, q, k, c, t } = this; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, t.width, t.height); q.setTransform(k, 0, 0, k, this.ax * k, this.ay * k); q.lineCap = q.lineJoin = 'round'; this.malen(q);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height); const r = this.rand * k; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.drawImage(t, Math.cos(a) * r, Math.sin(a) * r); } g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fbf0d6'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.drawImage(t, 0, 0); this.G.map.needsUpdate = true;
  }
}
const blinzel = (t, s) => { const q = (t + s * 1.7) % (3.1 + s * .37); return q < .13 ? -.05 : 1; };
/** Ein Pirat. Alles ist eine Funktion der Zeit, damit man im Film beliebig springen kann. */
class Pirat extends Figur {
  constructor(id, i) { const p = new Puppet(id, 0, { S: 1, t: 0, ph: 0, blink: 1 }); super(330, 330, 165, 312, g => p.draw(g)); this.p = p; this.i = i; this.last = null; }
  /** weg: Stützpunkte [Zeit, x, y, z]. extra: { jubel, blick, duck, dir } */
  stelle(t, weg, extra = {}) {
    const p = this.p; let i = 0; while (i < weg.length - 2 && t > weg[i + 1][0]) i++; const a = weg[i], b = weg[Math.min(i + 1, weg.length - 1)], k = b === a ? 1 : sat((t - a[0]) / (b[0] - a[0])), e = k * k * (3 - 2 * k), dx = b[1] - a[1], dz = b[3] - a[3], len = Math.hypot(dx, dz), T = b[0] - a[0] || 1, v = k > 0 && k < 1 ? len / T * 6 * k * (1 - k) : 0; let s = 0; for (let j = 0; j < i; j++) s += Math.hypot(weg[j + 1][1] - weg[j][1], weg[j + 1][3] - weg[j][3]); s += len * e;
    p.t = t + this.i * 2.3; p.v = v * 100; p.ph = s * 100 / 132 + this.i * .3; p.blink = blinzel(t, this.i); p.cheer = extra.jubel ? 1 : 0; p.duck = extra.duck || 0; p.look = extra.blick || 0; p.op = 0; p.text = ''; if (v > .05 && Math.abs(dx) > .1) p.dir = Math.sign(dx); else if (extra.dir) p.dir = extra.dir;
    this.G.position.set(lerp(a[1], b[1], e), lerp(a[2], b[2], e), lerp(a[3], b[3], e)); this.zeichne();
  }
}
/** Kap’tn Krakeel. mund 0..1 kommt aus der Lautstärke der Tonspur. */
class Papagei extends Figur {
  constructor() { const Q = krakeelTeile(), s = { t: 0, op: 0, flug: 0, dreh: 0, blink: 1, dir: 1, kopf: 0, zettel: 0 }; super(400, 430, 200, 380, g => Papagei.malen(g, Q, s), { rand: 5 }); this.s = s; this.G.inner.scale.setScalar(.44); this.G.inner.position.multiplyScalar(.44); }
  static malen(g, Q, s) {
    const im = (b, a, c, r = 0, sx = 1) => { g.save(); g.translate(a, c); g.rotate(r); g.scale(sx, 1); g.drawImage(b, -b.ox, -b.oy, b.w, b.h); g.restore(); }, t = s.t, hp = s.op > .05 ? Math.abs(Math.sin(t * 7)) * 5 : 0, fl = Math.sin(t * 26) * s.flug;
    g.save(); g.scale(s.dir, 1); g.rotate(s.dreh); if (s.flug > .02) im(Q.fl, 30, -150 - hp, -.5 - fl * 1.3, -1); im(Q.leib, 0, -hp - 6, Math.sin(t * 1.6) * .015); g.save(); g.translate(8, -196 - hp + Math.sin(t * 2.1) * 2); g.rotate((s.op > .05 ? Math.sin(t * 6.3) * .07 : Math.sin(t * .9) * .05) - s.op * .05 + s.kopf); im(Q.un, 46, 16, s.op * .42); im(Q.kopf, 0, 0); im(Q.ob, 50, -8, -s.op * .20);
    g.fillStyle = INK; g.beginPath(); g.arc(24, -16, 15, 0, TAU); g.fill(); g.fillStyle = s.blink < 0 ? '#d84a34' : '#fffdf2'; g.beginPath(); g.arc(24, -16, 12, 0, TAU); g.fill(); if (s.blink >= 0) { g.fillStyle = INK; g.beginPath(); g.arc(28, -15, 6, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(30, -18, 2.2, 0, TAU); g.fill(); } g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(6, -38 - s.op * 5); g.lineTo(38, -32 - s.op * 7); g.stroke(); g.restore(); im(Q.fl, -34, -138 - hp, .12 + (s.flug > .02 ? .9 + fl * 1.3 : s.op > .05 ? Math.sin(t * 9) * .22 + .2 : Math.sin(t * 1.6) * .04)); g.restore();
  }
}
