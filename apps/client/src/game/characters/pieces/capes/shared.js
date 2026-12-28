import { clamp, lerp } from '../../draw.js';
import { edges } from '../../fit.js';

const stepSwing = ({ pose, legL, legR }) => (pose.straight > 0.5 && !pose.seat ? clamp((legL.c[2] - legR.c[2]) / 60, -1, 1) * 7 - (pose.s ?? 0) * 0.8 : 0);
export const drape = (r, len, flare) => {
  const e = edges(r);
  const [px, py] = r.pelvis;
  const wind = r.pose.wind ?? 0;
  const blow = Math.abs(wind);
  const [wl, wr] = [r.m([e.L(-172) - 9, -172]), r.m([e.R(-172) + 9, -172])];
  const over = r.pose.straight > 0.5 && !r.pose.seat ? 1 : 0;
  const [hl, hr] = [r.m([e.L(-20) - 13 - over * 7, -28]), r.m([e.R(-20) + 13 + over * 7, -28])];
  const drop = Math.max(24, len * 128 + 14);
  const floor = -7;
  const low = Math.min(floor, py + drop - blow * 34 * len);
  const pile = Math.max(0, py + drop - floor) * 0.26;
  const swing = stepSwing(r);
  const mid = px + wind * 62 * len - (r.pose.lean ?? 0) * 22 + swing;
  const half = 42 + (flare + over * 14) * 0.9 + pile;
  const k = { wl, wr, hl, hr, low, pile, l1: [lerp(hl[0], mid - half, 0.55) - wind * 9 - over * 3, lerp(hl[1], low, 0.55)], r1: [lerp(hr[0], mid + half, 0.55) - wind * 9 + over * 3, lerp(hr[1], low, 0.55)], l2: [mid - half, low - blow * 16 * len + 2], r2: [mid + half * 0.96, low - 4], sag: -wind * 12 - swing * 0.5, swing, corner: r.pose.straight > 0.5 ? 0 : 1 };
  if (r.pose.seat === true) {
    const y = py + (r.view === 'back' ? 62 : 66);
    const w = Math.min(1, len / 1.5);
    Object.assign(k, { l2: [px - 58 - 26 * w, lerp(py + 26, y, w)], r2: [px + 50 + 22 * w, lerp(py + 24, y - 3, w)], l1: [px - 56 - 10 * w, py + 6], r1: [px + 50 + 8 * w, py + 4], low: lerp(py + 26, y, w), sag: 0, seated: true });
  } else if (r.pose.seat === 'ground') {
    const w = Math.min(1, len / 1.5);
    Object.assign(k, { l2: [px - 62 - 42 * w, py + 30], r2: [px + 56 + 34 * w, py + 26], l1: [px - 56 - 12 * w, py - 14], r1: [px + 52 + 10 * w, py - 16], low: py + 32, sag: 0, seated: true, pile: 30 });
  }
  return k;
};
export const shoulders = (r, y, s) => {
  const a = s < 0 === (r.view === 'front') ? r.armR : r.armL;
  const [x] = r.toTorso(a.a);
  return x + s * (r.b.arm + 9 + y * 0.09);
};
export const clothPart = (g, path, c, inside) => g.paint(path, c, { shade: [10, 6], inside });
