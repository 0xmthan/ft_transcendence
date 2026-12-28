import { button, stitch } from '../../cloth.js';
import { clipped, curve, dark, INK, lerp, light, mix, p } from '../../draw.js';
import { creases, mid, shirt } from '../../fit.js';
import { form, onHalf, ringBand, sleeve } from '../../sew.js';
import { flat, slack, tee } from './shared.js';
const check = (g, c, second, thin, lines) => {
  for (const [q, i] of lines) {
    g.line(flat(q), second, 6.4, 0.5);
    g.line(flat(q.map(([x, y]) => [x + 5.4, y + (i ? 5.4 : 0)])), thin, 0.9, 0.75);
  }
  void c;
};
export default {
  label: 'Checked shirt over a T-shirt',
  loose: true,
  opening: () => [[-11, -205], [11, -205], [14.6, -166], [16.4, -126], [-16.4, -126], [-14.6, -166]],
  colors: [['#a03434', '#2a2028', '#efd8b0', '#ece8e0'], ['#3a5a7a', '#1e2c40', '#e8e0c8', '#ece8e0'], ['#4f6644', '#24301f', '#e4d49a', '#2a2a30'], ['#b8823c', '#5a3420', '#f4e4c0', '#ece8e0'], ['#55505e', '#26232c', '#d0c8d8', '#26262c'], ['#7a4a6a', '#3a2036', '#f0d0dc', '#ece8e0'], ['#2a2a30', '#8a2c34', '#c8c0b8', '#9a9aa2'], ['#d8cdb8', '#7a5a44', '#a03434', '#33333a']],
  long: true,
  arm(g, r, a, c) {
    const { b } = r;
    const L = a.limb;
    sleeve(g, r, a, c[0], 1.76, [[0, b.arm + 6], [0.8, b.elbow + 7.6], [1.3, b.elbow + 8], [1.76, b.wrist + 5]], {
      join: 6,
      wide: 6,
      inside: (half) => {
        const k = b.elbow + 12;
        const lines = [];
        for (let t = -0.32; t < 1.8; t += 0.17) if (onHalf(half, t)) lines.push([[L.off(t, -k), L.off(t + 0.02, 0), L.off(t, k)], 1]);
        for (const s of [-0.75, 0, 0.75]) lines.push([[-0.3, 0, 0.3, 0.6, 1, 1.2, 1.5, 1.8].filter((t) => onHalf(half, t)).map((t) => L.off(t, s * (k - 3))), 0]);
        check(g, c[0], c[1], c[2], lines);
        creases(g, a, c[0], [0.4, 0.66, 0.88, 1.04, 1.26, 1.48], b.elbow + 8);
      },
    });
    ringBand(g, a, c[0], 1.7, 0.16, b.wrist + 5.2, () => {
      g.line(flat([L.off(1.76, -20), L.off(1.78, 0), L.off(1.76, 20)]), c[1], 5, 0.5);
      stitch(g, [L.off(1.72, -20), L.off(1.74, 0), L.off(1.72, 20)], c[2], 0.8);
    });
    button(g, ...L.off(1.8, b.wrist * 0.4), light(c[2], 0.2), 1.8);
  },
  body(g, r, c) {
    const front = r.view === 'front';
    const M = (y) => mid(r, y);
    const path = shirt(r, -4, 6, front ? [[5, -184]] : [[0, -190]], [[20, -2], [4, 5], [-18, 0]]);
    const cloth = () => g.paint(path, c[0], {
      shade: [9, 5],
      inside: () => {
        const lines = [];
        for (let y = -186; y < 6; y += 21) lines.push([[[-64, y - 2], [M(y), y + 5], [64, y - 2]], 1]);
        for (let i = -3; i < 4; i++) lines.push([[-190, -150, -110, -66, -20, 8].map((y) => [M(y) + i * 19 * (y < -80 && y > -100 ? 0.94 : 1), y]), 0]);
        check(g, c[0], c[1], c[2], lines);
        form(g, r, c[0]);
        slack(g, r, c[0], 3);
      },
    });
    if (!front) return cloth();
    tee(g, r, c[3], light(c[3], 0.05), -20, 2);
    const open = [[[-60, -210, 1], [-11, -198, 1], [M(-160) - 13, -166], [M(-120) - 15, -120], [M(-70) - 12, -70], [M(-20) - 17, -20], [M(0) - 22, 16, 1], [-80, 16, 1]], [[80, -210, 1], [16, -198, 1], [M(-160) + 13, -166], [M(-120) + 15, -120], [M(-70) + 11, -70], [M(-20) + 14, -20], [M(0) + 17, 16, 1], [90, 16, 1]]];
    open.forEach((q, i) => {
      const s = i ? 1 : -1;
      g.soft(M(-90) + s * 11, -92, 7, 84, dark(c[3], 0.6), 0.34);
      clipped(g.ctx, curve(q), () => {
        cloth();
        g.ctx.clip(path);
        const edge = q.slice(1, 7);
        g.line(flat(edge.map(([x, y]) => [x + s * 4.5, y])), dark(c[0], 0.3), 8, 0.35);
        stitch(g, edge.map(([x, y]) => [x + s * 8, y]), light(c[0], 0.5), 0.9);
        g.line(flat(edge), mix(c[0], INK, 0.84), g.ink * 1.9);
      });
      for (const y of [-138, -104, -70, -36]) if (i) button(g, lerp(M(y) + 15, M(y) + 13, 0.5) + 4.4, y, light(c[2], 0.2), 1.9);
    });
    const [x, y] = [-26, -148];
    g.paint(curve([[x - 9, y, 1], [x + 9, y + 2, 1], [x + 9, y + 18, 1], [x, y + 23, 1], [x - 9, y + 17, 1]]), c[0], {
      w: 0.6,
      shade: [3, 3],
      inside: () => {
        g.line(flat([[x - 12, y + 9], [x + 12, y + 11]]), c[1], 6, 0.5);
        stitch(g, [[x - 9, y + 4], [x + 9, y + 6]], light(c[0], 0.5), 0.8);
      },
    });
  },
  collar(g, r, c) {
    const k = r.sex === 'male' ? 1.2 : 1;
    const at = (list) => p(list).map(([x, y, s]) => (s ? [x * k, y, s] : [x * k, y]));
    const leaf = (list, line) => g.paint(curve(at(list)), c[0], {
      shade: [4, 4],
      inside: () => {
        g.line(flat(at(line)), c[1], 5, 0.45);
        stitch(g, at(line).map(([x, y]) => [x, y + 4]), light(c[0], 0.5), 0.8);
      },
    });
    if (r.view === 'front') {
      leaf('16,-206! 24,-199 29,-188 27,-172! 18,-176 12.6,-184! 15,-194', '15,-190 22,-184 30,-182');
      leaf('-13,-206! -21,-199 -28,-187 -22,-170! -11,-176 -6,-183! -12,-193', '-28,-184 -18,-184 -8,-188');
    } else leaf('-19,-204! 0,-198 19,-204! 27,-190 25,-180! 0,-176 -25,-180! -27,-190', '-26,-188 0,-184 26,-188');
  },
};
