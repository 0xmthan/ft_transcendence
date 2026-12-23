import Phaser from 'phaser';
import type { Perspective } from '../view/Perspective.ts';

// repeat: how many times the picture is repeated across.. only works for pictures whose size is a power of 2
export function createGroundMesh(scene: Phaser.Scene, key: string, cells: number, depth: number, repeat = 1) {
  const vertices: number[] = [];
  const indices: number[] = [];
  const row = cells + 1;
  for (let y = 0; y <= cells; y++) {
    for (let x = 0; x <= cells; x++) vertices.push(0, 0, (x / cells) * repeat, (y / cells) * repeat);
  }
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const a = y * row + x;
      indices.push(a, a + 1, a + row, 0, a + 1, a + row + 1, a + row, 0);
    }
  }
  const mesh = scene.add.mesh2d(0, 0, key, vertices, indices).setDepth(depth);
  mesh.buildOrderedIndices(0, true);
  return mesh;
}

// x, y: the top left corner on the ground.. size: its width and height on the ground
export function placeGroundMesh(
  mesh: Phaser.GameObjects.Mesh2D,
  view: Perspective,
  x: number,
  y: number,
  size: number,
  cells: number,
) {
  const step = size / cells;
  for (let row = 0; row <= cells; row++) {
    for (let col = 0; col <= cells; col++) {
      const at = view.project(x + col * step, y + row * step);
      const k = (row * (cells + 1) + col) * 4;
      mesh.vertices[k] = at.x;
      mesh.vertices[k + 1] = at.y;
    }
  }
}
