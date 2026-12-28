/* global Path2D */
export const INK = '#191722';

const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const cache = new Map();
export function mix(a, b, t) {
  const key = a + b + t;
  let hit = cache.get(key);
  if (!hit) {
    const [p, q] = [parse(a), parse(b)];
    hit = '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('');
    cache.set(key, hit);
  }
  return hit;
}
const depths = new Map();
const depth = (c) => {
  let hit = depths.get(c);
  if (hit === undefined) {
    const [r, g, b] = parse(c);
    hit = Math.min(1, Math.max(0, ((r * 0.3 + g * 0.59 + b * 0.11) / 255 - 0.08) / 0.24));
    depths.set(c, hit);
  }
  return hit;
};
export const dark = (c, t = 0.34) => mix(c, mix('#0b0a10', '#1d1838', depth(c)), t);
const sheens = new Map();
export function sheen(c, t = 0.6) {
  const key = c + t;
  if (!sheens.has(key)) sheens.set(key, '#' + parse(c).map((v, i) => Math.round(Math.min(255, v * (1 + t) + [30, 22, 18][i] * t)).toString(16).padStart(2, '0')).join(''));
  return sheens.get(key);
}
export const light = (c, t = 0.22) => mix(c, '#fff3da', t * (0.4 + 0.6 * depth(c)));

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (t) => t * t * (3 - 2 * t);

export function curve(points, closed = true, tension = 1) {
  const path = new Path2D();
  const n = points.length;
  const k = tension / 6;
  const end = closed ? n : n - 1;
  path.moveTo(points[0][0], points[0][1]);
  for (let i = 0; i < end; i++) {
    const p1 = points[i];
    const p0 = i ? points[i - 1] : closed ? points[n - 1] : p1;
    const p2 = i + 1 < n ? points[i + 1] : points[0];
    const p3 = i + 2 < n ? points[i + 2] : closed ? points[(i + 2) % n] : points[n - 1];
    const a = p1[2] ? 0 : k;
    const b = p2[2] ? 0 : k;
    path.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * a, p1[1] + (p2[1] - p0[1]) * a, p2[0] - (p3[0] - p1[0]) * b, p2[1] - (p3[1] - p1[1]) * b, p2[0], p2[1]);
  }
  if (closed) path.closePath();
  return path;
}
export const svg = (d) => new Path2D(d);
export function ellipse(x, y, rx, ry = rx, rot = 0) {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot, 0, 7);
  return p;
}

const parsed = new Map();
export function p(text) {
  let hit = parsed.get(text);
  if (!hit) {
    hit = text.trim().split(/\s+/).map((q) => {
        const [x, y] = q.replace('!', '').split(',').map(Number);
        return q.endsWith('!') ? [x, y, 1] : [x, y];
      });
    parsed.set(text, hit);
  }
  return hit;
}
export const rnd = (i) => {
  const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return v - Math.floor(v);
};

const SOFT = { fine: [[3, 2.6, 2.25, 1.9, 1.55, 1.25, 0.95, 0.65, 0.38], 0.074], quick: [[2.8, 2, 1.3, 0.7], 0.16] };

