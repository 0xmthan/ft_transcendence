import type { Box, Interaction, InteractionKey, WorldInstance } from '@ft/shared';
import type { Room } from './rooms/types.ts';
import type { RoomPlayer } from './simulation.ts';


//TODO interactions Guide

type RoomInstance = WorldInstance<Room, RoomPlayer>;
type RoomInteraction = Interaction<Room, RoomPlayer>;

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

function resetPlayerStroke(player: RoomPlayer): void {
  player.activeInteractionKey = null;
  player.strokeAmountMs = 0;
}

//Making the collision system scalable has been deferred to future updates. If a more flexible collision system is to be designed later, this function should be modified, it needs to be capable of scanning multiple objects.
export function checkCollision(room: Room, targets: readonly RoomInstance[]): void
{
  for (const player of room.players.values()) {
    if (!player.connected)
    {
      player.interactionTarget = null;
      resetPlayerStroke(player);
      continue;
    }

    let matchedTarget: RoomInstance | null = null;
    for (const target of targets) {
      if (isOverlapping(player, target)) {
        matchedTarget = target;
        break;
      }
    }

    if (matchedTarget === null) {
      player.interactionTarget = null;
      resetPlayerStroke(player);
      continue;
    }

    if (player.interactionTarget?.id !== matchedTarget.id) {
      player.interactionTarget = matchedTarget;
      resetPlayerStroke(player);
    } else {
      player.interactionTarget = matchedTarget;
    }
  }
}

function findHeldInteraction(
  player: RoomPlayer,
  target: RoomInstance,
  room: Room,
): { key: InteractionKey; interaction: RoomInteraction } | null {
  for (const [key, interaction] of target.interactions.entries()) {
    if (!player.input[key]) {
      continue;
    }
    if (interaction.condition && !interaction.condition(room, player, target)) {
      continue;
    }
    return { key, interaction };
  }
  return null;
}

export function checkInteractions(room: Room, deltaMs: number): void
{
  for (const player of room.players.values()) {
    const target = player.interactionTarget;
    if (!player.connected || target === null) {
      player.interactionTarget = null;
      resetPlayerStroke(player);
      continue;
    }

    if (player.activeInteractionKey !== null) {
      const currentInteraction = target.interactions.get(player.activeInteractionKey);
      const stillHolding = player.input[player.activeInteractionKey] === true;
      const canContinue =
        currentInteraction !== undefined &&
        stillHolding &&
        (!currentInteraction.condition || currentInteraction.condition(room, player, target));

      if (!canContinue) {
        resetPlayerStroke(player);
      } else {
        player.strokeAmountMs += deltaMs;
        if (player.strokeAmountMs >= currentInteraction.strokeDuration) {
          currentInteraction.run(room, player, target);
          resetPlayerStroke(player);
        }
        continue;
      }
    }

    const started = findHeldInteraction(player, target, room);
    if (started !== null) {
      player.activeInteractionKey = started.key;
      player.strokeAmountMs = Math.min(deltaMs, started.interaction.strokeDuration);
      if (player.strokeAmountMs >= started.interaction.strokeDuration) {
        started.interaction.run(room, player, target);
        resetPlayerStroke(player);
      }
    }
  }
}