import { clipped, curve, dark, ellipse, INK, lerp, light, mix, p, rnd, sample } from './draw.js';
import { braid, lock } from './pieces/hair/shared.js';

export const EXPRESSIONS = {
  normal: { open: 0.88, brow: 0.5, browY: 0, mouth: 'calm' },
  happy: { open: 0.84, brow: 0.6, browY: -1.4, mouth: 'smile', cheek: 0.4, lower: 0.9 },
  determined: { open: 0.86, brow: -2, browY: 1.6, mouth: 'firm' },
  freezing: { open: 0.62, brow: 2.4, browY: 0.4, mouth: 'chatter', cheek: 0.7, lower: 0.5 },
  peaceful: { open: 0.5, brow: 0.5, browY: -0.4, mouth: 'gentle', cheek: 0.25 },
};
export const EYES = {
  round: { w: 0.98, h: 1.16, tilt: 0.03 },
  almond: { w: 1.08, h: 1, tilt: 0.1 },
  sharp: { w: 1.12, h: 0.84, tilt: 0.16 },
  sleepy: { w: 1.06, h: 0.98, tilt: 0.02, lid: 0.26 },
};
const FACES = { soft: [0.9, -2], sharp: [-1.6, 1.2], strong: [2.4, 0.4] };

export const skinShadow = (c, t = 0.32) => mix(c, '#7c2f49', t);
export const skinLight = (c, t = 0.45) => mix(c, '#fff1dc', t);
export const skinLine = (c) => mix(mix(c, '#5c1f30', 0.62), INK, 0.4);

function faceShape(sex, face) {
  const [j, c] = FACES[face];
  const q = sex === 'male' ? p('34,-30 37,-14 36,-5 33,3 34.4,12 33.4,23 31,35 27,46 20.5,52.6 11.5,53.6 2,50.6 -11,42.5 -19.5,31 -22.5,16 -25,0 -27,-20 -15,-44 10,-52 28,-44') : p('33,-30 35.4,-14 34.2,-5 31.4,3 32.7,11.5 31.4,21 28,32 23.6,41.6 18.6,47.6 12.6,48.9 5.4,46.4 -7,39 -15.8,29 -20.2,16 -24,0 -26,-20 -14,-44 10,-52 27,-44');
  return q.map(([x, y], i) => (i >= 5 && i <= 8 ? [x + j * 0.5, y + (i > 6 ? c : 0)] : i >= 9 && i <= 13 ? [x - j, y + (i < 12 ? c : 0)] : [x, y]));
}

