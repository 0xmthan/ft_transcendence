const TURN = (38 * Math.PI) / 180;
const SIN = Math.sin(TURN);
const COS = Math.cos(TURN);
const DROP = 0.24;

export const BODY = {
  male: {
    shoulder: 56,
    hipS: 21,
    upperArm: 84,
    foreArm: 76,
    neck: 13,
    thigh: 26,
    knee: 18,
    calf: 19,
    ankle: 12,
    arm: 17,
    elbow: 13,
    wrist: 9.5,
    hand: 1.16,
  },
  female: {
    shoulder: 43,
    hipS: 20,
    upperArm: 80,
    foreArm: 72,
    neck: 9.5,
    thigh: 28.5,
    knee: 15.6,
    calf: 16.6,
    ankle: 9.5,
    arm: 11.5,
    elbow: 9.5,
    wrist: 7,
    hand: 0.98,
  },
};
export const THIGH = 120;
export const SHIN = 118;
export const ANKLE = 34;
export const SPINE = 188;
export const HIP = 268;

export const project = (view, [f, u, s], sin = SIN, cos = COS, drop = DROP) => {
  const x = view === 'front' ? f * sin + s * cos : f * sin - s * cos;
  const d = view === 'front' ? f * cos - s * sin : -f * cos - s * sin;
  return [x, -u + d * drop, d];
};
const STRAIGHT = { turn: (10 * Math.PI) / 180, leg: 0.5, arm: 0.36, facing: 0.46 };
const SHOULDERS = { female: 0.93, male: 0.88 };
const SIDE = (62 * Math.PI) / 180;

const sub = (a, b) => a.map((v, i) => v - b[i]);
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const len = (a) => Math.hypot(...a);
const unit = (a) => {
  const l = len(a) || 1;
  return a.map((v) => v / l);
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function bend(from, target, l1, l2, pole) {
  let to = sub(target, from);
  const reach = Math.min(len(to), (l1 + l2) * 0.997);
  const dir = unit(to);
  to = add(from, dir, reach);
  const along = (l1 * l1 - l2 * l2 + reach * reach) / (2 * reach);
  const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  const side = unit(add(pole, dir, -dot(pole, dir)));
  return [add(add(from, dir, along), side, out), to];
}

export function solve(pose, sex, view) {
  const b = BODY[sex];
  const { sin, cos } = Math;
  const pelvis = [pose.f ?? 0, HIP + (pose.bob ?? 0), pose.s ?? 0];
  const lean = pose.lean ?? 0;
  const sway = pose.sway ?? 0;
  const twist = pose.twist ?? 0;
  const chest = ([f, u, s]) => {
    const tf = f * cos(twist) - s * sin(twist);
    const ts = f * sin(twist) + s * cos(twist);
    const lf = tf * cos(lean) + u * sin(lean);
    const lu = -tf * sin(lean) + u * cos(lean);
    return add(pelvis, [lf, lu * cos(sway), ts + lu * sin(sway)]);
  };
  const P = (p) => project(view, p);
  const straight = pose.straight ?? 0;
  const aside = pose.aside ?? 0;
  const angle = TURN + (STRAIGHT.turn - TURN) * straight + (SIDE - TURN) * aside;
  const limb = (from, drop, start = P(from), turn = angle) => {
    if (!straight && !aside) return P;
    return (p) => {
      const [x, y, d] = project(view, sub(p, from), sin(turn), cos(turn), DROP + (drop - DROP) * straight);
      return [start[0] + x, start[1] + y, start[2] + d];
    };
  };
  const out = { view, sex, b, pose, pelvis: P(pelvis), neck: P(chest([0, SPINE, 0])), head: P(chest([5, SPINE + 14, 0])) };
  for (const [side, k] of [['L', 1], ['R', -1]]) {
    const hip = add(pelvis, [0, -4, k * b.hipS]);
    const foot = pose['foot' + (view === 'back' && pose.stance ? (side === 'L' ? 'R' : 'L') : side)];
    const ankle = [foot[0], ANKLE + foot[1], k * (foot[2] ?? 24)];
    const [knee, end] = bend(hip, ankle, THIGH, SHIN, [1, 0.1, k * (pose['knee' + side] ?? pose.knees ?? 0.22)]);
    const leg = limb(hip, STRAIGHT.leg);
    out['leg' + side] = { a: P(hip), b: leg(knee), c: leg(end), pitch: (foot[3] ?? 0) * (1 - 0.6 * straight), out: (side === 'L') === (view === 'front') ? 1 : -1 };
    const sh = chest([0, SPINE - 20 - (k === 1 ? 9 : 0) + (pose.shrug ?? 0), k * b.shoulder]);
    const h = pose['hand' + side];
    const hand = add(pelvis, [h[0], h[1], k * h[2]]);
    const pole = pose['elbow' + side] ?? [-1, -0.25, k * 0.5];
    let [elbow] = bend(sh, hand, b.upperArm, b.foreArm, pole);
    let wrist;
    const lift = Math.min(1, Math.max(0, ((elbow[1] - sh[1]) / b.upperArm + 0.45) / 1.35));
    const up = lift * lift * (3 - 2 * lift);
    sh[1] += up * 15;
    sh[2] -= k * up * b.shoulder * 0.12;
    [elbow, wrist] = bend(sh, hand, b.upperArm, b.foreArm, pole);
    let start = P(sh);
    const facing = view === 'front' && straight > 0.5 && !pose.seat;
    if (facing) {
      const middle = chest([0, SPINE - 20, 0]);
      const [x, y, d] = project(view, sub(sh, middle), 0, SHOULDERS[sex], DROP);
      start = P(middle).map((v, i) => v + [x, y + (k === 1 ? 1 : 10), d][i]);
    } else if (view === 'back' && straight > 0.5 && k === 1 && !pose.seat) start[0] -= 6;
    const arm = limb(sh, facing ? STRAIGHT.facing : STRAIGHT.arm, start, facing ? 0 : angle);
    const c = arm(wrist);
    const loose = facing && pose['late' + side];
    out['arm' + side] = { a: start, b: arm(elbow), c, size: loose ? 1 + (c[2] - start[2]) * 0.0012 : 1, tilt: loose ? k * loose * 0.13 : 0 };
  }
  return out;
}
