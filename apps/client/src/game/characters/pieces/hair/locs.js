import { curve, dark, ellipse, p, sample, sheen } from '../../draw.js';
import { both, HALF, MIDDLE } from './front.js';
import { BACK, between, FAR, hairLine, lay, NEAR, SKULL, under } from './shared.js';
function loc(g, c, pts, r, bead) {
  const s = sample(pts, 16);
  g.paint(curve([...s.map(([x, y], i) => [x + r * (0.82 + 0.16 * Math.sin(i * 2.4)), y]), [s[16][0], s[16][1] + r * 1.3], ...s.map(([x, y], i) => [x - r * (0.82 + 0.16 * Math.cos(i * 2.1)), y]).reverse()]), c, { w: 0.6, line: hairLine(c), shade: [3, 2], shadow: dark(c, 0.46), inside: () => s.forEach(([x, y], i) => i % 1 === 0 && g.taper([[x - r, y + 2], [x, y + 0.6], [x + r, y - 3]], i % 4 === 1 ? sheen(c, 0.38) : dark(c, 0.55), 1.2, 0.7)) });
  if (bead) {
    const [x, y] = s[14];
    g.paint(ellipse(x, y, r * 0.95, r * 0.7), '#d6a23f', { w: 0.45, shade: [2, 1] });
  }
}
export default {
  label: 'Locs',
  behind(g, c, S) {
    for (let i = 0; i < 8; i++) loc(g, dark(c, 0.28), S([[-44 + i * 11, -6], [-50 + i * 12, 36], [-48 + i * 12.4, 80 + ((i * 7) % 14)]]), 6.6);
  },
  front(g, c, S) {
    under(g, c, S, SKULL, 0.4);
    const ropes = (a, b, n, len, r, s) => {
      for (let i = 0; i < n; i++) {
        const q = between(p(a), p(b), n > 1 ? i / (n - 1) : 0);
        const [x, y] = q.at(-1);
        const l = len + ((i * 13 + s) % 5) * 5;
        loc(g, [c, sheen(c, 0.07), dark(c, 0.08)][i % 3], lay(S, [...q, [x - 1, y + l * 0.5], [x + 1.6, y + l]]), r, (i + s) % 3 === 1);
      }
    };
    ropes(...FAR, 3, 26, 5.4, 0);
    ropes(...NEAR, 8, 50, 6.6, 1);
    loc(g, sheen(c, 0.05), lay(S, p('15,-54 4,-38 -9,-24 -18,-6 -20,14 -17,34')), 4.8, true);
  },
  back(g, c, S) {
    under(g, c, S, '-46,-30 -24,-66 2,-70 28,-64 46,-30 46,30 0,60 -52,30', 0.42);
    for (const [n, len, k, s] of [[8, 74, 0.16, 0], [7, 58, 0, 2]]) for (let i = 0; i < n; i++) {
      const q = between(p(BACK[0]), p(BACK[1]), (i + (n === 7 ? 0.5 : 0)) / 7.2);
      const [x, y] = q.at(-1);
      const l = len + ((i * 7 + s) % 5) * 4;
      loc(g, dark(c, k), lay(S, [...q, [x, y + l * 0.5], [x + 1, y + l]]), 7.4, n === 7 && i % 3 === 1);
    }
  },
  straight: {
    front(g, c, S) {
      both(S, (M, k) => {
        under(g, c, M, HALF, 0.4);
        for (let i = 0; i < 7; i++) {
          const q = between(p(MIDDLE[0]), p(MIDDLE[1]), i / 6);
          const [x, y] = q.at(-1);
          const l = 48 + ((i * 13 + k * 7) % 5) * 5;
          const pts = lay(M, [...q, [x - 1, y + l * 0.5], [x + 1.6, y + l]]);
          loc(g, [c, sheen(c, 0.07), dark(c, 0.08)][(i + k) % 3], pts, 6.4, (i + k) % 3 === 1);
        }
      });
      loc(g, sheen(c, 0.05), lay(S, p('0,-54 -10,-39 -20,-26 -27,-8 -29,14 -27,34')), 4.8, true);
    },
  },
};
