import { clamp, curve, dark, ellipse, INK, lerp, light, mix, p, sample } from './draw.js';
import { along, GOLD, stud } from './cloth.js';
import { armShape, foldedArm, foldedWidths, lineArm, paintArm, skirtFolds } from './fit.js';

export const up = (list, d) => list.map(([x, y]) => [x, y - d]);

export function form(g, r, c) {
  const [sh, li] = [dark(c, 0.55), light(c, 0.4)];
  if (r.view === 'back') {
    g.soft(-2, -116, 5, 62, sh, 0.5);
    g.soft(-20, -146, 13, 16, li, 0.26);
    g.soft(19, -146, 12, 16, li, 0.2);
    g.taper(p('-14,-160 -21,-146 -15,-128'), sh, 3.4, 0.3);
    g.taper(p('13,-160 19,-146 12,-128'), sh, 3.4, 0.3);
    return;
  }
  if (r.sex === 'female' && r.even) {
    const k = r.loose ? 0.55 : 1;
    for (const s of [-1, 1]) {
      g.soft(s * 20, -109, 19, 8, sh, 0.62 * k);
      g.taper([[s * 39, -120], [s * 24, -104], [s * 5, -112]], sh, 3.2, 0.5 * k);
      g.soft(s * 20 - 3, -138, 13, 12, li, 0.48 * k);
      if (!r.loose) g.soft(s * 25, -70, 8, 26, sh, 0.42);
      else {
        g.soft(s * 35, -70, 9, 40, sh, 0.28);
        g.taper([[s * 26, -98], [s * 28, -76], [s * 24, -48]], sh, 5, 0.24);
      }
    }
    g.soft(0, -128, 5, 16, sh, 0.42 * k);
    if (!r.loose) g.soft(-3, -66, 9, 26, li, 0.22);
    return;
  }
  if (r.sex === 'female' && r.loose) {
    g.soft(-15, -106, 27, 10, sh, 0.46);
    g.soft(32, -107, 17, 9, sh, 0.46);
    g.soft(10, -127, 6, 17, sh, 0.24);
    g.taper(p('-31,-116 -20,-104 -5,-105'), sh, 3.6, 0.26);
    g.taper(p('17,-108 28,-103 44,-110'), sh, 3.4, 0.26);
    g.soft(-17, -138, 18, 14, li, 0.36);
    g.soft(31, -138, 11, 12, li, 0.28);
    g.soft(-33, -72, 10, 40, sh, 0.28);
    g.soft(33, -70, 10, 42, sh, 0.32);
    g.taper(p('-22,-98 -26,-76 -23,-48'), sh, 5, 0.24);
    g.taper(p('29,-98 28,-76 24,-48'), sh, 5, 0.26);
  } else if (r.sex === 'female') {
    g.soft(-15, -109, 25, 9, sh, 0.72);
    g.soft(32, -110, 17, 8, sh, 0.72);
    g.taper([[-36, -122], [-23, -104], [-4, -105], [7, -117]], sh, 3.4, 0.55);
    g.taper([[12, -116], [27, -104], [49, -114]], sh, 3, 0.55);
    g.soft(9, -130, 5, 17, sh, 0.5);
    g.soft(-17, -138, 16, 13, li, 0.55);
    g.soft(32, -139, 10, 11, li, 0.42);
    g.soft(-25, -70, 9, 26, sh, 0.45);
    g.soft(23, -72, 6, 22, sh, 0.4);
    g.soft(0, -72, 12, 22, li, 0.24);
  } else {
    g.soft(-20, -116, 24, 8, sh, 0.4);
    g.soft(27, -118, 15, 7, sh, 0.4);
    g.soft(-20, -146, 20, 15, li, 0.32);
    g.soft(28, -146, 11, 12, li, 0.24);
    g.soft(-33, -72, 10, 30, sh, 0.4);
  }
}
export const bent = ({ limb: { a, b, c } }) => {
  const [ux, uy, fx, fy] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
  const cos = (ux * fx + uy * fy) / (Math.hypot(ux, uy) * Math.hypot(fx, fy) + 1e-6);
  return clamp((0.1 - cos) / 0.5, 0, 1);
};
export function sleeve(g, r, a, c, t1, rad, { inside, t0 = -0.02, cap = 0.9, end = 0.5, w, off = 0, wide = 2.4, join } = {}) {
  const joined = t0 < 0.1 && armShape(r, a, rad, t1, { grow: rad[0][1] - r.b.arm, end, off, wide, join });
  const halves = t1 > 1.15 && foldedArm(a.limb);
  if (halves) {
    const [upper, fore] = foldedWidths(rad);
    sleeve(g, r, { ...a, limb: halves[0] }, c, 2, upper, { inside: () => inside?.(0), t0: t0 * 2, cap, w, off, wide, join });
    g.paint(halves[1].tube(0, (t1 - 1) * 2, fore, end, 1.05), c, { shade: [6, 3], w: w ?? 1, inside: () => inside?.(1) });
    return;
  }
  const paint = (o) => (joined ? paintArm(g, joined, c, o) : g.paint(a.limb.tube(t0, t1, rad, end, cap), c, { ...o, w }));
  paint({
    shade: [6, 3],
    inside: () => {
      const k = rad[0][1];
      if (joined && !off) g.soft(joined.pit[0], joined.pit[1], k * 1.3, k * 1.3, c, 0.9);
      g.taper([a.limb.off(0.1, k * 0.35), a.limb.off(0.5, k * 0.45), a.limb.off(0.9, k * 0.3)], light(c, 0.4), k * 0.6, 0.2);
      inside?.();
      if (!joined) return;
      const { pit, open } = joined;
      if (open > 0.1) for (const [x, y, z] of [[0.3, 0.5, 2.8], [0.62, 0.3, 2.2], [0.05, 0.75, 2]]) {
        const to = a.limb.off(0.1 + x * 0.6, a.out * k * (0.2 + x));
        g.taper([pit, [lerp(pit[0], to[0], 0.5) - a.out * 3, lerp(pit[1], to[1], 0.5) + 2 - y * 4], to], dark(c, 0.55), z, 0.55 * open);
      }
    },
  });
  if (!joined) return;
  const ink = mix(c, INK, 0.84);
  if (off) {
    const q = joined.opening;
    g.line(curve(q, false), ink, g.ink * 0.6);
    g.taper(q.map(([x, y]) => [x - a.out * 4, y + 1]), light(c, 0.6), 4, 0.7);
  }
  lineArm(g, joined, ink, g.ink);
  const [x, y] = [a.limb.off(t1, rad.at(-1)[1]), a.limb.off(t1, -(rad.at(-1)[2] ?? rad.at(-1)[1]))];
  const [m, d] = [a.limb.point(t1), a.limb.dir(t1)];
  g.line(curve([x, [m[0] + d[0] * rad.at(-1)[1] * end, m[1] + d[1] * rad.at(-1)[1] * end], y], false), ink, g.ink);
}
export const onHalf = (half, t) => half === undefined || (half ? t >= 0.98 : t <= 1.02);
export const ringBand = (g, a, c, t, h, rad, inside, w = 0.7) => g.paint(a.limb.tube(t, t + h, [[0, rad], [2.2, rad]], 0.35, 0.35), c, { w, shade: [3, 2], inside });
export function ruffle(g, a, c, t, rad, h, n = 6) {
  const P = a.limb.point(t);
  const D = a.limb.dir(t);
  const long = clamp(Math.hypot(a.limb.c[0] - a.limb.b[0], a.limb.c[1] - a.limb.b[1]), 44, 76);
  const limb = { off: (u, s) => [P[0] + D[0] * (u - t) * long - D[1] * s, P[1] + D[1] * (u - t) * long + D[0] * s] };
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const f = lerp(-1, 1, i / n);
    pts.push(limb.off(t, f * rad));
  }
  const low = [];
  for (let i = n * 2; i >= 0; i--) {
    const f = lerp(-1, 1, i / (n * 2));
    low.push(limb.off(t + h * (1 + 0.28 * Math.sqrt(1 - f * f)) + (i % 2 ? 0.035 : -0.01), f * (rad * 1.32)));
  }
  g.paint(curve([[...pts[0], 1], ...pts.slice(1, n), [...pts[n], 1], [...low[0], 1], ...low.slice(1, -1), [...low.at(-1), 1]]), c, {
    w: 0.6,
    shade: [4, 3],
    inside: () => {
      for (let i = 1; i < n * 2; i += 1) {
        const f = lerp(-1, 1, i / (n * 2));
        const q = [limb.off(t, f * rad * 0.9), limb.off(t + h * 0.5, f * rad * 1.1), limb.off(t + h * 1.15, f * rad * 1.28)];
        g.taper(q, i % 2 ? dark(c, 0.5) : light(c, 0.5), i % 2 ? 1.6 : 2.2, 0.6);
      }
    },
  });
}
export function lacing(g, x, y0, y1, n, w, c, eyelet = GOLD) {
  const at = (i) => lerp(y0, y1, i / n);
  const X = typeof x === 'function' ? x : () => x;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const q = [[X(at(i)) - s * w, at(i)], [X(at(i + 1)) + s * w, at(i + 1)]];
    g.line(curve(q, false), mix(c, INK, 0.75), 3);
    g.line(curve(q, false), s > 0 ? light(c, 0.12) : c, 1.9);
    g.line(curve(up(q, 0.5), false), light(c, 0.5), 0.5, 0.7);
  }
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) stud(g, X(at(i)) + s * w, at(i), eyelet, 1.9);
}
export const bow = (g, x, y, c, s = 1) => {
  for (const d of [-1, 1]) {
    g.taper([[x, y], [x + d * 4 * s, y + 9 * s], [x + d * 7 * s, y + 19 * s]], mix(c, INK, 0.7), 3.6 * s);
    g.taper([[x, y], [x + d * 4 * s, y + 9 * s], [x + d * 7 * s, y + 19 * s]], c, 2.2 * s);
    g.paint(curve([[x, y, 1], [x + d * 9 * s, y - 6 * s], [x + d * 13 * s, y], [x + d * 8 * s, y + 4 * s]]), c, { w: 0.5, shade: [1.5, 2] });
  }
  g.paint(ellipse(x, y, 2.6 * s), c, { w: 0.5, shade: [1, 1] });
};

