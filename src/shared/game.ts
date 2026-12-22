// The smallest common part of all games. Each game is a module
// that runs on the server and gives a world, which the TV draws.
import type { Placing } from './protocol.ts';

export interface Game<World> {
  start(players: string[], seed: number): void;
  input(id: string, x: number): void;
  step(dt: number): void;
  world(): World;
  out(id: string): boolean;
  readonly finished: boolean;
  ranking(): Placing[];
}
