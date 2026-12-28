import { along, fold, rope, stitch, trim } from '../../cloth.js';
import { clamp, curve, dark, INK, lerp, light, mix } from '../../draw.js';
import { creases, hang, mid, skirtFolds, skirtPath, trunk } from '../../fit.js';
import { form, ringBand, sleeve } from '../../sew.js';
import { tassel } from './shared.js';
export default {
  label: 'Woven poncho',
  colors: [['#8a3a2c', '#e0cfa8', '#2c4a50'], ['#2a2832', '#8a3038', '#c9b48a'], ['#2f5560', '#e2b45a', '#7a2c30'], ['#c2a878', '#5a3a2a', '#8a3a2c'], ['#3f4e38', '#d0b070', '#2a2a24'], ['#4a3560', '#c9a0b8', '#e0cfa8']],
  long: true,
  arm(g, r, a, c) {
    const { b } = r;
    const shirt = dark(c[2], 0.12);
    sleeve(g, r, a, shirt, 1.74, [[0, b.arm + 4], [1, b.elbow + 5], [1.74, b.wrist + 6]], { inside: () => creases(g, a, shirt, [0.5, 0.8, 0.98, 1.2, 1.44], b.elbow + 6) });
    ringBand(g, a, c[1], 1.62, 0.14, b.wrist + 7, () => stitch(g, [a.limb.off(1.68, -15), a.limb.off(1.71, 0), a.limb.off(1.68, 15)], c[0]));
  },
  skirt(g, r, c) {
    const k = hang(r, 0.3, 5, { waist: -44 });
    const shirt = dark(c[2], 0.12);
    g.paint(skirtPath(k, 1), shirt, { inside: () => skirtFolds(g, k, shirt, 5, 0.1) });
  },
  body(g, r, c) {
    const shirt = dark(c[2], 0.12);
    g.paint(trunk(r, -189, -34, 2, [[0, -182]]), shirt, { inside: () => form(g, r, shirt) });
  },
  collar(g, r, c) {
    const front = r.view === 'front';
    const side = (a, s) => {
      const [sx] = r.toTorso(a.a);
      const [ex, ey] = r.toTorso(a.limb.off(0.78, 0));
      const out = sx + s * (r.b.arm + 11);
      const x = s < 0 ? clamp(ex - r.b.arm - 9, out - 26, out - 4) : clamp(ex + r.b.arm + 9, out + 4, out + 26);
      return { sh: [out, -158], low: [x, clamp(ey + 12, -122, -84)] };
    };
    const [L, R] = front ? [side(r.armR, -1), side(r.armL, 1)] : [side(r.armL, -1), side(r.armR, 1)];
    const m = front ? mid(r, -60) : 0;
    const [tip, wind] = [front ? -40 : -34, (r.pose.wind ?? 0) * 8];
    const N = 12;
    const at = (t, u) => {
      const neck = [lerp(-20, 21, t), -190 + Math.sin(Math.PI * t) * 12];
      const h = t < 0.5 ? t * 2 : (1 - t) * 2;
      const E = t < 0.5 ? L : R;
      const end = [lerp(E.low[0], m + wind, h), lerp(E.low[1], tip, h ** 0.86)];
      const mx = lerp(E.sh[0], neck[0], 0.4 + h * 0.6);
      const my = lerp(-172, -140, h);
      const q = (a, b, c1) => (1 - u) ** 2 * a + 2 * u * (1 - u) * b + u * u * c1;
      return [q(neck[0], lerp(mx, lerp(neck[0], end[0], 0.5), h), end[0]), q(neck[1], my, end[1])];
    };
    const line = (u) => Array.from({ length: N + 1 }, (_, i) => at(i / N, u));
    const low = line(1);
    const edgeOf = (t) => [0.3, 0.55, 0.8].map((u) => at(t, u));
    along(low, 4.6, (x, y, _, i) => {
      const q = [[x, y - 2], [x + wind * 0.3 + (i % 3) - 1, y + 8], [x + wind * 0.7 + ((i * 7) % 5) - 2, y + 17]];
      g.taper(q, mix(c[1], INK, 0.72), 4.2);
      g.taper(q, i % 2 ? c[1] : dark(c[1], 0.18), 2.7);
    });
    const path = curve([[...at(0, 0), 1], ...line(0).slice(1, -1), [...at(1, 0), 1], ...edgeOf(1), [...low[N], 1], ...low.slice(1, -1).reverse(), [...low[0], 1], ...edgeOf(0).reverse()]);
    g.paint(path, c[0], {
      shade: [10, 7],
      inside: () => {
        const stripe = (u, w, col) => g.line(curve(line(u), false), col, w);
        for (const [u, w, col] of [[0.36, 4, c[1]], [0.42, 2, c[2]], [0.93, 7, c[2]], [0.985, 4, c[1]]]) stripe(u, w, col);
        trim(g, line(0.56), 13, c[2], c[1], 'zig');
        trim(g, line(0.68), 4, c[1], c[0], 'dots');
        trim(g, line(0.81), 14, dark(c[0], 0.4), c[1], 'cross');
        for (let i = 0; i < 26; i++) stitch(g, line(0.16 + i * 0.033), i % 2 ? dark(c[0], 0.5) : light(c[0], 0.35), 0.5, 1.2, 2.6);
        for (const t of [0.14, 0.3, 0.46, 0.62, 0.8]) fold(g, c[0], [0.18, 0.5, 0.8, 1].map((u) => at(t + Math.sin(u * 3) * 0.012, u)), 3.6);
      },
    });
    const roll = front ? [[-25, -196], [-14, -178], [5, -169], [21, -178], [28, -196]] : [[-24, -198], [0, -186], [24, -198]];
    const thick = curve([...roll.map(([x, y], i) => [x, y - 9, i % (roll.length - 1) ? 0 : 1]), ...roll.map(([x, y]) => [x * 1.12, y + 9]).reverse()]);
    g.paint(thick, light(c[0], 0.06), {
      shade: [4, 5],
      inside: () => {
        for (const d of [-4, 1, 6]) stitch(g, roll.map(([x, y]) => [x * 1.05, y + d]), dark(c[0], 0.5), 1, 2.4, 2);
        fold(g, c[0], roll.map(([x, y]) => [x * 1.05, y + 3]), 2.6);
      },
    });
    if (front) {
      for (const s of [-1, 1]) {
        rope(g, [[5 + s, -164], [5 + s * 5, -150], [5 + s * 6, -136 + s * 4]], 2.2, c[1]);
        tassel(g, 5 + s * 6, -134 + s * 4, c[2], 14);
      }
    }
  },
};
