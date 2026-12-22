// ================================================================ Der Film: Szene 9, die Wende. Jede Einstellung ist eine Funktion der Zeit.
const DAUER = 50.5, WEICH = k => { k = sat(k); return k * k * (3 - 2 * k); }, SEHR = k => { k = sat(k); return k * k * k * (k * (k * 6 - 15) + 10); };
const SATZ = [                                            // [Beginn, Tonspur, Text]
  [10.9, 'k1', 'Alles an Bord? Proviant? Seile? Rum?'], [15.0, 'k2', 'Moment mal. Da fehlt doch was.'], [26.6, 'k3', 'Leer! Aber da steckt ein Zettel.'], [30.2, 'k4', 'Für Eisenzahn: Sie segeln zum Orakel-Felsen.'], [36.6, 'k5', 'Ein Verräter! Unter uns!'], [44.0, 'k6', 'Keiner verlässt das Schiff. Ich behalte euch im Auge.']
];
const V3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], rund = (az, r, y) => [Math.sin(az) * r, y, Math.cos(az) * r];
// kam(k) bekommt 0..1 und liefert Ort, Blickpunkt, Drehung um die eigene Achse, Brennweite
const EINST = [
  { n: 'Totale', t0: 0, t1: 8.2, ort: 'schiff', kam: k => { const e = WEICH(k), p = rund(lerp(.86, .16, e), lerp(26, 17.5, e), lerp(7.2, 4.6, e)); return { p, b: V3([.6, 4.6, 0], [1.0, 4.0, 0], e), r: 0, f: 38 }; } },
  { n: 'Fahrt über das Deck', t0: 8.2, t1: 14.6, ort: 'schiff', kam: k => { const e = WEICH(k); return { p: V3([-3.4, 4.5, 7.6], [1.5, 4.0, 6.7], e), b: V3([-.6, 3.3, 0], [2.3, 3.25, .4], e), r: 0, f: 40 }; } },
  { n: 'Nahaufnahme', t0: 14.6, t1: 18.4, ort: 'schiff', kam: k => { const e = WEICH(k); return { p: V3([4.4, 3.75, 4.9], [3.6, 3.62, 4.1], e), b: [2.75, 3.38, 1.15], r: 0, f: 34 }; } },
  { n: 'Kopfüber', t0: 18.4, t1: 30.0, ort: 'raum', kam: k => { const t = k * 11.6, d = SEHR((t - .5) / 7.2); return { p: V3([.25, 2.95, 13.2], [.35, 2.15, 8.7], WEICH(t / 11.2)), b: V3([.25, 2.95, 0], [.35, 1.75, 0], WEICH(t / 11.2)), r: Math.PI * (1 - d), f: 36 }; } },
  { n: 'Zoom auf den Zettel', t0: 30.0, t1: 36.2, ort: 'raum', kam: k => { const e = WEICH(k * 1.06); return { p: V3([1.0, 2.15, 5.7], [1.27, 1.95, 3.45], e), b: V3([.85, 1.95, .6], [1.32, 1.92, .9], e), r: lerp(0, -.05, e), f: 34 }; } },
  { n: 'An der Crew entlang', t0: 36.2, t1: 43.6, ort: 'raum', kam: k => { const e = WEICH(k); return { p: [lerp(-5.6, 5.4, e), 2.05, 5.7], b: [lerp(-4.6, 4.6, e), 1.75, 0], r: 0, f: 34 }; } },
  { n: 'Es wird dunkel', t0: 43.6, t1: DAUER, ort: 'raum', kam: k => { const e = WEICH(k); return { p: V3([-1.9, 3.4, 9.8], [-.4, 2.35, 6.4], e), b: V3([0, 2.1, 0], [.25, 1.85, .2], e), r: 0, f: 36 }; } }
];
const einst = t => EINST.find(e => t < e.t1) || EINST[EINST.length - 1];
// ---------------------------------------------------------------- Wege der Figuren an Deck
const D0 = 1.95, WEGE = {
  kapt: [[0, -4.2, 3.45, .35], [60, -4.2, 3.45, .35]], b: [[0, -2.3, D0, 1.0], [7.6, 5.0, D0, .9], [9.2, 5.0, D0, -.5], [16, -1.2, D0, -.6], [60, -1.2, D0, -.6]], a: [[0, 5.6, D0, -.3], [6.2, -1.9, D0, -.2], [8.6, -1.9, D0, .9], [13.8, 1.05, D0, .8], [60, 1.05, D0, .8]],
  c: [[0, .4, D0, .2], [3.2, 2.2, D0, .1], [9.4, 2.2, D0, .1], [13.2, 4.75, D0, .3], [60, 4.75, D0, .3]], d: [[0, 4.2, D0, 1.1], [5.2, -.6, D0, 1.15], [8.4, -.6, D0, 1.15], [14.2, .1, D0, .2], [60, .1, D0, .2]], e: [[0, -1.2, D0, -1.0], [9, 3.4, D0, -.9], [60, 3.4, D0, -.9]]
};
const RAUM = { kapt: [-4.7, -.2, 1], b: [-3.15, .35, 1], a: [-1.55, -.35, 1], c: [3.05, -.35, -1], d: [4.4, .3, -1], e: [5.65, -.35, -1] };
function filmBauen() {
  const F = { szene: new THREE.Scene(), P: {}, spur: {} }, sc = F.szene, p = WELT[1].abend; F.pal = p; F.schiff = new THREE.Group(); F.raum = new THREE.Group(); sc.add(F.schiff, F.raum); F.moewe = schiffBauen(); F.meer = meerBauen(p); F.kulisse = kulisseBauen(p); F.schiff.add(F.moewe, F.meer, F.kulisse); F.lade = raumBauen(); F.raum.add(F.lade);
  // Vorne im Bild: Palmwedel und ein Tau, an denen die Kamera vorbeifährt
  { R = rng(9); const v = new THREE.Group(); for (const [x, y, z, l, h] of [[10.2, -2.9, 14.2, -80, 620], [18.6, -2.2, 9.2, 60, 560]]) { const m = teil(900, 900, 450, 880, g => palme(g, 0, 0, h, l), { d: .1, k: .7 }); m.position.set(x, y, z); m.rotation.y = .7; v.add(m); } F.schiff.add(v); }
  ['kapt', 'a', 'b', 'c', 'd', 'e'].forEach((id, i) => { F.P[id] = new Pirat(id, i); sc.add(F.P[id].G); }); F.papa = new Papagei(); sc.add(F.papa.G);
  F.last = teil(110, 120, 55, 110, g => { R = rng(3); barrel(g, 0, 0, 62, 80); }, { d: .16, n: 4 }); F.kiste = teil(130, 110, 65, 100, g => { R = rng(8); crate(g, -42, 0, 84, 72); }, { d: .24, n: 4 }); sc.add(F.last, F.kiste); F.zettel = zettelBauen(); sc.add(F.zettel);
  // Licht: Abendsonne draußen, Laterne im Laderaum
  F.amb = new THREE.HemisphereLight(0xffe2c4, 0x7c5a8a, 1.9); F.sonne = new THREE.DirectionalLight(0xffc890, 2.7); F.sonne.position.set(-9, 17, 15); F.sonne.castShadow = true; Object.assign(F.sonne.shadow.camera, { left: -14, right: 14, top: 15, bottom: -8, near: 1, far: 60 }); F.sonne.shadow.mapSize.set(2048, 2048); F.sonne.shadow.bias = -.0006; F.sonne.shadow.normalBias = .03; F.sonne.shadow.radius = 5; sc.add(F.amb, F.sonne, F.sonne.target);
  F.lamp = new THREE.SpotLight(0xffb870, 40, 40, 1.35, .7, .75); F.lamp.castShadow = true; F.lamp.shadow.mapSize.set(1536, 1536); F.lamp.shadow.bias = -.0008; F.lamp.shadow.normalBias = .03; F.lamp.shadow.radius = 6; Object.assign(F.lamp.shadow.camera, { near: .5, far: 24 }); sc.add(F.lamp, F.lamp.target); F.mond = new THREE.DirectionalLight(0x6f9ad8, .55); F.mond.position.set(-6, 9, 10); sc.add(F.mond);
  F.spot = new THREE.SpotLight(0xffe0a8, 0, 30, .30, .35, 1.4); F.spot.position.set(.4, 9, 4.5); F.spot.target.position.set(.3, 1.3, .4); sc.add(F.spot, F.spot.target); return F;
}
const mund = (F, t) => { for (const [a, k] of SATZ) { const s = F.spur[k]; if (t >= a && s && t < a + s.length / 30) return sat(s[Math.floor((t - a) * 30)] * 3.4); if (!s && t >= a && t < a + 2.2) return .5 + .5 * Math.sin(t * 19); } return 0; };
/** Stellt die ganze Welt auf den Zeitpunkt t */
function stelle(F, t, blick = [0, 0]) {
  const E = einst(t), k = (t - E.t0) / (E.t1 - E.t0), da = E.ort === 'schiff', P = F.P, S = F.papa.s; F.schiff.visible = da; F.raum.visible = !da; F.sonne.visible = da; F.lamp.visible = F.mond.visible = F.spot.visible = !da; F.last.visible = F.kiste.visible = da; F.zettel.visible = !da && t > 25.4;
  const K = E.kam(k), cam = F.cam, az = blick[0], el = blick[1], b = K.b, d = [K.p[0] - b[0], K.p[1] - b[1], K.p[2] - b[2]], c = Math.cos(az), s = Math.sin(az), r = Math.hypot(...d); cam.fov = K.f * (cam.aspect < 1.25 ? 1.36 : 1); cam.position.set(b[0] + d[0] * c + d[2] * s, Math.max(da ? 1.0 : .6, b[1] + d[1] + Math.sin(el) * r), b[2] - d[0] * s + d[2] * c); cam.up.set(0, 1, 0); cam.lookAt(...b); cam.rotateZ(K.r); cam.updateProjectionMatrix(); F.fokus = cam.position.distanceTo(new THREE.Vector3(...b));
  const dreh = G => { const a = Math.atan2(cam.position.x - G.position.x, cam.position.z - G.position.z); G.rotation.y = Math.max(-.62, Math.min(.62, a * .55)); };
  S.t = t; S.op = mund(F, t); S.blink = blinzel(t, 9); S.kopf = 0; S.dreh = 0; S.flug = 0; S.dir = 1;
  if (da) {
    F.amb.intensity = 1.9; F.meer.beweg(t); for (const w of F.moewe.wantenVorn) w.visible = t < 8.2; F.moewe.position.y = Math.sin(t * 1.15) * .07; F.moewe.rotation.set(Math.sin(t * .9) * .012, 0, Math.sin(t * .75 + 1) * .010); F.moewe.updateMatrixWorld(); { const A = F.moewe.wimpel.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const u = A.getX(i) + .95; A.setZ(i, Math.sin(u * 3.2 - t * 6) * .13 * u); } A.needsUpdate = true; } F.moewe.rad.inner.rotation.z = Math.sin(t * .6) * .4; F.kulisse.wolken.forEach((w, i) => { w.position.x = (i ? 12 : -10) + t * (i ? .10 : -.07); });
    const hebt = t < 9.2, traegt = t < 6.4; for (const id in P) P[id].stelle(t, WEGE[id], id === 'b' ? { jubel: hebt } : id === 'a' ? { jubel: traegt } : id === 'kapt' ? { dir: 1, blick: Math.sin(t * .7) } : id === 'e' ? { dir: -1 } : { dir: t > 13 ? -1 : 1 });
    const q = P.b.G.position, u = P.a.G.position; F.last.position.set(hebt ? q.x : 5.75, hebt ? q.y + 2.62 + Math.abs(Math.sin(P.b.p.ph * TAU)) * .07 : D0, hebt ? q.z + .06 : -.35); F.kiste.position.set(traegt ? u.x : -2.15, traegt ? u.y + 2.52 + Math.abs(Math.sin(P.a.p.ph * TAU)) * .07 : D0, traegt ? u.z + .06 : -.75);
    // Krakeel kommt eingeschwebt. Der Faden gehört zum Papiertheater.
    const f = sat((t - 8.6) / 2.0), e = WEICH(f), z = [lerp(-3.4, 2.75, e), lerp(7.6, 2.75, e) + Math.sin(e * Math.PI) * -.5, lerp(3.4, 1.32, e)]; F.papa.G.position.set(...z); F.papa.G.visible = t > 8.6; S.flug = f < 1 ? 1 : 0; S.dreh = f < 1 ? .28 * (1 - f) : 0; S.dir = f < 1 ? 1 : t > 16.9 ? 1 : -1; S.kopf = t > 16.9 ? .32 * WEICH((t - 16.9) / .5) : 0; if (t > 16.4) F.amb.intensity = lerp(1.9, .9, WEICH((t - 16.4) / 2));
    for (const id in P) { P[id].G.position.y += F.moewe.position.y; dreh(P[id].G); } F.papa.G.position.y += F.moewe.position.y; for (const m of [F.last, F.kiste]) { m.position.y += F.moewe.position.y; dreh(m); } dreh(F.papa.G); F.papa.zeichne();
  } else {
    const L = F.lade.laterne, sw = Math.sin(t * 1.5) * .15 * (t < 30 ? 1 : .6); L.rotation.z = sw; const lx = .3 + Math.sin(sw) * 2.3, ly = 6.5 - Math.cos(sw) * 2.3, fl = 1 + .05 * Math.sin(t * 17) + .04 * Math.sin(t * 29.3), aus = 1 - .62 * WEICH((t - 46.8) / 1.8), ganz = t < 49.6 ? 1 : 1 - WEICH((t - 49.6) / .8); F.lamp.position.set(lx, ly + .5, 4.2); F.lamp.target.position.set(lx * .3, .6, -1.2); F.lamp.intensity = 15.5 * fl * aus * ganz; F.papa.G.visible = true; F.amb.intensity = lerp(.12, .50, aus) * ganz; F.mond.intensity = .55 * ganz; F.lade.schein.material.opacity = fl * aus; for (const [m, v] of F.lade.leuchtet) m.emissiveIntensity = v * (.04 + .96 * aus * ganz); F.spot.intensity = 0;
     for (const id in P) { const [x, z, dir] = RAUM[id], x1 = { kapt: -5.15, b: -3.35, a: -1.8, c: 3.25, d: 4.65, e: 6.05 }[id], schau = t < 36.2 ? dir : [1, -1, 1, -1, 1, -1][P[id].i]; P[id].stelle(t, [[0, x, 0, z], [37.6 + P[id].i * .09, x, 0, z], [38.7 + P[id].i * .09, x1, 0, z - .15], [70, x1, 0, z - .15]], { dir: t < 37.6 ? dir : schau, blick: Math.sin(t * 1.9 + P[id].i * 2) * (t > 36 ? 1.6 : .3), duck: t > 36.7 && t < 37.3 ? .5 : 0 }); dreh(P[id].G); }
    // Krakeel steckt kopfüber im Fass, taucht mit dem Zettel auf
    const h = WEICH((t - 25.2) / .9), wackel = Math.sin(t * 11) * .10 * (1 - h); F.papa.G.position.set(.25, lerp(1.02, 1.28, h), .32); S.dreh = lerp(Math.PI * .93 + wackel, 0, h); F.papa.G.position.y += (1 - h) * .72; S.flug = t < 25.2 ? .15 : t < 26.4 ? 1 : 0; S.dir = 1; S.kopf = t > 43.6 ? .14 * Math.sin((t - 43.6) * 1.4) : 0; dreh(F.papa.G); F.papa.zeichne();
    F.zettel.position.set(lerp(.62, 1.30, h), lerp(1.35, 1.84, h), .26); F.zettel.rotation.set(0, 0, .06 * Math.sin(t * 2.1) * (t < 31 ? 1 : .3)); F.zettel.scale.setScalar(.42); 
  }
}
