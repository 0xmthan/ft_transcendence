import { seam, stitch, stud } from '../../cloth.js';
import { curve, dark, INK, lerp, light, mix, p } from '../../draw.js';
import { cuffed } from '../../legs.js';
import { foot, laces, shaft, sneakerSole } from './shared.js';
export default {
  label: 'Casual boots',
  top: 3,
  low: true,
  tuck: true,
  colors: [['#9a6236'], ['#4a3228'], ['#242227'], ['#c29a62'], ['#6e2f2c'], ['#5c6148'], ['#7a7874'], ['#3a4658']],
  draw(g, r, l, [leather]) {
    const c = [leather, light(leather, 0.14), dark(leather, 0.16)];
    const eyelet = light(leather, 0.22);
    const front = r.view === 'front';
    const { limb: L } = l;
    const edge = lerp(r.b.ankle, r.b.calf, 0.6) + 3.4;
    const { long, tight } = r.wear.bottom;
    const hidden = long && !tight;
    const thread = light(c[0], 0.24);
    const lace = (q) => {
      g.line(curve(q, false), mix(c[1], INK, 0.75), 3.3);
      g.line(curve(q, false), c[1], 2);
    };
    const tongue = dark(c[0], 0.22);
    shaft(g, r, l, c[0], hidden ? 1.78 : 1.64, 2.4, () => {
      if (front) g.paint(L.tube(1.62, 2.04, [[1.6, 6], [2, 5.4]], 0.1, 0.1), tongue, { w: 0.4, shade: [2, 1] });
      else seam(g, c[0], [L.off(1.7, 1), L.off(1.84, 1), L.off(1.98, 1)]);
    });
    if (!hidden) cuffed(g, l, dark(c[0], 0.3), 1.61, 1.69, edge + 0.8, edge + 0.4, () => {
      for (const x of [-12, -4, 4, 12]) g.line(curve([L.off(1.58, x), L.off(1.72, x)], false), dark(c[0], 0.5), 1, 0.6);
    });
    foot(g, r, l, c[0], {
      sole: c[2],
      under: sneakerSole(r),
      ahead: {
        toe: 'wide',
        thick: 3,
        line: dark(c[2], 0.35),
        inside: (heel) => {
          if (heel) {
            g.paint(curve(p('-6,-14! 6,-14! 7,10 10,40! -10,40! -7,10')), dark(c[0], 0.14), { w: 0.5, shade: [2, 2] });
            return stitch(g, p('0,-10 0.4,10 0,30'), thread);
          }
          g.paint(curve(p('-7,-13! 7,-13! 8.4,2 7,12 0,15 -7,12 -8.4,2')), tongue, { w: 0.6, shade: [3, 2] });
          stitch(g, p('-19,24 -14,17 -6,18.4 0,19 6,18.4 14,17 19,24'), thread);
          for (const y of [-1, 4.4, 9.8]) {
            lace(p(`-9,${y - 1.6} 0,${y + 1.2} 9,${y - 1.6}`));
            for (const x of [-9.4, 9.4]) stud(g, x, y - 1.6, eyelet, 1.5);
          }
        },
      },
      inside: () => {
        g.paint(curve(p(front ? '-22,2! -8,10 -5,22 -8,40! -24,40!' : '-22,0! -6,8 -2,18 -4,40! -24,40!')), dark(c[0], 0.14), { w: 0.5, shade: [3, 3] });
        if (!front) return;
        stitch(g, p('17,30 20,21 28,15 38,15'), thread);
        g.paint(curve(p('3,-9! 14,-9! 18,1 25,8.6 18,13 8,6')), tongue, { w: 0.6, shade: [3, 2] });
        for (const d of [0, 4.4, 8.8]) {
          const q = p('4.6,3 11,2.6 17,-0.6').map(([u, v]) => [u + d * 1.2, v + d * 0.88]);
          lace(q);
          stud(g, ...q[0], eyelet, 1.5);
        }
      },
    });
    if (front) laces(g, l, c[1], hidden ? 1.81 : 1.72, 1.9, 5, eyelet);
  },
};
