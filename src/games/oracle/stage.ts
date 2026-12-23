// The rock with the eye. First the crew stands on its deck in front of it, then the camera goes through the pupil, and inside another eye asks.
import * as THREE from 'three';
import './pictures.ts';
import { ell, form, reseed, rr, sat, sp, type G2, type Point, type Tones } from '../../stage/paintbox.js';
import { drawing, lambert, piece, textureOf, toColor, type Card } from '../../stage/cardboard.ts';
import { buildDeck, cotton, twin } from '../../stage/deck.ts';
import { Eye, GLOW, eye, eyeHole, rock } from '../../stage/eye.ts';
import { NIGHT } from '../../stage/harbor.ts';
import { isle } from '../../stage/isle.ts';
import { ease, easeMore } from '../../stage/path.ts';
import { buildOpenSea, buildSky, h1, spring } from '../../stage/reef.ts';
import { ShowStage, rows, type Kit, type Perch, type Place, type Pose } from '../../stage/show-stage.ts';
import type { Mood as Music } from '../../stage/sound.ts';

const cut = (g: G2, P: readonly (readonly number[])[], c: Tones, ink = 5) => form(g, sp(P as readonly Point[]), { c, ink, n: 14 });
const OUTSIDE = ['', 'rock', 'opens', 'sneak', 'offer', 'loot', 'story', 'laugh', 'dare', 'zoom', 'rolls'], SEA = -3.2, ROCK = { z: -44, s: 2.5 }, EYE_Y = SEA + 5.1 * ROCK.s, BACK = -21, HIGH = 5.3, MOST = 3;
const LAYERS: readonly Tones[] = [['#2c2140', '#1b1836', '#0e0c24'], ['#4a4468', '#2c2140', '#1b1836'], ['#3a4a6a', '#28386a', '#16264e'], ['#3a6a70', '#1f5a64', '#16324e'], ['#4a8c80', '#2f7a72', '#1c4a5c']];

/** One layer of the cave behind the pupil: paper with a torn hole, which shows the next layer */
const layer = (i: number) => (g: G2): void => { reseed(20 + i); g.fillStyle = LAYERS[i]![1]; const P: Point[] = [], n = 26; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, q = k % 2 ? rr(.9, 1) : rr(1.02, 1.16); P.push([Math.cos(a) * (560 - i * 6) * q, Math.sin(a) * (340 - i * 4) * q]); } form(g, sp([[-900, -520, 1], [900, -520, 1], [900, 520, 1], [-900, 520, 1]]), { c: LAYERS[i]!, ink: 0, n: 60 }); g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); for (const [x, y] of sp(P)) g.lineTo(x!, y!); g.fill(); g.restore(); g.strokeStyle = LAYERS[i]![0]; g.lineWidth = 9; g.beginPath(); for (const [x, y] of sp(P)) g.lineTo(x!, y!); g.closePath(); g.stroke(); };
const wall = (g: G2): void => { reseed(5); form(g, sp([[-900, -520, 1], [900, -520, 1], [900, 520, 1], [-900, 520, 1]]), { c: ['#4a8c80', '#2f7a72', '#1f5a64'], ink: 0, n: 60 }); for (let r = 0; r < 7; r++) { g.strokeStyle = r % 2 ? '#3f9a86' : '#1f5a64'; g.lineWidth = 10; g.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * Math.PI * 2, q = 1 + Math.sin(a * 7 + r * 2) * .03; g.lineTo(Math.cos(a) * (360 + r * 82) * q, Math.sin(a) * (235 + r * 58) * q); } g.stroke(); } eyeHole(g); };
const stones = (g: G2): void => { reseed(14); g.fillStyle = '#2c2140'; g.fillRect(0, 0, 1800, 700); for (let y = 0, k = 0; y < 700; y += 88, k++) for (let x = -(k % 2) * 90; x < 1800; x += 180) cut(g, [[x + 9, y + rr(6, 12), 1], [x + 171, y + rr(6, 12), 1], [x + 172, y + 80, 1], [x + rr(8, 14), y + 81, 1]], (k + Math.floor(x / 180)) % 3 ? ['#5a5478', '#4a4468', '#2c2140'] : ['#5a6a84', '#46587a', '#28386a'], 0); };
/** The round stone where somebody stands to answer */
const step = (g: G2): void => { form(g, ell(0, 0, 150, 150), { c: ['#8c96b0', '#6a6a88', '#4a4468'], ink: 8, n: 20 }); form(g, ell(0, 0, 118, 118), { c: ['#6a6a88', '#5a5478', '#4a4468'], ink: 5, n: 14 }); g.save(); g.scale(.36, .36); eye(g, 1); g.restore(); };
const shield = (g: G2): void => { form(g, ell(0, 0, 150, 150), { c: ['#fff5bc', '#ffd670', '#f6a54e'], ink: 0, n: 6 }); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 0, 124, 0, 7); g.fill(); };

