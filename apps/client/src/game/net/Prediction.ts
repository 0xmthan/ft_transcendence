import { movePlayer, worldObstacles, type HeldKeys, type Position } from '@ft/shared';
import { NO_KEYS } from '../input/MoveInput.ts';
import { positionAt, type TimedPosition } from './timeline.ts';

// moves player right away instead of waiting for the server..
// then corrects toward the server's answer
export class Prediction {
  private current: Position | null = null;
  private keys: HeldKeys = NO_KEYS;
  private updatedAt = 0;
  private history: TimedPosition[] = [];
  private speedMultiplier = 1;
  private fireLevel = 1;

  get position() {
    return this.current;
  }

  // the server slows exhausted players; prediction must use the same multiplier
  setSpeedMultiplier(multiplier: number) {
    this.speedMultiplier = multiplier;
  }

  // a bigger fire takes more room; the server blocks us with the same level
  setFireLevel(level: number) {
    this.fireLevel = level;
  }

  // keys: held from now on, the same moment they are sent to the server
  update(keys: HeldKeys, now: number) {
    if (this.current !== null) {
      this.current = movePlayer(
        this.current,
        this.keys,
        (now - this.updatedAt) / 1000,
        this.speedMultiplier,
        worldObstacles(this.fireLevel),
      );
      this.history.push({ time: now, ...this.current });
      while (this.history[0].time < now - 2000) this.history.shift();
    }
    this.keys = keys;
    this.updatedAt = now;
  }

  // at: the moment on our clock this server position answers to
  correct(server: Position, at: number) {
    const predicted = positionAt(this.history, at);
    if (this.current === null || predicted === null) {
      this.jumpTo(server);
      return;
    }

    const errorX = server.x - predicted.x;
    const errorY = server.y - predicted.y;
    if (Math.hypot(errorX, errorY) > 100) {
      this.jumpTo(server);
      return;
    }

    // the history moves too, otherwise the same difference would be fixed again by the next update
    const shiftX = errorX * 0.1;
    const shiftY = errorY * 0.1;
    this.current = { x: this.current.x + shiftX, y: this.current.y + shiftY };
    this.history = this.history.map((p) => ({ time: p.time, x: p.x + shiftX, y: p.y + shiftY }));
  }

  reset() {
    this.current = null;
    this.keys = NO_KEYS;
    this.history = [];
    this.speedMultiplier = 1;
    this.fireLevel = 1;
  }

  private jumpTo(position: Position) {
    this.current = { x: position.x, y: position.y };
    this.history = [];
  }
}
