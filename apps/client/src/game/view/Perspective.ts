import type { Position } from '@ft/shared';

// 90 would be straight down from above
export const TILT = (50 * Math.PI) / 180;
// smaller = stronger perspective
export const DISTANCE = 900;
// so nothing blows up near the bottom edge
export const MIN_DEPTH = DISTANCE * 0.25;

// px to lift a standing picture's ground line, so a footprint of this radius is centred under it
// (the bottom of the picture is the front of the footprint, not its middle)
export function footprintLift(radius: number, artScale: number) {
  return (radius * Math.sin(TILT)) / artScale;
}

// how much ground the screen shows around the focus: up to ahead px farther, behind px nearer,
// and halfWidth px to each side at the top of the screen, where it shows the most
export interface VisibleGround {
  ahead: number;
  behind: number;
  halfWidth: number;
}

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

  // what a shader needs to turn screen px back into ground px
  get settings() {
    return { focusX: this.focusX, focusY: this.focusY, zoom: this.zoom, centerX: this.centerX, centerY: this.centerY };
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

  // the inverse of project().. height: how far above the ground the thing under this screen point is
  unproject(screenX: number, screenY: number, height = 0): Position {
    const up = this.centerY - screenY;
    // solves up = (forward * sin + height) * scale for forward
    const forward =
      (DISTANCE * (up - this.zoom * height)) / (this.zoom * DISTANCE * Math.sin(TILT) - up * Math.cos(TILT));
    const y = this.focusY - forward;
    const { scale } = this.project(this.focusX, y);
    return { x: this.focusX + (screenX - this.centerX) / scale, y };
  }

  // the inverse of project() for the top and bottom edges of the screen
  static visibleGround(zoom: number, width: number, height: number): VisibleGround {
    const half = height / 2;
    const sin = Math.sin(TILT);
    const cos = Math.cos(TILT);
    // solves half = forward * sin * scale for forward, with scale = zoom * DISTANCE / (DISTANCE + forward * cos)
    const ahead = (half * DISTANCE) / Math.max(1e-6, zoom * DISTANCE * sin - half * cos);
    const behind = (half * DISTANCE) / (zoom * DISTANCE * sin + half * cos);
    const topScale = (zoom * DISTANCE) / (DISTANCE + ahead * cos);
    return { ahead, behind, halfWidth: width / 2 / topScale };
  }
}
