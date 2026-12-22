// ================================================================ The film: scene 9, the turn. Each shot is a function of time.
const DURATION = 50.5, ease = k => { k = sat(k); return k * k * (3 - 2 * k); }, easeMore = k => { k = sat(k); return k * k * k * (k * (k * 6 - 15) + 10); };
const LINES = [                                            // [start, voice track, text]
  [10.9, 'k1', 'Alles an Bord? Proviant? Seile? Rum?'], [15.0, 'k2', 'Moment mal. Da fehlt doch was.'], [26.6, 'k3', 'Leer! Aber da steckt ein Zettel.'], [30.2, 'k4', 'Für Eisenzahn: Sie segeln zum Orakel-Felsen.'], [36.6, 'k5', 'Ein Verräter! Unter uns!'], [44.0, 'k6', 'Keiner verlässt das Schiff. Ich behalte euch im Auge.']
];
const V3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], around = (az, r, y) => [Math.sin(az) * r, y, Math.cos(az) * r];
// camera(k) gets 0..1 and returns position, look-at point, roll and focal length
const SHOTS = [
  { n: 'Totale', t0: 0, t1: 8.2, place: 'ship', camera: k => { const e = ease(k), p = around(lerp(.86, .16, e), lerp(26, 17.5, e), lerp(7.2, 4.6, e)); return { p, b: V3([.6, 4.6, 0], [1.0, 4.0, 0], e), r: 0, f: 38 }; } },
  { n: 'Fahrt über das Deck', t0: 8.2, t1: 14.6, place: 'ship', camera: k => { const e = ease(k); return { p: V3([-3.4, 4.5, 7.6], [1.5, 4.0, 6.7], e), b: V3([-.6, 3.3, 0], [2.3, 3.25, .4], e), r: 0, f: 40 }; } },
  { n: 'Nahaufnahme', t0: 14.6, t1: 18.4, place: 'ship', camera: k => { const e = ease(k); return { p: V3([4.4, 3.75, 4.9], [3.6, 3.62, 4.1], e), b: [2.75, 3.38, 1.15], r: 0, f: 34 }; } },
  { n: 'Kopfüber', t0: 18.4, t1: 30.0, place: 'hold', camera: k => { const t = k * 11.6, d = easeMore((t - .5) / 7.2); return { p: V3([.25, 2.95, 13.2], [.35, 2.15, 8.7], ease(t / 11.2)), b: V3([.25, 2.95, 0], [.35, 1.75, 0], ease(t / 11.2)), r: Math.PI * (1 - d), f: 36 }; } },
  { n: 'Zoom auf den Zettel', t0: 30.0, t1: 36.2, place: 'hold', camera: k => { const e = ease(k * 1.06); return { p: V3([1.0, 2.15, 5.7], [1.27, 1.95, 3.45], e), b: V3([.85, 1.95, .6], [1.32, 1.92, .9], e), r: lerp(0, -.05, e), f: 34 }; } },
  { n: 'An der Crew entlang', t0: 36.2, t1: 43.6, place: 'hold', camera: k => { const e = ease(k); return { p: [lerp(-5.6, 5.4, e), 2.05, 5.7], b: [lerp(-4.6, 4.6, e), 1.75, 0], r: 0, f: 34 }; } },
  { n: 'Es wird dunkel', t0: 43.6, t1: DURATION, place: 'hold', camera: k => { const e = ease(k); return { p: V3([-1.9, 3.4, 9.8], [-.4, 2.35, 6.4], e), b: V3([0, 2.1, 0], [.25, 1.85, .2], e), r: 0, f: 36 }; } }
];
const shotAt = t => SHOTS.find(e => t < e.t1) || SHOTS[SHOTS.length - 1];
// ---------------------------------------------------------------- Paths of the figures on deck
const D0 = 1.95, PATHS = {
  captain: [[0, -4.2, 3.45, .35], [60, -4.2, 3.45, .35]], b: [[0, -2.3, D0, 1.0], [7.6, 5.0, D0, .9], [9.2, 5.0, D0, -.5], [16, -1.2, D0, -.6], [60, -1.2, D0, -.6]], a: [[0, 5.6, D0, -.3], [6.2, -1.9, D0, -.2], [8.6, -1.9, D0, .9], [13.8, 1.05, D0, .8], [60, 1.05, D0, .8]],
  c: [[0, .4, D0, .2], [3.2, 2.2, D0, .1], [9.4, 2.2, D0, .1], [13.2, 4.75, D0, .3], [60, 4.75, D0, .3]], d: [[0, 4.2, D0, 1.1], [5.2, -.6, D0, 1.15], [8.4, -.6, D0, 1.15], [14.2, .1, D0, .2], [60, .1, D0, .2]], e: [[0, -1.2, D0, -1.0], [9, 3.4, D0, -.9], [60, 3.4, D0, -.9]]
};
const HOLD_SPOTS = { captain: [-4.7, -.2, 1], b: [-3.15, .35, 1], a: [-1.55, -.35, 1], c: [3.05, -.35, -1], d: [4.4, .3, -1], e: [5.65, -.35, -1] };
function buildFilm() {
  const F = { scene: new THREE.Scene(), P: {}, envelopes: {} }, sc = F.scene, p = PALETTES[1].evening; F.pal = p; F.ship = new THREE.Group(); F.room = new THREE.Group(); sc.add(F.ship, F.room); F.gull = buildShip(); F.sea = buildSea(p); F.backdrop = buildBackdrop(p); F.ship.add(F.gull, F.sea, F.backdrop); F.hold = buildHold(); F.room.add(F.hold);
  // In the foreground: palm leaves that the camera passes
  { R = rng(9); const v = new THREE.Group(); for (const [x, y, z, l, h] of [[10.2, -2.9, 14.2, -80, 620], [18.6, -2.2, 9.2, 60, 560]]) { const m = piece(900, 900, 450, 880, g => paperPalm(g, 0, 0, h, l), { d: .1, k: .7 }); m.position.set(x, y, z); m.rotation.y = .7; v.add(m); } F.ship.add(v); }
  ['captain', 'a', 'b', 'c', 'd', 'e'].forEach((id, i) => { F.P[id] = new Pirate(id, i); sc.add(F.P[id].G); }); F.parrot = new Parrot(); sc.add(F.parrot.G);
  F.load = piece(110, 120, 55, 110, g => { R = rng(3); barrel(g, 0, 0, 62, 80); }, { d: .16, n: 4 }); F.crate = piece(130, 110, 65, 100, g => { R = rng(8); crate(g, -42, 0, 84, 72); }, { d: .24, n: 4 }); sc.add(F.load, F.crate); F.note = buildNote(); sc.add(F.note);
  // Light: evening sun outside, lantern in the hold
  F.amb = new THREE.HemisphereLight(0xffe2c4, 0x7c5a8a, 1.9); F.sun = new THREE.DirectionalLight(0xffc890, 2.7); F.sun.position.set(-9, 17, 15); F.sun.castShadow = true; Object.assign(F.sun.shadow.camera, { left: -14, right: 14, top: 15, bottom: -8, near: 1, far: 60 }); F.sun.shadow.mapSize.set(2048, 2048); F.sun.shadow.bias = -.0006; F.sun.shadow.normalBias = .03; F.sun.shadow.radius = 5; sc.add(F.amb, F.sun, F.sun.target);
  F.lamp = new THREE.SpotLight(0xffb870, 40, 40, 1.35, .7, .75); F.lamp.castShadow = true; F.lamp.shadow.mapSize.set(1536, 1536); F.lamp.shadow.bias = -.0008; F.lamp.shadow.normalBias = .03; F.lamp.shadow.radius = 6; Object.assign(F.lamp.shadow.camera, { near: .5, far: 24 }); sc.add(F.lamp, F.lamp.target); F.moon = new THREE.DirectionalLight(0x6f9ad8, .55); F.moon.position.set(-6, 9, 10); sc.add(F.moon);
  F.spot = new THREE.SpotLight(0xffe0a8, 0, 30, .30, .35, 1.4); F.spot.position.set(.4, 9, 4.5); F.spot.target.position.set(.3, 1.3, .4); sc.add(F.spot, F.spot.target); return F;
}
const mouthOpen = (F, t) => { for (const [a, k] of LINES) { const s = F.envelopes[k]; if (t >= a && s && t < a + s.length / 30) return sat(s[Math.floor((t - a) * 30)] * 3.4); if (!s && t >= a && t < a + 2.2) return .5 + .5 * Math.sin(t * 19); } return 0; };
/** Sets the whole world to time t */
function pose(F, t, look = [0, 0]) {
  const E = shotAt(t), k = (t - E.t0) / (E.t1 - E.t0), onShip = E.place === 'ship', P = F.P, S = F.parrot.s; F.ship.visible = onShip; F.room.visible = !onShip; F.sun.visible = onShip; F.lamp.visible = F.moon.visible = F.spot.visible = !onShip; F.load.visible = F.crate.visible = onShip; F.note.visible = !onShip && t > 25.4;
  const K = E.camera(k), cam = F.cam, az = look[0], el = look[1], b = K.b, d = [K.p[0] - b[0], K.p[1] - b[1], K.p[2] - b[2]], c = Math.cos(az), s = Math.sin(az), r = Math.hypot(...d); cam.fov = K.f * (cam.aspect < 1.25 ? 1.36 : 1); cam.position.set(b[0] + d[0] * c + d[2] * s, Math.max(onShip ? 1.0 : .6, b[1] + d[1] + Math.sin(el) * r), b[2] - d[0] * s + d[2] * c); cam.up.set(0, 1, 0); cam.lookAt(...b); cam.rotateZ(K.r); cam.updateProjectionMatrix(); F.focus = cam.position.distanceTo(new THREE.Vector3(...b));
  const turn = G => { const a = Math.atan2(cam.position.x - G.position.x, cam.position.z - G.position.z); G.rotation.y = Math.max(-.62, Math.min(.62, a * .55)); };
  S.t = t; S.op = mouthOpen(F, t); S.blink = blinkAt(t, 9); S.head = 0; S.turn = 0; S.flight = 0; S.dir = 1;
  if (onShip) {
    F.amb.intensity = 1.9; F.sea.move(t); for (const w of F.gull.frontShrouds) w.visible = t < 8.2; F.gull.position.y = Math.sin(t * 1.15) * .07; F.gull.rotation.set(Math.sin(t * .9) * .012, 0, Math.sin(t * .75 + 1) * .010); F.gull.updateMatrixWorld(); { const A = F.gull.pennant.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const u = A.getX(i) + .95; A.setZ(i, Math.sin(u * 3.2 - t * 6) * .13 * u); } A.needsUpdate = true; } F.gull.wheel.inner.rotation.z = Math.sin(t * .6) * .4; F.backdrop.clouds.forEach((w, i) => { w.position.x = (i ? 12 : -10) + t * (i ? .10 : -.07); });
    const lifting = t < 9.2, carrying = t < 6.4; for (const id in P) P[id].pose(t, PATHS[id], id === 'b' ? { cheer: lifting } : id === 'a' ? { cheer: carrying } : id === 'captain' ? { dir: 1, look: Math.sin(t * .7) } : id === 'e' ? { dir: -1 } : { dir: t > 13 ? -1 : 1 });
    const q = P.b.G.position, u = P.a.G.position; F.load.position.set(lifting ? q.x : 5.75, lifting ? q.y + 2.62 + Math.abs(Math.sin(P.b.p.ph * TAU)) * .07 : D0, lifting ? q.z + .06 : -.35); F.crate.position.set(carrying ? u.x : -2.15, carrying ? u.y + 2.52 + Math.abs(Math.sin(P.a.p.ph * TAU)) * .07 : D0, carrying ? u.z + .06 : -.75);
    // Krakeel floats in. The thread is part of the paper theatre.
    const f = sat((t - 8.6) / 2.0), e = ease(f), z = [lerp(-3.4, 2.75, e), lerp(7.6, 2.75, e) + Math.sin(e * Math.PI) * -.5, lerp(3.4, 1.32, e)]; F.parrot.G.position.set(...z); F.parrot.G.visible = t > 8.6; S.flight = f < 1 ? 1 : 0; S.turn = f < 1 ? .28 * (1 - f) : 0; S.dir = f < 1 ? 1 : t > 16.9 ? 1 : -1; S.head = t > 16.9 ? .32 * ease((t - 16.9) / .5) : 0; if (t > 16.4) F.amb.intensity = lerp(1.9, .9, ease((t - 16.4) / 2));
    for (const id in P) { P[id].G.position.y += F.gull.position.y; turn(P[id].G); } F.parrot.G.position.y += F.gull.position.y; for (const m of [F.load, F.crate]) { m.position.y += F.gull.position.y; turn(m); } turn(F.parrot.G); F.parrot.redraw();
  } else {
    const L = F.hold.lantern, sw = Math.sin(t * 1.5) * .15 * (t < 30 ? 1 : .6); L.rotation.z = sw; const lx = .3 + Math.sin(sw) * 2.3, ly = 6.5 - Math.cos(sw) * 2.3, fl = 1 + .05 * Math.sin(t * 17) + .04 * Math.sin(t * 29.3), dimmed = 1 - .62 * ease((t - 46.8) / 1.8), whole = t < 49.6 ? 1 : 1 - ease((t - 49.6) / .8); F.lamp.position.set(lx, ly + .5, 4.2); F.lamp.target.position.set(lx * .3, .6, -1.2); F.lamp.intensity = 15.5 * fl * dimmed * whole; F.parrot.G.visible = true; F.amb.intensity = lerp(.12, .50, dimmed) * whole; F.moon.intensity = .55 * whole; F.hold.glow.material.opacity = fl * dimmed; for (const [m, v] of F.hold.glowing) m.emissiveIntensity = v * (.04 + .96 * dimmed * whole); F.spot.intensity = 0;
     for (const id in P) { const [x, z, dir] = HOLD_SPOTS[id], x1 = { captain: -5.15, b: -3.35, a: -1.8, c: 3.25, d: 4.65, e: 6.05 }[id], facing = t < 36.2 ? dir : [1, -1, 1, -1, 1, -1][P[id].i]; P[id].pose(t, [[0, x, 0, z], [37.6 + P[id].i * .09, x, 0, z], [38.7 + P[id].i * .09, x1, 0, z - .15], [70, x1, 0, z - .15]], { dir: t < 37.6 ? dir : facing, look: Math.sin(t * 1.9 + P[id].i * 2) * (t > 36 ? 1.6 : .3), duck: t > 36.7 && t < 37.3 ? .5 : 0 }); turn(P[id].G); }
    // Krakeel is upside down in the barrel and comes up with the note
    const h = ease((t - 25.2) / .9), wobble = Math.sin(t * 11) * .10 * (1 - h); F.parrot.G.position.set(.25, lerp(1.02, 1.28, h), .32); S.turn = lerp(Math.PI * .93 + wobble, 0, h); F.parrot.G.position.y += (1 - h) * .72; S.flight = t < 25.2 ? .15 : t < 26.4 ? 1 : 0; S.dir = 1; S.head = t > 43.6 ? .14 * Math.sin((t - 43.6) * 1.4) : 0; turn(F.parrot.G); F.parrot.redraw();
    F.note.position.set(lerp(.62, 1.30, h), lerp(1.35, 1.84, h), .26); F.note.rotation.set(0, 0, .06 * Math.sin(t * 2.1) * (t < 31 ? 1 : .3)); F.note.scale.setScalar(.42); 
  }
}
