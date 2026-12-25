import { curve, dark, ellipse, INK, light, mix, rnd, sample, sheen } from './draw.js';

const off = (list, x, y) => list.map(([a, b]) => [a + x, b + y]);

export function fold(g, c, pts, w = 2.6) {
  g.taper(off(pts, 1.4, 1.2), dark(c, 0.5), w * 3.2, 0.2);
  g.taper(off(pts, 0.6, 0.5), dark(c, 0.5), w * 1.7, 0.36);
  g.taper(pts, dark(c, 0.72), w * 0.52, 0.85);
  g.taper(off(pts, -w * 0.8, -w * 0.72), light(c, 0.45), w * 0.9, 0.3);
}
export const folds = (g, c, list, w) => list.forEach((q) => fold(g, c, q, w));

export function seam(g, c, pts, { thread = light(c, 0.42), gap = 3, stitches = true, w = 1 } = {}) {
  g.line(curve(pts, false), dark(c, 0.72), 1.1 * w, 0.85);
  g.line(curve(off(pts, 0.9, 0.7), false), light(c, 0.35), 0.7 * w, 0.4);
  if (stitches) stitch(g, off(pts, gap, 0), thread, w);
}
export function stitch(g, pts, color, w = 1, on = 2.6, space = 2.2) {
  const { ctx } = g;
  ctx.save();
  ctx.setLineDash([on, space]);
  g.line(curve(pts, false), color, 0.95 * w, 0.85);
  ctx.restore();
}

export function along(pts, step, fn) {
  let total = 0;
  const s = sample(pts, 48);
  s.forEach((q, i) => i && (total += Math.hypot(q[0] - s[i - 1][0], q[1] - s[i - 1][1])));
  const n = Math.max(1, Math.round(total / step));
  for (let i = 0; i < n; i++) {
    const k = ((i + 0.5) / n) * 48;
    const a = s[Math.floor(k)];
    const b = s[Math.min(48, Math.floor(k) + 1)];
    const u = k % 1;
    fn(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0]), i);
  }
}
export function trim(g, pts, h, c, thread, kind = 'vine') {
  g.line(curve(pts, false), mix(c, INK, 0.7), h + 1.6);
  g.line(curve(pts, false), c, h);
  g.line(curve(off(pts, 0, -h * 0.4), false), light(c, 0.3), h * 0.14, 0.7);
  const lit = light(thread, 0.4);
  along(pts, kind === 'dots' ? h * 0.8 : h * 1.25, (x, y, a, i) => g.at(x, y, a, h / 10, h / 10, () => {
    const up = i % 2 ? 1 : -1;
    if (kind === 'vine') {
      g.taper([[-6.4, 0], [-2, up * 2.6], [2.6, up * 1.6], [6.4, 0]], thread, 1.5);
      g.fill(ellipse(-0.5, -up * 1.6, 2.2, 1.2, up * 0.7), thread);
      g.fill(ellipse(-0.8, -up * 1.8, 1, 0.5, up * 0.7), lit);
    } else if (kind === 'dots') {
      g.fill(ellipse(0, 0.4, 2.3), dark(c, 0.6));
      g.fill(ellipse(0, 0, 2.1), thread);
      g.fill(ellipse(-0.6, -0.7, 0.8), lit);
    } else if (kind === 'cross') {
      g.line(curve([[-3, -3], [3, 3]], false), thread, 1.5);
      g.line(curve([[-3, 3], [3, -3]], false), lit, 1.5);
    } else {
      g.fill(curve([[-3.6, 0, 1], [0, -3.4, 1], [3.6, 0, 1], [0, 3.4, 1]]), thread);
      g.fill(curve([[-1.4, 0, 1], [0, -1.4, 1], [1.4, 0, 1], [0, 1.4, 1]]), c);
    }
  }),
  );
}
export function lace(g, pts, h, c = '#f3ece0', side = 1) {
  along(pts, h * 0.95, (x, y, a) => g.at(x, y, a, 1, side, () => {
    g.paint(curve([[-h * 0.55, -h * 0.2, 1], [h * 0.55, -h * 0.2, 1], [h * 0.5, h * 0.55], [0, h * 0.95], [-h * 0.5, h * 0.55]]), c, { w: 0.34, shade: [0.8, 1], rim: 0 });
    for (const [q, w] of [[-0.24, 0.42], [0.24, 0.42], [0, 0.68]]) g.fill(ellipse(q * h, w * h, h * 0.09), dark(c, 0.55), 0.75);
  }),
  );
}

