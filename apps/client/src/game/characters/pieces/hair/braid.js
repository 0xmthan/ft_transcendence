import { dark, p, sheen } from '../../draw.js';
import { HALF, sides, SMALL, WIDE } from './front.js';
import { braid, flow, lay, lock, SIDEFAR, SKULL, under, wave, wisps } from './shared.js';
export default {
  label: 'Side braid',
  behind(g, c, S) {
    for (let i = 0; i < 4; i++) lock(g, dark(c, 0.32), S([[-40 + i * 10, -20], [-46 + i * 9, 10], [-38 + i * 4, 40]]), 18, { seed: i, shine: 0 });
  },
  front(g, c, S) {
    under(g, c, S, SKULL);
    flow(g, c, S, ...SIDEFAR, 3, 12, { seed: 33, tail: ([x, y], i) => wave(x, y, 14 + i * 6, 3, 0.7, i, 1) });
    flow(g, c, S, '23,-64 -8,-74 -39,-62 -56,-37 -58,-2 -43,36', '27,-43 11,-35 -8,-24 -22,-7 -31,13 -36,36', 8, 16, { seed: 21, tip: 0.35, shine: [0.18, 0.62] });
    lock(g, sheen(c, 0.07), lay(S, p('26,-55 13,-38 -3,-24 -16,-6 -21,14 -18,36')), 6, { seed: 44, root: 0.4, line: 0.26 });
    wisps(g, c, S, ['25,-52 6,-32 -8,-19 -13,2 -10,18', '30,-52 38,-32 40,-8 37,14']);
  },
  over(g, c, S) {
    braid(g, c, S(p('-39,34 -41,58 -35,88 -31,120')), 12, '#4f86a8');
  },
  back(g, c, S) {
    under(g, c, S, '-46,-30 -24,-66 2,-70 28,-64 46,-30 46,10 24,36 -8,42 -40,34 -54,4', 0.34);
    flow(g, c, S, '-3,-68 -34,-68 -56,-40 -56,4 -16,40', '4,-68 30,-66 49,-38 46,6 4,40', 10, 18, { seed: 9, tip: 0.4, shine: [0.3, 0.66] });
    braid(g, c, S(p('-6,38 -4,68 -7,100 -4,136')), 14, '#4f86a8');
  },
  straight: {
    front(g, c, S) {
      const [L, R] = sides(S);
      const o = { tip: 0.35, shine: [0.18, 0.62] };
      for (const M of [L, R]) under(g, c, M, HALF);
      const back = ([x, y], i) => wave(x, y, 12 + i * 5, 3, 0.7, i, 2);
      flow(g, c, R, SMALL[0], SMALL[1], 5, 14, { seed: 33, tail: back });
      const [outer, inner] = [WIDE[0].replace('-51,20', '-42,36'), WIDE[1].replace('-33,27', '-35,37')];
      flow(g, c, L, outer, inner, 7, 16, { ...o, seed: 21 });
      const strand = p('12,-54 -3,-40 -17,-28 -26,-10 -30,12 -28,34');
      lock(g, sheen(c, 0.07), lay(L, strand), 6, { seed: 44, root: 0.4, line: 0.26 });
      wisps(g, c, L, ['12,-52 -8,-34 -20,-20 -26,0 -24,18']);
      wisps(g, c, R, ['-14,-52 -24,-34 -29,-12 -28,12']);
    },
    over: (g, c, S) => braid(g, c, S(p('-39,35 -42,58 -37,88 -34,120')), 12, '#4f86a8'),
  },
};
