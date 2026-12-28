import { fold } from '../../cloth.js';
import { sideSeam, trousers, wrinkle } from './shared.js';
export default {
  label: 'Loose trousers',
  colors: [['#2f3f58'], ['#6a5a44'], ['#3f4a3a'], ['#5a3a3a'], ['#8a8274'], ['#3a3644'], ['#1f2027'], ['#2c2220']],
  ...trousers(4, 1.86, (g, r, l, c) => {
    sideSeam(g, r, l, c[0], -0.45, 1.8);
    wrinkle(g, r, l, c[0], [0.3, 0.62, 0.82, 0.96, 1.1, 1.26, 1.42], 3);
    for (const f of [-0.5, 0.1]) fold(g, c[0], [l.limb.off(0.24, r.b.thigh * f), l.limb.off(0.46, r.b.thigh * (f + 0.1)), l.limb.off(0.78, r.b.knee * f)], 2.4);
  }),
};
