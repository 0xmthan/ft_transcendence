import { curve, mix } from '../../draw.js';
import { limbWidth, onLeg, trousers, wrinkle } from './shared.js';
export default {
  label: 'Striped breeches',
  tight: true,
  colors: [['#8a6a42', '#5a4030'], ['#4a5878', '#d9d4c4'], ['#7a3038', '#e0c8a0'], ['#4a6048', '#c9c08c'], ['#6a5a78', '#c8bcd4'], ['#d0c4ac', '#7a4a3c'], ['#2a2630', '#5a2a34'], ['#1e222c', '#54606f']],
  ...trousers(1, 1.8, (g, r, l, c) => {
    for (const f of [-0.92, -0.5, -0.08, 0.34, 0.76]) {
      const q = [];
      for (let t = -0.5; t < 1.8; t += 0.2) q.push(onLeg(r, l, t, limbWidth(r, t) * f));
      g.line(curve(q, false), c[1], 4);
      g.line(curve(q.map(([x, y]) => [x + 3.4, y]), false), mix(c[0], c[1], 0.6), 0.9, 0.8);
    }
    wrinkle(g, r, l, c[0], [0.34, 0.74, 0.9, 1.04, 1.2]);
  }),
};
