// What the TV shows: the paper theatre in 3D. A computer without 3D graphics gets the flat picture.
import type * as THREE from 'three';
import type { Machine, Phase, PlayerInfo, Speed } from '../shared/protocol.ts';
import { HarborStage } from '../games/harbor/stage.ts';
import { CLOSED, CUES, CURTAIN, OPENS, OPEN_AFTER } from '../games/harbor/timing.ts';
import { ALONE, THROUGH } from '../games/reef-slalom/timing.ts';
import { COMMANDS } from '../games/shipyard/lines.ts';
import type { YardState } from '../games/shipyard/rules.ts';
import { LAUNCH } from '../games/shipyard/timing.ts';
import { HIGH, type Drawing } from '../shared/drawing.ts';
import { ReefStage, type ReefView } from '../games/reef-slalom/stage.ts';
import { FIRST_CALL } from '../games/reef-slalom/timing.ts';
import { LINES, newVoice, type Voice } from '../games/lines.ts';
import { Figure, Parrot, openPaintbox } from '../stage/cardboard.ts';
import { Cast } from '../stage/cast.ts';
import { paintPart } from '../stage/drawing.ts';
import { Renderer, cover, type Shot } from '../stage/renderer.ts';
import type { Sound } from '../stage/sound.ts';
import type { GameId, Reaction, Who } from '../shared/show.ts';
import { Curtain } from './curtain.ts';
import { startHelper } from './helper.ts';
import { machine } from './meter.ts';
import { Scene } from './scene.ts';
import { stageOf } from './stages.ts';
import type { ShowStage } from '../stage/show-stage.ts';
import { CLOSES } from '../shared/show.ts';
import { sat } from '../stage/paintbox.js';
import { ease } from '../stage/path.ts';

/** So far the camera looks up between two places, in radians, and so much it climbs */
const LOOKS_UP = .92, CLIMBS = 3;

const inHarbor = (p: Phase): boolean => p === 'tavern' || p === 'intro' || p === 'yard';

export interface Picture {
  /** Draws one picture. dt: real seconds since the last one */
  draw(v: ReefView, dt: number): void;
  resize(): void;
  /** What Krakeel says now */
  readonly caption: string;
  /** Where he is, from 0 (left) to 1 (right) */
  readonly speakerX: number;
  /** Lines of the picture in real pixels */
  readonly lines: number;
  /** Milliseconds of code for the last picture */
  readonly times: { stage: number; draw: number };
  /** What the graphics card did since the last call */
  readonly card: Pick<Speed, 'quality' | 'gpu' | 'atMost' | 'calls' | 'triangles'>;
  /** The number of the show whose stage stands */
  readonly staged: number;
  /** A place for each head, from 0 to 1. The papers of a show hang above them. */
  heads(): { id: string; x: number; y: number }[];
  /** The answer is the figure that it was for. */
  react(id: string, what: Reaction): Who | null;
  /** The own cry of this player, just recorded. Everybody hears it once. */
  cry(id: string): void;
  /** What this computer is, as soon as everything is ready */
  readonly machine: Machine | null;
}

interface Stage { readonly scene: THREE.Scene; readonly speakerX: number; update(v: ReefView, dt: number): Shot; heads(): { id: string; x: number; y: number }[] }

