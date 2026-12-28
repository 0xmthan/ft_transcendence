import { clamp, clipped, curve, dark, ellipse, lerp, light, Limb, rnd, sample, smooth } from './draw.js';
import { fold } from './cloth.js';

const EDGE = {
  male: {
    front: [[-194, -13, 14], [-181, -33, 29], [-166, -49, 42], [-146, -52, 49], [-124, -50, 48], [-98, -43, 42], [-66, -37, 35], [-40, -38, 36], [-12, -41, 39], [22, -39, 38]],
    back: [[-194, -14, 13], [-181, -30, 33], [-166, -43, 49], [-146, -49, 52], [-124, -48, 50], [-98, -42, 43], [-66, -36, 37], [-40, -37, 38], [-12, -40, 42], [22, -38, 39]],
  },
  female: {
    front: [[-194, -10, 11], [-181, -23, 22], [-166, -36, 33], [-147, -36.5, 43], [-129, -36, 51.5], [-113, -34, 47], [-99, -30, 34], [-66, -25, 22.5], [-42, -35, 31], [-16, -48, 42], [22, -44, 39]],
    back: [[-194, -11, 10], [-181, -22, 23], [-166, -33, 36], [-147, -36, 39], [-129, -36, 43], [-113, -34, 39], [-99, -30, 31], [-66, -23.5, 25], [-42, -32, 35], [-16, -43, 48], [22, -40, 43]],
  },
  even: {
    front: [[-194, -11, 11], [-181, -23, 23], [-166, -35, 35], [-147, -38.5, 38.5], [-129, -41, 41], [-113, -38, 38], [-99, -31.5, 31.5], [-66, -24.5, 24.5], [-42, -33.5, 33.5], [-16, -45, 45], [22, -42, 42]],
  },
  evenLoose: {
    front: [[-194, -11, 11], [-181, -23, 23], [-166, -34.5, 34.5], [-147, -37.5, 37.5], [-129, -39.5, 39.5], [-113, -38.5, 38.5], [-99, -37, 37], [-66, -37, 37], [-42, -40, 40], [-16, -45, 45], [22, -42, 42]],
  },
  loose: {
    front: [[-194, -10, 11], [-181, -23, 22], [-166, -36, 33], [-147, -38, 42.5], [-129, -39, 50.5], [-113, -39.5, 49], [-99, -39.5, 43.5], [-66, -41, 37.5], [-42, -44.5, 38.5], [-16, -48, 42], [22, -44, 39]],
    back: [[-194, -11, 10], [-181, -22, 23], [-166, -33, 36], [-147, -37.5, 39.5], [-129, -39, 43], [-113, -38.5, 42], [-99, -37.5, 41], [-66, -37, 41.5], [-42, -39.5, 44.5], [-16, -43, 48], [22, -40, 43]],
  },
};
const loose = (r) => r.loose && r.sex === 'female';
const even = (r) => r.even && r.sex === 'female';
export function edges(r) {
  const k = EDGE[even(r) ? (loose(r) ? 'evenLoose' : 'even') : loose(r) ? 'loose' : r.sex][r.view];
  const at = (y, side) => {
    let i = k.findIndex((e) => e[0] >= y);
    if (i < 0) i = k.length - 1;
    const [p, q] = [k[Math.max(0, i - 1)], k[i]];
    return p === q ? p[side] : lerp(p[side], q[side], smooth(clamp((y - p[0]) / (q[0] - p[0]), 0, 1)));
  };
  if (r.even && !even(r)) {
    const half = (y) => (at(y, 2) - at(y, 1)) / 2;
    return { L: (y) => -half(y), R: half };
  }
  return { L: (y) => at(y, 1), R: (y) => at(y, 2) };
}

