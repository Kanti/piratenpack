// What the TV shows: the paper theatre in 3D. A computer without 3D graphics gets the flat picture.
import type { Machine, PlayerInfo, Speed } from '../shared/protocol.ts';
import { ReefStage, type ReefView } from '../games/reef-slalom/stage.ts';
import { LINES } from '../games/reef-slalom/lines.ts';
import { FIRST_CALL } from '../games/reef-slalom/timing.ts';
import { newVoice, type Voice } from '../games/lines.ts';
import { Figure, Parrot, openPaintbox } from '../stage/cardboard.ts';
import { Cast } from '../stage/cast.ts';
import { Renderer } from '../stage/renderer.ts';
import type { Sound } from '../stage/sound.ts';
import { startHelper } from './helper.ts';
import { machine } from './meter.ts';
import { Scene } from './scene.ts';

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

class Theatre implements Picture {
  private renderer: Renderer; private stage: ReefStage; private voice: Voice; private cast = new Cast(); private clock = 0; private ready = false; readonly times = { stage: 0, draw: 0 }; machine: Machine | null = null;
  constructor(view: HTMLCanvasElement, sound: Sound) {
    const start = performance.now(); startHelper(); openPaintbox(); const { gl, camera } = this.renderer = new Renderer(view), voice = this.voice = newVoice(sound), stage = this.stage = new ReefStage(camera, sound, voice, this.cast, new Parrot(1.1)); this.renderer.resize(); const painted = performance.now();
    void this.renderer.warmUp(stage.scene).catch(e => console.warn('The shaders are not ready yet.', e)).then(() => { this.ready = true; this.machine = machine(gl.getContext() as WebGL2RenderingContext, painted - start, performance.now() - painted); });
  }
  draw(v: ReefView, dt: number): void {
    if (!this.ready) return;
    const start = performance.now(), { renderer, stage } = this; this.voice.update(this.clock += dt); this.cast.keep(v.crew); const shot = stage.update(v, Math.min(1, dt)); for (const map of Figure.fresh.splice(0, 2)) renderer.gl.initTexture(map); const moved = performance.now();
    renderer.render(stage.scene, shot); renderer.watchSpeed(dt, v.phase !== 'race' && v.phase !== 'practice'); this.times.stage = moved - start; this.times.draw = performance.now() - moved;
  }
  resize(): void { this.renderer.resize(); }
  get caption(): string { return this.voice.caption; }
  get speakerX(): number { return this.stage.speakerX; }
  get lines(): number { return this.renderer.lines; }
  get card() { const R = this.renderer; return { quality: R.quality, gpu: R.clock.take(), calls: R.calls, triangles: R.triangles }; }
}

class Flat implements Picture {
  caption = ''; readonly speakerX = 0; private scene: Scene; private t = 0; private calm = matchMedia('(prefers-reduced-motion: reduce)').matches; private wasLobby = true;
  constructor(private view: HTMLCanvasElement, sound: Sound) { this.scene = new Scene(view); this.scene.onCrash = () => sound.crash(); }
  draw(v: ReefView, dt: number): void {
    const lobby = v.phase === 'lobby', name = (id: string | null | undefined) => v.crew.find((c: PlayerInfo) => c.id === id)?.name ?? ''; if (this.wasLobby && !lobby) this.scene.newRound(); this.wasLobby = lobby;
    this.caption = v.phase === 'film' ? v.clock > 14.4 ? LINES.r21 : v.clock > 10 ? LINES.r9 : LINES.r3 : v.phase === 'practice' ? (v.waiting.length && v.clock > FIRST_CALL ? `${name(v.waiting[0])}! Beweg dein Boot!` : 'Links! Rechts! Vor! Zurück! Lenkt mit euren Handys!') : !v.world.last ? '' : v.world.last.lost !== null ? LINES.r12 : v.phase === 'ending' ? `${name(v.winner)} ist am weitesten gekommen. Dafür gibt es Dublonen!` : v.boats.length > 1 ? LINES.r10 : LINES.r22;
    this.scene.draw(lobby ? null : v.world, [...v.crew], this.t += dt, Math.min(.05, dt), this.calm);
  }
  resize(): void { this.scene.resize(); }
  get lines(): number { return this.view.height; }
  readonly times = { stage: 0, draw: 0 }; readonly card = { quality: 1, gpu: null, calls: 0, triangles: 0 }; readonly machine = machine(null, 0, 0);
}

export function openPicture(view: HTMLCanvasElement, sound: Sound): Picture {
  try { return new Theatre(view, sound); } catch (e) { console.warn('No 3D graphics, the TV shows the flat picture.', e); return new Flat(view, sound); }
}
