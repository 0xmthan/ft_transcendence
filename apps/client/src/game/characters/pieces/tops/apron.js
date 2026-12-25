import { buckle, folds, SILVER, stitch, stud, worn } from '../../cloth.js';
import { curve, dark, ellipse, INK, lerp, light, mix, p, rnd } from '../../draw.js';
import { band, creases, edges, hang, mid, skirtFolds, trunk } from '../../fit.js';
import { bent, bow, form, ringBand, sleeve } from '../../sew.js';
export default {
  label: 'Blacksmith apron',
  colors: [['#7a4a28', '#cfc4ac', '#4a2c1c'], ['#4a3428', '#8f9aa4', '#2c1f1a'], ['#5c3a30', '#b8683c', '#33201c'], ['#3f4248', '#c9bda4', '#26282c'], ['#6a5434', '#7a8a5c', '#3f3020'], ['#8a3f2c', '#e0d4bc', '#4c221a'], ['#2a2422', '#3f4048', '#171312'], ['#33262a', '#5a2a30', '#1c1416']],
  arm(g, r, a, c) {
    const { b } = r;
    const up = bent(a) * 0.17;
    sleeve(g, r, a, c[1], 0.92 - up, [[0, b.arm + 6], [0.4, b.arm + 8], [0.92 - up, b.elbow + 7]], {
      inside: () => {
        creases(g, a, c[1], [0.16, 0.36, 0.52, 0.68, 0.8], b.arm + 6);
        stitch(g, [a.limb.off(0.04, -22), a.limb.off(0.11, 0), a.limb.off(0.04, 22)], dark(c[1], 0.5));
      },
    });
    for (const [t, w] of [[0.94 - up, b.elbow + 8.4], [0.83 - up, b.elbow + 9]]) ringBand(g, a, light(c[1], 0.12), t, 0.13, w, () => folds(g, c[1], [[a.limb.off(t, -w * 0.4), a.limb.off(t + 0.14, 0)], [a.limb.off(t, w * 0.3), a.limb.off(t + 0.13, w * 0.7)]], 1.7));
  },
  skirt(g, r, c) {
    if (r.view === 'back') return;
    const k = hang(r, 0.98, 4, { waist: -40 });
    const left = lerp(k.l2[0], k.r2[0], 0.13);
    const path = curve([[lerp(k.wl[0], k.wr[0], 0.05), k.wl[1], 1], [...k.wr, 1], k.hr, k.r1, [...k.r2, 1], [lerp(left, k.r2[0], 0.5), k.low + 9], [left, k.l2[1] + 6, 1], [lerp(k.hl[0], left, 0.4), lerp(k.hl[1], k.low, 0.4)]]);
    g.paint(path, c[0], {
      shade: [9, 5],
      inside: () => {
        skirtFolds(g, k, c[0], 4, 0.4);
        worn(g, c[0], k.l2[0], k.wl[1], k.r2[0] - k.l2[0], k.low - k.wl[1], 14, 44);
        for (let i = 0; i < 9; i++) g.soft(lerp(left, k.r2[0], rnd(i + 5)), lerp(k.wl[1], k.low, 0.3 + rnd(i + 25) * 0.7), 3 + rnd(i) * 5, 2 + rnd(i + 2) * 4, '#120c0c', 0.6);
        stitch(g, [[left + 5, k.l2[1]], [lerp(left, k.r2[0], 0.5), k.low + 3], [k.r2[0] - 4, k.r2[1] - 6]], light(c[0], 0.5));
        const [x, y] = [lerp(left, k.r2[0], 0.44), lerp(k.wl[1], k.low, 0.34)];
        g.paint(curve([[x - 17, y - 2, 1], [x + 17, y, 1], [x + 16, y + 27], [x, y + 32], [x - 17, y + 25]]), light(c[0], 0.06), { w: 0.6, shade: [3, 3], inside: () => stitch(g, [[x - 14, y + 2], [x - 13, y + 23], [x, y + 28], [x + 13, y + 24], [x + 14, y + 3]], light(c[0], 0.5)) });
        for (const d of [-15, 15]) stud(g, x + d, y + 1, '#c98f4a', 2);
      },
    });
  },
  body(g, r, c) {
    const front = r.view === 'front';
    const M = (y) => mid(r, y);
    const m = M(-120);
    const e = edges(r);
    g.paint(trunk(r, -188, -26, 1.5, front ? [[m - 14, -178], [m - 1, -162], [m + 12, -178]] : [[0, -183]]), c[1], {
      shade: [8, 4],
      inside: () => {
        form(g, r, c[1]);
        folds(g, c[1], [p('-42,-120 -30,-108'), p('-40,-92 -28,-82'), p('-36,-70 -26,-62'), p('40,-112 30,-102')]);
        if (front) stitch(g, [[m - 18, -178], [m - 1, -158], [m + 16, -178]], dark(c[1], 0.5));
        else folds(g, c[1], [p('-6,-168 -8,-130 -4,-90')]);
      },
    });
    const strap = (q, w = 7.6) => {
      g.line(curve(q, false), mix(c[2], INK, 0.7), w + 1.8);
      g.line(curve(q, false), c[2], w);
      stitch(g, q.map(([x, y]) => [x - 2.4, y]), light(c[2], 0.5));
      stitch(g, q.map(([x, y]) => [x + 2.4, y]), light(c[2], 0.5));
    };
    if (front) {
      g.paint(curve([[m - 25, -148, 1], [m, -143], [m + 20, -148, 1], [m + 23, -120], [e.R(-90) + 2, -92], [e.R(-66) + 3, -66], [e.R(-30) + 3, -28, 1], [0, -18], [e.L(-30) + 3, -28, 1], [e.L(-66) + 2, -66], [e.L(-90) + 3, -92], [m - 30, -120]]), c[0], {
        shade: [8, 5],
        inside: () => {
          form(g, r, c[0]);
          worn(g, c[0], -40, -148, 84, 128, 2, 30);
          stitch(g, [[m - 22, -144], [m, -139], [m + 17, -144]], light(c[0], 0.5));
          stitch(g, [[e.L(-90) + 7, -92], [m - 26, -118], [m - 21, -144]], light(c[0], 0.5));
          g.paint(curve([[m - 14, -122, 1], [m + 9, -121, 1], [m + 9, -101], [m - 2, -96], [m - 14, -102]]), light(c[0], 0.07), { w: 0.55, shade: [2, 3], inside: () => stitch(g, [[m - 11, -119], [m - 11, -103], [m - 2, -99], [m + 6, -103], [m + 6, -118]], light(c[0], 0.5)) });
        },
      });
      g.at(m - 7, -122, -0.1, 1, 1, () => {
        g.paint(curve([[-2, 0, 1], [2, 0, 1], [1.6, -10], [-1.6, -10]]), '#8a6238', { w: 0.45 });
        g.paint(curve([[-3.6, -10, 1], [3.6, -10, 1], [3.6, -15, 1], [-3.6, -15, 1]]), SILVER, { w: 0.45, shade: [1.4, 1.4] });
      });
      g.at(m + 2, -122, 0.12, 1, 1, () => g.paint(curve([[-1.4, 0, 1], [1.4, 0, 1], [1, -13], [0, -16, 1], [-1, -13]]), SILVER, { w: 0.4, shade: [0.8, 0.6] }));
      strap([[-18, -192], [-14, -170], [m - 21, -145]]);
      strap([[21, -192], [22, -170], [m + 16, -145]], 6.8);
      for (const x of [m - 21, m + 16]) {
        buckle(g, x, -150, 10, 9, SILVER);
        stud(g, x, -141, SILVER, 2.4);
      }
    } else {
      strap(p('-20,-190 0,-140 26,-78'));
      strap(p('20,-190 0,-140 -30,-78'));
      g.paint(ellipse(0, -140, 6.6), c[2], { w: 0.6, shade: [2, 2] });
      stud(g, 0, -140, SILVER, 3);
      g.paint(band(r, -80, 13, 3), c[2], { w: 0.8, inside: () => stitch(g, [[-44, -74], [0, -67], [44, -74]], light(c[2], 0.5)) });
      bow(g, -2, -66, c[2], 1.5);
    }
  },
};