export const openSkirt = (g, r, k, c, lining, { gapTop = 0.66, gapLow = 0.62, wide = 14, drop = 0, inside, deco, n = 7 } = {}) => {
  const mx = lerp(k.wl[0], k.wr[0], gapTop);
  const gx = lerp(k.l2[0], k.r2[0], gapLow);
  const l = [[mx - 1, k.wl[1] + 2], [lerp(mx, gx, 0.45) - wide * 0.34, lerp(k.wl[1], k.low, 0.5)], [gx - wide, k.low + 2]];
  const q = [[mx + 1, k.wr[1] + 2], [lerp(mx, gx, 0.45) + wide * 0.34, lerp(k.wr[1], k.low, 0.5)], [gx + wide, k.low]];
  const left = [[...k.wl, 1], [...l[0], 1], l[1], [...l[2], 1], [lerp(k.l2[0], gx, 0.62), k.low + 5 + drop], [lerp(k.l2[0], gx, 0.3), k.low + 9 + drop], [k.l2[0], k.l2[1] + drop, 1], k.l1, k.hl];
  const right = [[...q[0], 1], [...k.wr, 1], k.hr, k.r1, [k.r2[0], k.r2[1] + drop, 1], [lerp(k.r2[0], gx, 0.4), k.r2[1] + 9 + drop], [...q[2], 1], q[1]];
  if (lining) {
    g.paint(curve(right.map(([x, y, s]) => [x - 4, y + 5, s])), lining, { w: 0.6 });
    g.paint(curve(left.map(([x, y, s]) => [x + 4, y + 5, s])), lining, { w: 0.6 });
  }
  const lowL = [[k.l2[0], k.l2[1] + drop], [lerp(k.l2[0], gx, 0.3), k.low + 9 + drop], [lerp(k.l2[0], gx, 0.62), k.low + 5 + drop], l[2]];
  const lowR = [q[2], [lerp(k.r2[0], gx, 0.4), k.r2[1] + 9 + drop], [k.r2[0], k.r2[1] + drop]];
  g.paint(curve(right), c, {
    shade: [8, 4],
    inside: () => {
      skirtFolds(g, k, c, n, 0.3);
      inside?.(1, q, lowR);
    },
  });
  g.paint(curve(left), c, {
    shade: [10, 4],
    inside: () => {
      skirtFolds(g, k, c, n, 0.3);
      inside?.(-1, l, lowL);
    },
  });
  deco?.({ l, q, lowL, lowR });
};

