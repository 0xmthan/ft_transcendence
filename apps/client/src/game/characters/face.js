import { clipped, curve, dark, ellipse, INK, light, mix, p, rnd } from './draw.js';
import { braid } from './pieces/hair/shared.js';
import { brow, eye, EYES, faceLook, hairs, mouth, skinLine, skinShadow } from './head.js';
import { mirror, whole } from './sides.js';

const FACES = { soft: [-1, -2], sharp: [-2.2, 1.4], strong: [2.2, 0.6] };
const faceShape = (sex, face) => {
  const [jaw, chin] = FACES[face];
  const half = sex === 'male' ? '0,-58 -17,-54.6 -28,-40 -32,-18 -31.6,0 -31.4,13 -29.6,26 -25.6,37 -18,46.8 -9,52.4 0,53.4' : '0,-57 -16,-53.6 -27,-39 -31,-18 -30.4,0 -30,10 -27.4,22 -22.2,33 -14.4,42.6 -7,48 0,49';
  return whole(half).map(([x, y]) => [y > 18 && y < 48 ? x + Math.sign(x) * jaw : x, y > 40 ? y + chin : y]);
};

export function drawFrontFace(g, cfg, pose, blink) {
  const { ex, cold, tone, fem, sh, deep, li, blush } = faceLook(cfg, pose);
  const both = (fn) => [(q) => q, mirror].forEach((side, i) => fn(side, i ? 1 : -1));
  both((side, s) => {
    g.paint(curve(side(p('-28,-3 -31.4,-8.6 -35.4,-7.6 -36.6,1 -35,10 -32,17.4 -27,17'))), tone, { w: 0.62, line: skinLine(tone), shade: [1.6, 2.6], shadow: sh, inside: () => g.taper(side(p('-30.6,-4 -33.8,-3.6 -34.4,3 -32,11')), deep, 1.4, 0.7) });
    if (cfg.earrings === 'none') return;
    const gold = '#e0aa48';
    if (cfg.earrings === 'pearl') {
      g.paint(ellipse(s * 33.4, 19.4, 1.5), gold, { w: 0.4, shade: [0.6, 0.6] });
      g.paint(ellipse(s * 33.6, 23.8, 3), '#f2ebe2', { w: 0.4, shade: [1.2, 1.4], shadow: '#a793a8' });
      g.fill(ellipse(s * 33.6 - 1, 22.8, 0.9), '#ffffff', 0.9);
    } else {
      g.line(ellipse(s * 33.6, 24.4, 2.9, 6), mix(gold, INK, 0.7), 2.5);
      g.line(ellipse(s * 33.6, 24.4, 2.9, 6), gold, 1.4);
    }
  });
  g.paint(curve(faceShape(cfg.sex, cfg.face)), tone, {
    w: 0.72,
    line: skinLine(tone),
    shade: null,
    inside: () => {
      g.soft(0, -39, 50, 24, deep, 0.6);
      g.soft(0, 53, 28, 10, sh, 0.7);
      g.soft(21, 6, 3, 14, sh, 0.12);
      both((side, s) => {
        g.soft(s * 34, 14, 11, 38, sh, s > 0 ? 0.85 : 0.62);
        g.soft(s * 13.4, -2.5, 12, 7.2, sh, fem ? 0.42 : 0.62);
        g.soft(s * 3.6, -2, 3, 9, sh, s > 0 ? 0.42 : 0.3);
        g.soft(s * 4.8, 15, 2.8, 9, sh, s > 0 ? 0.56 : 0.34);
        g.soft(s * 22, 28, 7, 11, sh, fem ? 0.3 : 0.52, s * -0.5);
        const k = (fem ? 0.25 : 0.16) + (ex.cheek ?? 0) * 0.45 + (cfg.makeup === 'bold' && fem ? 0.14 : 0);
        g.soft(s * 18.6, 18, 12.5, 9, blush, k * 0.72, s * 0.35);
        g.soft(s * 17, 12.6, 7.4, 3.8, li, s < 0 ? 0.6 : 0.42, s * 0.2);
        if (!fem) g.taper(side(p('-8,11 -11.4,13.8 -17,13.8')), sh, 1.2, 0.5);
      });
      g.soft(0.6, 27.4, 6, 2.8, sh, 0.7);
      g.soft(0, 20.4, 5, 3.6, blush, 0.26 + cold * 0.5);
      g.soft(-3, -18, 16, 7, li, 0.5);
      g.soft(-1, 44 + (fem ? 0 : 4), 6, 3.2, li, 0.5);
      g.soft(-0.4, 28.8, 1.5, 2, li, 0.55);
      g.taper(p('-0.6,-3 -0.8,5 -0.7,12 -0.4,17'), li, 2, 0.4);
      g.soft(-0.4, 18.4, 2.8, 2.4, li, 0.85);
      marks(g, cfg, tone);
    },
  });
  const nl = mix(skinShadow(tone, 0.8), INK, 0.15);
  const w = fem ? 1 : 1.26;
  const down = fem ? 0 : 1.4;
  both((side) => {
    const n = (q) => side(p(q).map(([x, y, k]) => [x * w, y + down, k]));
    g.taper(n('-4.7,19.6 -5.9,22.2 -4.5,24.3'), nl, fem ? 0.95 : 1.3, 0.7);
    g.fill(curve(n('-4.3,24.4! -2.9,23.4 -1.3,24.6! -2.8,24.9')), nl, 0.85);
  });
  g.taper(p(`-1.7,${25 + down} 0,${25.8 + down} 1.7,${25 + down}`), nl, 0.9, 0.6);
  if (!fem) g.taper(p('4.4,-1 4.2,7 5.2,15'), nl, 1, 0.2);
  const e = EYES[cfg.eyes];
  for (const s of [-1, 1]) g.at(s * 13.4, 4.5, s * -e.tilt, s * -1.08, 1.11, () => eye(g, cfg, ex, blink));
  if (cfg.mark === 'scar') {
    const c = mix(tone, '#a4404c', 0.6);
    g.taper(p('-24,12 -19,20.6 -11.6,27'), c, 2, 0.85);
    g.taper(p('-23.6,11.4 -18.6,19.8 -11.6,26.2'), light(tone, 0.4), 0.8, 0.8);
    g.taper(p('-12.6,-15 -10.6,-10 -10.2,-6'), c, 1.8, 0.8);
  }
  if (cfg.mark === 'mole') g.fill(ellipse(-11, 30.6, 0.95), '#2a1820', 0.9);
  mouth(g, cfg, ex, Math.sin((pose.breath ?? 0) * 150) * 0.9, true);
  if (cfg.beard !== 'none') beard(g, cfg);
  for (const s of [-1, 1]) g.at(s * 16.4, 0, 0, s * -0.96, 1, () => brow(g, cfg, ex, true));
}

