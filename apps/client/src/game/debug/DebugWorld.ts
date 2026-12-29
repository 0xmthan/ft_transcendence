import {
  FIRE,
  HEALTH,
  HUDDLE,
  RESOURCES,
  ROUND,
  SNOW,
  TORCH,
  updateTorch,
  PLAYER,
  fireFeedBox,
  getFireLevelBaseWood,
  getFireProgress,
  getFireMaxFuel,
  getCarryLimit,
  getFireRadius,
  getRoundState,
  getSpeedMultiplier,
  isInSnow,
  movePlayer,
  snowRadius,
  fireObstacles,
  ROCK_RADIUS,
  SCENERY,
  SCENERY_VARIANTS,
  treeObstacles,
  type DuelState,
  type FireState,
  type Obstacle,
  type HeldKeys,
  type HotbarSlot,
  type PlayerInventory,
  type PlayerState,
  type Position,
  type ResourceKind,
  type RoomMode,
  type RoundPhase,
  type RoundState,
  type SceneryPiece,
  type WorldResource,
} from '@ft/shared';

const SELF_ID = 1;
const MAX_BOTS = 3;
const BOT_NAMES = ['Bot one', 'Bot two', 'Bot three'];
const BOT_TURN_SECONDS = 1.5;
// a slow frame or a hidden tab must not make players jump
const MAX_STEP_SECONDS = 0.1;
const NOTIFY_SECONDS = 0.1;

export type TemperatureMode = 'normal' | 'warm' | 'frozen';

export const PLACES = {
  fire: { x: FIRE.x + 120, y: FIRE.y },
  snow: { x: FIRE.x + SNOW.radius + 80, y: FIRE.y },
  corner: { x: 80, y: 80 },
} satisfies Record<string, Position>;

// what the panel and the HUD show
export interface DebugView {
  userId: number;
  mode: RoomMode;
  x: number;
  y: number;
  body_temp: number;
  exhausted: boolean;
  sprinting: boolean;
  sprintRemainingMs: number;
  sprintCooldownMs: number;
  health: number;
  inventory: PlayerInventory;
  torch: PlayerState['torch'];
  lanternOn: boolean;
  selectedSlot: HotbarSlot;
  temperature: TemperatureMode;
  botCount: number;
  canAddBot: boolean;
  hitboxes: boolean;
  interactionTarget: PlayerState['interactionTarget'];
  fire: FireState;
  round: RoundState;
  duel: DuelState | null;
  pauseRemainingSeconds: number | null;
  players: PlayerState[];
}

function createPlayer(userId: number, username: string, { x, y }: Position): PlayerState {
  return {
    userId,
    username,
    characterHash: null,
    x,
    y,
    connected: true,
    body_temp: FIRE.maxTemp,
    health: HEALTH.max,
    huddling: false,
    sprinting: false,
    sprintRemainingMs: 0,
    sprintCooldownMs: 0,
    exhausted: false,
    inventory: { wood: 0, stone: 0 },
    interactionTarget: null,
    torch: null,
    lanternOn: false,
    selectedSlot: null,
  };
}

function hasNearbyPlayer(player: PlayerState, allPlayers: PlayerState[]): boolean {
  const maxDistanceSq = HUDDLE.radius * HUDDLE.radius;
  let index = 0;

  while (index < allPlayers.length) {
    const other = allPlayers[index];
    index++;

    if (other.userId === player.userId || other.connected === false) {
      continue;
    }

    const deltaX = other.x - player.x;
    const deltaY = other.y - player.y;
    if (deltaX * deltaX + deltaY * deltaY <= maxDistanceSq) {
      return true;
    }
  }

  return false;
}

// bots walk in a square, so every facing direction can be checked
function botKeys(time: number): HeldKeys {
  const side = Math.floor(time / BOT_TURN_SECONDS) % 4;
  return { right: side === 0, down: side === 1, left: side === 2, up: side === 3, e: false, shift: false };
}

