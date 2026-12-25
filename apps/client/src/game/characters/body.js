import { clipped, curve, ellipse, INK, lerp, mix, p } from './draw.js';
import { armShape, foldedArm, foldedWidths, lineArm, paintArm } from './fit.js';
import { mirror } from './sides.js';
import { skinLight, skinShadow } from './head.js';

export const skinLine = (c) => mix(mix(c, '#5c1f30', 0.62), INK, 0.4);

function drawEvenBust(g, r, c, [hx, hy]) {
  const [sh, deep, li] = [skinShadow(c), skinShadow(c, 0.58), skinLight(c)];
  const fem = r.sex === 'female';
  const w = r.b.neck;
  const side = fem ? '-24,-185 -31,-175 -34.6,-154 -38.6,-130 -36,-112 -30.6,-98 -24,-66 -34,-30!' : '-31,-187 -42,-178 -46,-165 -49,-144 -48.6,-123 -42,-97 -36,-66 -38,-24!';
  const half = [[-w - 5.4, -194], ...p(side)];
  const outline = curve([[hx + w + 0.6, hy - 20, 1], [hx - w - 0.6, hy - 20, 1], [hx - w - 0.6, hy - 2], ...half, ...mirror(half).reverse(), [hx + w + 0.6, hy - 2]]);
  const both = (list, color, width, a) => {
    for (const q of [p(list), mirror(p(list))]) g.taper(q, color, width, a);
  };
  g.paint(outline, c, {
    w: 0,
    shade: [5, 5],
    shadow: sh,
    inside: () => {
      g.soft(hx, hy - 9, 20, 17, deep, 0.85);
      g.soft(hx, hy - 6, 15, 8, sh, 0.5);
      const k = fem ? 1 : 1.24;
      const n = fem ? -182.4 : -181;
      const wide = (list) => p(list).map(([x, y]) => `${x * k},${y + n}`).join(' ');
      both(`${-w + 2},${hy - 7} -5,-198 -2.4,${n}`, deep, 1.6, 0.4);
      g.soft(0, n + 0.6, 4, 3.4, deep, 0.6);
      both(wide('-3,1.8 -13,2.6 -23,1.4 -28,4'), deep, 1.9, 0.5);
      both(wide('-4,-0.2 -13,0.4 -23,-0.8 -27,1'), li, 1.6, 0.7);
      for (const s of [-1, 1]) {
        g.soft(s * 18 * k, -172, 14, 5, sh, 0.32);
        g.soft(s * 25 * k - 2, -166, 9, 9, li, 0.4);
        if (fem) {
          g.soft(s * 20, -112, 18, 8, sh, 0.55);
          g.soft(s * 20 - 3, -146, 13, 12, li, 0.45);
        } else g.soft(s * 21 - 2, -148, 17, 13, li, 0.34);
        g.soft(s * (fem ? 25 : 36), -66, 8, 30, sh, 0.45);
      }
      if (fem) {
        g.soft(0, -136, 5.4, 16, sh, 0.55);
        both('-38,-121 -24,-106 -5,-113', deep, 2.2, 0.4);
        both('-28,-92 -19,-85 -10,-85', sh, 2.6, 0.36);
        both('-29,-44 -19,-36 -10,-30', sh, 2.4, 0.42);
      } else {
        g.taper(p('0,-172 -0.4,-146 0,-118'), deep, 1.8, 0.42);
        both('-43,-130 -28,-117 -4,-122', deep, 2.4, 0.45);
        both('-19,-98 -11,-95 -4,-98', deep, 1.5, 0.34);
        both('-19,-80 -11,-77 -4,-80', deep, 1.5, 0.34);
        g.soft(hx, hy + 7, 2.4, 3, li, 0.5);
      }
      g.taper(p('0,-90 -0.4,-72 0,-56'), deep, 1.4, 0.36);
      g.fill(curve(p('-1.4,-50 0,-52 1.4,-50 0,-45.6')), deep, 0.6);
    },
  });
  g.line(outline, skinLine(c), g.ink * 0.72);
}
export function drawBust(g, r, cfg, [hx, hy]) {
  const { skin } = cfg.colors;
  const c = r.pose.cold ? mix(skin, '#a9c4e6', 0.2) : skin;
  if (r.even) return drawEvenBust(g, r, c, [hx, hy]);
  const [sh, deep, li] = [skinShadow(c), skinShadow(c, 0.58), skinLight(c)];
  const fem = r.sex === 'female';
  const w = r.b.neck;
  const t = hy - 20;
  if (r.view === 'back') {
    const k = fem ? 1 : 1.2;
    g.paint(curve([[hx - w, t, 1], [hx - w + 0.6, hy - 2], [-w - 3, -194], [-20 * k, -186], [-31 * k, -179], [-35 * k, -164], [-36 * k, -126], [-30 * k, -96], ...(fem ? [[-23.6, -66], [-36, -22, 1], [38, -22, 1], [25, -66]] : [[-36, -66], [-37, -22, 1], [39, -22, 1], [37, -66]]), [30 * k, -96], [38 * k, -126], [38 * k, -164], [33 * k, -179], [21 * k, -186], [w + 3, -194], [hx + w - 0.6, hy - 2], [hx + w, t, 1]]), c, {
      w: 0.72,
      line: skinLine(c),
      shade: [7, 5],
      shadow: sh,
      inside: () => {
        g.soft(hx, hy - 8, 20, 15, deep, 0.7);
        g.soft(-3, -128, 4, 58, sh, 0.6);
        g.taper([[-2, -186], [-4, -140], [-3, -92]], deep, 1.6, 0.4);
        g.taper([[-13 * k, -166], [-20 * k, -150], [-15 * k, -133]], sh, 3, 0.65);
        g.taper([[12 * k, -166], [18 * k, -150], [12 * k, -133]], sh, 3, 0.65);
        g.soft(-20 * k, -168, 14, 7, li, 0.4);
        g.taper([[-2, -88], [-1, -62], [1, -38]], deep, 2.4, 0.42);
        g.soft(-12, -62, 7, 18, li, 0.25);
        g.soft(14, -62, 7, 18, sh, 0.35);
      },
    });
    return;
  }
  const [x0, slope] = [hx - w, fem ? [-17, -189] : [-28, -187]];
  const nape = [[x0 - 0.2, hy - 4], [lerp(x0, slope[0], fem ? 0.26 : 0.24), lerp(hy, slope[1], 0.52)]];
  const path = fem ? [[hx - w, t, 1], ...nape, [-17, -189], [-24, -184], [-30.6, -174], [-34.4, -152], [-35, -126], [-30, -98], [-25, -66], [-35, -30, 1], [33, -30, 1], [22.5, -66], [33, -99], [46, -113], [51, -129], [43, -147], [34.4, -163], [30.4, -176], [21, -185], [w + 5.4, -194], [hx + w + 0.6, hy - 1], [hx + w + 1, t, 1]] : [[hx - w, t, 1], ...nape, [-28, -187], [-40, -179], [-45, -167], [-48, -144], [-49, -122], [-42, -96], [-37, -66], [-39, -24, 1], [37, -24, 1], [35, -66], [42, -98], [48, -124], [48, -144], [42, -162], [36, -177], [25, -186], [w + 6, -195], [hx + w + 0.8, hy - 1], [hx + w + 1, t, 1]];
  const at = path.findIndex((q) => q[0] === (fem ? -24 : -40));
  const wide = [...path.slice(0, at + 1), [-90, -166], [-90, -108], ...path.slice(at + 5)];
  const outline = curve(path);
  clipped(g.ctx, outline, () => {
    g.fill(outline, c);
    g.paint(curve(wide), c, {
      w: 0,
      shade: [7, 5],
      shadow: sh,
      inside: () => {
        g.soft(hx + 1, hy - 9, 20, 17, deep, 0.85);
        g.fill(curve([[hx - w - 3, hy - 20], [hx + w + 4, hy - 20], [hx + w + 3, hy - 5], [hx + 3, hy + 3.4], [hx - w - 2, hy - 7]]), sh, 0.55);
        const n = fem ? [8, -182.4] : [9, -181];
        g.taper([[hx - w + 3, hy - 8], [hx - 2, -198], [n[0] - 2.4, n[1] + 0.4]], deep, 1.8, 0.42);
        g.taper([[hx + w - 1, hy - 4], [hx + 4.6, -198], [n[0] + 2, n[1]]], deep, 1.4, 0.36);
        g.soft(n[0], n[1] + 0.6, 4, 3.4, deep, 0.62);
        const k = fem ? 1 : 1.24;
        g.taper([[n[0] - 3, n[1] + 1.8], [-6 * k, n[1] + 2.6], [-17 * k, n[1] + 0.2], [-23 * k, n[1] + 2.4]], deep, 2, 0.5);
        g.taper([[n[0] - 4, n[1] - 0.2], [-6 * k, n[1] + 0.4], [-17 * k, n[1] - 1.8], [-22 * k, n[1] - 0.6]], li, 1.7, 0.75);
        g.taper([[n[0] + 3, n[1] + 1.8], [18, n[1] + 2.4], [28 * k, n[1] + 5.6]], deep, 1.8, 0.5);
        g.taper([[n[0] + 4, n[1] - 0.2], [18, n[1] + 0.2], [26 * k, n[1] + 2.6]], li, 1.4, 0.7);
        g.soft(-16 * k, -172, 15, 5, sh, 0.35);
        g.soft(-29 * k, -169, 8, 9, li, 0.5);
        g.soft(-14, -157, 15, 11, li, 0.35);
        if (fem) {
          g.soft(-15, -112, 25, 9, sh, 0.7);
          g.soft(31, -112, 17, 8, sh, 0.7);
          g.soft(-15, -146, 17, 13, li, 0.5);
          g.soft(31, -147, 11, 11, li, 0.42);
          g.soft(10.6, -138, 7, 17, sh, 0.75);
          g.soft(11.4, -133, 3.4, 13, deep, 0.55);
          g.taper([[10.2, -150], [11.8, -140], [12.2, -124]], deep, 1.9, 0.6);
          g.taper([[-35, -122], [-22, -106], [-4, -107], [7, -118]], deep, 2.4, 0.45);
          g.taper([[12, -117], [26, -105], [47, -116]], deep, 2.2, 0.45);
          g.taper([[-28, -92], [-18, -84], [-8, -84]], sh, 3, 0.4);
          g.taper([[26, -92], [18, -85], [11, -85]], sh, 2.6, 0.36);
          g.taper([[-30, -44], [-18, -36], [-8, -30]], sh, 2.6, 0.45);
          g.taper([[26, -42], [18, -35], [12, -30]], sh, 2.4, 0.4);
          g.soft(-6, -72, 9, 24, li, 0.3);
        } else {
          g.taper([[9, -172], [8, -146], [8, -118]], deep, 1.8, 0.42);
          g.taper([[-39, -136], [-27, -119], [-8, -117], [7, -124]], deep, 2.6, 0.45);
          g.taper([[10, -123], [24, -116], [38, -124]], deep, 2.2, 0.45);
          g.soft(-20, -148, 20, 14, li, 0.35);
          g.taper([[7, -112], [6, -80], [4, -44]], deep, 1.8, 0.4);
          for (const y of [-98, -80]) {
            g.taper([[-12, y], [-4, y + 3], [4, y]], deep, 1.6, 0.34);
            g.taper([[9, y], [16, y + 3], [24, y - 1]], deep, 1.4, 0.34);
          }
          g.soft(hx + 5, hy + 7, 2.4, 3, li, 0.5);
        }
        g.taper([[4, -82], [3.6, -70], [3.4, -58]], deep, 1.3, fem ? 0.35 : 0);
        g.fill(curve(p('2.2,-50 3.6,-52 5,-50 3.8,-45.6')), deep, 0.6);
        g.soft(fem ? -24 : -34, -66, 9, 30, sh, 0.5);
      },
    });
  });
  g.line(outline, skinLine(c), g.ink * 0.72);
}

