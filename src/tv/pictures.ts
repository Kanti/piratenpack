// What the TV shows: the paper theatre in 3D. A computer without 3D graphics gets the flat picture.
import type * as THREE from 'three';
import type { Machine, Phase, PlayerInfo, Speed } from '../shared/protocol.ts';
import { HarborStage } from '../games/harbor/stage.ts';
import { CLOSED, CUES, CURTAIN, OPENS, OPEN_AFTER } from '../games/harbor/timing.ts';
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
import { Renderer, type Shot } from '../stage/renderer.ts';
import type { Sound } from '../stage/sound.ts';
import { Curtain } from './curtain.ts';
import { startHelper } from './helper.ts';
import { machine } from './meter.ts';
import { Scene } from './scene.ts';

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
  readonly card: Pick<Speed, 'quality' | 'gpu' | 'calls' | 'triangles'>;
  /** What this computer is, as soon as everything is ready */
  readonly machine: Machine | null;
}

interface Stage { readonly scene: THREE.Scene; readonly speakerX: number; update(v: ReefView, dt: number): Shot }

/** Two stages share the figures, the voices and the graphics card: the harbour for the start of the evening, and the reef. */
class Theatre implements Picture {
  private renderer: Renderer; private harbor: HarborStage | null = null; private reef: ReefStage | null = null; private last: Stage | null = null; private ready = new Set<Stage>(); private voice: Voice; private cast = new Cast(); private bird: Parrot; private clock = 0; private curtain: Curtain; private opens = false; readonly times = { stage: 0, draw: 0 }; machine: Machine | null = null;
  constructor(view: HTMLCanvasElement, private sound: Sound, phase: Phase) {
    const start = performance.now(); startHelper(); openPaintbox(); this.curtain = new Curtain(); const { gl, camera } = this.renderer = new Renderer(view); this.voice = newVoice(sound); this.bird = new Parrot(1.1);
    const first = inHarbor(phase) ? this.harbor = new HarborStage(camera, sound, this.voice, this.cast, this.bird) : this.buildReef(); this.renderer.resize(); const painted = performance.now();
    void this.warm(first).then(() => { this.machine = machine(gl.getContext() as WebGL2RenderingContext, painted - start, performance.now() - painted); if (!this.reef) setTimeout(() => void this.warm(this.buildReef()), 900); });   // The guests see the tavern first. The reef gets ready while they choose their clothes.
  }
  private buildReef(): ReefStage { return this.reef = new ReefStage(this.renderer.camera, this.sound, this.voice, this.cast, this.bird); }
  private warm(s: Stage): Promise<void> { return this.renderer.warmUp(s.scene).catch(e => console.warn('The shaders are not ready yet.', e)).then(() => { this.ready.add(s); }); }
  /** The clouds between the harbour and the reef */
  private clouds(v: ReefView, there: boolean): number {
    const y = v.phase === 'yard' ? v.yard : null, closes = v.phase === 'intro' ? v.clock - CURTAIN : y?.step === 'leave' ? v.clock - y.at : y?.step === 'launch' ? v.clock - y.at - LAUNCH.curtain : -1;
    if (closes > 0) { this.opens = true; return closes / CLOSED; } if (!this.opens) return 0; if (!there) return 1;
    const k = v.phase === 'film' || v.phase === 'yard' ? 1 - (v.clock - v.at - OPEN_AFTER) / OPENS : 0; if (k <= 0) { this.opens = false; if (this.harbor && !inHarbor(v.phase)) { this.ready.delete(this.harbor); this.harbor.dispose(); this.harbor = null; } } return k;
  }
  draw(v: ReefView, dt: number): void {
    const stage: Stage | null = inHarbor(v.phase) ? this.harbor : this.reef, there = !!stage && this.ready.has(stage); this.curtain.close(this.clouds(v, there)); if (!there || !stage) return;
    if (this.last !== stage) { this.last = stage; this.renderer.resize(); }
    const start = performance.now(), { renderer } = this; this.voice.update(this.clock += dt); this.cast.keep(v.crew); this.dress(v); const shot = stage.update(v, Math.min(1, dt)); for (const map of Figure.fresh.splice(0, 2)) renderer.gl.initTexture(map); const moved = performance.now();
    renderer.render(stage.scene, shot); renderer.watchSpeed(dt, v.phase !== 'race' && v.phase !== 'practice'); this.times.stage = moved - start; this.times.draw = performance.now() - moved;
  }
  /** The ship in the reef gets the same parts. During the baptism there is time for it. */
  private dress(v: ReefView): void { if (this.reef && (!inHarbor(v.phase) || v.yard?.step === 'launch' || v.yard?.step === 'leave')) this.reef.wear(v.ship); }
  resize(): void { this.renderer.resize(); }
  get caption(): string { return this.voice.caption; }
  get speakerX(): number { return this.last?.speakerX ?? .5; }
  get lines(): number { return this.renderer.lines; }
  get card() { const R = this.renderer; return { quality: R.quality, gpu: R.clock.take(), calls: R.calls, triangles: R.triangles }; }
}

