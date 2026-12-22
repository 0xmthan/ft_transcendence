import Phaser from 'phaser';
import { FIRE, TREE_TRUNK_RADIUS, type SceneryKind, type SceneryPiece } from '@ft/shared';
import { footprintLift, type Perspective } from '../view/Perspective.ts';
import tree1Url from '../assets/tree-1.png?no-inline';
import tree2Url from '../assets/tree-2.png?no-inline';
import tree3Url from '../assets/tree-3.png?no-inline';
import tree1ThawUrl from '../assets/tree-1-thaw.png?no-inline';
import tree2ThawUrl from '../assets/tree-2-thaw.png?no-inline';
import tree3ThawUrl from '../assets/tree-3-thaw.png?no-inline';
import bush1Url from '../assets/bush-1.png?no-inline';
import bush2Url from '../assets/bush-2.png?no-inline';
import bush3Url from '../assets/bush-3.png?no-inline';
import bush1ThawUrl from '../assets/bush-1-thaw.png?no-inline';
import bush2ThawUrl from '../assets/bush-2-thaw.png?no-inline';
import bush3ThawUrl from '../assets/bush-3-thaw.png?no-inline';

interface Art {
  frozen: string[];
  thawed: string[];
  scale: number;
  originX: number;
  originY: number;
}

const ART: Record<SceneryKind, Art> = {
  tree: {
    frozen: [tree1Url, tree2Url, tree3Url],
    thawed: [tree1ThawUrl, tree2ThawUrl, tree3ThawUrl],
    scale: 0.55,
    originX: 0.294,
    originY: (725 - footprintLift(TREE_TRUNK_RADIUS, 0.55)) / 760,
  },
  bush: {
    frozen: [bush1Url, bush2Url, bush3Url],
    thawed: [bush1ThawUrl, bush2ThawUrl, bush3ThawUrl],
    scale: 0.4,
    originX: 0.362,
    originY: 0.917,
  },
};

const artKey = (kind: SceneryKind, variant: number, thawed: boolean) =>
  `${kind}-${variant + 1}${thawed ? '-thaw' : ''}`;

export function loadScenery(scene: Phaser.Scene) {
  for (const kind of ['tree', 'bush'] as const) {
    ART[kind].frozen.forEach((url, variant) => scene.load.image(artKey(kind, variant, false), url));
    ART[kind].thawed.forEach((url, variant) => scene.load.image(artKey(kind, variant, true), url));
  }
}

// the trees and bushes..
// faded in when the snow around it melts
export class Scenery {
  private readonly scene: Phaser.Scene;
  private frozen: Phaser.GameObjects.Image[] = [];
  private thawed: Phaser.GameObjects.Image[] = [];
  private pieces: readonly SceneryPiece[] = [];
  // 0 frozen.. 1 thawed
  private thaw: number[] = [];
  private firstUpdate = true;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  show(pieces: readonly SceneryPiece[]) {
    this.clear();
    this.pieces = pieces;
    this.thaw = pieces.map(() => 0);
    this.firstUpdate = true;
    const add = (thawed: boolean) =>
      pieces.map(({ kind, variant, x, y }) =>
        this.scene.add.image(x, y, artKey(kind, variant, thawed)).setOrigin(ART[kind].originX, ART[kind].originY),
      );
    this.frozen = add(false);
    this.thawed = add(true);
  }

  // snowRadius: where the snow edge is.. everything inside it is in the forest
  update(delta: number, snowRadius: number) {
    const step = this.firstUpdate ? 1 : delta / 2000;
    this.firstUpdate = false;
    this.pieces.forEach(({ x, y }, i) => {
      const target = Math.hypot(x - FIRE.x, y - FIRE.y) < snowRadius - 60 ? 1 : 0;
      const thaw =
        this.thaw[i] < target ? Math.min(target, this.thaw[i] + step) : Math.max(target, this.thaw[i] - step);
      this.thaw[i] = thaw;
      const frozenAlpha = Math.min(1, 2 * (1 - thaw));
      const thawedAlpha = Math.min(1, 2 * thaw);
      this.frozen[i].setVisible(frozenAlpha > 0).setAlpha(frozenAlpha);
      this.thawed[i].setVisible(thawedAlpha > 0).setAlpha(thawedAlpha);
    });
  }

  place(view: Perspective) {
    this.pieces.forEach(({ kind, x, y }, i) => {
      const at = view.project(x, y);
      for (const image of [this.frozen[i], this.thawed[i]]) {
        if (!image.visible) continue;
        image.setPosition(at.x, at.y).setScale(ART[kind].scale * at.scale);
      }
      this.frozen[i].setDepth(at.y);
      // just above the frozen one
      this.thawed[i].setDepth(at.y + 0.01);
    });
  }

  clear() {
    for (const image of [...this.frozen, ...this.thawed]) image.destroy();
    this.frozen = [];
    this.thawed = [];
  }
}
