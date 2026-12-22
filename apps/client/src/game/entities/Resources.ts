import Phaser from 'phaser';
import type { ResourceKind, WorldResource } from '@ft/shared';
import type { Perspective } from '../view/Perspective.ts';
import branch1Url from '../assets/branch-1.png?no-inline';
import branch2Url from '../assets/branch-2.png?no-inline';
import branch3Url from '../assets/branch-3.png?no-inline';
import stone1Url from '../assets/stone-1.png?no-inline';
import stone2Url from '../assets/stone-2.png?no-inline';
import stone3Url from '../assets/stone-3.png?no-inline';

// ground: where the piece touches the ground in the picture, from its top
const ART: Record<ResourceKind, { key: string; urls: string[]; scale: number; ground: number }> = {
  // a forked branch, a short thick stick and a long twiggy branch
  wood: { key: 'branch', urls: [branch1Url, branch2Url, branch3Url], scale: 0.5, ground: 0.75 },
  // a round stone, a flat slab and a pile of pebbles
  stone: { key: 'stone', urls: [stone1Url, stone2Url, stone3Url], scale: 0.55, ground: 0.9 },
};

const artKey = (kind: ResourceKind, variant: number) => `${ART[kind].key}-${variant + 1}`;

export function loadResources(scene: Phaser.Scene) {
  for (const kind of ['wood', 'stone'] as const) {
    ART[kind].urls.forEach((url, variant) => scene.load.image(artKey(kind, variant), url));
  }
}

//draws a single wood or stone piece on the ground with a dark outline so it stands out on both snow and dark ground
//client only draws what the server sends in snapshot.resources, it never runs pickup logic locally
//returns the phaser shape handle so the map can destroy it later when the piece is collected
function createResourceShape(scene: Phaser.Scene, resource: WorldResource): Phaser.GameObjects.Image {
  // the id picks the variant and which way it points, so every player sees the same piece
  const { urls, ground } = ART[resource.kind];
  return scene.add
    .image(resource.x, resource.y, artKey(resource.kind, resource.id % urls.length))
    .setOrigin(0.5, ground)
    .setFlipX(Math.floor(resource.id / urls.length) % 2 === 1);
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
  private readonly byId = new Map<number, Phaser.GameObjects.Image>();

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
        shape.setData('kind', resource.kind);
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
      shape.setPosition(at.x, at.y).setDepth(at.y);
      // drawn standing up like the rocks
      shape.setScale(ART[shape.getData('kind') as ResourceKind].scale * at.scale);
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
