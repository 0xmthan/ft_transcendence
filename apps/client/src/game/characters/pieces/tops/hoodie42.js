import { mid } from '../../fit.js';
import { backPrint, chestPrint } from './print42.js';
import { hoodieBody } from './shared.js';
import hoodie from './hoodie.js';
export default {
  ...hoodie,
  label: '42 Türkiye hoodie',
  print: true,
  colors: [['#1f1f24']],
  body(g, r, c) {
    hoodieBody(g, r, c, () => {
      if (r.view === 'front') {
        const w = r.even ? 32 : r.flip ? 27 : 29;
        const x = r.even ? 5 : 2;
        chestPrint(g, mid(r, -112) + (r.flip ? (r.even ? -x - w : r.sex === 'female' ? -23 : -29) : x), -130, w, r.flip);
      } else {
        const fem = r.sex === 'female';
        const aside = (r.even ? -10.5 : 0.5) + (fem ? 3 : 0);
        backPrint(g, mid(r, -82) - aside, -82, fem ? 0.61 : 0.71, r.even ? 1 : 0.83, r.flip);
      }
    });
  },
};
