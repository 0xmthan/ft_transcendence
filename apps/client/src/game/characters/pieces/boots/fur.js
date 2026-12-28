import { fur, stitch, trim } from '../../cloth.js';
import { p } from '../../draw.js';
import { foot, shaft } from './shared.js';
export default {
  label: 'Fur boots',
  top: 1.42,
  colors: [['#7a5434', '#e8e0d0', '#c04a30'], ['#8fa4c0', '#f0f0f2', '#4a7298'], ['#5a4638', '#d8b98c', '#3f7a7c'], ['#4a4450', '#b8b0bc', '#8a5070'], ['#a07a50', '#f2e6cc', '#5a7a4c'], ['#6a3a34', '#e6d2b8', '#d9a94e'], ['#26242c', '#5a5662', '#7a2a30'], ['#2e221c', '#7a6450', '#a8783c']],
  draw(g, r, l, c) {
    const { limb: L } = l;
    foot(g, r, l, c[0], { wide: 0.05, sole: '#3a2c26', ahead: { inside: (heel) => stitch(g, p(heel ? '-17,22 0,26 17,22' : '-22,23 -11,18 0,16 11,18 22,23'), c[2], 1.2) }, inside: () => stitch(g, r.view === 'front' ? [[12, 6], [30, 15], [43, 24]] : [[12, 4], [24, 9], [34, 16]], c[2], 1.2) });
    shaft(g, r, l, c[0], 1.42, 6, () => {
      const w = r.b.calf + 6;
      trim(g, [L.off(1.66, -w), L.off(1.71, 0), L.off(1.66, w)], 11, c[2], c[1], 'diamond');
      for (const t of [1.56, 1.77]) stitch(g, [L.off(t, -w), L.off(t + 0.05, 0), L.off(t, w)], c[1], 1.2);
    });
    fur(g, [L.off(1.88, r.b.ankle + 7), L.point(1.94), L.off(1.88, -r.b.ankle - 7)], 8.4, c[1], 3);
    fur(g, [L.off(1.4, r.b.calf + 8), L.point(1.46), L.off(1.4, -r.b.calf - 8)], 11.5, c[1]);
  },
};
