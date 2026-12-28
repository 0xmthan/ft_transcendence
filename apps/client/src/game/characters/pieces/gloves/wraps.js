import { buckle, GOLD, stitch, worn } from '../../cloth.js';
import { lerp, light } from '../../draw.js';
import { tubeOn } from './shared.js';
export default {
  label: 'Leather bracers',
  colors: [['#6a4030', '#3a2420'], ['#3a3438', '#8a6a48'], ['#8a6240', '#4a3226'], ['#4c5a44', '#2e382c'], ['#7a2e34', '#d8b054'], ['#8a8a90', '#4a4c56'], ['#211c1f', '#b4bcc8'], ['#2c2a30', '#6a2834']],
  arm(g, r, a, c) {
    const L = a.limb;
    const { b } = r;
    tubeOn(g, a, c[0], 1.34, 1.94, b.elbow + 4.6, b.wrist + 3.6, () => {
      const [x, y] = L.point(1.65);
      worn(g, c[0], x - 24, y - 30, 48, 60, 11, 14);
      for (const t of [1.38, 1.87]) stitch(g, [L.off(t, -24), L.off(t + 0.05, 0), L.off(t, 24)], light(c[0], 0.5));
    });
    for (const t of [1.47, 1.62, 1.77]) {
      const w = lerp(b.elbow + 5, b.wrist + 4.4, (t - 1.34) / 0.6);
      g.paint(L.tube(t, t + 0.06, [[0, w], [2, w]], 0.3, -0.2), c[1], { w: 0.55, shade: [2, 1] });
      const [x, y] = L.off(t + 0.07, -w * 0.2);
      const d = L.dir(t);
      buckle(g, x, y, 7, 8, GOLD, Math.atan2(d[1], d[0]) - Math.PI / 2);
    }
  },
};
