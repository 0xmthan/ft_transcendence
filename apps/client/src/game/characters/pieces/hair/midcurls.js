import { dark, lerp, p, rnd, sample, sheen } from '../../draw.js';
import { both, HALF } from './front.js';
import { lay, lock, SKULL, under } from './shared.js';
const ringlets = (g, c, S, list, { seed = 0, amp = 4.6, turn = 25 } = {}) => list.forEach(([q, w], i) => {
  const guide = typeof q === 'string' ? p(q) : q;
  const long = guide.reduce((a, [x, y], j) => (j ? a + Math.hypot(x - guide[j - 1][0], y - guide[j - 1][1]) : 0), 0);
  const turns = Math.max(1.2, long / turn);
  const n = Math.round(turns * 5);
  const s = sample(guide, n);
  const phase = rnd(seed + i * 5) * 6.283;
  const pts = s.map(([x, y], j) => {
    const [a, b] = [s[Math.max(0, j - 1)], s[Math.min(n, j + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = j / n;
    const off = Math.sin(t * turns * 6.283 + phase) * amp * Math.min(1, 0.2 + t * 1.5);
    return [x - ((b[1] - a[1]) / l) * off, y + ((b[0] - a[0]) / l) * off];
  });
  lock(g, [c, sheen(c, 0.08), dark(c, 0.08)][i % 3], lay(S, pts), w, { seed: seed + i * 7, root: 0.35, tip: 0.06, line: 0.42, shine: [0.3, 0.68] });
});
const ringletBack = (g, c, S, cap, low) => {
  under(g, c, S, cap, 0.35);
  for (const [k, w, shift] of [[1, 16, 0], [0.72, 16, 5], [0.42, 15, -3]]) for (let i = 0; i < 9; i++) {
    const j = i % 2 ? 8 - (i >> 1) : i >> 1;
    const u = j / 4 - 1;
    const [x, y] = [-4 + u * 50 + shift * (1 - Math.abs(u)), low - u * u * 26 + ((j * 5) % 7)];
    const end = -62 + (y + 62) * k;
    const mid = -4 + (x + 4) * 0.98;
    ringlets(g, c, S, [[[[-1 + u * 10, -66 + Math.abs(u) * 3], [mid * 0.72, -58 + Math.abs(u) * 10], [mid, lerp(-52, end, 0.5)], [x, end]], w]], { seed: 40 + j * 11 + Math.round(k * 100) });
  }
};
export default {
  label: 'Medium curls',
  behind(g, c, S) {
    ringlets(g, dark(c, 0.28), S, [['-34,-6 -44,18 -46,46', 14], ['-22,0 -31,22 -32,51', 14], ['-10,0 -17,24 -18,48', 13], ['36,-8 41,10 40,30', 12]], { seed: 3 });
  },
  front(g, c, S) {
    under(g, c, S, SKULL, 0.35);
    ringlets(g, c, S, [['18,-64 40,-56 50,-32 49,-8 46,14', 14], ['16,-62 34,-48 42,-28 42,-8', 13], ['4,-66 -30,-70 -54,-44 -60,-12 -56,14', 16], ['4,-65 -26,-62 -48,-34 -54,0 -52,36', 16], ['4,-64 -22,-56 -42,-28 -46,4 -42,40', 15], ['4,-63 -18,-52 -35,-26 -38,0 -35,28', 14], ['4,-62 -14,-48 -28,-28 -31,-8 -29,12', 12], ['8,-66 24,-54 35,-38 36,-20', 12], ['4,-64 -8,-48 -21,-34 -23,-15', 12], ['8,-66 18,-50 25,-36 24,-21', 12], ['5,-65 -2,-48 -11,-36 -12,-20', 12], ['8,-66 10,-50 13,-38 11,-22', 12], ['6,-66 4,-52 2,-40 0,-25', 11]], { seed: 11 });
  },
  back: (g, c, S) => ringletBack(g, c, S, '-46,-30 -24,-66 2,-70 28,-64 46,-30 44,16 30,34 0,40 -34,36 -50,16', 48),
  straight: {
    behind(g, c, S) {
      const NAPE = [['-34,-6 -41,18 -40,42', 14], ['-22,0 -29,22 -28,48', 14], ['-8,0 -13,24 -12,48', 13]];
      both(S, (M, k) => ringlets(g, dark(c, 0.28), M, NAPE, { seed: 3 + k * 20 }));
    },
    front(g, c, S) {
      both(S, (M) => under(g, c, M, HALF, 0.35));
      const SIDES = [['0,-66 -30,-72 -54,-46 -59,-14 -54,14', 16], ['0,-65 -26,-63 -48,-36 -53,-2 -49,34', 16], ['0,-64 -22,-56 -41,-30 -44,0 -41,28', 14], ['0,-63 -17,-51 -34,-30 -37,-8 -36,14', 12], ['0,-64 -14,-50 -27,-36 -29,-16', 12]];
      SIDES.forEach((q, i) => both(S, (M, k) => ringlets(g, c, M, [q], { seed: 11 + i * 9 + k * 50 })));
      const TOP = [['2,-65 14,-50 20,-36 19,-20', 12], ['0,-65 -8,-50 -18,-37 -18,-19', 12], ['2,-66 7,-51 10,-38 8,-23', 12], ['0,-66 -3,-52 -7,-40 -7,-24', 11]];
      ringlets(g, c, S, TOP, { seed: 130 });
    },
  },
};
