import {
  FIRE,
  ROUND,
  fireFeedBox,
  getFireLevelBaseWood,
  getFireMaxFuel,
  getMaxFireLevel,
  type FireState,
  type Interaction,
  type InteractionKey,
} from '@ft/shared';
import type { Room, RoomInstance } from './types.ts';
import type { RoomPlayer } from '../simulation.ts';

type InstanceInteractions<TContext = unknown, TPlayer = unknown> = Map<InteractionKey, Interaction<TContext, TPlayer>>;

function calculateFireLevel(woodPool: number, expansionLevels: readonly number[]): number {
  let level = 1;
  let requiredWood = 0;
  let index = 0;

  while (index < expansionLevels.length) {
    requiredWood = requiredWood + expansionLevels[index];
    if (woodPool >= requiredWood) {
      level++;
    } else {
      break;
    }
    index++;
  }

  return level;
}

export function isFireLit(fire: FireState): boolean {
  return fire.level > 0;
}

//we are using this function to reset campfire. in game ending we need to display scoreboard, after that
//we are using this function to preapering for a new game (if room is closed, there is no fire!)
export function resetCampfire(fire: FireState): void {
  const initialMaxFuel = getFireMaxFuel(1);
  fire.level = 1;
  fire.woodPool = 0;
  fire.fuel = initialMaxFuel;
  fire.maxFuel = initialMaxFuel;
  fire.x = FIRE.x;
  fire.y = FIRE.y;
  fire.width = FIRE.size;
  fire.height = FIRE.size;
}

function refillFuelFromWood(fire: FireState, addedWood: number): void {
  const addedFuel = addedWood * FIRE.woodFuelAmount;
  fire.fuel = Math.min(fire.fuel + addedFuel, fire.maxFuel);
}

function upgradeFireLevel(fire: FireState, nextLevel: number): void {
  const maxLevel = getMaxFireLevel();
  fire.level = nextLevel;
  fire.maxFuel = getFireMaxFuel(nextLevel);
  fire.fuel = fire.maxFuel;
  if (nextLevel >= maxLevel) {
    fire.woodPool = getFireLevelBaseWood(maxLevel);
  }
}

//we are using this function when player press on E key on campfire.
//if fire not burning round already over
//if you press E on campfire it drops all the wood in inventory
//if fire is already at max level, just refill fuel from wood, no level up
export function feedCampfire(fire: FireState, addedWood: number): void {
  if (isFireLit(fire) === false || addedWood <= 0) {
    return;
  }

  if (fire.level >= getMaxFireLevel()) {
    refillFuelFromWood(fire, addedWood);
    return;
  }

  const previousLevel = fire.level;
  fire.woodPool = fire.woodPool + addedWood;
  const nextLevel = calculateFireLevel(fire.woodPool, FIRE.expansionLevels);
  if (nextLevel > previousLevel) {
    upgradeFireLevel(fire, nextLevel);
    return;
  }

  refillFuelFromWood(fire, addedWood);
}

// drains a raw amount of fire fuel, dropping fire levels or extinguishing at level 1
export function drainCampfireFuel(fire: FireState, amount: number): void {
  if (isFireLit(fire) === false || amount <= 0) {
    return;
  }

  let remainingFuel = fire.fuel - amount;
  while (remainingFuel <= 0) {
    if (fire.level <= 1) {
      fire.level = 0;
      fire.fuel = 0;
      fire.maxFuel = 0;
      fire.woodPool = 0;
      return;
    }

    fire.level--;
    fire.maxFuel = getFireMaxFuel(fire.level);
    fire.woodPool = getFireLevelBaseWood(fire.level);
    remainingFuel = fire.maxFuel + remainingFuel;
  }

  fire.fuel = remainingFuel;
}

// drains fire fuel each tick (faster at night); drops one level when fuel runs out, or extinguishes at level 1
export function stepCampfireFuel(fire: FireState, deltaSeconds: number, isNight: boolean): void {
  if (isFireLit(fire) === false || deltaSeconds <= 0) {
    return;
  }

  let drainPerSecond: number = FIRE.fuelDrainPerSecond;
  if (isNight === true) {
    drainPerSecond = drainPerSecond * ROUND.nightFuelDrainMultiplier;
  }

  drainCampfireFuel(fire, drainPerSecond * deltaSeconds);
}

// fire: the room's fire.. the feeding area follows its level
export function createCampfireInstance(fire: FireState): RoomInstance {
  const interactions: InstanceInteractions<Room, RoomPlayer> = new Map();

  interactions.set('e', {
    id: 'campfire-feed-wood',
    targetKind: 'campfire',
    key: 'e',
    strokeDuration: FIRE.interactionStrokeDuration,
    condition: (room, player) => {
      return isFireLit(room.fire) === true && player.inventory.wood > 0;
    },
    run: (room, player) => {
      const addedWood = player.inventory.wood;
      player.inventory.wood = 0;
      feedCampfire(room.fire, addedWood);
    },
  });

  return {
    x: FIRE.x,
    y: FIRE.y,
    get width() {
      return fireFeedBox(fire.level).width;
    },
    get height() {
      return fireFeedBox(fire.level).height;
    },
    id: 'fire',
    kind: 'campfire',
    interactions,
  };
}
