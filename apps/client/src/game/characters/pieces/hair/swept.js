import { dark, p, sheen } from '../../draw.js';
import { both, mirrorLike, still } from './front.js';
import { bare, flow, hairline, lock, NAPE, shaved, shortBack, shortSide, stubbleCap, under } from './shared.js';
export default {
  label: 'Swept undercut',
  close: true,
  behind: shortBack,
  front(g, c, S) {
    shortSide(g, c);
    under(g, c, bare(S), '36,-24 32,-54 4,-66 -30,-60 -48,-40 -40,-32 -20,-28 0,-34 20,-32');
    [['37,-26 30,-62 -6,-72 -36,-60 -58,-34', 20], ['33,-26 18,-58 -14,-62 -40,-48 -54,-22', 18], ['27,-26 8,-50 -14,-52 -34,-40 -46,-18', 16], ['20,-28 2,-44 -14,-44 -28,-34 -38,-14', 13], ['38,-20 40,-54 14,-76 -14,-75 -42,-60', 18]].forEach(([q, w], i) => lock(g, [c, sheen(c, 0.08), dark(c, 0.06)][i % 3], bare(S)(p(q)), w, { seed: 20 + i * 11, root: 0.5, shine: [0.3, 0.6], line: 0.28 }));
    lock(g, sheen(c, 0.05), bare(S)(p('10,-62 30,-52 38,-32 37,-12')), 10, { seed: 6, root: 0.4, line: 0.28 });
    lock(g, c, bare(S)(p('6,-58 22,-46 29,-30 27,-15')), 7, { seed: 9, root: 0.4, line: 0.28 });
    hairline(g, c, bare(S), '34,-22 22,-28 4,-32 -14,-30', [-16, -56], { n: 26, long: 11, seed: 3 });
  },
  back(g, c, S, straight) {
    stubbleCap(g, c, straight ? NAPE : p('36,-34 39,-6 31,15 14,31 -10,35 -33,25 -46,2 -44,-34 -10,-44'), 280, 40);
    under(g, c, bare(S), '40,-22 38,-50 16,-66 -14,-66 -40,-52 -50,-28 -20,-16 18,-16');
    flow(g, c, bare(S), '12,-66 -14,-74 -42,-60 -56,-34 -58,-14', '14,-66 32,-62 43,-44 45,-24 42,-8', 9, 18, { seed: 20, root: 0.5, shine: [0.3, 0.7], line: 0.28 });
  },
  straight: {
    behind: null,
    front(g, c, S) {
      both(bare(S), (M) => {
        stubbleCap(g, c, mirrorLike(M, '-20,-44 -31,-46 -37,-26 -36.6,-8 -33.6,8! -31.6,0 -30,-10 -25,-24'), 130, 0, 3);
        hairline(g, shaved(c), still(M), '-25,-22 -29.6,-10 -32,4', [-42, -28], { n: 20, long: 5, a: 0.75 });
      });
      under(g, c, bare(S), '30,-24 37,-42 27,-62 0,-70 -28,-62 -40,-40 -35,-26 -24,-26 0,-34 20,-32');
      [['32,-24 40,-54 18,-77 -10,-76 -38,-58', 18], ['31,-25 27,-62 -4,-74 -32,-62 -46,-34', 20], ['25,-27 14,-58 -13,-64 -34,-50 -42,-23', 18], ['15,-30 2,-50 -17,-54 -31,-41 -38,-18', 16], ['4,-32 -8,-45 -19,-46 -29,-34 -34,-14', 13]].forEach(([q, w], i) => lock(g, [c, sheen(c, 0.08), dark(c, 0.06)][i % 3], bare(S)(p(q)), w, { seed: 20 + i * 11, root: 0.5, shine: [0.3, 0.6], line: 0.28 }));
      lock(g, sheen(c, 0.05), bare(S)(p('4,-62 24,-54 32,-34 32,-12')), 10, { seed: 6, root: 0.4, line: 0.28 });
      lock(g, c, bare(S)(p('0,-58 15,-47 22,-32 21,-16')), 7, { seed: 9, root: 0.4, line: 0.28 });
      hairline(g, c, bare(S), '30,-22 18,-29 2,-33 -18,-30 -30,-22', [-8, -58], { n: 28, long: 11, seed: 3 });
    },
  },
};
