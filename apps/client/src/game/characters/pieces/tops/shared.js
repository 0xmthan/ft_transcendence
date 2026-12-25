import { fold, folds, stitch, trim } from '../../cloth.js';
import { clamp, curve, dark, ellipse, INK, lerp, light, mix, svg } from '../../draw.js';
import { band, edges, mid, shirt, shoulders } from '../../fit.js';
import { form, ringBand } from '../../sew.js';

const DAMASK = svg('M0 -11C4.4 -6 4.4 -1.6 0 3C-4.4 -1.6 -4.4 -6 0 -11ZM-1.6 4.4C-8 5 -11.4 -.6 -8 -6.4C-7.6 -2.6 -5 -.4 -1 1.4Z' + 'M1.6 4.4C8 5 11.4 -.6 8 -6.4C7.6 -2.6 5 -.4 1 1.4ZM0 5C3 7.6 2.6 10.6 0 14C-2.6 10.6 -3 7.6 0 5Z' + 'M-3 7C-7 7 -8.6 10 -7 13.4C-6 10.6 -4.6 9.4 -1.8 9ZM3 7C7 7 8.6 10 7 13.4C6 10.6 4.6 9.4 1.8 9Z');
export const damask = (g, x, y, s, c, alpha) => g.at(x, y, 0, s, s, () => g.fill(DAMASK, c, alpha));
export const onSkirt = (k, t, u) => {
  const side = (q) => {
    const [i, v] = u < 0.16 ? [0, u / 0.16] : u < 0.56 ? [1, (u - 0.16) / 0.4] : [2, (u - 0.56) / 0.44];
    return [lerp(q[i][0], q[i + 1][0], v), lerp(q[i][1], q[i + 1][1], v)];
  };
  const [a, b] = [side([k.wl, k.hl, k.l1, k.l2]), side([k.wr, k.hr, k.r1, k.r2])];
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(Math.PI * t) * 9 * u];
};
export function bell(g, a, c, { from = 0.02, to = 0.72, w0, w1, drop = 30, lining, inside, edge }) {
  const { b, c: h } = a.limb;
  const [dx, dy] = [h[0] - b[0], h[1] - b[1]];
  const l = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / l, dy / l];
  const at = (u, s) => [b[0] + dx * u - uy * s, b[1] + dy * u + ux * s];
  const fall = drop * (1 - clamp(uy, 0, 1) ** 2);
  const [P, Q] = [at(to, w1), at(to, -w1)];
  const sag = [P, Q].map((q, i) => (q[1] >= [Q, P][i][1] ? fall : 0));
  const down = (q, i, k) => [q[0], q[1] + sag[i] * k];
  const mouth = [down(P, 0, 1), [lerp(P[0], Q[0], 0.5) + ux * w1 * 0.26, lerp(P[1], Q[1], 0.5) + uy * w1 * 0.26 + fall * 0.34], down(Q, 1, 1)];
  const mw = lerp(w0, w1, 0.34);
  const u = (from + to) / 2;
  const path = [[b[0] - ux * w0 * 0.8, b[1] - uy * w0 * 0.8], at(from, w0), down(at(u, mw), 0, 0.42), [...mouth[0], 1], mouth[1], [...mouth[2], 1], down(at(u, -mw), 1, 0.42), at(from, -w0)];
  if (lining) g.paint(curve(path.map(([x, y, s], i) => (i > 2 && i < 6 ? [x + ux * 4, y + uy * 4 + 1.5, s] : [x, y, s]))), lining, { w: 0.7 });
  g.paint(curve(path), c, {
    shade: [6, 4],
    inside: () => {
      for (const f of [-0.6, -0.2, 0.25, 0.62]) {
        const i = f > 0 ? 0 : 1;
        fold(g, c, [at(from + 0.06, f * w0 * 0.7), down(at(u, f * mw), i, 0.4 * Math.abs(f)), down(at(to, f * w1), i, Math.abs(f))], 2.2);
      }
      inside?.(at);
    },
  });
  edge?.(mouth);
  return mouth;
}
export const tassel = (g, x, y, c, h = 16) => {
  for (let i = -2; i < 3; i++) g.taper([[x, y], [x + i * 1.3, y + h * 0.5], [x + i * 1.9, y + h]], i % 2 ? dark(c, 0.3) : c, 2.4);
  g.paint(ellipse(x, y, 2.8, 3.2), c, { w: 0.5, shade: [1, 1] });
};
export const tail = (g, x, y, len, c, accent, lean = 0, w = 7) => g.paint(curve([[x - w * 0.6, y, 1], [x + w * 0.6, y, 1], [x + w + lean * 0.4, y + len * 0.5], [x + w * 1.3 + lean, y + len, 1], [x + lean, y + len + 5], [x - w * 1.1 + lean, y + len - 3, 1], [x - w * 0.7 + lean * 0.5, y + len * 0.5]]), c, {
  w: 0.7,
  shade: [3, 2],
  inside: () => {
    for (const d of [-0.4, 0.4]) fold(g, c, [[x + d * w, y], [x + d * w + lean * 0.4, y + len * 0.5], [x + d * w * 1.4 + lean, y + len]], 1.8);
    trim(g, [[x - w * 1.2 + lean, y + len - 9], [x + lean, y + len - 5], [x + w * 1.4 + lean, y + len - 8]], 4, dark(c, 0.35), accent, 'dots');
  },
});
export const flat = (q) => curve(q, false);
const neckline = (r, g, depth) => {
  const { L, R } = shoulders(r, g);
  const x = r.view === 'front' ? 5 : 0;
  return [L[0], [lerp(L[0][0], x, 0.45), L[0][1] + depth * 0.72], [x, L[0][1] + depth], [lerp(R[0][0], x, 0.45), R[0][1] + depth * 0.72], R[0]];
};
export const ribs = (g, a, c, t, h, rad) => ringBand(g, a, light(c, 0.05), t, h, rad, () => {
  for (let i = -4; i < 5; i++) g.line(flat([a.limb.off(t - 0.02, (i * rad) / 4.2), a.limb.off(t + h + 0.06, (i * rad) / 4.2)]), dark(c, 0.5), 1.1, 0.75);
});
export const ribHem = (g, r, c, y, h, grow) => g.paint(band(r, y, h, grow, 7), light(c, 0.05), {
  shade: [5, 4],
  inside: () => {
    for (let x = -62; x < 64; x += 4.4) g.line(flat([[x, y - 8], [x, y + h + 12]]), dark(c, 0.5), 1.2, 0.75);
  },
});
export const slack = (g, r, c, w = 3) => {
  const e = edges(r);
  folds(g, c, [[[e.L(-132) - 2, -134], [e.L(-120) + 14, -120], [e.L(-110) + 24, -114]], [[e.L(-60) - 6, -72], [e.L(-52) + 14, -56], [e.L(-50) + 30, -54]], [[e.L(-34) - 4, -40], [e.L(-30) + 16, -28], [e.L(-30) + 34, -29]], [[e.R(-128) + 2, -130], [e.R(-118) - 10, -116], [e.R(-112) - 18, -112]], [[e.R(-60) + 6, -66], [e.R(-52) - 12, -52], [e.R(-50) - 22, -50]]], w);
};
export const tee = (g, r, c, rib, y1 = -12, grow = 6) => {
  const neck = neckline(r, grow, r.view === 'front' ? 17 : 6);
  g.paint(shirt(r, y1, grow, neck.slice(1, -1), [[4, y1 + 7]]), c, {
    shade: [9, 5],
    inside: () => {
      form(g, r, c);
      slack(g, r, c, 2.6);
      const e = edges(r);
      stitch(g, [[e.L(y1) - grow, y1 - 5], [4, y1 + 2], [e.R(y1) + grow, y1 - 5]], dark(c, 0.42), 0.9);
      stitch(g, neck.map(([x, y]) => [x * 1.12, y + 4.6]), dark(c, 0.42), 0.8);
    },
  });
  g.line(flat(neck), mix(rib, INK, 0.8), 5.6);
  g.line(flat(neck), rib, 3.8);
  g.line(flat(neck.map(([x, y]) => [x, y - 1])), light(rib, 0.5), 0.9, 0.7);
};
export const hoodieBody = (g, r, c, print) => {
  const front = r.view === 'front';
  const M = (y) => mid(r, y);
  g.paint(shirt(r, -17, 9, [[r.even ? 0 : 5, -182]], [[r.even ? 0 : 2, -6]]), c[0], {
    shade: [10, 6],
    inside: () => {
      form(g, r, c[0]);
      slack(g, r, c[0], 3.4);
      print();
      if (!front) return;
      const [x, y] = [M(-50), -26];
      const pocket = [[x - 22, -72, 1], [x + 21, -72, 1], [x + 32, -48], [x + 33, y, 1], [x - 36, y, 1], [x - 35, -48]];
      g.paint(curve(pocket), light(c[0], 0.03), { w: 0.62, shade: [5, 4] });
      for (const s of [-1, 1]) stitch(g, [[x + s * 19, -69], [x + s * 28, -49], [x + s * 29, y]], light(c[0], 0.5), 0.9);
      stitch(g, [[x - 20, -68.5], [x, -67.5], [x + 19, -68.5]], light(c[0], 0.5), 0.9);
    },
  });
  ribHem(g, r, c[0], -25, 18, 10.4);
};
