import Phaser from 'phaser';
import {
  BOSS_THROW,
  SNOWBALL,
  STONE,
  WISP_THROW,
  type Position,
  type ProjectileKind,
  type SnowballState,
} from '@ft/shared';
import type { Perspective } from '../view/Perspective.ts';
import { createCharacterShadow } from './CharacterShadow.ts';
import { CHARACTER_HEIGHT } from './CharacterSkins.ts';

// px above the ground a projectile flies at.. the cursor aims at this height
export const SNOWBALL_HEIGHT = CHARACTER_HEIGHT / 2;

// drawn a little in the past, so a ball doesn't fly on through what it just hit
const DELAY_MS = 50;
const SNOWBALL_KEY = 'snowball';
const STONE_KEY = 'thrown-stone';
const FROSTBOLT_KEY = 'boss-frostbolt';
const FROSTFIRE_KEY = 'wisp-frostfire';
// the picture is drawn bigger than the projectile, so it stays sharp when zoomed in
const ART_RADIUS = 32;
const BURST_MS = 350;
const FLAKES = 16;
const STONE_SPIN_RAD_PER_SEC = 13;

interface Flight {
  state: SnowballState;
  kind: ProjectileKind;
  // when the server said so, on our clock
  at: number;
  start: Position;
  startedAt: number;
  image: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
}

interface Flake {
  // how far it flies, px
  x: number;
  y: number;
  radius: number;
}

interface Burst extends Position {
  kind: ProjectileKind;
  height: number;
  startedAt: number;
  flakes: Flake[];
  graphics: Phaser.GameObjects.Graphics;
}

function resolveKind(kind: ProjectileKind | undefined): ProjectileKind {
  if (kind === 'stone') {
    return 'stone';
  }
  if (kind === 'frostbolt') {
    return 'frostbolt';
  }
  if (kind === 'frostfire') {
    return 'frostfire';
  }
  return 'snowball';
}

function createSnowballImage(scene: Phaser.Scene): Phaser.GameObjects.Image {
  if (scene.textures.exists(SNOWBALL_KEY) === false) {
    const size = ART_RADIUS * 2;
    const texture = scene.textures.createCanvas(SNOWBALL_KEY, size, size)!;
    const context = texture.getContext();
    const gradient = context.createRadialGradient(24, 22, 4, ART_RADIUS, ART_RADIUS, ART_RADIUS);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.55, '#f6fafe');
    gradient.addColorStop(1, '#94aed2');
    context.fillStyle = gradient;
    context.strokeStyle = '#5a6f94';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(ART_RADIUS, ART_RADIUS, ART_RADIUS - 2, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    texture.refresh();
  }
  return scene.add.image(0, 0, SNOWBALL_KEY);
}

function createStoneImage(scene: Phaser.Scene): Phaser.GameObjects.Image {
  if (scene.textures.exists(STONE_KEY) === false) {
    const size = ART_RADIUS * 2;
    const texture = scene.textures.createCanvas(STONE_KEY, size, size)!;
    const context = texture.getContext();
    const gradient = context.createLinearGradient(12, 8, 52, 56);
    gradient.addColorStop(0, '#a7b1bf');
    gradient.addColorStop(0.5, '#66707f');
    gradient.addColorStop(1, '#313845');

    context.fillStyle = gradient;
    context.strokeStyle = '#11161f';
    context.lineWidth = 4;
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(22, 8);
    context.lineTo(46, 11);
    context.lineTo(58, 28);
    context.lineTo(52, 49);
    context.lineTo(31, 57);
    context.lineTo(12, 46);
    context.lineTo(8, 24);
    context.closePath();
    context.fill();
    context.stroke();

    // bright faceted edge highlight so the rock pops against snow and dark night
    context.strokeStyle = '#d3dce8';
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(18, 24);
    context.lineTo(25, 14);
    context.lineTo(42, 16);
    context.stroke();

    texture.refresh();
  }
  return scene.add.image(0, 0, STONE_KEY);
}

