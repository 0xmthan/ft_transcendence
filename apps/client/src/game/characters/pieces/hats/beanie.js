import { along, folds, knit } from '../../cloth.js';
import { dark, ellipse, light, p, rnd } from '../../draw.js';
import { whole } from '../../sides.js';
import { C, lineOf } from './shared.js';
export default {
  label: 'Knitted beanie',
  cut: [-44, -44],
  colors: [['#b8463a', '#f0e4d0'], ['#3f6f92', '#e4eef2'], ['#5a7a4c', '#ecefcf'], ['#d0953a', '#6a3a28'], ['#6e4e86', '#e6d6ee'], ['#d8ccb6', '#8a5a48'], ['#26252c', '#7a7a88'], ['#4a1824', '#c08a8a']],
  draw(g, c, f, wind, straight) {
    const w = wind * 8;
    g.paint(C(f ? p('-47,-26! -49,-50 -34,-72 -6,-82 24,-74 42,-52 44,-34! 0,-30') : p('-46,-24! -49,-48 -34,-72 -4,-82 24,-74 42,-50 43,-26! 0,-18')), c[0], {
      shade: [9, 7],
      inside: () => {
        knit(g, c[0], -54, -88, 104, 74, 6);
        for (const [y, col, h] of [[-52, c[1], 2.4], [-59, c[1], 5], [-66, c[1], 2.4]]) lineOf(g, [[-52, y + 8], [-20, y - 3], [16, y - 4], [48, y + 6]], col, h, 0.95);
        along([[-52, -51], [-20, -62], [16, -63], [48, -53]], 6, (x, y) => g.fill(C([[x - 2, y, 1], [x, y - 2, 1], [x + 2, y, 1], [x, y + 2, 1]]), c[0]));
        folds(g, c[0], [p('-38,-66 -24,-60 -10,-64'), p('36,-62 26,-54 16,-56')], 3);
      },
    });
    const brim = straight ? whole(f ? '0,-51 -22,-50 -40,-42 -49,-29 -48,-18! -36,-27 -20,-33 0,-35' : '0,-27 -24,-29 -49,-36 -49,-17! -36,-11 -18,-8 0,-7') : f ? p('-50,-15! -52,-32 -34,-43 -8,-50 20,-49 46,-37 47,-23! 20,-34 -6,-35 -30,-27') : p('-49,-16! -51,-32 -22,-26 10,-27 45,-38 45,-22! 18,-10 -12,-8 -34,-11');
    g.paint(C(brim), light(c[0], 0.07), {
      shade: [4, 5],
      inside: () => {
        for (let i = 0; i < 26; i++) {
          const x = -52 + i * 4;
          g.taper([[x, -60], [x + (f ? -1 : 1), -30], [x, 0]], dark(c[0], 0.55), 1.5, 0.75);
        }
      },
    });
    const [px, py] = [(straight ? 0 : f ? -6 : -4) + w, -90];
    g.paint(ellipse(px, py, 13), c[1], {
      w: 0.6,
      shade: [4, 5],
      inside: () => {
        for (let i = 0; i < 60; i++) {
          const a = rnd(i) * 6.283;
          const d = Math.sqrt(rnd(i + 90)) * 13;
          g.taper([[px + Math.cos(a) * d * 0.4, py + Math.sin(a) * d * 0.4], [px + Math.cos(a + 0.2) * d * 0.8, py + Math.sin(a + 0.2) * d * 0.8], [px + Math.cos(a) * (d + 2), py + Math.sin(a) * (d + 2)]], [dark(c[1], 0.4), light(c[1], 0.5), c[0]][i % 3], 1.3, 0.75);
        }
      },
    });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.283;
      g.taper([[px + Math.cos(a) * 11, py + Math.sin(a) * 11], [px + Math.cos(a) * 14, py + Math.sin(a) * 14], [px + Math.cos(a + 0.12) * 16, py + Math.sin(a + 0.12) * 16]], dark(c[1], 0.15), 2);
    }
  },
};
