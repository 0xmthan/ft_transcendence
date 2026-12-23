import { randomInt } from 'node:crypto';
import { FIRE, MAP, RESOURCES, isInSnow, type Position, type ResourceKind, type WorldResource } from '@ft/shared';
import type { PendingRespawn, Room } from './rooms/types.ts';
import type { RoomPlayer } from './simulation.ts';
import { getFireRadius } from '@ft/shared';

const MAX_STRICT_SPAWN_ATTEMPTS = 50;
const MAX_FALLBACK_SPAWN_ATTEMPTS = 50;

//checks that a candidate position keeps at least minSpacing px distance from every existing resource
function isFarEnoughFromExisting(candidate: Position, existing: WorldResource[]): boolean {
  const minSpacingSq = RESOURCES.minSpacing * RESOURCES.minSpacing;
  let index = 0;

  while (index < existing.length) {
    const resource = existing[index];
    const deltaX = resource.x - candidate.x;
    const deltaY = resource.y - candidate.y;
    const distanceSq = deltaX * deltaX + deltaY * deltaY;
    if (distanceSq < minSpacingSq) {
      return false;
    }
    index++;
  }

  return true;
}

//generates a random integer coordinate inside the map keeping edgeMargin px away from borders
function pickRandomMapPosition(): Position {
  const minX = RESOURCES.edgeMargin;
  const maxX = MAP.width - RESOURCES.edgeMargin;
  const minY = RESOURCES.edgeMargin;
  const maxY = MAP.height - RESOURCES.edgeMargin;

  return {
    x: randomInt(minX, maxX + 1),
    y: randomInt(minY, maxY + 1),
  };
}

//picks a spawn position outside the fire warming ring, favoring the snow zone based on snowSpawnChance
//falls back to any valid position outside the fire ring if strict zone/spacing attempts run out
function pickResourcePosition(existing: WorldResource[], fireRadius: number): Position | null {
  const wantSnow = Math.random() < RESOURCES.snowSpawnChance;
  let attempt = 0;

  while (attempt < MAX_STRICT_SPAWN_ATTEMPTS) {
    const candidate = pickRandomMapPosition();
    const distanceToFire = Math.hypot(candidate.x - FIRE.x, candidate.y - FIRE.y);
    const inSnowZone = isInSnow(candidate.x, candidate.y);

    if (
      distanceToFire > fireRadius &&
      inSnowZone === wantSnow &&
      isFarEnoughFromExisting(candidate, existing) === true
    ) {
      return candidate;
    }
    attempt++;
  }

  let fallbackAttempt = 0;
  while (fallbackAttempt < MAX_FALLBACK_SPAWN_ATTEMPTS) {
    const candidate = pickRandomMapPosition();
    const distanceToFire = Math.hypot(candidate.x - FIRE.x, candidate.y - FIRE.y);

    if (distanceToFire > fireRadius) {
      return candidate;
    }
    fallbackAttempt++;
  }

  return null;
}

//counts how many resources of the given kind are currently lying on the map
function countResourcesByKind(resources: WorldResource[], kind: ResourceKind): number {
  let count = 0;
  let index = 0;

  while (index < resources.length) {
    if (resources[index].kind === kind) {
      count++;
    }
    index++;
  }

  return count;
}

//finds the closest connected player within pickupRadius who still has inventory space for this resource kind
//using closest distance ensures fair pickup if two players reach the same piece on the same tick
function findClosestCollector(resource: WorldResource, playerList: RoomPlayer[]): RoomPlayer | null {
  const pickupRadiusSq = RESOURCES.pickupRadius * RESOURCES.pickupRadius;
  const carryLimit = RESOURCES.carryLimit[resource.kind];

  let bestPlayer: RoomPlayer | null = null;
  let bestDistanceSq = Number.POSITIVE_INFINITY;
  let index = 0;

  while (index < playerList.length) {
    const player = playerList[index];
    index++;

    if (player.connected === false) {
      continue;
    }
    if (player.inventory[resource.kind] >= carryLimit) {
      continue;
    }

    const deltaX = player.x - resource.x;
    const deltaY = player.y - resource.y;
    const distanceSq = deltaX * deltaX + deltaY * deltaY;

    if (distanceSq <= pickupRadiusSq && distanceSq < bestDistanceSq) {
      bestDistanceSq = distanceSq;
      bestPlayer = player;
    }
  }

  return bestPlayer;
}

//checks every resource on the map for automatic pickup by connected players
//collected pieces are removed immediately and scheduled in room.pendingRespawns instead of setTimeout
function collectResources(room: Room, now: number): void {
  if (room.resources.length === 0 || room.players.size === 0) {
    return;
  }

  const playerList = Array.from(room.players.values());
  const remainingResources: WorldResource[] = [];
  const respawnDelayMs = RESOURCES.respawnSeconds * 1000;
  let index = 0;

  while (index < room.resources.length) {
    const resource = room.resources[index];
    const collector = findClosestCollector(resource, playerList);

    if (collector !== null) {
      collector.inventory[resource.kind] = collector.inventory[resource.kind] + 1;
      room.pendingRespawns.push({
        kind: resource.kind,
        spawnAt: now + respawnDelayMs,
      });
    } else {
      remainingResources.push(resource);
    }

    index++;
  }

  room.resources = remainingResources;
}

//spawns a single resource of the given kind into room.resources with a unique monotonically increasing id
function spawnSingleResource(room: Room, kind: ResourceKind, fireRadius: number): void {
  const position = pickResourcePosition(room.resources, fireRadius);
  if (position === null) {
    return;
  }

  const resource: WorldResource = {
    id: room.nextResourceId,
    kind,
    x: position.x,
    y: position.y,
  };

  room.nextResourceId++;
  room.resources.push(resource);
}

//spawns queued resources whose respawn timestamp has passed while respecting maxOnMap limits
function respawnResources(room: Room, now: number, fireRadius: number = getFireRadius(room.fire.level)): void {
  if (room.pendingRespawns.length === 0) {
    return;
  }

  const remainingRespawns: PendingRespawn[] = [];
  let index = 0;

  while (index < room.pendingRespawns.length) {
    const entry = room.pendingRespawns[index];
    if (entry.spawnAt > now) {
      remainingRespawns.push(entry);
    } else {
      const currentCount = countResourcesByKind(room.resources, entry.kind);
      if (currentCount < RESOURCES.maxOnMap[entry.kind]) {
        spawnSingleResource(room, entry.kind, fireRadius);
      }
    }
    index++;
  }

  room.pendingRespawns = remainingRespawns;
}

//spawns the initial wood and stone pieces when a new room is created
export function initializeRoomResources(room: Room, fireRadius: number = getFireRadius(room.fire.level)): void {
  let woodIndex = 0;
  while (woodIndex < RESOURCES.maxOnMap.wood) {
    spawnSingleResource(room, 'wood', fireRadius);
    woodIndex++;
  }

  let stoneIndex = 0;
  while (stoneIndex < RESOURCES.maxOnMap.stone) {
    spawnSingleResource(room, 'stone', fireRadius);
    stoneIndex++;
  }
}

//runs once per room tick: handles automatic resource pickups and processes due respawns
export function updateRoomResources(
  room: Room,
  now: number,
  fireRadius: number = getFireRadius(room.fire.level),
): void {
  collectResources(room, now);
  respawnResources(room, now, fireRadius);
}
