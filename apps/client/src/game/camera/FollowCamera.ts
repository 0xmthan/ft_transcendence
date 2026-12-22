import Phaser from 'phaser';
import { MAP } from '@ft/shared';
import { Perspective } from '../view/Perspective.ts';

// how quickly the camera catches up to its target
const CATCH_UP = 4;
// max distance (px) the camera leans toward the mouse
const LOOK_AHEAD = 140;

const MIN_ZOOM = 1;
const MAX_ZOOM = 1.5;
const ZOOM_PER_WHEEL_PX = 0.0015; // a typical notch is ~100px -> ~15% zoom
const ZOOM_CATCH_UP = 10;

type Target = { x: number; y: number };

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

  update(delta: number) {
    const cam = this.cam;
    const pointer = this.input.activePointer;

    // mouse position relative to screen center, as -1..1 on each axis.
    const look = new Phaser.Math.Vector2(
      (pointer.x - cam.width / 2) / (cam.width / 2),
      (pointer.y - cam.height / 2) / (cam.height / 2),
    );
    if (!this.pointerInside) look.reset();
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
    this.perspective.set(focus, this.zoom, cam.width, cam.height);
  }
}
