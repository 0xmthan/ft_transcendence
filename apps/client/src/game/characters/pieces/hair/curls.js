import { dark, ellipse, p, rnd, sheen } from '../../draw.js';
import { close, hairLine, underHat } from './shared.js';
const curlPuffs = (g, c, puffs, seed = 0) => {
  const list = close(puffs).map(([x, y, r]) => [x, y, r * 0.88]);
  list.forEach(([x, y, r]) => g.paint(ellipse(x, y, r), dark(c, 0.2), { shade: null, w: 0.7, line: hairLine(c) }));
  list.forEach(([x, y, r], i) => {
    g.fill(ellipse(x, y, r * 0.96), dark(c, 0.16));
    for (let k = 0; k < 5; k++) {
      const a = rnd(seed + i * 7 + k) * 6.283;
      const [qx, qy, q] = [x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46, r * (0.36 + rnd(seed + i + k) * 0.18)];
      const spring = [];
      for (let u = 0; u <= 7; u++) spring.push([qx + Math.cos(a + u * 0.95) * q * (1 - u * 0.09), qy + Math.sin(a + u * 0.95) * q * (1 - u * 0.09)]);
      g.taper(spring, k % 3 ? c : sheen(c, 0.15), r * 0.27, 0.95);
      g.taper(spring.slice(1, 5), sheen(c, 0.53), r * 0.07, 0.6);
    }
  });
};
export default {
  label: 'Short curls',
  behind(g, c) {
    curlPuffs(g, dark(c, 0.25), [[-46, 24, 17], [-34, 38, 15], [-16, 38, 14], [38, 10, 12], [40, 26, 11], [32, 38, 9]], 5);
  },
  front(g, c, S) {
    curlPuffs(g, c, p('-50,12 -54,-8 -52,-29 -40,-47 -20,-60 4,-65 25,-57 40,-41 45,-20 -38,-14 -36,4 -26,-34 -4,-46 18,-44 34,-32 -21,-16 -8,-26 9,-30 24,-28').map(([x, y], i) => underHat(S.hat, [x, y, i < 9 ? 15 : i < 15 ? 14 : 9])), 1);
  },
  back(g, c, S) {
    g.fill(ellipse(-4, S.hat ? 6 : -8, 42, S.hat ? 32 : 46), dark(c, 0.3));
    curlPuffs(g, c, p('42,-14 41,-37 26,-54 3,-63 -21,-58 -42,-44 -53,-23 -54,0 -48,22 -31,37 -8,42 15,37 34,22 42,4 -28,-30 2,-36 24,-22 -34,2 -8,-6 18,6 -14,20 -30,-10').map(([x, y], i) => underHat(S.hat, [x, y, i < 14 ? 15 : 17])), 3);
  },
  straight: {
    front(g, c, S) {
      const half = p('-46,20 -53,2 -53,-20 -43,-42 -25,-58 -38,-12 -36,6 -31,-32 -12,-47 -27,-21 -14,-30');
      const list = half.flatMap(([x, y], i) => {
        const [a, b, r] = underHat(S.hat, [x, y, i < 5 ? 15 : i < 9 ? 14 : 9]);
        return [[a, b, r], [-a, b + 1, r]];
      });
      list.sort((a, b) => b[2] - a[2]);
      const top = [underHat(S.hat, [0, -64, 15]), underHat(S.hat, [0, -33, 9])];
      curlPuffs(g, c, [top[0], ...list, top[1]], 1);
    },
  },
};
