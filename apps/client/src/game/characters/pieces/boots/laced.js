import { fold, GOLD, seam, stitch, trim } from '../../cloth.js';
import { dark, light, p } from '../../draw.js';
import { cuffed } from '../../legs.js';
import { foot, laces, shaft } from './shared.js';
export default {
  label: 'Tall laced boots',
  top: 1.04,
  colors: [['#5a3324', '#b0303c', '#3a4590'], ['#33303a', '#c8b48c', '#7a2434'], ['#7a5232', '#e0c890', '#5a7a5c'], ['#4a2c38', '#d9a94e', '#8a5068'], ['#8a7a66', '#5a3a30', '#c9b898'], ['#2c3c4c', '#c0c8d0', '#4a6a80'], ['#1f1b20', '#7a2434', '#322a30'], ['#1d2126', '#8b929c', '#2f3640']],
  draw(g, r, l, c) {
    foot(g, r, l, c[0], { ahead: { inside: (heel) => stitch(g, p(heel ? '-16,12 0,16 16,12' : '-21,20 -11,15 0,13 11,15 21,20'), light(c[0], 0.5)) }, inside: () => stitch(g, r.view === 'front' ? [[18, 4], [30, 18], [29, 32]] : [[18, 0], [24, 12], [20, 27]], light(c[0], 0.5)) });
    shaft(g, r, l, c[0], 1.06, 3, () => {
      if (r.view === 'front') g.paint(l.limb.tube(1.2, 1.98, [[1, 6], [2, 5]], 0.1, 0.1), dark(c[0], 0.4), { w: 0.4, shade: [2, 1] });
      else seam(g, c[0], [l.limb.off(1.1, 2), l.limb.off(1.5, 2), l.limb.off(1.95, 2)]);
    });
    if (r.view === 'front') laces(g, l, c[1], 1.24, 1.9, 6.6);
    cuffed(g, l, c[2], 1, 1.2, r.b.knee + 4, r.b.calf + 9, () => {
      const w = r.b.calf + 8;
      trim(g, [l.limb.off(1.13, -w), l.limb.off(1.17, 0), l.limb.off(1.13, w)], 5, dark(c[2], 0.35), GOLD, 'vine');
      fold(g, c[2], [l.limb.off(1.02, w * 0.4), l.limb.off(1.08, w * 0.3)], 2);
    });
  },
};
