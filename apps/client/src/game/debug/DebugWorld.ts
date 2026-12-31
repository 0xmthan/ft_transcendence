import {
  ENEMIES,
  ENEMY_SPAWN,
  FIRE,
  HEALTH,
  HUDDLE,
  PLAYER,
  RESOURCES,
  ROCK_RADIUS,
  ROUND,
  SCENERY,
  SCENERY_VARIANTS,
  SNOW,
  SNOWBALL,
  SNOWBALL_MODES,
  STONE,
  TORCH,
  fireFeedBox,
  fireObstacles,
  fireSolidRadius,
  getCarryLimit,
  getFireLevelBaseWood,
  getFireMaxFuel,
  getFireProgress,
  getFireRadius,
  getRoundState,
  getSpeedMultiplier,
  hitsObstacle,
  isInSnow,
  isInsideMap,
  movePlayer,
  normalizeSnowballDirection,
  resolveCirclePosition,
  snowRadius,
  treeObstacles,
  updateTorch,
  type DuelState,
  type EnemyKind,
  type EnemyState,
  type FireState,
  type HeldKeys,
  type HotbarSlot,
  type Obstacle,
  type PlayerInventory,
  type PlayerState,
  type Position,
  type ProjectileKind,
  type ResourceKind,
  type RoomMode,
  type RoundPhase,
  type RoundState,
  type SceneryPiece,
  type SnowballHitEvent,
  type SnowballState,
  type WorldResource,
} from '@ft/shared';

const SELF_ID = 1;
const MAX_BOTS = 3;
const BOT_NAMES = ['Bot one', 'Bot two', 'Bot three'];
const BOT_TURN_SECONDS = 1.5;
// a slow frame or a hidden tab must not make players jump
const MAX_STEP_SECONDS = 0.1;
const NOTIFY_SECONDS = 0.1;
const MAX_PROJECTILE_STEP = 12;
const WANDER_MIN_MS = 2800;
const WANDER_MAX_MS = 5200;
const WANDER_ARRIVAL_RADIUS = 24;
const MITE_PATROL_SPEED_MULTIPLIER = 0.65;
const BLOCKED_STEP_THRESHOLD = 0.25;

export type TemperatureMode = 'normal' | 'warm' | 'frozen';

export const PLACES = {
  fire: { x: FIRE.x + 120, y: FIRE.y },
  snow: { x: FIRE.x + SNOW.radius + 80, y: FIRE.y },
  corner: { x: 80, y: 80 },
} satisfies Record<string, Position>;

interface DebugProjectile {
  id: number;
  ownerUserId: number;
  kind: ProjectileKind;
  radius: number;
  maxRange: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dirX: number;
  dirY: number;
  distanceTraveled: number;
  enemyDamage: number;
  enemyKnockbackSpeed: number;
}

interface DebugEnemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  radius: number;
  health: number;
  maxHealth: number;
  attackingFire: boolean;
  lastAttackAt: number;
  knockbackVx: number;
  knockbackVy: number;
  knockbackRemainingMs: number;
  wanderTargetX: number;
  wanderTargetY: number;
  nextWanderAt: number;
}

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
  enemyCount: number;
  hitboxes: boolean;
  interactionTarget: PlayerState['interactionTarget'];
  fire: FireState;
  fireUnderAttack: boolean;
  boss: { remaining: number; total: number; health: number; maxHealth: number } | null;
  round: RoundState;
  duel: DuelState | null;
  pauseRemainingSeconds: number | null;
  players: PlayerState[];
}

