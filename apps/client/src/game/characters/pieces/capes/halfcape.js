import { brooch, folds, rope, stud, trim } from '../../cloth.js';
import { curve, dark, lerp } from '../../draw.js';
import { hem, mid, skirtFolds } from '../../fit.js';
import { clothPart, drape, shoulders } from './shared.js';
export default {
  label: 'Half cape on one shoulder',
  colors: [['#7a2030', '#2a1418', '#d5a044'], ['#22242e', '#5a2236', '#b4bcc8'], ['#2c4a6a', '#182638', '#d5a044'], ['#3f5a40', '#22301f', '#c08a40'], ['#4c2f62', '#2a1838', '#b4bcc8'], ['#c9bca4', '#6a5440', '#b98a3c']],
  behind(g, r, c) {
    const k = drape(r, 1.05, 16);
    const w = [lerp(k.wl[0], k.wr[0], 0.5), k.wl[1]];
    const low = [lerp(k.l2[0], k.r2[0], 0.44), k.low + 4];
    clothPart(g, curve([[...k.wl, 1], [...w, 1], [lerp(w[0], low[0], 0.5), lerp(w[1], low[1], 0.5)], [...low, 1], [lerp(low[0], k.l2[0], 0.5), k.low + 10], [k.l2[0] - 9, k.l2[1] + 4, 1], [k.l1[0] - 7, k.l1[1]], k.hl]), c[1], () => skirtFolds(g, { ...k, wr: w, r2: low }, c[1], 5, 0.15));
  },
  back(g, r, c) {
    const k = drape(r, 1.08, 18);
    const w = [lerp(k.wl[0], k.wr[0], 0.16), k.wl[1] - 14 * 0];
    const low = [lerp(k.l2[0], k.r2[0], 0.24), k.low + 4];
    const top = r.m([4, -196]);
    clothPart(g, curve([[...w, 1], top, [...k.wr, 1], k.hr, [k.r1[0] + 5, k.r1[1]], [k.r2[0] + 8, k.r2[1] + 4, 1], [lerp(low[0], k.r2[0], 0.66), k.low + 6], [lerp(low[0], k.r2[0], 0.33), k.low + 14], [...low, 1], [lerp(w[0], low[0], 0.5) - 4, lerp(w[1], low[1], 0.5)]]), c[0], () => {
      const q = { ...k, wl: w, l2: low };
      skirtFolds(g, q, c[0], 7, 0.06);
      trim(g, hem(q).map(([x, y]) => [x, y - 9]), 6.5, dark(c[0], 0.35), c[2], 'vine');
    });
  },
  over(g, r, c) {
    const a = shoulders(r, 0, -1);
    clothPart(g, curve([[-12, -200, 1], [-28, -192], [a + 5, -178], [a - 5, -150], [a - 10, -96], [a - 9, -58, 1], [a + 8, -52], [a + 26, -56, 1], [a + 30, -100], [-15, -142], [4, -170, 1], [0, -186]]), c[0], () => {
      folds(g, c[0], [[[-18, -194], [a + 10, -150], [a, -62]], [[-12, -190], [a + 20, -142], [a + 12, -60]], [[-6, -182], [a + 28, -136], [a + 21, -64]]], 3.2);
      trim(g, [[a - 12, -66], [a + 8, -60], [a + 30, -64]], 6, dark(c[0], 0.35), c[2], 'vine');
      g.taper([[2, -166], [-15, -140], [a + 28, -98], [a + 24, -56]], c[1], 4, 0.95);
    });
    const m = mid(r, -170);
    rope(g, [[-2, -178], [m, -164], [30, -174]], 3, c[2]);
    brooch(g, -4, -178, 8, c[2], c[1]);
    stud(g, 29, -174, c[2], 3);
  },
};
