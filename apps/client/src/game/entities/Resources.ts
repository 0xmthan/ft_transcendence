import Phaser from 'phaser';
import type { WorldResource } from '@ft/shared';
import { color } from '../utils/color.ts';
import type { Perspective } from '../view/Perspective.ts';

const WOOD_FILL = '#8d5524';
const WOOD_STROKE = '#3e2723';
const WOOD_WIDTH = 26;
const WOOD_HEIGHT = 10;
const WOOD_ROTATION = -0.2;

const STONE_FILL = '#94a3b8';
const STONE_STROKE = '#334155';
const STONE_RADIUS = 9;

//draws a single wood or stone piece on the ground with a dark outline so it stands out on both snow and dark ground
//client only draws what the server sends in snapshot.resources, it never runs pickup logic locally
//returns the phaser shape handle so the map can destroy it later when the piece is collected
function createResourceShape(scene: Phaser.Scene, resource: WorldResource): Phaser.GameObjects.Shape {
  if (resource.kind === 'wood') {
    const piece = scene.add.rectangle(resource.x, resource.y, WOOD_WIDTH, WOOD_HEIGHT, color(WOOD_FILL));
    piece.setStrokeStyle(2, color(WOOD_STROKE));
    piece.setRotation(WOOD_ROTATION);
    return piece;
  }

  const piece = scene.add.circle(resource.x, resource.y, STONE_RADIUS, color(STONE_FILL));
  piece.setStrokeStyle(2, color(STONE_STROKE));
  return piece;
}

//checks whether a given resource id still exists inside the latest server snapshot array
//plain linear scan with a while loop and index++ because the map only holds up to 18 pieces at once
//if it returns false we know someone picked it up and we must destroy its phaser object
function containsResourceId(resources: WorldResource[], targetId: number): boolean {
  let index = 0;
  while (index < resources.length) {
    if (resources[index].id === targetId) {
      return true;
    }
    index++;
  }
  return false;
}

//manages all ground resource shapes for the current room, keyed by server resource id
//think of byId like a C++ std::unordered_map<int, Shape*> that owns the rendered objects
//sync adds newly spawned pieces and destroys collected ones, clear frees everything when leaving a room
export class Resources {
  private readonly scene: Phaser.Scene;
  private readonly byId = new Map<number, Phaser.GameObjects.Shape>();

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  //reconciles the rendered map shapes with the latest server resource list from GameSnapshot
  //first loop creates shapes for any new ids, second loop destroys shapes whose ids disappeared
  //doing it by id means untouched pieces stay in place without flickering or recreating objects 30 times a second
  sync(resources: WorldResource[]): void {
    let index = 0;
    while (index < resources.length) {
      const resource = resources[index];
      if (this.byId.has(resource.id) === false) {
        const shape = createResourceShape(this.scene, resource);
        shape.setData('ground', { x: resource.x, y: resource.y });
        this.byId.set(resource.id, shape);
      }
      index++;
    }

    const existingIds = Array.from(this.byId.keys());
    let removeIndex = 0;
    while (removeIndex < existingIds.length) {
      const resourceId = existingIds[removeIndex];
      if (containsResourceId(resources, resourceId) === false) {
        const shape = this.byId.get(resourceId);
        if (shape !== undefined) {
          shape.destroy();
        }
        this.byId.delete(resourceId);
      }
      removeIndex++;
    }
  }

  place(view: Perspective): void {
    for (const shape of this.byId.values()) {
      const ground = shape.getData('ground') as { x: number; y: number };
      const at = view.project(ground.x, ground.y);
      shape.setPosition(at.x, at.y).setScale(at.scale, at.groundScaleY).setDepth(at.y);
    }
  }

  //destroys every ground resource object and empties the map when the player leaves a room
  //similar to freeing every element in a container before clearing it in C/C++
  //prevents leftover wood or stone sprites from staying behind on the menu background
  clear(): void {
    const shapes = Array.from(this.byId.values());
    let index = 0;
    while (index < shapes.length) {
      shapes[index].destroy();
      index++;
    }
    this.byId.clear();
  }
}
