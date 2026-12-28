import { along } from '../../cloth.js';
import { dark, ellipse, light, p, rnd } from '../../draw.js';
import { across } from '../../sides.js';
import { C, lineOf } from './shared.js';
export default {
  label: 'Winter berry crown',
  colors: [['#4a6a44', '#b0303c', '#e6ddd0'], ['#2f4a48', '#c9d4e4', '#b4bcc8'], ['#6a5a34', '#d5802c', '#e6c98a'], ['#3a2c30', '#5a2236', '#8a7a80'], ['#5a7a6a', '#e6e0f0', '#a88ac0'], ['#7a6a44', '#33303c', '#d5a044']],
  draw(g, c, f, wind, straight) {
    const line = straight ? across(f ? '-45,-24 -34,-37 -16,-46 0,-49' : '-46,-34 -26,-27 0,-25') : f ? p('-46,-22 -34,-36 -12,-47 14,-49 34,-41 45,-25') : p('-46,-30 -24,-24 2,-24 26,-30 44,-40');
    lineOf(g, line, '#2c1f1a', 5);
    lineOf(g, line, '#6a4a34', 3);
    const leaf = (x, y, a, l, col) => g.at(x, y, a, 1, 1, () => {
      g.paint(C([[0, 0, 1], [l * 0.4, -l * 0.27], [l, 0, 1], [l * 0.4, l * 0.27]]), col, { w: 0.45, shade: [1.4, 1.8] });
      lineOf(g, [[0, 0], [l * 0.9, 0]], light(col, 0.45), 0.7, 0.8);
    });
    along(line, 5.4, (x, y, a, i) => {
      for (const s of [-1, 1]) leaf(x, y, a + s * (0.6 + rnd(i) * 0.6) + (i % 2 ? Math.PI : 0), 11 + rnd(i + 9) * 5, [c[0], dark(c[0], 0.25), light(c[0], 0.14)][(i + (s > 0 ? 1 : 0)) % 3]);
    });
    along(line, 10.5, (x, y, a, i) => {
      for (const [dx, dy, r] of [[-3, 1, 3], [2, 3, 2.6], [1, -3, 2.8]]) {
        g.paint(ellipse(x + dx, y + dy, r), i % 3 === 2 ? c[2] : c[1], { w: 0.4, shade: [1, 1.2] });
        g.fill(ellipse(x + dx - 0.9, y + dy - 1, 0.7), '#ffffff', 0.9);
      }
    });
  },
};
