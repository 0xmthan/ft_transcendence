import { clamp, dark, lerp, p, sheen } from '../../draw.js';
import { mirror } from '../../sides.js';
import { lay, lock, under } from './shared.js';

const tuck = (q) => q.map(([x, y, k]) => [x * lerp(0.86, 1, clamp((y + 24) / 44, 0, 1)), y, k]);
export const sides = (S) => [(q) => q, mirror].map((side) => Object.assign((q) => S(side(S.hat ? tuck(q) : q)), { hat: S.hat, free: (q) => S.free(side(q)) }));
export const both = (S, fn) => sides(S).forEach((M, i) => fn(M, i));
export const HALF = '1,-72 -20,-72 -40,-60 -51,-36 -52,-4 -46,22 -33,24 -31.4,4 -28,-14 -17,-31 1,-40';
export const MIDDLE = ['0,-66 -22,-72 -42,-58 -53,-33 -54,-4 -51,20', '0,-44 -10,-40 -20,-31 -28,-16 -32.6,3 -33,25'];
export const WIDE = ['12,-66 -14,-73 -41,-59 -53,-34 -54,-4 -51,20', '12,-44 -3,-41 -18,-32 -28,-16 -33,4 -33,27'];
export const SMALL = ['-12,-66 -26,-67 -42,-55 -52,-32 -53,-4 -50,20', '-12,-44 -18,-39 -25,-29 -31,-14 -33.4,4 -33,25'];
export function fringeFront(g, c, S, seed = 0, low = -15) {
  both(S, (M) => under(g, c, M, `1,-64 -20,-54 -31,-32 -33,-14 -20,${low - 3} 1,${low - 4}`, 0.22));
  const tips = [-33, 32, -27, 26, -19, 20, -11, 12, -4, 5, 0];
  tips.forEach((x, i) => lock(g, [c, sheen(c, 0.08), dark(c, 0.07)][i % 3], lay(S, [[x * 0.12, -65], [x * 0.66, -51], [x * 1.03, -32], [x, low + (Math.abs(x) > 24 ? 13 : Math.abs(x) > 15 ? 2 : -((i * 3) % 4))]]), 11.5, { seed: seed + 300 + i * 7, root: 0.5, line: 0.26, shine: 0.42, tip: 0.12 }));
}
export const framingFront = (g, c, M, seed) => {
  lock(g, c, lay(M, p('-4,-58 -16,-44 -27,-22 -31,4 -28,24 -32,46')), 8, { seed: seed + 5, root: 0.4, line: 0.28, shine: [0.25, 0.66] });
  lock(g, sheen(c, 0.08), lay(M, p('-4,-56 -13,-41 -22,-24 -27,-4 -25,14')), 4.4, { seed: seed + 6, root: 0.4, line: 0.24 });
};
export const still = (M) => (q) => (M([[-20, 0]])[0][0] > 0 ? mirror(q) : q);
export const mirrorLike = (M, q) => still(M)(p(q));
