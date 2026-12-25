import { folds, stitch } from '../../cloth.js';
import { dark } from '../../draw.js';
import { sleeve } from '../../sew.js';
import { tee } from './shared.js';
export default {
  label: 'Plain T-shirt',
  hang: 6,
  elbow: 'bare',
  loose: true,
  colors: [['#e9e6df', '#d4cfc4'], ['#26262c', '#1b1b20'], ['#8f959e', '#7b818a'], ['#a83a3a', '#8a2c2e'], ['#33496a', '#283a56'], ['#5c6a48', '#4a563a'], ['#d29a3c', '#b57f2a'], ['#8a7aa6', '#72638e']],
  arm(g, r, a, c) {
    const k = r.b.arm;
    const side = (outer, inner) => (a.out > 0 ? [outer, inner] : [inner, outer]);
    sleeve(g, r, a, c[0], 0.66, r.even ? [[0, k + 7, k + 7], [0.3, ...side(k + 7.5, k + 3.5)], [0.66, ...side(k + 8, k + 3)]] : [[0, k + 7], [0.3, k + 9], [0.66, k + 10.4]], {
      join: 6,
      wide: r.even ? 3 : 6,
      end: 0.22,
      inside: () => {
        stitch(g, [a.limb.off(0.6, -k - 13), a.limb.off(0.63, 0), a.limb.off(0.6, k + 13)], dark(c[0], 0.42), 0.9);
        folds(g, c[0], [[a.limb.off(0.2, k), a.limb.off(0.34, k * 0.3), a.limb.off(0.42, -k * 0.2)]], 2.4);
      },
    });
  },
  body(g, r, c) {
    tee(g, r, c[0], c[1]);
  },
};
