import { folds, knit, trim } from '../../cloth.js';
import { curve, dark, light, p } from '../../draw.js';
import { band, creases, mid, shirt } from '../../fit.js';
import { form, onHalf, ringBand, sleeve } from '../../sew.js';
export default {
  label: 'Oversized knitted sweater',
  hang: 9,
  cuff(g, r, a, c) {
    ringBand(g, a, light(c[0], 0.06), 1.66, 0.2, r.b.wrist + 7.4, () => {
      for (let i = -4; i < 5; i++) g.line(curve([a.limb.off(1.64, i * 3.4), a.limb.off(1.92, i * 3.4)], false), dark(c[0], 0.5), 1.1, 0.8);
    });
  },
  loose: true,
  colors: [['#9a3f38', '#efe4d2', '#6a2a2a'], ['#e2d6c0', '#8a5a48', '#b8a68c'], ['#3f6478', '#e6eef0', '#2c4858'], ['#4f6a48', '#e8e2c4', '#374c34'], ['#c98a34', '#5a3424', '#94642a'], ['#4a4658', '#c0b4d0', '#33303f'], ['#24232b', '#8a8a96', '#16151b'], ['#33181f', '#b98a8a', '#210f14']],
  long: true,
  arm(g, r, a, c) {
    const { b } = r;
    sleeve(g, r, a, c[0], 1.76, [[0, b.arm + 8], [0.8, b.elbow + 13], [1.36, b.elbow + 18], [1.76, b.wrist + 7]], {
      wide: 9,
      join: 9,
      inside: (half) => {
        const { a: A, b: B, c: C } = a.limb;
        const [x, y] = [Math.min(A[0], B[0], C[0]) - 40, Math.min(A[1], B[1], C[1]) - 40];
        const [w, h] = [Math.max(A[0], B[0], C[0]) + 40 - x, Math.max(A[1], B[1], C[1]) + 40 - y];
        knit(g, c[0], x, y, w, h, 6);
        creases(g, a, c[0], [0.34, 0.6, 0.84, 1, 1.24, 1.46, 1.6], b.elbow + 14);
        for (let i = 0; i < 16; i++) {
          const t = 0.1 + i * 0.1;
          if (!onHalf(half, t)) continue;
          for (const s of [-1, 1]) g.taper([a.limb.off(t, s * 3.4), a.limb.off(t + 0.05, 0), a.limb.off(t + 0.1, -s * 3.4)], s > 0 ? light(c[0], 0.35) : dark(c[0], 0.45), 3.2, 0.85);
        }
      },
    });
    this.cuff(g, r, a, c);
  },
  body(g, r, c) {
    const front = r.view === 'front';
    const M = (y) => mid(r, y);
    g.paint(shirt(r, -17, 9, [[4, -182]], [[0, -9]]), c[0], {
      shade: [9, 5],
      inside: () => {
        knit(g, c[0], -56, -190, 116, 196, 6);
        form(g, r, c[0]);
        for (const [y, h, k] of [[-152, 9, 'diamond'], [-138, 5, 'dots'], [-166, 5, 'dots']]) trim(g, [[-58, y], [M(y), y + 9], [58, y]], h, k === 'dots' ? c[2] : c[1], k === 'dots' ? c[1] : c[2], k);
        for (const x of front ? [M(-80) - 14, M(-80) + 8] : [-10, 10]) for (let y = -120; y < -26; y += 10) for (const s of [-1, 1]) g.taper([[x + s * 4.6, y], [x, y + 5], [x - s * 4.6, y + 10]], s > 0 ? light(c[0], 0.36) : dark(c[0], 0.42), 4.2, 0.9);
        folds(g, c[0], [p('-46,-112 -30,-100'), p('-40,-72 -26,-62 -18,-62'), p('46,-104 32,-94'), p('42,-66 30,-58')], 3);
      },
    });
    g.paint(band(r, -26, 20, 10.4, 7), light(c[0], 0.05), {
      shade: [5, 4],
      inside: () => {
        for (let x = -54; x < 56; x += 4.4) g.line(curve([[x, -32], [x, 6]], false), dark(c[0], 0.5), 1.3, 0.8);
      },
    });
  },
  collar(g, r, c) {
    const w = r.b.neck;
    const x0 = r.view === 'front' ? 3 : 0;
    const rib = (n, y0, y1, k0, k1, bow) => {
      for (let i = -n; i <= n; i++) {
        const u = i / n;
        const drop = (1 - u * u) * bow;
        const q = [[x0 + u * k0, y0 + drop * 0.5], [x0 + u * (k0 + k1) * 0.52, (y0 + y1) / 2 + drop * 0.8], [x0 + u * k1, y1 + drop]];
        g.line(curve(q, false), dark(c[0], 0.5), 1.5, 0.7);
        g.line(curve(q.map(([x, y]) => [x - 1.7, y]), false), light(c[0], 0.4), 1, 0.4);
      }
    };
    g.paint(curve([[x0 - w - 8, -200, 1], [x0 + w + 8, -200, 1], [x0 + w + 10, -191], [x0 + w + 16, -184], [x0 + w * 0.7, -176], [x0, -173.5], [x0 - w * 0.7, -176], [x0 - w - 16, -184], [x0 - w - 10, -191]]), light(c[0], 0.02), { w: 0.7, shade: [4, 4], inside: () => rib(7, -198, -184, w + 7, w + 16, 9) });
    g.soft(x0, -184, w + 9, 6, dark(c[0], 0.65), 0.5);
    g.paint(curve([[x0 - w - 4.6, -213], [x0, -209], [x0 + w + 4.6, -213], [x0 + w + 8.6, -206], [x0 + w + 8.4, -196], [x0 + w + 3, -190], [x0, -184.6], [x0 - w - 3, -190], [x0 - w - 8.4, -196], [x0 - w - 8.6, -206]]), light(c[0], 0.08), {
      shade: [5, 6],
      inside: () => {
        rib(6, -214, -193, w + 4, w + 6, 8);
        g.taper([[x0 - w - 7, -203], [x0 - 2, -198], [x0 + w + 6, -203]], light(c[0], 0.5), 7, 0.22);
        g.taper([[x0 - w - 6, -192], [x0, -186.6], [x0 + w + 6, -192]], dark(c[0], 0.6), 6, 0.4);
      },
    });
  },
};