export function eye(g, cfg, ex, blink) {
  const { ctx } = g;
  const e = EYES[cfg.eyes];
  const fem = cfg.sex === 'female';
  const { skin } = cfg.colors;
  const open = Math.max(0, ex.open * (1 - blink)) * (1 - (e.lid ?? 0));
  const h = (fem ? 1.12 : 0.88) * e.h;
  const low = 1 - (ex.lower ?? 0) * 0.35;
  const up = (x, y, closed) => [x * e.w, lerp(closed, y * h, open)];
  const lid = [[-8.2 * e.w, 1.2], up(-6, -2.7, 2.9), up(-1.2, -4.9, 4.1), up(3.8, -3.7, 4), [7.9 * e.w, 2.3]];
  const base = [[7.9 * e.w, 2.3], [4 * e.w, 4.1 * low], [-1.4 * e.w, 4.4 * low], [-5.8 * e.w, 3.2 * low]];
  const lash = mix(cfg.colors.hair, '#120c14', 0.82);
  const makeup = fem && cfg.makeup !== 'none';
  if (makeup) {
    const a = cfg.makeup === 'bold' ? 0.62 : 0.32;
    g.soft(-2.6, -2.6, 12, 6.6, cfg.colors.shadow, a, 0.12);
    g.soft(-7.5, 0, 5.5, 4.4, cfg.colors.shadow, a);
  }
  if (open > 0.12) {
    const shape = curve([[...lid[0], 1], ...lid.slice(1, 4), [...lid[4], 1], ...base.slice(1)]);
    ctx.save();
    ctx.clip(shape);
    g.fill(shape, mix('#f6efe9', skin, 0.1));
    g.soft(8, 2.4, 3.4, 3, '#d88f86', 0.75);
    const [ix, iy, ir] = [0.5, -0.5, fem ? 5.4 : 4.6];
    const c = cfg.colors.eye;
    g.fill(ellipse(ix, iy, ir), dark(c, 0.78));
    const gr = ctx.createRadialGradient(ix, iy + 2.6, 0.4, ix, iy, ir);
    gr.addColorStop(0, light(c, 0.55));
    gr.addColorStop(0.45, c);
    gr.addColorStop(1, dark(c, 0.62));
    ctx.fillStyle = gr;
    ctx.fill(ellipse(ix, iy, ir * 0.88));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283 + 0.2;
      g.line(curve([[ix + Math.cos(a) * 1.9, iy + Math.sin(a) * 1.9], [ix + Math.cos(a) * 3.7, iy + Math.sin(a) * 3.7]], false), i % 2 ? light(c, 0.5) : dark(c, 0.5), 0.35, 0.55);
    }
    g.fill(ellipse(ix, iy, 1.75), '#0d0910');
    g.taper([[lid[0][0], lid[0][1] + 0.6], ...lid.slice(1, 4).map(([x, y]) => [x, y + 0.7]), [lid[4][0], lid[4][1]]], '#2a1c30', 3.4, 0.5);
    ctx.restore();
    const seen = Math.min(1, open * 1.3);
    g.fill(ellipse(ix - 1.5, iy - 1.7 * seen, 1.35, 1.35 * seen), '#ffffff', 0.96);
    g.fill(ellipse(ix + 1.7, iy + 1.9, 0.62), '#ffffff', 0.75);
    g.taper([[-7.6 * e.w, 2], base[3], base[2], base[1], [7 * e.w, 2.9]], mix(skin, '#6b2236', 0.62), 0.95, 0.75);
    if (fem) for (const [x, l] of [[-6.4, 1.7], [-4.8, 1.9], [-3, 1.6]]) g.taper([[x * e.w, 3.6 * low], [x * e.w - 0.9, 3.6 * low + l]], lash, 0.55, 0.8);
  }
  const wing = fem ? [-10.6 * e.w, cfg.makeup === 'bold' ? -2 : -0.9] : [-8.9 * e.w, 1.6];
  const heavy = fem ? 1.6 : 1.05;
  g.fill(curve([[8.3 * e.w, 2.5, 1], lid[3], lid[2], lid[1], [lid[0][0] + 0.7, lid[0][1] + 0.2], [...wing, 1], [lid[1][0] - 1.1, lid[1][1] - heavy], [lid[2][0], lid[2][1] - heavy * 0.86], [lid[3][0] + 0.2, lid[3][1] - heavy * 0.5]]), lash);
  if (fem) for (const [x, y, dx, dy] of [[-8, 0.4, -4.4, -2.6], [-6.8, -1.6, -4, -3.6], [-5, -3.2, -2.9, -3.9], [-3, -4.3, -1.7, -3.5]]) {
    const yy = lerp(3.6, y * h, open);
    g.taper([[x * e.w, yy], [x * e.w + dx * 0.55, yy + dy * 0.32], [x * e.w + dx, yy + dy * lerp(0.1, 1, open)]], lash, 0.62);
  }
  g.taper([[-8.4 * e.w, lerp(0.6, -3, open)], [-5 * e.w, lerp(0, -6.3 * h, open)], [0, lerp(-0.6, -7.7 * h, open)], [5 * e.w, lerp(-0.4, -5.6 * h, open)]], skinShadow(skin, 0.72), fem ? 0.95 : 1.25, 0.8);
}

