import {
  FIRE,
  HEALTH,
  RESOURCES,
  SCENERY,
  TREE_TRUNK_RADIUS,
  getCarryLimit,
  getFireRadius,
  getMaxResourceOnMap,
  snowRadius,
  type Position,
  type ResourceKind,
  type WorldResource,
} from '@ft/shared';
import type { PendingRespawn, Room } from './rooms/types.ts';
import type { RoomPlayer } from './simulation.ts';

const MAX_SPAWN_ATTEMPTS = 50;
//px around a tree where its picture covers the ground
const HIDDEN_BY_TREE = { halfWidth: 80, behind: 250 };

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

//picks a random point between two distances from the fire, spread evenly over that ring
function pickPositionInRing(minRadius: number, maxRadius: number): Position {
  const minSq = minRadius * minRadius;
  const maxSq = maxRadius * maxRadius;
  const distance = Math.sqrt(minSq + Math.random() * (maxSq - minSq));
  const angle = Math.random() * 2 * Math.PI;

  return {
    x: Math.round(FIRE.x + Math.cos(angle) * distance),
    y: Math.round(FIRE.y + Math.sin(angle) * distance),
  };
}

//trees are drawn standing up, so a piece just behind one (smaller y) can't be seen
function isHiddenByTree(candidate: Position): boolean {
  return SCENERY.some(
    (piece) =>
      piece.kind === 'tree' &&
      Math.abs(piece.x - candidate.x) < HIDDEN_BY_TREE.halfWidth &&
      candidate.y > piece.y - HIDDEN_BY_TREE.behind &&
      candidate.y < piece.y + TREE_TRUNK_RADIUS,
  );
}

//picks a spawn position in the forest around the fire or in the snow just past its edge, based on snowSpawnChance
//both zones move outward as the fire grows, so there is always enough within reach
//falls back to any position in the zone if the spacing and tree checks run out of attempts
function pickResourcePosition(
  kind: ResourceKind,
  existing: WorldResource[],
  fireRadius: number,
  fireLevel: number,
): Position {
  const snowEdge = snowRadius(fireLevel);
  let snowChance: number = RESOURCES.snowSpawnChance;
  if (kind === 'stone') {
    snowChance = RESOURCES.stoneSnowSpawnChance;
  }
  const wantSnow = Math.random() < snowChance;
  const minRadius = wantSnow ? snowEdge : fireRadius;
  const maxRadius = wantSnow ? snowEdge + RESOURCES.snowReach : snowEdge;
  let attempt = 0;

  while (attempt < MAX_SPAWN_ATTEMPTS) {
    const candidate = pickPositionInRing(minRadius, maxRadius);
    if (isFarEnoughFromExisting(candidate, existing) === true && isHiddenByTree(candidate) === false) {
      return candidate;
    }
    attempt++;
  }

  return pickPositionInRing(minRadius, maxRadius);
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
function findClosestCollector(resource: WorldResource, playerList: RoomPlayer[], fireLevel: number): RoomPlayer | null {
  const pickupRadiusSq = RESOURCES.pickupRadius * RESOURCES.pickupRadius;
  const carryLimit = getCarryLimit(resource.kind, fireLevel);

  let bestPlayer: RoomPlayer | null = null;
  let bestDistanceSq = Number.POSITIVE_INFINITY;
  let index = 0;

  while (index < playerList.length) {
    const player = playerList[index];
    index++;

    if (player.connected === false || player.health <= HEALTH.min) {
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
    const collector = findClosestCollector(resource, playerList, room.fire.level);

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
  const position = pickResourcePosition(kind, room.resources, fireRadius, room.fire.level);
  const resource: WorldResource = {
    id: room.nextResourceId,
    kind,
    x: position.x,
    y: position.y,
  };

  room.nextResourceId++;
  room.resources.push(resource);
}

function resolveResourcePlayerCount(room: Room): number {
  if (room.matchPlayerCount > 0) {
    return room.matchPlayerCount;
  }
  return Math.max(room.players.size, 1);
}

//spawns queued resources whose respawn timestamp has passed while respecting maxOnMap limits
function respawnResources(room: Room, now: number, fireRadius: number = getFireRadius(room.fire.level)): void {
  if (room.pendingRespawns.length === 0) {
    return;
  }

  const playerCount = resolveResourcePlayerCount(room);
  const remainingRespawns: PendingRespawn[] = [];
  let index = 0;

  while (index < room.pendingRespawns.length) {
    const entry = room.pendingRespawns[index];
    if (entry.spawnAt > now) {
      remainingRespawns.push(entry);
    } else {
      const currentCount = countResourcesByKind(room.resources, entry.kind);
      const maxCount = getMaxResourceOnMap(entry.kind, playerCount);
      if (currentCount < maxCount) {
        spawnSingleResource(room, entry.kind, fireRadius);
      }
    }
    index++;
  }

  room.pendingRespawns = remainingRespawns;
}

//spawns the initial wood and stone pieces when a new room is created
export function initializeRoomResources(room: Room, fireRadius: number = getFireRadius(room.fire.level)): void {
  const playerCount = resolveResourcePlayerCount(room);
  const maxWood = getMaxResourceOnMap('wood', playerCount);
  const maxStone = getMaxResourceOnMap('stone', playerCount);

  let woodIndex = 0;
  while (woodIndex < maxWood) {
    spawnSingleResource(room, 'wood', fireRadius);
    woodIndex++;
  }

  let stoneIndex = 0;
  while (stoneIndex < maxStone) {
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
