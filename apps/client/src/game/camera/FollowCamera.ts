import Phaser from 'phaser';
import { MAP } from '@ft/shared';
import { DISTANCE, Perspective, TILT } from '../view/Perspective.ts';

// how quickly the camera catches up to its target
const CATCH_UP = 4;
// max distance (px) the camera leans toward the mouse
const LOOK_AHEAD = 140;

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.5;
const ZOOM_PER_WHEEL_PX = 0.0015; // a typical notch is ~100px -> ~15% zoom
const ZOOM_CATCH_UP = 10;

type Target = { x: number; y: number };

export interface CloseUp extends Target {
  // px at zoom 1
  height: number;
  // 1 fits the whole height on the screen, 2 half of it
  size: number;
  // px above the ground at zoom 1 that ends up in the middle
  look: number;
}

function clampInside(value: number, min: number, max: number) {
  return min > max ? (min + max) / 2 : Phaser.Math.Clamp(value, min, max);
}

export class FollowCamera {
  private cam: Phaser.Cameras.Scene2D.Camera;
  private input: Phaser.Input.InputPlugin;
  private focus = new Phaser.Math.Vector2();
  // only lean toward the mouse while it's over the game
  private pointerInside = false;
  private target: Target;
  private targetZoom = 1;
  private zoom = 1;
  private closeUp: CloseUp | null = null;
  // the last close-up, for the way back
  private shot: CloseUp | null = null;
  // 0 the normal view.. 1 the close-up
  private closeness = 0;
  // the Phaser camera stays still..
  // the perspective draws the tilted view instead
  private readonly perspective: Perspective;

  constructor(scene: Phaser.Scene, target: Target, perspective: Perspective) {
    this.perspective = perspective;
    this.target = target;
    this.cam = scene.cameras.main;
    this.input = scene.input;

    this.focus.set(target.x, target.y);

    // 'gameover' = mouse entered the game canvas
    this.input.on(Phaser.Input.Events.GAME_OVER, () => (this.pointerInside = true));
    // 'gameout' = mouse left the game canvas -> camera eases back to the target
    this.input.on(Phaser.Input.Events.GAME_OUT, () => (this.pointerInside = false));
    // GAME_OVER only fires on entering; if the mouse is already over the page
    // when it loads, the first movement is what turns the lean on
    this.input.on(Phaser.Input.Events.POINTER_MOVE, () => (this.pointerInside = true));

    this.input.on(
      Phaser.Input.Events.POINTER_WHEEL,
      (_pointer: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number) => {
        this.targetZoom = Phaser.Math.Clamp(this.targetZoom * Math.exp(-dy * ZOOM_PER_WHEEL_PX), MIN_ZOOM, MAX_ZOOM);
      },
    );
  }

  follow(target: Target) {
    this.target = target;
  }

  // eases there, and the wheel goes on from it
  zoomTo(zoom: number) {
    this.targetZoom = zoom;
  }

  // moves in on something that stands on the ground, or back out with null
  showCloseUp(closeUp: CloseUp | null) {
    this.closeUp = closeUp;
  }

  update(delta: number) {
    const cam = this.cam;
    const pointer = this.input.activePointer;

    // mouse position relative to screen center, as -1..1 on each axis.
    const look = new Phaser.Math.Vector2(
      (pointer.x - cam.width / 2) / (cam.width / 2),
      (pointer.y - cam.height / 2) / (cam.height / 2),
    );
    if (!this.pointerInside || this.closeUp !== null) look.reset();
    else if (look.length() > 1) look.normalize();

    const targetX = this.target.x + look.x * LOOK_AHEAD;
    const targetY = this.target.y + look.y * LOOK_AHEAD;

    // frame-rate independent ease
    const t = 1 - Math.exp((-CATCH_UP * delta) / 1000);
    this.focus.x += (targetX - this.focus.x) * t;
    this.focus.y += (targetY - this.focus.y) * t;

    const zt = 1 - Math.exp((-ZOOM_CATCH_UP * delta) / 1000);
    this.zoom += (this.targetZoom - this.zoom) * zt;

    // the camera stops before the screen shows past the edge of the map
    const visible = Perspective.visibleGround(this.zoom, cam.width, cam.height);
    const focus = {
      x: clampInside(this.focus.x, visible.halfWidth, MAP.width - visible.halfWidth),
      y: clampInside(this.focus.y, visible.ahead, MAP.height - visible.behind),
    };
    const { x, y, zoom } = this.moveIn(focus, delta);
    this.perspective.set({ x, y }, zoom, cam.width, cam.height);
  }

  private moveIn(focus: Target, delta: number) {
    const { width, height } = this.cam;
    const ease = 1 - Math.exp((-4 * delta) / 1000);
    this.closeness += ((this.closeUp === null ? 0 : 1) - this.closeness) * ease;
    if (this.closeUp === null && this.closeness < 0.002) this.closeness = 0;
    if (this.closeUp !== null) {
      const from = this.closeness < 0.05 ? this.closeUp : (this.shot ?? this.closeUp);
      this.shot = {
        ...this.closeUp,
        size: from.size + (this.closeUp.size - from.size) * ease,
        look: from.look + (this.closeUp.look - from.look) * ease,
      };
    }
    if (this.shot === null || this.closeness === 0) return { ...focus, zoom: this.zoom };

    const narrow = width < 640;
    const middle = narrow ? { x: width / 2, y: height * 0.27 } : { x: width * 0.66, y: height * 0.52 };
    const room = narrow ? Math.min(height * 0.42, width) : Math.min(height * 0.74, width * 0.6);
    const closeZoom = (room / this.shot.height) * this.shot.size;
    const zoom = this.zoom * (closeZoom / this.zoom) ** this.closeness;
    // the point on the ground that has to be in the middle of the screen, so the feet end up this far below it
    const below = middle.y - height / 2 + this.shot.look * zoom;
    const behind = (below * DISTANCE) / (Math.sin(TILT) * zoom * DISTANCE + below * Math.cos(TILT));
    const scale = (zoom * DISTANCE) / (DISTANCE - behind * Math.cos(TILT));
    const close = { x: this.shot.x - (middle.x - width / 2) / scale, y: this.shot.y - behind };
    return {
      x: focus.x + (close.x - focus.x) * this.closeness,
      y: focus.y + (close.y - focus.y) * this.closeness,
      zoom,
    };
  }
}
