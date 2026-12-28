import { curve, dark, ellipse, INK, light, mix, p, sheen } from './draw.js';
import { folds } from './cloth.js';
import { mirror, whole } from './sides.js';

const TOES = {
  round: '0,-12 -13,-12! -13.6,0 -16,10 -18.8,20 -18.6,29 -12,34.6 0,36.4',
  point: '0,-12 -13,-12! -13.6,0 -15.6,9 -16.4,18 -14,28 -7.4,35 0,37',
  wide: '0,-12 -13.4,-12! -14.4,0 -17.6,9 -21,19 -21,29 -14,34.8 0,36.4',
};
const HEEL = '0,-12 -12.6,-12! -12.4,2 -13.6,14 -15,26 -14,34 0,35.4';
const SOLES = {
  round: '0,33.6 -10,31.8 -17,27 -19,23! -20.4,30 -14,37.4 0,39.6',
  point: '0,34.6 -6.4,32.6 -13.6,26 -16.4,20! -17,28 -9.4,37.4 0,40',
  wide: '0,33.6 -11,31.8 -19,27 -21,22! -22.6,30 -16,37.6 0,39.6',
};

export const facesUs = (r) => r.pose.straight > 0.5;

export function straightFoot(g, r, l, c, { inside, sole = '#2b201f', wide = 0, toe = 'round', thick = 0, line } = {}) {
  const [x, y] = l.limb.c;
  const s = (r.sex === 'female' ? 0.86 : 1.02) + wide;
  const heel = r.view !== 'front';
  const up = Math.max(0, l.pitch);
  const land = Math.max(0, -l.pitch);
  const turn = l.out * (heel ? 0.05 : -0.09);
  g.at(x, y - 2, turn, s, heel ? 1 - up * 0.35 : 1 + up * 0.5 - land * 0.5, () => {
    if (heel) {
      g.paint(ellipse(l.out * 6, 26, 14.5, 9.4), dark(c, 0.16), { w: 0.8, shade: [3, 3] });
      g.paint(ellipse(l.out * 6, 32.6, 15, 4.4), dark(sole, 0.1), { w: 0.6 });
    }
    g.paint(curve(whole(heel ? HEEL : TOES[toe])), c, {
      shade: [5, 5],
      inside: () => {
        if (heel) {
          g.soft(-4, 14, 6, 14, sheen(c, 0.5), 0.3);
          g.soft(0, 31, 18, 6, dark(c, 0.6), 0.5);
        } else {
          g.soft(-4, 20, 8, 6, sheen(c, 0.5), 0.5);
          g.soft(0, 33, 20, 5, dark(c, 0.6), 0.5);
          g.soft(0, -2, 13, 6, dark(c, 0.6), 0.3);
          folds(g, c, [p('-12,1 -3,5 9,3'), p('11,8 2,11.4 -8,9')], 2);
        }
        inside?.(heel);
      },
    });
    if (heel) {
      const top = 30 - thick * 0.5 - up * 26;
      const low = 39;
      g.paint(curve(whole(`0,${top + 1.4} -14.6,${top}! -15.4,${top + 5} -14.4,${low}! 0,${low + 0.6}`)), sole, {
        w: 0.6,
        shade: [2, 2],
        rim: 0.6,
        inside: () => {
          if (up > 0.08) g.line(curve(p(`-16,${top + 9} 0,${top + 10} 16,${top + 9}`), false), dark(sole, 0.45), 1.6);
          if (line) g.line(curve(p(`-17,${top + 5} 0,${top + 6} 17,${top + 5}`), false), line, 1.8);
        },
      });
      return;
    }
    const rim = whole(SOLES[toe]).map(([a, b, k]) => [a, b < 35 ? b - thick : b + land * 6, k]);
    g.paint(curve(rim), sole, {
      w: 0.6,
      shade: [2, 2],
      rim: 0.6,
      inside: () => {
        if (!thick) return;
        const mid = p('-22,27 -17,33 -10,36 0,37 10,36 17,33 22,27');
        if (line) g.line(curve(mid, false), line, 1.6);
        for (let i = -16; i < 18; i += 4.6) g.line(curve([p(`${i},37`)[0], p(`${i * 1.04},42`)[0]], false), dark(sole, 0.4), 1.1, 0.7);
      },
    });
  });
}

export const toeCap = (g, c, y = 19) => g.paint(curve([...p(`-26,${y + 3}! -12,${y - 1} 0,${y - 2.4} 12,${y - 1} 26,${y + 3}!`), ...p('26,44! -26,44!')]), c, { w: 0.5, shade: [4, 4] });

export function straightSneaker(g, r, l, c) {
  straightFoot(g, r, l, c[0], {
    sole: '#f1eee7',
    thick: 3,
    toe: 'wide',
    line: c[2],
    inside: (heel) => {
      if (heel) {
        g.paint(curve(whole('0,-14 -8,-14! -8.6,4 -11,20 -12,40! 0,40')), c[1], { w: 0.5, shade: [3, 3] });
        g.line(curve(p('0,-12 0.4,4 0,20'), false), c[2], 4);
        return;
      }
      toeCap(g, c[1], 24);
      for (const s of [-1, 1]) {
        const at = (q) => (s < 0 ? p(q) : mirror(p(q)));
        g.paint(curve(at('-26,-4! -12.6,-4 -13,6 -16,16 -26,22!')), c[1], { w: 0.5, shade: [3, 3] });
        g.taper(at('-21,25 -15,19 -10,9'), c[2], 4.4);
      }
      g.paint(curve(whole('0,-13 -8,-12! -8.6,0 -7,12 0,15.4')), light(c[1], 0.1), { w: 0.6, shade: [3, 2] });
      for (const y of [0, 5, 10]) {
        const q = [[-9.6, y - 1.6], [0, y + 1.2], [9.6, y - 1.6]];
        g.line(curve(q, false), mix('#efebe3', INK, 0.7), 3.3);
        g.line(curve(q, false), '#f4f1ea', 2);
      }
    },
  });
}
