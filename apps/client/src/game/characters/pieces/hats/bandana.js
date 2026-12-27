import { folds, stitch } from '../../cloth.js';
import { dark, ellipse, light, p, sheen } from '../../draw.js';
import { C } from './shared.js';
const HEM = { front: p('-49,-13 -34,-18 -15,-28 2,-31.4 20,-30.6 36,-26 46,-19'), back: p('-48,-10 -16,-4 16,-10 42,-20') };
const fit = (f, straight, close) => {
  if (!close) return (q) => q;
  const [k, dx] = f ? (straight ? [0.8, 3] : [0.88, 2.6]) : straight ? [0.86, -0.5] : [0.96, 0];
  return (q) => q.map(([x, y, sharp]) => [x * k + dx, y > -20 ? y : -20 + (y + 20) * 0.88, sharp]);
};
export default {
  label: 'Bandana',
  cut: [-46, -46],
  hem: (f, straight) => fit(f, straight, true)(f ? HEM.front : HEM.back),
  colors: [['#a8322c', '#f0d9b0'], ['#35608c', '#dfeaf0'], ['#4a7a48', '#eee8bc'], ['#d08c2c', '#5a2c22'], ['#6b4588', '#ecdaf0'], ['#2a2830', '#cfc6ba'], ['#1f1d24', '#8f2438'], ['#3c1420', '#d5a044']],
  draw(g, c, f, wind, straight, close) {
    const w = wind * 16;
    const snug = fit(f, straight, close);
    const [[knotX, knotY]] = [f ? [-46, -17] : [-12, -8]].map((q) => snug([q])[0].map((v, i) => (v ?? 0) - (q[i] ?? 0)));
    const tied = (q) => q.map(([x, y, sharp]) => [x + knotX, y + knotY, sharp]);
    const print = (n, x0, y0) => {
      for (let i = 0; i < n; i++) {
        const [x, y] = [x0 + (i % 9) * 12 + (Math.floor(i / 9) % 2) * 6, y0 + Math.floor(i / 9) * 10.5 - Math.sin(((i % 9) / 8) * Math.PI) * 9];
        if (i % 2) {
          g.fill(ellipse(x, y, 1.6), c[1]);
          for (let k = 0; k < 6; k++) g.fill(ellipse(x + Math.cos(k * 1.047) * 3.4, y + Math.sin(k * 1.047) * 3.4, 0.6), c[1], 0.9);
        } else {
          g.taper([[x - 3.4, y + 2.4], [x - 0.6, y - 3.4], [x + 3.4, y - 0.6], [x + 1.6, y + 2.6], [x, y + 0.6]], c[1], 1.7, 0.95);
        }
      }
    };
    const tail = (q, l) => g.paint(C(tied(q)), c[0], {
      shade: [3, 3],
      inside: () => {
        print(27, -84, -14);
        folds(g, c[0], l.map(tied), 2.4);
      },
    });
    const hemLine = snug(f ? HEM.front : HEM.back);
    const cap = (q, l) => g.paint(C(snug(q)), c[0], {
      shade: [8, 7],
      inside: () => {
        print(54, -52, -58);
        g.soft(-16, -56, 24, 9, sheen(c[0], 0.5), 0.4, -0.3);
        folds(g, c[0], l.map(snug), 3);
        g.taper(hemLine.map(([x, y]) => [x, y - 9]), dark(c[0], 0.6), 3, 0.7);
        stitch(g, hemLine.map(([x, y]) => [x, y - 2.6]), light(c[0], 0.5));
      },
    });
    if (f) {
      tail([[-44, -22], [-60 + w, -20], [-72 + w * 1.6, -2], [-78 + w * 1.7, 12, 1], [-64 + w * 1.3, 8], [-52 + w, -2], [-43, -8]], [[[-46, -17], [-60 + w, -8], [-72 + w * 1.6, 6]]]);
      tail([[-46, -16], [-56 + w, -6], [-62 + w * 1.4, 14], [-61 + w * 1.6, 36, 1], [-50 + w, 24], [-42, 0], [-40, -10]], [[[-46, -10], [-53 + w, 6], [-57 + w * 1.4, 26]], [[-43, -8], [-47 + w, 6], [-50 + w, 18]]]);
      cap(p('-49,-13! -53,-34 -42,-56 -20,-68 2,-71.6 26,-64 42,-46 45.6,-19! 36,-26 20,-30.6 2,-31.4 -15,-28 -34,-18'), [p('-46,-20 -30,-40 -8,-52'), p('-48,-28 -36,-48 -14,-60'), p('-46,-16 -24,-34 8,-42'), p('43,-30 34,-46 18,-56')]);
      g.paint(C(tied(p('-51,-26 -42,-27 -37,-18 -41,-8 -50,-8 -54,-17'))), c[0], { w: 0.8, shade: [2, 3], inside: () => folds(g, c[0], [p('-51,-22 -46,-17 -40,-20'), p('-51,-13 -46,-14 -41,-12')].map(tied), 2) });
    } else {
      cap(p('-48,-10! -51,-36 -32,-62 -2,-71 28,-62 44,-38 42,-20! 16,-10 -16,-4'), [p('-44,-22 -28,-16 -13,-10'), p('-46,-36 -28,-26 -14,-12'), p('40,-34 18,-22 -8,-12'), p('36,-50 16,-32 -8,-14')]);
      tail([[-15, -12], [-28 + w, 4], [-36 + w * 1.5, 22], [-39 + w * 1.6, 42, 1], [-26 + w * 1.2, 34], [-14 + w, 12], [-9, -6]], [[[-14, -8], [-25 + w, 10], [-33 + w * 1.4, 32]]]);
      tail([[-12, -10], [-12 + w, 14], [-15 + w * 1.4, 36], [-10 + w * 1.6, 56, 1], [-3 + w * 1.2, 38], [-3 + w, 12], [-6, -10]], [[[-9, -6], [-8 + w, 16], [-9 + w * 1.4, 42]]]);
      g.paint(C(tied(p('-21,-10 -14,-16 -5,-14 -3,-6 -9,0 -18,-1'))), c[0], { w: 0.8, shade: [3, 3], inside: () => folds(g, c[0], [p('-19,-8 -12,-7 -5,-9')].map(tied), 2) });
    }
  },
};
