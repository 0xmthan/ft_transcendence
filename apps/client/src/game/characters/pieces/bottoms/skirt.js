import { button, fold, stitch, trim } from '../../cloth.js';
import { curve, dark, lerp, light } from '../../draw.js';
import { edges, hang, hem, skirtFolds, skirtPath } from '../../fit.js';
import { tights } from './tights.js';
export default {
  label: 'Long slit skirt',
  colors: [['#a52a34', '#2a2228'], ['#3c4c6c', '#cfd4dc'], ['#4c5c3c', '#d8c890'], ['#6a4030', '#d9b070'], ['#2c2a34', '#a8404a'], ['#7a4a78', '#e0c4d8'], ['#1c1a22', '#b98a3c'], ['#1a2630', '#8fa4b4']],
  ...tights,
  behind(g, r, c) {
    if (r.pose.seat !== true) return;
    const e = edges(r);
    const [x, y] = r.pelvis;
    const [a, b] = [x + e.L(0), x + e.R(0)];
    const low = y + 60;
    const k = { wl: [a + 6, y - 10], wr: [b, y - 6], hl: [a - 5, y + 12], hr: [b + 18, y + 10], l1: [a - 9, y + 36], r1: [b + 32, y + 30], l2: [a - 14, low], r2: [b + 46, low - 4] };
    this.cloth(g, k, skirtPath(k, 3, 7), c);
  },
  cloth(g, k, path, c) {
    g.paint(path, c[0], {
      shade: [12, 5],
      inside: () => {
        skirtFolds(g, k, c[0], 9, 0.26);
        trim(g, hem(k).map(([x, y]) => [x, y - 13]), 8, dark(c[0], 0.45), c[1], 'vine');
        stitch(g, hem(k).map(([x, y]) => [x, y - 22]), c[1], 1.1);
      },
    });
  },
  over(g, r, c) {
    if (r.pose.seat === true && r.view === 'front') {
      const k = hang(r, 0.4, 6, { waist: -56, grow: 1 });
      const [L, R] = [r.legL.limb, r.legR.limb];
      const { thigh } = r.b;
      const x = r.pelvis[0] + edges(r).L(0);
      const y = r.pelvis[1];
      const b0 = r.pelvis[0];
      const up = [L.off(0.4, thigh + 3), L.off(0.4, -thigh - 3)].sort((p, q) => p[1] - q[1]);
      const side = (t, d) => [R.off(t, thigh + d), R.off(t, -thigh - d)].sort((p, q) => p[0] - q[0]);
      const near = side(0.74, 2);
      const path = curve([[...k.wl, 1], [...k.wr, 1], [...up[0], 1], [lerp(up[0][0], up[1][0], 0.5) - 3, lerp(up[0][1], up[1][1], 0.5)], [Math.max(near[1][0], b0 + 8), Math.max(up[1][1], near[1][1] - 6), 1], [lerp(near[0][0], near[1][0], 0.5), Math.max(near[0][1], near[1][1]) + 7], [Math.min(near[0][0], x + 16), Math.max(near[0][1] + 6, y + 38)], [x - 11, y + 46, 1], [x - 9, y + 26], k.hl]);
      g.paint(path, c[0], {
        shade: [10, 5],
        inside: () => {
          const at = (u, v) => [lerp(k.wl[0], k.wr[0], u) + (v ? lerp(-12, 74, u) * v : 0), lerp(k.wl[1], k.wr[1], u) + v * lerp(96, 30, u)];
          for (const u of [0.12, 0.3, 0.48, 0.66, 0.84]) {
            g.taper([at(u, 0.1), at(u, 0.5), at(u, 1)], light(c[0], 0.3), 9, 0.2);
            fold(g, c[0], [at(u + 0.09, 0.12), at(u + 0.09, 0.5), at(u + 0.09, 1)], 3);
          }
        },
      });
      return;
    }
    const k = hang(r, 1.5, 17, { waist: -56, grow: 1 });
    const front = r.view === 'front';
    const slit = lerp(k.l2[0], k.r2[0], 0.74);
    const top = [lerp(k.wl[0], k.wr[0], 0.82), lerp(k.wr[1], k.low, 0.62)];
    const path = front && !r.pose.seat ? curve([[...k.wl, 1], [...k.wr, 1], k.hr, k.r1, [k.r2[0] + 2, k.r2[1] - 6, 1], [slit + 17, k.low - 6, 1], [lerp(top[0], slit, 0.5) + 11, lerp(top[1], k.low, 0.5)], [...top, 1], [lerp(top[0], slit, 0.5) - 7, lerp(top[1], k.low, 0.5)], [slit - 15, k.low + 4, 1], [lerp(k.l2[0], slit, 0.66), k.low + 7], [lerp(k.l2[0], slit, 0.33), k.low + 12], [k.l2[0], k.l2[1], 1], k.l1, k.hl]) : skirtPath(k, 4, 8);
    this.cloth(g, k, path, c);
    if (front && !r.pose.seat) {
      for (const s of [-1, 1]) stitch(g, [[top[0] + s * 3, top[1] - 4], [lerp(top[0], slit, 0.5) + (s > 0 ? 14 : -10), lerp(top[1], k.low, 0.5)], [slit + s * 19, k.low - 4]], light(c[0], 0.5));
      for (let i = 0; i < 3; i++) button(g, lerp(k.wl[0], k.wr[0], 0.82) + 2, k.wr[1] + 24 + i * 15, c[1], 3.4);
    }
  },
};
