import Phaser from 'phaser';
import { FIRE, type PlayerState } from '@ft/shared';
import { fromCharacterHash, type CharacterConfig } from '../../character/config.ts';
import { ANIMATIONS } from '../characters/poses.js';
import type { Perspective } from '../view/Perspective.ts';
import type { CharacterSkins } from './CharacterSkins.ts';

const POSES = Object.keys(ANIMATIONS).filter((anim) => anim.startsWith('cook'));
// around the fire.. own character at right
const SEATS = [
  { x: FIRE.x - 78, y: FIRE.y + 12, flip: false },
  { x: FIRE.x + 48, y: FIRE.y - 80, flip: true },
  { x: FIRE.x - 48, y: FIRE.y - 80, flip: false },
];

interface Camper {
  seat: (typeof SEATS)[number];
  anim: string;
  config: CharacterConfig;
  image: Phaser.GameObjects.Image;
}

// the other players in the lobby, each in a random pose
export class Campers {
  ownPose: string | null = null;
  private readonly scene: Phaser.Scene;
  private readonly skins: CharacterSkins;
  private readonly campers = new Map<number, Camper>();

  constructor(scene: Phaser.Scene, skins: CharacterSkins) {
    this.scene = scene;
    this.skins = skins;
  }

  sync(players: PlayerState[]) {
    this.ownPose ??= this.freePose();
    for (const [userId, { image }] of this.campers) {
      if (players.some((player) => player.userId === userId)) continue;
      image.destroy();
      this.campers.delete(userId);
    }
    for (const { userId, characterHash } of players) {
      const config = fromCharacterHash(characterHash);
      const camper = this.campers.get(userId);
      if (camper !== undefined) {
        camper.config = config;
        continue;
      }
      const seat = SEATS.find((free) => ![...this.campers.values()].some((taken) => taken.seat === free));
      if (seat === undefined) continue;
      const image = this.scene.add.image(0, 0, '__DEFAULT').setVisible(false);
      this.campers.set(userId, { seat, anim: this.freePose(), config, image });
    }
  }

  clear() {
    for (const { image } of this.campers.values()) image.destroy();
    this.campers.clear();
    this.ownPose = null;
  }

  place(view: Perspective, now: number) {
    for (const { seat, anim, config, image } of this.campers.values()) {
      const skin = this.skins.get(config, anim);
      image.setVisible(skin !== null);
      if (skin === null) continue;
      const at = view.project(seat.x, seat.y);
      const pose = { anim, view: 'front', flip: seat.flip } as const;
      skin.show(image.setPosition(at.x, at.y).setDepth(at.y), pose, (now / 1000 / skin.seconds(pose)) % 1, at.scale);
    }
  }

  private freePose() {
    const taken = [this.ownPose, ...[...this.campers.values()].map(({ anim }) => anim)];
    return Phaser.Math.RND.pick(POSES.filter((anim) => !taken.includes(anim)));
  }
}
