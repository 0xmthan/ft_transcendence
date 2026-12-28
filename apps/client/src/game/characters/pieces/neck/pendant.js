import { along, gemstone } from '../../cloth.js';
import { curve, ellipse, INK, mix, sheen } from '../../draw.js';
export default {
  label: 'Layered necklaces',
  colors: [['#d5a044', '#2f8f86'], ['#b4bcc8', '#5a7ab8'], ['#d5a044', '#b0303c'], ['#8a5a34', '#e6dcc8'], ['#b4bcc8', '#8a4aa8'], ['#3a3238', '#d5a044']],
  draw(g, r, c) {
    const w = r.b.neck;
    if (r.view === 'back') {
      for (const d of [0, 4]) g.line(curve([[-w - 6, -196 + d], [0, -190 + d], [w + 6, -196 + d]], false), c[0], 1.2);
      return;
    }
    const chain = (q, s) => {
      g.line(curve(q, false), mix(c[0], INK, 0.7), s + 0.9);
      along(q, s * 1.6, (x, y, a) => g.fill(ellipse(x, y, s * 0.86, s * 0.5, a), sheen(c[0], 0.2)));
    };
    chain([[-w - 4, -198], [-6, -183], [7, -177], [16, -183], [w + 9, -196]], 1.5);
    chain([[-w - 8, -194], [-9, -172], [7, -159], [18, -172], [w + 13, -192]], 1.3);
    g.at(7, -156, 0, 1, 1, () => {
      g.paint(curve([[0, -3, 1], [5, 2], [4, 8], [0, 12, 1], [-4, 8], [-5, 2]]), c[0], { w: 0.45, shade: [1.4, 2], rim: 0.7 });
      gemstone(g, 0, 4, 2.8, c[1]);
    });
    gemstone(g, 7, -174, 2.3, c[1]);
    for (const [x, y] of [[-3, -181], [16, -182]]) g.fill(ellipse(x, y + 1.6, 1.3), c[1]);
  },
};
