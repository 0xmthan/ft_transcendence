import { drawBareLeg, legTube } from '../../body.js';
import { fold, GOLD, seam, stitch, stud } from '../../cloth.js';
import { clamp, clipped, curve, dark, INK, lerp, light, mix, smooth } from '../../draw.js';
import { around, band, edges, hipShape } from '../../fit.js';

const legWidth = (r, t1, add, end) => {
  const tuck = r.wear.boots.top + 0.07;
  const cut = Math.min(t1, tuck);
  const k = clamp(1 - add / 6, 0.2, 1);
  const { thigh, knee, calf } = r.b;
  const half = lerp(thigh, knee, 0.45);
  const rad = [[-0.1, thigh * 0.74 + add], [0.24, thigh + add], [0.6, lerp(half, thigh * 0.8, k) + add, lerp(half, thigh * 0.9, k) + add], [0.9, knee * 1.02 + add], [1, knee * lerp(1, 0.9, k) + add, knee + add]];
  if (cut > 1.36) rad.push([1.1, knee * lerp(1, 0.9, k) + add], [1.35, calf * lerp(1, 1.12, k) + add, calf * lerp(1, 0.86, k) + add]);
  rad.push([Math.max(cut, 1.01), cut < 1.36 ? r.b.knee + Math.min(add, 2) : cut < t1 ? r.b.calf + Math.min(add, 3) : (end ?? r.b.ankle + add)]);
  return { rad, cut };
};
const widthAt = (rad, t, side = 1) => {
  const i = Math.max(1, rad.findIndex((q) => q[0] >= t));
  const [a, b] = [rad[i - 1], rad[i]];
  const wide = (q) => (side > 0 ? q[1] : (q[2] ?? q[1]));
  return lerp(wide(a), wide(b), smooth(clamp((t - a[0]) / (b[0] - a[0]), 0, 1)));
};
const onLeft = (r, l) => (l.k ?? (l.limb === r.legR.limb ? 'R' : 'L')) === (r.view === 'front' ? 'R' : 'L');
const facing = (r, l, rad) => {
  if (!r.flat) return rad;
  const left = onLeft(r, l);
  const cx = r.m([0, 31])[0];
  const ts = [...new Set([-0.1, 0.05, 0.15, 0.25, 0.35, 0.45, 0.6, 0.75, ...rad.map((q) => q[0])])].filter((t) => t >= rad[0][0] && t <= rad.at(-1)[0]).sort((a, b) => a - b);
  return ts.map((t) => {
    const outer = widthAt(rad, t, 1);
    const full = widthAt(rad, t, -1);
    const gap = (left ? 1 : -1) * (cx - l.limb.point(t)[0]);
    const inner = lerp(Math.min(full, Math.max(gap, 8)), full, smooth(clamp((t - 0.2) / 0.75, 0, 1)));
    return left ? [t, outer, inner] : [t, inner, outer];
  });
};
const pattern = (r, l, draw) => {
  if (!r.flat || onLeft(r, l)) return draw(l, r.flat ? r.view === 'front' : l.limb === r.legR.limb);
  const limb = Object.create(l.limb);
  limb.off = (t, d) => l.limb.off(t, -d);
  return draw({ ...l, limb }, r.view === 'front');
};
export const seat = (g, r, c, grow, rad, spots, details) => {
  const front = r.view === 'front';
  const [onLeftLeg, onRightLeg] = front ? [r.legR, r.legL] : [r.legL, r.legR];
  const [radL, radR] = [facing(r, onLeftLeg, rad), facing(r, onRightLeg, rad)];
  const at = (t, s = 1) => widthAt(s > 0 ? radL : radR, t, s);
  const h = hipShape(r, at, grow, spots);
  const sh = dark(c, 0.5);
  const { ctx } = g;
  const glow = () => {
    for (const [w, a] of [[34, 0.1], [22, 0.16], [11, 0.26]]) g.line(h.right, sh, w, a);
    g.line(h.left, light(c, 0.5), 7, 0.16);
    const [x, y] = h.crotch;
    g.soft(x, y - 2, 24, 20, sh, 0.5);
    g.soft(lerp(h.a[1][0], x, 0.45), lerp(h.a[1][1], y, 0.2), 17, 18, light(c, 0.3), 0.22);
    g.soft(lerp(h.b[1][0], x, 0.45), lerp(h.b[1][1], y, 0.2), 15, 17, light(c, 0.3), 0.18);
  };
  const LAYERS = 6;
  for (let i = 0; i < LAYERS; i++) {
    clipped(ctx, i ? hipShape(r, at, grow, spots, (i / (LAYERS - 1)) * 0.62).path : h.path, () => {
      ctx.globalAlpha *= 1 / (LAYERS - i);
      g.fill(h.path, c);
      glow();
    });
  }
  if (details && r.pose.seat !== 'ground') {
    const top = r.topLeg;
    const left = h.A === top.limb;
    const s = left ? -1 : 1;
    const far = s * 400;
    const waist = [(h.a[0][0] + h.b[0][0]) / 2, h.a[0][1] - 40];
    const split = curve([[waist[0] + far, waist[1]], waist, h.crotch, ...[0.45, 0.7, 0.9].map((t) => top.limb.off(t, s * widthAt(left ? radL : radR, t, s))), [h.crotch[0] + far, h.crotch[1] + 300]].map((q) => [q[0], q[1], 1]));
    for (const l of top === r.legR ? [r.legR, r.legL] : [r.legL, r.legR]) {
      clipped(ctx, h.path, () => {
        if (l === top) ctx.clip(split);
        else ctx.clip(around(split), 'evenodd');
        pattern(r, l, details);
      });
    }
  }
  ctx.save();
  ctx.clip(h.path);
  const [x, y] = h.crotch;
  const to = (q, u, dy) => [lerp(q[0], x, u), lerp(q[1], y, u) + dy];
  if (front) {
    for (const q of [h.a[1], h.b[1]]) {
      fold(g, c, [to(q, 0.22, 4), to(q, 0.55, 3), to(q, 0.92, -3)], 2.8);
      fold(g, c, [to(q, 0.3, 14), to(q, 0.6, 10), to(q, 0.95, 1)], 2);
    }
  } else {
    for (const [q, s] of [[h.a[2], 1], [h.b[2], -1]]) fold(g, c, [[lerp(q[0], x, 0.18), q[1] - 6], [lerp(q[0], x, 0.55), q[1] + 1], [x - s * 3, y - 1]], 3);
  }
  ctx.restore();
  const ink = mix(c, INK, 0.84);
  g.line(h.left, ink, g.ink);
  g.line(h.right, ink, g.ink);
  r.inTorso(() => {
    g.paint(band(r, -46, 9, grow + 1), light(c, 0.05), { w: 0.7, shade: [4, 2], inside: () => stitch(g, [[-50, -41], [0, -34], [50, -41]], light(c, 0.45)) });
    if (front) seam(g, c, [[r.flat ? 0 : 8, -34], [r.flat ? 0 : 9, -12], [r.flat ? 0 : 5, 22]], { stitches: true });
    else seam(g, c, [[r.flat ? 0 : -2, -34], [r.flat ? 0 : -3, -8], [r.flat ? 0 : 1, 27]], { stitches: false });
  });
};
export const trousers = (add, t1, inside, end) => ({
  long: true,
  leg(g, r, l, c, near) {
    const { rad, cut } = legWidth(r, t1, add, end);
    g.paint(legTube(l, cut, facing(r, l, rad), 0.25, 0.1), c[0], { shade: [8, 3], inside: () => pattern(r, l, (q, outer) => inside(g, r, q, c, r.flat ? outer : near)) });
    if (!l.thigh) this.after?.(g, r, l, c);
  },
  hips(g, r, c) {
    seat(g, r, c[0], add * 0.5, legWidth(r, t1, add, end).rad, undefined, (l, near) => inside(g, r, l, c, near));
    if (this.waist) r.inTorso(() => this.waist(g, r, c));
  },
});
export const limbWidth = (r, t) => (t < 1 ? lerp(r.b.thigh, r.b.knee, clamp(t, 0, 1)) : lerp(r.b.knee, r.b.ankle, clamp(t - 1, 0, 1)));
export const onLeg = (r, l, t, d) => {
  if (t >= 0) return l.limb.off(t, d);
  const [x, y] = l.limb.off(0, d);
  const [p, q] = [r.m([0, 0]), r.m([0, -130])];
  return [x - (q[0] - p[0]) * t, y - (q[1] - p[1]) * t];
};
export const wrinkle = (g, r, l, c, ts, w = 2.6) => ts.forEach((t, i) => {
  const s = i % 2 ? 1 : -1;
  const k = limbWidth(r, t) + 2;
  fold(g, c, [l.limb.off(t, s * k), l.limb.off(t + 0.05, s * k * 0.3), l.limb.off(t + 0.11, -s * k * 0.2)], w);
});
export const sideSeam = (g, r, l, c, from, to, f = 0.62, o) => {
  const q = [];
  const inner = l === (r.view === 'front' ? r.legL : r.legR);
  for (let t = inner ? Math.max(from, 0.2) : from; t <= to; t += 0.15) q.push(onLeg(r, l, t, limbWidth(r, t) * f));
  seam(g, c, q, o);
};
export const shortsSeams = (g, r, l, c) => {
  sideSeam(g, r, l, c[0], -0.45, 0.45, 0.62);
  wrinkle(g, r, l, c[0], [0.22], 2.2);
  stitch(g, [l.limb.off(0.38, -30), l.limb.off(0.44, 0), l.limb.off(0.38, 30)], light(c[0], 0.5));
};
export const shortsWidth = (r) => [[-0.1, r.b.thigh * 0.76], [0.24, r.b.thigh + 2], [0.42, r.b.thigh + 2.6], [0.7, r.b.thigh + 2]];
export const belts = (g, r, c) => {
  const e = edges(r);
  for (const f of r.flat ? [0.12, 0.36, 0.64, 0.88] : [0.14, 0.4, 0.68, 0.9]) {
    const x = lerp(e.L(-40), e.R(-40), f);
    const y = -40 + Math.sin(Math.PI * f) * 7;
    g.line(curve([[x, y - 6], [x, y + 6]], false), mix(c, INK, 0.75), 4.8);
    g.line(curve([[x, y - 5.4], [x, y + 5.4]], false), light(c, 0.12), 3);
  }
};
export const backPockets = (g, r, c, flap, thread = light(c, 0.5)) => {
  for (const x of r.flat ? [-19.5, 19.5] : [-20, 19]) {
    g.paint(curve([[x - 12, -20, 1], [x + 12, -20, 1], [x + 12, 3, 1], [x, 10, 1], [x - 12, 3, 1]]), light(c, 0.05), { w: 0.6, shade: [3, 3], inside: () => stitch(g, [[x - 9.6, -18], [x - 9.6, 1.6], [x, 7], [x + 9.6, 1.6], [x + 9.6, -18]], thread, 0.9) });
    if (flap) {
      g.paint(curve([[x - 13, -22, 1], [x + 13, -22, 1], [x + 13, -13, 1], [x, -8.6, 1], [x - 13, -13, 1]]), light(c, 0.1), { w: 0.6, shade: [2, 2] });
      stud(g, x, -13, GOLD, 1.7);
    }
  }
};
export const shortsLeg = (g, r, l, c) => {
  g.ctx.save();
  if (r.flat) g.ctx.clip(l.limb.tube(0.44, 3, [[0, 70]], 1, 0));
  drawBareLeg(g, r, l, r.cfg.colors.skin);
  g.ctx.restore();
  if (l.part === 'shin') return;
  g.paint(l.limb.tube(-0.1, 0.42, facing(r, l, shortsWidth(r)), 0.24, 0.1), c[0], {
    shade: [7, 3],
    inside: () => {
      pattern(r, l, (q) => shortsSeams(g, r, q, c));
    },
  });
};