export function frill(g, pts, h, c, step = 7) {
  let long = 0;
  pts.forEach((q, i) => i && (long += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1])));
  const n = Math.max(3, Math.round(long / step)) * 2;
  const s = sample(pts, n);
  const at = (i, d) => {
    const [a, b] = [s[Math.max(0, i - 1)], s[Math.min(n, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [s[i][0] + ((b[1] - a[1]) / l) * d, s[i][1] - ((b[0] - a[0]) / l) * d];
  };
  const high = s.map((_, i) => at(i, h * (i % 2 ? 0.62 : 0.3)));
  const low = s.map((_, i) => at(i, -h * (i % 2 ? 0.55 : 0.4))).reverse();
  g.paint(curve([...high, ...low]), c, {
    w: 0.5,
    shade: [1.4, 2],
    line: mix(dark(c, 0.6), INK, 0.35),
    inside: () => {
      for (let i = 0; i <= n; i++) g.taper([at(i, h * 0.5), at(i, 0), at(i, -h * 0.5)], i % 2 ? light(c, 0.7) : dark(c, 0.5), i % 2 ? 2 : 1.3, 0.6);
    },
  });
}

export function strips(g, pts, long, c) {
  along(pts, 3.6, (x, y, _, i) => {
    const q = [[x, y - 1], [x + ((i * 5) % 3) - 1, y + long * 0.5], [x + ((i * 7) % 4) - 1.5, y + long * (0.86 + ((i * 3) % 5) * 0.06)]];
    g.taper(q, mix(c, INK, 0.75), 3.9);
    g.taper(q, i % 3 ? c : light(c, 0.2), 2.4);
  });
}
export const stripes = (g, c, lines, w = 1.3) => lines.forEach((q) => g.line(curve(q, false), c, w, 0.5));
