import { curve, dark, p, rnd, sheen } from '../../draw.js';
import { both, fringeFront, HALF, MIDDLE, SMALL, WIDE } from './front.js';
import { BACK, FAR, flow, fringe, lay, lock, NEAR, SIDEFAR, SKULL, under, wave, wisps } from './shared.js';

const SIDE = ['23,-64 -8,-74 -39,-62 -55,-37 -58,-6 -54,20', '27,-43 11,-35 -7,-25 -20,-8 -27,10 -30,30'];
export const loose = (label, o) => {
  const { len, w, amp, turns, seed = 0, side } = o;
  const [near, far] = side ? [SIDE, SIDEFAR] : [NEAR, FAR];
  const fall = (k, drift, s = 0) => ([x, y], i, t) => wave(x, y, (len - 20) * k * (0.9 + rnd(seed + i + s) * 0.14), amp * (0.8 + rnd(i + s) * 0.4), turns, i * 1.1 + s, drift * (0.5 + t));
  return {
    label,
    straight: looseFront(o),
    behind(g, c, S) {
      const d = dark(c, 0.32);
      for (let i = 0; i < 8; i++) lock(g, d, S(wave(-44 + i * 12, -14 + Math.abs(i - 4) * 2, len * (0.86 + rnd(i + seed) * 0.16), amp, turns, i * 1.7, (i - 3.5) * 2)), w * 1.3, { seed: i * 11, shine: 0 });
    },
    front(g, c, S) {
      under(g, c, S, SKULL);
      const e = { seed, line: o.line };
      flow(g, c, S, ...far, 3, w * 0.86, { ...e, tail: fall(o.far ?? 0.6, 4, 9) });
      flow(g, c, S, ...near, o.n ?? 8, w * 1.12, { ...e, tail: fall(o.front ?? 0.84, -9) });
      if (o.fringe) fringe(g, c, S, seed);
      else {
        const f = side ? '26,-55 12,-37 -5,-24 -18,-6 -23,14 -21,34' : '14,-53 5,-38 -7,-26 -17,-9 -21,10 -19,32';
        lock(g, sheen(c, 0.07), lay(S, p(f)), w * 0.42, { seed: seed + 70, line: 0.24, root: 0.4 });
      }
      if (!S.hat) wisps(g, c, S, ['4,-68 -18,-79 -42,-68 -58,-46', '20,-67 38,-70 51,-52 56,-32', '-30,-66 -52,-54 -62,-28 -61,-2'], 1.5);
    },
    over(g, c, S) {
      if (!S.hat) return;
      const L = len * (o.front ?? 0.84);
      for (const [i, x, y, k] of [[0, -44, 4, 1.02], [1, -34, 12, 0.94], [2, -39, 2, 0.86]]) lock(g, i === 2 ? sheen(c, 0.06) : c, S(wave(x, y, L * k - 16, amp, turns, i * 1.7, -8)), w, { seed: 200 + i * 13 });
      lock(g, c, S(wave(41, -6, L * 0.62, amp * 0.8, turns, 2, 5)), w * 0.72, { seed: 260 });
    },
    back(g, c, S) {
      const L = len;
      g.fill(curve(lay(S, [[-50, -20], [-30, -62], [2, -68], [30, -60], [44, -20], [44, L * 0.36], [28, L * 0.66], [-4, L * 0.74], [-38, L * 0.66], [-52, L * 0.36]])), dark(c, 0.36));
      const e = { seed: seed + 5, line: o.line, shine: [0.2, 0.62] };
      flow(g, dark(c, 0.14), S, ...BACK, 8, w * 1.3, { ...e, tail: fall(1.02, 0, 4) });
      const [a, b] = ['-2,-66 -24,-64 -40,-40 -45,-6 -42,20', '3,-66 20,-62 34,-40 38,-6 34,20'];
      flow(g, c, S, a, b, 6, w * 1.3, { ...e, seed: seed + 31, tail: fall(0.92, 0, 7) });
      if (!S.hat) wisps(g, c, S, ['-6,-68 -34,-76 -58,-48 -63,-10', '8,-68 34,-72 52,-46 56,-12'], 1.5);
    },
  };
};
function looseFront({ len, w, amp, turns, seed = 0, side, line, n = 8, front = 0.84, fringe: low }) {
  const fall = (k, s) => ([x, y], i, t) => wave(x, y, (len - 20) * k * (0.92 + ((i * 5 + s) % 7) * 0.02), amp, turns, i * 1.1 + s, -8 * (0.4 + t));
  return {
    front(g, c, S) {
      both(S, (M, i) => {
        under(g, c, M, HALF);
        const guides = side ? [WIDE, SMALL][i] : MIDDLE;
        const count = side ? [n - 1, n - 3][i] : n - 2;
        flow(g, c, M, ...guides, count, w * 1.12, { seed: seed + i * 40, line, tail: fall(front, i * 3) });
      });
      if (low) fringeFront(g, c, S, seed);
      else both(S, (M, i) => {
        const from = side ? [12, -12][i] : 0;
        const strand = [[from, -53], ...p('-9,-38 -18,-26 -26,-10 -29,10 -27,33')];
        if (side && i) strand[1] = [-18, -39];
        lock(g, sheen(c, 0.07), lay(M, strand), w * 0.42, { seed: seed + 70 + i, line: 0.24, root: 0.4 });
      });
      if (!S.hat) both(S, (M) => wisps(g, c, M, ['-6,-68 -26,-75 -46,-62 -57,-42', '-34,-62 -52,-48 -58,-24 -57,0'], 1.5));
    },
    over(g, c, S) {
      if (!S.hat) return;
      const L = len * front;
      both(S, (M, k) => [[-46, 4, 1.02], [-37, 12, 0.94], [-41, 2, 0.86]].forEach(([x, y, long], i) => lock(g, i === 2 ? sheen(c, 0.06) : c, M(wave(x, y, L * long - 16, amp, turns, i * 1.7 + k, -8)), w, { seed: 200 + i * 13 + k * 50 })));
    },
  };
}
