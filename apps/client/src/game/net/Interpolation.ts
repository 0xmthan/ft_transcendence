import type { PlayerState, Position } from '@ft/shared';
import { positionAt, type TimedPosition } from './timeline.ts';

// other players are drawn this far in the past, so there is usually a newer update to slide toward
const DELAY_MS = 100;
const KEEP_MS = 1000;

// smooth positions for the other players
export class Interpolation {
  private readonly byId = new Map<number, TimedPosition[]>();

  add(states: readonly PlayerState[], time: number) {
    for (const state of states) {
      const points = this.byId.get(state.userId) ?? [];
      const last = points.at(-1);
      const at = last === undefined ? time : Math.max(time, last.time + 1);
      points.push({ time: at, x: state.x, y: state.y });
      while (points[0].time < at - KEEP_MS) points.shift();
      this.byId.set(state.userId, points);
    }
    for (const userId of this.byId.keys()) {
      if (!states.some((state) => state.userId === userId)) this.byId.delete(userId);
    }
  }

  position(userId: number, now: number): Position | null {
    return positionAt(this.byId.get(userId) ?? [], now - DELAY_MS);
  }

  clear() {
    this.byId.clear();
  }
}
