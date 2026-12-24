import Phaser from 'phaser';
import type { Perspective } from '../view/Perspective.ts';
import glow1 from '../assets/fire-glow-1.png?no-inline';
import glow2 from '../assets/fire-glow-2.png?no-inline';
import glow3 from '../assets/fire-glow-3.png?no-inline';
import glow4 from '../assets/fire-glow-4.png?no-inline';
import { createGroundMesh, placeGroundMesh } from './GroundMesh.ts';

const GLOWS = [glow1, glow2, glow3, glow4];

const RADII = [250, 350, 450, 550];
const CELLS = 8;

const glowKey = (level: number) => `fire-glow-${level}`;

export function loadFireGlow(scene: Phaser.Scene) {
  GLOWS.forEach((url, i) => scene.load.image(glowKey(i + 1), url));
}

// the light of the fire, lying on the ground and flickering
export class FireGlow {
  private readonly mesh: Phaser.GameObjects.Mesh2D;
  private level = -1;

  constructor(scene: Phaser.Scene, level: number) {
    this.mesh = createGroundMesh(scene, glowKey(Math.max(1, level)), CELLS, -0.5).setBlendMode(Phaser.BlendModes.ADD);
    this.setLevel(level);
  }

  setLevel(level: number) {
    if (level === this.level) return;
    this.level = level;
    if (level <= 0) {
      this.mesh.setVisible(false);
      return;
    }
    this.mesh.setVisible(true);
    this.mesh.setTexture(glowKey(level));
  }

  // x, y: the fire on the ground.. time: ms, for the flicker
  place(view: Perspective, x: number, y: number, time: number) {
    if (this.level <= 0) {
      return;
    }
    const flicker = Math.sin(time * 0.007) * 0.5 + Math.sin(time * 0.019 + 1) * 0.3 + Math.sin(time * 0.041 + 2) * 0.2;
    const radius = RADII[this.level - 1] * 1.2 * (1 + flicker * 0.02);
    placeGroundMesh(this.mesh, view, x - radius, y - radius, radius * 2, CELLS);
    this.mesh.setAlpha(0.88 + flicker * 0.12);
  }
}