function createFrostboltImage(scene: Phaser.Scene): Phaser.GameObjects.Image {
  if (scene.textures.exists(FROSTBOLT_KEY) === false) {
    const size = ART_RADIUS * 2;
    const texture = scene.textures.createCanvas(FROSTBOLT_KEY, size, size)!;
    const context = texture.getContext();
    const gradient = context.createRadialGradient(26, 24, 4, ART_RADIUS, ART_RADIUS, ART_RADIUS);
    gradient.addColorStop(0, '#f2ffff');
    gradient.addColorStop(0.5, '#68e8ff');
    gradient.addColorStop(1, '#6a44d8');
    context.fillStyle = gradient;
    context.strokeStyle = '#25145a';
    context.lineWidth = 4;
    context.beginPath();
    context.arc(ART_RADIUS, ART_RADIUS, ART_RADIUS - 3, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    texture.refresh();
  }
  return scene.add.image(0, 0, FROSTBOLT_KEY);
}

function createFrostfireImage(scene: Phaser.Scene): Phaser.GameObjects.Image {
  if (scene.textures.exists(FROSTFIRE_KEY) === false) {
    const size = ART_RADIUS * 2;
    const texture = scene.textures.createCanvas(FROSTFIRE_KEY, size, size)!;
    const context = texture.getContext();

    // blue frostfire flame tail pointing backward (-x) and blazing orb leading forward (+x)
    const flameGradient = context.createLinearGradient(4, ART_RADIUS, size - 4, ART_RADIUS);
    flameGradient.addColorStop(0, 'rgba(29, 78, 216, 0.25)');
    flameGradient.addColorStop(0.45, '#2563eb');
    flameGradient.addColorStop(0.75, '#38d9ff');
    flameGradient.addColorStop(1, '#ffffff');

    context.fillStyle = flameGradient;
    context.strokeStyle = '#0c235c';
    context.lineWidth = 3;
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(4, ART_RADIUS);
    context.quadraticCurveTo(22, 8, 42, 12);
    context.arc(40, ART_RADIUS, 20, -Math.PI / 2, Math.PI / 2);
    context.quadraticCurveTo(22, size - 8, 4, ART_RADIUS);
    context.closePath();
    context.fill();
    context.stroke();

    const coreGradient = context.createRadialGradient(42, ART_RADIUS, 2, 40, ART_RADIUS, 14);
    coreGradient.addColorStop(0, '#ffffff');
    coreGradient.addColorStop(0.6, '#99f6ff');
    coreGradient.addColorStop(1, 'rgba(56, 217, 255, 0)');
    context.fillStyle = coreGradient;
    context.beginPath();
    context.arc(40, ART_RADIUS, 14, 0, Math.PI * 2);
    context.fill();

    texture.refresh();
  }
  return scene.add.image(0, 0, FROSTFIRE_KEY);
}

function createProjectileImage(scene: Phaser.Scene, kind: ProjectileKind): Phaser.GameObjects.Image {
  if (kind === 'stone') {
    return createStoneImage(scene);
  }
  if (kind === 'frostbolt') {
    return createFrostboltImage(scene);
  }
  if (kind === 'frostfire') {
    return createFrostfireImage(scene);
  }
  return createSnowballImage(scene);
}

function randomFlake(): Flake {
  const angle = Math.random() * Math.PI * 2;
  const reach = Phaser.Math.FloatBetween(8, 40);
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, radius: Phaser.Math.FloatBetween(1.5, 5) };
}

// flies straight and drops into the ground at the end of its range
function heightAfter(distance: number, kind: ProjectileKind): number {
  let maxRange: number = SNOWBALL.maxRange;
  if (kind === 'stone') {
    maxRange = STONE.maxRange;
  } else if (kind === 'frostbolt') {
    maxRange = BOSS_THROW.maxRange;
  } else if (kind === 'frostfire') {
    maxRange = WISP_THROW.maxRange;
  }
  return SNOWBALL_HEIGHT * (1 - Math.min(1, distance / maxRange) ** 4);
}

