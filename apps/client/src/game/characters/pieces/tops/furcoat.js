import { brooch, button, folds, fur, rope, seam, stitch, trim } from '../../cloth.js';
import { dark, ellipse, p } from '../../draw.js';
import { band, creases, hang, hem, mid, skirtFolds, skirtPath, trunk } from '../../fit.js';
import { form, openSkirt, sleeve, up } from '../../sew.js';
export default {
  label: 'Fur collar coat',
  colors: [['#5a3546', '#e8dccb', '#c9a25a'], ['#2f4a63', '#eef0f2', '#c9ccd4'], ['#6a4a30', '#d8b98c', '#c98f3c'], ['#35503f', '#cbbfa8', '#cfa24c'], ['#8a3232', '#f2e9dc', '#dcb45c'], ['#33313c', '#9a92a0', '#b9bec8'], ['#1f1d26', '#3a3642', '#a98a4a'], ['#2c1a22', '#54424a', '#b4bcc8']],
  long: true,
  arm(g, r, a, c) {
    const { b } = r;
    sleeve(g, r, a, c[0], 1.72, [[0, b.arm + 6], [1, b.elbow + 7], [1.72, b.wrist + 9]], {
      inside: () => {
        creases(g, a, c[0], [0.36, 0.62, 0.84, 0.98, 1.2, 1.4], b.elbow + 7);
        trim(g, [a.limb.off(1.44, -24), a.limb.off(1.49, 0), a.limb.off(1.44, 24)], 7, dark(c[0], 0.35), c[2], 'vine');
      },
    });
    fur(g, [a.limb.off(1.68, b.wrist + 9), a.limb.point(1.76), a.limb.off(1.68, -b.wrist - 9)], 10, c[1]);
  },
  skirt(g, r, c) {
    const k = hang(r, 1.14, 14, { waist: -50 });
    const line = () => trim(g, up(hem(k), 22), 8, dark(c[0], 0.35), c[2], 'vine');
    if (r.view === 'front') openSkirt(g, r, k, c[0], null, {
      wide: 13,
      n: 8,
      inside: line,
      deco: ({ l, lowL, lowR }) => {
        fur(g, lowR, 9.5, c[1], 2);
        fur(g, lowL, 9.5, c[1]);
        fur(g, l, 7.4, c[1], 4);
      },
    });
    else {
      g.paint(skirtPath(k, 3), c[0], {
        shade: [10, 4],
        inside: () => {
          skirtFolds(g, k, c[0], 8, 0.3);
          line();
        },
      });
      fur(g, hem(k), 9.5, c[1]);
    }
  },
  body(g, r, c) {
    const front = r.view === 'front';
    const M = (y) => mid(r, y);
    g.paint(trunk(r, -186, -34, 4, [[M(-170), -172]], [[M(-40), -26]]), c[0], {
      shade: [9, 5],
      inside: () => {
        form(g, r, c[0]);
        for (const x of front ? [-24, 30] : [-22, 0, 22]) seam(g, c[0], [[x * 1.3, -140], [x * 0.86, -72], [x * 1.25, -30]]);
        folds(g, c[0], front ? [p('-38,-104 -26,-96 -16,-98'), p('-34,-84 -22,-76'), p('38,-104 28,-96')] : [p('-36,-104 -24,-92'), p('36,-104 24,-92'), p('-32,-84 -22,-76'), p('32,-84 22,-76')], 2.4);
        if (front) seam(g, c[0], [[M(-150) + 2, -150], [M(-90), -90], [M(-30), -26]], { stitches: false, w: 1.6 });
        if (front) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
          const y = -102 + i * 27;
          const x = M(y) + s * 20;
          g.taper([[x, y + 9], [x + s * 3, y], [x, y - 9]], c[2], 1.1, 0.8);
          for (const d of [-5, 0, 5]) g.fill(ellipse(x + s * (d % 2 ? 4 : -2), y + d, 2.3, 1.1, s * 0.6), c[2], 0.8);
        }
      },
    });
    if (front) for (const y of [-116, -97, -78, -54]) {
      const m = M(y);
      rope(g, [[m - 14, y], [m, y + 4], [m + 11, y]], 2.8, c[2]);
      button(g, m - 14, y, c[2], 3.5);
      button(g, m + 11, y, c[2], 3.1);
    }
    g.paint(band(r, -70, 8, 5, 6), dark(c[0], 0.42), { w: 0.6, inside: () => stitch(g, [[-44, -66], [0, -60], [44, -66]], c[2]) });
  },
  collar(g, r, c) {
    const w = r.sex === 'male' ? 1.2 : 1;
    const m = mid(r, -150);
    if (r.view === 'front') {
      fur(g, [[14 * w, -200], [31 * w, -191], [35 * w, -170], [m + 14, -146], [m + 5, -130]], 13, c[1], 1);
      fur(g, [[-13 * w, -201], [-30 * w, -192], [-33 * w, -172], [-14, -148], [m - 3, -128]], 14, c[1], 5);
      brooch(g, m, -134, 7, c[2], '#4a7a9a');
    } else {
      fur(g, [[-36 * w, -168], [-20 * w, -158], [2, -155], [22 * w, -158], [37 * w, -168]], 14, c[1], 7);
      fur(g, [[-32 * w, -186], [-14, -178], [4, -177], [32 * w, -187]], 15, c[1], 3);
    }
  },
};