export function fur(g, points, rad, c, seed = 0) {
  let total = 0;
  points.forEach((q, i) => i && (total += Math.hypot(q[0] - points[i - 1][0], q[1] - points[i - 1][1])));
  const n = Math.max(4, Math.round(total / (rad * 0.62)));
  const s = sample(points, n);
  const frame = (i) => {
    const [a, b] = [s[Math.max(0, i - 1)], s[Math.min(n, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const out = [];
  const inn = [];
  s.forEach((q, i) => {
    const [tx, ty] = frame(i);
    const [nx, ny] = [-ty, tx];
    const e = i === 0 || i === n ? 0.62 : 1;
    const put = (k, u, sharp) => [q[0] + nx * rad * k * e + tx * rad * u, q[1] + ny * rad * k * e + ty * rad * u + rad * 0.08, ...(sharp ? [1] : [])];
    const [j, h] = [rnd(i + seed * 9), rnd(i + seed * 5 + 40)];
    out.push(put(0.9, -0.14), put(1.12 + j * 0.24, 0.34 + j * 0.16, true));
    inn.unshift(put(-1.1 - h * 0.24, 0.34 + h * 0.16, true), put(-0.88, -0.14));
  });
  g.paint(curve([...out, ...inn]), c, {
    w: 0.5,
    shade: [rad * 0.24, rad * 0.34],
    shadow: dark(mix(c, '#7d7396', 0.28), 0.24),
    rim: 0.5,
    inside: () => {
      const tones = [dark(c, 0.36), light(c, 0.55), dark(c, 0.24), light(c, 0.7), dark(c, 0.5)];
      s.forEach((q, i) => {
        const [tx, ty] = frame(i);
        for (let k = 0; k < 6; k++) {
          const v = i * 6 + k + seed * 17;
          const [f, u] = [rnd(v) * 1.9 - 0.95, rnd(v + 200) - 0.5];
          const [x, y] = [q[0] - ty * rad * f + tx * rad * u, q[1] + tx * rad * f + ty * rad * u];
          const l = rad * (0.42 + rnd(v + 80) * 0.4);
          const [dx, dy] = [(-ty * f * 0.55 + tx * 0.45) * l, (tx * f * 0.55 + ty * 0.45 + 0.4) * l];
          g.taper([[x, y], [x + dx * 0.55 + dy * 0.12, y + dy * 0.45], [x + dx, y + dy]], tones[(v + i) % 5], rad * 0.12, 0.62);
        }
      });
    },
  });
}

export const GOLD = '#d5a044';
export const SILVER = '#b4bcc8';
export function button(g, x, y, c = GOLD, r = 3.2) {
  g.fill(ellipse(x + r * 0.35, y + r * 0.5, r * 1.06), '#120e18', 0.35);
  g.paint(ellipse(x, y, r), c, { w: 0.42, shade: [r * 0.4, r * 0.5], shadow: dark(c, 0.46), rim: 0.6 });
  g.line(ellipse(x, y, r * 0.62), dark(c, 0.45), 0.55, 0.8);
  g.fill(ellipse(x - r * 0.36, y - r * 0.42, r * 0.28), '#fffbe8', 0.95);
}
export const stud = (g, x, y, c = GOLD, r = 1.7) => {
  g.fill(ellipse(x + 0.4, y + 0.6, r * 1.15), '#120e18', 0.5);
  g.fill(ellipse(x, y, r), dark(c, 0.25));
  g.fill(ellipse(x - r * 0.2, y - r * 0.25, r * 0.66), c);
  g.fill(ellipse(x - r * 0.35, y - r * 0.4, r * 0.28), '#fffbe8');
};
export function brooch(g, x, y, r, c = GOLD, gem) {
  const { ctx } = g;
  g.fill(ellipse(x + 1.6, y + 2.4, r * 1.04), '#0e0a14', 0.4);
  g.line(ellipse(x, y, r * 0.8), mix(c, INK, 0.75), r * 0.52);
  g.line(ellipse(x, y, r * 0.8), dark(c, 0.3), r * 0.42);
  g.line(ellipse(x - r * 0.04, y - r * 0.05, r * 0.8), c, r * 0.28);
  g.line(ellipse(x - r * 0.05, y - r * 0.08, r * 0.86), sheen(c, 0.55), r * 0.07, 0.9);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.283;
    g.line(curve([[x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.68], [x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94]], false), dark(c, 0.62), r * 0.045, 0.8);
  }
  g.taper([[x - r * 1.25, y + r * 0.5], [x, y], [x + r * 1.3, y - r * 0.55]], mix(c, INK, 0.7), r * 0.3);
  g.taper([[x - r * 1.2, y + r * 0.47], [x, y - r * 0.02], [x + r * 1.22, y - r * 0.53]], sheen(c, 0.3), r * 0.16);
  if (gem) gemstone(g, x, y, r * 0.4, gem);
  void ctx;
}
export function gemstone(g, x, y, r, c) {
  g.paint(ellipse(x, y, r, r * 1.12), c, { w: 0.4, shade: [r * 0.4, r * 0.5], shadow: dark(c, 0.55) });
  g.fill(curve([[x - r * 0.5, y + r * 0.2], [x, y + r * 0.75], [x + r * 0.55, y + r * 0.2], [x, y + r * 0.45]]), sheen(c, 0.9), 0.65);
  g.fill(ellipse(x - r * 0.35, y - r * 0.45, r * 0.26, r * 0.2), '#ffffff', 0.95);
}
export function buckle(g, x, y, w, h, c = GOLD, rot = 0) {
  g.at(x, y, rot, 1, 1, () => {
    const q = (k) => curve([[-w / 2 + k, -h / 2 + k * 1.2], [0, -h / 2 + k * 0.8], [w / 2 - k, -h / 2 + k * 1.2], [w / 2 - k * 0.7, 0], [w / 2 - k, h / 2 - k * 1.2], [0, h / 2 - k * 0.8], [-w / 2 + k, h / 2 - k * 1.2], [-w / 2 + k * 0.7, 0]]);
    g.line(q(1.4), mix(c, INK, 0.75), 4.4);
    g.line(q(1.4), dark(c, 0.25), 3.1);
    g.line(q(1.1), sheen(c, 0.35), 1.1);
    g.line(curve([[-w / 2, 0.6], [w * 0.36, 0.6]], false), mix(c, INK, 0.75), 3);
    g.line(curve([[-w / 2, 0.2], [w * 0.36, 0.2]], false), sheen(c, 0.2), 1.6);
  });
}
export function worn(g, c, x, y, w, h, seed = 0, n = 12) {
  for (let i = 0; i < n; i++) {
    const [a, b] = [x + rnd(i + seed) * w, y + rnd(i + seed + 60) * h];
    if (i % 4 === 0) g.soft(a, b, 6 + rnd(i) * 7, 4 + rnd(i + 5) * 5, i % 8 ? sheen(c, 0.4) : dark(c, 0.6), 0.34);
    const d = rnd(i + seed + 9) * 2 - 1;
    g.taper([[a, b], [a + 3, b + d * 3], [a + 6 + rnd(i) * 5, b + d * 5]], i % 2 ? dark(c, 0.6) : sheen(c, 0.45), 0.8, 0.5);
  }
}
export function knit(g, c, x, y, w, h, s = 5) {
  const d = dark(c, 0.42);
  const { ctx } = g;
  ctx.save();
  ctx.globalAlpha *= 0.55;
  ctx.strokeStyle = d;
  ctx.lineWidth = s * 0.16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let q = y; q < y + h; q += s * 0.8) for (let u = x; u < x + w; u += s) {
    ctx.moveTo(u, q);
    ctx.lineTo(u + s / 2, q + s * 0.55);
    ctx.lineTo(u + s, q);
  }
  ctx.stroke();
  ctx.restore();
}
export function rope(g, pts, w, c) {
  g.line(curve(pts, false), mix(c, INK, 0.75), w + 1.3);
  g.line(curve(pts, false), c, w);
  along(pts, w * 0.85, (x, y, a) => g.at(x, y, a, 1, 1, () => g.taper([[-w * 0.4, w * 0.46], [0, 0], [w * 0.4, -w * 0.46]], dark(c, 0.6), w * 0.24, 0.9)));
  g.line(curve(off(pts, -w * 0.1, -w * 0.22), false), light(c, 0.5), w * 0.16, 0.6);
}
