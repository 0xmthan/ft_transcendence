import type { Room } from "./rooms/types.ts";
import { type Box, type Interactable, type PlayerInteractionState } from "@ft/shared";

//TODO interactions Guide

//Making the collision system scalable has been deferred to future updates. If a more flexible collision system is to be designed later, this function should be modified, it needs to be capable of scanning multiple objects.
export function checkCollision(room: Room): void {
  for (const player of room.players.values()) {
    if (!isOverlapping(player, room.fire)) {
      player.interactionTarget = null;
      player.strokeAmountMs = 0;
      continue;
    }

    player.interactionTarget = {
      targetId: "campfire",
      kind: "campfire",
      progress: 0,
    };
  }
}

//it does magic, cuz math is magic
function isOverlapping(a: Box, b: Box): boolean {
  const aLeft = a.x - a.width / 2;
  const aRight = a.x + a.width / 2;
  const aTop = a.y - a.height / 2;
  const aBottom = a.y + a.height / 2;

  const bLeft = b.x - b.width / 2;
  const bRight = b.x + b.width / 2;
  const bTop = b.y - b.height / 2;
  const bBottom = b.y + b.height / 2;

  const overlapX = aLeft < bRight && aRight > bLeft;
  const overlapY = aTop < bBottom && aBottom > bTop;

  return overlapX && overlapY;
}