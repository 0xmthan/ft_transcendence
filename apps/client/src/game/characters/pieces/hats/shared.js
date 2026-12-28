import { curve, dark, light, sample } from '../../draw.js';

export const C = curve;
export const lineOf = (g, q, c, w, a) => g.line(C(q, false), c, w, a);
export const feather = (g, x, y, rot, l, c, s = 1) => g.at(x, y, rot, s, 1, () => {
  const spine = [[0, 0], [l * 0.3, -l * 0.1], [l * 0.7, -l * 0.04], [l, l * 0.16]];
  const q = sample(spine, 16);
  const edge = (d) => q.map(([a, b], i) => {
    const t = i / 16;
    const w = Math.sin(Math.min(1, t * 1.25 + 0.08) * Math.PI * 0.86) * l * 0.135 * (i % 3 === 2 ? 0.86 : 1);
    return [a, b + d * w];
  });
  g.paint(C([...edge(-1), [...spine[3], 1], ...edge(1).reverse()]), c, {
    w: 0.6,
    shade: [2, 4],
    inside: () => q.forEach(([a, b], i) => {
      for (const d of [-1, 1]) g.taper([[a, b], [a + l * 0.05, b + d * l * 0.06], [a + l * 0.12, b + d * l * 0.14]], i % 2 ? dark(c, 0.45) : light(c, 0.35), 1, 0.6);
    }),
  });
  lineOf(g, spine, light(c, 0.6), 1.3);
});