const edgeArm = (g, { across, opening, fold }, c) => {
  if (across > 0.05) g.taper(opening, skinLine(c), g.ink * 0.85, across);
  if (fold) g.taper(fold, skinLine(c), g.ink * 0.85, 0.95);
};
export function drawBareArm(g, r, a, skin, from = 0) {
  if (from) {
    const w = r.b.arm * 1.9;
    const wide = [[0, w], [3, w]];
    const { a: s, b: e, c: h } = a.limb;
    const bent = (e[0] - s[0]) * (h[0] - e[0]) + (e[1] - s[1]) * (h[1] - e[1]) < 0;
    for (const path of [a.limb.tube(from, 2.9, wide, 0, 0), bent && ellipse(e[0], e[1], r.b.elbow * 1.8)]) {
      if (!path) continue;
      clipped(g.ctx, path, () => drawBareArm(g, r, a, skin));
    }
    return;
  }
  const c = r.pose.cold ? mix(skin, '#a9c4e6', 0.2) : skin;
  const { b } = r;
  const fem = r.sex === 'female';
  const rad = fem ? [[-0.1, b.arm * 0.92], [0.18, b.arm * 1.02], [0.44, b.arm * 0.88], [0.66, b.arm * 0.88], [0.96, b.elbow * 0.9], [1.24, b.elbow * 1.08], [1.6, b.elbow * 0.84], [2.02, b.wrist * 0.94]] : [[-0.1, b.arm * 0.94], [0.18, b.arm * 1.12], [0.42, b.arm * 0.94], [0.64, b.arm * 1.06], [0.96, b.elbow * 0.92], [1.22, b.elbow * 1.2], [1.6, b.elbow * 0.94], [2.02, b.wrist]];
  const [sh, deep, li] = [skinShadow(c), skinShadow(c, 0.55), skinLight(c)];
  const halves = foldedArm(a.limb);
  const [upper, fore] = halves ? foldedWidths(rad) : [];
  const shape = halves ? armShape(r, { ...a, limb: halves[0] }, upper, 2, { skin: true }) : armShape(r, a, rad, 2.02, { skin: true });
  paintArm(g, shape, c, {
    shade: [5, 2],
    shadow: sh,
    rim: 0.2,
    inside: () => {
      const L = a.limb;
      const o = a.out;
      const [sx, sy] = L.off(0.2, b.arm * 0.2 * o);
      g.soft(sx, sy, b.arm * 1.1, b.arm * 1.1, li, 0.34);
      g.taper([L.off(0.12, -b.arm * 0.6 * o), L.off(0.34, -b.arm * 0.2 * o), L.off(0.5, b.arm * 0.5 * o)], sh, 2.6, 0.5);
      if (shape.open > 0.1) {
        const [x, y] = shape.pit;
        g.soft(lerp(x, L.a[0], 0.35), lerp(y, L.a[1], 0.35), 15, 11, sh, 0.65 * shape.open);
        g.taper([[x, y], [lerp(x, L.a[0], 0.45) - o * 2, lerp(y, L.a[1], 0.4)], [lerp(x, L.a[0], 0.75), lerp(y, L.a[1], 0.8)]], deep, 1.8, 0.5 * shape.open);
      }
      g.taper([L.off(0.06, b.arm * 0.4), L.off(0.4, b.arm * 0.46), L.off(0.8, b.elbow * 0.3)], li, 4, 0.36);
      g.taper([L.off(1.1, b.elbow * 0.4), L.off(1.4, b.elbow * 0.42), L.off(1.8, b.wrist * 0.3)], li, 3, 0.34);
      g.taper([L.off(0.94, -b.elbow * 0.7), L.off(1.0, 0), L.off(1.03, b.elbow * 0.4)], deep, 1.2, 0.45);
      if (!fem) {
        g.taper([L.off(0.22, -b.arm * 0.7), L.off(0.36, 0), L.off(0.34, b.arm * 0.7)], deep, 1.6, 0.4);
        g.taper([L.off(0.42, -b.arm * 0.2), L.off(0.64, -b.arm * 0.34), L.off(0.86, 0)], deep, 1.5, 0.35);
        g.taper([L.off(1.1, 0), L.off(1.4, -b.elbow * 0.3), L.off(1.7, 0)], deep, 1.2, 0.3);
      }
    },
  });
  if (halves) {
    lineArm(g, shape, skinLine(c), g.ink * 0.72);
    edgeArm(g, shape, c);
    const F = halves[1];
    const path = F.tube(0, 2.04, fore, 0.2, 1.05);
    g.paint(path, c, { line: skinLine(c), w: 0.72, shade: [4, 2], shadow: sh, rim: 0.2, inside: () => g.taper([F.off(0.3, b.elbow * 0.4), F.off(0.9, b.elbow * 0.42), F.off(1.6, b.wrist * 0.3)], li, 3, 0.34) });
    return;
  }
  lineArm(g, shape, skinLine(c), g.ink * 0.72);
  edgeArm(g, shape, c);
}

