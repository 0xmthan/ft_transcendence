import { buckle, GOLD, rope } from '../../cloth.js';
import { dark, light, mix, p, rnd } from '../../draw.js';
import { C, lineOf } from '../../gear.js';
import { logs, strapOf } from './shared.js';
export default {
  label: 'Wicker basket',
  colors: [['#b08448', '#6a4630', '#d8c49a'], ['#8a6238', '#3a4a60', '#c8b088'], ['#c8a468', '#8a3a30', '#efe0b8'], ['#6e5238', '#4a5c40', '#b09468'], ['#a87a54', '#5a3a68', '#d8b894'], ['#5a4a44', '#a8743a', '#9a8a80']],
  draw(g, c, load) {
    logs(g, load, 0, -170);
    g.paint(C(p('-46,-166 0,-156 46,-166 44,-100 36,-40 0,-30 -36,-40 -44,-100')), dark(c[0], 0.4), {
      shade: [12, 6],
      inside: () => {
        for (let y = 0; y < 13; y++) for (let x = 0; x < 9; x++) {
          const [px, py] = [-48 + x * 12 + (y % 2 ? 6 : 0), -156 + y * 10.4 + 6 * (1 - ((x - 4) / 4) ** 2)];
          g.paint(C([[px - 7, py + 1], [px, py - 4.4], [px + 7, py + 1], [px, py + 3.6]]), mix(c[0], light(c[0], 0.3), rnd(x * 7 + y)), { w: 0.35, shade: [1.6, 2] });
          lineOf(g, [[px - 5, py - 0.6], [px, py - 2.4], [px + 5, py - 0.6]], light(c[0], 0.5), 0.6, 0.7);
        }
      },
    });
    rope(g, p('-47,-165 0,-154 47,-165'), 8, c[2]);
    rope(g, p('-37,-40 0,-30 37,-40'), 6, c[2]);
    for (const x of [-20, 20]) {
      strapOf(g, [[x, -158], [x * 0.95, -96], [x * 0.86, -34]], c[1], 7);
      buckle(g, x * 0.93, -80, 12, 11, GOLD);
    }
  },
};
