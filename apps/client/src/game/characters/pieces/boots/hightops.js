import { seam, SILVER, stitch } from '../../cloth.js';
import { curve, ellipse, light, p } from '../../draw.js';
import { toeCap } from '../../feet.js';
import { foot, laces, shaft, sneakerSole } from './shared.js';
export default {
  label: 'Canvas high-tops',
  top: 3,
  low: true,
  colors: [['#a83a3a', '#f1eee7'], ['#26262c', '#f1eee7'], ['#e6e0d2', '#a83a3a'], ['#3a4f7a', '#f1eee7'], ['#55694a', '#f1eee7'], ['#c99a3c', '#f1eee7']],
  draw(g, r, l, c) {
    const front = r.view === 'front';
    const { limb: L } = l;
    foot(g, r, l, c[0], {
      sole: c[1],
      under: sneakerSole(r),
      ahead: {
        toe: 'wide',
        thick: 3,
        line: c[0],
        inside: (heel) => {
          if (!heel) return toeCap(g, c[1], 21);
          g.paint(curve(p('-5,-14! 5,-14! 5.4,8 5,40! -5,40! -5.4,8')), light(c[0], 0.12), { w: 0.5, shade: [2, 2] });
        },
      },
      inside: () => {
        if (front) g.paint(curve(p('30,8! 26,20 29,38! 50,38! 50,8!')), c[1], { w: 0.5, shade: [4, 4] });
        g.line(curve(p(front ? '-16,27.4 6,28 28,30 44,26' : '-16,26 4,27.4 20,23.4 36,14'), false), c[1], 4.6);
      },
    });
    shaft(g, r, l, c[0], 1.66, 2, () => {
      stitch(g, [L.off(1.7, -24), L.off(1.73, 0), L.off(1.7, 24)], light(c[0], 0.6));
      if (front) {
        g.paint(L.tube(1.66, 2.04, [[1.6, 5.4], [2, 5]], 0.1, 0.1), light(c[0], 0.1), { w: 0.4, shade: [2, 1] });
        const [x, y] = L.off(1.84, 10);
        g.paint(ellipse(x, y, 5), c[1], { w: 0.5, shade: [1, 1] });
        g.fill(curve(p('0,-3.2! 0.9,-1 3.2,-1! 1.4,0.5 2,2.8! 0,1.5 -2,2.8! -1.4,0.5 -3.2,-1! -0.9,-1').map(([u, v, f]) => (f ? [x + u, y + v, f] : [x + u, y + v]))), c[0]);
      } else seam(g, c[0], [L.off(1.68, 0), L.off(1.84, 0), L.off(1.98, 0)]);
    });
    if (front) laces(g, l, '#f4f1ea', 1.72, 1.96, 5, SILVER);
  },
};