export function brow(g, cfg, ex, near) {
  const c = mix(cfg.colors.hair, '#1c1218', cfg.sex === 'female' ? 0.38 : 0.5);
  const thick = { thin: 1.9, straight: 2.7, thick: 3.7, arched: 2.5 }[cfg.brows] * (cfg.sex === 'male' ? 1.32 : 1);
  const arch = { thin: 3.6, straight: 1.3, thick: 2.6, arched: 3.7 }[cfg.brows];
  const y = (cfg.sex === 'female' ? -9.3 : -7.4) + ex.browY;
  const inner = [near ? 9.8 : 20.4, y - ex.brow];
  const tail = [near ? -12.4 : 34.4, y + (near ? 0.6 : 1.4)];
  const at = (t) => [lerp(inner[0], tail[0], t), lerp(inner[1], tail[1], t) - Math.sin(Math.PI * Math.min(1, t * 0.82)) * arch];
  const k = [0, 0.3, 0.62, 1].map(at);
  g.fill(curve([[k[0][0], k[0][1] - thick * 0.42], [k[1][0], k[1][1] - thick * 0.56], [k[2][0], k[2][1] - thick * 0.42], [...k[3], 1], [k[2][0], k[2][1] + thick * 0.36], [k[1][0], k[1][1] + thick * 0.46], [k[0][0], k[0][1] + thick * 0.44]]), c, 0.82);
  const n = near ? 11 : 7;
  const d = near ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const [x, yy] = at((i + 0.3) / n);
    const s = 1 - (i / n) * 0.55;
    const [x2, y2] = at(Math.min(1, (i + 2.4) / n));
    g.taper([[x, yy + thick * 0.42 * s], [(x + x2) / 2, (yy + y2) / 2 - thick * 0.12], [x2 + d * 0.2, y2 - thick * 0.42 * s]], c, 0.7, 0.8);
  }
}

export function mouth(g, cfg, ex, chatter, straight) {
  const { skin } = cfg.colors;
  const fem = cfg.sex === 'female';
  const painted = fem && cfg.makeup !== 'none';
  const lip = painted ? mix(cfg.colors.lips, skin, cfg.makeup === 'bold' ? 0.05 : 0.3) : mix(skin, '#a8434a', fem ? 0.42 : 0.26);
  const line = mix(mix(lip, '#4a1220', 0.72), INK, 0.2);
  const k = fem ? 1 : 0.66;
  const y0 = fem ? 33.6 : 36.4;
  const wide = fem ? 1 : 1.14;
  const X = straight ? (x) => (x - 19.5) * (x < 19.5 ? 0.94 : 1.4) * wide : (x) => 18.4 + (x - 18.4) * wide;
  const q = (list) => list.map(([x, y, c]) => [X(x), y0 + y * k, c]);
  g.soft(straight ? X(18.6) : 18.6, y0 + 7.6 * (fem ? 1 : 0.86), 7, 2.6, skinShadow(skin), 0.7);
  if (ex.mouth === 'smile') {
    g.fill(curve(q([[9.6, -1.7, 1], [14.6, -2.4], [18, -2.6], [19.6, -2], [21.2, -2.6], [23.6, -2.3], [26.4, -1.9, 1], [23.8, 3.4], [18.8, 5.8], [13.4, 4]])), lip);
    const inner = curve(q([[10.9, -1, 1], [15, 0], [19.4, 0.3], [25.2, -1.3, 1], [22.8, 2.3], [18.8, 3.6], [14.4, 2.4]]));
    g.fill(inner, '#57182a');
    clipped(g.ctx, inner, () => g.fill(curve(q([[10, -2], [26, -2], [24.6, 0.9], [18.8, 2.1], [13, 1.1]])), '#fbf5ef'));
    g.taper(q([[14.4, 4.4], [18.6, 5], [22.4, 4]]), light(lip, 0.6), 0.9, 0.7);
    g.taper(q([[8.4, -2.8], [9.2, -1.7], [10.6, -1]]), line, 1.1, 0.8);
    g.taper(q([[27.2, -3], [26.6, -1.9], [25.4, -1.2]]), line, 0.9, 0.7);
    const crease = p(straight ? '-12.4,25 -13.6,29 -12.6,32.4' : '6.4,24.5 5.6,28.6 6.6,32');
    g.taper(crease, skinShadow(skin, 0.5), 1, 0.45);
    if (straight) g.taper(crease.map(([x, y]) => [-x, y]), skinShadow(skin, 0.5), 1, 0.45);
    return;
  }
  if (ex.mouth === 'chatter') {
    const cold = mix(lip, '#8a7fa6', 0.3);
    const d = 0.5 + chatter * 0.45;
    g.fill(curve(q([[10.2, 0.5, 1], [14.4, -2], [17.8, -3], [19.5, -2.4], [21, -3], [23.4, -1.8], [25.9, 0.3, 1], [23.4, 4 + d], [19.2, 5.5 + d], [14, 4.4 + d]])), cold);
    const gap = curve(q([[11.6, 0.6, 1], [15.4, -0.7], [19.5, -0.9], [22.8, -0.6], [24.8, 0.5, 1], [22.6, 2.1 + d], [19.2, 2.7 + d], [14.6, 2.3 + d]]));
    g.fill(gap, '#5a1c2c');
    clipped(g.ctx, gap, () => {
      g.fill(curve(q([[12.8, -1.4], [24, -1.4], [23.4, 1.5 + d], [19.2, 2.1 + d], [14, 1.7 + d]])), '#f3ebe6');
      g.line(curve(q([[12, 0.9 + d / 2], [19, 0.9 + d / 2], [25, 0.7 + d / 2]]), false), '#a98088', 0.45, 0.7);
    });
    g.soft(X(18.8), y0 + (4 + d) * k, 3.6, 1 * k, light(cold, 0.7), 0.6);
    g.taper(q([[9.4, 0.9], [11, 0.4], [12.6, 0.3]]), line, 1, 0.8);
    g.taper(q([[26.6, 0.7], [25.4, 0.3], [24.2, 0.3]]), line, 0.9, 0.7);
    return;
  }
  const up = ex.mouth === 'gentle' ? -1 : ex.mouth === 'firm' ? 0.5 : -0.85;
  g.fill(curve(q([[10.8, 0.4 + up, 1], [14.6, -2], [17.8, -3.3], [19.5, -2.5], [21, -3.2], [23, -1.9], [25.4, 0.2 + up, 1], [20, 1.1], [15.4, 1]])), dark(lip, 0.2));
  g.fill(curve(q([[11.8, 0.6 + up, 1], [15.6, 0.8], [19.6, 1], [24.6, 0.4 + up, 1], [23, 3.4], [19.4, 5.3], [15, 4.1]])), lip);
  g.soft(X(18.8), y0 + 3 * k, 4, 1.4 * k, light(lip, 0.75), painted ? 0.85 : 0.5);
  g.taper(q([[9.9, up - 0.1], [13, 0.9 + up * 0.4], [17, 0.6], [19.4, 1.2], [22.2, 0.7 + up * 0.3], [26.2, up - 0.3]]), line, fem ? 1.15 : 1.5);
}

