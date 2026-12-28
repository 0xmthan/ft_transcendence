import { folds, seam, stitch } from '../../cloth.js';
import { lerp, light } from '../../draw.js';
import { cuffed, strap } from '../../legs.js';
import { foot, shaft } from './shared.js';
export default {
  label: 'Thigh-high boots',
  top: 0.6,
  colors: [['#231f24', '#8f2438', '#b4bcc8'], ['#4a2c20', '#2c2220', '#d5a044'], ['#2c3a4a', '#1c242e', '#b4bcc8'], ['#4a1c28', '#241a1e', '#d5a044'], ['#6a5a48', '#3a3028', '#c98f3c'], ['#342a44', '#1e1828', '#b89ac8']],
  draw(g, r, l, c) {
    foot(g, r, l, c[0], { sole: '#17131a' });
    shaft(g, r, l, c[0], 0.62, 2, () => {
      folds(g, c[0], [[l.limb.off(0.94, -18), l.limb.off(1, 0), l.limb.off(0.96, 12)], [l.limb.off(1.06, 18), l.limb.off(1.1, 2)]], 2.4);
      seam(g, c[0], [0.66, 0.9, 1.1, 1.4, 1.7, 1.95].map((t) => l.limb.off(t, 11 - t * 2)));
    });
    const w = lerp(r.b.thigh, r.b.knee, 0.62) + 3.6;
    cuffed(g, l, c[1], 0.58, 0.74, w, w + 2.4, () => stitch(g, [l.limb.off(0.7, -w - 2), l.limb.off(0.76, 0), l.limb.off(0.7, w + 2)], light(c[1], 0.5)));
    strap(g, r, l, 1.12, c[1], r.b.knee + 2.4, c[2]);
    strap(g, r, l, 1.76, c[1], lerp(r.b.calf, r.b.ankle, 0.72) + 3.4, c[2]);
  },
};