function marks(g, cfg, tone) {
  if (cfg.mark === 'freckles') for (let i = 0; i < 36; i++) {
    const x = (rnd(i) - 0.5) * 46;
    const y = 11.6 + rnd(i + 50) * 10 + Math.abs(x) * 0.05;
    g.fill(ellipse(x, y, 0.4 + rnd(i + 90) * 0.5), mix(tone, '#8a3f28', 0.6), 0.42 + rnd(i + 20) * 0.3);
  }
  if (cfg.mark === 'warpaint') {
    const c = '#2d5a80';
    for (const side of [(q) => q, mirror]) {
      g.taper(side(p('-27,13.4 -19,15.4 -8.6,14.6')), c, 3.6, 0.82);
      g.taper(side(p('-25,19.2 -18,21 -10,19.8')), c, 2.8, 0.78);
    }
    g.taper(p('0,-30 0.4,-20 0,-13'), c, 2.6, 0.72);
    g.taper(p('0,41 0.2,46 0,51'), c, 2.4, 0.7);
  }
  if (cfg.mark === 'soot') {
    g.soft(-19, 20, 9, 5, '#241c20', 0.55, -0.4);
    g.soft(18, 25, 6, 4, '#241c20', 0.5);
    g.soft(-5, -21, 9, 4, '#241c20', 0.4, 0.3);
  }
  if (cfg.mark === 'eyemark') {
    const c = '#4d4468';
    g.taper(p('-24,3 -25.4,9 -23.4,14 -24.6,20'), c, 1.6, 0.85);
    g.taper(p('-20,6 -20.6,10 -18.8,13.4'), c, 1.1, 0.75);
    g.taper(p('-23.8,14 -21.4,16.6 -22,20'), c, 0.9, 0.75);
  }
}