export const faceLook = (cfg, pose) => {
  const cold = pose.cold ?? 0;
  const tone = cold ? mix(cfg.colors.skin, '#a9c4e6', 0.2) : cfg.colors.skin;
  return { ex: EXPRESSIONS[cfg.expression] ?? EXPRESSIONS.normal, cold, tone, fem: cfg.sex === 'female', sh: skinShadow(tone), deep: skinShadow(tone, 0.6), li: skinLight(tone), blush: cold ? '#c0506e' : '#d8565a' };
};

export function drawFace(g, cfg, pose, blink) {
  const { ex, cold, tone, fem, sh, deep, li, blush } = faceLook(cfg, pose);
  g.paint(curve(p('-19.5,-3 -23.5,-8.4 -29,-7 -31,1 -29,10 -25.4,17.6 -20.6,17')), tone, {
    w: 0.62,
    line: skinLine(tone),
    shade: [2, 3],
    shadow: sh,
    inside: () => {
      g.taper(p('-21,-3.6 -25.6,-5 -28.2,0 -26.6,8'), deep, 1.3, 0.7);
      g.taper(p('-22,2 -25,3.6 -24,10 -21.4,12'), deep, 1.5, 0.6);
    },
  });
  if (cfg.earrings !== 'none') {
    const gold = '#e0aa48';
    if (cfg.earrings === 'pearl') {
      g.paint(ellipse(-24.8, 19.6, 1.5), gold, { w: 0.4, shade: [0.6, 0.6] });
      g.paint(ellipse(-24.8, 24, 3), '#f2ebe2', { w: 0.4, shade: [1.2, 1.4], shadow: '#a793a8' });
      g.fill(ellipse(-25.8, 23, 0.9), '#ffffff', 0.9);
    } else {
      g.line(ellipse(-25, 24.6, 4.2, 6), mix(gold, INK, 0.7), 2.5);
      g.line(ellipse(-25, 24.6, 4.2, 6), gold, 1.4);
    }
  }
  g.paint(curve(faceShape(cfg.sex, cfg.face)), tone, {
    w: 0.72,
    line: skinLine(tone),
    shade: null,
    inside: () => {
      g.soft(-24, 14, 17, 34, sh, 0.8);
      g.soft(-8, 45, 24, 10, sh, 0.75, 0.55);
      g.soft(38, 14, 9, 40, sh, 0.75);
      g.soft(8, -39, 48, 25, deep, 0.6);
      g.soft(2.5, -2.5, 13, 7.4, sh, fem ? 0.42 : 0.62);
      g.soft(26.6, -2.5, 8.6, 7, sh, fem ? 0.42 : 0.62);
      g.soft(14.4, -2, 3.6, 9, sh, 0.42);
      g.soft(19, 7, 3, 13, li, 0.45, -0.2);
      g.soft(24.4, 15, 3.4, 10, sh, 0.62, -0.14);
      g.soft(21, 27.6, 7.4, 3, sh, 0.8);
      g.soft(-5, 27, 9, 12, sh, fem ? 0.34 : 0.6, 0.6);
      const k = (fem ? 0.25 : 0.16) + (ex.cheek ?? 0) * 0.45 + (cfg.makeup === 'bold' && fem ? 0.14 : 0);
      g.soft(-3, 18, 18, 10, blush, k * 0.72, -0.35);
      g.soft(29.4, 17, 7, 8, blush, k * 0.72);
      g.soft(22, 20.6, 5.4, 3.8, blush, 0.3 + cold * 0.5);
      g.soft(-1.5, 12.4, 9, 4.2, li, 0.62, -0.24);
      g.soft(8, -18, 16, 7, li, 0.5);
      g.soft(14.5, 44.6 + (fem ? 0 : 4), 6, 3.2, li, 0.5);
      g.soft(17.6, 28.6, 1.6, 2.2, li, 0.6);
      g.taper(p('16.8,-3 18,5 20.6,13.6 22.4,18'), li, 1.7, 0.42);
      g.soft(22.2, 18.6, 2.7, 2.4, li, 0.9);
      if (!fem) {
        g.soft(8, 44, 22, 8, sh, 0.4, 0.12);
        g.taper(p('8.4,11 5,13.6 -1,13.4'), sh, 1.3, 0.55);
      }
      if (cfg.mark === 'freckles') for (let i = 0; i < 34; i++) {
        const [x, y] = [-9 + rnd(i) * 41, 11.6 + rnd(i + 50) * 10.6 - Math.abs(rnd(i) - 0.72) * 3];
        g.fill(ellipse(x, y, 0.4 + rnd(i + 90) * 0.5), mix(tone, '#8a3f28', 0.6), 0.42 + rnd(i + 20) * 0.3);
      }
      if (cfg.mark === 'warpaint') {
        const c = '#2d5a80';
        g.taper(p('-11,13.6 -3,15.4 9,14.6'), c, 3.6, 0.82);
        g.taper(p('-9,19.4 -2,21 7,19.6'), c, 2.8, 0.78);
        g.taper(p('26.6,14 30,15 33,13.6'), c, 3.4, 0.8);
        g.taper(p('17,-30 18,-20 17.4,-13'), c, 2.6, 0.72);
        g.taper(p('16.6,41 16.8,46 16,51'), c, 2.4, 0.7);
      }
      if (cfg.mark === 'soot') {
        g.soft(-6, 20, 10, 5, '#241c20', 0.55, -0.4);
        g.soft(29, 24, 5, 4, '#241c20', 0.5);
        g.soft(9, -21, 9, 4, '#241c20', 0.4, 0.3);
      }
      if (cfg.mark === 'eyemark') {
        const c = '#4d4468';
        g.taper(p('-9,3 -10.6,9 -8.4,14 -10.4,20'), c, 1.6, 0.85);
        g.taper(p('-9.8,9 -13,11.6 -12.6,16'), c, 1.1, 0.8);
        g.taper(p('-4.4,6 -5,10 -3.2,13.4'), c, 1.1, 0.75);
        g.taper(p('-8.9,14 -6.4,16.6 -7,20'), c, 0.9, 0.75);
      }
    },
  });
  const nl = mix(skinShadow(tone, 0.8), INK, 0.15);
  if (fem) {
    g.taper(p('17.8,20.4 16.9,22.8 18.6,24.4'), nl, 1.05, 0.75);
    g.fill(curve(p('19,24.5! 20.6,23.6 22.2,24.7! 20.6,25.1')), nl, 0.85);
    g.taper(p('22,25 23.8,25.2 25.6,23.6'), nl, 1, 0.75);
    g.taper(p('25.6,16.6 26.5,20.4 25.7,23.2'), nl, 0.8, 0.5);
  } else {
    g.taper(p('23.4,-2 24.4,6 27.6,15 28,20 26.6,24.2'), nl, 1.3, 0.62);
    g.taper(p('17,20.4 15.6,23.6 18,25.8'), nl, 1.4, 0.8);
    g.fill(curve(p('18.6,25.8! 20.8,24.6 23,26! 20.8,26.6')), nl, 0.9);
    g.taper(p('22.6,26.6 25,26.8 27,24.4'), nl, 1.3, 0.8);
  }
  const e = EYES[cfg.eyes];
  g.at(3.2, 4.6, e.tilt, 1.13, 1.13, () => eye(g, cfg, ex, blink));
  g.at(26.9, 4.3, -e.tilt * 0.8, -0.72, 1.09, () => eye(g, cfg, ex, blink));
  if (cfg.mark === 'scar') {
    const c = mix(tone, '#a4404c', 0.6);
    g.taper(p('-10,12 -4,20.6 5,27'), c, 2, 0.85);
    g.taper(p('-9.6,11.4 -3.6,19.8 5,26.2'), li, 0.8, 0.8);
    g.taper(p('5.4,-14.6 7.4,-9.6 7.8,-6'), c, 1.8, 0.8);
  }
  if (cfg.mark === 'mole') g.fill(ellipse(8.4, 30.6, 0.95), '#2a1820', 0.9);
  mouth(g, cfg, ex, Math.sin((pose.breath ?? 0) * 150) * 0.9);
  if (cfg.beard !== 'none') beard(g, cfg);
  brow(g, cfg, ex, true);
  brow(g, cfg, ex, false);
}

