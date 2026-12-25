import { folds, trim } from '../../cloth.js';
import { curve, dark, ellipse, p } from '../../draw.js';
import { band } from '../../fit.js';
export default {
  label: 'Tied sash',
  colors: [['#b0303c', '#e0b868'], ['#3f6f92', '#d8e0e4'], ['#4f7a4c', '#e0d8a0'], ['#c08a30', '#5a3024'], ['#6a4688', '#e0cce8'], ['#d8ccb4', '#8a5a48'], ['#25222b', '#7a2434'], ['#401620', '#c08a40']],
  draw(g, r, c) {
    const f = r.view === 'front';
    const w = (r.pose.wind ?? 0) * 26;
    const x = f ? -25 : 22;
    for (const [d, l] of [[-7, 62], [7, 76]]) {
      const at = (u, q) => [x + d * (0.4 + u) + q + w * u * u, -42 + l * u];
      for (let i = 0; i < 6; i++) {
        const q = at(1, -6 + i * 2.6);
        g.taper([q, [q[0], q[1] + 6], [q[0] + w * 0.08, q[1] + 11]], c[1], 1.8);
      }
      g.paint(curve([[...at(0, -4), 1], [...at(0, 5), 1], at(0.5, 8), [...at(1, 9), 1], [...at(1, -8), 1], at(0.5, -6)]), c[0], {
        shade: [3, 3],
        inside: () => {
          folds(g, c[0], [[at(0, 0), at(0.5, 1), at(1, 2)], [at(0.1, 3), at(0.6, 5), at(0.9, 6)]], 2);
          trim(g, [at(0.86, -12), at(0.88, 0), at(0.86, 12)], 5, dark(c[0], 0.35), c[1], 'diamond');
        },
      });
    }
    g.paint(band(r, -64, 26, 4), c[0], { shade: [5, 5], inside: () => folds(g, c[0], [p('-44,-58 -10,-46 20,-48 46,-56'), p('-44,-50 -4,-40 26,-42 46,-48'), p('-44,-43 -20,-34 0,-34'), p('46,-44 24,-34 4,-32')], 2.4) });
    g.paint(ellipse(x, -44, 9.4, 8, 0.3), c[0], { shade: [3, 4], inside: () => folds(g, c[0], [[[x - 6, -48], [x, -43], [x + 7, -44]], [[x - 5, -40], [x + 2, -39]]], 1.8) });
  },
};
