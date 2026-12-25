import { along, buckle, button, folds, seam, stitch, trim, worn } from '../../cloth.js';
import { curve, dark, ellipse, light, sheen } from '../../draw.js';
import { creases, edges, mid, trunk } from '../../fit.js';
import { bent, form, ringBand, sleeve, stripes, strips } from '../../sew.js';
export default {
  label: 'Fringed frontier vest',
  colors: [['#7a4a2c', '#ece2cf', '#c8963e'], ['#3a4b5c', '#e6dcc8', '#c8963e'], ['#6e2a2c', '#efe3cc', '#d9b05a'], ['#4d5a38', '#e8d9b4', '#b87a3a'], ['#2c2a30', '#b8483c', '#cfa24c'], ['#8c6a42', '#6f93a8', '#e0bd72'], ['#241f24', '#3c3a44', '#b4bcc8'], ['#3a2420', '#26242a', '#b98a3c']],
  arm(g, r, a, c) {
    const { b } = r;
    const up = bent(a) * 0.36;
    sleeve(g, r, a, c[1], 1.1 - up, [[0, b.arm + 6], [0.3, b.arm + 7], [0.8 - up * 0.5, b.elbow + 6], [1.1 - up, b.elbow + 5]], {
      inside: () => {
        stripes(g, c[0], [-0.8, -0.4, 0, 0.4, 0.8].map((f) => [0, 0.4, 0.8, 1.1 - up].map((t) => a.limb.off(t, f * (b.arm + 5)))));
        creases(g, a, c[1], [0.2, 0.42, 0.6, 0.78, 0.9], b.arm + 5);
        stitch(g, [a.limb.off(0.03, -20), a.limb.off(0.1, 0), a.limb.off(0.03, 20)], dark(c[1], 0.5));
      },
    });
    for (const [t, w] of [[1.12 - up, b.elbow + 6.4], [1.02 - up, b.elbow + 7]]) ringBand(g, a, light(c[1], 0.15), t, 0.12, w, () => folds(g, c[1], [[a.limb.off(t, -w * 0.5), a.limb.off(t + 0.12, -w * 0.2)], [a.limb.off(t, w * 0.4), a.limb.off(t + 0.14, w * 0.6)]], 1.6));
  },
  body(g, r, c) {
    const front = r.view === 'front';
    const fem = r.sex === 'female';
    const M = (y) => mid(r, y);
    const m = M(-130);
    const e = edges(r);
    g.paint(trunk(r, -189, -20, 1.5, front ? [[m - 9, -178], [m, fem ? -146 : -152, 1], [m + 9, -178]] : [[0, -184]]), c[1], {
      shade: [8, 4],
      inside: () => {
        form(g, r, c[1]);
        if (!front) return;
        stripes(g, c[0], [-21, -14, -7, 7, 14, 21].map((d) => [-186, -130, -80, -20].map((y) => [M(y) + d, y])));
        seam(g, c[1], [[m, -150], [M(-100), -100], [M(-40), -20]], {});
        for (let i = 0; i < 5; i++) button(g, M(-132 + i * 22), -132 + i * 22, light(c[1], 0.3), 2.2);
        folds(g, c[1], [[[m - 20, -150], [m - 10, -132], [m - 2, -126]], [[m + 14, -128], [m + 6, -116], [m, -112]], [[m - 14, -92], [m - 4, -84]], [[m + 10, -84], [m, -74]]], 1.8);
      },
    });
    if (front) {
      g.paint(curve([[-14, -193, 1], [m - 8, -174], [m - 2, fem ? -146 : -152, 1], [m - 17, -158], [-24, -182, 1]]), light(c[1], 0.15), { w: 0.7, shade: [2, 3], inside: () => stitch(g, [[-20, -182], [m - 16, -160], [m - 5, -150]], dark(c[1], 0.4)) });
      g.paint(curve([[16, -193, 1], [m + 8, -174], [m + 1, fem ? -146 : -152, 1], [m + 13, -158], [25, -182, 1]]), light(c[1], 0.15), { w: 0.7, shade: [2, 3] });
      const lp = curve([[e.L(-181) - 1, -183, 1], [-19, -190, 1], [m - 26, -160], [m - 15, -126], [M(-66) - 7, -72], [M(-40) - 8, -30, 1], [M(-40) - 20, -14, 1], [-26, -18], [e.L(-24) - 3, -20, 1], [e.L(-66) - 3, -66], [e.L(-98) - 3, -98], [e.L(-126) - 3, -126], [e.L(-166) + 3, -160]]);
      const rp = curve([[20, -190, 1], [e.R(-181) + 1, -183, 1], [e.R(-166) - 3, -160], [e.R(-126) + 3, -126], [e.R(-98) + 3, -98], [e.R(-66) + 3, -66], [e.R(-24) + 3, -22, 1], [M(-40) + 14, -14, 1], [M(-40) + 7, -30, 1], [M(-66) + 6, -72], [m + 13, -126], [m + 20, -160]]);
      const deco = (s) => () => {
        form(g, r, c[0]);
        worn(g, c[0], -46, -186, 94, 170, 5 + s, 24);
        const edge = s < 0 ? [[-24, -190], [m - 31, -160], [m - 20, -126], [M(-66) - 11, -72], [M(-40) - 12, -28]] : [[25, -190], [m + 25, -160], [m + 18, -126], [M(-66) + 10, -72], [M(-40) + 11, -28]];
        stitch(g, edge, light(c[0], 0.5));
        const x = s < 0 ? -27 : 35;
        for (const [q, w] of [[[[x, -168], [x - s * 5, -156], [x + s * 3, -148], [x + s * 1, -156]], 1.5], [[[x, -168], [x + s * 6, -160], [x + s * 5, -150]], 1.3]]) g.taper(q, light(c[0], 0.45), w, 0.8);
      };
      g.paint(lp, c[0], {
        shade: [7, 4],
        inside: () => {
          deco(-1)();
          g.fill(curve([[-40, -57, 1], [M(-60) - 11, -52, 1], [M(-60) - 12, -47, 1], [-40, -52, 1]]), dark(c[0], 0.25));
          stitch(g, [[-40, -46], [M(-60) - 12, -41]], light(c[0], 0.5));
        },
      });
      g.paint(rp, c[0], { shade: [5, 4], inside: deco(1) });
      for (const [q, l] of [[[[e.L(-150) - 1, -146], [-34, -138], [m - 21, -142]], 19], [[[m + 17, -142], [m + 24, -139], [e.R(-146) + 1, -146]], 17]]) {
        strips(g, q, l, dark(c[0], 0.12));
        trim(g, q, 4, dark(c[0], 0.3), c[2], 'dots');
      }
      for (let i = 0; i < 4; i++) button(g, M(-90 + i * 17) - 11, -92 + i * 17, c[2], 2.9);
      const chain = [[M(-72) - 11, -76], [M(-60) - 20, -58], [-26, -52]];
      g.line(curve(chain, false), dark(c[2], 0.6), 2);
      along(chain, 2.6, (x, y) => g.fill(ellipse(x, y, 1.1, 0.8), sheen(c[2], 0.2)));
    } else {
      g.paint(trunk(r, -186, -16, 3, [[0, -182]], [[m, -8, 1]]), c[0], {
        shade: [8, 4],
        inside: () => {
          form(g, r, c[0]);
          worn(g, c[0], -46, -186, 94, 170, 9, 24);
          seam(g, c[0], [[m, -160], [m, -60], [m, -8]]);
          const yoke = [[-50, -152], [m, -112], [52, -152]];
          strips(g, yoke, 24, dark(c[0], 0.12));
          trim(g, yoke, 4, dark(c[0], 0.3), c[2], 'dots');
          const q = [];
          for (let i = 0; i < 10; i++) {
            const a = -1.571 + (i * Math.PI) / 5;
            const R = i % 2 ? 4.4 : 10;
            q.push([m + Math.cos(a) * R, -146 + Math.sin(a) * R, 1]);
          }
          g.paint(curve(q), light(c[0], 0.12), { w: 0.5, shade: [1.5, 1.5] });
        },
      });
      g.paint(curve([[m - 20, -63, 1], [m + 20, -63, 1], [m + 20, -54, 1], [m - 20, -54, 1]]), light(c[0], 0.1), { w: 0.6 });
      buckle(g, m, -58.5, 11, 12, c[2]);
    }
  },
};
