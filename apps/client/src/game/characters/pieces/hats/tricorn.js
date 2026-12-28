import { along, button, folds, worn } from '../../cloth.js';
import { dark, ellipse, INK, light, mix, p, sheen } from '../../draw.js';
import { across, mirror } from '../../sides.js';
import { C, feather, lineOf } from './shared.js';
export default {
  label: 'Pirate tricorn',
  cut: [-31, -38],
  colors: [['#33283a', '#d5a044', '#b0303c'], ['#5a3a28', '#d8c8a0', '#3f6f92'], ['#2c3a5a', '#c9ccd4', '#e6ddd0'], ['#7a2a30', '#e0b858', '#2c2830'], ['#3c4a3c', '#c8a050', '#8a5a34'], ['#8a7a64', '#4a3428', '#7a2434'], ['#1b191f', '#b4bcc8', '#5a2236'], ['#1f1a1a', '#c08a40', '#26242a']],
  draw(g, c, f, wind, straight) {
    const felt = (q, extra) => g.paint(C(q), c[0], {
      shade: [5, 6],
      inside: () => {
        worn(g, c[0], -80, -92, 156, 66, 8, 26);
        extra?.();
      },
    });
    felt(p('-38,-44! -40,-66 -26,-84 0,-89 24,-82 36,-64 36,-44!'), () => g.soft(-14, -76, 16, 8, sheen(c[0], 0.6), 0.5));
    const braid = (q) => {
      lineOf(g, q, mix(c[1], INK, 0.7), 5);
      lineOf(g, q, c[1], 3.6);
      along(q, 3.4, (x, y, a) => g.at(x, y, a, 1, 1, () => g.taper([[-1.5, 1.6], [1.5, -1.6]], dark(c[1], 0.5), 0.9)));
    };
    if (f) {
      const left = straight ? '-80,-52! -61,-40 -38,-31 -14,-30 0,-38! 0,-64 -18,-69 -42,-66 -66,-61' : '-82,-52! -62,-40 -38,-28 -8,-27 18,-37! 14,-62 -8,-69 -40,-66 -66,-62';
      const edge = '-80,-53 -66,-61 -42,-66 -18,-69 0,-65';
      feather(g, -40, -56, -2.7 + wind * 0.2, 62, light(c[2], 0.1));
      feather(g, -38, -54, -2.36 + wind * 0.2, 48, c[2]);
      felt(p(left), () => folds(g, c[0], [p('-74,-54 -44,-46 -12,-44'), p('10,-44 0,-54 -20,-60')], 3));
      braid(p(straight ? edge : '-82,-53 -66,-62 -40,-66 -8,-69 14,-63'));
      felt(straight ? mirror(p(left)) : p('18,-37! 40,-31 60,-38 78,-54! 62,-64 38,-68 14,-62'), () => folds(g, c[0], [p('72,-54 50,-48 26,-44')], 3));
      braid(straight ? mirror(p(edge)) : p('14,-63 38,-68 62,-64 78,-55'));
      lineOf(g, straight ? across('-78,-50 -61,-39.4 -38,-30.4 -14,-29.4 0,-37') : p('-80,-50 -62,-39 -38,-27.6 -8,-26.6 18,-36.4 40,-30.6 60,-37.4 76,-52'), light(c[0], 0.35), 1.2, 0.8);
      for (let i = 0; i < 10; i++) {
        const a = i * 0.628;
        g.paint(ellipse(-30 + Math.cos(a) * 6, -50 + Math.sin(a) * 6, 4.4, 2.8, a), c[2], { w: 0.4, shade: [1, 1] });
      }
      button(g, -30, -50, c[1], 4);
    } else {
      felt(p('-78,-56! -58,-38 -26,-24 6,-23 38,-32 78,-56! 50,-68 10,-73 -30,-71'), () => folds(g, c[0], [p('-70,-58 -36,-46 0,-42'), p('70,-58 40,-48 8,-44')], 3));
      braid(p('-78,-57 -30,-71 10,-73 50,-68 78,-57'));
      feather(g, 40, -58, -0.62 - wind * 0.2, 58, light(c[2], 0.1));
    }
  },
};