/** All stages share the figures, the voices and the graphics card: the harbour for the start of the evening, the reef, and one for each show. */
class Theatre implements Picture {
  private renderer: Renderer; private harbor: HarborStage | null = null; private reef: ReefStage | null = null; private shows = new Map<string, ShowStage>(); private last: Stage | null = null; private ready = new Set<object>(); private voice: Voice; private cast = new Cast(); private bird: Parrot; private clock = 0; private curtain: Curtain; private opens = false; readonly times = { stage: 0, draw: 0 }; machine: Machine | null = null;
  /** From the first picture on, nothing closes any more: the camera looks up into the sky, and it comes down again at the next place. Clouds of paper are only there when the page opens in the middle of the evening. */
  private film = false;
  /** Two chapters on one stage: the next one goes on in the same picture. */
  private joined = false;
  /** How far the picture is covered, the show in the picture, and what the picture showed last */
  private level = 0; private grey = false; private shown = 0; private old: ReefView | null = null; staged = 0;
  constructor(view: HTMLCanvasElement, private sound: Sound, first: ReefView) {
    const start = performance.now(), { phase } = first; startHelper(); openPaintbox(); this.curtain = new Curtain(); const { gl } = this.renderer = new Renderer(view); this.voice = newVoice(sound); this.bird = new Parrot(1.1);
    if (inHarbor(phase)) this.buildHarbor(); else if (phase === 'show' && first.show) { this.shown = first.shows; this.buildShow(first.show.game); } else this.buildReef(); const stage = this.harbor ?? this.reef ?? this.stageFor(first)!; this.renderer.resize(); const painted = performance.now();
    void this.warm(stage).then(() => { this.machine = machine(gl.getContext() as WebGL2RenderingContext, painted - start, performance.now() - painted); if (!this.reef) setTimeout(() => void this.warm(this.buildReef()), 900); });   // The guests see the tavern first. The reef gets ready while they choose their clothes.
  }
  private buildHarbor(): HarborStage { return this.harbor ??= new HarborStage(this.renderer.camera, this.sound, this.voice, this.cast, this.bird); }
  private buildReef(): ReefStage { return this.reef ??= new ReefStage(this.renderer.camera, this.sound, this.voice, this.cast, this.bird); }
  private buildShow(game: GameId): ShowStage { const { key, make } = stageOf(game); let s = this.shows.get(key); if (!s) this.shows.set(key, s = make({ camera: this.renderer.camera, sound: this.sound, voice: this.voice, cast: this.cast, parrot: this.bird })); return s; }
  private warm(s: { scene: THREE.Scene }): Promise<void> { return this.renderer.warmUp(s.scene).catch(e => console.warn('The shaders are not ready yet.', e)).then(() => { this.ready.add(s); }); }
  private stageFor(v: ReefView): Stage | ShowStage | null { return v.phase === 'show' ? v.show && (this.shows.get(stageOf(v.show.game).key) ?? null) : inHarbor(v.phase) ? this.harbor : this.reef; }
  /** Throws away the stages that nobody needs any more. Nobody sees it, because the clouds are closed. */
  private clean(v: ReefView): void {
    const stay = v.phase === 'show' && v.show ? [v.show.game, v.show.next, 'chart' as const, 'flight' as const].flatMap(g => g ? [stageOf(g).key] : []) : [];   // The chart and the flight come again and again.
    for (const [key, s] of this.shows) if (!stay.includes(key)) { this.ready.delete(s); this.shows.delete(key); s.dispose(); }
    if (this.harbor && !inHarbor(v.phase)) { this.ready.delete(this.harbor); this.harbor.dispose(); this.harbor = null; }
  }
  /** Before a show the clouds close, whatever the picture shows. Then its stage gets ready, and the server begins with it. */
  private toShow(v: ReefView, dt: number): boolean {
    if (this.shown === v.shows) return true; const old = this.old?.phase === 'show' ? this.old.show : null; if (old && old.closes === null && stageOf(old.game).key === stageOf(v.show!.game).key) { this.shown = v.shows; this.joined = true; return true; }   // Two chapters on one stage go into each other.
    this.level = Math.min(1, this.level + dt / CLOSES); if (this.level < 1) return false;
    this.shown = v.shows; this.joined = false; this.voice.clear(); const s = this.buildShow(v.show!.game); if (!this.ready.has(s)) void this.warm(s); this.clean(v); return true;
  }
  /** While the players look at their phones, the chart and the stage for the next show get ready, one after the other. */
  private ahead(v: ReefView): void { const s = v.show!, n = ([v.charts ? 'chart' : 'flight', s.next] as const).find(g => g && !this.shows.has(stageOf(g).key)); if (!n || !s.time || v.clock - s.time.from < 1.5 || this.clock - this.builtAt < 1.5) return; this.builtAt = this.clock; void this.warm(this.buildShow(n)); }
  private builtAt = -9;
  /** The clouds between two places */
  private clouds(v: ReefView, there: boolean, dt: number): number {
    if (v.phase === 'show') { if (!there) return 1; this.opens = true; return v.show!.closes !== null ? Math.max(this.level, sat((v.clock - v.show!.closes) / CLOSES)) : this.joined ? 0 : 1 - sat((v.clock - OPEN_AFTER) / OPENS); }
    const y = v.phase === 'yard' ? v.yard : null, closes = v.phase === 'intro' ? v.clock - CURTAIN : y?.step === 'leave' ? v.clock - y.at : y?.step === 'launch' ? v.clock - y.at - LAUNCH.curtain : v.phase === 'ending' ? v.clock - v.at - (v.world.last?.lost == null ? THROUGH : ALONE).end + CLOSED + .1 : -1;
    if (closes > 0) { this.opens = true; return closes / CLOSED; } if (!this.opens) return 0; if (!there) return Math.min(1, this.level + dt / CLOSES);
    const k = v.phase === 'film' || v.phase === 'yard' ? 1 - (v.clock - v.at - OPEN_AFTER) / OPENS : 0; if (k <= 0) { this.opens = false; this.clean(v); } return k;
  }
  draw(v: ReefView, dt: number): void {
    const show = v.phase === 'show' && v.show; if (show && !this.toShow(v, Math.min(.1, dt))) { this.close(this.level); if (this.old) this.paint(this.old, dt); return; }
    if (inHarbor(v.phase) && !this.harbor) { void this.warm(this.buildHarbor()); this.opens = true; }   // The crew has left, and the next one starts in the tavern again. Or the shipyard goes on after a break.
    const stage = this.stageFor(v), there = !!stage && this.ready.has(stage); if (show && there) this.staged = v.shows; this.close(this.level = sat(this.clouds(v, there, Math.min(.1, dt)))); if (!there) { if (this.film) this.renderer.plain(); return; } if (!this.level) this.film = true; this.old = v; if (show) this.ahead(v); if (v.phase === 'lobby') this.clean(v); this.paint(v, dt);   // After a break each chapter begins on a new stage.
  }
  private close(k: number): void { this.curtain.close(this.film ? 0 : k); if (!k) cover.k = cover.up = 0; }
  /** The camera looks up, and at the end there is only the colour of the sky. The colour goes from the old sky to the new one. */
  private lookUp(shot: Shot, dt: number): void {
    const k = this.film ? this.level : 0, C = this.renderer.camera, above = shot.above ?? shot.sky; if (!cover.k && k) cover.color.copy(above); else cover.color.lerp(above, 1 - Math.exp(-dt * 3.5)); cover.k = ease((k - .42) / .5); cover.up = shot.still ? 0 : k; if (!k || shot.still) return;
    const q = ease(k); C.rotateX(LOOKS_UP * q); C.position.y += CLIMBS * q; C.updateMatrixWorld();
  }
  private paint(v: ReefView, dt: number): void {
    const stage = this.stageFor(v); if (!stage) return; if (this.last !== stage) { this.last = stage as Stage; this.renderer.newScene(); }
    const start = performance.now(), { renderer } = this, step = Math.min(1, dt); this.voice.update(this.clock += dt); this.cast.keep(v.crew); this.dress(v); const shot = v.phase === 'show' ? (stage as ShowStage).update({ ...v, show: v.show! }, step) : (stage as Stage).update(v, step); for (const map of Figure.fresh.splice(0, 2)) renderer.gl.initTexture(map); const moved = performance.now(); if (this.grey !== (shot.grey ?? 0) > .5) document.body.classList.toggle('grey', this.grey = !this.grey);   // The papers of the page too
    this.lookUp(shot, step); renderer.render(stage.scene, shot); renderer.watchSpeed(dt, v.phase !== 'race' && v.phase !== 'practice'); this.times.stage = moved - start; this.times.draw = performance.now() - moved;
  }
  /** Somebody in the crew cheers, boos or throws something. */
  cry(id: string): void { this.voice.cry(id, 8); }
  react(id: string, what: Reaction): Who | null { const v = this.old; return v?.phase === 'show' && this.level < 1 ? (this.stageFor(v) as ShowStage | null)?.react(id, what) ?? null : null; }
  heads(): { id: string; x: number; y: number }[] { const v = this.old; return v && this.level < 1 && this.stageFor(v)?.heads() || []; }
  /** The ship in the reef gets the same parts. During the baptism there is time for it. */
  private dress(v: ReefView): void { if (this.reef && (!inHarbor(v.phase) || v.yard?.step === 'launch' || v.yard?.step === 'leave')) this.reef.wear(v.ship); }
  resize(): void { this.renderer.resize(); }
  get caption(): string { return this.voice.caption; }
  get speakerX(): number { return this.last?.speakerX ?? .5; }
  get lines(): number { return this.renderer.lines; }
  get card() { const R = this.renderer; return { quality: R.quality, gpu: R.clock.take(), atMost: R.clock.atMost, calls: R.calls, triangles: R.triangles }; }
}

