import Phaser from 'phaser';
import { ROCK_RADIUS, type Position } from '@ft/shared';
import { footprintLift, type Perspective } from '../view/Perspective.ts';
import rockUrl from '../assets/rock-1.png?no-inline';

const ROCK_KEY = 'rock-1';
const ART_SCALE = 0.4;
// the ground line is 124.5 px down the 128 px picture
const ORIGIN_Y = (124.5 - footprintLift(ROCK_RADIUS, ART_SCALE)) / 128;

export function loadRocks(scene: Phaser.Scene) {
  scene.load.image(ROCK_KEY, rockUrl);
}

export class Rocks {
  private readonly scene: Phaser.Scene;
  private images: Phaser.GameObjects.Image[] = [];
  private positions: readonly Position[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  show(rocks: readonly Position[]) {
    this.clear();
    this.positions = rocks;
    this.images = rocks.map(({ x, y }) =>
      this.scene.add.image(x, y, ROCK_KEY).setOrigin(0.5, ORIGIN_Y).setScale(ART_SCALE),
    );
  }

  place(view: Perspective) {
    this.images.forEach((image, i) => {
      const { x, y } = this.positions[i];
      const at = view.project(x, y);
      image
        .setPosition(at.x, at.y)
        .setScale(ART_SCALE * at.scale)
        .setDepth(at.y);
    });
  }

  clear() {
    for (const image of this.images) image.destroy();
    this.images = [];
  }
}
