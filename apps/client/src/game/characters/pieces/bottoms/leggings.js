import { along } from '../../cloth.js';
import { ellipse } from '../../draw.js';
import { limbWidth, sideSeam, trousers, wrinkle } from './shared.js';
export default {
  label: 'Fitted leggings',
  tight: true,
  colors: [['#2e2f3c', '#6c5a8a'], ['#4a3630', '#a87a50'], ['#3c4a5c', '#8aa4b8'], ['#4f2a36', '#c0607a'], ['#48523c', '#a8b070'], ['#8c8578', '#e0d4bc'], ['#1c1b22', '#4a4654'], ['#16191f', '#8f2438']],
  ...trousers(-1, 1.85, (g, r, l, c) => {
    sideSeam(g, r, l, c[0], -0.45, 1.8, 0.5, { stitches: false });
    const q = [];
    for (let t = 0.2; t < 1.5; t += 0.16) q.push(l.limb.off(t, limbWidth(r, t) * 0.62));
    along(q, 9, (x, y, a, i) => g.at(x, y, a, 1, 1, () => {
      g.taper([[-5, 0], [0, i % 2 ? 2 : -2], [5, 0]], c[1], 1.3, 0.9);
      g.fill(ellipse(0, i % 2 ? -2.6 : 2.6, 2.2, 1.1, i % 2 ? 0.5 : -0.5), c[1], 0.9);
    }),
    );
    wrinkle(g, r, l, c[0], [0.92, 1.03, 1.3], 2);
  }),
};
