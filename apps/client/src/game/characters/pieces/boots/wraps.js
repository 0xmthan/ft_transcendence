import { buckle, folds, GOLD, seam, stitch } from '../../cloth.js';
import { clamp, curve, lerp, light, p } from '../../draw.js';
import { cuffed } from '../../legs.js';
import { foot, shaft } from './shared.js';
export default {
  label: 'Wrapped boots',
  top: 1.4,
  colors: [['#7a4a2c', '#c0b08c'], ['#4a3a34', '#8a7a68'], ['#5a5a44', '#c8b888'], ['#7a3a30', '#d8c4a0'], ['#3c4250', '#a0a8b0'], ['#94704a', '#e6dcc4'], ['#241f1f', '#4c4642'], ['#22262c', '#5a3a30']],
  draw(g, r, l, c) {
    const { limb: L } = l;
    const w = r.b.calf + 5;
    foot(g, r, l, c[0], {
      ahead: { inside: () => seam(g, c[0], p('0,-8 0.6,12 0,36')) },
      inside: () => {
        const q = r.view === 'front' ? [[8, -4], [20, 10], [14, 33]] : [[6, -4], [20, 6], [12, 28]];
        seam(g, c[0], q);
      },
    });
    cuffed(g, l, c[1], 1.36, 1.56, w + 1.6, w + 1.4, () => folds(g, c[1], [[L.off(1.4, w), L.off(1.46, 0), L.off(1.42, -w)], [L.off(1.38, w * 0.4), L.off(1.42, -w * 0.4)], [L.off(1.48, w), L.off(1.53, 0), L.off(1.49, -w)]], 2.2));
    shaft(g, r, l, c[0], 1.52, 4);
    for (const [t, d] of [[1.54, 0.09], [1.62, -0.09], [1.7, 0.09], [1.78, -0.09], [1.86, 0.08], [1.93, -0.06]]) {
      const k = lerp(r.b.calf, r.b.ankle, clamp((t - 1.4) / 0.5, 0, 1)) + 5;
      const s = light(c[0], 0.14);
      g.paint(curve([[...L.off(t, k), 1], L.off(t + d * 0.5 + 0.05, 0), [...L.off(t + d, -k), 1], [...L.off(t + d + 0.065, -k), 1], L.off(t + d * 0.5 + 0.115, 0), [...L.off(t + 0.065, k), 1]]), s, { w: 0.55, shade: [2, 2], inside: () => stitch(g, [L.off(t + 0.032, k), L.off(t + d * 0.5 + 0.082, 0), L.off(t + d + 0.032, -k)], light(s, 0.5), 0.8) });
    }
    if (r.view === 'front') buckle(g, ...L.off(1.62, -2), 9, 8, GOLD);
  },
};
