import { buckle, GOLD, stitch } from '../../cloth.js';
import { INK, light, mix, p } from '../../draw.js';
import { bark, C, lineOf, rings } from '../../gear.js';

export const strapOf = (g, q, c, w = 7) => {
  lineOf(g, q, mix(c, INK, 0.75), w + 1.8);
  lineOf(g, q, c, w);
  for (const d of [-w * 0.32, w * 0.32]) stitch(g, q.map(([x, y]) => [x + d, y]), light(c, 0.5), 0.8);
};
export const logs = (g, load, x, y) => {
  const all = [[-20, -16, -0.12, 1], [14, -22, 0.16, 1], [-2, -30, 0.02, 2], [27, -10, 0.34, 3], [-32, -8, -0.36, 3]];
  all.filter((l) => l[3] <= load).reverse().forEach(([lx, ly, rot], i) => g.at(x + lx, y + ly, rot, 1, 1, () => {
    g.paint(C(p('-8,-14! 8,-14! 9,10 8,34! -8,34! -9,10')), '#7c5134', { shade: [4, 1], inside: () => bark(g, -8, -14, 16, 40, i * 20, 12, true) });
    rings(g, 0, -14, 8, 5);
  }),
    );
};
export function packStraps(g, c) {
  strapOf(g, p('-24,-186 -35,-140 -38,-92 -35,-62'), c[1], 8);
  strapOf(g, p('21,-186 34,-150 39,-108 35,-72'), c[1], 7.4);
  for (const [x, y] of [[-37, -112], [38, -118]]) buckle(g, x, y, 13, 11, c[2] ?? GOLD);
}
