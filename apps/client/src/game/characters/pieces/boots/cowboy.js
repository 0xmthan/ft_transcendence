import { folds, stitch, worn } from '../../cloth.js';
import { ellipse, p } from '../../draw.js';
import { foot } from './shared.js';
export default {
  label: 'Cowboy boots',
  top: 1.42,
  colors: [['#8a5228', '#e0b868'], ['#4a3630', '#c8a070'], ['#a8683c', '#f0dcb0'], ['#3c3a44', '#b8bec8'], ['#7a2c34', '#e6c890'], ['#c0a684', '#7a5034'], ['#1f1b1e', '#b98a3c'], ['#2b1c18', '#8f5a34']],
  draw(g, r, l, c) {
    foot(g, r, l, c[0], {
      ahead: {
        toe: 'point',
        inside: (heel) => {
          if (heel) return stitch(g, p('-16,10 0,15 16,10'), c[1]);
          for (const s of [-1, 1]) {
            g.taper([[0, 5], [s * 7, 13], [s * 5, 24], [0, 31]], c[1], 1.6);
            g.taper([[0, 11], [s * 3, 17], [0, 25]], c[1], 1.3);
          }
          stitch(g, p('-19,20 -12,11 -11,2'), c[1]);
          stitch(g, p('19,20 12,11 11,2'), c[1]);
        },
      },
      inside: () => {
        if (r.view === 'front') {
          g.taper([[16, 5], [30, 14], [36, 27]], c[1], 1.6);
          g.taper([[16, 5], [22, 20], [35, 27]], c[1], 1.4);
          stitch(g, [[27, 9], [31, 20], [28, 33]], c[1]);
        } else stitch(g, [[14, 2], [24, 11], [20, 26]], c[1]);
      },
    });
    const { limb: L } = l;
    const w = r.b.calf;
    g.paint(L.tube(1.4, 2, [[1.4, w + 5], [2, r.b.ankle + 3.4]], 0.4, r.view === 'front' ? -0.55 : 0.3), c[0], {
      shade: [6, 3],
      inside: () => {
        const [x, y] = L.point(1.6);
        worn(g, c[0], x - 24, y - 40, 48, 90, 6, 14);
        for (const [f, k] of [[0.72, 1], [0.4, 0.8], [0.08, 0.6]]) for (const s of [-1, 1]) g.taper([L.off(1.5 + (1 - f) * 0.12, s * w * 0.06), L.off(1.62, s * w * f * 0.95), L.off(1.72 + k * 0.05, s * w * f * 0.45), L.off(1.88, s * w * 0.05)], c[1], 1.6, 0.95);
        g.fill(ellipse(...L.point(1.6), 2.4), c[1]);
        folds(g, c[0], [[L.off(1.86, 16), L.off(1.92, 0)], [L.off(1.9, -16), L.off(1.95, -2)]], 2);
      },
    });
    g.line(L.ring(1.43, w + 4.4, r.view === 'front' ? 0.5 : 0.1), c[1], 1.6);
  },
};
