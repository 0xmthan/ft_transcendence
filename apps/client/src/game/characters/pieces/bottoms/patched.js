import { stitch, worn } from '../../cloth.js';
import { curve, light } from '../../draw.js';
import { sideSeam, trousers, wrinkle } from './shared.js';
export default {
  label: 'Leather trousers',
  tight: true,
  colors: [['#6a4a34', '#8a6446'], ['#3a302e', '#5a4640'], ['#4a5040', '#6c725c'], ['#5a4660', '#7c6684'], ['#7a6a54', '#a08c70'], ['#40485a', '#606a80'], ['#231f22', '#3a3236'], ['#2e1f1c', '#4c332b']],
  ...trousers(1.5, 1.86, (g, r, l, c) => {
    const [x, y] = l.limb.point(0.5);
    worn(g, c[0], x - 30, y - 60, 62, 210, 4, 30);
    sideSeam(g, r, l, c[0], -0.45, 1.8, 0.7);
    wrinkle(g, r, l, c[0], [0.36, 0.6, 1.24, 1.38]);
    if (r.view === 'front') {
      const w = r.b.knee;
      const path = curve([l.limb.off(0.74, w * 0.62), l.limb.off(0.72, 0), l.limb.off(0.76, -w * 0.76), l.limb.off(1, -w * 0.84), l.limb.off(1.2, -w * 0.62), l.limb.off(1.24, 0), l.limb.off(1.18, w * 0.56), l.limb.off(1, w * 0.74)]);
      g.paint(path, c[1], { w: 0.6, shade: [4, 3], inside: () => worn(g, c[1], x - 20, y + 20, 44, 70, 9, 14) });
      stitch(g, [l.limb.off(0.78, w * 0.48), l.limb.off(0.76, 0), l.limb.off(0.8, -w * 0.62), l.limb.off(1, -w * 0.7), l.limb.off(1.17, -w * 0.5), l.limb.off(1.2, 0), l.limb.off(1.15, w * 0.44), l.limb.off(1, w * 0.6), l.limb.off(0.78, w * 0.48)], light(c[1], 0.55));
    }
  }),
};