// a world without a server, for testing art and mechanics; development only
// movement comes from @ft/shared, temperature, pickup and feeding the fire copy apps/server/src/realtime (keep them the same)
export class DebugWorld {
  readonly selfId = SELF_ID;
  readonly self = createPlayer(SELF_ID, 'You', PLACES.fire);
  readonly bots: PlayerState[] = [];
  resources: WorldResource[] = (['wood', 'stone'] as const).flatMap((kind, column) =>
    [-110, 0, 110].map((dy, row) => ({
      id: column * 3 + row + 1,
      kind,
      x: PLACES.fire.x + 230 + column * 130,
      y: PLACES.fire.y + dy,
    })),
  );
  readonly rocks: readonly Position[] = [{ x: PLACES.fire.x + 50, y: PLACES.fire.y + 90 }];
  readonly scenery: readonly SceneryPiece[] = (['tree', 'bush'] as const).flatMap((kind) =>
    Array.from({ length: SCENERY_VARIANTS }, (_, variant) => ({
      kind,
      variant,
      x: PLACES.fire.x + 140 + variant * (kind === 'tree' ? 170 : 130),
      y: PLACES.fire.y + (kind === 'tree' ? -330 : 280),
    })),
  );
  private readonly trees = treeObstacles([...SCENERY, ...this.scenery]);
  // its level also picks the campfire drawing.. the others are shown above and below it
  readonly fire: FireState = {
    level: 1,
    woodPool: 0,
    fuel: getFireMaxFuel(1),
    maxFuel: getFireMaxFuel(1),
    x: FIRE.x,
    y: FIRE.y,
    width: FIRE.size,
    height: FIRE.size,
  };
  round = getRoundState(0, ROUND.defaultPhaseDurationSeconds);
  hitboxes = false;
  private temperature: TemperatureMode = 'normal';
  private nextResourceId = this.resources.length + 1;
  private time = 0;
  private sinceNotify = 0;
  private readonly listeners = new Set<() => void>();
  private view = this.createView();

  // the fire of the chosen level, the rocks and the tree trunks
  get obstacles(): Obstacle[] {
    return [
      ...fireObstacles(this.fire.level),
      ...this.rocks.map((rock) => ({ ...rock, radius: ROCK_RADIUS })),
      ...this.trees,
    ];
  }

  // the fire level melts the snow back
  get snowRadius(): number {
    return snowRadius(this.fire.level);
  }

  get players(): PlayerState[] {
    return [this.self, ...this.bots];
  }

  step(keys: HeldKeys, deltaSeconds: number) {
    const seconds = Math.min(deltaSeconds, MAX_STEP_SECONDS);
    this.time += seconds;
    this.move(this.self, keys, seconds);
    for (const bot of this.bots) this.move(bot, botKeys(this.time), seconds);
    const allPlayers = this.players;
    for (const player of allPlayers) this.updateTemperature(player, allPlayers, seconds);
    this.collect();
    this.feedFire(keys.e, seconds);

    this.sinceNotify += seconds;
    if (this.sinceNotify >= NOTIFY_SECONDS) this.notify();
  }

  teleport({ x, y }: Position) {
    this.self.x = x;
    this.self.y = y;
    this.notify();
  }

  setTemperature(mode: TemperatureMode) {
    this.temperature = mode;
    // leave the frozen state right away instead of waiting to warm up
    const allPlayers = this.players;
    if (mode === 'normal') for (const player of allPlayers) player.body_temp = FIRE.maxTemp;
    for (const player of allPlayers) this.updateTemperature(player, allPlayers, 0);
    this.notify();
  }

  addBot() {
    if (this.bots.length >= MAX_BOTS) return;
    const index = this.bots.length;
    const position = { x: this.self.x + 60 * (index + 1), y: this.self.y + 40 };
    // bots hold their lantern, to check lights that merge
    this.bots.push({
      ...createPlayer(SELF_ID + 1 + index, BOT_NAMES[index], position),
      lanternOn: true,
    });
    this.notify();
  }

  removeBots() {
    this.bots.length = 0;
    this.notify();
  }

  // drops a piece just outside the pickup distance, each one at a different angle
  dropResource(kind: ResourceKind) {
    const id = this.nextResourceId++;
    const distance = RESOURCES.pickupRadius + 30;
    this.resources.push({
      id,
      kind,
      x: this.self.x + Math.cos(id) * distance,
      y: this.self.y + Math.sin(id) * distance,
    });
  }

  readonly setLantern = (on: boolean) => {
    this.self.lanternOn = on;
    this.notify();
  };

  readonly selectSlot = (slot: HotbarSlot) => {
    this.self.selectedSlot = slot;
    this.notify();
  };

  emptyInventory() {
    this.self.inventory = { wood: 0, stone: 0 };
    this.notify();
  }

  setFireLevel(level: number) {
    this.fire.level = level;
    this.fire.woodPool = getFireLevelBaseWood(level);
    this.fire.maxFuel = getFireMaxFuel(level);
    this.fire.fuel = this.fire.maxFuel;
    this.notify();
  }

  setPhase(phase: RoundPhase) {
    const seconds = ROUND.defaultPhaseDurationSeconds;
    this.round = getRoundState(phase === 'night' ? seconds : 0, seconds);
    this.notify();
  }

  toggleHitboxes() {
    this.hitboxes = !this.hitboxes;
    this.notify();
  }

  // for useSyncExternalStore
  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly getView = () => this.view;

