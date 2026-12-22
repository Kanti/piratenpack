// The smallest common part of all games. Each game is a module
// that runs on the server and gives a world, which the TV draws.
import type { Placing } from './protocol.ts';

export interface Game<World> {
  /** Starts the practice: Everybody can steer, and no mistake costs anything. */
  start(players: string[], seed: number): void;
  /** The practice is over. From now on it counts. The players see no change. */
  begin(): void;
  /** x: from -1 (left) to 1 (right), y: from -1 (back) to 1 (forward) */
  input(id: string, x: number, y: number): void;
  step(dt: number): void;
  world(): World;
  out(id: string): boolean;
  readonly finished: boolean;
  ranking(): Placing[];
}
