import { buckle, folds, stitch } from '../../cloth.js';
import { dark, ellipse, light, mix, p, rnd, sheen } from '../../draw.js';
import { C, lineOf } from '../../gear.js';
import { logs, strapOf } from './shared.js';
export default {
  label: 'Canvas rucksack',
  colors: [['#7a6a44', '#5a3a28', '#c8a050'], ['#4a5f74', '#3a2a28', '#c0c4c8'], ['#8a4434', '#4a2c24', '#d8b05a'], ['#55684a', '#6a4630', '#d0a858'], ['#6a5240', '#2e2628', '#b8bcc0'], ['#c0a878', '#7a4a30', '#8c6c3c'], ['#2b2c33', '#1d181a', '#b4bcc8'], ['#3a2226', '#241719', '#c08a40']],
  draw(g, c, load) {
    logs(g, load, 0, -178);
    g.at(0, -108, 0, 1 + load * 0.045, 1 + load * 0.02, () => {
      const weave = (n, s) => {
        for (let i = 0; i < n; i++) {
          const [x, y] = [-56 + rnd(i + s) * 112, -64 + rnd(i + s + 200) * 124];
          g.taper([[x, y], [x + 4, y + 0.6], [x + 8, y]], i % 2 ? dark(c[0], 0.5) : light(c[0], 0.35), 0.7, 0.5);
        }
      };
      g.paint(C(p('-44,-50 0,-62 44,-50 52,0 48,48 0,58 -48,48 -52,0')), c[0], {
        shade: [11, 8],
        inside: () => {
          weave(60, 1);
          folds(g, c[0], [p('-42,30 -20,42 4,40'), p('44,10 30,24 28,44'), p('-46,-6 -36,8 -38,24')], 3.4);
        },
      });
      for (const x of [-56, 44]) g.paint(C([[x, -2], [x + 12, -4], [x + 14, 30], [x + 6, 38], [x - 3, 32]]), light(c[0], 0.06), {
        w: 0.8,
        shade: [4, 3],
        inside: () => {
          folds(g, c[0], [[[x, 14], [x + 7, 20], [x + 13, 16]]], 2.4);
          stitch(g, [[x, 4], [x + 13, 3]], light(c[0], 0.5));
        },
      });
      g.paint(C(p('-32,6! 32,6! 34,40 0,47 -34,40')), light(c[0], 0.07), {
        w: 0.8,
        shade: [6, 5],
        inside: () => {
          weave(30, 9);
          stitch(g, p('-29,10 -31,37 0,43 31,37 29,10'), light(c[0], 0.55));
          folds(g, c[0], [p('-28,36 -10,30 6,34')], 2.6);
        },
      });
      g.paint(C(p('-47,-50 0,-66 47,-50 52,-14 28,-4! 0,0 -28,-4! -52,-14')), mix(c[0], c[1], 0.22), {
        shade: [9, 7],
        inside: () => {
          weave(50, 5);
          stitch(g, p('-47,-16 -26,-8 0,-4 26,-8 47,-16'), light(c[0], 0.55));
          g.soft(-18, -44, 22, 10, sheen(c[0], 0.5), 0.4);
          folds(g, c[0], [p('-46,-38 -26,-30 -8,-36'), p('46,-36 30,-24 14,-26')], 3);
        },
      });
      for (const x of [-22, 22]) {
        strapOf(g, [[x, -42], [x + 0.4, -10], [x, 20]], c[1], 9);
        buckle(g, x, 8, 15, 13, c[2]);
        for (const y of [14, 17.6]) g.fill(ellipse(x, y, 0.8), dark(c[1], 0.8));
      }
    });
    g.paint(C(p('-52,-48 0,-44 52,-48 58,-36 52,-24 0,-20 -52,-24 -58,-36')), '#8f4438', {
      shade: [4, 7],
      inside: () => {
        for (const y of [-42, -30]) lineOf(g, [[-60, y], [0, y + 4], [60, y]], '#d8b98c', 2);
        lineOf(g, [[-60, -36], [0, -32], [60, -36]], '#33404f', 4.4);
        folds(g, '#8f4438', [p('-48,-44 -40,-34 -46,-26'), p('8,-42 14,-32 8,-22')], 2.4);
      },
    });
    for (const x of [-30, 30]) {
      strapOf(g, [[x, -49], [x + 3, -34], [x, -20]], c[1], 5.4);
      buckle(g, x + 2, -34, 9, 8, c[2]);
    }
  },
};
