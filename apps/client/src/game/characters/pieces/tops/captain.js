import { brooch, button, fold, folds, rope, seam, stitch, stud, trim } from '../../cloth.js';
import { curve, dark, INK, lerp, light, mix } from '../../draw.js';
import { creases, edges, hang, hem, mid, skirtFolds, skirtPath, trunk } from '../../fit.js';
import { form, frill, ruffle, sleeve, up } from '../../sew.js';
import { damask, onSkirt } from './shared.js';
const brocade = (g, c, alpha, y0, y1) => {
  for (let y = y0, i = 0; y < y1; y += 15, i++) for (let x = -52 + (i % 2) * 10; x < 60; x += 20) damask(g, x, y, 0.62, c, alpha);
};
export default {
  label: "Captain's tailcoat",
  colors: [['#24304e', '#8a2432', '#d5a044'], ['#26232c', '#5a2236', '#b4bcc8'], ['#7a2030', '#2a2028', '#d5a044'], ['#2c4a3c', '#c9b08a', '#d5a044'], ['#4a3426', '#22303a', '#c08a40'], ['#dcd4c4', '#2c4a6a', '#d5a044']],
  long: true,
  arm(g, r, a, c) {
    const { b } = r;
    const k = b.arm;
    ruffle(g, a, '#efe8dc', 1.68, b.wrist + 5, 0.16, 6);
    sleeve(g, r, a, c[0], 1.5, [[0, k + 6], [0.6, k + 5], [1, b.elbow + 6], [1.5, b.wrist + 9]], { inside: () => creases(g, a, c[0], [0.36, 0.6, 0.84, 1.02, 1.2], b.elbow + 7) });
    g.paint(a.limb.tube(1.34, 1.7, [[1.34, b.wrist + 15], [1.7, b.wrist + 9]], 0.3, 0.3), c[1], { shade: [4, 3] });
    const w = b.wrist + 14;
    trim(g, [a.limb.off(1.38, -w), a.limb.off(1.42, 0), a.limb.off(1.38, w)], 4.4, dark(c[1], 0.35), c[2], 'dots');
    for (const s of [-0.5, 0.06, 0.6]) {
      const [x, y] = a.limb.off(1.56, s * (b.wrist + 9));
      button(g, x, y, c[2], 2.7);
    }
    const [w0, w1] = [k + 7, k + 11];
    for (let i = 0; i <= 15; i++) {
      const s = lerp(-1, 1, i / 15);
      const bow2 = 0.09 * Math.sqrt(1 - s * s);
      const q = [a.limb.off(0.08 + bow2, s * w0), a.limb.off(0.19 + bow2, s * w1), a.limb.off(0.31 + bow2, s * w1)];
      g.taper(q, mix(c[2], INK, 0.7), 4.2);
      g.taper(q, i % 2 ? c[2] : light(c[2], 0.3), 2.6);
    }
    g.paint(a.limb.tube(-0.08, 0.12, [[-0.1, k + 7], [0.12, k + 8.5]], 0.55, 0.95), c[1], {
      w: 0.8,
      inside: () => {
        const q = [a.limb.off(0.08, -k - 8), a.limb.off(0.18, 0), a.limb.off(0.08, k + 8)];
        rope(g, q, 4, c[2]);
        const [x, y] = a.limb.off(-0.02, 0);
        stud(g, x, y, c[2], 3);
      },
    });
  },
  skirt(g, r, c) {
    const k = hang(r, 1.42, 17, { waist: -44 });
    const hemTrim = (q) => trim(g, q, 5, dark(c[0], 0.35), c[2], 'dots');
    if (r.view === 'back') {
      g.paint(skirtPath(k, 2, 6), c[0], { shade: [9, 4], inside: () => skirtFolds(g, k, c[0], 6, 0.05) });
      hemTrim(up(hem(k), 8));
      const q = [onSkirt(k, 0.47, 0.18), onSkirt(k, 0.46, 0.6), onSkirt(k, 0.42, 1.03)];
      const q2 = [onSkirt(k, 0.47, 0.18), onSkirt(k, 0.5, 0.6), onSkirt(k, 0.53, 1.03)];
      g.paint(curve([[...q[0], 1], q2[1], [...q2[2], 1], [...q[2], 1], q[1]]), dark(c[1], 0.3), { w: 0.8 });
      for (const t of [0.2, 0.8]) {
        const [x, y] = onSkirt(k, t, 0.06);
        button(g, x, y, c[2], 4);
      }
      return;
    }
    for (const [s, top, a, b, low] of [[1, 0.86, 0.86, 0.82, 0.74], [-1, 0.4, 0.2, 0.2, 0.3]]) {
      const out = s < 0 ? 0 : 1;
      const inner = [onSkirt(k, top, 0), onSkirt(k, a, 0.32), onSkirt(k, b, 0.66), onSkirt(k, low, 1)];
      const outer = [0, 0.16, 0.56, 1].map((u) => onSkirt(k, out, u));
      const shape = (d) => curve([[...outer[0], 1], ...outer.slice(1, 3), [...outer[3], 1], [lerp(outer[3][0], inner[3][0], 0.5), Math.max(outer[3][1], inner[3][1]) + 4], [inner[3][0] - s * d, inner[3][1], 1], [inner[2][0] - s * d, inner[2][1]], [inner[1][0] - s * d * 0.6, inner[1][1]], [...inner[0], 1]]);
      g.paint(shape(8), c[1], { w: 0.9, shade: [3, 2] });
      g.paint(shape(0), c[0], {
        shade: [8, 4],
        inside: () => {
          for (const t of [0.3, 0.65]) fold(
            g,
            c[0],
            [0, 0.4, 0.75, 1].map((u) => {
              const [p, q] = [onSkirt(k, out, u), onSkirt(k, u < 0.3 ? top : lerp(a, low, u), u)];
              return [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
            }),
            3,
          );
          hemTrim([[outer[3][0], outer[3][1] - 7], [lerp(outer[3][0], inner[3][0], 0.5), Math.max(outer[3][1], inner[3][1]) - 4], [inner[3][0], inner[3][1] - 7]]);
        },
      });
      hemTrim(inner.map(([x, y]) => [x + s * 2.6, y]));
      if (s < 0) {
        const [x, y] = onSkirt(k, 0.13, 0.3);
        g.at(x, y, 0.06, 1, 1, () => {
          g.paint(curve([[-12, -6, 1], [13, -6, 1], [13, 5, 1], [0, 9, 1], [-12, 5, 1]]), c[0], { w: 0.8, shade: [2, 2] });
          stitch(g, [[-10, 3], [0, 6], [11, 3]], c[2], 1);
          for (const d of [-7, 0.5, 8]) button(g, d, 0, c[2], 1.9);
        });
      }
    }
  },
  body(g, r, c) {
    const front = r.view === 'front';
    const fem = r.sex === 'female';
    const e = edges(r);
    const M = (y) => mid(r, y);
    if (!front) {
      g.paint(trunk(r, -188, -34, 3.4, [[0, -184]]), c[0], {
        shade: [8, 5],
        inside: () => {
          form(g, r, c[0]);
          for (const s of [-1, 1]) seam(g, c[0], [[s * 38, -150], [s * 14, -92], [s * 13, -34]], { thread: c[2] });
          seam(g, c[0], [[2, -186], [2, -110], [2, -34]], { stitches: false });
        },
      });
      trim(g, [[e.L(-52) - 3, -50], [0, -44], [e.R(-52) + 3, -50]], 6, dark(c[0], 0.35), c[2], 'dots');
      return;
    }
    g.paint(trunk(r, -189, -110, 0.6, [[4, -180]]), '#e8dfd0', { inside: () => form(g, r, '#e8dfd0') });
    const vest = mix(c[1], '#d8c8a8', 0.12);
    const V = [[-13, -166], [M(-134), -132, 1], [22, -166]];
    g.paint(trunk(r, -178, -34, 1.6, V, [[M(-40), -20, 1]]), vest, {
      inside: () => {
        form(g, r, vest);
        brocade(g, c[2], 0.34, -160, -20);
      },
    });
    g.line(curve([[M(-132), -130], [M(-90), -90], [M(-40), -22]], false), dark(vest, 0.7), 1.6);
    for (let y = -122; y < -34; y += 13) button(g, M(y) - 0.5, y, c[2], 2.6);
    const flap = (s) => {
      const x = (y) => (s < 0 ? e.L(y) - 3.4 : e.R(y) + 3.4);
      const edge = [[s < 0 ? -10 : 13, -188], [M(-150) + s * (s < 0 ? 24 : 15), -150], [M(-112) + s * (fem ? (s < 0 ? 17 : 16) : s < 0 ? 24 : 17), -112], [M(-70) + s * (s < 0 ? 13 : 9), -70], [M(-40) + s * (s < 0 ? 17 : 13), -34]];
      const side = [-34, -42, -66, -98, -113, -129, -147, -166, -181, -188].map((y) => [x(y), y]);
      side[0].push(1);
      g.paint(curve([[...edge[0], 1], ...edge.slice(1, 4), [...edge[4], 1], ...side]), c[0], {
        shade: [7, 4],
        inside: () => {
          form(g, r, c[0]);
          folds(g, c[0], [[[x(-100) - s * 2, -104], [x(-82) - s * 8, -86], [x(-66) - s * 13, -78]]], 2.6);
        },
      });
      const wide = s < 0 ? 19 : 14;
      g.paint(curve([[edge[0][0], -190, 1], [edge[1][0], -150], [edge[2][0], -112], [edge[3][0], -74, 1], [edge[2][0] + s * wide * 0.7, -108], [edge[1][0] + s * wide, -146, 1], [edge[1][0] + s * (wide - 6), -154, 1], [edge[1][0] + s * (wide + 3), -164, 1], [edge[0][0] + s * 12, -186, 1]]), c[1], { shade: [4, 4], w: 0.9 });
      trim(g, [[edge[1][0] + s * (wide - 2), -146], [edge[2][0] + s * wide * 0.56, -108], [edge[3][0] + s * 1, -78]], 3.4, dark(c[1], 0.35), c[2], 'dots');
      for (let i = 0; i < 4; i++) {
        const y = -100 + i * 18;
        const bx = M(y) + s * (s < 0 ? 23 : 17) * (fem && y > -90 && y < -55 ? 0.82 : 1);
        rope(g, [[bx + s * 9, y - 3], [bx, y]], 2, c[2]);
        button(g, bx, y, c[2], s < 0 ? 3.8 : 3.2);
      }
    };
    flap(1);
    flap(-1);
    const [cx, white] = [M(-168), '#f3ece0'];
    for (const [y, w] of [[-140, 10], [-152, 12], [-164, 13]]) frill(g, [[cx - w, y - 3], [cx, y + 3], [cx + w, y - 3]], 9, white, 6);
    brooch(g, cx, -170, 5.4, c[2], c[1]);
  },
  collar(g, r, c) {
    if (r.view === 'back') {
      g.paint(curve([[-17, -206, 1], [0, -201], [17, -206, 1], [23, -182, 1], [0, -174], [-23, -182, 1]]), c[1], { shade: [4, 3] });
      trim(g, [[-21, -185], [0, -178], [21, -185]], 3.4, dark(c[1], 0.35), c[2], 'dots');
      return;
    }
    for (const s of [-1, 1]) {
      const x = s < 0 ? -9 : 13;
      g.paint(curve([[x, -178, 1], [x + s * 2, -192], [x + s * 5, -204, 1], [x + s * 14, -194], [x + s * 13, -178, 1]]), c[1], { shade: [3, 3], inside: () => stud(g, x + s * 7, -186, c[2], 2) });
    }
  },
};