const LEVELS = [-194, -181, -166, -147, -129, -113, -98, -82, -66, -42, -15, 22];
export function trunk(r, y0, y1, grow = 0, top = [], bottom = []) {
  const e = edges(r);
  const ys = [y0, ...LEVELS.filter((y) => y > y0 + 6 && y < y1 - 6), y1];
  const right = ys.map((y) => [e.R(y) + grow, y]);
  const left = ys.map((y) => [e.L(y) - grow, y]).reverse();
  right[0].push(1);
  left.at(-1).push(1);
  right.at(-1).push(1);
  left[0].push(1);
  return curve([...right, ...bottom, ...left, ...top]);
}
export function shoulders(r, grow = 0) {
  const d = grow * 0.5;
  const raise = grow * 0.22;
  const L = r.sex === 'female' ? [[-14, -194], [-23, -188 - raise], [-31 - d, -178 - raise]] : [[-18, -196], [-32, -189 - raise], [-45 - d, -179 - raise]];
  const R = r.sex === 'female' ? [[16, -194.5], [24, -187.5 - raise], [32 + d, -177 - raise]] : [[21, -196], [30, -188.5 - raise], [40 + d, -178 - raise]];
  if (r.even) return { L, R: L.map(([x, y]) => [-x, y]) };
  if (r.view === 'front') return { L, R };
  const flip = (q) => q.map(([x, y]) => [-x, y]);
  return { L: flip(R), R: flip(L) };
}
export function armhole(r, side, grow, low) {
  const e = edges(r);
  const at = (y) => side * (e.R(y) + grow);
  const [neck, slope, tip] = shoulders(r, grow).R;
  const pit = -143;
  const seam = [[side * (tip[0] + 0.6), tip[1] - 3], [side * (tip[0] - 1.4), tip[1] + 3], [side * (tip[0] - 3.4), -164], [side * (tip[0] - 1.4), -152], [at(pit), pit]];
  const edge = [];
  for (let y = pit; y < low - 6; y += 12) edge.push([at(y), y]);
  edge.push([at(low), low]);
  const front = curve([[side * neck[0], neck[1] + 7, 1], [side * slope[0], slope[1] + 5], [...seam[1], 1], ...seam.slice(2, -1), ...edge, [side * (e.R(low) + grow - 24), low + 34, 1], [side * -4, low + 34, 1], [side * -4, -170, 1]].map(([x, y, corner]) => [...r.m([x, y]), corner]));
  return { front, seam, edge };
}
export function shirt(r, y1, grow, neck = [], bottom = []) {
  const e = edges(r);
  const { L, R } = shoulders(r, grow);
  const ys = [...LEVELS.filter((y) => y >= -166 && y < y1 - 6), y1];
  const wide = (y) => (y < -160 ? grow * 0.85 : grow);
  const right = ys.map((y) => [e.R(y) + wide(y), y]);
  const left = ys.map((y) => [e.L(y) - wide(y), y]).reverse();
  right.at(-1).push(1);
  left[0].push(1);
  return curve([[...R[0], 1], ...R.slice(1), ...right, ...bottom, ...left, L[2], L[1], [...L[0], 1], ...neck]);
}
export const band = (r, y, h, grow = 3, drop = 7) => {
  const e = edges(r);
  const [a, b, c, d] = [e.L(y) - grow, e.R(y) + grow, e.R(y + h) + grow, e.L(y + h) - grow];
  return curve([[a, y, 1], [(a + b) / 2, y + drop], [b, y, 1], [c, y + h, 1], [(c + d) / 2, y + h + drop], [d, y + h, 1]]);
};
const MIDDLE = [[-194, 4], [-168, 8.6], [-129, 12.4], [-99, 8.6], [-66, 5], [-15, 9], [22, 9]];
export const mid = (r, y) => {
  if (r.even) return 0;
  const e = edges(r);
  if (loose(r) && r.view === 'front') return lerp(4, 10, smooth(clamp((y + 194) / 50, 0, 1)));
  if (r.sex === 'female' && r.view === 'front') {
    const i = Math.max(1, MIDDLE.findIndex((q) => q[0] >= y));
    const [a, b] = [MIDDLE[i - 1], MIDDLE[i]];
    return lerp(a[1], b[1], smooth(clamp((y - a[0]) / (b[0] - a[0]), 0, 1)));
  }
  return lerp(e.L(y), e.R(y), r.view === 'front' ? 0.66 : 0.36);
};
export function hang(r, len, flare, { waist = -30, grow = 3 } = {}) {
  const e = edges(r);
  const { m } = r;
  const ext = (t, add, wide = 0.85) => {
    const all = ['legL', 'legR'].flatMap((k) => [r[k].limb.off(t, r.b.thigh * wide + add), r[k].limb.off(t, -r.b.thigh * wide - add)]);
    all.sort((a, b) => a[0] - b[0]);
    return [all[0], all[3]];
  };
  const wind = (r.pose.wind ?? 0) * 16 * len;
  const [l1, r1] = ext(len * 0.5, flare * 0.4 + 3, 1.02);
  const [l2, r2] = ext(len, flare);
  l2[0] += wind;
  r2[0] += wind * 0.6;
  if (!r.pose.seat && len > 0.9) {
    const floor = Math.max(l2[1], r2[1]);
    const legs = [r.legL.limb.point(0.5)[1], r.legR.limb.point(0.5)[1]];
    for (const [low1, high1, s] of [[l2, l1, -1], [r2, r1, 1]]) {
      const up = clamp((floor - low1[1] - 26) / 40, 0, 1);
      if (!up) continue;
      const hip = m([s < 0 ? e.L(-8) - grow : e.R(-8) + grow, -8]);
      low1[1] = lerp(low1[1], floor - 26, up);
      low1[0] = lerp(low1[0], hip[0] + s * (flare + 4) + wind * 1.4, up * 0.7);
      high1[0] = lerp(high1[0], lerp(hip[0], low1[0], 0.5) + s * 3, up);
      high1[1] = lerp(high1[1], Math.max(...legs), up);
    }
  }
  if (r.pose.seat === true && r.view === 'back') {
    const y = 14 + len * 29;
    const wide = 6 + len * 6;
    [l1[0], r1[0], l2[0], r2[0]] = [e.L(0) - 5, e.R(0) + 4, e.L(0) - wide, e.R(0) + wide].map((x) => x + r.pelvis[0]);
    [l1[1], r1[1], l2[1], r2[1]] = [18, 18, y, y].map((v) => v + r.pelvis[1]);
  }
  let [hl, hr] = [m([e.L(-8) - grow, -8]), m([e.R(-8) + grow, -8])];
  if (r.pose.seat && len >= 0.9) {
    const [L, R] = [r.legL.limb, r.legR.limb];
    const k = r.b.knee;
    const above = (limb, t, d) => {
      const [p, q] = [limb.off(t, d), limb.off(t, -d)];
      return p[1] < q[1] ? p : q;
    };
    if (r.pose.seat === 'ground') {
      const [x0, x1] = [Math.min(L.b[0], R.b[0]) - k - 10, Math.max(L.b[0], R.b[0]) + k + 10];
      const y = Math.max(L.c[1], R.c[1], L.b[1], R.b[1]) + 16;
      const far = L.b[0] > R.b[0] ? L : R;
      l1.splice(0, 2, Math.min(x0 + 2, hl[0] - 5), y - 34);
      hl = [hl[0] - 5, hl[1] + 4];
      l2.splice(0, 2, x0, y);
      hr = above(far, 0.6, r.b.thigh + 5);
      r1.splice(0, 2, x1 + 2, far.b[1] - 2);
      r2.splice(0, 2, x1 - 6, Math.max(far.b[1] + k + 6, y - 10));
    } else if (r.view === 'front') {
      const t = clamp(len, 1.3, 1.7);
      hr = [lerp(hr[0], L.b[0], 0.5), Math.min(L.b[1], hr[1]) - r.b.thigh * 0.72];
      r1.splice(0, 2, L.b[0] + k + 5, L.b[1] - k * 0.5);
      r2.splice(0, 2, L.point(t)[0] + k + flare * 0.6, L.point(t)[1]);
      l1.splice(0, 2, Math.min(hl[0] + 6, R.b[0] - k - 4), R.b[1] + 6);
      l2.splice(0, 2, Math.min(R.point(t)[0] - k - flare * 0.6, hl[0] + 14), R.point(t)[1] + 6);
    }
  }
  const w = (y, s) => m([s < 0 ? e.L(y) - grow : e.R(y) + grow, y]);
  const low = Math.max(l2[1], r2[1]);
  return { l1, r1, l2, r2, low, wl: w(waist, -1), wr: w(waist, 1), hl, hr };
}
export function skirtPath(k, wave = 4, n = 5) {
  const hem = [];
  for (let i = 1; i < n; i++) {
    const t = i / n;
    hem.push([lerp(k.r2[0], k.l2[0], t), lerp(k.r2[1], k.l2[1], t) + Math.sin(Math.PI * t) * 9 + (i % 2 ? wave : -wave)]);
  }
  const side = (h, q) => (q[1] > h[1] + 8 ? [q] : []);
  return curve([[...k.wl, 1], [...k.wr, 1], k.hr, ...side(k.hr, k.r1), [...k.r2, 1], ...hem, [...k.l2, 1], ...side(k.hl, k.l1), k.hl]);
}
export const hem = (k) => [0, 0.33, 0.67, 1].map((t) => [lerp(k.l2[0], k.r2[0], t), lerp(k.l2[1], k.r2[1], t) + Math.sin(Math.PI * t) * 9]);
export function skirtFolds(g, k, c, n = 5, from = 0.3) {
  const at = (t, u, d = 0) => {
    const top = [lerp(k.wl[0], k.wr[0], t), lerp(k.wl[1], k.wr[1], t)];
    const bot = [lerp(k.l2[0], k.r2[0], t), lerp(k.l2[1], k.r2[1], t) + 12];
    return [lerp(top[0], bot[0], u) + Math.sin(u * 3 + t * 9) * 2.4 + d + (k.sag ?? 0) * Math.sin(u * Math.PI), lerp(top[1], bot[1], u)];
  };
  for (let i = 0; i < n; i++) {
    const t = (i + 0.42) / n;
    g.taper([at(t, 0.12), at(t, 0.6), at(t, 1.04, 2)], light(c, 0.3), 10, 0.2);
    g.taper([at(t + 0.55 / n, 0.1), at(t + 0.55 / n, 0.6), at(t + 0.55 / n, 1.04)], dark(c, 0.5), 11, 0.22);
  }
  for (let i = 1; i < n; i++) {
    const t = i / n + (rnd(i) - 0.5) * 0.06;
    fold(g, c, [at(t, from + (i % 2) * 0.16), at(t, 0.68), at(t, 1.03)], 3.4);
    if (i % 2) fold(g, c, [at(t + 0.07, 0), at(t + 0.05, 0.12), at(t + 0.06, 0.26)], 2);
  }
}

