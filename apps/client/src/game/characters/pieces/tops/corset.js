import { button, fold, gemstone, GOLD, seam, stitch, trim } from '../../cloth.js';
import { curve, dark, ellipse, INK, lerp, light, mix, p, sample } from '../../draw.js';
import { edges, hang, hem, mid, shirt, skirtFolds, skirtPath, trunk } from '../../fit.js';
import { bow, form, frill, lacing, openSkirt, ringBand, ruffle, sleeve, up } from '../../sew.js';
import { across, mirror } from '../../sides.js';
export default {
  label: 'Pirate corset and blouse',
  colors: [['#3a4590', '#efe6d6', '#b0303c', '#8f4a44'], ['#7a2434', '#efe2d0', '#d9a94e', '#4a1a26'], ['#2f5a4a', '#ece4cc', '#c98f3c', '#1f3a34'], ['#5a3d74', '#efe6f0', '#d9b05a', '#3a2650'], ['#6a4128', '#f0e3c8', '#3f7f8c', '#472a1c'], ['#3a3a44', '#d9d4d0', '#a83240', '#26262e'], ['#211d28', '#3a3440', '#8f2438', '#15121a'], ['#26202a', '#e6dcd2', '#b98a3c', '#17131b']],
  opening: (r) => r.sex === 'male' && [[-26, -205], [26, -205], [26, -178], [14, -151], [0, -134], [-14, -151], [-26, -178]],
  arm(g, r, a, c) {
    const { b } = r;
    const k = b.arm;
    ruffle(g, a, c[1], 0.92, b.elbow + 6, 0.17);
    sleeve(g, r, a, c[1], 0.94, [[0.0, k + 6], [0.24, k + 12], [0.5, k + 6.5], [0.72, k + 9], [0.94, b.elbow + 5]], {
      t0: 0.02,
      inside: () => {
        for (const [t, u] of [[0.5, 0.2], [0.5, 0.74], [0.93, 0.76]]) for (let i = -3; i < 4; i++) fold(g, c[1], [a.limb.off(t, i * 3.6), a.limb.off(lerp(t, u, 0.6), i * 4.8 + 1), a.limb.off(u, i * 5.4)], 1.5);
      },
    });
    ringBand(g, a, c[2], 0.475, 0.075, k + 7.4);
    ringBand(g, a, c[2], 0.89, 0.07, b.elbow + 6.4);
    const [x, y] = a.limb.off(0.51, k * 0.3);
    bow(g, x, y, c[2], 0.72);
  },
  skirt(g, r, c) {
    const k = hang(r, 0.94, 10, { waist: -46 });
    if (r.view === 'front') openSkirt(g, r, k, c[0], c[2], {
      gapTop: 0.64,
      gapLow: 0.6,
      wide: 30,
      drop: 6,
      n: 8,
      deco: ({ l, q, lowL, lowR }) => {
        trim(g, l.map(([x, y]) => [x - 6, y]), 6.5, c[3], GOLD, 'vine');
        trim(g, q.map(([x, y]) => [x + 6, y]), 6.5, c[3], GOLD, 'vine');
        stitch(g, up(lowL, 5), GOLD);
        stitch(g, up(lowR, 5), GOLD);
        for (const [i, y] of [[0, 0.16], [1, 0.36], [2, 0.56]]) button(g, lerp(l[0][0], l[2][0], y) - 17 - i, lerp(l[0][1], l[2][1], y), GOLD, 3);
      },
    });
    else {
      const k2 = { ...k, l2: [k.l2[0] - 3, k.l2[1] + 15], r2: [k.r2[0] + 3, k.r2[1] + 15], low: k.low + 15 };
      g.paint(skirtPath(k2, 4, 8), c[2], { shade: [8, 4], inside: () => skirtFolds(g, k2, c[2], 8) });
      g.paint(skirtPath(k, 3), c[0], {
        shade: [10, 4],
        inside: () => {
          skirtFolds(g, k, c[0], 7);
          trim(g, up(hem(k), 9), 6.5, c[3], GOLD, 'vine');
        },
      });
    }
  },
  body(g, r, c) {
    const front = r.view === 'front';
    const fem = r.sex === 'female';
    const e = edges(r);
    const M = (y) => mid(r, y);
    const deco = mix(c[0], GOLD, 0.86);
    const nl = r.even ? across(fem ? '-36,-162 -24,-153 -11,-148.6 0,-142' : '-26,-178 -14,-151 0,-130') : front ? (fem ? p('-34,-164 -25,-154.6 -11,-149.4 3,-146 12.6,-141.6 21,-147 31,-153 37,-161') : p('-26,-178 -9,-150 14,-128 26,-148 30,-178')) : fem ? p('-32,-166 -16,-158 0,-155 17,-158 33,-166') : p('-20,-184 0,-178 20,-184');
    const y0 = fem ? -166 : -182;
    if (fem) {
      const neck = r.even ? across('-14,-194 -8,-188.4 0,-186.6') : front ? p('-14,-194 -5,-188 5,-186.4 16,-194.5') : p('-16,-194.5 0,-191 14,-194');
      g.paint(shirt(r, -120, 4, neck.slice(1, -1)), c[1], {
        shade: [7, 4],
        inside: () => {
          const s = sample(neck, 9);
          const low = sample(nl, 9);
          s.forEach(([x, y], i) => g.taper([[x, y], [lerp(x, low[i][0], 0.4), lerp(y, low[i][1], 0.4)], [lerp(x, low[i][0], 0.8), lerp(y, low[i][1], 0.8)]], i % 2 ? dark(c[1], 0.45) : light(c[1], 0.7), i % 2 ? 1.5 : 2.4, 0.55));
        },
      });
      frill(g, neck, 6, light(c[1], 0.3), 5.4);
      g.line(curve(up(neck, -2.6), false), mix(c[2], INK, 0.6), 2.2);
      g.line(curve(up(neck, -2.6), false), c[2], 1.4);
    }
    g.paint(trunk(r, y0, -66, 1.5, nl), c[1], {
      shade: [7, 4],
      inside: () => {
        form(g, r, c[1]);
        const s = sample(nl, 15);
        const [left, right] = r.even ? [-20, 20] : [-13, 31];
        s.forEach(([x, y], i) => {
          const to = fem && front ? (x < M(-129) ? left : right) : x;
          g.taper([[x, y], [lerp(x, to, 0.1), y + 9], [lerp(x, to, 0.3), y + 21 + (i % 3) * 5]], i % 2 ? dark(c[1], 0.5) : light(c[1], 0.7), i % 2 ? 1.7 : 2.6, 0.6);
        });
      },
    });
    if (fem) {
      frill(g, nl, 7.4, light(c[1], 0.3), 6.4);
      g.line(curve(up(nl, -3.4), false), mix(c[2], INK, 0.6), 2.4);
      g.line(curve(up(nl, -3.4), false), c[2], 1.5);
      if (front) bow(g, r.even ? 0 : 12.6, -136.6, c[2], 0.56);
    } else g.line(curve(nl, false), c[2], 1.7);
    const cups = r.even ? across('-39,-131 -30,-138 -20,-139.6 -9,-134 0,-122!') : p('-32,-132 -24,-138 -11,-139.6 3,-134 12.4,-122! 22,-134 32,-140 42,-138 48,-132');
    const back = p('-24,-128 0,-122 24,-128');
    const y1 = front ? -125 : -128;
    const f = fem ? 1 : 1.3;
    g.paint(trunk(r, y1, -34, 2, front ? fem ? cups : [[-28, -122], [M(-112), -112], [30, -122]] : back, [[M(-40), -18, 1]]), c[0], {
      shade: [8, 4],
      inside: () => {
        form(g, r, c[0]);
        const bones = r.even ? [[-33, -21, -33], [-14, -10, -16], [14, 10, 16], [33, 21, 33]] : front ? [[-34, -23, -36], [-15, -11, -18], [29, 16, 27]] : [[-34, -22, -34], [-18, -11, -18], [16, 11, 18], [34, 22, 36]];
        for (const [x, y2, d] of r.even ? [[-25, -16, -25], [23, 15, 23]] : front ? [[-24, -17, -27], [-3, -4, -7], [38, 20, 33]] : [[-26, -17, -26], [25, 16, 26]]) g.taper([[x * f, -104], [y2 * f, -68], [d * f, -30]], light(c[0], 0.55), 8, 0.26);
        for (const [a, b2, d] of bones) {
          const q = [[a * f, front && fem ? -110 : -142], [lerp(a, b2, 0.6) * f, -92], [b2 * f, -66], [d * f, -28]];
          g.taper(q.map(([x, y]) => [x - 1.4, y]), light(c[0], 0.45), 3.4, 0.5);
          seam(g, c[0], q.map(([x, y]) => [x + 1.6, y]), { stitches: false });
          stitch(g, q.map(([x, y]) => [x - 3.8, y]), light(c[0], 0.4), 0.75);
        }
        if (front && fem) {
          const under = p('-41,-115 -29,-105 -13,-105 -1.6,-116');
          const cup = p('-22,-139 -25,-122 -23,-105');
          for (const q of r.even ? [under, mirror(under)] : [p('-37,-116 -24,-105 -6,-105 9,-116'), p('14.6,-116 27,-105 38,-105 50,-114')]) {
            g.taper(q.map(([x, y]) => [x, y + 3]), dark(c[0], 0.6), 6, 0.4);
            seam(g, c[0], q, { stitches: false });
            stitch(g, up(q, 3), light(c[0], 0.45), 0.8);
          }
          for (const q of r.even ? [cup, mirror(cup)] : [p('-14,-139 -17,-122 -15,-105'), p('33,-139 35,-122 32,-105')]) seam(g, c[0], q, { stitches: false });
        }
        if (front) for (const s of [-1, 1]) {
          const X = (y, d = 13) => M(y) + s * (d * (s > 0 && !r.even ? 0.72 : 1));
          g.taper([[X(-36), -36], [X(-50, 17), -50], [X(-68, 13), -68], [X(-86, 18), -86], [X(-99, 14), -99]], deco, 1.7, 0.95);
          for (const [y, d, w] of [[-46, 20, 1], [-60, 10, -1], [-74, 20, 1], [-90, 12, -1]]) {
            const [x, o] = [X(y, d), s * w];
            g.line(curve([[X(y + 5, 15), y + 6], [x, y + 3], [x + o * 1.4, y - 2], [x - o * 1.6, y - 3.4], [x - o * 2, y - 0.4]], false), deco, 1.1);
            g.fill(ellipse(x - o * 5, y - 5, 2.6, 1.1, o * 0.8), deco, 0.95);
          }
        }
      },
    });
    if (front) {
      if (fem) {
        const rimL = [[e.L(-125) - 2, -125], ...cups.slice(0, 5).map(([x, y]) => [x, y])];
        const rimR = [...cups.slice(4).map(([x, y]) => [x, y]), [e.R(-125) + 2, -125]];
        trim(g, rimL, 4, c[3], GOLD, 'dots');
        trim(g, rimR, 4, c[3], GOLD, 'dots');
      }
      const X = (y) => M(y);
      const [y2, y3] = [fem ? -117 : -106, -24];
      g.paint(curve([[X(y2) - 5, y2, 1], [X(y2) + 5, y2, 1], [X(-90) + 5.4, -90], [X(-66) + 5, -66], [X(-34) + 5, y3, 1], [X(-34) - 5, y3, 1], [X(-66) - 5, -66], [X(-90) - 5.4, -90]]), c[3], { w: 0.6, shade: [3, 2] });
      lacing(g, X, y2 + 4, -32, 7, 6.6, c[2]);
      if (fem) gemstone(g, r.even ? 0 : 12.4, -121, 3.4, c[2]);
    } else lacing(g, M(-80), -120, -36, 6, 8, c[2]);
  },
};
