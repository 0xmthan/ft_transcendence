import Phaser from 'phaser';
import { FIRE } from '@ft/shared';
import { SITTING } from '../../character/bakery.ts';
import type { CharacterConfig } from '../../character/config.ts';
import { ANIMATIONS } from '../characters/poses.js';
import type { Perspective } from '../view/Perspective.ts';
import { createCharacterShadow } from './CharacterShadow.ts';
import { CharacterSkins, type CharacterPose } from './CharacterSkins.ts';
import { LiveCharacter } from './LiveCharacter.ts';

// right of the fire, facing it.. the title of the menu reaches the left side
export const SEAT = { x: FIRE.x + 78, y: FIRE.y + 12 };
const SIT: CharacterPose = { anim: SITTING, view: 'front', flip: true };

export const FACINGS: CharacterPose[] = [
  { anim: 'idleStraight', view: 'front', flip: true },
  { anim: 'idle', view: 'front', flip: true },
  { anim: 'idleSide', view: 'front', flip: true },
  { anim: 'idle', view: 'back', flip: true },
  { anim: 'idleStraight', view: 'back', flip: false },
  { anim: 'idle', view: 'back', flip: false },
  { anim: 'idleSide', view: 'front', flip: false },
  { anim: 'idle', view: 'front', flip: false },
];

const secondsOf = (anim: string) => ANIMATIONS[anim as keyof typeof ANIMATIONS].seconds;

// character behind the menus.. it sits by the fire, and stands up to be customised
export class MenuCharacter {
  private readonly skins: CharacterSkins;
  private readonly live: LiveCharacter;
  private readonly baked: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  // 0 sitting.. 1 standing
  private standing = 0;

  constructor(scene: Phaser.Scene, skins: CharacterSkins) {
    this.skins = skins;
    this.live = new LiveCharacter(scene);
    this.baked = scene.add.image(0, 0, '__DEFAULT').setVisible(false);
    this.shadow = createCharacterShadow(scene);
  }

  hide() {
    this.standing = 0;
    this.live.hide();
    this.baked.setVisible(false);
    this.shadow.setVisible(false);
  }

  // customising: the look that is being changed, or null
  update(
    saved: CharacterConfig,
    lobbyPose: string | null,
    customising: { config: CharacterConfig; facing: number } | null,
    view: Perspective,
    now: number,
    delta: number,
    screen: { width: number; height: number },
  ) {
    const step = delta / 650;
    this.standing = Phaser.Math.Clamp(this.standing + (customising === null ? -step : step), 0, 1);
    const at = view.project(SEAT.x, SEAT.y);
    this.shadow
      .setVisible(this.standing > 0)
      .setAlpha(this.standing)
      .setPosition(at.x, at.y)
      .setScale(at.scale, at.groundScaleY * 0.7);

    const time = (anim: string) => (now / 1000 / secondsOf(anim)) % 1;
    const inLobby = this.standing === 0 && lobbyPose !== null ? this.skins.get(saved, lobbyPose) : null;
    const skin = inLobby ?? (this.standing === 0 ? this.skins.get(saved) : null);
    this.baked.setVisible(skin !== null);
    if (skin !== null) {
      this.live.hide();
      const pose = inLobby !== null && lobbyPose !== null ? { ...SIT, anim: lobbyPose } : SIT;
      skin.show(this.baked.setPosition(at.x, at.y).setDepth(at.y), pose, time(pose.anim), at.scale);
      return;
    }

    const pose = this.standing === 0 ? SIT : FACINGS[customising?.facing ?? 0];
    const mix = Phaser.Math.Easing.Sine.InOut(this.standing);
    this.live.draw(
      customising?.config ?? saved,
      {
        ...pose,
        t: time(pose.anim),
        from: mix > 0 && mix < 1 ? { anim: SIT.anim, t: time(SIT.anim), mix } : undefined,
        log: mix > 0 ? 1 - mix : 0,
      },
      at,
      now,
      screen,
    );
  }
}
