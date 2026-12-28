/* global document, OffscreenCanvas, performance, setTimeout */
import { ANIMATIONS } from './poses.js';
import { drawCharacter } from './character.js';
import { TOPS } from './pieces/tops/index.js';

export const CELL = { width: 260, height: 320, anchorX: 120, anchorY: 285, scale: 0.42 };
export const MAX_SIZE = 4096;
const FPS = { idle: 6, idleStraight: 6, idleSide: 6 };
export const GROUPS = ['moves', 'actions', 'fire'];
const groupOf = (anim, a) => (a.fire ? 'fire' : /^(idle|walk|run)/.test(anim) ? 'moves' : 'actions');

const cellOf = (size) => Object.fromEntries(Object.entries(CELL).map(([k, v]) => [k, v * size]));

export function sheetLayout(group = 'actions', view = 'front', size = 1, only = null) {
  const cell = cellOf(size);
  const columns = Math.floor(MAX_SIZE / cell.width);
  let start = 0;
  const animations = Object.entries(ANIMATIONS).filter(([anim, a]) => (only ? only.includes(anim) : groupOf(anim, a) === group) && !(view === 'back' && anim.endsWith('Side'))).map(([anim, a]) => {
      const frames = Math.max(8, Math.round(a.seconds * (a.fire ? 5 : (FPS[anim] ?? 12))));
      const row = { anim, start, end: start + frames - 1, frameRate: frames / a.seconds };
      start += frames;
      return row;
    });
  const height = Math.ceil(start / columns) * cell.height;
  return { cell, columns, width: columns * cell.width, height, animations };
}

export const needsFlip = (config) => !!TOPS[config.top]?.print;

function makeCanvas(width, height) {
  if (typeof document === 'undefined') return new OffscreenCanvas(width, height);
  return Object.assign(document.createElement('canvas'), { width, height });
}

export async function bakeSheet(config, { view = 'front', group = 'actions', only = null, size = 1, load = 0, items = {}, flip = false, progress = () => {} } = {}) {
  const layout = sheetLayout(group, view, size, only);
  const { cell, columns } = layout;
  const canvas = makeCanvas(layout.width, layout.height);
  const ctx = canvas.getContext('2d');
  const one = makeCanvas(cell.width, cell.height);
  const x = one.getContext('2d', { willReadFrequently: true });
  const ink = 3.4 + (1 - size) * 1.4;
  const total = layout.animations.at(-1).end + 1;
  let pause = performance.now() + 100;
  for (const { anim, start, end } of layout.animations) {
    for (let i = start; i <= end; i++) {
      const t = (i - start) / (end - start + 1);
      x.clearRect(0, 0, cell.width, cell.height);
      x.save();
      x.translate(cell.anchorX, cell.anchorY);
      x.scale(cell.scale, cell.scale);
      drawCharacter(x, config, { anim, view, t, now: 1 + t, ink, load, items, flip, shadow: false, effects: false });
      x.restore();
      ctx.drawImage(one, (i % columns) * cell.width, Math.floor(i / columns) * cell.height);
      if (performance.now() < pause) continue;
      progress(i / total);
      await new Promise((next) => setTimeout(next));
      pause = performance.now() + 100;
    }
  }
  return { canvas, ...layout };
}
