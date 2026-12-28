import { dark } from '../../draw.js';
import { both, fringeFront, HALF } from './front.js';
import { flow, fringe, lock, SKULL, under } from './shared.js';
export default {
  label: 'Chin bob',
  behind(g, c, S) {
    for (let i = 0; i < 7; i++) lock(g, dark(c, 0.32), S([[-42 + i * 13, -16], [-46 + i * 14, 14], [-42 + i * 13, 46]]), 18, { seed: i * 5, shine: 0, tip: 0.5, root: 0.8 });
  },
  front(g, c, S) {
    under(g, c, S, SKULL);
    const o = { tip: 0.32, shine: [0.2, 0.66] };
    flow(g, c, S, '18,-64 34,-64 48,-46 53,-20 52,12 44,38', '19,-46 28,-38 35,-24 40,-6 41,14 37,34', 3, 14, { ...o, seed: 3 });
    flow(g, c, S, '12,-65 -16,-73 -43,-60 -57,-32 -59,6 -46,48', '14,-48 -2,-40 -16,-28 -25,-8 -28,18 -17,42', 7, 18, { ...o, seed: 8 });
    fringe(g, c, S, 3);
  },
  back(g, c, S) {
    under(g, c, S, '-46,-30 -24,-66 2,-70 28,-64 46,-30 48,14 40,40 0,48 -44,44 -54,10', 0.34);
    flow(g, c, S, '-3,-68 -34,-68 -55,-40 -60,2 -48,46', '4,-68 30,-66 48,-40 52,0 42,40', 9, 19, { seed: 9, tip: 0.4, shine: [0.26, 0.72] });
  },
  straight: {
    front(g, c, S) {
      both(S, (M, i) => {
        under(g, c, M, HALF);
        flow(g, c, M, '0,-66 -24,-72 -45,-57 -56,-30 -57,6 -46,48', '0,-48 -12,-42 -24,-29 -32,-8 -35,18 -28,43', 6, 17, { tip: 0.32, shine: [0.2, 0.66], seed: 3 + i * 40 });
      });
      fringeFront(g, c, S, 3);
    },
  },
};
