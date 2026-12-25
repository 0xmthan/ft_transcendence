import { seam, stitch, stud } from '../../cloth.js';
import { clamp, curve, lerp, light, p } from '../../draw.js';
import { toeCap } from '../../feet.js';
import { strap } from '../../legs.js';
import { foot, shaft } from './shared.js';
export default {
  label: 'Heavy work boots',
  top: 1.52,
  colors: [['#4a322a', '#a8763c', '#8a929c'], ['#2f2d34', '#6a4a3c', '#b0b6c0'], ['#6a4a30', '#3c2c28', '#c9a25a'], ['#4a5444', '#7a5a3c', '#9aa2a8'], ['#5a2c2c', '#c08a50', '#a8a8b0'], ['#7a7468', '#4a3a34', '#5a5e66'], ['#1f1d21', '#3a3034', '#8a929c'], ['#262a30', '#5a2a30', '#a9a08c']],
  draw(g, r, l, c) {
    const { limb: L } = l;
    foot(g, r, l, c[0], {
      wide: 0.04,
      sole: '#1c1719',
      ahead: {
        toe: 'wide',
        inside: (heel) => {
          if (heel) return seam(g, c[0], p('0,-10 0.4,12 0,34'));
          toeCap(g, c[2], 20);
          g.taper(p('-9,25 -4,23 3,23'), '#ffffff', 2, 0.7);
          for (const x of [-13, 13]) stud(g, x, 21.4, c[2], 1.4);
        },
      },
      inside: () => {
        if (r.view !== 'front') return;
        g.paint(curve([[30, 8, 1], [27, 20], [31, 36, 1], [50, 36, 1], [50, 10]]), c[2], { w: 0.6, shade: [4, 4] });
        g.taper([[33, 18], [38, 20], [41, 25]], '#ffffff', 2, 0.7);
        for (const y of [15, 28]) stud(g, 31.4, y, c[2], 1.5);
      },
    });
    shaft(g, r, l, c[0], 1.5, 5, () => stitch(g, [L.off(1.54, -26), L.off(1.58, 0), L.off(1.54, 26)], light(c[0], 0.5)));
    for (const t of [1.6, 1.74, 1.88]) strap(g, r, l, t, c[1], lerp(r.b.calf, r.b.ankle, clamp((t - 1.4) / 0.5, 0, 1)) + 6, c[2], 0.06);
  },
};