function beard(g, cfg) {
  const c = cfg.colors.hair;
  const tache = () => g.paint(curve(whole('0,28.8 -4.6,28.4 -9.6,31.6 -13.8,36.6! -7,35 0,34.2')), c, {
    w: 0.4,
    shade: [1.4, 1.8],
    inside: () => {
      for (const side of [(q) => q, mirror]) for (let i = 0; i < 6; i++) g.taper(side([[-1 - i, 29.4 + i * 0.4], [-4.4 - i, 31.6 + i * 0.5], [-8.6 - i * 0.7, 35 + i * 0.4]]), i % 2 ? dark(c, 0.5) : light(c, 0.3), 0.8, 0.7);
    },
  });
  if (cfg.beard === 'stubble') {
    clipped(g.ctx, curve(faceShape(cfg.sex, cfg.face)), () => {
      g.soft(0, 46, 30, 18, dark(c, 0.3), 0.55);
      g.soft(0, 31, 11, 3.6, dark(c, 0.3), 0.5);
      for (const s of [-1, 1]) g.soft(s * 26, 28, 9, 20, dark(c, 0.3), 0.45);
      for (let i = 0; i < 90; i++) {
        const [x, y] = [(rnd(i) - 0.5) * 60, 27 + rnd(i + 33) * 27];
        if (y > 26 + (28 - Math.abs(x)) * 0.5 && !(Math.abs(x) < 10 && y > 32 && y < 42)) g.taper([[x, y], [x + 0.2, y + 1.3]], dark(c, 0.5), 0.55, 0.55);
      }
    });
  } else if (cfg.beard === 'moustache') tache();
  else if (cfg.beard === 'goatee') {
    g.paint(curve(whole('0,42.4 -7,43 -8.6,50 -5.6,58 0,64')), c, { w: 0.5, shade: [3, 3], inside: () => hairs(g, c, 12, p('-7,43 0,42 7,43'), p('-4,59 0,64 4,59'), 0.6) });
    tache();
  } else {
    g.paint(curve(whole('0,28.8 -7,29 -14,32 -22,27 -28,16 -31.6,2! -33.4,18 -31,36 -24,50 -14,59.6 0,63.4')), c, {
      w: 0.66,
      shade: [5, 6],
      inside: () => {
        hairs(g, c, 30, p('-32,8 -26,22 -14,31 0,29 14,31 26,22 32,8'), p('-30,38 -20,53 -8,61 0,62 8,61 20,53 30,38'), 0.55);
        hairs(g, c, 26, p('-28,26 -14,38 0,42 14,38 28,26'), p('-20,52 -8,60 0,62 8,60 20,52'), 0.6, 40);
      },
    });
    g.fill(curve(whole('0,35.4 -5,35.2 -8.6,37 -5,40.6 0,41.6')), mix(cfg.colors.skin, dark(c), 0.3));
    g.taper(p('-8,37.2 -3,37.2 0,37.8 3,37.2 8,37.2'), '#3a1420', 1.2);
    g.soft(0, 39.4, 4, 1.3, light(cfg.colors.skin, 0.3), 0.5);
    tache();
    if (cfg.beard === 'braided') {
      braid(g, c, p('0,58 0.4,74 0,88'), 6.6, '#c99a3e');
      g.paint(ellipse(0, 62, 6, 2.4), '#c99a3e', { w: 0.45, shade: [2, 1] });
    }
  }
}

export function drawStraightBackHead(g, cfg) {
  const { skin } = cfg.colors;
  const look = { line: skinLine(skin), shadow: skinShadow(skin) };
  const back = (q) => q.map(([x, y, k]) => [x - 4, y, k]);
  for (const side of [(q) => q, mirror]) g.paint(curve(back(side(p('-30,-6 -36.4,-9.6 -39.4,-2 -37.4,9 -33,15 -28,14')))), skin, { ...look, w: 0.6, shade: [2, 3] });
  g.paint(curve(back(whole('0,-57 -21,-51 -34,-32 -35.6,-6 -31,17 -20,33 0,38'))), skin, { ...look, w: 0.72, shade: [7, 5] });
}
