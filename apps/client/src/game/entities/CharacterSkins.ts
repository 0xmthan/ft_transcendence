import Phaser from 'phaser';
import {
  bakeCharacter,
  bakeKey,
  forgetBaked,
  type BakedAnimation,
  type BakedSheet,
  type Lantern,
  type View,
} from '../../character/bakery.ts';
import { DEFAULT_CHARACTER, type CharacterConfig } from '../../character/config.ts';

// px at zoom 1, and the same height in the units of the drawings
export const CHARACTER_HEIGHT = 120;
export const CHARACTER_UNITS = 590;

export interface CharacterPose {
  anim: string;
  view: View;
  flip: boolean;
}

const sheetKey = (key: string, { view, flip }: BakedSheet) => `${key}-${view}${flip ? '-flip' : ''}`;

// the baked pic of one character
export class CharacterSkin {
  private readonly key: string;
  private readonly sheets: BakedSheet[];

  constructor(key: string, sheets: BakedSheet[]) {
    this.key = key;
    this.sheets = sheets;
  }

  seconds(pose: CharacterPose) {
    const { row } = this.find(pose);
    return (row.end - row.start + 1) / row.frameRate;
  }

  // t: 0..1 through the animation.. scale: from the perspective
  show(image: Phaser.GameObjects.Image, pose: CharacterPose, t: number, scale: number) {
    const { sheet, row } = this.find(pose);
    const { cell } = sheet;
    const count = row.end - row.start + 1;
    const frame = row.start + Math.min(count - 1, Math.floor(t * count));
    const originX = cell.anchorX / cell.width;
    image
      .setTexture(sheetKey(this.key, sheet), frame)
      .setFlipX(pose.flip)
      .setOrigin(pose.flip ? 1 - originX : originX, cell.anchorY / cell.height)
      .setScale((scale * CHARACTER_HEIGHT) / CHARACTER_UNITS / cell.scale);
  }

  addTo(textures: Phaser.Textures.TextureManager) {
    for (const sheet of this.sheets) {
      const { canvas } = sheet;
      const image = canvas as unknown as HTMLImageElement;
      const texture = textures.create(sheetKey(this.key, sheet), image, canvas.width, canvas.height);
      const { width, height } = sheet.cell;
      const count = Math.max(...sheet.animations.map((row) => row.end)) + 1;
      for (let i = 0; i < count; i++)
        texture?.add(i, 0, (i % sheet.columns) * width, Math.floor(i / sheet.columns) * height, width, height);
    }
  }

  removeFrom(textures: Phaser.Textures.TextureManager) {
    for (const sheet of this.sheets) textures.remove(sheetKey(this.key, sheet));
  }

  private find({ anim, view, flip }: CharacterPose): { sheet: BakedSheet; row: BakedAnimation } {
    const sheets = this.sheets.filter((sheet) => sheet.view === view);
    const sheet = sheets.find((candidate) => candidate.flip === flip) ?? sheets[0];
    return { sheet, row: sheet.animations.find((row) => row.anim === anim) ?? sheet.animations[0] };
  }
}

// bakes characters when they are first needed and keeps their textures
export class CharacterSkins {
  private readonly textures: Phaser.Textures.TextureManager;
  // null while it is baking, or when that failed
  private readonly skins = new Map<string, CharacterSkin | null>();

  constructor(scene: Phaser.Scene) {
    this.textures = scene.textures;
  }

  get(config: CharacterConfig, pose?: string, lantern?: Lantern): CharacterSkin | null {
    const key = bakeKey(config, pose, lantern);
    const skin = this.skins.get(key);
    if (skin === undefined) {
      this.skins.set(key, null);
      void this.load(key, config, pose, lantern);
    }
    return skin ?? null;
  }

  // while it bakes, whatever else of this character is ready
  withLantern(config: CharacterConfig, lantern: Lantern): CharacterSkin | null {
    const other = lantern === 'lit' ? 'unlit' : 'lit';
    return (
      this.get(config, undefined, lantern) ??
      this.skins.get(bakeKey(config, undefined, other)) ??
      this.skins.get(bakeKey(config)) ??
      null
    );
  }

  // bakes both lanterns once the character itself is there, so taking one out doesn't wait
  prepareLantern(config: CharacterConfig) {
    if (this.get(config) === null) return;
    this.get(config, undefined, 'lit');
    this.get(config, undefined, 'unlit');
  }

  // frees the memory of every other character
  keepOnly(config: CharacterConfig) {
    const kept = [bakeKey(config), bakeKey(config, undefined, 'lit'), bakeKey(config, undefined, 'unlit')];
    for (const [key, skin] of this.skins) {
      if (kept.includes(key)) continue;
      skin?.removeFrom(this.textures);
      this.skins.delete(key);
      forgetBaked(key);
    }
  }

  // the game is gone.. whatever is still baking must not reach its textures
  close() {
    this.skins.clear();
  }

  private async load(key: string, config: CharacterConfig, pose?: string, lantern?: Lantern) {
    try {
      const sheets = await bakeCharacter(config, pose, lantern).catch((error: unknown) => {
        console.error('could not bake a character, using the default', error);
        return bakeCharacter(DEFAULT_CHARACTER, pose, lantern);
      });
      const skin = new CharacterSkin(key, sheets);
      if (this.skins.get(key) !== null) return;
      skin.addTo(this.textures);
      this.skins.set(key, skin);
    } catch (error) {
      console.error('could not bake the default character', error);
    }
  }
}
