import { along, buckle, stud } from '../../cloth.js';
import { curve, dark, ellipse, INK, light, mix, sheen } from '../../draw.js';
import { edges, mid } from '../../fit.js';
import { beltBand, pouch } from './shared.js';
export default {
  label: 'Double hip belt',
  colors: [['#3a2620', '#d5a044'], ['#1f1b1f', '#b4bcc8'], ['#6a4630', '#c9a25a'], ['#4a2028', '#d5a044'], ['#3c4438', '#b98a4a'], ['#2c3444', '#b4bcc8']],
  draw(g, r, c) {
    const f = r.view === 'front';
    const e = edges(r);
    const m = mid(r, -30);
    beltBand(g, r, -56, 11, c[0], 4);
    if (f) buckle(g, mid(r, -48), -45, 13, 15, c[1]);
    const q = f ? [[e.L(-34) - 5, -34], [-18, -14], [m, -14], [e.R(-24) + 5, -28]] : [[e.L(-24) - 5, -28], [0, -16], [e.R(-34) + 5, -36]];
    g.line(curve(q, false), mix(c[0], INK, 0.75), 13);
    g.line(curve(q, false), c[0], 11);
    g.line(curve(q.map(([x, y]) => [x, y - 4]), false), light(c[0], 0.35), 1.2, 0.6);
    along(q, 8, (x, y) => stud(g, x, y, c[1], 1.9));
    if (f) {
      buckle(g, m - 3, -14, 14, 16, c[1]);
      pouch(g, -32, -22, c[0], c[1], 0.8);
      const ch = [[m + 4, -12], [m + 14, -4], [e.R(-20) + 1, -24]];
      g.line(curve(ch, false), c[1], 1);
      along(ch, 5, (x, y) => {
        g.fill(ellipse(x, y + 2.8, 2.3), dark(c[1], 0.45));
        g.fill(ellipse(x - 0.4, y + 2.4, 1.8), sheen(c[1], 0.2));
      });
    } else pouch(g, 22, -30, c[0], c[1], 0.8);
  },
};
