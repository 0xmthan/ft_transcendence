import Phaser from 'phaser';
import { color } from '../utils/color.ts';
import { MAP } from '../world/Ground.ts';

const WIDTH = 24;
const HEIGHT = 44;
const SPEED = 200; // px per second
const NAME_FONT_SIZE = '16px';
const NAME_FONT_FAMILY = '"Inter Variable", sans-serif';
const NAME_GAP = 6; // px between the top of the body and the name

// doesn't read input itself.. whoever owns it
export class Player {
  readonly body: Phaser.GameObjects.Rectangle;
  private readonly nameTag: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.body = scene.add.rectangle(x, y, WIDTH, HEIGHT, color('#4fc3f7'));
    this.nameTag = scene.add
      .text(x, y, '', {
        fontSize: NAME_FONT_SIZE,
        fontFamily: NAME_FONT_FAMILY,
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 1)
      .setResolution(window.devicePixelRatio)
      .setVisible(false);
    this.placeNameTag();

    void document.fonts.load(`${NAME_FONT_SIZE} ${NAME_FONT_FAMILY}`).then(() => {
      if (this.nameTag.active) this.nameTag.updateText();
    });
  }

  setName(name: string | null) {
    this.nameTag.setText(name ?? '').setVisible(name !== null);
  }

  private placeNameTag() {
    this.nameTag.setPosition(this.body.x, this.body.y - HEIGHT / 2 - NAME_GAP);
  }

  get x() {
    return this.body.x;
  }

  get y() {
    return this.body.y;
  }

  // dir is a unit vector (or zero).. delta is ms since last frame
  move(dir: Phaser.Math.Vector2, delta: number) {
    if (dir.lengthSq() === 0) return;

    const step = (SPEED * delta) / 1000;
    const halfW = WIDTH / 2;
    const halfH = HEIGHT / 2;
    this.body.x = Phaser.Math.Clamp(this.body.x + dir.x * step, halfW, MAP.width - halfW);
    this.body.y = Phaser.Math.Clamp(this.body.y + dir.y * step, halfH, MAP.height - halfH);
    this.placeNameTag();
  }
}
