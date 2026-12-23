import {
  FIRE,
  MAP,
  PLAYER,
  RESOURCES,
  SNOW,
  TORCH,
  isInSnow,
  movePlayer,
  type HeldKeys,
  type PlayerInventory,
  type PlayerState,
  type PlayerTorch,
  type Position,
  type ResourceKind,
  type WorldResource,
} from '@ft/shared';

const SELF_ID = 1;
const MAX_BOTS = 3;
const BOT_NAMES = ['Bot one', 'Bot two', 'Bot three'];
const BOT_TURN_SECONDS = 1.5;
const BOT_TARGET_STOP_DISTANCE = 6;
const BOT_TARGET_AXIS_DEADZONE = 1;
// a slow frame or a hidden tab must not make players jump
const MAX_STEP_SECONDS = 0.1;
const NOTIFY_SECONDS = 0.1;

export type TemperatureMode = 'normal' | 'warm' | 'frozen';

export interface DebugBotSummary {
  userId: number;
  username: string;
  x: number;
  y: number;
  body_temp: number;
  body_temp_rate: number;
  temperatureMode: TemperatureMode;
  bodyTempOverride: boolean;
  exhausted: boolean;
  outside_fire: boolean;
  torch: PlayerTorch;
  torchOverride: boolean;
  inventory: PlayerInventory;
  autoMove: boolean;
  hasTarget: boolean;
  isMerged: boolean;
}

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
  body_temp_rate: number;
  temperatureMode: TemperatureMode;
  bodyTempOverride: boolean;
  exhausted: boolean;
  inventory: PlayerInventory;
  torch: PlayerTorch;
  torchOverride: boolean;
  outsideFire: boolean;
  isMerged: boolean;
  botCount: number;
  bots: DebugBotSummary[];
  canAddBot: boolean;
  selectedBotId: number | null;
  botsPaused: boolean;
  hitboxes: boolean;
  resourceCount: number;
}

function isInFire(x: number, y: number): boolean {
  return Math.hypot(x - FIRE.x, y - FIRE.y) <= FIRE.radius;
}

function advanceTorch(torch: PlayerTorch, nearFire: boolean, seconds: number): PlayerTorch {
  if (nearFire) {
    return { fuel: TORCH.fuelSeconds, lit: true };
  }
  const fuel = Math.max(torch.fuel - seconds, 0);
  return { fuel, lit: fuel > 0 };
}

function findMergedTorchIds(players: PlayerState[]): Set<number> {
  const merged = new Set<number>();
  const radiusSq = TORCH.mergeRadius * TORCH.mergeRadius;

  for (let i = 0; i < players.length; i += 1) {
    const first = players[i];
    if (!first.connected || !first.torch.lit) continue;
    for (let j = i + 1; j < players.length; j += 1) {
      const second = players[j];
      if (!second.connected || !second.torch.lit) continue;
      const dx = first.x - second.x;
      const dy = first.y - second.y;
      if (dx * dx + dy * dy <= radiusSq) {
        merged.add(first.userId);
        merged.add(second.userId);
      }
    }
  }

  return merged;
}

