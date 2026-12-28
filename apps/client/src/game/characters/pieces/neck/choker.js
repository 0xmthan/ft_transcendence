import { gemstone, GOLD, lace } from '../../cloth.js';
import { curve, ellipse, INK, light, mix, sheen } from '../../draw.js';
const bow = (g, x, y, c, s = 0.7) => {
  for (const d of [-1, 1]) {
    g.taper([[x, y], [x + d * 4 * s, y + 9 * s], [x + d * 7 * s, y + 20 * s]], c, 2.8 * s);
    g.paint(curve([[x, y, 1], [x + d * 9 * s, y - 6 * s], [x + d * 13 * s, y], [x + d * 8 * s, y + 4 * s]]), c, { w: 0.5, shade: [1.5, 2] });
  }
};
export default {
  label: 'Jewel choker',
  colors: [['#2c2630', '#c0364a'], ['#6a4630', '#4a9a8c'], ['#8a2c38', '#e0b050'], ['#3a4a6a', '#a8d4e8'], ['#d8cfc0', '#7a4a90'], ['#3f4a38', '#e08a3c'], ['#17151a', '#8fb4c8'], ['#17151a', '#d5a044']],
  draw(g, r, c) {
    const w = r.b.neck;
    const y = -203;
    const line = r.view === 'front' ? [[-w - 1.4, y - 3], [-3, y + 2.6], [6, y + 3], [w + 5, y - 2.4]] : [[-w - 3, y - 3], [0, y + 1], [w + 3, y - 3]];
    lace(g, line.map(([a, b]) => [a, b + 1.6]), 3.6, light(c[0], 0.12));
    g.line(curve(line, false), mix(c[0], INK, 0.7), 6);
    g.line(curve(line, false), c[0], 4.6);
    g.line(curve(line.map(([a, b]) => [a, b - 1.6]), false), light(c[0], 0.4), 0.6, 0.8);
    if (r.view === 'front') {
      g.paint(ellipse(5, y + 3, 5, 5.8), GOLD, { w: 0.45, shade: [1.6, 2], rim: 0.7 });
      for (let i = 0; i < 8; i++) g.fill(ellipse(5 + Math.cos(i * 0.785) * 4.2, y + 3 + Math.sin(i * 0.785) * 4.9, 0.6), sheen(GOLD, 0.8));
      gemstone(g, 5, y + 3, 3, c[1]);
      g.line(curve([[5, y + 8.4], [5.2, y + 11]], false), GOLD, 1);
      g.paint(curve([[5.2, y + 10, 1], [8, y + 15], [5.2, y + 18.6], [2.6, y + 15]]), c[1], { w: 0.4, shade: [1, 1.4] });
      g.fill(ellipse(4.4, y + 14, 0.7), '#ffffff', 0.9);
    } else bow(g, 0, y + 1, c[0]);
  },
};
