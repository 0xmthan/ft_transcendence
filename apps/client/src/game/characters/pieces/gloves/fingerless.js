import { folds, stitch } from '../../cloth.js';
import { tubeOn } from './shared.js';
export default {
  label: 'Fingerless gloves',
  colors: [['#4a4a54', '#a8a8b4'], ['#6a4a34', '#c8a070'], ['#7a3438', '#e0b0a0'], ['#4a5c48', '#b0c09c'], ['#8a7a60', '#5a4838'], ['#35465c', '#9ab4cc'], ['#1f1d22', '#5a5662'], ['#2a1a1c', '#8f2438']],
  arm(g, r, a, c) {
    const L = a.limb;
    const w = r.b.wrist + 3.4;
    tubeOn(g, a, c[0], 1.66, 2.05, w + 1.6, w, () => {
      folds(g, c[0], [[L.off(1.74, w), L.off(1.79, 0)], [L.off(1.84, -w), L.off(1.88, 2)], [L.off(1.92, w), L.off(1.96, 0)]], 1.8);
      stitch(g, [L.off(1.7, -w), L.off(1.73, 0), L.off(1.7, w)], c[1], 1.2);
    });
  },
};
