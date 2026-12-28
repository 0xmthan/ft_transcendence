import { fold, folds, seam, SILVER, stitch, stud } from '../../cloth.js';
import { curve, dark, INK, light, mix, p } from '../../draw.js';
import { creases, mid } from '../../fit.js';
import { sleeve } from '../../sew.js';
import { mirror } from '../../sides.js';
import { flat, hoodieBody, ribs } from './shared.js';
const flame = (g, x, y, k, a, b) => g.at(x, y, 0.06, k, k, () => {
  g.fill(curve(p('0,-10! 3,-5 7,-1 6,6 0,9.4 -6,6 -7,0 -4,-3 -3,-6')), a);
  g.fill(curve(p('0.6,-2! 3.4,2 2.6,6 0,7.6 -2.8,6 -3,2')), b);
});
export default {
  label: 'Oversized hoodie',
  hang: 9,
  cuff: (g, r, a, c) => ribs(g, a, c[0], 1.7, 0.18, r.b.wrist + 6.4),
  loose: true,
  colors: [['#8d929b', '#f0ece2', '#e8743c'], ['#232329', '#d8d4cc', '#e8743c'], ['#5a6a4c', '#e6dfc8', '#e0b04a'], ['#7a2f38', '#efe0d0', '#f0b050'], ['#2f4a6c', '#dfe8f0', '#f0a040'], ['#c9a27c', '#6a4630', '#b0482c'], ['#6c5a86', '#ece4f4', '#f0a860'], ['#e4ded2', '#6a5a50', '#d85a34']],
  long: true,
  arm(g, r, a, c) {
    const { b } = r;
    sleeve(g, r, a, c[0], 1.78, [[0, b.arm + 9], [0.8, b.elbow + 13], [1.4, b.elbow + 15], [1.78, b.wrist + 7]], {
      join: 9,
      wide: 9,
      inside: () => {
        creases(g, a, c[0], [0.3, 0.56, 0.8, 0.98, 1.2, 1.42, 1.56, 1.68], b.elbow + 13);
        g.taper([a.limb.off(0.2, 5), a.limb.off(0.7, 7), a.limb.off(1.3, 5)], light(c[0], 0.4), 8, 0.16);
      },
    });
    ribs(g, a, c[0], 1.7, 0.18, b.wrist + 6.4);
  },
  body(g, r, c) {
    hoodieBody(g, r, c, () => {
      if (r.view === 'front') flame(g, mid(r, -118), -116, 1.15, c[2], light(c[2], 0.6));
    });
  },
  collar(g, r, c) {
    const k = r.sex === 'male' ? 1.2 : 1;
    const at = (list) => p(list).map(([x, y, s]) => (s ? [x * k, y, s] : [x * k, y]));
    const cloth = light(c[0], 0.04);
    if (r.view !== 'front') {
      g.paint(curve(at('-25,-204 0,-198 25,-204 37,-190 36,-168 22,-146 1,-136 -20,-146 -35,-168 -36,-190')), cloth, {
        shade: [8, 7],
        inside: () => {
          seam(g, cloth, at('0,-190 2,-166 1,-138'), { gap: 3 });
          folds(g, cloth, [at('-32,-184 -22,-160 -8,-146'), at('32,-186 24,-162 10,-148'), at('-18,-186 -10,-168 -4,-160')], 3.4);
        },
      });
      g.paint(curve(at('-26,-206 0,-196 26,-206 33,-194 20,-184 0,-180 -20,-184 -33,-194')), light(c[0], 0.1), {
        shade: [5, 5],
        inside: () => {
          stitch(g, at('-28,-191 -14,-186 0,-184 14,-186 28,-191'), light(c[0], 0.55));
          fold(g, cloth, at('-24,-198 0,-189 24,-198'), 2.6);
        },
      });
      return;
    }
    const side = '-17,-207 -26,-201 -33,-190 -30,-176 -18,-164 -3,-155.6 6,-154 7,-160.6 -2,-168 -10,-178 -14.6,-189 -15,-199';
    const left = at(r.even ? side : '-17,-207 -26,-201 -33,-190 -29,-176 -14,-164 4,-155 13,-154 13,-161 4,-168 -7,-178 -13,-189 -13.6,-199');
    const right = r.even ? mirror(at(side)) : at('19,-206 28,-200 34,-189 31,-177 22,-165 12,-155 6,-152 4,-159 9,-168 14,-178 16.6,-189 16,-199');
    g.soft(r.even ? 0 : 4 * k, -172, 24 * k, 16, dark(c[0], 0.6), 0.45);
    for (const [q, s] of [[right, 1], [left, -1]]) g.paint(curve(q), cloth, {
      shade: [5, 5],
      inside: () => {
        if (r.even) {
          const both = (list) => (s < 0 ? at(list) : mirror(at(list)));
          fold(g, cloth, both('-27,-196 -24,-180 -13,-168 1,-159.6'), 2.8);
          stitch(g, both('-17,-198 -16.6,-188 -11.6,-176 -2,-165.4 5,-160'), light(c[0], 0.55), 0.9);
          return;
        }
        fold(g, cloth, at(s < 0 ? '-27,-196 -22,-180 -8,-168 6,-160' : '28,-196 25,-180 17,-168 9,-159'), 2.8);
        stitch(g, at(s < 0 ? '-16,-198 -15,-188 -9,-176 4,-165 11,-160' : '18.6,-198 19,-188 16,-177 10,-166 6,-159'), light(c[0], 0.55), 0.9);
      },
    });
    if (!c[1]) return;
    for (const [x, y, d, l] of r.even ? [[-8, -165, -1.6, 27], [8, -165, 1.6, 24]] : [[-4, -166, -2, 34], [15, -166, 3, 29]]) {
      const X = x * k;
      const q = [[X, y], [X + d, y + l * 0.4], [X + d * 0.4, y + l]];
      g.line(flat(q), mix(c[1], INK, 0.78), 3.8);
      g.line(flat(q), c[1], 2.3);
      g.line(flat([q[2], [q[2][0], q[2][1] + 5]]), mix(SILVER, INK, 0.7), 4.4);
      g.line(flat([q[2], [q[2][0], q[2][1] + 4.6]]), SILVER, 2.7);
      stud(g, X, y, SILVER, 2.2);
    }
  },
};
