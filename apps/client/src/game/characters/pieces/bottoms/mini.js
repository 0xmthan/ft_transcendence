import { trim } from '../../cloth.js';
import { dark } from '../../draw.js';
import { hang, hem, skirtFolds, skirtPath } from '../../fit.js';
import { tights } from './tights.js';
export default {
  label: 'Layered short skirt',
  colors: [['#2a2730', '#7a2434'], ['#7a2a36', '#231f28'], ['#33506a', '#d8d2c4'], ['#3f4a34', '#a8783c'], ['#4a2f5a', '#1f1a26'], ['#6a4630', '#d9c8a4']],
  ...tights,
  over(g, r, c) {
    const k = hang(r, 0.66, 12, { waist: -42, grow: 2 });
    const k2 = { ...k, l2: [k.l2[0] - 5, k.l2[1] + 11], r2: [k.r2[0] + 5, k.r2[1] + 11], low: k.low + 11 };
    g.paint(skirtPath(k2, 3.4, 11), c[1], {
      shade: [8, 4],
      inside: () => {
        skirtFolds(g, k2, c[1], 10, 0.4);
      },
    });
    g.paint(skirtPath(k, 2.6, 9), c[0], {
      shade: [10, 4],
      inside: () => {
        skirtFolds(g, k, c[0], 9, 0.24);
        trim(g, hem(k).map(([x, y]) => [x, y - 7]), 5, dark(c[0], 0.35), c[1], 'dots');
      },
    });
  },
};