export const clipped = (ctx, path, fn, ...rule) => {
  ctx.save();
  ctx.clip(path, ...rule);
  fn();
  ctx.restore();
};
export class Brush {
  constructor(ctx, ink = 2.6) {
    this.ctx = ctx;
    this.ink = ink;
  }
  paint(path, color, { shade = [7, 5], w = 1, line = mix(color, INK, 0.84), inside, shadow = dark(color), rim = 0.3, soft = 1 } = {}) {
    const { ctx } = this;
    ctx.save();
    ctx.save();
    ctx.clip(path);
    ctx.fillStyle = shade ? mix(color, shadow, 0.62) : color;
    ctx.fill(path);
    ctx.lineJoin = 'round';
    if (shade) {
      const alpha = ctx.globalAlpha;
      const [x, y] = shade;
      ctx.translate(-x, -y);
      ctx.fillStyle = color;
      ctx.fill(path);
      const d = Math.hypot(x, y);
      const [steps, strength] = this.ink < 3 ? SOFT.fine : SOFT.quick;
      ctx.strokeStyle = shadow;
      ctx.globalAlpha = alpha * strength * soft;
      for (const k of steps) {
        ctx.lineWidth = d * 2 * k;
        ctx.stroke(path);
      }
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      if (rim) {
        ctx.translate(x * 0.24, y * 0.3);
        ctx.strokeStyle = light(color, 0.5);
        ctx.globalAlpha = alpha * rim * 0.5;
        ctx.lineWidth = d * 0.75;
        ctx.stroke(path);
        ctx.lineWidth = d * 0.36;
        ctx.stroke(path);
        ctx.globalAlpha = alpha;
        ctx.translate(-x * 0.24, -y * 0.3);
      }
    }
    inside?.();
    ctx.restore();
    if (w) {
      ctx.lineWidth = this.ink * w;
      ctx.strokeStyle = line;
      ctx.lineJoin = 'round';
      ctx.stroke(path);
    }
    ctx.restore();
  }
  soft(x, y, rx, ry, color, alpha = 1, rot = 0) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(rx, ry);
    ctx.globalAlpha *= alpha;
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, color);
    gr.addColorStop(0.45, color + '8c');
    gr.addColorStop(1, color + '00');
    ctx.fillStyle = gr;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  fill(path, color, alpha = 1) {
    const { ctx } = this;
    const before = ctx.globalAlpha;
    ctx.globalAlpha = before * alpha;
    ctx.fillStyle = color;
    ctx.fill(path);
    ctx.globalAlpha = before;
  }
  line(path, color = INK, w = 1.8, alpha = 1) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.stroke(path);
    ctx.restore();
  }
  taper(points, color = INK, w = 3, alpha = 1) {
    const s = sample(points, Math.min(10, points.length * 3 - 3));
    const n = s.length;
    const out = new Array(n * 2);
    for (let i = 0; i < n; i++) {
      const [x, y] = s[i];
      const q = s[i + 1 < n ? i + 1 : i];
      const o = s[i ? i - 1 : 0];
      const [dx, dy] = [q[0] - o[0], q[1] - o[1]];
      const r = ((Math.sin((Math.PI * (i + 0.6)) / (n + 0.2)) * w) / 2 + 0.25) / (Math.hypot(dx, dy) || 1);
      out[i] = [x - dy * r, y + dx * r];
      out[n * 2 - 1 - i] = [x + dy * r, y - dx * r];
    }
    this.fill(curve(out), color, alpha);
  }
  at(x, y, rot, sx, sy, fn) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    fn();
    ctx.restore();
  }
}

export function sample(points, n) {
  const out = [];
  const m = points.length - 1;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * m;
    const k = Math.min(Math.floor(t), m - 1);
    const u = t - k;
    const [a, b, c, d] = [points[k ? k - 1 : 0], points[k], points[k + 1], points[Math.min(k + 2, m)]];
    const [u2, u3] = [u * u, u * u * u];
    const [wa, wb, wc, wd] = [(2 * u2 - u - u3) / 2, (2 - 5 * u2 + 3 * u3) / 2, (u + 4 * u2 - 3 * u3) / 2, (u3 - u2) / 2];
    out.push([a[0] * wa + b[0] * wb + c[0] * wc + d[0] * wd, a[1] * wa + b[1] * wb + c[1] * wc + d[1] * wd]);
  }
  return out;
}
export function unloop(q) {
  for (let i = 0; i < q.length - 3; i++) for (let j = q.length - 2; j > i + 1; j--) {
    const [a, b, c, d] = [q[i], q[i + 1], q[j], q[j + 1]];
    const k = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
    if (!k) continue;
    const u = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / k;
    const v = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / k;
    if (u < 0 || u > 1 || v < 0 || v > 1) continue;
    return [...q.slice(0, i + 1), [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 1], ...q.slice(j + 1)];
  }
  return q;
}