export class OracleStage extends ShowStage {
  private out = new THREE.Group(); private inside = new THREE.Group(); private sea = buildOpenSea(NIGHT); private skyModel = buildSky(NIGHT); private rock = new THREE.Group(); private face = new Eye(); private eye = new Eye(); private island: THREE.Object3D; private spies: { m: THREE.Mesh; open: THREE.Texture; shut: THREE.Texture; k: number }[] = []; private marks: THREE.Mesh[]; private puffs: { m: THREE.Object3D; k: number }[]; private bolt: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; private guard: Card;
  private glow = new THREE.PointLight(toColor('#c6f0a4'), 0, 90, .6); private spot = new THREE.PointLight(toColor('#fff5d0'), 0, 14, 1.2); private open = 0; private seeX = 0; private seeY = 0; private wide = 1; private shown = new Map<string, number>(); private popped = new Map<string, number>(); private dark = 0;
  constructor(kit: Kit) {
    super(kit); const sc = this.scene, put = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number, into: THREE.Object3D = sc): T => { m.position.set(x, y, z); into.add(m); return m; }; sc.add(this.out, this.inside, this.glow, this.spot); sc.fog = new THREE.Fog(toColor('#28508a'), 60, 190); this.sunFrom.set(-10, 24, 20);
    put(this.sea, 0, SEA, 0, this.out); put(this.skyModel, 0, -1.5, 4, this.out); this.out.add(buildDeck().all); put(this.rock, 0, SEA, ROCK.z, this.out).scale.setScalar(ROCK.s); this.rock.add(piece(1000, 1000, 500, 940, rock, { d: 1.2, n: 4, k: 1.2 })); put(this.face, 0, 5.1, 0, this.rock); this.island = put(piece(1200, 620, 600, 600, isle, { d: .3, n: 2, k: 1 }), 0, SEA, -80, this.out); this.island.scale.setScalar(4.6);
    { const c = cotton(); this.puffs = Array.from({ length: 10 }, (_, k) => ({ m: put(twin(c), 0, 0, 0, this.out), k })); }

