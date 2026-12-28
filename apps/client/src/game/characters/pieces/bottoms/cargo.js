import { fold, seam, stitch, stud } from '../../cloth.js';
import { curve, INK, lerp, light, mix } from '../../draw.js';
import { edges } from '../../fit.js';
import { backPockets, belts, sideSeam, trousers, wrinkle } from './shared.js';
export default {
  label: 'Oversized cargo trousers',
  colors: [['#6f6a4c', '#d5a044'], ['#2a2a30', '#b4bcc8'], ['#9a8664', '#4a3a2c'], ['#4c5a42', '#d8c08a'], ['#6c7078', '#e8743c'], ['#54402f', '#d5a044'], ['#31405a', '#d8d4cc'], ['#c9bca2', '#6a5a48']],
  ...trousers(
    10.5,
    1.96,
    (g, r, l, c, near) => {
      const L = l.limb;
      const { thigh, knee, calf } = r.b;
      sideSeam(g, r, l, c[0], -0.45, 1.9, 0.9);
      wrinkle(g, r, l, c[0], [0.26, 0.94, 1.06, 1.2, 1.42], 3.6);
      for (const [t, s] of [[1.6, 1], [1.7, -1], [1.79, 1], [1.87, -1]]) fold(g, c[0], [L.off(t, s * (calf + 12)), L.off(t + 0.06, s * 4), L.off(t + 0.02, -s * (calf + 2))], 3.6);
      stitch(g, [L.off(1.88, -40), L.off(1.93, 0), L.off(1.88, 40)], light(c[0], 0.45), 0.9);
      if (r.view === 'front') for (const t of [0.84, 1.16]) seam(g, c[0], [L.off(t, -knee - 14), L.off(t + 0.04, 0), L.off(t, knee + 14)]);
      const s = (near ? 1 : -1) * (r.view === 'front' ? 1 : -1);
      const [w0, w1] = [s * (thigh * 0.12), s * (thigh + 9)];
      const box = (t0, t1, a0, a1, d) => curve([[...L.off(t0, a0), 1], [...L.off(t0 + d, (a0 + a1) / 2)], [...L.off(t0, a1), 1], [...L.off(t1, a1), 1], [...L.off(t1 + d, (a0 + a1) / 2)], [...L.off(t1, a0), 1]]);
      g.paint(box(0.42, 0.78, w0, w1, 0.01), light(c[0], 0.04), {
        w: 0.66,
        shade: [5, 5],
        inside: () => {
          for (const f of [0.36, 0.62]) seam(g, c[0], [L.off(0.44, lerp(w0, w1, f)), L.off(0.8, lerp(w0, w1, f))], { stitches: false });
          stitch(g, [L.off(0.75, w0), L.off(0.755, w1)], light(c[0], 0.5), 0.9);
        },
      });
      g.paint(box(0.38, 0.5, w0 - s * 1.2, w1, 0.02), light(c[0], 0.08), { w: 0.66, shade: [3, 3], inside: () => stitch(g, [L.off(0.48, w0), L.off(0.495, (w0 + w1) / 2), L.off(0.48, w1)], light(c[0], 0.5), 0.9) });
      for (const f of [0.2, 0.62]) stud(g, ...L.off(0.47, lerp(w0, w1, f)), c[1], 2);
    },
    28,
  ),
  waist(g, r, c) {
    const e = edges(r);
    belts(g, r, c[0]);
    if (r.view !== 'front') return backPockets(g, r, c[0], true);
    for (const [x, s] of [[e.L(-30) + 7, 1], [e.R(-30) - 4, -1]]) seam(g, c[0], [[x + s * 8, -36], [x + s * 5, -20], [x - s * 5, -8]]);
    for (const [x, l] of r.flat ? [[-4.5, 25], [2.5, 22]] : [[5, 26], [12, 21]]) {
      const q = [[x, -36], [x + 2, -24], [x, -36 + l]];
      g.line(curve(q, false), mix(c[1], INK, 0.75), 3.4);
      g.line(curve(q, false), c[1], 2);
      stud(g, x, -36 + l, c[1], 2.4);
    }
  },
};
