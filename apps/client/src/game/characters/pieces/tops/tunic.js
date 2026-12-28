import { buckle, folds, GOLD, seam, stitch, stud, trim, worn } from '../../cloth.js';
import { curve, dark, INK, lerp, light, mix, p } from '../../draw.js';
import { band, creases, hang, hem, mid, skirtFolds, skirtPath, trunk } from '../../fit.js';
import { form, lacing, sleeve, up } from '../../sew.js';
export default {
  label: 'Ranger wrap tunic',
  elbow: 'covered',
  colors: [['#3d4660', '#64879a', '#8a5638'], ['#4b5a3c', '#a79a68', '#6e4a30'], ['#6d3238', '#c0a27a', '#4a3028'], ['#2f5a5c', '#c9b48a', '#7a4b2e'], ['#5b4468', '#a8a0b8', '#5a3b32'], ['#8a6a3c', '#d9cba6', '#5b3a28'], ['#26282f', '#4a4d58', '#3a2a24'], ['#2a2230', '#6a2834', '#2c2422']],
  arm(g, r, a, c) {
    const { b } = r;
    const e = b.elbow + 9;
    sleeve(g, r, a, c[1], 1.4, [[0, b.arm + 5], [0.8, e], [1.2, b.elbow + 11], [1.4, b.wrist + 7]], {
      inside: () => {
        creases(g, a, c[1], [0.45, 0.66, 0.9, 1.08, 1.2], e);
        for (let i = -2; i < 3; i++) g.taper([a.limb.off(1.4, i * 4), a.limb.off(1.24, i * 5)], dark(c[1], 0.55), 1.8, 0.6);
      },
    });
    const k = b.arm;
    for (const [t0, t1, w] of [[0.24, 0.52, k + 8.5], [0.1, 0.38, k + 8], [-0.05, 0.24, k + 6]]) g.paint(a.limb.tube(t0, t1, [[-0.1, w - 1], [t1, w]], 0.62, t0 < 0 ? 0.9 : 0.4), c[2], {
      shade: [6, 4],
      inside: () => {
        const [x, y] = a.limb.point(t0 + 0.12);
        worn(g, c[2], x - 24, y - 16, 46, 34, t0 * 50, 9);
        const edge = [-1, -0.5, 0, 0.5, 1].map((f) => a.limb.off(t1 - 0.03 + 0.09 * Math.sqrt(1 - f * f * 0.9), f * w));
        stitch(g, edge, light(c[2], 0.5));
      },
    });
    for (const f of [-0.62, 0, 0.62]) stud(g, ...a.limb.off(0.42 + 0.06 * (1 - Math.abs(f)), f * (k + 6)), GOLD, 2);
  },
  skirt(g, r, c) {
    const k = hang(r, 0.66, 8);
    g.paint(skirtPath(k, 3), c[0], {
      shade: [9, 4],
      inside: () => {
        skirtFolds(g, k, c[0], 6);
        if (r.view === 'front') {
          const [x0, x1] = [lerp(k.wl[0], k.wr[0], 0.66), lerp(k.l2[0], k.r2[0], 0.66)];
          g.taper([[x0, k.wr[1]], [x1, k.low + 10]], dark(c[0], 0.6), 18, 0.7);
          g.fill(curve([[x0 - 3, k.wr[1], 1], [x0 + 6, k.wr[1], 1], [x1 + 9, k.low + 16, 1], [x1 - 7, k.low + 16, 1]]), c[1]);
        }
        trim(g, up(hem(k), 9), 7, dark(c[0], 0.4), c[1], 'diamond');
        stitch(g, up(hem(k), 3), light(c[0], 0.4));
      },
    });
  },
  body(g, r, c) {
    const front = r.view === 'front';
    const M = (y) => mid(r, y);
    if (front) g.paint(curve([[M(-190) - 20, -186, 1], [M(-190) - 4, -176], [M(-190) + 14, -186, 1], [M(-140) + 20, -140], [M(-130) - 8, -96, 1], [M(-140) - 26, -140]]), c[1], {
      w: 0.7,
      inside: () => {
        lacing(g, M(-150), -168, -128, 3, 4.5, '#d8c9a8', c[2]);
        folds(g, c[1], [p('-14,-168 -8,-150 -4,-120')], 2);
      },
    });
    g.paint(trunk(r, -187, -26, 3, front ? [[M(-170) - 13, -166], [M(-120) - 5, -112, 1], [M(-160) + 13, -156]] : [[0, -181]], [[0, -20]]), c[0], {
      shade: [9, 5],
      inside: () => {
        form(g, r, c[0]);
        if (front) {
          const line = [[M(-160) + 16, -196], [M(-150) + 14, -152], [M(-120) - 4, -110], [-20, -62], [-34, -30]];
          seam(g, c[0], line, { stitches: false });
          trim(g, line.map(([x, y]) => [x - 5, y + 1]), 7, c[1], c[2], 'diamond');
          for (let i = 0; i < 7; i++) stitch(g, [[-54 + i * 11, -186], [-20 + i * 11, -112]], dark(c[0], 0.6), 0.9);
          for (let i = 0; i < 7; i++) stitch(g, [[-66 + i * 11, -112], [-34 + i * 11, -186]], dark(c[0], 0.6), 0.9);
          folds(g, c[0], [p('-42,-104 -24,-96 -10,-98'), p('38,-112 22,-98 12,-88'), p('36,-92 22,-84 12,-82')]);
        } else {
          seam(g, c[0], [[-2, -186], [-4, -110], [-2, -30]], {});
          folds(g, c[0], [p('36,-126 20,-108 12,-98'), p('-38,-110 -22,-94 -14,-90'), p('-32,-92 -18,-82')]);
        }
      },
    });
    g.paint(band(r, -80, 30, 4), c[2], {
      shade: [6, 5],
      inside: () => {
        worn(g, c[2], -44, -80, 88, 38, 3, 20);
        for (const y of [-75, -51]) stitch(g, [[-46, y], [0, y + 7], [46, y]], light(c[2], 0.5));
      },
    });
    if (front) for (const y of [-68, -56]) {
      g.line(curve([[M(-66) - 24, y + 3], [M(-66) + 14, y + 3]], false), dark(c[2], 0.7), 5.4);
      g.line(curve([[M(-66) - 24, y + 2.6], [M(-66) + 14, y + 2.6]], false), light(c[2], 0.12), 4);
      buckle(g, M(-66) - 2, y + 3, 9, 8.6);
    }
    else lacing(g, M(-66), -74, -50, 2, 7, dark(c[2], 0.4));
  },
  collar(g, r, c) {
    const front = r.view === 'front';
    const m = front ? mid(r, -150) : 0;
    const cloth = c[1];
    if (!front) g.paint(curve(p('-30,-204 0,-192 30,-204 37,-178 22,-146 2,-122 -18,-146 -37,-178')), cloth, {
      shade: [6, 6],
      inside: () => {
        folds(g, cloth, [p('-30,-190 -14,-160 0,-136'), p('30,-190 16,-160 4,-138'), p('-14,-190 0,-168 4,-148')], 3);
        stitch(g, p('-32,-180 -16,-146 2,-128 20,-146 32,-180'), light(cloth, 0.5));
      },
    });
    const roll = front ? p('-27,-198 -33,-184 -22,-166 0,-154 20,-164 30,-182 27,-198 18,-186 6,-176 -10,-182') : p('-26,-204 0,-194 26,-204 31,-188 0,-172 -31,-188');
    g.paint(curve(roll), cloth, { shade: [5, 6], inside: () => folds(g, cloth, front ? [p('-28,-190 -14,-172 4,-166 24,-182'), p('-30,-182 -14,-164 2,-160'), p('28,-178 16,-166 6,-162')] : [p('-28,-194 0,-182 28,-194')], 2.6) });
    if (!front) return;
    const strap = [[m - 17, -166], [m, -160], [m + 13, -167]];
    g.line(curve(strap, false), mix(c[2], INK, 0.75), 8);
    g.line(curve(strap, false), c[2], 6);
    buckle(g, m, -161, 9, 10);
  },
};
