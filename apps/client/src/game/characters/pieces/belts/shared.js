import { button, stitch, worn } from '../../cloth.js';
import { curve, light } from '../../draw.js';
import { band } from '../../fit.js';

export const beltBand = (g, r, y, h, c, grow = 5) => {
  g.paint(band(r, y, h, grow), c, {
    shade: [5, 3],
    inside: () => {
      worn(g, c, -46, y, 92, h + 8, y, 12);
      for (const d of [2.6, h - 2.6]) stitch(g, [[-50, y + d], [0, y + d + 7], [50, y + d]], light(c, 0.5));
    },
  });
};
export const pouch = (g, x, y, c, metal, s = 1) => g.at(x, y, 0, s, s, () => {
  g.paint(curve([[-14, 0, 1], [14, 1, 1], [17, 24], [11, 36], [-11, 35], [-17, 23]]), light(c, 0.05), {
    shade: [5, 4],
    inside: () => {
      worn(g, c, -16, 4, 32, 32, 3, 9);
      stitch(g, [[-13, 6], [-14, 23], [-9, 32], [9, 33], [14, 24], [13, 6]], light(c, 0.55));
    },
  });
  g.paint(curve([[-15.5, -3, 1], [15.5, -2, 1], [15.5, 11], [0, 19], [-16, 10]]), c, { w: 0.8, shade: [3, 3], inside: () => stitch(g, [[-13, 8], [0, 15.6], [13, 9]], light(c, 0.55)) });
  button(g, 0, 13, metal, 3);
});
