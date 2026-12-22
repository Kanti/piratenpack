// What the TV shows: the paper theatre in 3D. A computer without 3D graphics gets the flat picture.
import type { PlayerInfo } from '../shared/protocol.ts';
import { ReefStage, type ReefView } from '../games/reef-slalom/stage.ts';
import { PUSH_OFF } from '../games/reef-slalom/timing.ts';
import { Figure } from '../stage/cardboard.ts';
import { Renderer } from '../stage/renderer.ts';
import type { Sound } from '../stage/sound.ts';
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
}

class Theatre implements Picture {
  private renderer: Renderer; private stage: ReefStage;
  constructor(view: HTMLCanvasElement, sound: Sound) { this.renderer = new Renderer(view); this.stage = new ReefStage(this.renderer.camera, sound); this.renderer.resize(); this.renderer.gl.compile(this.stage.scene, this.renderer.camera); }
  draw(v: ReefView, dt: number): void {
    const start = performance.now(), { renderer, stage } = this, shot = stage.update(v, Math.min(1, dt)); for (const map of Figure.fresh.splice(0)) renderer.gl.initTexture(map);
    renderer.render(stage.scene, shot); renderer.watchSpeed(dt, (performance.now() - start) / 1000, v.phase !== 'race' && v.phase !== 'practice');
  }
  resize(): void { this.renderer.resize(); }
  get caption(): string { return this.stage.caption; }
  get speakerX(): number { return this.stage.speakerX; }
  get lines(): number { return this.renderer.lines; }
}

class Flat implements Picture {
  caption = ''; readonly speakerX = 0; private scene: Scene; private t = 0; private calm = matchMedia('(prefers-reduced-motion: reduce)').matches; private wasLobby = true;
  constructor(private view: HTMLCanvasElement, sound: Sound) { this.scene = new Scene(view); this.scene.onCrash = () => sound.crash(); }
  draw(v: ReefView, dt: number): void {
    const lobby = v.phase === 'lobby', name = (id: string | null | undefined) => v.crew.find((c: PlayerInfo) => c.id === id)?.name ?? ''; if (this.wasLobby && !lobby) this.scene.newRound(); this.wasLobby = lobby;
    this.caption = v.phase === 'film' ? v.clock > 11 ? 'Wer mir den Weg hindurch zeigt, kriegt Dublonen!' : 'Anker runter! Alle in die Boote!' : v.phase === 'practice' ? (v.waiting.length && v.clock > PUSH_OFF + 6 ? `${name(v.waiting[0])}! Beweg dein Boot!` : 'Links! Rechts! Vor! Zurück! Lenkt mit euren Handys!') : !v.world.last ? '' : v.world.last.lost !== null ? 'Alle Boote kaputt! Keine Dublonen!' : v.phase === 'ending' ? `${name(v.winner)} hat den Weg gefunden. Dafür gibt es Dublonen!` : 'Nur noch einer! Zeig uns den Weg, dann gibt es Dublonen!';
    this.scene.draw(lobby ? null : v.world, [...v.crew], this.t += dt, Math.min(.05, dt), this.calm);
  }
  resize(): void { this.scene.resize(); }
  get lines(): number { return this.view.height; }
}

export function openPicture(view: HTMLCanvasElement, sound: Sound): Picture {
  try { return new Theatre(view, sound); } catch (e) { console.warn('No 3D graphics, the TV shows the flat picture.', e); return new Flat(view, sound); }
}
