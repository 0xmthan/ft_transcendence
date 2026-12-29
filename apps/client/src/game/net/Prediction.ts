import { movePlayer, resolvePlayerPosition, SNOWBALL, worldObstacles, type HeldKeys, type Position } from '@ft/shared';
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
  private knockback = { vx: 0, vy: 0, leftMs: 0 };
  // how far snowballs have pushed us in total, and when
  private pushed: Position = { x: 0, y: 0 };
  private pushHistory: TimedPosition[] = [];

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

  // px per second at first, slowing down to nothing like on the server
  knockBack(vx: number, vy: number) {
    this.knockback = { vx, vy, leftMs: SNOWBALL.knockbackDurationMs };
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
      this.slide(this.current, now - this.updatedAt);
      this.history.push({ time: now, ...this.current });
      this.pushHistory.push({ time: now, ...this.pushed });
      while (this.history[0].time < now - 2000) this.history.shift();
      while (this.pushHistory[0].time < now - 2000) this.pushHistory.shift();
    }
    this.keys = keys;
    this.updatedAt = now;
  }

  // at: the moment on our clock this server position answers to.. arrival: when it got here
  correct(server: Position, at: number, arrival: number) {
    const predicted = positionAt(this.history, at);
    if (this.current === null || predicted === null) {
      this.jumpTo(server);
      return;
    }

    // our keys take a round trip to show up in a server position, but its pushes are in there right away
    const before = positionAt(this.pushHistory, at) ?? this.pushed;
    const after = positionAt(this.pushHistory, arrival) ?? this.pushed;
    const errorX = server.x - predicted.x - (after.x - before.x);
    const errorY = server.y - predicted.y - (after.y - before.y);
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
    this.knockback.leftMs = 0;
    this.pushed = { x: 0, y: 0 };
    this.pushHistory = [];
  }

  private slide(from: Position, deltaMs: number) {
    const { vx, vy, leftMs } = this.knockback;
    if (leftMs <= 0) return;
    const ms = Math.min(deltaMs, leftMs);
    // the average speed over these ms, so the frame rate doesn't matter
    const seconds = ((leftMs - ms / 2) / SNOWBALL.knockbackDurationMs) * (ms / 1000);
    const to = resolvePlayerPosition(
      { x: from.x + vx * seconds, y: from.y + vy * seconds },
      worldObstacles(this.fireLevel),
    );
    this.pushed = { x: this.pushed.x + to.x - from.x, y: this.pushed.y + to.y - from.y };
    this.current = to;
    this.knockback.leftMs -= ms;
  }

  private jumpTo(position: Position) {
    this.current = { x: position.x, y: position.y };
    this.history = [];
  }
}