  private move(player: PlayerState, keys: HeldKeys, seconds: number) {
    const next = movePlayer(player, keys, seconds, getSpeedMultiplier(player.body_temp), this.obstacles);
    player.x = next.x;
    player.y = next.y;
  }

  private updateTemperature(player: PlayerState, allPlayers: PlayerState[], seconds: number) {
    const nearFire = Math.hypot(player.x - FIRE.x, player.y - FIRE.y) <= getFireRadius(this.fire.level);
    const huddling = nearFire === false && hasNearbyPlayer(player, allPlayers);
    player.huddling = huddling;

    player.torch = updateTorch(player.torch, player.lanternOn, seconds);

    if (this.temperature === 'normal') {
      let cooling: number = FIRE.coolPerSecond;
      if (isInSnow(player.x, player.y, this.fire.level) === true) {
        cooling = SNOW.coolPerSecond;
      }
      if (this.round.phase === 'night') {
        cooling = cooling * ROUND.nightCoolMultiplier;
      }
      if (huddling === true) {
        cooling = cooling * HUDDLE.coolMultiplier;
      }
      if (player.torch.lit === true) {
        cooling = cooling * TORCH.warmthMultiplier;
      }
      let change = -cooling * seconds;
      if (nearFire === true) {
        change = FIRE.heatPerSecond * seconds;
      }
      player.body_temp = Math.min(Math.max(player.body_temp + change, FIRE.minTemp), FIRE.maxTemp);
    } else {
      player.body_temp = this.temperature === 'warm' ? FIRE.maxTemp : FIRE.minTemp;
    }
    if (player.body_temp <= FIRE.minTemp) {
      player.health = Math.max(player.health - HEALTH.freezeDamagePerSecond * seconds, HEALTH.min);
    }
    if (nearFire === true && player.body_temp > HEALTH.healTempThreshold) {
      player.health = Math.min(player.health + HEALTH.healPerSecond * seconds, HEALTH.max);
    }
    player.exhausted = player.body_temp <= FIRE.minTemp;
  }

  private collect() {
    const { inventory, x, y } = this.self;
    this.resources = this.resources.filter((resource) => {
      if (inventory[resource.kind] >= getCarryLimit(resource.kind, this.fire.level)) return true;
      if (Math.hypot(resource.x - x, resource.y - y) > RESOURCES.pickupRadius) return true;
      inventory[resource.kind] += 1;
      return false;
    });
  }

  private feedFire(holding: boolean, seconds: number) {
    const { self, fire } = this;
    const box = fireFeedBox(fire.level);
    const inReach =
      Math.abs(self.x - box.x) < (PLAYER.width + box.width) / 2 &&
      Math.abs(self.y - box.y) < (PLAYER.height + box.height) / 2;
    if (!inReach) {
      self.interactionTarget = null;
      return;
    }
    const { wood } = self.inventory;
    let progress = 0;
    if (holding && wood > 0) {
      progress = (self.interactionTarget?.progress ?? 0) + (seconds * 1000) / FIRE.interactionStrokeDuration;
    }
    self.interactionTarget = { targetId: 'fire', kind: 'campfire', progress: progress >= 1 ? 0 : progress };
    if (progress < 1) return;

    self.inventory.wood = 0;
    const { level, requiredWood } = getFireProgress(fire.woodPool);
    if (requiredWood !== null) fire.woodPool += wood;
    const next = getFireProgress(fire.woodPool).level;
    if (next > level) {
      const { woodPool } = fire;
      this.setFireLevel(next);
      // the leftover counts for the next level, like on the server
      if (getFireProgress(woodPool).requiredWood !== null) fire.woodPool = woodPool;
    } else fire.fuel = Math.min(fire.fuel + wood * FIRE.woodFuelAmount, fire.maxFuel);
    this.notify();
  }

  private notify() {
    this.sinceNotify = 0;
    this.view = this.createView();
    for (const listener of this.listeners) listener();
  }

  private createView(): DebugView {
    return {
      userId: this.selfId,
      mode: 'coop',
      x: Math.round(this.self.x),
      y: Math.round(this.self.y),
      body_temp: this.self.body_temp,
      health: this.self.health,
      exhausted: this.self.exhausted,
      sprinting: false,
      sprintRemainingMs: 0,
      sprintCooldownMs: 0,
      inventory: { ...this.self.inventory },
      torch: this.self.torch,
      lanternOn: this.self.lanternOn,
      selectedSlot: this.self.selectedSlot,
      temperature: this.temperature,
      botCount: this.bots.length,
      canAddBot: this.bots.length < MAX_BOTS,
      hitboxes: this.hitboxes,
      interactionTarget: this.self.interactionTarget,
      fire: { ...this.fire },
      round: this.round,
      duel: null,
      pauseRemainingSeconds: null,
      players: this.players.map((player) => ({ ...player })),
    };
  }
}
