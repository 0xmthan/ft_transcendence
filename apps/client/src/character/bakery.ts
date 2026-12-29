import { createBaker } from '../game/characters/baker.js';
import { needsFlip } from '../game/characters/sheet.js';
import { codeOf, type CharacterConfig } from './config.ts';

// only what the game shows for now..
// walking, standing, throwing, and sitting by the fire
export const SITTING = 'cook';
const MOVES = [...['idle', 'walk'].flatMap((anim) => [anim, `${anim}Straight`, `${anim}Side`]), 'toss', 'tossWalk'];

export type View = 'front' | 'back';
export type Lantern = 'lit' | 'unlit';
// 1 is the full size of the drawings, where a character is about 250 px tall
const SIZE = 0.75;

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

export const bakeKey = (config: CharacterConfig, pose?: string, lantern?: Lantern) =>
  `character-${codeOf(config) ?? JSON.stringify(config)}${pose === undefined ? '' : `-${pose}`}${lantern === undefined ? '' : `-${lantern}`}`;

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
async function bakeSheets(config: CharacterConfig, pose?: string, lantern?: Lantern): Promise<BakedSheet[]> {
  const flips = needsFlip(config) ? [false, true] : [false];
  const views: View[] = pose === undefined ? ['front', 'back'] : ['front'];
  const bakers = views.map((view) => ({ view, baker: createBaker() }));
  try {
    const sheets = await Promise.all(
      bakers.map(async ({ view, baker }) => {
        const only =
          pose !== undefined ? [pose] : view === 'front' && lantern === undefined ? [...MOVES, SITTING] : MOVES;
        const done: BakedSheet[] = [];
        for (const flip of flips) {
          const { image, ...sheet } = (await baker.bake(config, {
            view,
            only,
            size: SIZE,
            flip,
            items: { lantern },
          })) as Omit<BakedSheet, 'canvas'> & { image: ImageBitmap };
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

export function bakeCharacter(config: CharacterConfig, pose?: string, lantern?: Lantern): Promise<BakedSheet[]> {
  const key = bakeKey(config, pose, lantern);
  let sheets = baked.get(key);
  if (sheets === undefined) {
    sheets = queue.then(() => bakeSheets(config, pose, lantern));
    queue = sheets.catch(() => baked.delete(key));
    baked.set(key, sheets);
  }
  return sheets;
}

export const forgetBaked = (key: string) => baked.delete(key);