const between = (radius, t) => {
  let k = radius.findIndex((q) => q[0] >= t);
  if (k < 0) k = radius.length - 1;
  const [a, b] = [radius[Math.max(0, k - 1)], radius[k]];
  return [a, b, a === b ? 0 : clamp((t - a[0]) / (b[0] - a[0]), 0, 1)];
};
export class Limb {
  constructor(a, b, c) {
    Object.assign(this, { a, b, c });
  }
  point(t) {
    const { a, b, c } = this;
    const on = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
    const soft = 0.2;
    if (t <= 1 - soft) return on(a, b, t);
    if (t >= 1 + soft) return on(b, c, t - 1);
    const u = (t - 1 + soft) / (2 * soft);
    const p = on(a, b, 1 - soft);
    const q = on(b, c, soft);
    return on(on(p, b, u), on(b, q, u), u);
  }
  dir(t) {
    const p = this.point(t - 0.03);
    const q = this.point(t + 0.03);
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  }
  off(t, r) {
    const p = this.point(t);
    const d = this.dir(t);
    return [p[0] - d[1] * r, p[1] + d[0] * r];
  }
  tube(t0, t1, radius, cap = 0.35, capTop = cap) {
    const r = (t, side) => {
      let i = radius.findIndex((k) => k[0] >= t);
      if (i < 0) i = radius.length - 1;
      const q = radius[i];
      const p = radius[Math.max(0, i - 1)];
      const u = q[0] === p[0] ? 0 : clamp((t - p[0]) / (q[0] - p[0]), 0, 1);
      const v = (k) => (side > 0 ? k[1] : (k[2] ?? k[1]));
      return lerp(v(p), v(q), smooth(u));
    };
    const n = Math.max(4, Math.round((t1 - t0) * 9));
    const left = [];
    const right = [];
    for (let i = 0; i <= n; i++) {
      const t = lerp(t0, t1, i / n);
      left.push(this.off(t, r(t, 1)));
      right.unshift(this.off(t, -r(t, -1)));
    }
    const end = this.point(t1);
    const ed = this.dir(t1);
    const start = this.point(t0);
    const sd = this.dir(t0);
    const er = r(t1, 1) * cap;
    const sr = r(t0, 1) * capTop;
    left[n].push(1);
    right[0].push(1);
    const dome = (side) => {
      const k = r(t0, side) * side;
      return [start[0] - sd[0] * sr * 0.72 - sd[1] * k * 0.74, start[1] - sd[1] * sr * 0.72 + sd[0] * k * 0.74];
    };
    if (capTop > 0.5) {
      left.unshift(dome(1));
      right.push(dome(-1));
    }
    return curve([...unloop(left), [end[0] + ed[0] * er, end[1] + ed[1] * er], ...unloop(right), [start[0] - sd[0] * sr, start[1] - sd[1] * sr]]);
  }
  rim(t0, t1, radius, side, n = 12) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = lerp(t0, t1, i / n);
      const [a, b, u] = between(radius, t);
      const v = (q) => (side > 0 ? q[1] : (q[2] ?? q[1]));
      out.push(this.off(t, side * lerp(v(a), v(b), smooth(u))));
    }
    return unloop(out);
  }
  edge(t0, t1, radius, side) {
    const out = [];
    for (let i = 0; i <= 12; i++) {
      const t = lerp(t0, t1, i / 12);
      const [a, b, u] = between(radius, t);
      out.push(this.off(t, side * lerp(a[1], b[1], smooth(u))));
    }
    return curve(unloop(out), false);
  }
  ring(t, r, bulge = 0.35) {
    const p = this.off(t, r);
    const q = this.off(t, -r);
    const m = this.point(t);
    const d = this.dir(t);
    return curve([p, [m[0] + d[0] * r * bulge, m[1] + d[1] * r * bulge], q], false);
  }
}
