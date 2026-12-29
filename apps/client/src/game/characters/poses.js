import { clamp, lerp, smooth } from './draw.js';
import { BODY, SPINE } from './rig.js';

const { sin, cos, PI } = Math;
const TAU = PI * 2;

const rest = (kit) => ({ footL: [6, 0, 25], footR: [-8, 0, 27], handR: kit.axe ? [26, 28, 62] : [8, 22, 66], handL: kit.lantern ? [52, 62, 58] : [8, 22, 66], axe: 0.5 });

function key(t, keys) {
  let i = keys.findIndex((k) => k[0] >= t);
  if (i <= 0) return keys[i < 0 ? keys.length - 1 : 0][1];
  const [a, b] = [keys[i - 1], keys[i]];
  const u = smooth((t - a[0]) / (b[0] - a[0]));
  return Array.isArray(a[1]) ? a[1].map((v, j) => lerp(v, b[1][j], u)) : lerp(a[1], b[1], u);
}

function step(t, stride, lift, ground, kick) {
  t = ((t % 1) + 1) % 1;
  if (t < ground) {
    const u = t / ground;
    const heelStrike = clamp(1 - u * 5, 0, 1) * -0.35;
    const pushOff = clamp((u - 0.7) / 0.3, 0, 1);
    return [lerp(stride, -stride, u), pushOff * lift * 0.35, 21, heelStrike + pushOff * 0.65];
  }
  const u = (t - ground) / (1 - ground);
  return [lerp(-stride, stride, smooth(u)), lift * 0.35 * (1 - u) + sin(PI * u) * lift + kick * sin(PI * clamp(u * 1.6, 0, 1)), 21, lerp(0.65, -0.35, smooth(u))];
}

function fire(label, seconds, pose) {
  return {
    label,
    seconds,
    loop: true,
    fire: true,
    hides: ['axe', 'lantern', 'back'],
    pose(t) {
      const b = sin(t * TAU);
      return { footL: [98, 0, 27], footR: [84, 0, 30], bob: -188, wind: 0.1 * b, shrug: b * 1.5, spin: t, seat: true, warm: true, knees: 0.3, ...pose(t, b) };
    },
  };
}

function armSwing(kit, side, upper, bend, { lean = 0, twist = 0, sway = 0, out, across }) {
  const b = BODY[kit.fem ? 'female' : 'male'];
  const k = side === 'L' ? 1 : -1;
  const rad = PI / 180;
  const up = SPINE - (k === 1 ? 29 : 20);
  const fwd = -k * b.shoulder * sin(twist);
  const high = up * cos(lean) - fwd * sin(lean);
  const shoulder = [fwd * cos(lean) + up * sin(lean), high * cos(sway), k * b.shoulder * cos(twist) + high * sin(sway)];
  const dir = (angle, spread) => [sin(angle) * cos(spread), -cos(angle) * cos(spread), k * sin(spread)];
  const elbow = dir(upper * rad, out * rad);
  const fore = dir((upper + bend) * rad, -across * rad);
  const hand = shoulder.map((v, i) => v + elbow[i] * b.upperArm + fore[i] * b.foreArm);
  return { ['hand' + side]: [hand[0], hand[1], k * hand[2]], ['elbow' + side]: elbow };
}
function arms(kit, t, body, [upper, upperSwing, bend, bendSwing], shape) {
  const one = (side, phase) => {
    const [mid, swing] = (side === 'L' && shape.far) || [bend, bendSwing];
    const c = cos((t + phase) * TAU);
    const late = cos((t + phase - 0.05) * TAU);
    const across = shape.across[0] + shape.across[1] * c;
    return armSwing(kit, side, upper + upperSwing * c, mid + swing * late, { ...body, ...shape, across });
  };
  return { ...(kit.axe ? {} : one('R', 0)), ...(kit.lantern ? {} : one('L', 0.5)) };
}

