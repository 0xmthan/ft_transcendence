import Phaser from 'phaser';
import { RESOURCES, getFireProgress } from '@ft/shared';
import { color } from '../utils/color.ts';

const PANEL_WIDTH = 190;
const PANEL_HEIGHT = 44;
const PANEL_HEIGHT_WITH_BAR = 64;
const OFFSET_X = 55;
const OFFSET_Y = -75;
const BAR_WIDTH = PANEL_WIDTH - 20;
const BAR_HEIGHT = 8;

export interface FireInteractionView {
  visible: boolean;
  woodPool: number;
  inventoryWood: number;
  progress: number;
}

// world-anchored interaction panel shown next to the campfire; it moves with the camera because it lives in world space
// the progress bar only appears while the player is holding E (progress > 0)
export class FireInteractionHud {
  private readonly container: Phaser.GameObjects.Container;
  private readonly background: Phaser.GameObjects.Rectangle;
  private readonly poolText: Phaser.GameObjects.Text;
  private readonly inventoryText: Phaser.GameObjects.Text;
  private readonly barBackground: Phaser.GameObjects.Rectangle;
  private readonly barFill: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, fireX: number, fireY: number) {
    this.container = scene.add.container(fireX + OFFSET_X, fireY + OFFSET_Y).setDepth(1000).setVisible(false);

    this.background = scene.add
      .rectangle(0, 0, PANEL_WIDTH, PANEL_HEIGHT, 0x000000, 0.65)
      .setOrigin(0, 0)
      .setStrokeStyle(1, color('#ff8c00'), 0.4);

    const textStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Inter, sans-serif',
      fontSize: '13px',
      color: '#ffc46b',
    };
    this.poolText = scene.add.text(10, 7, '', textStyle);
    this.inventoryText = scene.add.text(10, 25, '', { ...textStyle, color: '#ffffff' });

    this.barBackground = scene.add
      .rectangle(10, 48, BAR_WIDTH, BAR_HEIGHT, 0xffffff, 0.15)
      .setOrigin(0, 0)
      .setVisible(false);
    this.barFill = scene.add
      .rectangle(10, 48, BAR_WIDTH, BAR_HEIGHT, color('#ff8c00'), 1)
      .setOrigin(0, 0)
      .setVisible(false);

    this.container.add([
      this.background,
      this.poolText,
      this.inventoryText,
      this.barBackground,
      this.barFill,
    ]);
  }

  set(view: FireInteractionView) {
    this.container.setVisible(view.visible);
    if (view.visible === false) {
      return;
    }

    const fireProgress = getFireProgress(view.woodPool);
    this.poolText.setText(`Fire wood  ${fireProgress.woodInPool} / ${fireProgress.requiredWood}`);
    this.inventoryText.setText(`Your wood  ${view.inventoryWood} / ${RESOURCES.carryLimit.wood}`);

    const showBar = view.progress > 0;
    const height = showBar ? PANEL_HEIGHT_WITH_BAR : PANEL_HEIGHT;
    this.background.setSize(PANEL_WIDTH, height);
    this.barBackground.setVisible(showBar);
    this.barFill.setVisible(showBar);
    if (showBar) {
      const clamped = Math.min(Math.max(view.progress, 0), 1);
      this.barFill.setSize(BAR_WIDTH * clamped, BAR_HEIGHT);
    }
  }
}
