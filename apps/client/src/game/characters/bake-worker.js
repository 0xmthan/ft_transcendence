/* global self */
import { bakeSheet } from './sheet.js';
import { cleanConfig } from './options.js';

self.onmessage = async ({ data: { id, config, ...options } }) => {
  try {
    const progress = (part) => self.postMessage({ id, part });
    const { canvas, ...layout } = await bakeSheet(cleanConfig(config), { ...options, progress });
    const image = canvas.transferToImageBitmap();
    self.postMessage({ id, sheet: { image, ...layout } }, [image]);
  } catch (e) {
    self.postMessage({ id, error: String(e?.message ?? e) });
  }
};
