import {
  FIRE,
  RESOURCES,
  SNOW,
  movePlayer,
  snowRadius,
  fireObstacles,
  ROCK_RADIUS,
  SCENERY,
  SCENERY_VARIANTS,
  treeObstacles,
  type Obstacle,
  type HeldKeys,
  type PlayerInventory,
  type PlayerState,
  type Position,
  type ResourceKind,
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
  x: number;
  y: number;
  body_temp: number;
  exhausted: boolean;
  inventory: PlayerInventory;
  temperature: TemperatureMode;
  botCount: number;
  canAddBot: boolean;
  hitboxes: boolean;
  fireLevel: number;
}

function createPlayer(userId: number, username: string, { x, y }: Position): PlayerState {
  return {
    userId,
    username,
    x,
    y,
    connected: true,
    body_temp: FIRE.maxTemp,
    exhausted: false,
    inventory: { wood: 0, stone: 0 },
  };
}

// bots walk in a square, so every facing direction can be checked
function botKeys(time: number): HeldKeys {
  const side = Math.floor(time / BOT_TURN_SECONDS) % 4;
  return { right: side === 0, down: side === 1, left: side === 2, up: side === 3 };
}

// a world without a server, for testing art and mechanics; development only
// movement comes from @ft/shared, temperature and pickup copy apps/server/src/realtime (keep them the same)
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
  hitboxes = false;
  // which campfire drawing sits at the fire.. the others are shown above and below it
  fireLevel = 1;
  private temperature: TemperatureMode = 'normal';
  private nextResourceId = this.resources.length + 1;
  private time = 0;
  private sinceNotify = 0;
  private readonly listeners = new Set<() => void>();
  private view = this.createView();

  // the fire of the chosen level, the rocks and the tree trunks
  get obstacles(): Obstacle[] {
    return [
      ...fireObstacles(this.fireLevel),
      ...this.rocks.map((rock) => ({ ...rock, radius: ROCK_RADIUS })),
      ...this.trees,
    ];
  }

  // the fire level melts the snow back
  get snowRadius(): number {
    return snowRadius(this.fireLevel);
  }

  get players(): PlayerState[] {
    return [this.self, ...this.bots];
  }

  step(keys: HeldKeys, deltaSeconds: number) {
    const seconds = Math.min(deltaSeconds, MAX_STEP_SECONDS);
    this.time += seconds;
    this.move(this.self, keys, seconds);
    for (const bot of this.bots) this.move(bot, botKeys(this.time), seconds);
    for (const player of this.players) this.updateTemperature(player, seconds);
    this.collect();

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
    if (mode === 'normal') for (const player of this.players) player.body_temp = FIRE.maxTemp;
    for (const player of this.players) this.updateTemperature(player, 0);
    this.notify();
  }

  addBot() {
    if (this.bots.length >= MAX_BOTS) return;
    const index = this.bots.length;
    const position = { x: this.self.x + 60 * (index + 1), y: this.self.y + 40 };
    this.bots.push(createPlayer(SELF_ID + 1 + index, BOT_NAMES[index], position));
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

  emptyInventory() {
    this.self.inventory = { wood: 0, stone: 0 };
    this.notify();
  }

  setFireLevel(level: number) {
    this.fireLevel = level;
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
    const multiplier = player.exhausted ? FIRE.exhaustedSpeedMultiplier : 1;
    const next = movePlayer(player, keys, seconds, multiplier, this.obstacles);
    player.x = next.x;
    player.y = next.y;
  }

  private updateTemperature(player: PlayerState, seconds: number) {
    if (this.temperature === 'normal') {
      const nearFire = Math.hypot(player.x - FIRE.x, player.y - FIRE.y) <= FIRE.radius;
      const inSnow = Math.hypot(player.x - FIRE.x, player.y - FIRE.y) > this.snowRadius;
      const cooling = inSnow ? SNOW.coolPerSecond : FIRE.coolPerSecond;
      const change = (nearFire ? FIRE.heatPerSecond : -cooling) * seconds;
      player.body_temp = Math.min(Math.max(player.body_temp + change, FIRE.minTemp), FIRE.maxTemp);
    } else {
      player.body_temp = this.temperature === 'warm' ? FIRE.maxTemp : FIRE.minTemp;
    }
    player.exhausted = player.body_temp <= FIRE.minTemp;
  }

  private collect() {
    const { inventory, x, y } = this.self;
    this.resources = this.resources.filter((resource) => {
      if (inventory[resource.kind] >= RESOURCES.carryLimit[resource.kind]) return true;
      if (Math.hypot(resource.x - x, resource.y - y) > RESOURCES.pickupRadius) return true;
      inventory[resource.kind] += 1;
      return false;
    });
  }

  private notify() {
    this.sinceNotify = 0;
    this.view = this.createView();
    for (const listener of this.listeners) listener();
  }

  private createView(): DebugView {
    return {
      x: Math.round(this.self.x),
      y: Math.round(this.self.y),
      body_temp: this.self.body_temp,
      exhausted: this.self.exhausted,
      inventory: { ...this.self.inventory },
      temperature: this.temperature,
      botCount: this.bots.length,
      canAddBot: this.bots.length < MAX_BOTS,
      hitboxes: this.hitboxes,
      fireLevel: this.fireLevel,
    };
  }
}
