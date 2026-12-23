import { FIRE, type Interaction, type InteractionKey } from "@ft/shared";
import type { Room, RoomInstance } from "./types.ts";
import type { RoomPlayer } from "../simulation.ts";

type InstanceInteractions<TContext = unknown, TPlayer = unknown> = Map<
  InteractionKey,
  Interaction<TContext, TPlayer>
>;

function calculateFireLevel(woodPool: number, expansionLevels: readonly number[]): number {
  let level = 1;
  let requiredWood = 0;

  for (const stepCost of expansionLevels) {
    requiredWood += stepCost;
    if (woodPool >= requiredWood) {
      level += 1;
    } else {
      break;
    }
  }

  return level;
}

export function createCampfireInstance(): RoomInstance {

  const interactions: InstanceInteractions<Room, RoomPlayer> = new Map();

  interactions.set('e', {
    id: 'campfire-feed-wood',
    targetKind: 'campfire',
    key: 'e',
    strokeDuration: FIRE.interactionStrokeDuration,
    condition: (_room, player) => {
      return player.inventory.wood > 0;
    },
run: (room, player) => {
      const addedWood = player.inventory.wood;
      room.fire.woodPool += addedWood;
      player.inventory.wood = 0;
      room.fire.level = calculateFireLevel(room.fire.woodPool, FIRE.expansionLevels);
    },
  });

  return {
    x: FIRE.x,
    y: FIRE.y,
    width: FIRE.size * 1.5,
    height: FIRE.size * 1.5,
    id: 'fire',
    kind: 'campfire',
    interactions,
  };
}
