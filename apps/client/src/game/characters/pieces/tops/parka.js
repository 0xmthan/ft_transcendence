import { folds, fur, rope, seam, stitch, stud, trim } from '../../cloth.js';
import { curve, p } from '../../draw.js';
import { creases, hang, hem, mid, skirtFolds, skirtPath, trunk } from '../../fit.js';
import { form, sleeve, up } from '../../sew.js';
export default {
  label: 'Northern hunter parka',
  colors: [['#4a7288', '#c04a30', '#e6e0d4', '#f0ead8'], ['#7a5a3c', '#3f7a7c', '#e2d2b4', '#f0e2c0'], ['#8a3a30', '#e0b050', '#efe6d8', '#f6ead0'], ['#4d6648', '#d08a3c', '#ddd2b8', '#f0ecd4'], ['#584a70', '#8fc0d0', '#e6e2ea', '#f0ecf6'], ['#c0a070', '#8a3a34', '#f2ebdc', '#5a3426'], ['#25272f', '#7a2a30', '#4c4a54', '#c9c0b4'], ['#2c2420', '#a8783c', '#6a5a4a', '#e6d2a8']],
  long: true,
  arm(g, r, a, c) {
    const { b } = r;
    sleeve(g, r, a, c[0], 1.72, [[0, b.arm + 8], [1, b.elbow + 9], [1.72, b.wrist + 10]], {
      inside: () => {
        creases(g, a, c[0], [0.3, 0.56, 0.78, 0.96, 1.12], b.elbow + 9);
        for (const [t, h, k] of [[1.36, 9, 'diamond'], [0.22, 7, 'cross']]) trim(g, [a.limb.off(t, -28), a.limb.off(t + 0.06, 0), a.limb.off(t, 28)], h, c[1], c[3], k);
        stitch(g, [a.limb.off(1.26, -26), a.limb.off(1.32, 0), a.limb.off(1.26, 26)], c[3]);
      },
    });
    fur(g, [a.limb.off(1.68, b.wrist + 10), a.limb.point(1.76), a.limb.off(1.68, -b.wrist - 10)], 10, c[2], 1);
  },
  skirt(g, r, c) {
    const k = hang(r, 0.66, 10);
    g.paint(skirtPath(k, 2), c[0], {
      shade: [10, 4],
      inside: () => {
        skirtFolds(g, k, c[0], 7);
        trim(g, up(hem(k), 24), 15, c[1], c[3], 'diamond');
        for (const d of [35, 13]) stitch(g, up(hem(k), d), c[3], 1.2);
      },
    });
    fur(g, hem(k), 10.5, c[2]);
  },
  body(g, r, c) {
    const front = r.view === 'front';
    const M = (y) => mid(r, y);
    g.paint(trunk(r, -186, -26, 4, [[M(-170), -174]], [[M(-30), -18]]), c[0], {
      shade: [9, 5],
      inside: () => {
        form(g, r, c[0]);
        trim(g, [[-56, -146], [0, -138], [56, -146]], 14, c[1], c[3], 'diamond');
        for (const y of [-157, -128]) stitch(g, [[-56, y], [0, y + 8], [56, y]], c[3], 1.2);
        folds(g, c[0], front ? [p('-46,-104 -28,-94 -14,-96'), p('-40,-78 -24,-70'), p('44,-104 30,-94'), p('38,-76 26,-68')] : [p('-40,-104 -26,-92'), p('40,-104 26,-92'), p('-36,-78 -22,-70'), p('36,-78 22,-70')]);
        seam(g, c[0], front ? [[M(-160), -170], [M(-90), -90], [M(-30), -18]] : [[0, -128], [0, -20]], { w: 1.3 });
      },
    });
    if (front) for (const y of [-118, -92, -62]) {
      const m = M(y);
      rope(g, [[m - 19, y], [m - 8, y - 2], [m, y]], 2.6, '#cbb894');
      rope(g, [[m, y], [m + 8, y - 2], [m + 15, y]], 2.6, '#cbb894');
      g.paint(curve([[m - 10, y - 1.4], [m - 4, y - 4], [m + 5, y - 3.6], [m + 9, y - 0.4], [m + 4, y + 3.4], [m - 5, y + 3.6]]), '#efe6d2', {
        w: 0.5,
        shade: [1.4, 2],
        inside: () => {
          for (const x of [-4, 0, 4]) g.line(curve([[m + x, y - 3.6], [m + x + 0.6, y + 3.4]], false), '#8a6a4c', 0.7, 0.7);
        },
      });
      for (const d of [-19, 15]) stud(g, m + d, y, '#8a5a34', 2.4);
    }
  },
  collar(g, r, c) {
    const w = r.sex === 'male' ? 1.2 : 1;
    if (r.view === 'front') {
      fur(g, [[15 * w, -205], [32 * w, -194], [30 * w, -178], [12, -166], [-10, -168], [-29 * w, -180], [-32 * w, -196], [-14 * w, -206]], 11.5, c[2], 2);
    } else {
      g.paint(curve([[-31 * w, -192], [0, -200], [32 * w, -192], [31 * w, -164], [10, -136], [-4, -128], [-14, -138], [-32 * w, -166]]), c[0], {
        shade: [6, 6],
        inside: () => {
          folds(g, c[0], [p('-24,-180 -14,-158 -5,-136'), p('24,-180 13,-158 0,-136')], 3);
          trim(g, [[-34, -160], [-4, -124], [34, -160]], 7, c[1], c[3], 'cross');
        },
      });
      fur(g, [[-34 * w, -186], [-16, -178], [2, -176], [18, -178], [35 * w, -186]], 12, c[2], 4);
    }
  },
};
