import { button, fold, seam, stitch } from '../../cloth.js';
import { dark, light, rnd } from '../../draw.js';
import { edges } from '../../fit.js';
import { cuffed } from '../../legs.js';
import { backPockets, belts, sideSeam, trousers, wrinkle } from './shared.js';
export default {
  label: 'Jeans',
  colors: [['#41618a', '#d09a4a'], ['#26324a', '#c08a40'], ['#7d9ab8', '#e0d8c8'], ['#2a2b32', '#6a6a74'], ['#8f949c', '#e8e4dc'], ['#5a6f6c', '#d0a860']],
  ...trousers(
    3,
    1.93,
    (g, r, l, c) => {
      const L = l.limb;
      for (let i = 0; i < 26; i++) {
        const [t, u] = [rnd(i) * 1.9, rnd(i + 40) * 2 - 1];
        g.taper([L.off(t, u * 26), L.off(t + 0.04, u * 26 + 0.6)], i % 2 ? light(c[0], 0.4) : dark(c[0], 0.4), 0.9, 0.5);
      }
      sideSeam(g, r, l, c[0], -0.45, 1.9, 0.86, { thread: c[1] });
      wrinkle(g, r, l, c[0], [0.28, 0.9, 1.02, 1.14, 1.6, 1.72], 2.6);
    },
    16,
  ),
  after(g, r, l, c) {
    const w = 17;
    if (r.wear.boots.top < 1.9) return;
    cuffed(g, l, light(c[0], 0.42), 1.8, 1.93, w + 0.6, w + 1.6, () => {
      stitch(g, [l.limb.off(1.83, -w - 8), l.limb.off(1.88, 0), l.limb.off(1.83, w + 8)], c[1], 0.9);
      fold(g, c[0], [l.limb.off(1.82, w * 0.6), l.limb.off(1.9, w * 0.4)], 1.8);
    });
  },
  waist(g, r, c) {
    const e = edges(r);
    belts(g, r, c[0]);
    if (r.view !== 'front') return backPockets(g, r, c[0], false, c[1]);
    for (const [x, s] of [[e.L(-30) + 3, 1], [e.R(-30) - 2, -1]]) seam(g, c[0], [[x + s * 13, -35], [x + s * 9, -24], [x - s * 4, -20]], { thread: c[1] });
    const o = r.flat ? -7 : 0;
    button(g, 7 + o, -34, c[1], 2.8);
    stitch(g, [[14 + o, -32], [15 + o, -14], [9 + o, -4]], c[1], 0.9);
  },
};
