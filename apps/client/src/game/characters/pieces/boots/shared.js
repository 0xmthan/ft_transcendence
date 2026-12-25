import { folds, GOLD, stud, worn } from '../../cloth.js';
import { clamp, curve, dark, INK, lerp, light, mix, p, sheen } from '../../draw.js';
import { facesUs, straightFoot } from '../../feet.js';

const footPath = (r) => r.view === 'front' ? curve([[-13, -12, 1], [13, -12, 1], [17, 3], [27, 11], [39, 17.6], [44, 25], [41, 31.4], [30, 33.4], [15, 32.6], [4, 31], [-13, 31, 1], [-15.4, 20], [-14.6, 6]]) : curve([[-13, -12, 1], [13, -12, 1], [18, 1], [27, 7], [34, 13], [35, 19.4], [28, 24.6], [15, 29], [-1, 31.4], [-13, 30, 1], [-16, 18], [-15, 4]]);
const solePath = (r) => r.view === 'front' ? curve([[-14.6, 29.4, 1], [4, 30.4], [16, 32], [30, 32.8], [43.4, 28, 1], [43, 33], [30, 36.4], [12, 35.4], [8, 33.6, 1], [5, 38.4, 1], [-13.6, 38, 1]]) : curve([[-14.4, 28.4, 1], [0, 30], [16, 27.6], [35, 17, 1], [35, 21.4], [18, 31], [10, 32, 1], [8, 35.6, 1], [-2, 37.4], [-13.6, 36, 1]]);
export const foot = (g, r, l, c, { inside, sole = '#2b201f', wide = 0, under, ahead } = {}) => {
  if (facesUs(r)) return straightFoot(g, r, l, c, { sole, wide, ...ahead });
  const [x, y] = l.limb.c;
  const s = r.sex === 'female' ? 0.86 : 1.04;
  g.at(x, y - 2, l.pitch, s + wide, 1, () => {
    g.paint(footPath(r), c, {
      shade: [5, 5],
      inside: () => {
        g.soft(26, 14, 14, 6, sheen(c, 0.5), 0.5, 0.4);
        g.soft(2, 30, 26, 6, dark(c, 0.6), 0.55);
        if (r.view === 'front') folds(g, c, [[[13, 0], [6, 5], [-3, 5]], [[18, 6], [10, 12], [2, 11]]], 2);
        else folds(g, c, [[[16, 0], [8, 5], [-2, 4]]], 2);
        inside?.();
      },
    });
    g.paint(under ? curve(p(under)) : solePath(r), sole, { w: 0.6, shade: [2, 2], rim: 0.6 });
  });
};
export const shaft = (g, r, l, c, t0, add, inside) => {
  const { b } = r;
  const rad = t0 < 0.95 ? [[t0, lerp(b.thigh, b.knee, t0) + add + 1], [1, b.knee + add], [1.36, b.calf + add], [1.72, lerp(b.calf, b.ankle, 0.7) + add], [2, b.ankle + add]] : [[t0, lerp(b.ankle, b.calf, clamp((2 - t0) / 0.6, 0, 1)) + add + 1], [1.5, b.calf * 0.92 + add], [1.78, lerp(b.calf, b.ankle, 0.8) + add], [2, b.ankle + add]];
  for (const q of rad) if (q[0] > 1.2 && q[0] < 1.6) q.splice(1, 1, q[1] * 1.06, q[1] * 0.93);
  g.paint(l.limb.tube(t0, 2, rad, 0.4, 0.1), c, {
    shade: [6, 3],
    inside: () => {
      const [x, y] = l.limb.point(1.5);
      worn(g, c, x - 24, y - 60, 48, 120, t0 * 9, 18);
      const L = l.limb;
      g.taper([L.off(Math.max(1.1, t0), 5), L.off(1.5, 6), L.off(1.86, 3)], sheen(c, 0.5), 5, 0.24);
      folds(g, c, [[L.off(1.8, 18), L.off(1.86, 2), L.off(1.83, -10)], [L.off(1.68, -18), L.off(1.74, -2), L.off(1.72, 6)], [L.off(1.92, -16), L.off(1.95, 0), L.off(1.91, 12)]], 2.2);
      inside?.();
    },
  });
};
export const laces = (g, l, c, from, to, w = 7, eyelet = GOLD) => {
  const step = 0.09;
  for (let t = from; t < to; t += step) for (const s of [-1, 1]) {
    const q = curve([l.limb.off(t, s * w - 2.4), l.limb.off(t + step, -s * w - 2.4)], false);
    g.line(q, mix(c, INK, 0.75), 3);
    g.line(q, s > 0 ? c : light(c, 0.15), 1.9);
  }
  for (let t = from; t < to + step; t += step) for (const s of [-1, 1]) stud(g, ...l.limb.off(t, s * w - 2.4), eyelet, 1.6);
};
export const sneakerSole = (r) => (r.view === 'front' ? '-17.4,25! -4,29.4 14,30.6 30,31 45.6,23! 48,30 44,36.4 30,39.4 10,39 -16,39! -18.6,32' : '-17.6,24! -4,29.6 12,28.4 26,24 37.4,15! 39,21 33,28 18,35 4,38.6 -14,38! -18.6,31');
