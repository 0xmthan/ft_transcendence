import { Brush, clamp, clipped, curve, ellipse, INK, lerp, light, Limb, mix, smooth, svg } from './draw.js';
import { armhole, around, inkLine } from './fit.js';
import { ANIMATIONS } from './poses.js';
import { project, solve, SPINE } from './rig.js';
import { drawBackHead, drawFace } from './head.js';
import { drawFrontFace, drawStraightBackHead } from './face.js';
import { hairSway } from './pieces/hair/shared.js';
import { packStraps } from './pieces/packs/shared.js';
import { drawHand } from './hands.js';
import { drawBareArm, drawBust, skinLine } from './body.js';
import { BELTS, BOOTS, BOTTOMS, CAPES, GLOVES, HAIR, HATS, NECK, PACKS, TOPS } from './pieces/index.js';
import { AXES, glow, LANTERNS, log, seatLog, snowball } from './gear.js';
import { EYE_COLORS, HAIR_COLORS, LIPS, PLAYER_COLORS, SKINS } from './catalog.js';

const pick = (list, i) => list[i % list.length];
const prepared = new WeakMap();
function prepare(config) {
  let c = prepared.get(config);
  if (c) return c;
  const player = config.player ? PLAYER_COLORS[config.player - 1].colors : null;
  c = { ...config };
  if (player && c.neck !== 'scarf' && c.neck !== 'kerchief') c.neck = 'kerchief';
  c.c = {};
  for (const [slot, table] of Object.entries({ top: TOPS, bottom: BOTTOMS, boots: BOOTS, gloves: GLOVES, neck: NECK, belt: BELTS, hat: HATS, cape: CAPES })) {
    c[slot] ??= 'none';
    const colors = table[c[slot]].colors;
    c.c[slot] = colors ? pick(colors, c[slot + 'Color'] ?? 0) : [];
  }
  if (player) c.c.neck = player;
  c.c.axe = pick(AXES.colors, c.axeColor ?? 0);
  c.c.lantern = pick(LANTERNS.colors, c.lanternColor ?? 0);
  c.colors = { skin: SKINS[c.skin].color, hair: HAIR_COLORS[c.hairColor].color, eye: EYE_COLORS[c.eyeColor].color, lips: pick(LIPS, c.makeupColor ?? 0)[0], shadow: pick(LIPS, c.makeupColor ?? 0)[1] };
  prepared.set(config, c);
  return c;
}

const blinkAt = (now) => {
  const t = now % 3.7;
  return t < 0.16 ? Math.sin((t / 0.16) * Math.PI) : 0;
};

