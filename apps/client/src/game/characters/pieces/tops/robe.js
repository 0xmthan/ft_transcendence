import { along, fold, gemstone, rope, trim } from '../../cloth.js';
import { clipped, curve, dark, ellipse, INK, light, mix } from '../../draw.js';
import { band, creases, hang, hem, mid, skirtFolds, skirtPath, trunk } from '../../fit.js';
import { form, openSkirt, sleeve, up } from '../../sew.js';
import { bell, damask, onSkirt, tail, tassel } from './shared.js';
const row = (k, u, n = 6) => Array.from({ length: n + 1 }, (_, i) => onSkirt(k, i / n, u));
const moon = (g, x, y, s, c) => {
  g.line(ellipse(x, y, s), c, s * 0.09, 0.8);
  g.fill(curve([[x + s * 0.2, y - s * 0.66, 1], [x - s * 0.5, y - s * 0.36], [x - s * 0.5, y + s * 0.4], [x + s * 0.26, y + s * 0.66, 1], [x - s * 0.16, y + s * 0.3], [x - s * 0.18, y - s * 0.3]]), c, 0.85);
  for (const [a, b] of [[0.3, -0.2], [0.5, 0.2], [0.14, 0.12]]) g.fill(ellipse(x + a * s, y + b * s, s * 0.08), c, 0.9);
};
export default {
  label: 'Wide-sleeved robe',
  colors: [['#2b3350', '#b0563c', '#d5b064'], ['#25222b', '#7a2434', '#c0a060'], ['#5a2a3c', '#d8c8b0', '#c9a24c'], ['#2f4a40', '#c9b98a', '#b98a3c'], ['#dcd6cc', '#4a6a8a', '#8a94a8'], ['#4a3a62', '#1f1a2a', '#c9a0d8']],
  long: true,
  arm(g, r, a, c) {
    const { b } = r;
    const k = b.arm;
    bell(g, a, c[1], { to: 0.8, w0: b.elbow + 5, w1: b.wrist + 17, drop: 46 });
    bell(g, a, c[0], {
      to: 0.7,
      w0: b.elbow + 10,
      w1: b.wrist + 27,
      drop: 72,
      lining: dark(c[1], 0.3),
      inside: (at) => {
        for (const [u, s, z] of [[0.18, 4, 7], [0.42, -14, 9], [0.5, 13, 8]]) moon(g, ...at(u, s), z, c[2]);
      },
      edge: (q) => trim(g, q, 9, c[1], c[2], 'vine'),
    });
    sleeve(g, r, a, c[0], 1.08, [[0, k + 8], [0.6, k + 10], [1.08, b.elbow + 10]], { inside: () => creases(g, a, c[0], [0.4, 0.66, 0.88], b.elbow + 9) });
    moon(g, ...a.limb.off(0.42, a.out * 5), 9, c[2]);
  },
  skirt(g, r, c) {
    const under = hang(r, 1.76, 9, { waist: -44 });
    const k = hang(r, 1.6, 13, { waist: -46 });
    g.paint(skirtPath(under, 2, 6), c[1], {
      shade: [8, 4],
      inside: () => {
        skirtFolds(g, under, c[1], 7, 0.1);
        trim(g, up(hem(under), 5), 5, dark(c[1], 0.3), c[2], 'dots');
      },
    });
    const print = () => {
      skirtFolds(g, k, c[0], 6, 0.12);
      for (let j = 0; j < 3; j++) along(up(row(k, 1, 6), 8 + j * 7), 13, (x, y, _, i) => {
        for (const z of [6.4, 4, 1.8]) g.line(ellipse(x + (j % 2) * 6.5 + (i % 2) * 0.1, y + 2, z, z * 0.8), c[2], 1, 0.75 - j * 0.14);
      });
      for (const [t, u, z] of [[0.14, 0.32, 9], [0.34, 0.6, 12], [0.84, 0.44, 10], [0.1, 0.72, 7], [0.72, 0.74, 8]]) moon(g, ...onSkirt(k, t, u), z, c[2]);
    };
    if (r.view === 'back') {
      g.paint(skirtPath(k, 3, 7), c[0], { shade: [9, 4], inside: print });
      trim(g, hem(k), 6, c[1], c[2], 'vine');
    } else {
      openSkirt(g, r, k, c[0], undefined, {
        gapTop: 0.6,
        gapLow: 0.7,
        wide: 12,
        n: 6,
        inside: print,
        deco: ({ l, q, lowL, lowR }) => {
          for (const s of [lowL, lowR]) trim(g, up(s, 2), 6, c[1], c[2], 'vine');
          trim(g, q, 6, c[1], c[2], 'vine');
          trim(g, l, 8, c[1], c[2], 'vine');
        },
      });
    }
    const [x, y] = r.m([r.view === 'front' ? 16 : 0, -56]);
    const wind = (r.pose.wind ?? 0) * 16;
    tail(g, x + 4, y, 112, dark(c[1], 0.12), c[2], 6 + wind, 8);
    tail(g, x - 5, y, 92, c[1], c[2], -4 + wind, 8);
  },
  body(g, r, c) {
    const front = r.view === 'front';
    const M = (y) => mid(r, y);
    const V = [[-15, -172], [M(-140) - 1, -132, 1], [19, -174]];
    if (front) g.paint(trunk(r, -189, -110, 1, [[4, -168]]), '#e8dfd0');
    g.paint(trunk(r, -187, -40, 4, front ? V : [[0, -182]]), c[0], {
      shade: [8, 5],
      inside: () => {
        form(g, r, c[0]);
        if (front) {
          moon(g, -31, -146, 9, c[2]);
          moon(g, 36, -112, 8, c[2]);
        } else {
          moon(g, 0, -138, 21, c[2]);
          damask(g, 0, -138, 1.1, c[2], 0.95);
        }
      },
    });
    if (front) {
      const cross = (d, col, w, kind) => {
        trim(g, [[20 + d * 0.7, -190], [22 + d * 0.8, -166], [M(-134) + d * 0.6, -130 + d], [-16, -96 + d]], w, col, c[2], kind);
      };
      cross(-7, '#e8dfd0', 5, 'dots');
      cross(1, c[1], 9, 'vine');
      const left = (d, col, w, kind) => trim(g, [[-13 - d * 0.7, -191], [-17 - d * 0.8, -166], [M(-134) - 4 - d * 0.5, -130 + d], [30, -92 + d]], w, col, c[2], kind);
      left(-7, '#e8dfd0', 5, 'dots');
      left(1, c[1], 10, 'vine');
    } else trim(g, [[-22, -190], [0, -180], [22, -190]], 9, c[1], c[2], 'vine');
    const wide = dark(c[1], 0.12);
    g.paint(band(r, -98, 48, 5, 4), wide, {
      shade: [7, 4],
      inside: () => {
        for (const y of [-84, -70]) fold(g, wide, [[-44, y - 4], [0, y + 4], [46, y - 5]], 2.4);
        for (let x = -44; x < 48; x += 15) damask(g, x, -76 + Math.cos(x / 28) * 4, 0.7, c[2], 0.75);
      },
    });
    const line = (y) => [[-48, y], [0, y + 4], [48, y]];
    const { ctx } = g;
    clipped(ctx, band(r, -98, 48, 5, 4), () => {
      rope(g, line(-95), 3, c[2]);
      rope(g, line(-53), 3, c[2]);
      rope(g, line(-74), 4.4, c[0]);
    });
    if (front) {
      const x = M(-74) + 2;
      for (const s of [-1, 1]) g.line(ellipse(x + s * 6.5, -70, 6.4, 4, s * 0.4), mix(c[0], INK, 0.7), 5);
      for (const s of [-1, 1]) g.line(ellipse(x + s * 6.5, -70, 6.4, 4, s * 0.4), light(c[0], 0.12), 3);
      gemstone(g, x, -70, 4, c[2]);
      tassel(g, x - 4, -60, c[2], 18);
      tassel(g, x + 5, -57, c[2], 18);
    } else {
      g.paint(curve([[-26, -106, 1], [26, -106, 1], [30, -76], [25, -46, 1], [-25, -46, 1], [-30, -76]]), c[1], {
        shade: [5, 5],
        inside: () => {
          damask(g, 0, -84, 1.6, c[2], 0.85);
          fold(g, c[1], [[-22, -102], [-10, -76], [-22, -50]], 3);
          fold(g, c[1], [[22, -102], [12, -76], [22, -50]], 3);
        },
      });
      rope(g, [[-30, -76], [0, -72], [30, -76]], 4.4, c[0]);
    }
  },
};
