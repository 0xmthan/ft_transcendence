import Phaser from 'phaser';
import { MAP, SNOW } from '@ft/shared';
import forestUrl from '../assets/ground-forest.png?no-inline';
import snowUrl from '../assets/ground-snow.png?no-inline';
import type { Perspective } from '../view/Perspective.ts';
import { createGroundMesh, placeGroundMesh } from './GroundMesh.ts';
import { addSnowEdge, type SnowEdge } from './SnowEdgeFilter.ts';

const FOREST_KEY = 'ground-forest';
const SNOW_KEY = 'ground-snow';
// the textures are 1024 px and shown at half size, so they repeat every 512 px
const TILE = 512;
// more = smoother perspective
const CELLS = 96;
const DEPTH = -1;
// px per second the snow edge melts back (or grows) when its radius changes
const MELT_SPEED = 50;

export function loadGround(scene: Phaser.Scene) {
  scene.load.image(FOREST_KEY, forestUrl);
  scene.load.image(SNOW_KEY, snowUrl);
}

// the forest and the snow both cover the whole map.. the snow is hidden near the fire
export class Ground {
  private readonly meshes: Phaser.GameObjects.Mesh2D[];
  private readonly edge: SnowEdge;
  private targetRadius: number = SNOW.radius;

  constructor(scene: Phaser.Scene, view: Perspective) {
    this.meshes = [FOREST_KEY, SNOW_KEY].map((key) => createGroundMesh(scene, key, CELLS, DEPTH, MAP.width / TILE));
    this.edge = addSnowEdge(this.meshes[1], view);
  }

  // where the snow edge is right now, while it melts
  get snowRadius() {
    return this.edge.radius;
  }

  setSnowRadius(radius: number) {
    this.targetRadius = radius;
  }

  // for a new match.. no melting, the edge is there right away
  resetSnowRadius(radius: number) {
    this.targetRadius = radius;
    this.edge.radius = radius;
  }

  // moves the snow edge slowly toward its target radius
  update(delta: number) {
    const step = (MELT_SPEED * delta) / 1000;
    const left = this.targetRadius - this.edge.radius;
    this.edge.radius = Math.abs(left) <= step ? this.targetRadius : this.edge.radius + Math.sign(left) * step;
  }

  place(view: Perspective) {
    for (const mesh of this.meshes) placeGroundMesh(mesh, view, 0, 0, MAP.width, CELLS);
  }
}
