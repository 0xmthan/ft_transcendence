import { along, fur } from '../../cloth.js';
import { dark, INK, mix, p } from '../../draw.js';
import { across } from '../../sides.js';
import { lineOf } from './shared.js';
export default {
  label: 'Earmuffs',
  colors: [['#d8573f', '#f4e6d0'], ['#4f86a8', '#eef2f2'], ['#f0e8da', '#8a6a50'], ['#7a5a94', '#e4d4ec'], ['#5a7a50', '#e8e0c0'], ['#d99a3a', '#5a3a2c'], ['#2c2a33', '#8a8a96'], ['#5a1f2c', '#d5a044']],
  draw(g, c, f, wind, straight) {
    const arc = straight ? across('-41,-4 -40,-42 -24,-64 0,-71') : f ? p('-30,0 -36,-44 -10,-69 22,-65 39,-36') : p('24,0 27,-44 2,-70 -27,-63 -43,-20');
    lineOf(g, arc, mix(c[1], INK, 0.75), 7.6);
    lineOf(g, arc, c[1], 6);
    along(arc, 5, (x, y, a) => g.at(x, y, a, 1, 1, () => g.taper([[-2, -3], [0, 0], [-2, 3]], dark(c[1], 0.45), 1.2, 0.8)));
    const puff = (x, y, r) => {
      fur(g, [[x, y - r * 0.55], [x - 1, y], [x, y + r * 0.55]], r * 0.95, c[0], r);
    };
    if (straight) for (const s of [-1, 1]) puff(s * 41, 4, 14);
    else puff(f ? -29 : 24, 5, 16);
    if (!f && !straight) puff(-44, 2, 11);
  },
};
