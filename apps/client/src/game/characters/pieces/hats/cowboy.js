import { along, folds, stitch, stud, worn } from '../../cloth.js';
import { dark, ellipse, INK, light, mix, p, sheen } from '../../draw.js';
import { C, feather, lineOf } from './shared.js';
export default {
  label: 'Cowboy hat',
  cut: [-32, -40],
  colors: [['#8a5a34', '#4a2a20', '#d5a044'], ['#2c2a30', '#a83c34', '#d5a044'], ['#c9ae80', '#6a4028', '#d5a044'], ['#5a4038', '#c8a050', '#b4bcc8'], ['#6d7480', '#2c3444', '#b4bcc8'], ['#7a3230', '#e0c080', '#d5a044'], ['#1c1a1e', '#3a3238', '#b4bcc8'], ['#2b1d18', '#8a5a34', '#c08a40']],
  draw(g, c, f, wind, straight) {
    const star0 = straight ? 0 : 19;
    g.at(0, 0, straight ? 0 : f ? 0.03 : -0.03, 1, 1, () => {
      const under = f ? p('-80,-41 -40,-34 20,-31 60,-38 80,-47 60,-33 24,-23 -22,-22 -62,-30') : p('-78,-49 -40,-38 20,-34 62,-41 82,-46 64,-34 30,-24 -20,-21 -62,-30');
      g.paint(C(f ? p('-90,-45 -84,-37 -60,-28.5 -20,-20 30,-20.6 66,-32 85,-45 88,-53 74,-53 40,-46 -30,-46 -74,-52') : p('-86,-53 -80,-43 -58,-28 -14,-18 34,-21.6 68,-33 86,-46 84,-55 66,-54 30,-48 -36,-48 -72,-58')), c[0], {
        shade: [2, 7],
        inside: () => {
          worn(g, c[0], -86, -56, 172, 36, 3, 26);
          g.taper(under, dark(c[0], 0.5), 6, 0.4);
          const rim = f ? p('-86,-42 -60,-31.5 -20,-23.4 30,-24 65,-35 84,-49') : p('-82,-48 -58,-32 -14,-21.6 34,-25 67,-37 82,-50');
          stitch(g, rim, light(c[0], 0.5), 1.1);
          lineOf(g, rim.map(([x, y]) => [x, y + 3]), light(c[0], 0.3), 1.2, 0.6);
        },
      });
      g.paint(C(f ? p('-44,-38! -46,-62 -39,-88 -27,-99 -12,-97 0,-91 14,-99 29,-97 38,-86 43,-62 42,-38! 0,-31') : p('-43,-40! -45,-64 -36,-90 -22,-99 -4,-93 10,-96 28,-98 40,-84 44,-62 43,-40! 0,-33')), c[0], {
        shade: [9, 6],
        inside: () => {
          worn(g, c[0], -44, -96, 88, 56, 12, 20);
          g.soft(-3, -86, 9, 20, dark(c[0], 0.6), 0.75);
          g.soft(-22, -80, 9, 16, sheen(c[0], 0.5), 0.45, 0.2);
          folds(g, c[0], [p('0,-93 -6,-80 -3,-62'), p('-26,-97 -20,-84 -24,-68'), p('29,-96 26,-84 31,-70')], 3.4);
          g.soft(0, -40, 48, 9, dark(c[0], 0.65), 0.6);
        },
      });
      const band = f ? p('-45.4,-49 -22,-42 6,-40 28,-43.6 43,-49') : p('-45,-51 -20,-44 6,-42 28,-45 44,-51');
      lineOf(g, band, mix(c[1], INK, 0.7), 12.4);
      lineOf(g, band, c[1], 10.4);
      along(band, 6.4, (x, y, a, i) => g.at(x, y, a, 1, 1, () => {
        for (const s of [-1, 1]) g.taper([[-4, s * 4], [0, s * 0.6], [4, -s * 3.6]], i % 2 ? light(c[1], 0.4) : dark(c[1], 0.5), 1.8, 0.85);
      }),
      );
      if (f) {
        feather(g, -27, -46, -2.25, 46, '#e6ddd0');
        feather(g, -25, -46, -2.6, 34, dark(c[1], 0.1));
        const star = [];
        for (let i = 0; i < 10; i++) {
          const a = -1.571 + (i * Math.PI) / 5;
          const R = i % 2 ? 4.2 : 9.4;
          star.push([star0 + Math.cos(a) * R, -43 + Math.sin(a) * R, 1]);
        }
        g.fill(C(star.map(([x, y, s]) => [x + 1.2, y + 1.6, s])), '#0e0a14', 0.4);
        g.paint(C(star), c[2], { w: 0.5, shade: [1.8, 2.4], rim: 0.9 });
        for (let i = 0; i < 5; i++) {
          const a = -1.571 + (i * 2 * Math.PI) / 5;
          lineOf(g, [[star0, -43], [star0 + Math.cos(a) * 7.4, -43 + Math.sin(a) * 7.4]], dark(c[2], 0.5), 0.6, 0.7);
          stud(g, star0 + Math.cos(a) * 9.4, -43 + Math.sin(a) * 9.4, c[2], 1.4);
        }
        g.fill(ellipse(star0, -43, 2), sheen(c[2], 0.4));
      } else feather(g, 34, -46, -1.05, 40, '#e6ddd0');
    });
  },
};
