import { folds, lace, stud } from '../../cloth.js';
import { light } from '../../draw.js';
export default {
  label: 'Long dark gloves',
  colors: [['#1f1c24', '#b4bcc8'], ['#4a1826', '#d5a044'], ['#1d2c3a', '#b4bcc8'], ['#2f1f3a', '#c9a0d8'], ['#3a2a20', '#d5a044'], ['#e4ddd2', '#b98a3c']],
  arm(g, r, a, c) {
    const { b } = r;
    const L = a.limb;
    g.paint(L.tube(0.78, 2.04, [[0.78, b.elbow + 1.6], [1.1, b.elbow + 1.4], [2, b.wrist + 1.2]], 0.3, 0.2), c[0], {
      w: 0.8,
      shade: [4, 2],
      inside: () => {
        folds(g, c[0], [[L.off(0.96, -12), L.off(1.01, 0)], [L.off(1.05, 12), L.off(1.08, 0)], [L.off(1.84, 10), L.off(1.88, -2)], [L.off(1.93, -10), L.off(1.96, 2)]], 1.6);
        for (let i = 0; i < 6; i++) stud(g, ...L.off(1.4 + i * 0.09, 2.4), c[1], 1.1);
      },
    });
    lace(g, [L.off(0.8, -b.elbow - 1.6), L.off(0.83, 0), L.off(0.8, b.elbow + 1.6)], 5, light(c[0], 0.14), -1);
  },
};
