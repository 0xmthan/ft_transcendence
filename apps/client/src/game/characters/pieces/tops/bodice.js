import { button, folds, rope, seam, stitch, trim, worn } from '../../cloth.js';
import { curve, dark, ellipse, p, sheen } from '../../draw.js';
import { creases, edges, hang, hem, mid, skirtFolds, skirtPath, trunk } from '../../fit.js';
import { form, lacing, openSkirt, ringBand, sleeve, up } from '../../sew.js';
export default {
  label: 'Embroidered dark bodice',
  colors: [['#3f2f2a', '#8b8a90', '#b98a4a'], ['#23232b', '#6d7078', '#9a8a68'], ['#2a3632', '#a8a08c', '#c0a060'], ['#4a2028', '#b8a89c', '#d5a044'], ['#2c3048', '#9aa4b8', '#b4bcc8'], ['#5a4028', '#d8ccb4', '#7a9a8a']],
  long: true,
  arm(g, r, a, c) {
    const { b } = r;
    sleeve(g, r, a, c[1], 1.78, [[0, b.arm + 5], [0.5, b.arm + 6], [1, b.elbow + 6], [1.4, b.elbow + 8], [1.78, b.wrist + 5]], {
      inside: () => {
        creases(g, a, c[1], [0.3, 0.5, 0.74, 0.92, 1.06, 1.3, 1.5], b.elbow + 7);
      },
    });
    ringBand(g, a, c[0], 1.6, 0.18, b.wrist + 6.4, () => stitch(g, [a.limb.off(1.66, -14), a.limb.off(1.69, 0), a.limb.off(1.66, 14)], c[2]));
    g.paint(a.limb.tube(-0.04, 0.2, [[-0.1, b.arm + 6.5], [0.2, b.arm + 8]], 0.7, 0.9), c[0], {
      w: 0.8,
      inside: () => {
        stitch(g, [a.limb.off(0.17, -18), a.limb.off(0.27, 0), a.limb.off(0.17, 18)], c[2]);
      },
    });
  },
  skirt(g, r, c) {
    const k = hang(r, r.pose.seat ? 0.42 : 0.58, 9, { waist: -46 });
    const border = (line) => {
      const [a, b] = [line[0], line.at(-1)];
      const q = [[a[0] * 1.5 - line[1][0] * 0.5, a[1]], ...line, [b[0] * 1.5 - line.at(-2)[0] * 0.5, b[1]]];
      trim(g, up(q, 7), 7, dark(c[0], 0.35), c[2], 'vine');
    };
    const paint = (side, edge, low) => {
      skirtFolds(g, k, c[0], 6, 0.2);
      if (!side) return border(hem(k));
      border(low);
      const pipe = edge.map(([x, y]) => [x + side * 4, y]);
      g.line(curve(pipe, false), dark(c[0], 0.6), 2.6);
      g.line(curve(pipe, false), c[2], 1.3);
    };
    const gap = r.even ? { gapTop: 0.5, gapLow: 0.5 } : {};
    if (r.view === 'front') openSkirt(g, r, k, c[0], dark(c[0], 0.5), { wide: 13, inside: paint, ...gap });
    else g.paint(skirtPath(k, 2), c[0], { inside: () => paint() });
  },
  body(g, r, c) {
    const front = r.view === 'front';
    const fem = r.sex === 'female';
    const M = (y) => mid(r, y);
    g.paint(trunk(r, -189, -100, 1.5, front ? [[M(-170) - 14, -178], [M(-150) - 1, -156, 1], [M(-170) + 12, -178]] : [[0, -184]]), c[1], {
      inside: () => {
        form(g, r, c[1]);
        folds(g, c[1], front ? [p('-18,-184 -12,-168 4,-152'), p('-28,-178 -18,-160 0,-144'), p('24,-182 20,-166 13,-152')] : [p('-14,-180 -4,-166 8,-178')], 2);
      },
    });
    const nl = front ? [[r.even ? -24 : -20, -171], [r.even ? -13 : -6, -147], [M(-120), fem ? -128 : -134, 1], [M(-120) + 14, -148], [25, -172]] : [[-12, -172], [0, -168], [12, -172]];
    g.paint(trunk(r, -181, -30, 3, nl, [[M(-40), -16, 1]]), c[0], {
      shade: [8, 5],
      inside: () => {
        form(g, r, c[0]);
        worn(g, c[0], -46, -176, 92, 150, 21, 18);
        for (const [x, s] of front ? r.even ? [[-26, 1], [26, -1]] : [[-22, 1], [27, -0.62]] : [[-18, 1], [18, -1]]) for (let i = 0; i < 4; i++) {
          const y = -152 + i * 31;
          const X = (q) => x + q * s * (fem ? 0.86 : 1.15);
          g.taper([[X(-8), y + 14], [X(-11), y + 2], [X(-2), y - 6], [X(5), y + 1], [X(0), y + 6], [X(-4), y + 2]], c[2], 1.7, 0.95);
          g.taper([[X(-8), y + 14], [X(2), y + 18], [X(8), y + 10], [X(4), y + 6]], c[2], 1.5, 0.95);
          g.fill(ellipse(X(8), y - 3, 1.7), sheen(c[2], 0.3));
          g.fill(ellipse(X(-13), y + 12, 2.4, 1.2, 0.9), c[2], 0.9);
        }
        for (const x of r.even ? [-38, -15, 15, 38] : front ? [-37, -4, 38] : [-32, 0, 32]) seam(g, c[0], [[x, -160], [x * 0.8, -66], [x, -30]], {});
      },
    });
    const e = edges(r);
    trim(g, front ? [[e.L(-181), -181], ...nl.slice(0, 3)] : [[e.L(-181), -181], ...nl, [e.R(-181), -181]], 4.6, dark(c[0], 0.35), c[2], 'cross');
    if (front) {
      trim(g, [nl[2], ...nl.slice(3), [e.R(-181), -181]], 4.6, dark(c[0], 0.35), c[2], 'cross');
      g.line(curve([[M(-120), -128], [M(-66), -66], [M(-34), -18]], false), dark(c[0], 0.85), 2.4);
      for (let y = -116; y < -30; y += 17) {
        const x = M(y);
        const out = r.even ? 13 : 11;
        rope(g, [[x - (r.even ? 13 : 14), y - 1], [x, y + 3], [x + out, y - 1]], 2.6, '#cbb894');
        for (const [d, w] of [[r.even ? -13 : -14, 3.6], [out, r.even ? 3.6 : 3.1]]) button(g, x + d, y - 1, '#8a5a34', w);
      }
    } else lacing(g, 0, -150, -40, 7, 6, '#cbb894', c[2]);
  },
};