const variant = (id, kind) => ({
  get label() {
    return ANIMATIONS[id].label + (kind === 'Side' ? ', sideways' : ', up and down');
  },
  loop: true,
  running: id === 'run',
  get seconds() {
    return ANIMATIONS[id].seconds;
  },
  pose: (t, kit) => turned(kind, id, ANIMATIONS[id].pose(t, kit, kind)),
});
function turned(kind, id, p) {
  if (kind === 'Side') return { ...p, aside: 1 };
  if (id === 'idle') return { ...p, straight: 1 };
  const foot = ([f, u, side, pitch]) => [f < 0 ? f * 0.75 : f, u * (id === 'run' ? 0.5 : 0.8), side, pitch];
  return { ...p, straight: 1, footL: foot(p.footL), footR: foot(p.footR) };
}
const calm = (kind, body) => (kind === 'Straight' ? { ...body, lean: body.lean * 0.45, wind: body.wind * 0.15, sway: (body.sway ?? 0) * 0.8 } : body);

export const ANIMATIONS = {
  idle: {
    label: 'Idle',
    seconds: 3.2,
    loop: true,
    pose(t, kit) {
      const b = sin(t * TAU);
      const p = rest(kit);
      p.handL[1] += b * 2;
      p.handR[1] += b * 2;
      if (kit.fem) {
        if (!kit.axe) p.handR = [2, 25 + b * 2, 57];
        if (!kit.lantern) p.handL = [14, 24 + b * 2, 55];
        Object.assign(p, { footL: [16, 0, 30], footR: [-6, 0, 17], s: -6 });
        return { ...p, bob: -2.5 + b * 1.2, lean: -0.03 + b * 0.008, sway: 0.06, shrug: b * 1.6, headTilt: -0.05 + b * 0.014, wind: 0.12 * sin(t * TAU + 1), swing: b * 0.04 };
      }
      return { ...p, bob: -1.5 + b * 1.2, lean: 0.02 + b * 0.008, sway: 0.012, shrug: b * 1.8, headTilt: b * 0.012, wind: 0.12 * sin(t * TAU + 1), swing: b * 0.04 };
    },
  },
  walk: {
    label: 'Walk',
    seconds: 1.15,
    loop: true,
    pose(t, kit, kind) {
      const c = cos(t * TAU);
      const body = calm(kind, { lean: 0.06, twist: c * 0.13, sway: sin(t * TAU) * (kit.fem ? 0.05 : 0.02), wind: -0.3 + 0.13 * sin(2 * t * TAU) });
      return { ...rest(kit), ...body, footL: step(t, 56, 20, 0.58, 10), footR: step(t + 0.5, 56, 20, 0.58, 10), handL: [54 - c * 6, 62 + sin(2 * t * TAU) * 2, 56], handR: [22 + c * 26, 30 + Math.abs(c) * 6, 60], ...arms(kit, t, body, kind === 'Straight' ? [0, 16, 17, 7] : [-1, 14, 17, 5], { out: kind === 'Straight' ? (kit.fem ? 14 : 10) : 8, across: kind === 'Straight' ? [7, 4] : [6, 0] }), ...(kind === 'Straight' && { lateR: kit.axe ? 0 : cos((t - 0.1) * TAU), lateL: kit.lantern ? 0 : -cos((t - 0.1) * TAU) }), s: kit.fem ? -sin(t * TAU) * 7 : 0, bob: -9 + cos(2 * t * TAU + PI) * 4.5, headTilt: sin(2 * t * TAU) * 0.015, swing: 0.12 * c, bounce: sin(2 * t * TAU) };
    },
  },
  run: {
    label: 'Run',
    running: true,
    seconds: 0.68,
    loop: true,
    pose(t, kit, kind) {
      const c = cos(t * TAU);
      const body = calm(kind, { lean: 0.24, twist: c * 0.22, wind: -0.85 + 0.18 * sin(2 * t * TAU) });
      return { ...rest(kit), ...body, footL: step(t, 96, 34, 0.38, 56), footR: step(t + 0.5, 96, 34, 0.38, 56), handL: [58 - c * 10, 74, 54], handR: [20 + c * 40, 52 + c * 16, 58], ...arms(kit, t, body, kind === 'Straight' ? [-10, 24, 98, 20] : [-15, 27, 77, 7], { out: kind === 'Straight' ? 11 : 13, far: kind !== 'Straight' ? [70, 24] : kit.axe ? [52, 18] : null, across: kind !== 'Straight' ? [18, 0] : kit.axe ? [0, 6] : [15, 9] }), axe: 0.9, bob: -15 + cos(2 * t * TAU + PI * 0.4) * 9, headTilt: -0.08, swing: 0.25 * c, bounce: sin(2 * t * TAU) * 1.8 };
    },
  },
  idleStraight: variant('idle', 'Straight'),
  walkStraight: variant('walk', 'Straight'),
  runStraight: variant('run', 'Straight'),
  idleSide: variant('idle', 'Side'),
  walkSide: variant('walk', 'Side'),
  runSide: variant('run', 'Side'),
  chop: {
    label: 'Chop',
    seconds: 1.15,
    loop: true,
    needs: 'axe',
    pose(t, kit) {
      const handR = key(t, [[0, [58, 60, 22]], [0.2, [14, 134, 106]], [0.4, [14, 216, 88]], [0.5, [8, 222, 90]], [0.57, [22, 146, 106]], [0.63, [96, 52, 14]], [0.76, [93, 50, 14]], [1, [58, 60, 22]]]);
      const axe = key(t, [[0, 0.75], [0.4, 2.3], [0.5, 2.45], [0.63, 0.1], [0.76, 0.06], [1, 0.75]]);
      const lean = key(t, [[0, 0.12], [0.42, -0.1], [0.5, -0.12], [0.63, 0.42], [0.76, 0.42], [1, 0.12]]);
      return { ...rest(kit), handR, stance: true, handL: kit.lantern ? [14, 62, 84] : null, twoHands: !kit.lantern, elbowL: kit.lantern ? undefined : [0.5, -0.9, 0.5], elbowR: key(t, [[0, [-0.4, -0.7, -1]], [0.16, [-0.7, -1.5, -0.2]], [0.32, [-0.7, -1.5, -0.2]], [0.42, [-0.6, -1, -0.8]], [0.52, [-0.6, -1, -0.6]], [0.63, [-0.4, -0.7, -1]], [1, [-0.4, -0.7, -1]]]), footL: [34, 0, 26], footR: [-34, 0, 30, 0.12], axe, lean, bob: key(t, [[0, -14], [0.45, -7], [0.63, -30], [0.76, -30], [1, -14]]), twist: key(t, [[0, 0.05], [0.45, -0.28], [0.63, 0.2], [0.76, 0.2], [1, 0.05]]), headTilt: -lean * 0.45, wind: key(t, [[0, 0], [0.5, 0.2], [0.63, -0.6], [0.8, 0.2], [1, 0]]), hit: t > 0.63 && t < 0.8 ? (t - 0.63) / 0.17 : 0 };
    },
  },
  throw: {
    label: 'Throw snowball',
    seconds: 1.3,
    loop: true,
    hides: ['axe'],
    pose(t, kit) {
      const p = rest(kit);
      const release = 0.56;
      const handR = key(t, [[0, [44, 84, 40]], [0.18, [40, 92, 36]], [0.43, [-58, 206, 74]], [0.5, [-50, 212, 72]], [0.58, [98, 184, 46]], [0.7, [94, 80, 6]], [1, [44, 84, 40]]]);
      return { ...p, handR, stance: true, elbowL: kit.lantern ? undefined : [-0.3, -1, 0.5], handL: kit.lantern ? p.handL : key(t, [[0, [44, 86, 30]], [0.18, [46, 92, 26]], [0.45, [122, 172, 58]], [0.6, [10, 70, 62]], [0.75, [0, 60, 64]], [1, [44, 86, 30]]]), footL: key(t, [[0, [16, 0, 25, 0]], [0.3, [22, 26, 24, 0]], [0.5, [54, 0, 25, 0]], [0.8, [50, 0, 25, 0]], [1, [16, 0, 25, 0]]]), footR: [-34, key(t, [[0.5, 0], [0.62, 12], [0.85, 10], [1, 0]]), 28, key(t, [[0.45, 0], [0.62, 0.5], [0.85, 0.4], [1, 0]])], lean: key(t, [[0, 0.05], [0.45, -0.18], [0.6, 0.32], [0.75, 0.3], [1, 0.05]]), twist: key(t, [[0, 0], [0.45, -0.5], [0.6, 0.42], [0.75, 0.4], [1, 0]]), bob: key(t, [[0, -8], [0.45, -14], [0.6, -20], [1, -8]]), headTilt: -0.05, elbowR: t > 0.25 && t < 0.62 ? [-0.7, -0.4, -1] : undefined, wind: key(t, [[0, 0], [0.45, 0.3], [0.6, -0.7], [1, 0]]), snowball: t < release ? 'hand' : (t - release) / (1 - release) };
    },
  },
  // what the game plays.. the ball is in the air already, so only the end of the throw
  toss: {
    label: 'Throw, quick',
    seconds: 0.4,
    hides: ['axe'],
    pose: (t, kit) => ANIMATIONS.throw.pose(0.5 + t / 2, kit),
  },
  tossWalk: {
    label: 'Throw, quick, walking',
    seconds: 0.4,
    hides: ['axe'],
    pose(t, kit) {
      const { footL, footR, bob } = ANIMATIONS.walk.pose(t * 0.75, kit);
      return { ...ANIMATIONS.toss.pose(t, kit), footL, footR, bob };
    },
  },
  pickup: {
    label: 'Pick up',
    seconds: 1.5,
    loop: true,
    hides: ['axe'],
    pose(t, kit) {
      const d = key(t, [[0, 0], [0.38, 1], [0.52, 1], [0.85, 0], [1, 0]]);
      const p = rest(kit);
      const up = key(t, [[0, [8, 22, 62]], [0.38, [80, -74, 8]], [0.52, [80, -74, 8]], [0.85, [54, 74, 16]], [0.93, [50, 72, 18]], [1, [8, 22, 62]]]);
      return { ...p, stance: true, handR: up, handL: kit.lantern ? [50, 64, 62] : key(t, [[0, [8, 22, 62]], [0.38, [36, 0, 44]], [0.52, [36, 0, 44]], [0.85, [8, 22, 62]], [1, [8, 22, 62]]]), footL: [28, 0, 27], footR: [-36, d * 8, 27, d * 0.55], bob: -2 - d * 96, lean: 0.03 + d * 0.62, headTilt: d * -0.12, wind: 0.1 - d * 0.1, wood: t > 0.45 && t < 0.95 ? 'hand' : t <= 0.45 ? 'ground' : null, knees: 0.3 };
    },
  },
  feed: {
    label: 'Feed the fire',
    seconds: 1.7,
    loop: true,
    hides: ['axe'],
    pose(t, kit) {
      const p = rest(kit);
      const g = key(t, [[0, 0], [0.4, 1], [0.6, 1], [1, 0]]);
      const release = 0.48;
      return { ...p, stance: true, handR: key(t, [[0, [46, 78, 24]], [0.22, [28, 96, 30]], [0.46, [112, 58, 14]], [0.6, [106, 74, 18]], [1, [46, 78, 24]]]), handL: kit.lantern ? [34, 60, 66] : key(t, [[0, [46, 74, 20]], [0.22, [30, 92, 24]], [0.46, [108, 56, 18]], [0.6, [92, 88, 40]], [1, [46, 74, 20]]]), footL: [34, 0, 26], footR: [-30, g * 5, 27, g * 0.35], bob: -5 - g * 24, lean: 0.04 + g * 0.36, headTilt: -g * 0.14, wind: 0.25 - g * 0.3, wood: t < release ? 'hand' : t < 0.72 ? (t - release) / 0.24 : null, reach: !kit.lantern, warm: true };
    },
  },
  shiver: {
    label: 'Freezing',
    seconds: 1.6,
    loop: true,
    hides: ['axe'],
    pose(t, kit) {
      const j = sin(t * TAU * 11) * (0.7 + 0.3 * sin(t * TAU));
      return { ...rest(kit), handR: [34 + j, 104 + j * 1.5, -12], handL: kit.lantern ? [44, 72 + j, 50] : [38 - j, 88 + j, -10], elbowR: [0.1, -1, -0.7], elbowL: [0.1, -1, 0.7], footL: [7, 0, 16, 0], footR: [-5, 0, 16, 0], s: j * 0.9, knees: -0.25, bob: -15 + sin(t * TAU) * 1.5, lean: 0.17 + j * 0.006, shrug: 9 + j, headTilt: 0.1 + j * 0.012, wind: 0.35 + 0.2 * sin(t * TAU * 2), cold: 1, breath: t, hug: true };
    },
  },
  cook: fire('Marshmallow', 4, (t, b) => ({ handR: [58 + b * 2, 66 + b * 3, 30], handL: [34, 16 + b, 34], lean: 0.12 + b * 0.012, headTilt: 0.04 + b * 0.02, stick: 0.2 + b * 0.05 })),
  cookCosy: fire('Marshmallow, knees up', 5, (t, b) => ({ footL: [58, 0, 14], footR: [50, 0, 16], handR: [66 + b * 2, 74 + b * 2, 26], handL: [70, 40 + b, -6], elbowL: [0.2, -0.6, 1], lean: 0.2 + b * 0.01, headTilt: 0.12 + b * 0.025, sway: 0.03, knees: 0.1, stick: 0.08 + b * 0.04, hug: false })),
  cookBoth: fire('Marshmallow, two hands', 3.4, (t, b) => ({ footL: [90, 0, 38], footR: [78, 0, 40], handR: [72 + b * 2, 48 + b * 2, 8], handL: [48 + b * 2, 42 + b * 2, 2], elbowR: [-0.5, -0.6, -1], elbowL: [-0.3, -0.7, 1], lean: 0.34 + b * 0.012, headTilt: -0.12 + b * 0.015, stick: 0.12 + sin(t * TAU * 2) * 0.03 })),
  cookLean: fire('Marshmallow, leaning back', 5, (t, b) => ({ footL: [128, 0, 10, -0.3], footR: [126, 11, -2, -0.42], handR: [54 + b * 3, 78 + b * 4, 34], handL: [-40, 2, 50], elbowL: [-0.8, 0, 0.4], lean: -0.13 + b * 0.012, headTilt: 0.1 + b * 0.02, knees: 0.05, stick: 0.02 + b * 0.05 })),
  cookGround: fire('Marshmallow, cross-legged', 4.4, (t, b) => ({ bob: -232, footL: [46, -14, -20, 0.1], footR: [60, -16, -16, 0.1], knees: 5, handR: [66 + b * 2, 68 + b * 3, 28], handL: [44, 26 + b, 28], lean: 0.1 + b * 0.012, headTilt: 0.02 + b * 0.02, stick: 0.16 + b * 0.04, seat: 'ground' })),
  cookEat: fire('Marshmallow, tasting', 5.2, (t, b) => {
    const near = key(t, [[0, 0], [0.22, 0], [0.38, 1], [0.8, 1], [0.96, 0], [1, 0]]);
    const bite = key(t, [[0.56, 0], [0.62, 1], [0.72, 1], [0.78, 0]]);
    return { handR: [lerp(60, 0, near) + bite * 3, lerp(64, 102, near) + b * 2 + bite * 28, lerp(28, 66, near)], elbowR: [-0.7, -0.6, -1], handL: [36, 18 + b, 34], lean: lerp(0.14, 0.05, near), headTilt: lerp(0.03, 0.08, near) + bite * 0.05, stick: lerp(0.18, 0.88, near), short: near * 0.42, steam: near };
  }),
  warmHands: fire('Warm the hands', 3.6, (t, b) => ({ handR: [74 + b * 3, 66 + sin(t * TAU + 1) * 3, 16], handL: [78 - b * 3, 60 + b * 3, 12], elbowR: [-0.5, -0.8, -0.8], elbowL: [-0.5, -0.8, 0.8], lean: 0.22 + b * 0.014, shrug: 4 + b * 2, headTilt: 0.02 + b * 0.02, stick: undefined })),
};
