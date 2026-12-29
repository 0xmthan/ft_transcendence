import Phaser from 'phaser';
import { SNOWBALL, type Position, type SnowballState } from '@ft/shared';
import type { Perspective } from '../view/Perspective.ts';
import { createCharacterShadow } from './CharacterShadow.ts';
import { CHARACTER_HEIGHT } from './CharacterSkins.ts';

// px above the ground a snowball flies at.. the cursor aims at this height
export const SNOWBALL_HEIGHT = CHARACTER_HEIGHT / 2;

// drawn a little in the past, so a ball doesn't fly on through what it just hit
const DELAY_MS = 50;
const KEY = 'snowball';
// the picture is drawn bigger than the ball, so it stays sharp when zoomed in
const ART_RADIUS = 32;
const BURST_MS = 350;
const FLAKES = 16;

interface Flight {
  state: SnowballState;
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
  height: number;
  startedAt: number;
  flakes: Flake[];
  graphics: Phaser.GameObjects.Graphics;
}

function createSnowball(scene: Phaser.Scene): Phaser.GameObjects.Image {
  if (!scene.textures.exists(KEY)) {
    const size = ART_RADIUS * 2;
    const texture = scene.textures.createCanvas(KEY, size, size)!;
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
  return scene.add.image(0, 0, KEY);
}

function randomFlake(): Flake {
  const angle = Math.random() * Math.PI * 2;
  const reach = Phaser.Math.FloatBetween(8, 40);
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, radius: Phaser.Math.FloatBetween(1.5, 5) };
}

// flies straight and drops into the snow at the end of its range
function heightAfter(distance: number) {
  return SNOWBALL_HEIGHT * (1 - Math.min(1, distance / SNOWBALL.maxRange) ** 4);
}

// the snowballs in the air and the snow they leave when they hit something
export class Snowballs {
  private readonly scene: Phaser.Scene;
  private readonly flights = new Map<number, Flight>();
  private bursts: Burst[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  // at: when the server sent these, on our clock.. returns the ones that were just thrown
  sync(states: readonly SnowballState[], at: number): SnowballState[] {
    const thrown = states.filter(({ id }) => !this.flights.has(id));
    for (const state of states) {
      const flight = this.flights.get(state.id);
      if (flight !== undefined) {
        flight.state = state;
        flight.at = at;
        continue;
      }
      this.flights.set(state.id, {
        state,
        at,
        start: { x: state.x, y: state.y },
        startedAt: at,
        image: createSnowball(this.scene).setVisible(false),
        shadow: createCharacterShadow(this.scene).setVisible(false),
      });
    }
    // hits are gone already, so these reached the end of their range or the map
    for (const [id, { state, start }] of this.flights) {
      if (states.some((other) => other.id === id)) continue;
      this.burst(state, heightAfter(Math.hypot(state.x - start.x, state.y - start.y)));
      this.remove(id);
    }
    return thrown;
  }

  has(id: number) {
    return this.flights.has(id);
  }

  // where: the point it hit, or the player as we see them
  hit(id: number, where: Position) {
    this.burst(where, SNOWBALL_HEIGHT);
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

  private placeFlight({ state, at, start, startedAt, image, shadow }: Flight, view: Perspective, time: number) {
    // it never turns or slows down, so the last update is enough to know where it was
    const seconds = (Phaser.Math.Clamp(time, startedAt, at) - at) / 1000;
    const x = state.x + state.vx * seconds;
    const y = state.y + state.vy * seconds;
    const ground = view.project(x, y);
    const height = heightAfter(Math.hypot(x - start.x, y - start.y));
    // still in the hand
    const visible = time >= startedAt;
    image
      .setPosition(ground.x, ground.y - height * ground.scale)
      .setScale((SNOWBALL.radius / ART_RADIUS) * ground.scale)
      .setDepth(ground.y)
      .setVisible(visible);
    shadow
      .setPosition(ground.x, ground.y)
      .setScale(ground.scale * 0.35, ground.groundScaleY * 0.35)
      .setVisible(visible);
  }

  private burst({ x, y }: Position, height: number) {
    // nothing is drawn in a hidden tab, so they would pile up
    if (document.hidden) return;
    const flakes = Array.from({ length: FLAKES }, randomFlake);
    this.bursts.push({ x, y, height, startedAt: performance.now(), flakes, graphics: this.scene.add.graphics() });
  }

  // false once it is over
  private placeBurst({ x, y, height, startedAt, flakes, graphics }: Burst, view: Perspective, now: number) {
    const progress = (now - startedAt) / BURST_MS;
    if (progress >= 1) {
      graphics.destroy();
      return false;
    }
    const at = view.project(x, y);
    const spread = 1 - (1 - progress) ** 2;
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
      graphics.fillStyle(0x94aed2).fillCircle(flakeX, flakeY + 1, radius + 0.8);
      graphics.fillStyle(0xf6fafe).fillCircle(flakeX, flakeY, radius);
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