    // Behind the pupil
    LAYERS.forEach((_, i) => { const m = put(piece(1800, 1040, 900, 520, layer(i), { d: .3, n: 1, k: .8 }), 0, HIGH - .6 + i * .08, -1.5 - i * 3.4, this.inside); m.scale.setScalar(2.05 - i * .1); m.rotation.z = i * .5 % .3 - .1; }); put(piece(1800, 1040, 900, 520, wall, { d: .3, n: 1 }), 0, HIGH, BACK, this.inside).scale.setScalar(1.9); put(this.eye, 0, HIGH, BACK, this.inside).scale.setScalar(1.9);
    { const f = put(new THREE.Mesh(new THREE.PlaneGeometry(46, 30), lambert({ map: textureOf(drawing(1800, 700, stones, .8)) })), 0, 0, -6, this.inside); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; const p = put(new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), lambert({ map: textureOf(drawing(300, 300, g => { g.translate(150, 150); step(g); }, 1.4)) })), 0, .16, 2.6, this.inside); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; const s = put(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, .16, 40), lambert({ color: toColor('#4a4468') })), 0, .075, 2.6, this.inside); s.receiveShadow = true; }
    // Many small eyes in the walls. They blink, and they look at whoever has to answer.
    const small = (o: number, look: number) => textureOf(drawing(620, 420, g => { g.translate(310, 210); eye(g, o, look); }, .5)), closed = small(0, 0), looks = [small(.9, -1), small(.9, 1)], quad = new THREE.PlaneGeometry(6.2, 4.2);
    for (let k = 0; k < 16; k++) { const side = k % 2 ? 1 : -1, i = 1 + (k >> 1) % 4, m = put(new THREE.Mesh(quad, lambert({ map: closed, alphaTest: .5, emissive: 0xffffff, emissiveMap: closed, emissiveIntensity: .3 })), side * (10.6 - i * .75 + h1(k + 2) * 2.2), 1.6 + h1(k * 3 + 1) * 8.6, -1.3 - i * 3.4, this.inside); m.scale.setScalar(.13 + h1(k + 9) * .13); m.rotation.z = (h1(k + 5) - .5) * .7; this.spies.push({ m, open: looks[side > 0 ? 0 : 1]!, shut: closed, k }); }
    // A curse is a small eye on the hat.
    { const t = small(1, 0); this.marks = Array.from({ length: 30 }, () => { const m = put(new THREE.Mesh(quad, lambert({ map: t, alphaTest: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35 })), 0, 0, 0); m.visible = false; return m; }); }
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(20 * 3), 3)); const I: number[] = []; for (let i = 0; i < 9; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setIndex(I); this.bolt = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: toColor(GLOW[0]), side: THREE.DoubleSide, fog: false })); this.bolt.frustumCulled = false; this.bolt.visible = false; sc.add(this.bolt); }
    this.guard = put(piece(320, 320, 160, 160, shield, { d: .03, n: 1, glow: .9, cast: false }), 0, 0, 0); this.guard.visible = false;
  }
  private get out_(): boolean { return this.is(...OUTSIDE); }

  protected camera(beat: string): Pose {
    if (beat === '' || beat === 'rock') return { p: [0, 3.4, 17], b: [0, 8.4, ROCK.z], move: 0, push: .05, range: 60, focus: 46 }; if (beat === 'opens') return { p: [0, 4.6, 12], b: [0, EYE_Y - 1.4, ROCK.z], move: 5, push: .16, range: 60, focus: 46 }; if (beat === 'sneak') return { p: [0, 5.0, 17], b: [0, 6.4, -30], move: 1.6, push: .04, range: 60, focus: 40 }; if (beat === 'offer') return { p: [0, 5, 15], b: [0, 15.4, ROCK.z], move: 2, push: .06, range: 60, focus: 50 }; if (beat === 'loot') return { p: [0, 5.2, 17], b: [0, 5.4, -30], move: 1.2, push: .03, range: 60, focus: 40 };
    if (beat === 'story') { const x = this.actor(this.data.teller)?.at.x ?? 0; return { p: [x * .7, 3.4, 12.4], b: [x, 2.2, 1], move: 1.8, push: .1, range: 5 }; } if (beat === 'laugh') return { p: [0, 5.2, 17], b: [0, 5.4, -30], move: 1.4, range: 60, focus: 40 }; if (beat === 'dare') return { p: [0, EYE_Y - 2, -8], b: [0, EYE_Y, ROCK.z], move: 1.6, push: .1, range: 30 };
    // Slowly to the pupil, until it fills the picture
    if (beat === 'zoom') return { p: [0, EYE_Y, ROCK.z + 1.1], b: [0, EYE_Y, ROCK.z - 4], move: 7.4, push: 0, range: 40 }; if (beat === 'rolls') return { p: [0, 4.4, 15.5], b: [0, 4.4, ROCK.z], move: 0, push: .08, range: 80, focus: 60 };
    if (beat === 'out') return { p: [0, HIGH, BACK + 5], b: [0, HIGH, BACK], move: 4.2, push: .1, range: 20 }; if (beat === 'inside') return { p: [0, 5.2, 15.6], b: [0, 4.9, -10], move: 0, push: .05, range: 24, focus: 24 };
    const step = this.actor(this.data.step), victim = this.actor(this.data.victim); if (step && this.is('answer', 'right', 'wrong', 'choose')) return { p: [.2, 4.5, 13.6], b: [0, 4.5, -10], move: .9, push: .06, range: 24, focus: 14 }; if (victim && this.is('curse', 'hit', 'guard')) return { p: [victim.at.x * .3, 4.4, 12.6], b: [victim.at.x * .42, 3.9, -8], move: .7, push: .05, range: 24, focus: 14 };
    return { p: [0, 5.2, 15.2], b: [0, 4.9, -10], move: 1.2, push: .03, range: 24, focus: 24 };
  }
  protected place(i: number, n: number, id: string): Place {
    const size = n > 7 ? .84 : n > 5 ? .92 : 1; if (this.is('sneak')) { const q = rows(i, n, -7.5, 3.0, Math.min(9, n * 1.6), 1.2, 1.6); return { x: q.x + Math.max(0, Math.min(3.2, this.t)) * 3.2, z: q.z, turn: 1, size, speed: 4, lean: .12 }; } if (this.out_) { const q = rows(i, n, 0, 2.6, 15, 1.3, 2.1), told = this.data.teller === id && this.is('story'); return { ...q, z: told ? 5 : q.z, turn: q.x > 0 ? -1 : 1, size, cheer: this.is('laugh') && Math.sin(this.w * 5 + i * 2) > .2 }; }
    // Two groups, so that nobody stands in front of the eye. In the middle is the place for the answer.
    if (this.data.step === id) return { x: 0, y: .16, z: 2.7, turn: 1, size: 1.04, cheer: this.is('right') }; const side = i % 2 ? 1 : -1, k = i >> 1, deep = n > 6 ? k % 2 : 0, x = side * (n > 6 ? 2.9 + k * 1.14 : 3.3 + k * 1.9), hit = this.data.victim === id && this.is('hit') ? sat(1 - this.t / 1.2) : 0; return { x, z: 1.4 - deep * 1.5, turn: -side, size, lean: hit * Math.sin(this.w * 40) * .16, cheer: this.is('gold') && Math.sin(this.w * 5 + i * 2) > .2 };
  }
  protected perch(): Perch { if (this.is('zoom', 'dare', 'out')) return { at: [-30, 8, 0], gone: this.t > 1 }; if (this.is('story')) return { at: [(this.actor(this.data.teller)?.at.x ?? 0) + 2.6, 2.7, .4], turn: -1, fly: true, size: 1.1 }; if (this.out_) return { at: [4.6, 5.0, .6], turn: -1, size: 1.35, fly: true }; return { at: [this.is('gold') ? -3.4 : -8.6, this.is('gold') ? 5 : .2, 1.2], turn: 1, size: 1.35, fly: this.is('gold') }; }
  protected override light(): number { return (this.is('zoom') ? 1 - ease((this.t - 6.1) / 1) : this.is('inside') ? ease(this.t / 1.4) : this.is('out') ? 1 - ease((this.t - 3.4) / .9) : this.is('rolls') ? ease(this.t / .8) : 1) * (1 - this.dark * .45); }
  protected music(): Music { return { speed: this.is('buzz', 'answer', 'choose') ? 15 + (1 - (this.left ?? 1)) * 5 : 10, race: this.is('buzz', 'answer'), ending: -1, storm: 0, film: !this.is('buzz', 'answer'), scene: this.is('ask', 'reveal', 'offer', 'zoom', 'inside') ? 'quiet' : undefined, wood: this.out_ ? .2 : 0 }; }

  protected play(dt: number): void {
    const w = this.w, t = this.t, S = this.sound, soft = (k: number) => 1 - Math.exp(-dt * k), c = this.cam.position, out = this.out_, talks = this.speaks('oracle'); this.out.visible = out; this.inside.visible = !out;
    this.sky.copy(toColor(out ? '#16264e' : '#0e0c24')); const flicker = 1 + Math.sin(w * 11) * .07 + Math.sin(w * 27) * .05;
    // The lids go down while the time runs, and a word moves them too.
    const left = this.left, mouth = talks ? this.voice.mouth : 0, blink = (w % 6.1) > 5.95 ? .1 : 1, goal = this.is('', 'rock') ? 0 : this.is('opens') ? ease((t - .1) / 1.7) : this.is('rolls') ? 0 : this.is('end') && t < 0 ? 1 : left !== null && this.is('buzz', 'answer', 'choose') ? .1 + .9 * left : this.is('laugh') ? .55 + Math.sin(w * 16) * .12 : this.is('sneak') ? (t < 3 ? .55 : .8) : this.is('wrong', 'dare') ? .62 : 1; this.open += (goal * (left === null && goal === 1 ? blink : 1) - this.open) * soft(goal === 0 ? 40 : 14);
    const at = this.is('curse', 'hit', 'guard') ? this.actor(this.data.victim) : this.is('story') ? this.actor(this.data.teller) : this.actor(this.data.step), roam = this.is('sneak') ? Math.min(.75, -.8 + t * .5) : Math.sin(w * .5) * .35 + Math.sin(w * 1.3) * .15; this.seeX += ((at ? Math.max(-1, Math.min(1, at.at.x / 7)) : this.is('zoom', 'out') ? 0 : roam) - this.seeX) * soft(7); this.seeY += ((at ? -.7 : this.is('zoom', 'out') ? 0 : -.25) - this.seeY) * soft(7); this.wide += ((this.is('zoom') ? 1 + ease(t / 6) * 1.1 : .85 + mouth * .8 + (this.is('dare', 'wrong') ? -.3 : 0)) - this.wide) * soft(18);
    (out ? this.face : this.eye).set(sat(this.open + mouth * .12 * (this.open > .3 ? 1 : 0)), this.seeX, this.seeY, this.wide);
    this.glow.color.copy(toColor(this.is('dare') ? '#f6a54e' : '#c6f0a4')); this.glow.intensity = (out ? 30 : 15) * (.25 + this.open * .9) * flicker; this.glow.position.set(0, out ? EYE_Y : HIGH, out ? ROCK.z + 8 : BACK + 7);
    if (out) { this.amb.color.set('#9cb4d8'); this.amb.groundColor.set('#3a3a70'); this.sun.color.set('#e0ecc8'); } else { this.amb.color.set('#a8d8bc'); this.amb.groundColor.set('#2c2a5c'); this.sun.color.set('#e0f6c4'); } const tells = this.is('story'); this.dark += ((tells ? 1 : 0) - this.dark) * soft(3); this.amb.intensity = (out ? 1.55 : 1.35 + (left !== null ? left * .3 : .3)) - this.dark * 1.1; this.sun.intensity = (out ? 1.5 : 1.7) * (1 - this.dark * .85) * (.9 + flicker * .1); { const a = this.actor(this.data.teller); this.spot.intensity = this.dark * 46; if (a) this.spot.position.set(a.at.x, 6.4, a.at.z + 3.2); }

    if (out) {
      this.sea.move(w, Math.max(c.z, 4)); this.sea.position.x = c.x * .5; this.skyModel.position.x = c.x * .9; this.skyModel.position.z = Math.min(4, c.z - 12); this.skyModel.position.y += ((this.is('offer') ? 5.5 : -1.5) - this.skyModel.position.y) * soft(2); this.skyModel.scale.y += ((this.is('offer') ? 1.3 : this.is('opens') ? 1.12 : 1) - this.skyModel.scale.y) * soft(2); const roll = this.is('rolls') ? easeMore((t - .5) / 3.6) : 0; this.rock.position.x = roll * 42; this.rock.rotation.z = -roll * .5 + (roll > 0 && roll < 1 ? Math.sin(w * 30) * .006 : 0); this.rock.position.y = SEA - roll * 3 + (this.is('opens') && t < 1.6 ? Math.sin(w * 44) * .05 : 0); this.island.visible = this.is('rolls');
      for (const { m, k } of this.puffs) { const u = ((w * .035 + k / 10) % 1), side = k % 2 ? 1 : -1; m.position.set(side * (6 + h1(k) * 17 + u * 3), SEA + 1.2 + h1(k + 4) * 2, ROCK.z + 3 + h1(k + 8) * 14); m.scale.setScalar(1.6 + Math.sin(u * Math.PI) * 1.5); m.visible = !this.is('zoom') || t < 2; }
      if (this.is('opens') && this.once(.02)) { S.creak(1, .45); S.thunder(); this.shake(.8); } if (this.is('dare') && this.once(.02)) { S.thunder(); this.shake(1.2); } if (this.is('zoom') && this.once(3.4)) S.whoosh(); if (this.is('rolls') && this.once(.5)) { S.creak(1, .4); S.crash(.6); S.thunder(); this.shake(1); } if (this.is('loot') && this.once(.1)) S.whoosh();
    } else {
      this.skyModel.position.z = -400; for (const q of this.spies) { const shut = ((w * .21 + h1(q.k) * 9) % 1) > .93 || (left !== null && left < h1(q.k + 30) * .5), map = shut ? q.shut : q.open, M = q.m.material as THREE.MeshLambertMaterial; if (M.map !== map) { M.map = map; M.emissiveMap = map; } }
      if (this.is('answer') && this.once(.02)) { S.pop(); S.tom(1); this.jump(this.data.step); } if (this.is('right') && this.once(.05)) S.win(); if (this.is('wrong') && this.once(.05)) { S.creak(1, .5); S.tom(.8); } if (this.is('guard') && this.once(.02)) { S.pop(); S.coin(3); } if (this.is('hit') && this.once(.02)) { S.splash(.5); this.shake(.9); } if (this.is('curse') && this.once(.12)) S.thunder(); if (this.is('inside') && this.once(.2)) S.whoosh(); if (this.is('out') && this.once(2)) S.whoosh();
    }
    this.poseBolt(t); this.poseMarks();
  }
  /** The curse jumps from the pupil to the head. */
  private poseBolt(t: number): void {
    const a = this.actor(this.data.victim), on = !!a && ((this.is('curse') && t > .12) || (this.is('hit', 'guard') && t < .3)); this.bolt.visible = on; const g = this.is('guard') && t < 1.5 ? spring(sat(t / .35)) * (1 - ease((t - 1) / .5)) : 0; this.guard.visible = g > .01 && !!a; if (a) { this.guard.position.set(a.at.x, a.at.y + 1.5, a.at.z + .5); this.guard.scale.setScalar(Math.max(.01, g * 1.25)); } if (!on) return;
    const P = this.bolt.geometry.attributes.position as THREE.BufferAttribute, n = 9, grow = this.is('curse') ? ease((t - .12) / .3) : 1, seed = Math.floor(this.w * 16), x0 = this.seeX * 2.1, y0 = HIGH + this.seeY * .6, z0 = BACK + 1, x1 = a!.at.x, y1 = a!.at.y + 2.5 * a!.pirate.G.scale.y, z1 = a!.at.z + .4; for (let i = 0; i <= n; i++) { const k = i / n * grow, off = i && i < n ? (h1(seed * 13 + i) - .5) * 1.9 : 0, thick = .1 + .24 * Math.sin((i / n) * Math.PI); P.setXYZ(i * 2, x0 + (x1 - x0) * k + off - thick, y0 + (y1 - y0) * k + off * .5, z0 + (z1 - z0) * k); P.setXYZ(i * 2 + 1, x0 + (x1 - x0) * k + off + thick, y0 + (y1 - y0) * k + off * .5 + thick * .5, z0 + (z1 - z0) * k); } P.needsUpdate = true;
  }
  private poseMarks(): void {
    const C = (this.data.curses ?? {}) as Record<string, number>; let i = 0; for (const a of this.actors.values()) {
      const n = Math.min(MOST, C[a.id] ?? 0), was = this.shown.get(a.id) ?? 0; if (n > was) { this.shown.set(a.id, n); this.popped.set(a.id, this.is('hit') ? this.w : -9); } const G = a.pirate.G; if (!G.visible) continue;
      for (let k = 0; k < n && i < this.marks.length; k++) { const m = this.marks[i++]!, u = k === n - 1 ? sat((this.w - (this.popped.get(a.id) ?? -9)) / .5) : 1, s = G.scale.y; m.visible = true; OFF.set((k - (n - 1) / 2) * .62 * s, (2.55 + Math.abs(k - (n - 1) / 2) * -.05) * s, .34 * s).applyEuler(G.rotation); m.position.copy(G.position).add(OFF); m.rotation.copy(G.rotation); m.scale.setScalar(.105 * s * spring(u) + .0001); }
    } for (; i < this.marks.length; i++) this.marks[i]!.visible = false;
  }
}
const OFF = new THREE.Vector3();
