import { dark, mix } from '../../draw.js';
import leggings from './leggings.js';
const tightsColor = (c) => [mix(dark(c[0], 0.55), '#26232c', 0.5), c[1]];
export const tights = {
  leg(g, r, l, c, near) {
    leggings.leg(g, r, l, tightsColor(c), near);
  },
  hips(g, r, c) {
    leggings.hips(g, r, tightsColor(c));
  },
};
