import { buckle, folds, stitch, worn } from '../../cloth.js';
import { dark, INK, light, mix, p, sheen } from '../../draw.js';
import { across, whole } from '../../sides.js';
import { C, feather, lineOf } from './shared.js';
export default {
  label: 'Dark wide-brim hat',
  cut: [-31, -39],
  colors: [['#211f26', '#5a2236', '#b4bcc8'], ['#2c221e', '#8a5a34', '#d5a044'], ['#1f2b33', '#54606f', '#b4bcc8'], ['#3a1a24', '#1f1a20', '#d5a044'], ['#2c3a2e', '#a8783c', '#c08a40'], ['#7a6a58', '#33262a', '#c08a40']],
  draw(g, c, f, wind, straight) {
    const brim = straight ? whole(f ? '0,-25 -36,-26 -64,-33 -84,-46 -80,-52 -50,-50 0,-48' : '0,-19 -40,-23 -68,-34 -85,-47 -72,-54 -40,-50 0,-48') : f ? p('-84,-28 -72,-20 -40,-20 -6,-24 30,-30 62,-42 82,-56 74,-62 44,-55 0,-48 -50,-42 -78,-38') : p('-84,-52 -74,-42 -40,-27 0,-19 40,-21 76,-30 84,-38 66,-44 20,-46 -30,-52 -70,-60');
    if (f) feather(g, -34, -50, -2.8 + wind * 0.2, 60, c[1]);
    g.paint(C(brim), c[0], {
      shade: [2, 7],
      inside: () => {
        worn(g, c[0], -86, -64, 172, 46, 5, 26);
        const rim = straight ? across(f ? '-80,-47 -62,-36.4 -36,-29.4 0,-28.4' : '-81,-48 -66,-37.4 -40,-26.6 0,-22.6') : f ? p('-80,-26 -40,-23 -6,-27 30,-33.4 62,-45.6 79,-57') : p('-80,-48 -40,-30.6 0,-22.6 40,-24.4 80,-35');
        stitch(g, rim, light(c[0], 0.4));
        g.soft(0, -40, 50, 10, dark(c[0], 0.7), 0.7, straight ? 0 : f ? -0.16 : 0.1);
      },
    });
    g.at(0, 0, straight ? 0 : f ? -0.13 : 0.1, 1, 1, () => {
      const cx = straight ? 0 : f ? 3 : -3;
      g.paint(C(p('-41,-38! -42,-60 -34,-80 -10,-84 16,-83 34,-78 41,-60 41,-38! 0,-31').map(([x, y, s]) => [x + cx, y, s])), c[0], {
        shade: [9, 6],
        inside: () => {
          worn(g, c[0], -40, -84, 84, 46, 18, 18);
          g.soft(-16, -70, 14, 11, sheen(c[0], 0.7), 0.5);
          folds(g, c[0], [p('-24,-83 -10,-76 10,-78'), p('30,-80 18,-73 4,-74')], 3);
        },
      });
      const band = p('-42,-45 -20,-39 6,-37.6 28,-40 41.6,-45').map(([x, y]) => [x + cx, y]);
      lineOf(g, band, mix(c[1], INK, 0.7), 11);
      lineOf(g, band, c[1], 9);
      lineOf(g, band.map(([x, y]) => [x, y - 3]), light(c[1], 0.4), 0.8, 0.7);
      if (f) buckle(g, straight ? 0 : 18, straight ? -38 : -41, 12, 12, c[2]);
    });
  },
};
