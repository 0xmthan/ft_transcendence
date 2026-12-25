import { curve, dark } from '../../draw.js';
import { tubeOn } from './shared.js';
export default {
  label: 'Knitted mittens',
  colors: [['#a83e38', '#f0e2c8'], ['#5c86ac', '#f0f4f6'], ['#5a7a4c', '#ecefcf'], ['#d08f38', '#6a3a28'], ['#6e4e86', '#e6d6ee'], ['#d8ccb6', '#8a5a48'], ['#2a2932', '#8a8a96'], ['#3a1c24', '#c08a8a']],
  arm(g, r, a, c) {
    const L = a.limb;
    const w = r.b.wrist + 6;
    tubeOn(g, a, c[0], 1.74, 2.05, w, w - 1, () => {
      for (let i = -4; i < 5; i++) g.line(curve([L.off(1.72, i * 3.4), L.off(2.08, i * 3.2)], false), dark(c[0], 0.5), 1.2, 0.8);
      g.line(L.ring(1.8, w), c[1], 2.4);
    });
  },
};