class Flat implements Picture {
  caption = ''; readonly speakerX = 0; private scene: Scene; private t = 0; private calm = matchMedia('(prefers-reduced-motion: reduce)').matches; private wasLobby = true;
  constructor(private view: HTMLCanvasElement, sound: Sound) { this.scene = new Scene(view); this.scene.onCrash = () => sound.crash(); }
  draw(v: ReefView, dt: number): void {
    const y = v.yard, lobby = v.phase === 'lobby' || inHarbor(v.phase), name = (id: string | null | undefined) => v.crew.find((c: PlayerInfo) => c.id === id)?.name ?? ''; if (this.wasLobby && !lobby) this.scene.newRound(); this.wasLobby = lobby;
    this.caption = v.phase === 'intro' ? LINES[[...CUES].reverse().find(c => c[0] <= v.clock)?.[1] ?? 'b6'] : v.phase === 'yard' ? (y?.step === 'draw' ? LINES[COMMANDS[y.part]] : y?.step === 'vote' ? LINES.w6 : y?.step === 'launch' ? LINES.w15 : `Das ist von ${y?.authors[y.winner ?? 0] ? name(y.authors[y.winner ?? 0]) : 'mir'}!`) : v.phase === 'film' ? v.clock > 14.4 ? LINES.r21 : v.clock > 10 ? LINES.r9 : LINES.r3 : v.phase === 'practice' ? (v.waiting.length && v.clock > FIRST_CALL ? `${name(v.waiting[0])}! Beweg dein Boot!` : 'Links! Rechts! Vor! Zurück! Lenkt mit euren Handys!') : !v.world.last ? '' : v.world.last.lost !== null ? LINES.r12 : v.phase === 'ending' ? `${name(v.winner)} ist am weitesten gekommen. Dafür gibt es Dublonen!` : v.boats.length > 1 ? LINES.r10 : LINES.r22;
    this.scene.draw(lobby ? null : v.world, [...v.crew], this.t += dt, Math.min(.05, dt), this.calm); if (v.phase === 'yard' && y && y.step !== 'draw' && y.step !== 'launch') this.gallery(v, y);
  }
  /** The drafts, side by side. In the end only the best one stays. */
  private gallery(v: ReefView, y: YardState): void {
    const { width: W, height: H } = this.view, g = this.view.getContext('2d')!, L = v.drafts.map((d, i) => [d, i] as const).filter(([, i]) => y.winner === null || i === y.winner), across = Math.ceil(Math.sqrt(L.length)), w = Math.min(W * .9 / across, H * .74 / Math.ceil(L.length / across) / HIGH[y.part] * 1000), h = w * HIGH[y.part] / 1000; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    L.forEach(([d, i], n) => { let c = this.pictures.get(d); if (!c) this.pictures.set(d, c = paintPart(y.part, d, .6)); const x = W / 2 + (n % across - across / 2) * w + w * .05, q = H * .2 + Math.floor(n / across) * h; g.drawImage(c, x, q, w * .9, h * .9); if (y.winner !== null) return; g.fillStyle = '#ffd670'; g.beginPath(); g.arc(x, q + h * .1, H * .035, 0, 7); g.fill(); g.fillStyle = '#1b1836'; g.font = `400 ${H * .05}px "Londrina Solid"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), x, q + h * .1); }); g.restore();
  }
  private pictures = new WeakMap<Drawing, HTMLCanvasElement>();
  resize(): void { this.scene.resize(); }
  get lines(): number { return this.view.height; }
  readonly times = { stage: 0, draw: 0 }; readonly card = { quality: 1, gpu: null, calls: 0, triangles: 0 }; readonly machine = machine(null, 0, 0);
}

/** phase: where the party is now */
export function openPicture(view: HTMLCanvasElement, sound: Sound, phase: Phase): Picture {
  try { return new Theatre(view, sound, phase); } catch (e) { console.warn('No 3D graphics, the TV shows the flat picture.', e); return new Flat(view, sound); }
}
