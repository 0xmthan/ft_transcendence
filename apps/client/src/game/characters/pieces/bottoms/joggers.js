import { curve, dark, INK, light, mix } from '../../draw.js';
import { cuffed } from '../../legs.js';
import { limbWidth, onLeg, trousers, wrinkle } from './shared.js';
export default {
  label: 'Soft joggers',
  colors: [['#8a8f98', '#ece8e0'], ['#25262c', '#d8d4cc'], ['#3a4a66', '#dfe6ee'], ['#6a3440', '#efdcd0'], ['#55664c', '#e4e0c8'], ['#cdbfa6', '#6a5a48']],
  ...trousers(
    5,
    1.9,
    (g, r, l, c, near) => {
      wrinkle(g, r, l, c[0], [0.3, 0.6, 0.86, 1, 1.14, 1.4, 1.56, 1.7], 3);
      const s = (near ? 1 : -1) * (r.view === 'front' ? 1 : -1);
      for (const d of [0.74, 1]) g.line(curve([-0.5, -0.2, 0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8].map((t) => onLeg(r, l, t, s * (limbWidth(r, t) * d + 1))), false), c[1], 3);
    },
    14,
  ),
  after(g, r, l, c) {
    if (r.wear.boots.top < 1.9) return;
    cuffed(g, l, light(c[0], 0.05), 1.78, 1.92, r.b.ankle + 4, r.b.ankle + 2.4, () => {
      for (let i = -4; i < 5; i++) g.line(curve([l.limb.off(1.76, i * 3.6), l.limb.off(1.98, i * 3.4)], false), dark(c[0], 0.5), 1.1, 0.75);
    });
  },
  waist(g, r, c) {
    if (r.view !== 'front') return;
    for (const [x, l] of r.flat ? [[-4, 23], [2, 21]] : [[5, 24], [11, 20]]) {
      g.line(curve([[x, -36], [x + 2, -24], [x, -36 + l]], false), mix(c[1], INK, 0.75), 3.4);
      g.line(curve([[x, -36], [x + 2, -24], [x, -36 + l]], false), c[1], 2.1);
    }
  },
};
