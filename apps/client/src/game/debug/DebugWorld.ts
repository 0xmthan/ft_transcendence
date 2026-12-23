import {
  FIRE,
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
// a slow frame or a hidden tab must not make players jump
const MAX_STEP_SECONDS = 0.1;

export type TemperatureMode = 'normal' | 'warm' | 'frozen';

export const PLACES = {
  fire: { x: FIRE.x + 120, y: FIRE.y },
  snow: { x: FIRE.x + SNOW.radius + 80, y: FIRE.y },
  corner: { x: 80, y: 80 },
} satisfies Record<string, Position>;

export interface DebugBotSummary {
  userId: number;
  username: string;
  x: number;
  y: number;
  body_temp: number;
  body_temp_rate: number;
  exhausted: boolean;
  outside_fire: boolean;
  torch: PlayerTorch;
  inventory: PlayerInventory;
  autoMove: boolean;
}

// what the panel and the HUD show
export interface DebugView {
  x: number;
  y: number;
  body_temp: number;
  exhausted: boolean;
  inventory: PlayerInventory;
  torch: PlayerTorch;
  outsideFire: boolean;
  temperature: TemperatureMode;
  botCount: number;
  canAddBot: boolean;
  hitboxes: boolean;
  temp_rate?: number;
  selectedBotId: number | null;
  selectedPlayer: PlayerState | null;
  botsPaused: boolean;
  bots: DebugBotSummary[];
}

export interface DebugBotSummary {
  userId: number;
  username: string;
  x: number;
  y: number;
  body_temp: number;
  body_temp_rate: number;
  exhausted: boolean;
  outside_fire: boolean;
  torch: PlayerTorch;
  inventory: PlayerInventory;
  autoMove: boolean;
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
    outside_fire: false,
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
  private temperature: TemperatureMode = 'normal';
  private nextResourceId = 1;
  private time = 0;
  private sinceNotify = 0;
  private readonly listeners = new Set<() => void>();
  private view = this.createView();
  private selectedId: number | null = null;
  private autoMove = true;
  private target: Position | null = null;
  private botsPaused = false;
  private battleBotsDownIds = new Set<number>();
  private readonly battleBotsDownIdsSet = new Set<number>();
  private viewBodyTempRates = new Map<number, number>();

  get players(): PlayerState[] {
    return [this.self, ...this.bots];
  }

  selectPlayer(userId: number | null) {
    this.selectedId = userId;
    this.notify();
  }

  selectBot(userId: number) {
    this.selectPlayer(userId);
  }

  toggleBotAutoMove() {
    if (this.autoMove) {
      this.target = null;
      this.autoMove = false;
    }
    this.notify();
  }

  toggleBotsPaused() {
    this.battleBotsDownIds.clear();
    this.notify();
  }

  setTarget(x: number, y: number) {
    if (this.selectedId !== null) {
      this.target = { x, y };
      this.notify();
    }
  }

  toggleTorch(userId: number) {
    const player = this.players.find((p) => p.userId === userId);
    if (player) player.torch.lit = !player.torch.lit;
    this.notify();
  }

  // DebugWorld step metodunda bot hareketini güncelliyoruz
  // ... (step içinde bot mantığı autoMove ve target'a göre güncellenecek)

  step(keys: HeldKeys, deltaSeconds: number) {
    const seconds = Math.min(deltaSeconds, MAX_STEP_SECONDS);
    this.time += seconds;
    this.move(this.self, keys, seconds);
    for (const bot of this.bots) {
      const keys = this.autoMove
        ? botKeys(this.time)
        : this.target && bot.userId === this.selectedId
          ? {
              up: bot.y > this.target.y,
              down: bot.y < this.target.y,
              left: bot.x > this.target.x,
              right: bot.x < this.target.x,
            }
          : { up: false, down: false, left: false, right: false };
      this.move(bot, keys, seconds);
      if (
        this.target &&
        bot.userId === this.selectedId &&
        Math.hypot(bot.x - this.target.x, bot.y - this.target.y) < 10
      )
        this.target = null;
    }
    for (const player of this.players) this.updateTemperature(player, seconds);
    this.collect();
    // ... rest of step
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

  private get selectedBotId(): number | null {
    return this.selectedId;
  }

  private createBotSummary(bot: PlayerState): DebugBotSummary {
    const isBotDisabled = this.battleBotsDownIds.has(bot.userId);
    return {
      userId: bot.userId,
      username: bot.username,
      x: Math.round(bot.x),
      y: Math.round(bot.y),
      body_temp: bot.body_temp,
      body_temp_rate: this.viewBodyTempRates.get(bot.userId) ?? 0,
      exhausted: bot.exhausted,
      outside_fire: bot.outside_fire,
      torch: { ...bot.torch },
      inventory: { ...bot.inventory },
      autoMove: !isBotDisabled,
    };
  }

  private move(player: PlayerState, keys: HeldKeys, seconds: number) {
    const next = movePlayer(player, keys, seconds, player.exhausted ? FIRE.exhaustedSpeedMultiplier : 1);
    player.x = next.x;
    player.y = next.y;
  }

  private updateTemperature(player: PlayerState, seconds: number) {
    const nearFire = Math.hypot(player.x - FIRE.x, player.y - FIRE.y) <= FIRE.radius;
    player.outside_fire = !nearFire;
    const oldTemp = player.body_temp;

    if (this.temperature === 'normal') {
      if (nearFire) {
        player.torch = { fuel: TORCH.fuelSeconds, lit: player.torch.lit };
      } else {
        const remainingFuel = Math.max(player.torch.fuel - seconds, 0);
        player.torch = { fuel: remainingFuel, lit: remainingFuel > 0 };
      }
      const cooling = isInSnow(player.x, player.y) ? SNOW.coolPerSecond : FIRE.coolPerSecond;
      const litMultiplier = player.torch.lit ? TORCH.warmthMultiplier : 1;
      const change = (nearFire ? FIRE.heatPerSecond : -cooling * litMultiplier) * seconds;
      player.body_temp = Math.min(Math.max(player.body_temp + change, FIRE.minTemp), FIRE.maxTemp);
    } else {
      player.body_temp = this.temperature === 'warm' ? FIRE.maxTemp : FIRE.minTemp;
    }
    player.exhausted = player.body_temp <= FIRE.minTemp;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (player as any).temp_rate = (player.body_temp - oldTemp) / (seconds || 0.1);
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
    const selectedPlayer =
      this.selectedId !== null ? this.players.find((p) => p.userId === this.selectedId) || null : null;
    return {
      x: Math.round(this.self.x),
      y: Math.round(this.self.y),
      body_temp: this.self.body_temp,
      exhausted: this.self.exhausted,
      inventory: { ...this.self.inventory },
      torch: { ...this.self.torch },
      outsideFire: this.self.outside_fire,
      temperature: this.temperature,
      botCount: this.bots.length,
      canAddBot: this.bots.length < MAX_BOTS,
      hitboxes: this.hitboxes,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      temp_rate: (this.self as any).temp_rate ?? 0,
      selectedBotId: this.selectedId,
      selectedPlayer,
      botsPaused: this.botsPaused,
      bots: this.bots.map((bot) => ({
        userId: bot.userId,
        username: bot.username,
        x: Math.round(bot.x),
        y: Math.round(bot.y),
        body_temp: bot.body_temp,
        body_temp_rate: this.viewBodyTempRates.get(bot.userId) ?? 0,
        exhausted: bot.exhausted,
        outside_fire: bot.outside_fire,
        torch: { ...bot.torch },
        inventory: { ...bot.inventory },
        autoMove: !this.battleBotsDownIds.has(bot.userId),
      })),
    };
  }
}
