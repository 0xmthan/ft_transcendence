import type Phaser from 'phaser';

const urls = import.meta.glob<string>('../assets/sounds/*.mp3', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});

// how loud each sound plays, 0 to 1, and how many takes it has.. files are name.mp3, or name-1.mp3, name-2.mp3...
export const SOUNDS = {
  step: { volume: 0.3, takes: 4 },
  wood: { volume: 0.7, takes: 2 },
  stone: { volume: 0.6, takes: 2 },
  feed: { volume: 0.8, takes: 1 },
  'fire-grow': { volume: 0.8, takes: 1 },
  'fire-out': { volume: 0.8, takes: 1 },
  throw: { volume: 0.5, takes: 3 },
  'hit-player': { volume: 0.8, takes: 2 },
  'hit-obstacle': { volume: 0.7, takes: 2 },
  signal: { volume: 0.4, takes: 1 },
  night: { volume: 0.7, takes: 1 },
  day: { volume: 0.6, takes: 1 },
  shiver: { volume: 0.45, takes: 2 },
  win: { volume: 0.7, takes: 1 },
  lose: { volume: 0.7, takes: 1 },
} as const;

export const LOOPS = {
  'loop-fire': 0.6,
  'loop-wind': 0.12,
  'loop-blizzard': 0.25,
} as const;

export type SoundName = keyof typeof SOUNDS;
export type LoopName = keyof typeof LOOPS;

// in the background, after the world is on screen: the game never waits for its sounds
export function loadSounds(scene: Phaser.Scene) {
  for (const [path, url] of Object.entries(urls)) {
    scene.load.audio(path.slice(path.lastIndexOf('/') + 1, -'.mp3'.length), url);
  }
  scene.load.start();
}
