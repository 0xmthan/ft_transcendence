import { folds, knit, stitch } from './cloth.js';
import { clipped, curve, dark, ellipse, INK, light, mix, p } from './draw.js';
export function drawHand(g, r, a, cfg, grip) {
  const [x, y] = a.limb.c;
  const d = a.limb.dir(1.95);
  const k = r.b.hand * (a.size ?? 1);
  const gl = cfg.gloves;
  const cg = cfg.c.gloves;
  const running = r.running && !(a === r.armL ? r.kit.lantern : r.kit.axe);
  const palm = a === r.armL && !running;
  const front = r.view === 'front';
  const loose = !grip && r.pose.seat !== true && d[1] > 0.55;
  const covered = gl === 'gauntlets' || gl === 'mittens' || gl === 'long';
  const skin = r.pose.cold ? mix(cfg.colors.skin, '#9fc0ea', 0.2) : cfg.colors.skin;
  const c = covered ? cg[0] : skin;
  const sh = covered ? dark(c) : mix(c, '#7c2f49', 0.34);
  const line = covered ? undefined : mix(mix(c, '#5c1f30', 0.62), INK, 0.4);
  const deep = covered ? dark(c, 0.6) : mix(c, '#5c1f30', 0.6);
  const lit = light(c, covered ? 0.25 : 0.5);
  const shape = (pts, inside) => {
    const o = { shade: [2.2, 1.8], shadow: sh, rim: 0.2, inside };
    if (covered) return g.paint(curve(pts), c, { ...o, w: 0.6, line });
    clipped(g.ctx, curve(p('-30,-5! 30,-5! 30,40! -30,40!')), () => g.paint(curve([[-6.4, -16, 1], ...pts, [6.4, -16, 1]]), c, { ...o, w: 0 }));
    g.line(curve(pts, false), line, g.ink * 0.6);
  };
  const thumbOn = (pts, from, to) => {
    g.paint(curve(pts), c, { w: 0, shade: [1.4, 1.4], shadow: sh, rim: 0.2 });
    g.line(curve(pts.slice(from, to), false), line ?? mix(c, INK, 0.84), g.ink * 0.6);
  };
  const between = (q) => {
    g.taper(q, sh, 2.6, 0.55);
    g.taper(q, deep, 1.35, 0.95);
  };
  const crease = (q, w = 0.9, al = 0.7) => g.taper(q, deep, w, al * 0.7);
  const nail = (nx, ny, w, rot = 0) => {
    if (covered) return;
    g.fill(ellipse(nx, ny, w * 1.2, w * 1.5, rot), sh, 0.8);
    g.fill(ellipse(nx, ny + 0.2, w * 0.95, w * 1.25, rot), mix(c, '#fff0ea', 0.6));
  };
  g.at(x, y, Math.atan2(d[1], d[0]) - Math.PI / 2 + (a.tilt ?? 0), k, k, () => {
    if (gl === 'mittens') {
      const thumb = () => g.paint(curve([[7, 0], [15, 4], [18, 13], [14, 18], [9, 13]]), c, { w: 0.7, shade: [2, 2], inside: () => knit(g, c, 4, -2, 18, 22, 4) });
      if (!front) thumb();
      g.paint(curve([[-10, -5], [10, -5], [13, 9], [11, 24], [0, 30], [-12, 24], [-14, 8]]), c, {
        shade: [5, 4],
        inside: () => {
          knit(g, c, -16, -6, 34, 40, 4.6);
          for (const [yy, w] of [[8, 1.6], [16, 1.6]]) g.line(curve([[-16, yy], [0, yy + 2], [16, yy]], false), cg[1], w);
          for (let i = -3; i < 4; i++) g.fill(curve([[i * 4.4 - 2, 13.6, 1], [i * 4.4, 11, 1], [i * 4.4 + 2, 13.6, 1], [i * 4.4, 16, 1]]), cg[1]);
        },
      });
      if (front) thumb();
      return;
    }
    const thumbOpen = () => {
      thumbOn(p('2,0 6.2,-4.6 10.8,0.2 14.2,6 16,12 15.6,16.8 13.4,18 11.8,14 9.6,10.4 7.4,9.4 3,6'), 1, 10);
      crease(p('12.2,11 13.8,11.2 15,10.4'), 0.8);
      if (!palm) nail(14.3, 15.2, 0.95, -0.25);
    };
    const relaxed = '-6.4,-6! -7.4,0 -9,6 -9.4,12 -9.2,18 -7.8,23.4 -5.8,24.6 -4.5,22.6! -4,27 -2.2,29.4 -0.2,28.6 0.3,26! 1,30 3,31.4 4.9,29.8 5.1,26.6! 6.2,28.8 8,28.4 9.2,25 9.4,18 9.2,11 8.4,3 6.4,-6!';
    const fist = '-6.4,-6! -8.2,0 -10,6 -10.4,12 -8.8,16.8 -6.4,17.6 -4.9,16.2! -3.6,19 -1.4,19.2 -0.1,17.4! 1.4,20 3.6,19.8 4.7,17.6! 6.4,19.4 8.8,18 10,13.4 9.8,7 8.4,1 6.4,-6!';
    const row = [-7.2, -2.5, 2.3, 7.2];
    if (grip && palm) {
      shape(p(fist), () => {
        g.soft(0, 1, 8, 4, lit, 0.35);
        for (const q of ['-4.9,16.4 -5.3,11 -5,5.6', '-0.1,17.6 -0.4,11 -0.2,4.6', '4.7,17.8 4.7,11 4.6,5']) between(p(q));
        crease(p('-9.8,8 -8,5.6 -5.2,6.2 -4.6,4.8 -2.4,3.8 -0.4,4.8 0.4,4 2.6,3.4 4.6,5 6.6,4.6 9,6.4'), 1.4, 1.2);
        row.forEach((x0, i) => {
          crease([[x0 - 1.8, 12.4 + (i === 0 ? -1 : 0)], [x0, 13.2 + (i === 0 ? -1 : 0)], [x0 + 1.8, 12.4 + (i === 0 ? -1 : 0)]]);
          g.soft(x0 - 0.3, 9.4, 1.7, 2.6, lit, 0.45);
        });
      });
      thumbOn(p('3,0 6.4,-4 10.6,-0.6 12,4 9.6,8 4.4,9.8 -0.4,10 -2.2,8 -0.6,6 4,5.4 5.2,3'), 1, 10);
      nail(-0.1, 8, 1, 1.5);
    } else if (grip) {
      if (!front && !running) thumbOpen();
      shape(p(fist), () => {
        g.soft(-1, 3, 7, 6, lit, 0.3);
        g.fill(curve(p('-12,11.4 -7.2,10 -4.9,11.2 -2.5,10.2 0,11.4 2.3,10.4 4.8,11.4 7.2,10.4 12,11 12,24 -12,24')), sh, 0.42);
        for (const q of ['-4.9,16.4 -5.2,13 -4.8,10.6', '-0.1,17.6 -0.2,13.6 -0.1,10.8', '4.7,17.8 4.9,14 4.7,11']) between(p(q));
        row.forEach((x0, i) => {
          g.soft(x0, 8.6, 2.2, 1.8, lit, 0.75);
          crease([[x0 - 1.9, 10.8], [x0, 9.9], [x0 + 1.9, 10.8]], 1, 0.9);
          if (!covered && i) crease([[x0 * 0.55, -1], [x0 * 0.8, 3], [x0 * 0.95, 6.4]], 0.8, 0.35);
        });
      });
      if (front) {
        thumbOn(p('3,1 6.2,-4 10.6,0.6 12.8,6.4 12.2,11.6 9,15 5.4,15.6 4.4,13.4 7.2,11 7.6,7.4 5.6,4'), 1, 10);
        crease(p('9.8,8.6 11.2,9.6 12.6,9.2'), 0.8);
        nail(6.9, 13.8, 0.95, 1.1);
      }
    } else if (loose) {
      const m = (q) => p(q).map(([u, v, f]) => (f ? [u * a.out, v, f] : [u * a.out, v]));
      const thumb = () => {
        thumbOn(m('2.6,0 5.8,-4.4 9.2,-0.6 11,4.8 11.8,10.4 11.2,15 9.2,16.4 7.7,14 7.2,9.6 4.6,6'), 1, 9);
        crease(m('9.2,10.6 10.4,11 11.6,10.4'), 0.8);
        const [[nx, ny]] = m('10.1,14');
        if (front) nail(nx, ny, 0.8, -0.15 * a.out);
      };
      if (!front) thumb();
      shape(m('-6.3,-6! -7,0 -7.8,5 -7.7,10 -6.6,15.4 -4.6,19.4 -2.6,20.8 -1.3,19.6! -0.4,23.2 1.6,24.8 3.3,23.2! 4.4,26 6.4,26.2 7.6,23.8! 9,24.4 10.2,22.6 10.3,17.6 9.3,11.4 8,4 6.3,-6!'), () => {
        g.soft(-1 * a.out, 4, 6, 7, lit, 0.34);
        g.soft(3 * a.out, 24, 10, 5, sh, 0.55);
        for (const q of ['-1.3,19.8 -3,15.4 -3.3,11.4', '3.3,23.4 1.2,17.6 0.4,12', '7.6,24 5.2,17.8 4,12']) between(m(q));
        for (const [u, v] of p('-5.6,9.4 -1.5,9.8 2.4,10 6.2,9.8')) {
          g.soft(u * a.out, v, 2, 1.7, lit, 0.7);
          crease(m(`${u - 1.5},${v + 2} ${u + 0.1},${v + 1.4} ${u + 1.7},${v + 2}`), 0.8, 0.5);
        }
        for (const q of ['-6.2,15 -5,15.4 -3.8,14.8', '-1.8,17 -0.2,17.6 1.2,16.8', '2.6,18 4.2,18.6 5.6,17.8', '6.8,17.4 8.4,18 9.8,17.2']) crease(m(q), 0.85, 0.7);
        if (!covered) for (const q of ['-0.8,-1 -1.2,4 -1.5,8', '1.6,-1 2,4 2.4,8']) crease(m(q), 0.8, 0.3);
      });
      if (front) thumb();
    } else {
      if (!front) thumbOpen();
      shape(p(relaxed), () => {
        g.soft(-1, 5, 7, 7, lit, 0.32);
        for (const q of ['-4.5,22.8 -5,17.4 -4.6,13.6', '0.3,26.2 -0.4,19 -0.2,13.8', '5.1,26.8 4.7,19.4 4.5,13.6']) between(p(q));
        [[-7, 17.4, 21], [-2.4, 20, 24.6], [2.4, 21, 26.2], [7, 19.4, 24]].forEach(([x0, y1, y2], i) => {
          g.soft(x0 - 0.4, y1 - 2, 1.3, 6, lit, 0.5);
          for (const yy of palm ? [y1 - 4.6, y1, y2 - 0.6] : [y1]) crease([[x0 - 1.7, yy - 0.4], [x0, yy + (palm ? 0.5 : -0.3)], [x0 + 1.7, yy - 0.4]], 0.85, 0.5);
          if (palm) return;
          g.soft(x0 * 0.98, 11.2, 2, 1.7, lit, 0.6);
          nail(x0 + 0.5 - i * 0.05, [22.6, 27.2, 29, 26.4][i], 0.82, 0);
          if (i) crease([[x0 * 0.55, 0], [x0 * 0.8, 4.4], [x0 * 0.95, 9]], 0.8, 0.35);
        });
        if (palm) {
          g.soft(5, 3, 4, 6, lit, 0.5);
          crease(p('3.4,-3 0.6,3 2.4,8.6 6.4,11'), 1.1, 1);
          crease(p('7,8 1,8.6 -4,12'), 0.9, 0.7);
        }
      });
      if (front) thumbOpen();
    }
    if (gl === 'fingerless') g.paint(curve([[-9, -6, 1], [9, -6, 1], [11, 3], [10.2, 10, 1], [0, 11.6], [-9.8, 10, 1], [-10.6, 3]]), cg[0], {
      w: 0.6,
      shade: [3, 3],
      inside: () => {
        stitch(g, [[-11, 7.6], [0, 9.4], [11, 7.6]], cg[1]);
        folds(g, cg[0], [[[-8, 0], [-2, 3]], [[8, -1], [3, 2]]], 1.5);
      },
    });
    if (covered) stitch(g, [[-4, -2], [-3.6, 3], [-4.4, 8]], light(c, 0.5), 0.8);
  });
}