function blend(a, b, t) {
  const out = { ...b };
  for (const [k, v] of Object.entries(b)) {
    const w = a[k];
    if (Array.isArray(v) && Array.isArray(w)) out[k] = v.map((n, i) => (w[i] ?? 0) + (n - (w[i] ?? 0)) * t);
    else if (['bob', 'lean', 's', 'sway', 'twist', 'shrug', 'headTilt', 'wind', 'swing', 'axe'].includes(k) && typeof v === 'number') out[k] = (w ?? 0) + (v - (w ?? 0)) * t;
  }
  for (const k of ['straight', 'aside']) out[k] = (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * t;
  return out;
}

export function drawCharacter(ctx, config, opts = {}) {
  const { anim = 'idle', t = 0, view = 'front', now = 0, load = 0, items = {}, ink = 2.6, shadow = true, effects = true, dust = '#f2f7fd', from } = opts;
  const cfg = prepare(config);
  const a = ANIMATIONS[anim];
  const moving = /^(walk|run)/.test(anim);
  const kit = { fem: cfg.sex === 'female', axe: (items.axe && !a.hides?.includes('axe')) || a.needs === 'axe', lantern: items.lantern && !a.hides?.includes('lantern') };
  const bag = !a.hides?.includes('back') && PACKS[items.pack]?.draw ? PACKS[items.pack] : null;
  const bagColors = bag && pick(bag.colors, cfg.packColor ?? 0);
  let pose = a.pose(t, kit);
  if (from && from.mix < 1) pose = blend(ANIMATIONS[from.anim].pose(from.t, kit), pose, from.mix);
  const front = view === 'front';
  const g = new Brush(ctx, ink);

  const axeDir = [Math.cos(pose.axe ?? 0.5), Math.sin(pose.axe ?? 0.5), 0];
  if (pose.twoHands) pose.handL = [pose.handR[0] - axeDir[0] * 27, pose.handR[1] - axeDir[1] * 27, -pose.handR[2] + 6];
  pose.handL ??= [8, 22, 60];
  if (pose.breath !== undefined) pose.breath = now % 100;

  const j = solve(pose, cfg.sex, view);
  const sx = j.neck[0] - j.pelvis[0];
  const sy = j.neck[1] - j.pelvis[1];
  const stretch = Math.hypot(sx, sy) / SPINE;
  const tilt = Math.atan2(sx, -sy);
  const turn = (pose.twist ?? 0) * (front ? 7 : -7);
  const m = ([x, y]) => {
    const [lx, ly] = [x + turn * (y / -188), y * stretch];
    return [j.pelvis[0] + lx * Math.cos(tilt) - ly * Math.sin(tilt), j.pelvis[1] + lx * Math.sin(tilt) + ly * Math.cos(tilt)];
  };
  j.toTorso = ([px, py]) => {
    const [dx, dy] = [px - j.pelvis[0], py - j.pelvis[1]];
    const ly = -dx * Math.sin(tilt) + dy * Math.cos(tilt);
    return [dx * Math.cos(tilt) + dy * Math.sin(tilt) + (turn * ly) / (188 * stretch), ly / stretch];
  };
  const r = { ...j, cfg, m, kit, running: a.running, loose: TOPS[cfg.top].loose };
  r.wear = { boots: BOOTS[cfg.boots], bottom: BOTTOMS[cfg.bottom] };
  const at = ctx.getTransform();
  r.flip = opts.flip ?? at.a * at.d - at.b * at.c < 0;
  r.even = front && (pose.straight ?? 0) > 0.5;
  r.flat = !pose.seat && (pose.straight ?? 0) > 0.5;
  for (const k of ['legL', 'legR', 'armL', 'armR']) r[k] = { ...j[k], limb: new Limb(j[k].a, j[k].b, j[k].c) };
  for (const k of ['armL', 'armR']) r[k].out = (k === 'armR') === front ? 1 : -1;
  r.inTorso = (fn) => {
    ctx.save();
    ctx.translate(j.pelvis[0], j.pelvis[1]);
    ctx.rotate(tilt);
    ctx.transform(1, 0, -turn / 188, stretch, 0, 0);
    fn();
    ctx.restore();
  };
  const top = TOPS[cfg.top];
  const bottom = BOTTOMS[cfg.bottom];
  const wind = pose.wind ?? 0;
  const straight = (pose.look ?? pose.straight ?? 0) > 0.5;
  const headTilt = tilt * 0.55 + (pose.headTilt ?? 0) * (front ? 1 : 1);
  const inHead = (fn) => {
    const s = cfg.sex === 'male' ? 0.97 : 0.93;
    g.at(j.head[0], j.head[1], headTilt, s, s, () => {
      ctx.translate(front ? (straight ? 0 : -4) : straight ? 4 : 3, -47);
      fn();
    });
  };
  const hat = HATS[cfg.hat];
  const hair = straight && front ? HAIR[cfg.hair].straight : HAIR[cfg.hair];
  const hairC = cfg.colors.hair;
  const { close } = HAIR[cfg.hair];
  const S = Object.assign(hairSway(wind + (pose.bounce ?? 0) * 0.04, !!hat.cut), { snug: !!hat.hem && close });
  const underHat = (fn) => {
    if (!hat.cut) return fn();
    ctx.save();
    if (hat.hem && close) {
      const hem = hat.hem(front, straight).map(([x, y], i, all) => [x + (i === 0 ? -3 : i === all.length - 1 ? 1 : 0), y - 4]);
      ctx.clip(svg(`M-300 ${hem[0][1] + 30} H${hem[0][0]} ${hem.map(([x, y]) => `L${x} ${y}`).join(' ')} V${hem.at(-1)[1] + 30} H300 V400 H-300 Z`));
      fn();
      ctx.restore();
      return;
    }
    const [left, right] = straight ? [Math.max(...hat.cut), Math.max(...hat.cut)] : hat.cut;
    ctx.clip(svg(`M-300 ${straight ? left : left - 8} L-50 ${left} L50 ${right} L300 ${right} V400 H-300 Z`));
    fn();
    ctx.restore();
  };

  if (shadow) {
    const lift = Math.min(1, Math.max(0, Math.min(pose.footL[1], pose.footR[1]) / 60));
    ctx.save();
    ctx.globalAlpha = 0.3 * (1 - lift * 0.5);
    const gr = ctx.createRadialGradient(0, 0, 8, 0, 0, 80);
    gr.addColorStop(0, '#0c1020');
    gr.addColorStop(0.6, '#0c1020');
    gr.addColorStop(1, 'rgba(12,16,32,0)');
    ctx.fillStyle = gr;
    ctx.translate(10, 4);
    ctx.scale(1.05, 0.27);
    ctx.fillRect(-90, -90, 180, 180);
    ctx.restore();
  }

  const foldedLeg = (l, boots, under, right) => {
    const { a, b, c } = l.limb;
    const past = (p, q) => [2 * q[0] - p[0], 2 * q[1] - p[1]];
    const part = (name) => {
      const thigh = name === 'thigh';
      const limb = thigh ? new Limb(a, b, past(a, b)) : new Limb(past(c, b), b, c);
      const long = Math.hypot(b[0] - (thigh ? a : c)[0], b[1] - (thigh ? a : c)[1]) || 1;
      const round = (r.b.knee + 12) / long;
      clipped(ctx, thigh ? limb.tube(-0.4, 1 + round, [[0, 80]], 0, 0) : limb.tube(1 - round, 2.6, [[0, 80]], 0, 0), () => bottom.leg(g, r, { ...l, limb, part: name }, cfg.c.bottom, right));
    };
    const shoe = () => boots.draw(g, r, l, cfg.c.boots);
    if (under) shoe();
    part(front ? 'thigh' : 'shin');
    if (!front && !under && boots.top >= 1) shoe();
    part(front ? 'shin' : 'thigh');
    if (!under && (front || boots.top < 1)) shoe();
  };
  const leg = (k) => {
    const l = r[k];
    const boots = BOOTS[cfg.boots];
    const under = boots.low && bottom.long && !(boots.tuck && bottom.tight);
    if (pose.seat === 'ground') return foldedLeg(l, boots, under, k === 'legR');
    if (under) boots.draw(g, r, l, cfg.c.boots);
    bottom.leg(g, r, l, cfg.c.bottom, k === 'legR');
    if (!under) boots.draw(g, r, l, cfg.c.boots);
    if (front || !pose.seat || under || boots.top < 1) return;
    const { a: hip, b: knee } = l.limb;
    const thigh = new Limb(hip, knee, knee.map((v, i) => 2 * v - hip[i]));
    clipped(ctx, thigh.tube(-0.2, 0.9, [[0, r.b.thigh + 14]], 0, 0), () => bottom.leg(g, r, { ...l, limb: thigh, thigh: true }, cfg.c.bottom, k === 'legR'));
  };
  const flat = (p) => [p[0], p[1]];
  const screen = (p) => flat(project(view, p));
  const drawAxe = () => {
    const h = r.armR.limb;
    const [hx, hy] = h.point(2.13);
    const d = screen(axeDir);
    const long = Math.hypot(d[0], d[1]);
    g.at(hx, hy, Math.atan2(d[1], d[0]), 0.72 + 0.28 * long, 1, () => AXES.draw(g, cfg.c.axe));
  };
  const lanternAt = r.armL.limb.point(2.16);
  const flick = Math.sin(now * 13) * 0.5 + Math.sin(now * 23.7) * 0.5;
  const drawLantern = () => {
    if (!kit.lantern) return;
    g.at(lanternAt[0], lanternAt[1], (pose.swing ?? 0) + wind * -0.12, 1, 1, () => LANTERNS.draw(g, cfg.c.lantern, flick, items.lantern !== 'unlit'));
  };
  const chopping = kit.axe && a.needs === 'axe';
  const heldInRight = () => {
    if (kit.axe && !chopping) drawAxe();
    if (pose.stick !== undefined) drawStick();
  };
  const arm = (k) => {
    const q = r[k];
    const { skin } = cfg.colors;
    const opening = r.even && top.opening?.(r);
    const hang = r.even && !q.free && top.hang;
    const fist = a.running && !(k === 'armR' ? kit.axe : kit.lantern);
    const back = clamp((24 - j[k].c[2] + j[k].a[2]) / 46, 0, 1);
    const hole = hang && armhole(r, q.out > 0 ? -1 : 1, hang, fist ? -60 : top.cuff ? -16 : lerp(-72, -30, smooth(back)));
    if (hole) around(hole.front);
    const beside = (fn) => {
      ctx.save();
      if (hole) ctx.clip(hole.front, 'evenodd');
      if (opening) ctx.clip(around(curve(opening.map((v) => [...m(v), 1]))), 'evenodd');
      fn();
      ctx.restore();
    };
    beside(() => drawBareArm(g, r, q, skin, top.bare?.(r.sex) ? 0 : 0.5));
    const gl = GLOVES[cfg.gloves];
    const longSleeve = top.long;
    if (longSleeve && gl.arm) {
      clipped(ctx, q.limb.tube(hole ? 1.78 : 1.62, 2.9, [[0, 60]], 0, 0), () => gl.arm(g, r, q, cfg.c.gloves));
    }
    beside(() => top.arm(g, r, q, cfg.c.top));
    if (hole && !fist) top.cuff?.(g, r, q, cfg.c.top);
    if (!longSleeve) gl.arm?.(g, r, q, cfg.c.gloves);
    if (hole) r.inTorso(() => {
      const c = cfg.c.top[0];
      g.taper(hole.seam.map(([x, y]) => [x * 1.05, y]), light(c, 0.4), 3.4, 0.4);
      g.line(curve(hole.seam, false), mix(c, INK, 0.5), g.ink * 0.42, 0.75);
      inkLine(g, hole.edge, mix(c, INK, 0.84), g.ink * 0.95, 0.35);
    });
    const grip = (k === 'armR' && (kit.axe || pose.stick !== undefined || pose.snowball === 'hand')) || (k === 'armL' && (kit.lantern || pose.twoHands)) || pose.hug || a.running || pose.wood === 'hand';
    if (hole && fist) return onlyForearm(k);
    if (k === 'armR') heldInRight();
    if (k === 'armL') drawLantern();
    drawHand(g, r, q, cfg, grip);
    if (k === 'armR' && pose.snowball === 'hand') {
      const [x, y] = q.limb.point(2.26);
      snowball(g, x, y);
    }
  };
  const stickTip = () => {
    const h = r.armR.limb.point(2.13);
    const a3 = pose.stick;
    const d = screen([Math.cos(a3), Math.sin(a3), 0.1]);
    const long = 232 * (1 - (pose.short ?? 0));
    return [h, [h[0] + d[0] * long, h[1] + d[1] * long], d];
  };
  function drawStick() {
    const [h, tip, d] = stickTip();
    const tail = [h[0] - d[0] * 34, h[1] - d[1] * 34];
    g.line(curve([tail, h, tip], false), '#2f1f1a', 6);
    g.line(curve([tail, h, tip], false), '#8a6238', 4.2);
    g.line(curve([[tail[0] - 0.6, tail[1] - 1], [h[0] - 0.6, h[1] - 1], [tip[0], tip[1] - 1]], false), '#c89a62', 1, 0.8);
    const at = (u) => [h[0] + (tip[0] - h[0]) * u, h[1] + (tip[1] - h[1]) * u];
    const [fx, fy] = at(0.62);
    g.taper([[fx, fy], [fx + d[0] * 9 - 3, fy + d[1] * 9 - 7], [fx + d[0] * 14 - 4, fy + d[1] * 14 - 13]], '#6a4628', 3.4);
    for (const u of [0.2, 0.42, 0.8]) g.fill(ellipse(...at(u), 1.6, 1), '#4a2f20', 0.8);
    const toast = Math.round(Math.min(1, pose.spin * 1.3) * 24) / 24;
    const c = mix('#fdf6ea', '#d9913f', toast * 0.7);
    g.at(tip[0], tip[1], Math.atan2(d[1], d[0]), 1, 0.84 + 0.16 * Math.abs(Math.cos(pose.spin * 12.56)), () => g.paint(svg('M-14 -11 Q-13 -13.5 -9 -13.6 Q0 -14.6 9 -13.6 Q13.6 -13.4 14 -10 Q16 0 14 10 Q13.6 13.4 9 13.6 Q0 14.6 -9 13.6 Q-13.4 13.4 -14 10 Q-16 0 -14 -11 Z'), c, {
      w: 0.7,
      line: '#7a4a30',
      shade: [3, 5],
      shadow: mix('#d0bcc8', '#8a4a20', toast),
      inside: () => {
        g.soft(-3, 9, 12, 6, '#8a4218', toast * 0.75);
        g.soft(8, -8, 6, 4, '#8a4218', toast * 0.5);
        for (let i = 0; i < 6; i++) g.fill(ellipse(-9 + ((i * 7) % 19), 4 + ((i * 5) % 8), 1.2, 0.8), '#6a3012', toast * 0.6);
        g.soft(-5, -7, 6, 3.4, '#ffffff', 0.9);
      },
    }),
    );
    if (effects && pose.steam) for (let i = 0; i < 3; i++) {
      const u = (now * 0.5 + i / 3) % 1;
      g.soft(tip[0] + Math.sin(u * 5 + i * 2) * 6, tip[1] - 14 - u * 34, 5 + u * 8, 6 + u * 9, '#ffffff', 0.4 * (1 - u) * pose.steam);
    }
  }
  const depth = (k) => (j['arm' + k].c[2] + j['arm' + k].b[2]) / 2 - j.pelvis[2];
  const turnsIn = ({ a: s, b, c }) => {
    const [ux, uy, fx, fy] = [b[0] - s[0], b[1] - s[1], c[0] - b[0], c[1] - b[1]];
    const long = Math.hypot(fx, fy);
    const stretched = long > 40 && ux * fx + uy * fy > 0.75 * long * Math.hypot(ux, uy);
    return fx < -6 && !stretched;
  };
  const near = { R: front || (!pose.hug && !turnsIn(j.armR)) || (straight ? depth('R') > 10 : depth('R') > -6), L: front ? pose.twoHands || pose.hug || pose.reach || (straight ? depth('L') > 8 : pose.handL[2] < 30) : !pose.twoHands && depth('L') >= (straight ? 10 : 4) };
  r.armR.near = true;
  r.armL.near = (near.L && !front) || r.even;
  const raised = (k) => j['arm' + k].c[1] < j.neck[1] + 56 || j['arm' + k].b[1] < j['arm' + k].a[1] + 24;
  const forearm = (k, from = 0.62, slim = 1) => {
    const q = r['arm' + k];
    clipped(ctx, q.limb.tube(from, 2.9, [[0, 34 * slim], [1, 36 * slim], [2, 70 * slim], [3, 90 * slim]], 1, 0.1), () => {
      r['arm' + k] = { ...q, near: false };
      arm('arm' + k);
      r['arm' + k] = q;
    });
  };
  const bareElbow = top.elbow === 'bare';
  const elbowSize = r.b.elbow + (bareElbow ? 2 : 5);
  const elbowEnd = (at, [dx, dy], beside, inset = 0.8) => {
    if (top.long || top.elbow === 'covered') return;
    ctx.save();
    beside.rect(-3000, -3000, 6000, 6000);
    ctx.clip(beside, 'evenodd');
    const w = elbowSize - inset;
    const end = [-1.75, -1.1, -0.4, 0.4, 1.1, 1.75].map((q) => [at[0] + (dx * Math.cos(q) + dy * Math.sin(q)) * w, at[1] + (dy * Math.cos(q) - dx * Math.sin(q)) * w]);
    g.line(curve(end, false), bareElbow ? skinLine(cfg.colors.skin) : '#2a2430', g.ink * 0.85);
    ctx.restore();
  };
  const onlyForearm = (k) => {
    const whole = r[k];
    const { b, c } = whole.limb;
    const long = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const [dx, dy] = [(c[0] - b[0]) / long, (c[1] - b[1]) / long];
    const limb = new Limb([b[0] - dx * 90, b[1] - dy * 90], b, c);
    const w = elbowSize;
    clipped(ctx, limb.tube(1, 2.9, [[1, w - 2.2], [1.25, w + 16], [2, 70], [3, 90]], 1, 1), () => {
      r[k] = { ...whole, limb, near: false, free: true };
      arm(k);
      r[k] = whole;
    });
    elbowEnd(b, [-dx, -dy], whole.limb.tube(0, 0.97, [[0, w - 1]], 0, 0));
  };
  const onlyUpperArm = (k) => {
    const whole = r[k];
    const { a: s, b } = whole.limb;
    const long = Math.hypot(b[0] - s[0], b[1] - s[1]) || 1;
    const [dx, dy] = [(b[0] - s[0]) / long, (b[1] - s[1]) / long];
    const limb = new Limb(s, b, [b[0] + dx * 75, b[1] + dy * 75]);
    clipped(ctx, limb.tube(-0.8, 1, [[0.7, 70], [1, elbowSize - 2.2]], 1, 0), () => {
      r[k] = { ...whole, limb };
      arm(k);
      r[k] = whole;
    });
    elbowEnd(b, [dx, dy], whole.limb.tube(1.03, 2, [[0, elbowSize - 1]], 0, 0), 2.6);
  };
  const pack = () => {
    if (bag) r.inTorso(() => {
      ctx.translate(front ? -14 : -8, 0);
      bag.draw(g, bagColors, load);
    });
  };
  const stowed = () => {
    if (!items.axe || kit.axe) return;
    r.inTorso(() => g.at(front ? -20 : -6, -120, front ? -2.05 : -1.05, 1, front ? -1 : 1, () => AXES.draw(g, cfg.c.axe)));
  };
  const woodInHand = () => {
    if (pose.wood !== 'hand') return;
    const p = r.armR.limb.point(2.2);
    log(g, p[0] + 8, p[1] + 2, front ? 0.12 : -0.12);
  };
  const neck = () => r.inTorso(() => drawBust(g, r, cfg, j.toTorso(j.head)));
  const torso = (between) => {
    neck();
    bottom.hips?.(g, r, cfg.c.bottom);
    between?.();
    bottom.over?.(g, r, cfg.c.bottom);
    top.skirt?.(g, r, cfg.c.top);
    r.inTorso(() => {
      top.body(g, r, cfg.c.top, cfg);
      BELTS[cfg.belt].draw?.(g, r, cfg.c.belt);
      if (front && bag) packStraps(g, bagColors);
    });
  };
  const cape = CAPES[cfg.cape];
  const collar = () => r.inTorso(() => {
    if (!(cfg.neck === 'scarf' && cfg.top === 'sweater')) top.collar?.(g, r, cfg.c.top);
    NECK[cfg.neck].draw?.(g, r, cfg.c.neck);
  });
  const seat = () => {
    if (pose.seat === true) {
      const [x, y] = screen([-6, 44, 0]);
      seatLog(g, x, y);
    }
  };

  const legs = pose.straight > 0.5 && j.legL.c[2] > j.legR.c[2] ? ['legR', 'legL'] : ['legL', 'legR'];
  r.topLeg = r[legs[1]];

  const puffs = () => {
    if (!effects || !a.running) return;
    for (const o of [0, 0.5]) {
      const u = (t + o) % 1;
      if (u < 0.45) {
        const back = -30 - u * 90;
        const [px, py] = screen([back, 4 + u * 26, o ? -20 : 20]);
        const [x, y] = pose.straight > 0.5 ? [o ? -20 : 20, (front ? back : -back) * 0.3 - u * 26] : [px, py];
        for (let i = 0; i < 4; i++) g.fill(ellipse(x + i * 8 - 14, y - ((i * 5) % 9) * u * 3, (4 + i) * (1 - u) * 1.6), dust, 0.6 * (1 - u / 0.45));
      }
    }
  };
  const puffsBehind = front && pose.straight > 0.5;
  if (puffsBehind) puffs();

  if (front) {
    const behindLog = pose.seat === true;
    if (behindLog) cape.behind?.(g, r, cfg.c.cape);
    seat();
    if (items.lantern && !kit.lantern) g.at(-96, -72, 0, 1.05, 1.05, () => LANTERNS.draw(g, cfg.c.lantern, flick, items.lantern !== 'unlit'));
    stowed();
    pack();
    if (!hat.full) inHead(() => underHat(() => hair.behind?.(g, hairC, S)));
    if (hat.behind) inHead(() => hat.behind(g, cfg.c.hat, true, wind, straight));
    if (!behindLog) cape.behind?.(g, r, cfg.c.cape);
    const outside = !pose.seat && (r.even || (straight && cape.front));
    if (!outside) arm('armL');
    if (pose.seat) bottom.behind?.(g, r, cfg.c.bottom);
    for (const k of legs) leg(k);
    torso();
    cape.front?.(g, r, cfg.c.cape);
    if (pose.wood === 'hand') woodInHand();
    const whole = pose.twoHands;
    const inFront = pose.seat || pose.hug || pose.reach;
    const crossing = () => {
      if (outside) return arm('armL');
      if (!near.L) return;
      if (whole || inFront) return arm('armL');
      if (straight && !kit.lantern) return onlyForearm('armL');
      const wide = straight && !kit.lantern ? 30 : 70;
      clipped(ctx, r.armL.limb.tube(straight ? 1 : 0.86, 2.9, [[0, 16], [0.9, 17], [1.15, straight ? 24 : 36], [2, wide], [3, wide]], 1, 0.1), () => arm('armL'));
    };
    const over = whole ? j.armR.c[1] < j.neck[1] + 100 : raised('R') || pose.hug;
    const bare = cfg.cape === 'none';
    if (whole) arm('armR');
    if (!over || (whole && !bare)) crossing();
    if (!whole) arm('armR');
    collar();
    r.inTorso(() => cape.over?.(g, r, cfg.c.cape));
    inHead(() => {
      (straight ? drawFrontFace : drawFace)(g, cfg, pose, blinkAt(now));
      ctx.save();
      if (hat.full) ctx.clip(svg(straight ? 'M-37 -80 H37 V300 H-37 Z' : 'M-34 -80 H60 V300 H-34 Z'));
      underHat(() => hair.front(g, hairC, S));
      ctx.restore();
      hat.draw?.(g, cfg.c.hat, true, wind, straight, close);
      if (!hat.full) hair.over?.(g, hairC, S);
    });
    if (over || chopping) {
      if (whole && bare && j.armR.c[1] < j.neck[1] + 40) forearm('R', 0.5);
      if (whole && !(bare && over)) onlyForearm('armL');
      else crossing();
      if (chopping) {
        drawAxe();
        onlyForearm('armR');
      } else {
        forearm('R');
        onlyForearm('armR');
      }
    }
    if (pose.stick !== undefined && pose.short > 0.03) {
      drawStick();
      forearm('R', 1.5, 0.5);
    }
  } else {
    if (pose.wood === 'hand') woodInHand();
    if (!near.R) arm('armR');
    if (!near.L) {
      ctx.save();
      if ((moving || anim === 'throw') && !kit.lantern) {
        const x = (j.neck[0] + j.pelvis[0]) / 2;
        ctx.beginPath();
        ctx.rect(x - 1000, -2000, 1000, 4000);
        ctx.clip();
      }
      arm('armL');
      ctx.restore();
    }
    for (const k of legs) leg(k);
    torso(seat);
    if (!near.R) onlyUpperArm('armR');
    for (const k of ['L', 'R']) if (near[k]) arm('arm' + k);
    if (chopping && !raised('R')) {
      drawAxe();
      if (near.R) onlyForearm('armR');
    }
    collar();
    cape.back?.(g, r, cfg.c.cape);
    for (const k of ['L', 'R']) if (near[k] && raised(k)) {
      forearm(k);
      onlyForearm('arm' + k);
    }
    pack();
    stowed();
    inHead(() => {
      (straight ? drawStraightBackHead : drawBackHead)(g, cfg);
      ctx.save();
      if (hat.full) ctx.clip(ellipse(0, 0, 1));
      underHat(() => hair.back(g, hairC, S, straight));
      ctx.restore();
      hat.draw?.(g, cfg.c.hat, false, wind, straight, close);
    });
    if (chopping && raised('R')) {
      drawAxe();
      onlyForearm('armR');
    }
    if (items.lantern && !kit.lantern) g.at(-100, -66, 0, 1.05, 1.05, () => LANTERNS.draw(g, cfg.c.lantern, flick, items.lantern !== 'unlit'));
  }

  if (!puffsBehind) puffs();
  if (effects && typeof pose.snowball === 'number') {
    const u = pose.snowball;
    const [x, y] = screen([150 + u * 520, 430 + u * 120 - u * u * 420, -10]);
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (1 - u) * 4);
    for (let i = 1; i < 5; i++) g.fill(ellipse(x - i * 13, y + (front ? -i * 3 : i * 3) + Math.sin(i * 5) * 3, 5 - i), '#ffffff', 0.7);
    snowball(g, x, y);
    ctx.restore();
  }
  if (pose.wood === 'ground') {
    const [x, y] = screen([92, 10, 4]);
    log(g, x, y, front ? 0.12 : -0.12);
  }
  if (effects && typeof pose.wood === 'number') {
    const u = pose.wood;
    const [x, y] = screen([150 + u * 70, 300 - u * u * 190, -10]);
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (1 - u) * 3);
    log(g, x, y, 0.12 + u * 1.2);
    ctx.restore();
  }
  if (effects && pose.hit) {
    const u = pose.hit;
    const [x, y] = screen([190, 235, -14]);
    for (let i = 0; i < 7; i++) {
      const an = -2.9 + i * 0.42;
      const d = 20 + u * 90 * (0.6 + ((i * 7) % 5) / 8);
      g.at(x + Math.cos(an) * d, y + Math.sin(an) * d + u * u * 60, i + u * 5, 1 - u * 0.5, 1 - u * 0.5, () => g.paint(svg('M-7 -4 L8 -2 L5 5 L-6 4 Z'), i % 2 ? '#d9ae72' : '#8a5a38', { w: 0.6, shade: null }));
    }
  }
  if (effects && pose.cold) {
    const u = (now * 0.8) % 1;
    const [x, y] = [j.head[0] + (front ? 34 : 40), j.head[1] - 18];
    if (front) for (let i = 0; i < 3; i++) {
      const q = (u + i / 3) % 1;
      g.fill(ellipse(x + q * 46, y - q * 20, 5 + q * 15, 4 + q * 11), '#eef6ff', 0.42 * (1 - q));
    }
  }
  if (effects && items.lantern && items.lantern !== 'unlit') {
    const [x, y] = kit.lantern ? [lanternAt[0], lanternAt[1] + 44] : front ? [-96, -26] : [-100, -20];
    glow(g, x, y, 170 + flick * 6, 1);
  }
  return { joints: j, stickTip: pose.stick !== undefined ? stickTip()[1] : null };
}
