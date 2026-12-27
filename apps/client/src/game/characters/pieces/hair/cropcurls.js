import { curve, dark, p, rnd, sample, sheen } from '../../draw.js';
import { both, mirrorLike, still } from './front.js';
import { hairline, lock, NAPE, shaved, shortBack, shortSide, stubbleCap, under, underHat } from './shared.js';
const coils = (g, c, S, list, seed = 0, right) => {
  const all = list.map((q) => underHat(S.hat, q, right)).map(([x, y, r]) => (S.snug ? [x * 0.8 + (right === 34 ? -0.8 : 0), y, r * 0.85] : [x, y, r]));
  all.forEach(([x, y, r]) => g.fill(curve(S(sample([0, 1, 2, 3, 4, 5].map((i) => [x + Math.cos(i * 1.257) * r * 0.8, y + Math.sin(i * 1.257) * r * 0.8]), 10))), dark(c, 0.38)));
  all.forEach(([x, y, r], i) => {
    const dir = rnd(seed + i * 3) > 0.5 ? 1 : -1;
    const from = -1.57 - dir * (0.5 + rnd(seed + i * 5) * 1.1);
    const pts = [];
    for (let k = 0; k <= 9; k++) {
      const a = from + dir * k * 0.62;
      const q = r * (1 - k * 0.065);
      pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q * 0.94]);
    }
    lock(g, [c, sheen(c, 0.1), dark(c, 0.08)][i % 3], S(pts), r * 0.86, { seed: seed + i * 7, root: 0.3, tip: 0.1, line: 0.4, shine: [0.2, 0.6] });
  });
};
const spots = (q, r) => p(q).map(([x, y], i) => [x, y, r + (rnd(i * 3 + r) - 0.5) * 2]);
export default {
  label: 'Curly crop',
  close: true,
  behind: shortBack,
  front(g, c, S) {
    shortSide(g, c);
    under(g, c, S, '42,-26 42,-48 24,-64 0,-69 -26,-64 -46,-46 -50,-24 -34,-22 -18,-30 0,-34 22,-32', 0.38);
    const list = [...spots('-49,-24 45,-26 -50,-38 46,-40 -43,-52 38,-53 -30,-62 26,-63 -15,-68 11,-69 -2,-70', 11), ...spots('-37,-28 -36,-42 35,-42 -24,-53 24,-52 -9,-58 9,-58', 11), ...spots('-24,-39 25,-40 -11,-46 12,-46 1,-47', 10), ...spots('-24,-26 35,-27 -13,-30 25,-29 14,-31 -2,-31 6,-35', 8)];
    coils(g, c, S, list, 11);
  },
  back(g, c, S, straight) {
    stubbleCap(g, c, straight ? NAPE : p('36,-34 39,-6 31,15 14,31 -10,35 -33,25 -46,2 -44,-34 -10,-44'), 280, 40);
    under(g, c, S, '44,-10 44,-44 24,-65 -3,-70 -30,-64 -50,-42 -50,-10 -30,2 -4,6 26,2', 0.38);
    const list = [...spots('-34,6 27,6 -20,10 13,10 -4,12', 8), ...spots('-46,-6 40,-6 -33,-5 27,-5 -19,-1 13,-1 -3,1', 10), ...spots('-51,-22 45,-22 -53,-37 46,-37 -46,-51 40,-51 -34,-61 28,-61 -19,-67 13,-67 -3,-69', 11), ...spots('-38,-20 32,-20 -39,-36 33,-36 -24,-15 18,-15 -30,-49 24,-49 -3,-13 -14,-56 8,-56', 12), ...spots('-23,-31 17,-31 -12,-42 7,-42 -3,-28', 12)];
    coils(g, c, S, list, 23, 34);
  },
  straight: {
    behind: null,
    front(g, c, S) {
      both(S, (M) => {
        const side = '-20,-44 -31,-46 -37,-26 -36.6,-8 -33.6,8! -31.6,0 -30,-10 -25,-24';
        stubbleCap(g, c, mirrorLike(M, side), 130, 0, 3);
        hairline(g, shaved(c), still(M), '-25,-22 -29.6,-10 -32,4', [-42, -28], { n: 20, long: 5, a: 0.75 });
        under(g, c, M, '1,-70 -24,-65 -42,-48 -44,-26 -30,-24 -16,-31 1,-34', 0.38);
      });
      const list = [...spots('-43,-26 43,-26 -46,-39 46,-39 -40,-52 40,-52 -28,-62 28,-62 -14,-68 14,-68 0,-70', 11), ...spots('-34,-40 34,-40 -24,-52 24,-52 -9,-58 9,-58', 11), ...spots('-23,-39 23,-39 -11,-46 12,-46 0,-47', 10), ...spots('-30,-28 30,-28 -20,-28 20,-29 -10,-31 11,-31 0,-32', 8)];
      coils(g, c, S, list, 11, 40);
    },
  },
};
