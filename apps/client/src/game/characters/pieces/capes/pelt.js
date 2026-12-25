import { fur, rope } from '../../cloth.js';
import { curve, dark, lerp, light, rnd } from '../../draw.js';
import { hem, mid, skirtFolds, skirtPath } from '../../fit.js';
import { clothPart, drape, shoulders } from './shared.js';
export default {
  label: 'Wolf pelt mantle',
  colors: [['#6a6670', '#a8a4ac', '#6a4630'], ['#2a2830', '#4c4854', '#3a2620'], ['#7a5a40', '#b08c64', '#4a2c1c'], ['#dcd6cc', '#f4f0e8', '#6a4630'], ['#4a3630', '#7a5c4c', '#2c1f1a'], ['#8a5034', '#c08050', '#3a2420']],
  behind(g, r, c) {
    const k = drape(r, 0.7, 12);
    clothPart(g, skirtPath(k, 8, 7), dark(c[0], 0.3), () => skirtFolds(g, k, dark(c[0], 0.3), 7, 0.2));
    fur(g, hem(k), 11, dark(c[0], 0.2), 3);
  },
  back(g, r, c) {
    const k = drape(r, 0.74, 14);
    clothPart(g, skirtPath(k, 8, 7), c[0], () => {
      skirtFolds(g, k, c[0], 6, 0.2);
      for (let i = 0; i < 190; i++) {
        const [u, v] = [rnd(i), rnd(i + 500)];
        const [x, y] = [lerp(lerp(k.wl[0], k.l2[0], u), lerp(k.wr[0], k.r2[0], u), v), lerp(k.wl[1], k.low, u)];
        g.taper([[x, y], [x + (v - 0.5) * 5, y + 7], [x + (v - 0.5) * 13, y + 14]], [c[1], dark(c[0], 0.45), light(c[1], 0.2)][i % 3], 1.9, 0.6);
      }
    });
    fur(g, hem(k), 12, c[0], 3);
    r.inTorso(() => {
      const [a, b] = [shoulders(r, 0, -1), shoulders(r, 0, 1)];
      fur(g, [[a, -146], [-24, -152], [0, -150], [26, -152], [b, -146]], 17, c[0], 8);
      fur(g, [[a + 6, -172], [-18, -178], [2, -178], [20, -178], [b - 6, -172]], 17, c[1], 2);
    });
  },
  over(g, r, c) {
    const [a, b] = [shoulders(r, 0, -1), shoulders(r, 0, 1)];
    const m = mid(r, -140);
    fur(g, [[18, -200], [b - 10, -178], [b - 4, -150], [b - 14, -124]], 14, c[0], 6);
    fur(g, [[-16, -201], [a + 11, -180], [a + 2, -150], [a + 9, -112]], 17, c[0], 2);
    fur(g, [[14, -203], [28, -188], [30, -166], [m + 10, -140]], 11, c[1], 9);
    fur(g, [[-12, -204], [-29, -190], [-31, -166], [m - 14, -140]], 12, c[1], 4);
    for (const y of [-142, -128]) rope(g, [[m - 15, y], [m, y + 5], [m + 12, y]], 3, c[2]);
    for (const d of [-15, 12]) g.paint(curve([[m + d - 3, -146, 1], [m + d + 3, -146, 1], [m + d + 1, -136], [m + d - 1, -132, 1]]), '#efe6d2', { w: 0.5, shade: [1.4, 1.4] });
  },
};
