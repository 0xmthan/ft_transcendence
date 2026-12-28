import { button, fur, seam, worn } from '../../cloth.js';
import { dark, ellipse, INK, light, mix, p, sheen } from '../../draw.js';
import { across } from '../../sides.js';
import { C, lineOf } from './shared.js';
export default {
  label: 'Fur trapper hat',
  cut: [-38, -46],
  colors: [['#6a4630', '#e6d8c0', '#c9a25a'], ['#3b526b', '#f0f0f2', '#b98a3c'], ['#5a2c30', '#e8dcc8', '#d8b054'], ['#3f4d3c', '#c8b490', '#c08a40'], ['#4a4454', '#b4acb8', '#b4bcc8'], ['#8a6a48', '#5a4030', '#d8b054'], ['#232228', '#4c4854', '#b4bcc8'], ['#2d1f1a', '#7a5a42', '#c08a40']],
  behind(g, c, f, wind, straight) {
    if (f && !straight) this.flap(g, c, 39, -28, 1, 46, wind);
  },
  flap(g, c, x, y, dir, h, wind) {
    const w = wind * 10;
    lineOf(g, [[x + w * 0.6, y + h], [x + w + 1, y + h + 14], [x + w * 1.6 - 2, y + h + 29]], mix(c[0], INK, 0.7), 2.8);
    lineOf(g, [[x + w * 0.6, y + h], [x + w + 1, y + h + 14], [x + w * 1.6 - 2, y + h + 29]], light(c[0], 0.25), 1.6);
    fur(g, [[x + w * 1.6 - 2, y + h + 27], [x + w * 1.7 - 2, y + h + 34]], 4.4, c[1], 6);
    fur(g, [[x, y], [x + w * 0.3 + dir, y + h * 0.5], [x + w * 0.6, y + h]], 13.5, c[1], x + 60);
  },
  draw(g, c, f, wind, straight) {
    const mx = straight ? 0 : 12;
    if (f && straight) for (const s of [-1, 1]) this.flap(g, c, s * 39, -28, s, 48, wind);
    else if (f) this.flap(g, c, -29, -26, -1, 50, wind);
    else for (const [x, h] of [[-40, 44], [35, 42]]) this.flap(g, c, x, -22, 1, h, wind);
    g.paint(C(p('-46,-32! -48,-54 -34,-76 -8,-86 20,-81 39,-62 43,-38! 0,-30')), c[0], {
      shade: [9, 7],
      inside: () => {
        worn(g, c[0], -46, -84, 90, 50, 4, 24);
        for (const q of f ? (straight ? [p('-10,-85 -20,-66 -22,-40'), p('10,-85 20,-66 22,-40')] : [p('2,-86 12,-66 13,-40'), p('-14,-85 -26,-66 -29,-40')]) : [p('0,-86 -8,-64 -8,-36'), p('24,-80 26,-60 24,-38')]) seam(g, c[0], q);
        g.soft(-18, -70, 15, 9, sheen(c[0], 0.55), 0.5, -0.5);
      },
    });
    button(g, f ? 0 : -4, -85, c[2], 3.4);
    fur(g, straight && f ? across('-47,-27 -34,-39 -14,-46 0,-47') : f ? p('-49,-24 -36,-37 -10,-46 18,-46 45,-32') : p('-47,-32 -20,-22 10,-23 42,-36'), 14.5, c[1], 3);
    if (f) {
      g.fill(ellipse(mx + 1, -46, 9), '#120e18', 0.3);
      g.paint(ellipse(mx, -48, 8.6), c[2], { w: 0.5, shade: [2.4, 3], rim: 0.9 });
      lineOf(g, [[mx, -53.6], [mx, -42.4]], dark(c[2], 0.6), 1.2);
      for (const a of [0.6, 1.2, 2, 2.6, 3.7, 4.3, 5.1, 5.7]) g.taper([[mx + Math.cos(a) * 2, -48 + Math.sin(a) * 2], [mx + Math.cos(a) * 6.4, -48 + Math.sin(a) * 6.4]], dark(c[2], 0.6), 1);
    }
  },
};
