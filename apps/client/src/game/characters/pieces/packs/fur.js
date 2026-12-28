import { fur, GOLD, rope, stitch, stud, worn } from '../../cloth.js';
import { dark, light, p } from '../../draw.js';
import { C, lineOf } from '../../gear.js';
import { logs, strapOf } from './shared.js';
export default {
  label: 'Fur trail pack',
  colors: [['#8a6a50', '#4a3028', '#c8432f'], ['#c8c0b4', '#4a4650', '#3f7fae'], ['#5a4238', '#2e2224', '#d0a050'], ['#a88458', '#5a3426', '#4f8a52'], ['#6a6a74', '#33303a', '#c98a4a'], ['#e0d2b8', '#7a4a34', '#7d4f94'], ['#33303a', '#1d1a1f', '#8f2438']],
  draw(g, c, load) {
    logs(g, load, 0, -174);
    g.paint(C(p('-48,-160 0,-174 48,-160 54,-106 48,-50 0,-38 -48,-50 -54,-106')), c[1], {
      shade: [10, 7],
      inside: () => {
        worn(g, c[1], -50, -170, 100, 130, 3, 30);
        stitch(g, p('-46,-58 0,-46 46,-58'), light(c[1], 0.5));
      },
    });
    fur(g, p('-44,-100 0,-106 44,-100'), 16, c[0], 4);
    fur(g, p('-46,-126 0,-134 46,-126'), 17, c[0], 2);
    fur(g, p('-44,-152 0,-162 44,-152'), 16, c[0]);
    for (const x of [-22, 22]) {
      strapOf(g, [[x, -170], [x * 1.1, -120], [x, -66]], light(c[1], 0.12), 6);
      g.paint(C([[x - 9, -70], [x, -73], [x + 9, -70], [x + 10, -66], [x, -65], [x - 10, -66]]), '#e6dcc2', {
        w: 0.5,
        shade: [2, 2],
        inside: () => {
          for (const d of [-4, 0, 4]) lineOf(g, [[x + d, -73], [x + d, -64]], '#8a7250', 0.7, 0.7);
        },
      });
    }
    rope(g, p('-34,-52 -38,-40 -37,-28'), 2, '#cbb894');
    for (const [x, y, k] of [[-41, -24, 0.3], [-33, -24, -0.3]]) g.at(x, y, k, 1, 1, () => g.paint(C(p('-3,-6 3,-6 3.4,8 0,18! -3.4,8')), c[2], {
      w: 0.5,
      shade: [1.6, 2],
      inside: () => {
        for (let i = 0; i < 5; i++) g.taper([[0, -4 + i * 4], [3, -1 + i * 4]], dark(c[2], 0.5), 0.8);
      },
    }),
    );
    stud(g, -37, -30, GOLD, 2.4);
  },
};
