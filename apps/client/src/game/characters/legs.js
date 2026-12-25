import { buckle, GOLD, stitch } from './cloth.js';
import { light } from './draw.js';

export const strap = (g, r, l, t, c, w, metal = GOLD, h = 0.055) => {
  const at = l.limb;
  g.paint(at.tube(t, t + h, [[0, w], [2.2, w]], 0.4, -0.3), c, { w: 0.6, shade: [3, 2], inside: () => stitch(g, [at.off(t + h * 0.6, -w), at.off(t + h * 1.6, 0), at.off(t + h * 0.6, w)], light(c, 0.5), 0.8) });
  if (r.view === 'front') {
    const [x, y] = at.off(t + h * 0.95, -w * 0.18);
    const d = at.dir(t);
    buckle(g, x, y + 1.4, 9, h * 100 + 3.4, metal, Math.atan2(d[1], d[0]) - Math.PI / 2);
  }
};
export const cuffed = (g, l, c, t0, t1, w0, w1, inside) => g.paint(l.limb.tube(t0, t1, [[t0, w0], [t1, w1]], 0.32, 0.15), c, { shade: [6, 3], inside });
