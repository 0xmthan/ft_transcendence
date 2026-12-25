import { curve, ellipse, p } from '../../draw.js';
import { both, framingFront } from './front.js';
import { coil, FAR, flow, framing, SKULL, under } from './shared.js';
export default {
  label: 'Low bun',
  front(g, c, S) {
    under(g, c, S, SKULL);
    flow(g, c, S, FAR[0].replace('48,22', '45,12'), FAR[1].replace('41,24', '39,10'), 3, 12, { seed: 4, tip: 0.2 });
    flow(g, c, S, '13,-65 -14,-73 -41,-61 -55,-36 -56,-8 -50,16', '16,-43 3,-37 -12,-27 -25,-11 -36,4 -44,20', 8, 16, { seed: 6, tip: 0.35, shine: [0.3] });
    coil(g, c, S.free, -47, 24, 15);
    framing(g, c, S);
  },
  back(g, c, S) {
    under(g, c, S, '-46,-30 -24,-66 2,-70 28,-64 46,-30 44,4 26,28 -10,34 -44,20 -54,-6', 0.34);
    flow(g, c, S, '-3,-68 -34,-68 -55,-40 -54,-2 -22,24', '4,-68 30,-66 48,-38 42,0 6,22', 9, 18, { seed: 9, tip: 0.4, shine: [0.34] });
    coil(g, c, S, -8, 27, 19);
    g.line(curve(S(p('-30,40 16,12')), false), '#8a5a2c', 2.6);
    const [[x, y]] = S([[16, 12]]);
    g.paint(ellipse(x, y, 3.2), '#d9a94e', { w: 0.4, shade: [1, 1] });
  },
  straight: {
    behind: (g, c, S) => coil(g, c, S.free, -2, 42, 21),
    front(g, c, S) {
      both(S, (M, i) => {
        under(g, c, M, '1,-71 -22,-71 -40,-59 -47,-36 -45,-10 -36,10 -32,10 -31,0 -27,-15 -17,-30 1,-40');
        flow(g, c, M, '0,-66 -22,-72 -42,-59 -50,-34 -46,-8 -35,14', '0,-44 -10,-39 -21,-29 -29,-14 -32.6,0 -33,12', 6, 15, { seed: 6 + i * 40, tip: 0.35, shine: [0.3] });
        framingFront(g, c, M, i * 30);
      });
    },
  },
};
