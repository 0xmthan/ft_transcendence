import { button, GOLD } from '../../cloth.js';
import { curve, lerp } from '../../draw.js';
import { strap } from '../../legs.js';
import { seat, shortsLeg, shortsSeams, shortsWidth } from './shared.js';
export default {
  label: 'Shorts and thigh strap',
  colors: [['#2b2a33', '#6a3a28'], ['#6a4a34', '#2c2422'], ['#3a4b5c', '#7a4a2c'], ['#5a2430', '#26222a'], ['#4d5a40', '#5b3a28'], ['#d8ccb4', '#6a4030']],
  leg(g, r, l, c, near) {
    shortsLeg(g, r, l, c);
    if (l.part === 'shin') return;
    if (near) {
      strap(g, r, l, 0.6, c[1], lerp(r.b.thigh, r.b.knee, 0.56) + 1.6);
      const [x, y] = l.limb.off(0.62, 13);
      g.paint(curve([[x - 7, y - 4, 1], [x + 7, y - 4, 1], [x + 7, y + 11], [x, y + 14], [x - 7, y + 11]]), c[1], { w: 0.6, shade: [2, 2] });
      button(g, x, y + 3, GOLD, 1.9);
    }
  },
  hips(g, r, c) {
    seat(g, r, c[0], 2, shortsWidth(r), [0.18, 0.28, 0.36], (l) => shortsSeams(g, r, l, c));
  },
};