// the projectiles in the air and the burst they leave when they hit something
export class Snowballs {
  private readonly scene: Phaser.Scene;
  private readonly flights = new Map<number, Flight>();
  private bursts: Burst[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  // at: when the server sent these, on our clock.. returns the ones that were just thrown
  sync(states: readonly SnowballState[], at: number, burstMissing: boolean = true): SnowballState[] {
    const thrown = states.filter(({ id }) => !this.flights.has(id));
    for (const state of states) {
      const flight = this.flights.get(state.id);
      if (flight !== undefined) {
        flight.state = state;
        flight.at = at;
        continue;
      }
      const kind = resolveKind(state.kind);
      this.flights.set(state.id, {
        state,
        kind,
        at,
        start: { x: state.x, y: state.y },
        startedAt: at,
        image: createProjectileImage(this.scene, kind).setVisible(false),
        shadow: createCharacterShadow(this.scene).setVisible(false),
      });
    }
    // hits are gone already, so these reached the end of their range or the map (skip burst when match ended)
    for (const [id, { state, kind, start }] of this.flights) {
      if (states.some((other) => other.id === id)) continue;
      if (burstMissing === true) {
        this.burst(state, heightAfter(Math.hypot(state.x - start.x, state.y - start.y), kind), kind);
      }
      this.remove(id);
    }
    return thrown;
  }

  has(id: number) {
    return this.flights.has(id);
  }

  // where: the point it hit, or the target as we see them
  hit(id: number, where: Position, kind?: ProjectileKind) {
    const flight = this.flights.get(id);
    let burstKind: ProjectileKind = resolveKind(kind);
    if (flight !== undefined) {
      burstKind = flight.kind;
    }
    this.burst(where, SNOWBALL_HEIGHT, burstKind);
    this.remove(id);
  }

  place(view: Perspective, now: number) {
    for (const flight of this.flights.values()) this.placeFlight(flight, view, now - DELAY_MS);
    this.bursts = this.bursts.filter((burst) => this.placeBurst(burst, view, now));
  }

  clear() {
    for (const id of [...this.flights.keys()]) this.remove(id);
    for (const { graphics } of this.bursts) graphics.destroy();
    this.bursts = [];
  }

  private placeFlight({ state, kind, at, start, startedAt, image, shadow }: Flight, view: Perspective, time: number) {
    // it never turns or slows down, so the last update is enough to know where it was
    const seconds = (Phaser.Math.Clamp(time, startedAt, at) - at) / 1000;
    const x = state.x + state.vx * seconds;
    const y = state.y + state.vy * seconds;
    const ground = view.project(x, y);
    const height = heightAfter(Math.hypot(x - start.x, y - start.y), kind);
    // still in the hand
    const visible = time >= startedAt;
    let radius: number = SNOWBALL.radius;
    let shadowScale = 0.35;
    let rotation = 0;
    if (kind === 'stone') {
      radius = STONE.radius;
      shadowScale = 0.44;
      rotation = ((Math.max(time - startedAt, 0) / 1000) * STONE_SPIN_RAD_PER_SEC) % (Math.PI * 2);
    } else if (kind === 'frostbolt') {
      radius = BOSS_THROW.radius;
      shadowScale = 0.5;
      rotation = ((Math.max(time - startedAt, 0) / 1000) * STONE_SPIN_RAD_PER_SEC) % (Math.PI * 2);
    } else if (kind === 'frostfire') {
      radius = WISP_THROW.radius * 1.35;
      shadowScale = 0.42;
      rotation = Math.atan2(state.vy, state.vx);
    }

    image
      .setPosition(ground.x, ground.y - height * ground.scale)
      .setScale((radius / ART_RADIUS) * ground.scale)
      .setRotation(rotation)
      .setDepth(ground.y)
      .setVisible(visible);
    shadow
      .setPosition(ground.x, ground.y)
      .setScale(ground.scale * shadowScale, ground.groundScaleY * shadowScale)
      .setVisible(visible);
  }

  private burst({ x, y }: Position, height: number, kind: ProjectileKind) {
    // nothing is drawn in a hidden tab, so they would pile up
    if (document.hidden) return;
    const flakes = Array.from({ length: FLAKES }, randomFlake);
    this.bursts.push({
      x,
      y,
      kind,
      height,
      startedAt: performance.now(),
      flakes,
      graphics: this.scene.add.graphics(),
    });
  }

  // false once it is over
  private placeBurst({ x, y, kind, height, startedAt, flakes, graphics }: Burst, view: Perspective, now: number) {
    const progress = (now - startedAt) / BURST_MS;
    if (progress >= 1) {
      graphics.destroy();
      return false;
    }
    const at = view.project(x, y);
    const spread = 1 - (1 - progress) ** 2;
    let outerColor = 0x94aed2;
    let innerColor = 0xf6fafe;
    if (kind === 'stone') {
      outerColor = 0x262c36;
      innerColor = 0x98a2b0;
    } else if (kind === 'frostbolt') {
      outerColor = 0x5c36c4;
      innerColor = 0x9ef4ff;
    } else if (kind === 'frostfire') {
      outerColor = 0x1d4ed8;
      innerColor = 0x8ef5ff;
    }

    graphics
      .clear()
      .setPosition(at.x, at.y - height * at.scale)
      .setScale(at.scale)
      .setAlpha(1 - progress ** 2)
      // in front of whoever it hit
      .setDepth(at.y + 0.5);
    for (const flake of flakes) {
      const flakeX = flake.x * spread;
      const flakeY = flake.y * spread + 24 * progress ** 2;
      const radius = flake.radius * (1 - progress * 0.6);
      graphics.fillStyle(outerColor).fillCircle(flakeX, flakeY + 1, radius + 0.8);
      graphics.fillStyle(innerColor).fillCircle(flakeX, flakeY, radius);
    }
    return true;
  }

  private remove(id: number) {
    const flight = this.flights.get(id);
    if (flight === undefined) return;
    flight.image.destroy();
    flight.shadow.destroy();
    this.flights.delete(id);
  }
}
