import { folds, seam, stitch, trim, worn } from '../../cloth.js';
import { dark } from '../../draw.js';
import { tubeOn } from './shared.js';
export default {
  label: 'Leather gauntlets',
  colors: [['#5a3a28', '#c8964a'], ['#2c2a32', '#b83a44'], ['#8a5a38', '#e6cc94'], ['#4a5644', '#c0b080'], ['#6a2a30', '#d8b054'], ['#6a5c50', '#b8b8c0'], ['#1d1a1e', '#b4bcc8'], ['#2a1c18', '#8a5a34']],
  arm(g, r, a, c) {
    const { b } = r;
    const L = a.limb;
    tubeOn(g, a, c[0], 1.4, 2.05, b.elbow + 5, b.wrist + 3, () => {
      const [x, y] = L.point(1.7);
      worn(g, c[0], x - 24, y - 34, 48, 68, 7, 14);
      folds(g, c[0], [[L.off(1.84, 14), L.off(1.89, 0), L.off(1.86, -8)], [L.off(1.94, -14), L.off(1.97, 0)]], 1.8);
      seam(g, c[0], [L.off(1.5, 5), L.off(1.8, 4), L.off(2.04, 3)]);
    });
    tubeOn(g, a, c[0], 1.26, 1.6, b.elbow + 10, b.elbow + 5, () => {
      const w = b.elbow + 9;
      trim(g, [L.off(1.3, -w), L.off(1.35, 0), L.off(1.3, w)], 4.4, dark(c[0], 0.4), c[1], 'dots');
      for (const f of [-0.5, 0.25]) for (const s of [-1, 1]) g.taper([L.off(1.55, w * f), L.off(1.47, w * (f + s * 0.22)), L.off(1.4, w * f)], c[1], 1.6, 0.95);
      stitch(g, [L.off(1.55, -w), L.off(1.6, 0), L.off(1.55, w)], c[1]);
    });
  },
};