function getBodyTemperatureRate(x: number, y: number, torchLit: boolean, isMerged: boolean): number {
  if (isInFire(x, y)) return FIRE.heatPerSecond;
  const coolPerSecond = isInSnow(x, y) ? SNOW.coolPerSecond : FIRE.coolPerSecond;
  const torchMultiplier = torchLit ? TORCH.warmthMultiplier : 1;
  const mergedMultiplier = isMerged ? TORCH.mergedWarmthMultiplier : 1;
  return -coolPerSecond * torchMultiplier * mergedMultiplier;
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
    outside_fire: !isInFire(x, y),
    inventory: { wood: 0, stone: 0 },
    torch: { fuel: TORCH.fuelSeconds, lit: true },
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
  resources: WorldResource[] = [];
  hitboxes = false;
  private nextResourceId = 1;
  private time = 0;
  private sinceNotify = 0;
  private selectedBotId: number | null = null;
  private botsPaused = false;
  private mergedIds = new Set<number>();
  private readonly botTargets = new Map<number, Position>();
  private readonly torchOverrides = new Map<number, boolean>();
  private readonly temperatureModes = new Map<number, TemperatureMode>();
  private readonly bodyTempOverrides = new Map<number, number>();
  private readonly bodyTempRates = new Map<number, number>();
  private readonly autoMoveDisabled = new Set<number>();
  private readonly listeners = new Set<() => void>();
  private view = this.createView();

  get players(): PlayerState[] {
    return [this.self, ...this.bots];
  }

  getBotTargets(): Position[] {
    return Array.from(this.botTargets.values(), (target) => ({ x: target.x, y: target.y }));
  }

  step(keys: HeldKeys, deltaSeconds: number) {
    const seconds = Math.min(deltaSeconds, MAX_STEP_SECONDS);
    this.time += seconds;
    this.move(this.self, keys, seconds);

    for (const bot of this.bots) {
      const target = this.botTargets.get(bot.userId);
      if (target !== undefined) {
        this.moveBotToward(bot, target, seconds);
        continue;
      }
      if (this.botsPaused) continue;
      if (!this.autoMoveDisabled.has(bot.userId)) {
        this.move(bot, botKeys(this.time), seconds);
      }
    }

    this.mergedIds = findMergedTorchIds(this.players);
    for (const player of this.players) {
      this.updateTemperature(player, seconds, this.mergedIds);
    }
    this.collect();

    this.sinceNotify += seconds;
    if (this.sinceNotify >= NOTIFY_SECONDS) this.notify();
  }

  teleport({ x, y }: Position) {
    this.self.x = x;
    this.self.y = y;
    this.refreshTemperatures();
    this.notify();
  }

  setTemperatureMode(userId: number, mode: TemperatureMode) {
    const player = this.findPlayer(userId);
    if (player === null) return;
    this.temperatureModes.set(userId, mode);
    this.bodyTempOverrides.delete(userId);
    if (mode === 'normal') {
      player.body_temp = FIRE.maxTemp;
    }
    this.refreshTemperatures();
    this.notify();
  }

  addBot() {
    if (this.bots.length >= MAX_BOTS) return;
    const index = this.bots.length;
    const position = { x: this.self.x + 60 * (index + 1), y: this.self.y + 40 };
    this.bots.push(createPlayer(SELF_ID + 1 + index, BOT_NAMES[index], position));
    this.refreshTemperatures();
    this.notify();
  }

  removeBots() {
    for (const bot of this.bots) {
      this.torchOverrides.delete(bot.userId);
      this.temperatureModes.delete(bot.userId);
      this.bodyTempOverrides.delete(bot.userId);
      this.bodyTempRates.delete(bot.userId);
      this.autoMoveDisabled.delete(bot.userId);
    }
    this.bots.length = 0;
    this.botTargets.clear();
    this.selectedBotId = null;
    this.refreshTemperatures();
    this.notify();
  }

  toggleBotAutoMove(userId: number) {
    if (this.findPlayer(userId) === null) return;
    if (this.autoMoveDisabled.has(userId)) {
      this.autoMoveDisabled.delete(userId);
    } else {
      this.autoMoveDisabled.add(userId);
    }
    this.notify();
  }

  setBodyTemp(userId: number, temp: number) {
    const player = this.findPlayer(userId);
    if (player === null) return;
    const clamped = Math.min(Math.max(temp, FIRE.minTemp), FIRE.maxTemp);
    this.bodyTempOverrides.set(userId, clamped);
    player.body_temp = clamped;
    player.exhausted = clamped <= FIRE.minTemp;
    this.bodyTempRates.set(userId, 0);
    this.notify();
  }

  resetBodyTemp(userId: number) {
    const player = this.findPlayer(userId);
    if (player === null) return;
    this.temperatureModes.delete(userId);
    this.bodyTempOverrides.delete(userId);
    this.refreshTemperatures();
    this.notify();
  }

  // non-destructive toggle: preserves existing fuel unless the torch is completely empty
  setTorchLit(userId: number, lit: boolean) {
    const player = this.findPlayer(userId);
    if (player === null) return;
    this.torchOverrides.set(userId, lit);
    const fuel = lit ? (player.torch.fuel > 0 ? player.torch.fuel : TORCH.fuelSeconds) : player.torch.fuel;
    player.torch = { fuel, lit };
    this.refreshTemperatures();
    this.notify();
  }

  refillTorch(userId: number) {
    const player = this.findPlayer(userId);
    if (player === null) return;
    player.torch = { fuel: TORCH.fuelSeconds, lit: true };
    this.torchOverrides.delete(userId);
    this.refreshTemperatures();
    this.notify();
  }

  resetTorch(userId: number) {
    if (this.findPlayer(userId) === null) return;
    this.torchOverrides.delete(userId);
    this.refreshTemperatures();
    this.notify();
  }

  resetAllOverrides() {
    this.torchOverrides.clear();
    this.temperatureModes.clear();
    this.bodyTempOverrides.clear();
    this.botTargets.clear();
    this.refreshTemperatures();
    this.notify();
  }

  gatherBotsNearSelf() {
    const spacing = Math.max(40, TORCH.mergeRadius * 0.5);
    this.bots.forEach((bot, index) => {
      const angle = (index * 2 * Math.PI) / Math.max(this.bots.length, 1);
      bot.x = Math.min(
        Math.max(this.self.x + Math.cos(angle) * spacing, PLAYER.width / 2),
        MAP.width - PLAYER.width / 2,
      );
      bot.y = Math.min(
        Math.max(this.self.y + Math.sin(angle) * spacing, PLAYER.height / 2),
        MAP.height - PLAYER.height / 2,
      );
      this.botTargets.delete(bot.userId);
    });
    this.refreshTemperatures();
    this.notify();
  }

  selectBot(userId: number | null) {
    if (userId !== null && !this.bots.some((bot) => bot.userId === userId)) return;
    this.selectedBotId = userId;
    this.notify();
  }

  toggleBotsPaused() {
    this.botsPaused = !this.botsPaused;
    this.notify();
  }

  clearBotTargets(userId?: number) {
    if (userId !== undefined) {
      this.botTargets.delete(userId);
    } else {
      this.botTargets.clear();
    }
    this.notify();
  }

  // moves the selected bot to the clicked point, or all bots when none is selected
  moveBotsTo(point: Position) {
    if (this.bots.length === 0) return;
    const minX = PLAYER.width / 2;
    const maxX = MAP.width - PLAYER.width / 2;
    const minY = PLAYER.height / 2;
    const maxY = MAP.height - PLAYER.height / 2;
    const target = {
      x: Math.min(Math.max(point.x, minX), maxX),
      y: Math.min(Math.max(point.y, minY), maxY),
    };

    for (const bot of this.bots) {
      if (this.selectedBotId !== null && bot.userId !== this.selectedBotId) continue;
      this.botTargets.set(bot.userId, target);
    }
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
    this.notify();
  }

  emptyInventory() {
    this.self.inventory = { wood: 0, stone: 0 };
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

  private findPlayer(userId: number): PlayerState | null {
    if (userId === this.self.userId) return this.self;
    return this.bots.find((bot) => bot.userId === userId) ?? null;
  }

  private refreshTemperatures() {
    this.mergedIds = findMergedTorchIds(this.players);
    for (const player of this.players) {
      this.updateTemperature(player, 0, this.mergedIds);
    }
  }

  private move(player: PlayerState, keys: HeldKeys, seconds: number) {
    const next = movePlayer(player, keys, seconds, player.exhausted ? FIRE.exhaustedSpeedMultiplier : 1);
    player.x = next.x;
    player.y = next.y;
  }

  private moveBotToward(bot: PlayerState, target: Position, seconds: number) {
    const deltaX = target.x - bot.x;
    const deltaY = target.y - bot.y;
    if (Math.hypot(deltaX, deltaY) <= BOT_TARGET_STOP_DISTANCE) {
      this.botTargets.delete(bot.userId);
      return;
    }

    const keys: HeldKeys = {
      left: deltaX < -BOT_TARGET_AXIS_DEADZONE,
      right: deltaX > BOT_TARGET_AXIS_DEADZONE,
      up: deltaY < -BOT_TARGET_AXIS_DEADZONE,
      down: deltaY > BOT_TARGET_AXIS_DEADZONE,
    };
    this.move(bot, keys, seconds);

    if (Math.hypot(target.x - bot.x, target.y - bot.y) <= BOT_TARGET_STOP_DISTANCE) {
      this.botTargets.delete(bot.userId);
    }
  }

  private updateTemperature(player: PlayerState, seconds: number, mergedIds: Set<number>) {
    const nearFire = isInFire(player.x, player.y);
    player.outside_fire = !nearFire;

    const torchOverride = this.torchOverrides.get(player.userId);
    if (torchOverride !== undefined) {
      player.torch = { fuel: player.torch.fuel, lit: torchOverride };
    } else {
      player.torch = advanceTorch(player.torch, nearFire, seconds);
    }

    const tempOverride = this.bodyTempOverrides.get(player.userId);
    if (tempOverride !== undefined) {
      player.body_temp = tempOverride;
      this.bodyTempRates.set(player.userId, 0);
      player.exhausted = player.body_temp <= FIRE.minTemp;
      return;
    }

    const mode = this.temperatureModes.get(player.userId) ?? 'normal';
    if (mode === 'normal') {
      const rate = getBodyTemperatureRate(player.x, player.y, player.torch.lit, mergedIds.has(player.userId));
      this.bodyTempRates.set(player.userId, rate);
      player.body_temp = Math.min(Math.max(player.body_temp + rate * seconds, FIRE.minTemp), FIRE.maxTemp);
    } else {
      this.bodyTempRates.set(player.userId, 0);
      player.body_temp = mode === 'warm' ? FIRE.maxTemp : FIRE.minTemp;
    }
    player.exhausted = player.body_temp <= FIRE.minTemp;
  }

  private collect() {
    const { inventory, x, y } = this.self;
    let collected = false;
    this.resources = this.resources.filter((resource) => {
      if (inventory[resource.kind] >= RESOURCES.carryLimit[resource.kind]) return true;
      if (Math.hypot(resource.x - x, resource.y - y) > RESOURCES.pickupRadius) return true;
      inventory[resource.kind] += 1;
      collected = true;
      return false;
    });
    if (collected) this.notify();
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
      body_temp_rate: this.bodyTempRates.get(this.self.userId) ?? 0,
      temperatureMode: this.temperatureModes.get(this.self.userId) ?? 'normal',
      bodyTempOverride: this.bodyTempOverrides.has(this.self.userId),
      exhausted: this.self.exhausted,
      inventory: { ...this.self.inventory },
      torch: { ...this.self.torch },
      torchOverride: this.torchOverrides.has(this.self.userId),
      outsideFire: this.self.outside_fire,
      isMerged: this.mergedIds.has(this.self.userId),
      temperatureModeSelf: undefined,
      botCount: this.bots.length,
      bots: this.bots.map((bot) => ({
        userId: bot.userId,
        username: bot.username,
        x: Math.round(bot.x),
        y: Math.round(bot.y),
        body_temp: bot.body_temp,
        body_temp_rate: this.bodyTempRates.get(bot.userId) ?? 0,
        temperatureMode: this.temperatureModes.get(bot.userId) ?? 'normal',
        bodyTempOverride: this.bodyTempOverrides.has(bot.userId),
        exhausted: bot.exhausted,
        outside_fire: bot.outside_fire,
        torch: { ...bot.torch },
        torchOverride: this.torchOverrides.has(bot.userId),
        inventory: { ...bot.inventory },
        autoMove: !this.autoMoveDisabled.has(bot.userId),
        hasTarget: this.botTargets.has(bot.userId),
        isMerged: this.mergedIds.has(bot.userId),
      })),
      canAddBot: this.bots.length < MAX_BOTS,
      selectedBotId: this.selectedBotId,
      botsPaused: this.botsPaused,
      hitboxes: this.hitboxes,
      resourceCount: this.resources.length,
    } as DebugView;
  }
}
