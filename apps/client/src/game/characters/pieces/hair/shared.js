import { clamp, curve, dark, ellipse, lerp, mix, p, rnd, sample, sheen } from '../../draw.js';
import { whole } from '../../sides.js';

export const hairSway = (wind, hat) => {
  const free = (list) => list.map(([x, y, c]) => [x + wind * Math.max(0, y - 6) * 0.42 + Math.sin(y * 0.045 + wind * 5) * Math.min(3, Math.max(0, y - 20) * 0.05), y - Math.abs(wind) * Math.max(0, y - 20) * 0.22, c]);
  return Object.assign((list) => free(hat ? list : close(list)), { hat, free });
};
export const hairLine = (c) => mix(c, '#120b14', 0.72);
export function lock(g, c, pts, w, { seed = 0, shine = 0.35, tip = 0.03, n = Math.max(3, Math.round(w / 1.9)), line = 0.36, root = 0.12 } = {}) {
  const N = Math.max(8, pts.length * 3);
  const s = sample(pts, N);
  const nrm = s.map((_, i) => {
    const [a, b] = [s[Math.max(0, i - 1)], s[Math.min(N, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  });
  const wide = (t) => (w / 2) * Math.min(1, root + Math.sqrt(t) * 1.45) * Math.max(tip, 1 - Math.max(0, (t - 0.5) / 0.5) ** 2.2);
  const at = (i, f) => [s[i][0] + nrm[i][0] * wide(i / N) * f, s[i][1] + nrm[i][1] * wide(i / N) * f];
  const path = curve([...s.map((_, i) => at(i, 1)), [...s[N], 1], ...s.map((_, i) => at(N - i, -1))]);
  g.paint(path, c, {
    w: 0,
    shade: [w * 0.2, w * 0.12],
    shadow: dark(c, 0.46),
    rim: 0,
    inside: () => {
      for (let k = 0; k < n; k++) {
        const f = -0.8 + (1.6 * (k + 0.5)) / n + (rnd(seed + k) - 0.5) * 0.2;
        const a = Math.floor(rnd(seed + k + 7) * N * 0.3);
        const b = N - Math.floor(rnd(seed + k + 13) * N * 0.22);
        const idx = [0, 0.33, 0.66, 1].map((u) => Math.round(lerp(a, b, u)));
        g.taper(idx.map((i) => at(i, f)), k % 3 === 1 ? sheen(c, 0.28) : dark(c, 0.6), 0.7 + rnd(seed + k + 3) * 1.1, 0.62);
      }
      for (const [b, m] of [shine].flat().entries()) {
        if (!m) continue;
        const many = Math.max(3, Math.round(n * 1.6));
        for (let k = 0; k < many; k++) {
          const r = (q) => rnd(seed + k * 3 + b * 17 + q);
          const f = -0.72 + (1.44 * (k + r(1) * 0.8)) / many;
          const mid = clamp(m + (r(2) - 0.5) * 0.13, 0.04, 0.96) * N;
          const half = N * (0.025 + r(3) * 0.055);
          const pt = (v) => {
            const u = clamp(v, 0, N);
            const [i0, i1] = [Math.floor(u), Math.min(N, Math.floor(u) + 1)];
            const [a, z] = [at(i0, f), at(i1, f)];
            return [lerp(a[0], z[0], u - i0), lerp(a[1], z[1], u - i0)];
          };
          g.taper([pt(mid - half), pt(mid), pt(mid + half)], sheen(c, 0.5 + r(4) * 0.2), 0.8 + r(5) * (0.7 + w * 0.05), 0.42);
        }
      }
    },
  });
  if (line) {
    const from = Math.round(N * 0.2);
    const side = (f) => s.slice(from).map((_, i) => at(i + from, f));
    g.line(curve([...side(1), [...s[N], 1], ...side(-1).reverse()], false), hairLine(c), g.ink * line);
  }
}
export const wave = (x, y, len, amp, turns, phase = 0, drift = 0) => {
  const out = [];
  const n = Math.max(4, Math.round(turns * 4));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push([x + drift * t + Math.sin(t * turns * 6.283 + phase) * amp * Math.min(1, 0.25 + t * 1.6), y + len * t]);
  }
  return out;
};
export function braid(g, c, pts, r, tie) {
  const s = sample(pts, 40);
  const len = s.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - s[i - 1][0], q[1] - s[i - 1][1]) : 0), 0);
  const n = Math.round(len / (r * 0.86));
  const [ex, ey] = pts.at(-1);
  lock(g, c, [[ex, ey - 4], [ex + 1, ey + r * 1.4], [ex - 1, ey + r * 3]], r * 1.7, { seed: 3, shine: 0 });
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const [x, y] = s[Math.round(t * 40)];
    const q = r * (1 - t * 0.35);
    const d = i % 2 ? 1 : -1;
    const path = curve([[x - d * q * 0.75, y - q * 0.75], [x + d * q * 0.5, y - q * 0.7], [x + d * q * 1.12, y + q * 0.1], [x + d * q * 0.5, y + q * 0.8], [x - d * q * 0.5, y + q * 0.62], [x - d * q * 0.95, y - q * 0.1]]);
    g.paint(path, c, {
      w: 0.5,
      line: hairLine(c),
      shade: [q * 0.24, q * 0.3],
      shadow: dark(c, 0.46),
      inside: () => {
        for (let k = 0; k < 4; k++) g.taper([[x - d * q * 0.8, y - q * 0.7 + k * q * 0.3], [x + d * q * 0.2, y - q * 0.45 + k * q * 0.36], [x + d * q * 0.9, y + q * (0.05 + k * 0.2)]], k === 1 ? sheen(c, 0.56) : dark(c, 0.55), 0.7 + (k === 1 ? 0.6 : 0), 0.65);
      },
    });
  }
  g.paint(ellipse(ex, ey - 1, r * 0.66, r * 0.4), tie, { w: 0.45, shade: [2, 1] });
}
export const close = (q) => q.map(([x, y, k]) => {
  const [dx, dy] = [x + 2, y + 8];
  const far = Math.hypot(dx / 44, dy / 48);
  if (far < 0.84) return [x, y, k];
  const pull = lerp(1, (0.84 + (far - 0.84) * 0.42) / far, clamp((46 - y) / 44, 0, 1));
  return [-2 + dx * pull, -8 + dy * pull, k];
});
export const bare = (S) => Object.assign((list) => S.free(close(list)), { free: S.free });
export const shaved = (c) => mix(c, '#7a6262', 0.16);
export function stubbleCap(g, c, path, n, seed = 0, open = 0) {
  g.paint(curve(path), shaved(c), {
    w: open ? 0 : 0.6,
    line: hairLine(c),
    shade: [6, 5],
    inside: () => {
      for (let i = 0; i < n; i++) {
        const [x, y] = [-46 + rnd(i + seed) * 90, -60 + rnd(i + seed + 300) * 100];
        g.taper([[x, y], [x + 0.9, y + 2.6]], dark(c, 0.45), 0.8, 0.62);
      }
    },
  });
  if (open) g.line(curve(path.slice(0, path.length - open + 1), false), hairLine(c), g.ink * 0.6);
}
export const shortBack = (g, c) => stubbleCap(g, c, p('-6,-50 -28,-47 -39,-28 -41,-8 -37,10 -29,24 -17,32 -4,30 0,0'), 150, 60);
export const shortSide = (g, c) => {
  stubbleCap(g, c, p('-12,-40 -28,-46 -39,-28 -41,-8! -33,-3 -30,-8.6 -24,-9 -19.6,-18'), 110, 0, 5);
  hairline(g, shaved(c), (q) => q, '-19,-18 -23,-10 -29,-8.4 -32,-2', [-40, -28], { n: 24, long: 5, a: 0.75 });
};
export const underHat = (hat, [x, y, r], right = Infinity) => (!hat || y >= 0 ? [x, y, r] : x < -40 || x > right ? [x * 0.82, Math.max(y, -14 + (Math.abs(x) % 9)), r * 0.86] : [x, Math.max(y, -30), Math.min(r, 9)]);
const flat = ([x, y, k]) => [x > 24 ? x * lerp(0.84, 1.03, clamp((y + 44) / 34, 0, 1)) : x * (y < 12 ? 0.88 : 0.94), y < 12 ? 12 + (y - 12) * 0.82 : y, k];
export const lay = (S, q) => S(S.hat ? q.map(flat) : q);
export const between = (a, b, t) => a.map((q, i) => [lerp(q[0], b[i][0], t), lerp(q[1], b[i][1], t)]);
export function flow(g, c, S, a, b, n, w, { seed = 0, tail, line = 0.3, root = 0.42, tip, shine = [0.16, 0.6], tone = 0.09, flip } = {}) {
  const [A, B] = [p(a), p(b)];
  for (let k = 0; k < n; k++) {
    const i = flip ? n - 1 - k : k;
    const t = n > 1 ? i / (n - 1) : 0;
    const q = between(A, B, t).map(([x, y], j) => [x + (rnd(seed + i * 5 + j) - 0.5) * 2.4, y + (rnd(seed + i * 7 + j) - 0.5) * 2.4]);
    const end = q.at(-1);
    const more = tail ? tail(end, i, t).slice(1) : [];
    const col = [c, sheen(c, tone), dark(c, tone)][(i + seed) % 3];
    lock(g, col, lay(S, [...q, ...more]), w * (0.9 + rnd(seed + i * 3) * 0.22), { seed: seed + i * 13, line, root, tip, shine });
  }
}
export const under = (g, c, S, path, k = 0.3) => g.fill(curve(lay(S, p(path))), dark(c, k));
export function hairline(g, c, S, edge, to, { n = 26, long = 13, seed = 0, a = 0.8 } = {}) {
  const e = sample(lay(S, p(edge)), n);
  const [[tx, ty]] = lay(S, [to]);
  e.forEach(([x, y], i) => {
    const d = Math.hypot(tx - x, ty - y) || 1;
    const [ux, uy] = [(tx - x) / d, (ty - y) / d];
    const l = long * (0.7 + rnd(seed + i) * 0.6);
    const o = 1 + rnd(seed + i + 40) * 3;
    g.taper([[x - ux * o, y - uy * o], [x + ux * l * 0.4 + (rnd(seed + i + 9) - 0.5) * 2, y + uy * l * 0.4], [x + ux * l, y + uy * l]], i % 4 === 1 ? sheen(c, 0.2) : dark(c, 0.2), 1.5 + rnd(seed + i + 3) * 1.3, a);
  });
}
export const wisps = (g, c, S, list, w = 1.3) => {
  for (const q of list) g.taper(lay(S, p(q)), dark(c, 0.12), w, 0.9);
};
export const SKULL = '14,-66 -14,-72 -40,-60 -53,-36 -55,-4 -48,22 -30,24 -27,4 -20,-16 -4,-31 15,-37 26,-32 34.6,-14 34,8 38,20 49,14 51,-24 44,-50 30,-65';
export const NEAR = ['13,-65 -14,-73 -41,-61 -55,-36 -58,-6 -55,20', '16,-43 5,-38 -9,-28 -20,-12 -26,7 -28,27'];
export const FAR = ['16,-65 32,-66 46,-50 52,-26 52,0 48,22', '17,-43 26,-37 34,-26 39.5,-10 42,8 41,24'];
export const SIDEFAR = ['25,-64 38,-60 48,-44 52,-22 52,2 48,24', '28,-43 34,-36 39,-24 42,-8 43,8 41,24'];
export const BACK = ['-3,-68 -32,-68 -53,-43 -58,-8 -55,20', '4,-68 29,-66 46,-43 50,-8 46,20'];
export function fringe(g, c, S, seed = 0, low = -15) {
  under(g, c, S, `12,-62 -8,-52 -21,-32 -24,-16 -10,${low - 4} 14,${low - 5} 36,${low - 1} 36,-30 26,-52`, 0.22);
  const tips = [[-25, 4], [38, 0], [-20, -9], [34, -12], [-12, -15], [27, -15], [-3, -14], [19, -16], [5, -16], [12, -14]];
  tips.forEach(([x, y], i) => lock(g, [c, sheen(c, 0.08), dark(c, 0.07)][i % 3], lay(S, [[11 + x * 0.1, -64], [9 + x * 0.58, -50], [2 + x * 0.98, -31], [x, y + low + 15]]), 11.5, { seed: seed + 300 + i * 7, root: 0.5, line: 0.26, shine: 0.42, tip: 0.12 }));
}
export function pulled(g, c, S, edge, to, { n = 11, w = 14, seed = 0, lift = 1.2, soft = true } = {}) {
  const e = sample(p(edge), n - 1);
  e.forEach(([x, y], i) => {
    const m = [(x + to[0]) / 2, (y + to[1]) / 2];
    const q = [[x, y], [-3 + (lerp(x, m[0], 0.55) + 3) * lift, -10 + (lerp(y, m[1], 0.55) + 10) * lift], [-3 + (lerp(m[0], to[0], 0.4) + 3) * lift * 0.97, -10 + (lerp(m[1], to[1], 0.4) + 10) * lift * 0.97], to];
    lock(g, [c, sheen(c, 0.08), dark(c, 0.08)][i % 3], lay(S, q), w, { seed: seed + i * 11, root: 0.3, tip: 0.45, line: 0.26, shine: 0.42 });
  });
  if (soft) hairline(g, c, S, edge, to, { n: n * 3, seed });
}
export const framing = (g, c, S, seed = 0) => {
  lock(g, c, lay(S, p('8,-60 -8,-42 -20,-20 -24,6 -20,26 -25,48')), 9, { seed: seed + 5, root: 0.4, line: 0.28, shine: [0.25, 0.66] });
  lock(g, sheen(c, 0.08), lay(S, p('8,-58 -4,-38 -14,-20 -18,0 -16,18')), 4.6, { seed: seed + 6, root: 0.4, line: 0.24 });
  lock(g, c, lay(S, p('12,-60 28,-46 37,-24 40,2 37,22 41,40')), 7, { seed: seed + 8, root: 0.4, line: 0.28, shine: [0.25, 0.66] });
  wisps(g, c, S, ['14,-58 27,-40 33,-20 34,-4', '-26,8 -30,22 -26,36']);
};
export const centred = (half) => whole(half).map(([x, y, k]) => [x - 4, y, k]);
export const NAPE = centred('0,-44 -36,-36 -38,-6 -32,16 -19,30 0,33');
export function coil(g, c, S, x, y, r) {
  const at = (a, q) => [x + Math.cos(a) * r * q, y + Math.sin(a) * r * q * 0.94];
  g.fill(curve(S(Array.from({ length: 10 }, (_, i) => at(i * 0.628, 0.94)))), dark(c, 0.34));
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.4;
    const q = i < 6 ? 0.74 : 0.36;
    lock(g, [c, sheen(c, 0.09), dark(c, 0.09)][i % 3], S([0, 0.55, 1.1, 1.65, 2.2].map((u) => at(a + u, q + Math.sin(u * 1.4) * 0.1))), r * 0.6, { seed: i * 9, root: 0.35, tip: 0.2, line: 0.32, shine: 0.45 });
  }
}
