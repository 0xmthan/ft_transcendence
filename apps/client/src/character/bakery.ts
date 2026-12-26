import { createBaker } from '../game/characters/baker.js';
import { needsFlip } from '../game/characters/sheet.js';
import { codeOf, type CharacterConfig } from './config.ts';

// only what the game shows for now..
// walking, standing, and sitting by the fire
export const SITTING = 'cook';
const MOVES = ['idle', 'walk'].flatMap((anim) => [anim, `${anim}Straight`, `${anim}Side`]);

export type View = 'front' | 'back';
// 1 is the full size of the drawings, where a character is about 250 px tall
export type BakeSize = 0.5 | 0.75;

export interface BakedAnimation {
  anim: string;
  start: number;
  end: number;
  frameRate: number;
}

export interface BakedSheet {
  view: View;
  flip: boolean;
  canvas: HTMLCanvasElement;
  cell: { width: number; height: number; anchorX: number; anchorY: number; scale: number };
  columns: number;
  animations: BakedAnimation[];
}

const baked = new Map<string, Promise<BakedSheet[]>>();
let queue: Promise<unknown> = Promise.resolve();

export const bakeKey = (config: CharacterConfig, size: BakeSize) =>
  `character-${codeOf(config) ?? JSON.stringify(config)}-${size}`;

// a canvas instead of the bitmap..
// because webgl can't turn a bitmap the way phaser needs it
function toCanvas(image: ImageBitmap) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d')!.drawImage(image, 0, 0);
  image.close();
  return canvas;
}

// let him cook
async function bakeSheets(config: CharacterConfig, size: BakeSize): Promise<BakedSheet[]> {
  const flips = needsFlip(config) ? [false, true] : [false];
  const bakers = (['front', 'back'] as const).map((view) => ({ view, baker: createBaker() }));
  try {
    const sheets = await Promise.all(
      bakers.map(async ({ view, baker }) => {
        const only = view === 'front' ? [...MOVES, SITTING] : MOVES;
        const done: BakedSheet[] = [];
        for (const flip of flips) {
          const { image, ...sheet } = (await baker.bake(config, { view, only, size, flip })) as Omit<
            BakedSheet,
            'canvas'
          > & { image: ImageBitmap };
          done.push({ ...sheet, view, flip, canvas: toCanvas(image) });
        }
        return done;
      }),
    );
    return sheets.flat();
  } finally {
    for (const { baker } of bakers) baker.stop();
  }
}

export function bakeCharacter(config: CharacterConfig, size: BakeSize): Promise<BakedSheet[]> {
  const key = bakeKey(config, size);
  let sheets = baked.get(key);
  if (sheets === undefined) {
    sheets = queue.then(() => bakeSheets(config, size));
    queue = sheets.catch(() => baked.delete(key));
    baked.set(key, sheets);
  }
  return sheets;
}

export const forgetBaked = (key: string) => baked.delete(key);
