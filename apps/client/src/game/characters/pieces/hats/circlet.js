import { gemstone } from '../../cloth.js';
import { dark, INK, mix, p, sheen } from '../../draw.js';
import { across } from '../../sides.js';
import { C, lineOf } from './shared.js';
export default {
  label: 'Silver circlet',
  colors: [['#b4bcc8', '#5a7ab8'], ['#d5a044', '#b0303c'], ['#b4bcc8', '#2f8f86'], ['#8a5a34', '#d5a044'], ['#d5a044', '#8a4aa8'], ['#3a3840', '#8fb4c8']],
  draw(g, c, f, wind, straight) {
    const at = straight ? 0 : 17;
    const line = straight ? across(f ? '-44,-18 -32,-27 -14,-31 0,-30' : '-46,-22 -24,-15 0,-13') : f ? p('-46,-14 -34,-26 -12,-32 17,-30 34,-29 43,-20') : p('-46,-20 -20,-12 8,-13 42,-26');
    lineOf(g, line, mix(c[0], INK, 0.75), 4);
    lineOf(g, line, dark(c[0], 0.15), 2.9);
    lineOf(g, line.map(([x, y]) => [x, y - 0.7]), sheen(c[0], 0.6), 1);
    if (!f) return;
    for (const s of [-1, 1]) {
      g.taper([[at, -30], [at + s * 8, -36], [at + s * 17, -32], [at + s * 12, -28]], c[0], 1.7);
      g.taper([[at, -29], [at + s * 6, -25], [at + s * 10, -28]], c[0], 1.4);
    }
    g.paint(C(p('0,-39! 5,-31 0,-21! -5,-31').map(([x, y, k]) => [x + at, y, k])), c[0], { w: 0.5, shade: [1.4, 1.8], rim: 0.8 });
    gemstone(g, at, -30.4, 3.2, c[1]);
    gemstone(g, at, -18.6, 1.7, c[1]);
    for (const [x, y] of [[-16, -31], [-32, -26], [straight ? 32 : 36, straight ? -26 : -27], ...(straight ? [[16, -31]] : [])]) gemstone(g, x, y, 1.7, c[1]);
  },
};
