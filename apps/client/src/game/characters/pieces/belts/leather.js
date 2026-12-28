import { buckle } from '../../cloth.js';
import { dark, ellipse } from '../../draw.js';
import { mid } from '../../fit.js';
import { beltBand, pouch } from './shared.js';
export default {
  label: 'Leather belt and pouch',
  colors: [['#6a4028', '#d8b054'], ['#2c2a34', '#b8bec8'], ['#8a5c34', '#c9a25a'], ['#4a3230', '#b87a3a'], ['#5a6048', '#d8c890'], ['#7a2e34', '#e0c070'], ['#1e1a1c', '#8a929c'], ['#2c1c18', '#c08a40']],
  draw(g, r, c) {
    const f = r.view === 'front';
    const m = mid(r, -40);
    beltBand(g, r, -46, 13, c[0]);
    if (f) {
      for (const d of [12, 18, 24]) g.fill(ellipse(m + d, -36 - (d - 12) * 0.2, 1), dark(c[0], 0.8));
      buckle(g, m, -34.6, 16, 18, c[1]);
    }
    pouch(g, f ? -29 : 20, -38, c[0], c[1]);
    if (f) {
      for (const d of [0, 3, 6]) g.line(ellipse(m + 27 + d * 0.3, -20 + d * 0.5, 6 - d * 0.3, 9), d % 2 ? '#a8906a' : '#cbb894', 1.9);
    }
  },
};