export const legTube = (l, t1, rad, cap, capTop) => (l.part === 'thigh' ? l.limb.tube(-0.1, 1, rad, 0.7, capTop) : l.part === 'shin' ? l.limb.tube(1, Math.max(t1, 1.05), rad, cap, 0.8) : l.limb.tube(-0.1, t1, rad, cap, capTop));
export function drawBareLeg(g, r, l, skin, t1 = 2.02) {
  const c = r.pose.cold ? mix(skin, '#a9c4e6', 0.2) : skin;
  const { b } = r;
  const L = l.limb;
  const rad = [[-0.1, b.thigh * 0.82, b.thigh * 0.82], [0.24, b.thigh * 0.98, b.thigh * 1.02], [0.56, b.thigh * 0.8, b.thigh * 0.9], [0.86, b.knee * 0.98, b.knee * 1], [1, b.knee * 0.86, b.knee * 0.98], [1.12, b.knee * 0.86, b.knee * 0.84], [1.34, b.calf * 1.14, b.calf * 0.84], [1.62, b.calf * 0.78, b.calf * 0.66], [1.86, b.ankle * 0.9, b.ankle * 0.9], [2.02, b.ankle, b.ankle]];
  const [sh, deep, li] = [skinShadow(c), skinShadow(c, 0.55), skinLight(c)];
  g.paint(legTube(l, t1, rad, 0.1, 0.3), c, {
    w: 0.72,
    line: skinLine(c),
    shade: [7, 2],
    shadow: sh,
    inside: () => {
      g.taper([L.off(0.1, b.thigh * 0.36), L.off(0.45, b.thigh * 0.36), L.off(0.8, b.knee * 0.3)], li, 8, 0.32);
      g.taper([L.off(1.14, b.knee * 0.34), L.off(1.45, b.calf * 0.36), L.off(1.85, b.ankle * 0.3)], li, 4.4, 0.4);
      if (r.view === 'front') {
        const [x, y] = L.point(0.98);
        g.soft(x + 1, y, b.knee * 0.55, b.knee * 0.6, li, 0.4);
        g.taper([L.off(0.9, b.knee * 0.5), L.off(0.98, b.knee * 0.62), L.off(1.07, b.knee * 0.4)], deep, 1.3, 0.4);
        g.taper([L.off(1.06, -b.knee * 0.5), L.off(1.11, 0), L.off(1.07, b.knee * 0.4)], deep, 1.6, 0.45);
      } else {
        g.taper([L.off(0.98, -b.knee * 0.7), L.off(1.01, 0), L.off(0.98, b.knee * 0.7)], deep, 1.5, 0.5);
        g.taper([L.off(1.2, 0), L.off(1.42, -b.calf * 0.2), L.off(1.62, 0)], deep, 1.5, 0.3);
      }
    },
  });
}
