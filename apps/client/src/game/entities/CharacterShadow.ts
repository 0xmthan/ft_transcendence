import Phaser from 'phaser';

const KEY = 'character-shadow';
const RADIUS = 32;

// the soft shadow at the feet.. the baked pictures have none
export function createCharacterShadow(scene: Phaser.Scene): Phaser.GameObjects.Image {
  if (!scene.textures.exists(KEY)) {
    const texture = scene.textures.createCanvas(KEY, RADIUS * 2, RADIUS * 2)!;
    const context = texture.getContext();
    const gradient = context.createRadialGradient(RADIUS, RADIUS, 0, RADIUS, RADIUS, RADIUS);
    gradient.addColorStop(0, 'rgba(12, 16, 32, 0.4)');
    gradient.addColorStop(0.5, 'rgba(12, 16, 32, 0.3)');
    gradient.addColorStop(1, 'rgba(12, 16, 32, 0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, RADIUS * 2, RADIUS * 2);
    texture.refresh();
  }
  return scene.add.image(0, 0, KEY).setDepth(-0.3);
}