export function hairs(g, c, n, from, to, len, seed = 0) {
  const [a, b] = [sample(from, n), sample(to, n)];
  for (let i = 0; i <= n; i++) {
    const u = rnd(i + seed) * (1 - len);
    const [q, w] = [a[i], b[i]];
    const at = (t) => [lerp(q[0], w[0], t) + Math.sin(t * 4 + i) * 0.9, lerp(q[1], w[1], t)];
    g.taper([at(u), at(u + len / 2), at(u + len)], i % 3 ? dark(c, 0.55) : light(c, 0.35), 1 + rnd(i) * 0.8, 0.7);
  }
}
function beard(g, cfg) {
  const c = cfg.colors.hair;
  const tache = () => g.paint(curve(p('19.6,27.6 24.4,28 29.4,32.6 31.6,37.4! 26,35 20,33.4 14,35.6 6.6,39.4! 9.4,33 14.6,28.6')), c, {
    w: 0.4,
    shade: [1.4, 1.8],
    inside: () => {
      for (let i = 0; i < 7; i++) g.taper([[19 - i * 1.3, 29 + i * 0.5], [15.6 - i * 1.4, 31.4 + i * 0.6], [11 - i * 0.7, 35.4 + i * 0.3]], i % 2 ? dark(c, 0.5) : light(c, 0.3), 0.8, 0.7);
      for (let i = 0; i < 5; i++) g.taper([[21 + i, 29 + i * 0.5], [24 + i, 31 + i * 0.7], [27.6 + i * 0.7, 34 + i * 0.6]], i % 2 ? dark(c, 0.5) : light(c, 0.3), 0.8, 0.7);
    },
  });
  if (cfg.beard === 'stubble') {
    clipped(g.ctx, curve(faceShape(cfg.sex, cfg.face)), () => {
      g.soft(6, 44, 32, 20, dark(c, 0.3), 0.55, 0.15);
      g.soft(20, 30.6, 11, 3.6, dark(c, 0.3), 0.55);
      g.soft(-17, 26, 9, 20, dark(c, 0.3), 0.45);
      for (let i = 0; i < 90; i++) {
        const [x, y] = [-18 + rnd(i) * 50, 27 + rnd(i + 33) * 27];
        if (y > 32 + Math.max(0, 6 - x) * -0.6 && !(x > 9 && x < 28 && y > 32 && y < 42)) g.taper([[x, y], [x + 0.4, y + 1.3]], dark(c, 0.5), 0.55, 0.55);
      }
    });
  } else if (cfg.beard === 'moustache') tache();
  else if (cfg.beard === 'goatee') {
    g.paint(curve(p('12.4,43 19,42 26,43 26.4,51 22,60 17.4,64! 13,58 10.8,50')), c, { w: 0.5, shade: [3, 3], inside: () => hairs(g, c, 12, p('12,43 19,42 26,43'), p('15,60 18,64 22,59'), 0.6) });
    tache();
  } else if (cfg.beard === 'full' || cfg.beard === 'braided') {
    g.paint(curve(p('-24,2! -20.6,14 -15,23 -6,29.6 4,30.6 12,28.4 20,28 27,29.4 32,25 35,15! 35.6,30 32.6,45 26.4,57 19,63 11,62.6 0,58 -11,50.6 -20,38 -24.4,20')), c, {
      w: 0.66,
      shade: [5, 6],
      inside: () => {
        hairs(g, c, 30, p('-23,8 -17,21 -6,29 8,30 20,29 28,30 34,20'), p('-19,38 -10,50 0,58 11,62 19,62 26,57 33,44'), 0.55);
        hairs(g, c, 26, p('-20,22 -9,34 4,38 18,42 30,36'), p('-10,50 2,58 12,62 20,61 28,54'), 0.6, 40);
      },
    });
    g.fill(curve(p('10.6,37 15,35.4 20,35.4 26,36.8 23.6,40.4 18.6,41.6 13.6,40.4')), mix(cfg.colors.skin, dark(c), 0.3));
    g.taper(p('11,37.4 16,37.2 20,37.8 25.6,37'), '#3a1420', 1.2);
    g.soft(18.6, 39.4, 4, 1.3, light(cfg.colors.skin, 0.3), 0.5);
    tache();
    if (cfg.beard === 'braided') {
      braid(g, c, [[17, 58], [16.6, 74], [16, 88]], 6.6, '#c99a3e');
      g.paint(ellipse(17, 62, 6, 2.4), '#c99a3e', { w: 0.45, shade: [2, 1] });
    }
  }
}

export function drawBackHead(g, cfg) {
  const { skin } = cfg.colors;
  const sh = skinShadow(skin);
  g.paint(curve(p('35,-28 36.6,-6 34.6,12 29,29 17,39 -10,36 -31,20 -41,-4 -37,-34 -10,-52 17,-49')), skin, { w: 0.72, line: skinLine(skin), shade: [7, 5], shadow: sh });
  g.paint(curve(p('17,-4 23,-8 28.6,-3 28.6,7 24.6,16 19,16.6 16,8')), skin, { w: 0.6, line: skinLine(skin), shade: [2, 3], shadow: sh, inside: () => g.taper(p('19,-3 24.6,-2 25,5 21.6,11'), skinShadow(skin, 0.6), 1.4, 0.7) });
  if (cfg.beard === 'full' || cfg.beard === 'braided') lock(g, cfg.colors.hair, p('33,4 37,20 30,38 20,48'), 16, { seed: 3 });
}