function createPlayer(userId: number, username: string, { x, y }: Position): PlayerState {
  return {
    userId,
    username,
    avatar: null,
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

function pickWanderDurationMs(): number {
  return WANDER_MIN_MS + Math.random() * (WANDER_MAX_MS - WANDER_MIN_MS);
}

function pickPointInRing(minRadius: number, maxRadius: number): Position {
  const safeMin = Math.max(minRadius, 0);
  const safeMax = Math.max(maxRadius, safeMin + 1);
  const minSq = safeMin * safeMin;
  const maxSq = safeMax * safeMax;
  const distance = Math.sqrt(minSq + Math.random() * (maxSq - minSq));
  const angle = Math.random() * Math.PI * 2;
  return {
    x: FIRE.x + Math.cos(angle) * distance,
    y: FIRE.y + Math.sin(angle) * distance,
  };
}

function toSnowballState(projectile: DebugProjectile): SnowballState {
  return {
    id: projectile.id,
    ownerUserId: projectile.ownerUserId,
    kind: projectile.kind,
    x: Math.round(projectile.x * 100) / 100,
    y: Math.round(projectile.y * 100) / 100,
    vx: Math.round(projectile.vx * 100) / 100,
    vy: Math.round(projectile.vy * 100) / 100,
  };
}

function toEnemyState(enemy: DebugEnemy): EnemyState {
  return {
    id: enemy.id,
    kind: enemy.kind,
    x: Math.round(enemy.x * 100) / 100,
    y: Math.round(enemy.y * 100) / 100,
    health: Math.round(enemy.health * 100) / 100,
    maxHealth: enemy.maxHealth,
    attackingFire: enemy.attackingFire,
  };
}

// a world without a server, for testing art and mechanics; development only
// movement comes from @ft/shared; temperature, pickup, feeding, projectiles and enemies mirror apps/server/src/realtime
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
  private projectiles: DebugProjectile[] = [];
  private nextProjectileId = 1;
  private lastThrowAt = 0;
  private pendingHits: SnowballHitEvent[] = [];
  private debugEnemies: DebugEnemy[] = [];
  private nextEnemyId = 1;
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

  // projectiles fly over the campfire, so only rocks and tree trunks block them
  get projectileObstacles(): Obstacle[] {
    return [...this.rocks.map((rock) => ({ ...rock, radius: ROCK_RADIUS })), ...this.trees];
  }

  // the fire level melts the snow back
  get snowRadius(): number {
    return snowRadius(this.fire.level);
  }

  get players(): PlayerState[] {
    return [this.self, ...this.bots];
  }

  get snowballs(): SnowballState[] {
    const states: SnowballState[] = [];
    let index = 0;
    while (index < this.projectiles.length) {
      states.push(toSnowballState(this.projectiles[index]));
      index++;
    }
    return states;
  }

  get enemies(): EnemyState[] {
    const states: EnemyState[] = [];
    let index = 0;
    while (index < this.debugEnemies.length) {
      states.push(toEnemyState(this.debugEnemies[index]));
      index++;
    }
    return states;
  }

  drainHits(): SnowballHitEvent[] {
    if (this.pendingHits.length === 0) {
      return [];
    }
    const drained = this.pendingHits;
    this.pendingHits = [];
    return drained;
  }

  step(keys: HeldKeys, deltaSeconds: number) {
    const seconds = Math.min(deltaSeconds, MAX_STEP_SECONDS);
    const now = performance.now();
    this.time += seconds;
    this.move(this.self, keys, seconds);
    for (const bot of this.bots) this.move(bot, botKeys(this.time), seconds);
    this.stepProjectiles(seconds);
    this.stepEnemies(seconds, now);
    const allPlayers = this.players;
    for (const player of allPlayers) {
      player.torch = updateTorch(player.torch, player.lanternOn, seconds);
    }
    for (const player of allPlayers) this.updateTemperature(player, allPlayers, seconds);
    this.collect();
    this.feedFire(keys.e, seconds);

    this.sinceNotify += seconds;
    if (this.sinceNotify >= NOTIFY_SECONDS) this.notify();
  }

  throwProjectile(dirX: number, dirY: number, kind: ProjectileKind): void {
    if (this.self.health <= HEALTH.min) {
      return;
    }

    const direction = normalizeSnowballDirection(dirX, dirY);
    if (direction === null) {
      return;
    }

    if (kind === 'stone' && this.self.inventory.stone <= 0) {
      return;
    }

    let cooldownMs: number = SNOWBALL.cooldownMs;
    if (kind === 'stone') {
      cooldownMs = STONE.cooldownMs;
    }

    const now = performance.now();
    if (now - this.lastThrowAt < cooldownMs) {
      return;
    }

    let speed: number = SNOWBALL.speed;
    let radius: number = SNOWBALL.radius;
    let maxRange: number = SNOWBALL.maxRange;
    let enemyDamage: number = SNOWBALL_MODES.coop.enemyDamage;
    let enemyKnockbackSpeed: number = SNOWBALL_MODES.coop.enemyKnockbackSpeed;

    if (kind === 'stone') {
      this.self.inventory.stone = this.self.inventory.stone - 1;
      speed = STONE.speed;
      radius = STONE.radius;
      maxRange = STONE.maxRange;
      enemyDamage = STONE.enemyDamage;
      enemyKnockbackSpeed = STONE.enemyKnockbackSpeed;
    }

    this.lastThrowAt = now;
    this.projectiles.push({
      id: this.nextProjectileId,
      ownerUserId: this.self.userId,
      kind,
      radius,
      maxRange,
      x: this.self.x,
      y: this.self.y,
      vx: direction.x * speed,
      vy: direction.y * speed,
      dirX: direction.x,
      dirY: direction.y,
      distanceTraveled: 0,
      enemyDamage,
      enemyKnockbackSpeed,
    });
    this.nextProjectileId++;
    this.notify();
  }

  spawnEnemy(kind: EnemyKind): void {
    const config = ENEMIES[kind];
    const angle = (this.nextEnemyId * 1.15) % (Math.PI * 2);
    let spawnCandidate: Position = {
      x: this.self.x + Math.cos(angle) * 210,
      y: this.self.y + Math.sin(angle) * 210,
    };
    if (kind === 'stalker') {
      spawnCandidate = {
        x: FIRE.x + Math.cos(angle) * (getFireRadius(this.fire.level) + 140),
        y: FIRE.y + Math.sin(angle) * (getFireRadius(this.fire.level) + 140),
      };
    }

    const position = resolveCirclePosition(spawnCandidate, config.radius, this.obstacles);
    const wanderTarget = pickPointInRing(getFireRadius(this.fire.level) + 100, this.snowRadius + 160);
    this.debugEnemies.push({
      id: this.nextEnemyId,
      kind,
      x: position.x,
      y: position.y,
      radius: config.radius,
      health: config.maxHealth,
      maxHealth: config.maxHealth,
      attackingFire: false,
      lastAttackAt: 0,
      knockbackVx: 0,
      knockbackVy: 0,
      knockbackRemainingMs: 0,
      wanderTargetX: wanderTarget.x,
      wanderTargetY: wanderTarget.y,
      nextWanderAt: performance.now() + pickWanderDurationMs(),
    });
    this.nextEnemyId++;
    this.notify();
  }

  clearEnemies(): void {
    this.debugEnemies = [];
    this.notify();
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
    if (mode === 'normal') {
      for (const player of allPlayers) {
        player.body_temp = FIRE.maxTemp;
        player.health = HEALTH.max;
      }
    }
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

  private findHitEnemy(projectile: DebugProjectile): DebugEnemy | null {
    let index = 0;
    while (index < this.debugEnemies.length) {
      const enemy = this.debugEnemies[index];
      index++;
      const distance = Math.hypot(projectile.x - enemy.x, projectile.y - enemy.y);
      if (distance < ENEMIES[enemy.kind].hitRadius + projectile.radius) {
        return enemy;
      }
    }
    return null;
  }

  private damageEnemy(enemy: DebugEnemy, projectile: DebugProjectile): void {
    enemy.health = Math.max(enemy.health - projectile.enemyDamage, 0);
    if (enemy.health <= 0) {
      const remaining: DebugEnemy[] = [];
      let index = 0;
      while (index < this.debugEnemies.length) {
        if (this.debugEnemies[index].id !== enemy.id) {
          remaining.push(this.debugEnemies[index]);
        }
        index++;
      }
      this.debugEnemies = remaining;
      this.notify();
      return;
    }

    const config = ENEMIES[enemy.kind];
    const knockbackSpeed = projectile.enemyKnockbackSpeed * config.knockbackResistance;
    if (knockbackSpeed > 0) {
      enemy.knockbackVx = projectile.dirX * knockbackSpeed;
      enemy.knockbackVy = projectile.dirY * knockbackSpeed;
      enemy.knockbackRemainingMs = SNOWBALL.knockbackDurationMs;
      enemy.attackingFire = false;
    }
  }

  private tickProjectile(projectile: DebugProjectile, deltaSeconds: number, obstacles: readonly Obstacle[]): boolean {
    const totalDistance = Math.hypot(projectile.vx, projectile.vy) * deltaSeconds;
    const stepCount = Math.max(1, Math.ceil(totalDistance / MAX_PROJECTILE_STEP));
    const stepDelta = deltaSeconds / stepCount;
    const stepDistance = totalDistance / stepCount;

    let stepIndex = 0;
    while (stepIndex < stepCount) {
      projectile.x = projectile.x + projectile.vx * stepDelta;
      projectile.y = projectile.y + projectile.vy * stepDelta;
      projectile.distanceTraveled = projectile.distanceTraveled + stepDistance;

      if (isInsideMap(projectile, projectile.radius) === false || projectile.distanceTraveled >= projectile.maxRange) {
        return false;
      }

      if (hitsObstacle(projectile, projectile.radius, obstacles) === true) {
        this.pendingHits.push({
          ...toSnowballState(projectile),
          targetKind: 'obstacle',
          targetUserId: null,
          targetEnemyId: null,
        });
        return false;
      }

      const hitEnemy = this.findHitEnemy(projectile);
      if (hitEnemy !== null) {
        this.damageEnemy(hitEnemy, projectile);
        this.pendingHits.push({
          ...toSnowballState(projectile),
          targetKind: 'enemy',
          targetUserId: null,
          targetEnemyId: hitEnemy.id,
        });
        return false;
      }

      stepIndex++;
    }

    return true;
  }

  private stepProjectiles(deltaSeconds: number): void {
    if (this.projectiles.length === 0 || deltaSeconds <= 0) {
      return;
    }

    const obstacles = this.projectileObstacles;
    const remaining: DebugProjectile[] = [];
    let index = 0;
    while (index < this.projectiles.length) {
      const projectile = this.projectiles[index];
      if (this.tickProjectile(projectile, deltaSeconds, obstacles) === true) {
        remaining.push(projectile);
      }
      index++;
    }
    this.projectiles = remaining;
  }

  private moveEnemyToward(
    enemy: DebugEnemy,
    targetX: number,
    targetY: number,
    speed: number,
    deltaSeconds: number,
    obstacles: readonly Obstacle[],
  ): void {
    const deltaX = targetX - enemy.x;
    const deltaY = targetY - enemy.y;
    const distance = Math.hypot(deltaX, deltaY);
    if (distance <= 1e-4) {
      return;
    }

    const stepDistance = Math.min(speed * deltaSeconds, distance);
    const dirX = deltaX / distance;
    const dirY = deltaY / distance;

    const direct = resolveCirclePosition(
      { x: enemy.x + dirX * stepDistance, y: enemy.y + dirY * stepDistance },
      enemy.radius,
      obstacles,
    );
    const moved = Math.hypot(direct.x - enemy.x, direct.y - enemy.y);
    if (moved >= stepDistance * BLOCKED_STEP_THRESHOLD || stepDistance < 1e-3) {
      enemy.x = direct.x;
      enemy.y = direct.y;
      return;
    }

    let slideSign = -1;
    if (enemy.id % 2 === 0) {
      slideSign = 1;
    }
    const sidestep = resolveCirclePosition(
      { x: enemy.x - dirY * slideSign * stepDistance, y: enemy.y + dirX * slideSign * stepDistance },
      enemy.radius,
      obstacles,
    );
    enemy.x = sidestep.x;
    enemy.y = sidestep.y;
  }

  private applyEnemyKnockback(enemy: DebugEnemy, deltaSeconds: number, obstacles: readonly Obstacle[]): void {
    const activeSeconds = Math.min(deltaSeconds, enemy.knockbackRemainingMs / 1000);
    const decayRatio = enemy.knockbackRemainingMs / SNOWBALL.knockbackDurationMs;
    const nextPosition = resolveCirclePosition(
      {
        x: enemy.x + enemy.knockbackVx * decayRatio * activeSeconds,
        y: enemy.y + enemy.knockbackVy * decayRatio * activeSeconds,
      },
      enemy.radius,
      obstacles,
    );
    enemy.x = nextPosition.x;
    enemy.y = nextPosition.y;

    enemy.knockbackRemainingMs = enemy.knockbackRemainingMs - deltaSeconds * 1000;
    if (enemy.knockbackRemainingMs <= 0) {
      enemy.knockbackRemainingMs = 0;
      enemy.knockbackVx = 0;
      enemy.knockbackVy = 0;
    }
  }

  private findClosestLivingPlayer(
    enemy: DebugEnemy,
    allPlayers: PlayerState[],
    maxDistance: number,
  ): { player: PlayerState; distance: number } | null {
    let closest: PlayerState | null = null;
    let closestDistance = maxDistance;
    let index = 0;

    while (index < allPlayers.length) {
      const player = allPlayers[index];
      index++;
      if (player.health <= HEALTH.min) {
        continue;
      }
      const distance = Math.hypot(player.x - enemy.x, player.y - enemy.y);
      if (distance <= closestDistance) {
        closestDistance = distance;
        closest = player;
      }
    }

    if (closest === null) {
      return null;
    }
    return { player: closest, distance: closestDistance };
  }

  private tryEnemyAttackPlayer(enemy: DebugEnemy, target: PlayerState, now: number): void {
    const config = ENEMIES[enemy.kind];
    if (now - enemy.lastAttackAt < config.attackCooldownMs) {
      return;
    }

    enemy.lastAttackAt = now;
    target.health = Math.max(target.health - config.playerDamage, HEALTH.min);
    if (this.temperature === 'normal') {
      target.body_temp = Math.max(target.body_temp - config.playerTempDrain, FIRE.minTemp);
      if (target.body_temp <= FIRE.minTemp) {
        target.exhausted = true;
      }
    }
  }

  private drainDebugFireFuel(amount: number): void {
    if (this.fire.level <= 0 || amount <= 0) {
      return;
    }

    let remaining = this.fire.fuel - amount;
    while (remaining <= 0) {
      if (this.fire.level <= 1) {
        this.fire.level = 0;
        this.fire.fuel = 0;
        this.fire.maxFuel = 0;
        this.fire.woodPool = 0;
        return;
      }
      this.fire.level--;
      this.fire.maxFuel = getFireMaxFuel(this.fire.level);
      this.fire.woodPool = getFireLevelBaseWood(this.fire.level);
      remaining = this.fire.maxFuel + remaining;
    }

    this.fire.fuel = remaining;
  }

  private stepEnemies(deltaSeconds: number, now: number): void {
    if (this.debugEnemies.length === 0 || deltaSeconds <= 0) {
      return;
    }

    const obstacles = this.obstacles;
    const allPlayers = this.players;
    let index = 0;
    while (index < this.debugEnemies.length) {
      const enemy = this.debugEnemies[index];
      index++;

      if (enemy.knockbackRemainingMs > 0) {
        enemy.attackingFire = false;
        this.applyEnemyKnockback(enemy, deltaSeconds, obstacles);
        continue;
      }

      if (enemy.kind === 'mite') {
        enemy.attackingFire = false;
        const config = ENEMIES.mite;
        const target = this.findClosestLivingPlayer(enemy, allPlayers, config.aggroRadius);
        if (target !== null) {
          if (target.distance <= config.attackRange) {
            this.tryEnemyAttackPlayer(enemy, target.player, now);
          } else {
            this.moveEnemyToward(enemy, target.player.x, target.player.y, config.speed, deltaSeconds, obstacles);
          }
          continue;
        }

        const distToWander = Math.hypot(enemy.wanderTargetX - enemy.x, enemy.wanderTargetY - enemy.y);
        if (now >= enemy.nextWanderAt || distToWander <= WANDER_ARRIVAL_RADIUS) {
          const nextPoint = pickPointInRing(getFireRadius(this.fire.level) + 100, this.snowRadius + 160);
          enemy.wanderTargetX = nextPoint.x;
          enemy.wanderTargetY = nextPoint.y;
          enemy.nextWanderAt = now + pickWanderDurationMs();
        }
        this.moveEnemyToward(
          enemy,
          enemy.wanderTargetX,
          enemy.wanderTargetY,
          config.speed * MITE_PATROL_SPEED_MULTIPLIER,
          deltaSeconds,
          obstacles,
        );
        continue;
      }

      const config = ENEMIES.stalker;
      const nearbyPlayer = this.findClosestLivingPlayer(enemy, allPlayers, config.attackRange);
      if (nearbyPlayer !== null) {
        this.tryEnemyAttackPlayer(enemy, nearbyPlayer.player, now);
      }

      const distanceToFire = Math.hypot(FIRE.x - enemy.x, FIRE.y - enemy.y);
      const fireContactDistance = fireSolidRadius(this.fire.level) + enemy.radius + ENEMY_SPAWN.fireContactMargin;
      if (this.fire.level > 0 && distanceToFire <= fireContactDistance) {
        enemy.attackingFire = true;
        this.drainDebugFireFuel(config.fireFuelDrainPerSecond * deltaSeconds);
      } else {
        enemy.attackingFire = false;
        this.moveEnemyToward(enemy, FIRE.x, FIRE.y, config.speed, deltaSeconds, obstacles);
      }
    }

    // gently separate overlapping enemies
    let firstIndex = 0;
    while (firstIndex < this.debugEnemies.length) {
      const first = this.debugEnemies[firstIndex];
      let secondIndex = firstIndex + 1;
      while (secondIndex < this.debugEnemies.length) {
        const second = this.debugEnemies[secondIndex];
        const deltaX = second.x - first.x;
        const deltaY = second.y - first.y;
        const minDistance = first.radius + second.radius + 4;
        const distance = Math.hypot(deltaX, deltaY);
        if (distance < minDistance) {
          let dirX = 1;
          let dirY = 0;
          if (distance > 1e-4) {
            dirX = deltaX / distance;
            dirY = deltaY / distance;
          }
          const pushHalf = (minDistance - distance) * 0.5;
          const nextFirst = resolveCirclePosition(
            { x: first.x - dirX * pushHalf, y: first.y - dirY * pushHalf },
            first.radius,
            obstacles,
          );
          const nextSecond = resolveCirclePosition(
            { x: second.x + dirX * pushHalf, y: second.y + dirY * pushHalf },
            second.radius,
            obstacles,
          );
          first.x = nextFirst.x;
          first.y = nextFirst.y;
          second.x = nextSecond.x;
          second.y = nextSecond.y;
        }
        secondIndex++;
      }
      firstIndex++;
    }
  }

  private hasNearbyLitLantern(player: PlayerState, allPlayers: PlayerState[]): boolean {
    const maxDistanceSq = TORCH.boostRadius * TORCH.boostRadius;
    let index = 0;
    while (index < allPlayers.length) {
      const other = allPlayers[index];
      index++;
      if (
        other.userId === player.userId ||
        other.connected === false ||
        other.torch === null ||
        other.torch.lit === false
      ) {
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

  private updateTemperature(player: PlayerState, allPlayers: PlayerState[], seconds: number) {
    const nearFire = Math.hypot(player.x - FIRE.x, player.y - FIRE.y) <= getFireRadius(this.fire.level);
    const huddling = nearFire === false && hasNearbyPlayer(player, allPlayers);
    player.huddling = huddling;

    if (player.torch === null) {
      player.torch = updateTorch(player.torch, player.lanternOn, 0);
    }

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
      const hasLanternWarmth = player.torch.lit === true || this.hasNearbyLitLantern(player, allPlayers) === true;

      let change = -cooling * seconds;
      if (nearFire === true) {
        change = FIRE.heatPerSecond * seconds;
      } else if (hasLanternWarmth === true) {
        change = 0;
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
      enemyCount: this.debugEnemies.length,
      hitboxes: this.hitboxes,
      interactionTarget: this.self.interactionTarget,
      fire: { ...this.fire },
      fireUnderAttack: this.debugEnemies.some((enemy) => enemy.attackingFire === true),
      boss: null,
      round: this.round,
      duel: null,
      pauseRemainingSeconds: null,
      players: this.players.map((player) => ({ ...player })),
    };
  }
}
