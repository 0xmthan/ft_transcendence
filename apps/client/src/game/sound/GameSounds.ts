import Phaser from 'phaser';
import {
  FIRE,
  HEALTH,
  getFireRadius,
  isInSnow,
  type GameSnapshot,
  type MatchOutcome,
  type PlayerState,
  type Position,
  type RoomMode,
  type RoundPhase,
  type SnowballHitEvent,
} from '@ft/shared';
import { LOOPS, SOUNDS, loadSounds, type LoopName, type SoundName } from './soundFiles.ts';

const STRIDE = 45; // px between two footsteps
const HEARING = 900; // px, farther sounds are silent
const SHIVER_MS = 8000;
// there is no sound for bare ground, the snow step plays softer there
const BARE_GROUND_STEP = 0.45;
// the clearing shelters you from the blizzard
const SHELTERED_BLIZZARD = 0.6;
const LOOP_FADE_MS = 300;

// the part of a snapshot that makes sound
export type HeardWorld = Pick<GameSnapshot, 'players' | 'fire' | 'round' | 'snowballs'> & {
  mode?: RoomMode;
};

function isInSnowZone(x: number, y: number, fireLevel: number, mode: RoomMode): boolean {
  if (mode === 'duel') {
    return Math.hypot(x - FIRE.x, y - FIRE.y) > getFireRadius(fireLevel);
  }
  return isInSnow(x, y, fireLevel);
}

interface Heard {
  wood: number;
  stone: number;
  fuel: number;
  level: number;
  phase: RoundPhase | undefined;
  snowballs: Set<number>;
}

interface Walk extends Position {
  distance: number;
}

type LoopSound = Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound;