class Flat implements Picture {
  caption = ''; staged = 0; readonly speakerX = 0; private scene: Scene; private t = 0; private calm = matchMedia('(prefers-reduced-motion: reduce)').matches; private wasLobby = true;
  constructor(private view: HTMLCanvasElement, sound: Sound) { this.scene = new Scene(view); this.scene.onCrash = () => sound.crash(); }
  draw(v: ReefView, dt: number): void {
    const y = v.yard, lobby = v.phase === 'lobby' || v.phase === 'show' || inHarbor(v.phase), name = (id: string | null | undefined) => v.crew.find((c: PlayerInfo) => c.id === id)?.name ?? ''; if (this.wasLobby && !lobby) this.scene.newRound(); this.wasLobby = lobby;
    this.staged = v.shows; this.caption = v.phase === 'show' ? (v.show?.say && v.clock - v.show.say.at < 6 ? v.show.say.text : '') : v.phase === 'intro' ? LINES[[...CUES].reverse().find(c => c[0] <= v.clock)?.[1] ?? 'b6'] : v.phase === 'yard' ? (y?.step === 'draw' ? LINES[COMMANDS[y.part]] : y?.step === 'vote' ? LINES.w6 : y?.step === 'launch' ? LINES.w15 : `Das ist von ${y?.authors[y.winner ?? 0] ? name(y.authors[y.winner ?? 0]) : 'mir'}!`) : v.phase === 'film' ? v.clock > 14.4 ? LINES.r21 : v.clock > 10 ? LINES.r9 : LINES.r3 : v.phase === 'practice' ? (v.waiting.length && v.clock > FIRST_CALL ? `${name(v.waiting[0])}! Beweg dein Boot!` : 'Links! Rechts! Vor! Zurück! Lenkt mit euren Handys!') : !v.world.last ? '' : v.world.last.lost !== null ? LINES.r12 : v.phase === 'ending' ? `${name(v.winner)} ist am weitesten gekommen. Dafür gibt es Ruhm!` : v.boats.length > 1 ? LINES.r10 : LINES.r22;
    this.scene.draw(lobby ? null : v.world, [...v.crew], this.t += dt, Math.min(.05, dt), this.calm); if (v.phase === 'yard' && y && y.step !== 'draw' && y.step !== 'launch') this.gallery(v, y);
  }
  /** The drafts, side by side. In the end only the best one stays. */
  private gallery(v: ReefView, y: YardState): void {
    const { width: W, height: H } = this.view, g = this.view.getContext('2d')!, L = v.drafts.map((d, i) => [d, i] as const).filter(([, i]) => y.winner === null || i === y.winner), across = Math.ceil(Math.sqrt(L.length)), w = Math.min(W * .9 / across, H * .74 / Math.ceil(L.length / across) / HIGH[y.part] * 1000), h = w * HIGH[y.part] / 1000; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    L.forEach(([d, i], n) => { let c = this.pictures.get(d); if (!c) this.pictures.set(d, c = paintPart(y.part, d, .6)); const x = W / 2 + (n % across - across / 2) * w + w * .05, q = H * .2 + Math.floor(n / across) * h; g.drawImage(c, x, q, w * .9, h * .9); if (y.winner !== null) return; g.fillStyle = '#ffd670'; g.beginPath(); g.arc(x, q + h * .1, H * .035, 0, 7); g.fill(); g.fillStyle = '#1b1836'; g.font = `600 ${H * .05}px "Barlow Semi Condensed"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), x, q + h * .1); }); g.restore();
  }
  heads(): [] { return []; }
  react(): null { return null; }
  cry(): void { /* This view has no voices. */ }
  private pictures = new WeakMap<Drawing, HTMLCanvasElement>();
  resize(): void { this.scene.resize(); }
  get lines(): number { return this.view.height; }
  readonly times = { stage: 0, draw: 0 }; readonly card = { quality: 1, gpu: null, atMost: null, calls: 0, triangles: 0 }; readonly machine = machine(null, 0, 0);
}

/** first: where the party is now */
export function openPicture(view: HTMLCanvasElement, sound: Sound, first: ReefView): Picture {
  try { return new Theatre(view, sound, first); } catch (e) { console.warn('No 3D graphics, the TV shows the flat picture.', e); return new Flat(view, sound); }
}
