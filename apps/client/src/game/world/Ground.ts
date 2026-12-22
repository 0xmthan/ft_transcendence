import Phaser from 'phaser';
import { MAP, SNOW } from '@ft/shared';
import forestUrl from '../assets/ground-forest.png?no-inline';
import snowUrl from '../assets/ground-snow.png?no-inline';
import type { Perspective } from '../view/Perspective.ts';
import { createGroundMesh, placeGroundMesh } from './GroundMesh.ts';
import { SnowEdge } from './SnowEdge.ts';

const FOREST_KEY = 'ground-forest';
const SNOW_KEY = 'ground-snow';
const FOREST_MAP_KEY = 'ground-forest-map';
const SNOW_MAP_KEY = 'ground-snow-map';
// more = smoother perspective
const MESH_CELLS = 32;
const TILE_SCALE = 0.5;
const DEPTH = -1;
// how quickly the snow edge catches up when its radius changes
const EDGE_CATCH_UP = 3;

export function loadGround(scene: Phaser.Scene) {
  scene.load.image(FOREST_KEY, forestUrl);
  scene.load.image(SNOW_KEY, snowUrl);
}

// the forest, with the snow on top
export class Ground {
  private readonly scene: Phaser.Scene;
  private readonly meshes: Phaser.GameObjects.Mesh2D[];
  private readonly snow: Phaser.Textures.CanvasTexture;
  private readonly snowPixels: ImageData;
  private readonly edge = new SnowEdge(MAP.width, MAP.height);
  // the radius the edge is drawn at, and the one it moves to
  private shownRadius: number = SNOW.radius;
  private targetRadius: number = SNOW.radius;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.fillMap(FOREST_MAP_KEY, FOREST_KEY);
    this.snow = this.fillMap(SNOW_MAP_KEY, SNOW_KEY);
    this.snowPixels = this.snow.getContext().getImageData(0, 0, MAP.width, MAP.height);
    this.edge.paintAll(this.snowPixels, this.shownRadius);
    this.showSnow();
    this.meshes = [FOREST_MAP_KEY, SNOW_MAP_KEY].map((key) => createGroundMesh(scene, key, MESH_CELLS, DEPTH));
  }

  setSnowRadius(radius: number) {
    this.targetRadius = radius;
  }

  // eases the snow edge toward its target radius
  update(delta: number) {
    if (this.shownRadius === this.targetRadius) return;
    const from = this.shownRadius;
    const t = 1 - Math.exp((-EDGE_CATCH_UP * delta) / 1000);
    this.shownRadius += (this.targetRadius - from) * t;
    if (Math.abs(this.targetRadius - this.shownRadius) < 0.5) this.shownRadius = this.targetRadius;
    this.edge.paintChange(this.snowPixels, from, this.shownRadius);
    this.showSnow();
  }

  place(view: Perspective) {
    for (const mesh of this.meshes) placeGroundMesh(mesh, view, 0, 0, MAP.width, MESH_CELLS);
  }

  private showSnow() {
    this.snow.getContext().putImageData(this.snowPixels, 0, 0);
    this.snow.refresh();
  }

  // a map-sized canvas with the texture repeated over it
  private fillMap(key: string, tileKey: string) {
    const { textures } = this.scene;
    if (textures.exists(key)) textures.remove(key);
    const texture = textures.createCanvas(key, MAP.width, MAP.height)!;
    const ctx = texture.getContext();
    const tile = textures.get(tileKey).getSourceImage() as HTMLImageElement;
    ctx.scale(TILE_SCALE, TILE_SCALE);
    ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
    ctx.fillRect(0, 0, MAP.width / TILE_SCALE, MAP.height / TILE_SCALE);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    texture.refresh();
    return texture;
  }
}