// compares each snapshot with the one before it and plays what happened in between
export class GameSounds {
  private readonly scene: Phaser.Scene;
  private readonly loops = new Map<LoopName, LoopSound>();
  private readonly walks = new Map<number, Walk>();
  private readonly lastTake = new Map<SoundName, number>();
  // null until the first snapshot of a match, so joining late doesn't play everything at once
  private heard: Heard | null = null;
  private ear: Position = FIRE;
  private lastShiverAt = -Infinity;
  private lastLoopsAt = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    loadSounds(scene);
  }

  hear({ players, fire, round, snowballs, mode = 'coop' }: HeardWorld, selfId: number) {
    const self = players.find((player) => player.userId === selfId);
    if (self === undefined) return;
    this.ear = { x: self.x, y: self.y };
    const now = performance.now();
    const next: Heard = {
      wood: self.inventory.wood,
      stone: self.inventory.stone,
      fuel: fire.fuel,
      level: fire.level,
      phase: round?.phase,
      snowballs: new Set(snowballs.map(({ id }) => id)),
    };
    const last = this.heard;
    this.heard = next;

    if (last !== null) {
      if (next.wood > last.wood) this.play('wood');
      if (next.stone > last.stone) this.play('stone');
      // fuel only rises when someone feeds the fire, or refills when it drops a level
      if (next.level >= last.level && next.fuel > last.fuel) this.play('feed', FIRE);
      if (next.level > last.level) this.play('fire-grow', FIRE);
      if (next.level === 0 && last.level > 0) this.play('fire-out');
      if (next.phase !== undefined && next.phase !== last.phase) this.play(next.phase);
      for (const ball of snowballs) if (!last.snowballs.has(ball.id)) this.play('throw', ball);
    }

    const shivering = self.body_temp < HEALTH.coldTempThreshold && self.health > HEALTH.min;
    if (shivering && now - this.lastShiverAt > SHIVER_MS) {
      this.lastShiverAt = now;
      this.play('shiver');
    }
    this.walk(players, fire.level, mode);
    this.playLoops(self, next, mode, now);
  }

  hit({ x, y, targetKind }: SnowballHitEvent) {
    let soundName: SoundName = 'hit-obstacle';
    if (targetKind === 'player' || targetKind === 'enemy') {
      soundName = 'hit-player';
    }
    this.play(soundName, { x, y });
  }

  signal(from: Position) {
    this.play('signal', from);
  }

  end(outcome: MatchOutcome) {
    if (outcome === 'draw') {
      return;
    }
    this.play(outcome === 'won' ? 'win' : 'lose');
  }

  stopLoops() {
    for (const loop of this.loops.values()) loop.destroy();
    this.loops.clear();
  }

  // when a match is over or we leave it
  reset() {
    this.heard = null;
    this.lastShiverAt = -Infinity;
    this.walks.clear();
    this.stopLoops();
  }

  private walk(players: PlayerState[], fireLevel: number, mode: RoomMode) {
    for (const { userId, x, y } of players) {
      const last = this.walks.get(userId) ?? { x, y, distance: 0 };
      const moved = Math.hypot(x - last.x, y - last.y);
      // farther than a stride at once is a jump to a new place, not a step
      let distance = moved > STRIDE ? 0 : last.distance + moved;
      if (distance >= STRIDE) {
        distance -= STRIDE;
        this.play('step', { x, y }, isInSnowZone(x, y, fireLevel, mode) ? 1 : BARE_GROUND_STEP);
      }
      this.walks.set(userId, { x, y, distance });
    }
  }

  private playLoops(self: PlayerState, { level, phase }: Heard, mode: RoomMode, now: number) {
    const fade = Math.min((now - this.lastLoopsAt) / LOOP_FADE_MS, 1);
    this.lastLoopsAt = now;
    const night = phase === 'night' || mode === 'duel';
    const blizzard = isInSnowZone(self.x, self.y, level, mode) ? 1 : SHELTERED_BLIZZARD;
    this.playLoop('loop-fire', level === 0 ? 0 : this.loudness(FIRE) * (0.7 + 0.1 * level), fade);
    this.playLoop('loop-wind', night ? 0 : 1, fade);
    this.playLoop('loop-blizzard', night ? blizzard : 0, fade);
  }

  // fade: how much of the way to the new loudness to go now, 0 to 1
  private playLoop(name: LoopName, loudness: number, fade: number) {
    let loop = this.loops.get(name);
    if (loop === undefined) {
      if (!this.canPlay(name)) return;
      loop = this.scene.sound.add(name, { loop: true, volume: 0 }) as LoopSound;
      loop.play();
      this.loops.set(name, loop);
    }
    loop.setVolume(loop.volume + (loudness * LOOPS[name] - loop.volume) * fade);
  }

  // from: where it happens, or nothing for a sound that is everywhere
  private play(name: SoundName, from?: Position, loudness = 1) {
    const { volume, takes } = SOUNDS[name];
    const key = takes === 1 ? name : `${name}-${this.pickTake(name, takes)}`;
    const heard = from === undefined ? loudness : loudness * this.loudness(from);
    if (heard <= 0 || !this.canPlay(key)) return;
    this.scene.sound.play(key, {
      volume: volume * heard,
      pan: from === undefined ? 0 : Phaser.Math.Clamp((from.x - this.ear.x) / HEARING, -0.8, 0.8),
      // a slightly different pitch each time hides the repetition
      rate: takes === 1 ? 1 : Phaser.Math.FloatBetween(0.94, 1.06),
    });
  }

  // never the same take twice in a row
  private pickTake(name: SoundName, takes: number) {
    const last = this.lastTake.get(name);
    let take = Phaser.Math.Between(1, last === undefined ? takes : takes - 1);
    if (last !== undefined && take >= last) take++;
    this.lastTake.set(name, take);
    return take;
  }

  // 1 where we stand, 0 out of hearing
  private loudness({ x, y }: Position) {
    const near = Math.max(0, 1 - Math.hypot(x - this.ear.x, y - this.ear.y) / HEARING);
    return near * near;
  }

  // browsers allow sound only after a click or a key, and Phaser pauses it while the window is not focused..
  // sounds started then would all play at once later
  private canPlay(key: string) {
    const { sound, cache } = this.scene;
    if (!cache.audio.exists(key)) return false;
    return !(sound instanceof Phaser.Sound.WebAudioSoundManager) || sound.context.state === 'running';
  }
}
