import type { Position } from '@ft/shared';

// 90 would be straight down from above
const TILT = (50 * Math.PI) / 180;
// smaller = stronger perspective
const DISTANCE = 900;
// so nothing blows up near the bottom edge
const MIN_DEPTH = DISTANCE * 0.25;

export interface Projected {
  x: number;
  y: number;
  // for things standing upright
  scale: number;
  // for things lying flat on the ground
  groundScaleY: number;
}

// gameplay stays flat.. only the drawing uses this
export class Perspective {
  private focusX = 0;
  private focusY = 0;
  private zoom = 1;
  private centerX = 0;
  private centerY = 0;

  set(focus: Position, zoom: number, width: number, height: number) {
    this.focusX = focus.x;
    this.focusY = focus.y;
    this.zoom = zoom;
    this.centerX = width / 2;
    this.centerY = height / 2;
  }

  project(x: number, y: number): Projected {
    const forward = this.focusY - y; // positive = farther away
    const depth = Math.max(MIN_DEPTH, DISTANCE + forward * Math.cos(TILT));
    const scale = (this.zoom * DISTANCE) / depth;
    return {
      x: this.centerX + (x - this.focusX) * scale,
      y: this.centerY - forward * Math.sin(TILT) * scale,
      scale,
      groundScaleY: (scale * Math.sin(TILT) * DISTANCE) / depth,
    };
  }
}