const FADES = [[12, 0.2], [9.2, 0.25], [6.2, 0.33], [3, 0.5]];
export function paintArm(g, shape, c, o) {
  const { ctx } = g;
  if (shape.fade) for (const [far, alpha] of FADES) {
    clipped(ctx, shape.fade(far), () => {
      ctx.globalAlpha *= alpha;
      g.paint(shape.deep, c, { ...o, inside: null, w: 0 });
    });
  }
  clipped(ctx, shape.path, () => g.paint(shape.deep, c, { ...o, w: 0 }));
}
export function inkLine(g, points, color, w, start) {
  const N = 24;
  const q = sample(points, N);
  const side = (d) => q.map(([x, y], i) => {
    const [a, b] = [q[Math.max(0, i - 1)], q[Math.min(N, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const h = (w / 2) * d * lerp(start, 1, smooth(Math.min(1, i / 9)));
    return [x - ((b[1] - a[1]) / l) * h, y + ((b[0] - a[0]) / l) * h];
  });
  const [l, r] = [side(1), side(-1)];
  g.fill(curve([[...l[0], 1], ...l.slice(1, -1), [...l[N], 1], [...r[N], 1], ...r.slice(1, -1).reverse(), [...r[0], 1]]), color);
  g.fill(ellipse(q[N][0], q[N][1], w / 2), color);
}
export function lineArm(g, shape, color, w) {
  if (shape.hide) for (const path of shape.hide) {
    clipped(g.ctx, path, () => g.line(shape.top, color, w), 'evenodd');
  }
  else if (shape.behind) {
    g.line(shape.behind[0], color, w);
    inkLine(g, shape.behind[1], color, w, lerp(1, 0.1, shape.behind[2]));
  } else g.line(shape.top, color, w);
  inkLine(g, shape.under, color, w, 0.1);
}
export function foldedArm({ a, b, c }) {
  const [ux, uy, fx, fy] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
  const cos = (ux * fx + uy * fy) / (Math.hypot(ux, uy) * Math.hypot(fx, fy) + 1e-6);
  if (cos > -0.3) return null;
  const half = (p, q) => new Limb(p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], q);
  return [half(a, b), half(b, c)];
}
export function foldedWidths(rad) {
  let i = rad.findIndex(([t]) => t >= 1);
  if (i < 0) i = rad.length - 1;
  const [p, q] = [rad[Math.max(0, i - 1)], rad[i]];
  const k = q[0] === p[0] ? 0 : clamp((1 - p[0]) / (q[0] - p[0]), 0, 1);
  const elbow = lerp(p[1], q[1], k);
  return [[...rad.filter(([t]) => t < 1).map(([t, ...w]) => [t * 2, ...w]), [2, elbow]], [[0, elbow], ...rad.filter(([t]) => t > 1).map(([t, ...w]) => [(t - 1) * 2, ...w])]];
}
export function around(path) {
  path.moveTo(-3000, -3000);
  path.lineTo(3000, -3000);
  path.lineTo(3000, 3000);
  path.lineTo(-3000, 3000);
  path.closePath();
  return path;
}
export function armShape(r, a, rad, t1, { grow = 0, end = 0.3, off = 0, wide = 0, skin = false, join } = {}) {
  const L = a.limb;
  const out = a.out;
  const e = edges(r);
  const left = out > 0;
  const set = skin ? -1 : 3;
  const T = r.m(skin ? (left ? (r.sex === 'female' && r.view === 'front' ? [-21.2, -186] : [e.L(-181) - 4, -181.5]) : r.sex === 'female' && r.view === 'back' ? [e.R(-181) + 5.7, -182.1] : [e.R(-181) + 4, -181]) : left ? [e.L(-179) + set, -178.5 - grow * 0.4] : [e.R(-179) - set, -178.5 - grow * 0.4]);
  if (join !== undefined) T.splice(0, 2, ...r.m(shoulders(r, join)[left ? 'L' : 'R'][1]));
  const Q = r.m(left ? [e.L(-138) - grow * 0.4, -134 + grow] : [e.R(-140) * 0.94 + grow * 0.4, -134 + grow]);
  if (a.free) {
    T.splice(0, 2, ...L.off(0, rad[0][1] * a.out));
    Q.splice(0, 2, ...L.off(0, -rad[0][1] * a.out));
  }
  const P = L.a;
  const d = L.dir(0.12);
  const n = [-d[1] * out, d[0] * out];
  const k = rad[0][1];
  const angle = (Math.atan2(-d[0] * out, d[1]) * 180) / Math.PI;
  const cap = angle > -110 ? 1 - smooth(clamp((angle - 15) / 60, 0, 1)) : 0;
  const upper = L.rim(0.16 + 0.1 * (1 - cap), t1, rad, out);
  T[0] = lerp(T[0], P[0] - d[0] * k * 0.6, off);
  T[1] = lerp(T[1], P[1] - d[1] * k * 0.6 - 3, off);
  const near = [lerp(T[0], upper[0][0], 0.5), lerp(T[1], upper[0][1], 0.5) - 1.5];
  const tall = skin ? 1.16 : 0.98;
  const dome = [[P[0] - d[0] * k * tall + n[0] * k * 0.1, P[1] - d[1] * k * tall + n[1] * k * 0.1], [P[0] - d[0] * k * 0.46 + n[0] * k * 0.86, P[1] - d[1] * k * 0.46 + n[1] * k * 0.86]];
  const roof = r.toTorso(T)[1] - k * 0.35;
  const outside = (q, high) => {
    const [x, y] = r.toTorso(q);
    const top = Math.max(y, high ? roof : roof + k * 0.22);
    const amount = smooth(clamp((top + 188) / 8, 0, 1)) * (1 - off);
    const edge = left ? Math.min(x, e.L(top) - wide - 1.5) : x;
    return r.m([lerp(x, edge, amount), top]);
  };
  if (r.view === 'front' && !a.free) {
    dome[0] = outside(dome[0], true);
    dome[1] = outside(dome[1], false);
    if (cap > 0.5) upper[0] = outside(upper[0], false);
    if (!left) {
      const [a0, b0, c0] = [dome[0], dome[1], upper[0]].map((q) => r.toTorso(q));
      dome[1] = r.m([Math.max(b0[0], lerp(a0[0], c0[0], 0.6)), b0[1]]);
    }
  }
  const [cx, cy] = [dome[1][0] - T[0], dome[1][1] - T[1]];
  const cl = Math.hypot(cx, cy) || 1;
  const side = -cy * n[0] + cx * n[1] > 0 ? 1 : -1;
  const [mx, my] = [(-cy / cl) * side, (cx / cl) * side];
  const dip = k * 0.2 - ((dome[0][0] - T[0]) * mx + (dome[0][1] - T[1]) * my);
  const push = Math.max(dip, 0) * smooth(clamp((angle + 14) / 14, 0, 1));
  dome[0] = [dome[0][0] + mx * push, dome[0][1] + my * push];
  const [bx, by] = [upper[0][0] - T[0], upper[0][1] - T[1]];
  const bl = Math.hypot(bx, by) || 1;
  const turn = -by * n[0] + bx * n[1] > 0 ? 1 : -1;
  const round = dome.map((q, i) => {
    const s = (turn * k * (i ? 0.26 : 0.3)) / bl;
    const flat = [lerp(T[0], near[0], i ? 1.35 : 0.7) - by * s, lerp(T[1], near[1], i ? 1.35 : 0.7) + bx * s];
    return [lerp(flat[0], q[0], cap), lerp(flat[1], q[1], cap)];
  });
  const under = -((Q[0] - P[0]) * n[0] + (Q[1] - P[1]) * n[1]);
  const open = smooth(clamp((under - k * 0.55) / (k * 1.1), 0, 1));
  const lower = L.rim(0.24 + 0.2 * open, t1, rad, -out);
  const pit = [lerp(lower[0][0], Q[0], open), lerp(lower[0][1], Q[1], open)];
  const low0 = () => (open > 0.03 ? pit : lower[0]);
  const tip = L.point(t1);
  const td = L.dir(t1);
  const er = rad.at(-1)[1] * end;
  const opening = [low0(), [lerp(low0()[0], T[0], 0.5) + a.out * (set + 1), lerp(low0()[1], T[1], 0.5) + 1], T];
  let fold;
  if (skin && left && r.view === 'front' && !a.free) {
    const [, y] = r.toTorso([lerp(low0()[0], T[0], 0.5), lerp(low0()[1], T[1], 0.5)]);
    const [a0, b0, c0] = r.sex === 'female' ? [-23.5, -30.6, -34.4] : [-41, -46, -48];
    const x = y < -174 ? lerp(a0, b0, clamp((y + 184) / 10, 0, 1)) : lerp(b0, c0, clamp((y + 174) / 24, 0, 1));
    opening[1] = r.m([x + 1.7, y]);
    const [m, l] = [opening[1], low0()];
    fold = [[l[0] + (l[0] - m[0]) * 0.12, l[1] + (l[1] - m[1]) * 0.12], [lerp(l[0], m[0], 0.5) + 0.5, lerp(l[1], m[1], 0.5)], m, [lerp(m[0] * 1.3 - l[0] * 0.3, lerp(m[0], T[0], 0.3), 0.35), lerp(m[1], T[1], 0.3)]];
  }
  const top = [T, ...round, ...upper];
  const low = open > 0.03 ? [pit, ...lower] : lower;
  const back = () => {
    const y = r.toTorso(upper[0])[1] + 13;
    return r.m([e.L(y) - join * 0.85, y]);
  };
  const ys = [-192, -181, -172, -160, -147, -129, -113, -98, -80];
  const body = around(curve([...ys.map((y) => r.m([e.R(y) + wide, y - wide * 0.3])), ...ys.map((y) => r.m([e.L(y) - wide, y - wide * 0.3])).reverse()]));
  const near2 = around(ellipse(P[0], P[1], k * 2.3));
  const inner = (q) => (a.free ? [q[0] - d[0] * 40, q[1] - d[1] * 40] : [q[0] + out * 64, q[1]]);
  const inward = (far) => [[0.12, 0.35], [0.45, 1], [0.8, 0.8]].map(([u, k2]) => [lerp(lerp(T[0], opening[1][0], u * 2), lerp(opening[1][0], low0()[0], u * 2 - 1), u > 0.5 ? 1 : 0) + out * far * k2, lerp(T[1], low0()[1], u)]);
  const first = [inner(T)[0], inner(T)[1] - 4, 1];
  return { hide: a.free || off || skin || join !== undefined ? null : [body, near2], behind: !a.free && join !== undefined && left && r.view === 'front' && angle < -6 && [curve([T, ...round, upper[0], back()], false), upper.slice(1), clamp((-angle - 6) / 8, 0, 1)], fade: a.near && !off && !skin && ((far) => curve([[...T, 1], ...inward(far), [...low0(), 1], [...opening[1]]])), deep: curve([first, [...T, 1], ...round, ...upper.slice(0, -1), [...upper.at(-1), 1], [tip[0] + td[0] * er, tip[1] + td[1] * er], [...lower.at(-1), 1], ...low.slice(0, -1).reverse().map((q, i, all) => (i === all.length - 1 ? [...q, 1] : q)), [inner(low0())[0], inner(low0())[1] + (a.free ? 0 : 24), 1]]), top: curve(top, false), under: low, path: curve([[...T, 1], ...round, ...upper.slice(0, -1), [...upper.at(-1), 1], [tip[0] + td[0] * er, tip[1] + td[1] * er], [...lower.at(-1), 1], ...low.slice(0, -1).reverse().map((q, i, all) => (i === all.length - 1 ? [...q, 1] : q)), opening[1]]), seam: [[lerp(T[0], P[0], 0.25), lerp(T[1], P[1], 0.1)], [P[0] - n[0] * k * 0.5 + d[0] * k * 0.2, P[1] - n[1] * k * 0.5 + d[1] * k * 0.2], pit], fold, across: a.free ? 0 : smooth(clamp((-angle - 25) / 25, 0, 1)), T, pit, open, cap, opening };
}
export function hipShape(r, rad, grow, spots = [0.3, 0.46, 0.6], less = 0, top = -44) {
  const e = edges(r);
  const { m } = r;
  const front = r.view === 'front';
  const [A, B] = front ? [r.legR.limb, r.legL.limb] : [r.legL.limb, r.legR.limb];
  const side = (l, s, E) => {
    const w = m([E(top) + s * grow, top]);
    let h = m([E(-16) + s * grow, -17]);
    const q = spots.map((t) => l.off(t * (1 - less), -s * rad(t * (1 - less), -s)));
    const lift = clamp((h[1] - q[0][1] + 6) / 46, 0, 1);
    h = [lerp(h[0], lerp(w[0], q[0][0], 0.42), lift), lerp(h[1], Math.max(q[0][1] - 2, w[1] + 5), lift)];
    return [w, h, ...q];
  };
  const [a, b] = [side(A, -1, e.L), side(B, 1, e.R)];
  const crotch = m([r.flat ? 0 : front ? 4 : 1, 31 - (r.flat ? 8 : front ? 26 : 6) * less]);
  return { A, B, a, b, crotch, left: curve(a, false), right: curve(b, false), path: curve([[...a[0], 1], [...b[0], 1], b[1], b[2], [...b[3], 1], [...crotch, 1], [...a[3], 1], a[2], a[1]]) };
}

export const creases = (g, a, c, ts, rad) => ts.forEach((t, i) => {
  const s = i % 2 ? 1 : -1;
  fold(g, c, [a.limb.off(t, s * rad), a.limb.off(t + 0.04, s * rad * 0.2), a.limb.off(t + 0.11, -s * rad * 0.25)], 2.4);
  if (i % 2 === 0) fold(g, c, [a.limb.off(t + 0.1, -s * rad), a.limb.off(t + 0.1, -s * rad * 0.4)], 1.7);
});
