import { ellipse, p } from '../../draw.js';
import { both, mirrorLike, still } from './front.js';
import { bare, coil, hairline, lay, lock, NAPE, pulled, shaved, shortBack, shortSide, stubbleCap, under } from './shared.js';
const knot = '#a83e38';
export default {
  label: 'Top knot',
  close: true,
  behind: shortBack,
  front(g, c, S) {
    shortSide(g, c);
    if (!S.hat) coil(g, c, S.free, -18, -71, 14);
    under(g, c, bare(S), '35,-26 28,-56 2,-68 -26,-66 -46,-44 -46,-26 -22,-22 0,-34 20,-36');
    pulled(g, c, bare(S), '37,-14 30,-27 14,-33 -4,-29 -20,-19 -34,-20 -47,-24', [-20, -68], { n: 12, w: 14, seed: 8, lift: 1.1 });
    lock(g, c, lay(bare(S), p('20,-50 32,-38 37,-20 36,-4')), 4.4, { seed: 3, root: 0.4, line: 0.24 });
    if (!S.hat) g.paint(ellipse(-18, -59, 8.4, 3.4, 0.08), '#a83e38', { w: 0.5, shade: [2, 1] });
  },
  back(g, c, S, straight) {
    stubbleCap(g, c, straight ? NAPE : p('38,-10 41,-30 0,-36 -46,-28 -46,0 -36,24 -12,34 11,30 29,10'), 280, 20);
    if (!S.hat) coil(g, c, S.free, -7, -72, 15);
    under(g, c, bare(S), '42,-20 34,-54 4,-68 -28,-62 -48,-34 -46,-14 -4,-8 30,-12');
    pulled(g, c, bare(S), '43,-18 30,-9 12,-6 -10,-6 -32,-9 -48,-18', [-7, -68], { n: 12, w: 16, seed: 8, lift: 1.08 });
    if (!S.hat) g.paint(ellipse(-7, -60, 9.6, 3.6), '#a83e38', { w: 0.5, shade: [2, 1] });
  },
  straight: {
    behind: (g, c, S) => !S.hat && coil(g, c, S.free, 0, -75, 15),
    front(g, c, S) {
      both(bare(S), (M) => {
        stubbleCap(g, c, mirrorLike(M, '-24,-36 -33,-42 -37.4,-22 -36.6,-6 -33.6,9! -31.6,0 -30,-10 -26,-22'), 110, 0, 3);
        hairline(g, shaved(c), still(M), '-25.5,-20 -29.6,-9 -32,4', [-42, -30], { n: 20, long: 5, a: 0.75 });
        under(g, c, M, '1,-70 -20,-68 -34,-52 -39,-28 -31,-22 -18,-30 1,-36');
      });
      both(bare(S), (M, i) => pulled(g, c, M, '-39,-24 -33,-21 -25,-23 -14,-31 1,-35', [0, -68], { n: 6, w: 15, seed: 8 + i * 30, lift: 1.1 }));
      lock(g, c, lay(bare(S), p('12,-54 24,-40 31,-22 32,-4')), 4.4, { seed: 3, root: 0.4, line: 0.24 });
      if (!S.hat) g.paint(ellipse(0, -65, 9, 3.6), knot, { w: 0.5, shade: [2, 1] });
    },
  },
};
