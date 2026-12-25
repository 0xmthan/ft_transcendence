import { seat, shortsLeg, shortsSeams, shortsWidth } from './shared.js';
export default {
  label: 'Plain shorts',
  colors: [['#5b6068', '#3f434a'], ['#26262c', '#4a4a54'], ['#e0dcd2', '#a8a296'], ['#33496a', '#1f2f48'], ['#7a5a44', '#4a3428']],
  leg: shortsLeg,
  hips(g, r, c) {
    seat(g, r, c[0], 2, shortsWidth(r), [0.18, 0.28, 0.36], (l) => shortsSeams(g, r, l, c));
  },
};
