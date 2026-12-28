import { curve, dark, INK, light, mix, p } from '../../draw.js';
import { facesUs, straightSneaker } from '../../feet.js';
import { sneakerSole } from './shared.js';
const sneakerPath = (r) => (r.view === 'front' ? '-13.4,3! -7,7 3,8 12.6,2! 20,6 30,12 40,18.4 45,25 42,32 30,34 15,33.4 4,32 -14,32! -17,22 -16,10' : '-13.4,2! -4,7 6,6 13,1! 20,3 29,8 35,13.6 36,20 28,26 15,30.4 -1,32.6 -14,31! -17.4,19 -16,8');
export default {
  label: 'Chunky trainers',
  top: 3,
  low: true,
  colors: [['#efebe3', '#8d929b', '#e8743c'], ['#26262c', '#4a4a54', '#efebe3'], ['#c94a3c', '#f0e8dc', '#26262c'], ['#3f5f8c', '#dfe6ee', '#f0b050'], ['#6a7a54', '#e8e2cc', '#5a4030'], ['#e0c8a0', '#a8784c', '#efebe3'], ['#8a78a8', '#efe8f6', '#f0a860']],
  draw(g, r, l, c) {
    const [x, y] = l.limb.c;
    const s = r.sex === 'female' ? 0.88 : 1.04;
    const front = r.view === 'front';
    const sock = '#e6e2da';
    const { b } = r;
    g.paint(l.limb.tube(1.62, 2.06, [[1.62, b.calf * 0.8], [1.86, b.ankle + 1.4], [2.06, b.ankle + 2]], 0.1, 0.1), sock, {
      shade: [4, 2],
      inside: () => {
        for (let i = -4; i < 5; i++) g.line(curve([l.limb.off(1.6, i * 3), l.limb.off(2.08, i * 3)], false), dark(sock, 0.3), 0.9, 0.7);
        for (const t of [1.7, 1.75]) g.line(curve([l.limb.off(t, -20), l.limb.off(t + 0.03, 0), l.limb.off(t, 20)], false), c[2], 2.4);
      },
    });
    if (facesUs(r)) return straightSneaker(g, r, l, c);
    g.at(x, y - 2, l.pitch, s, 1, () => {
      g.paint(curve(p(sneakerPath(r))), c[0], {
        shade: [5, 5],
        inside: () => {
          if (front) {
            g.paint(curve(p('31,9! 28,20 31,40! 52,40! 52,9!')), c[1], { w: 0.5, shade: [4, 4] });
            g.paint(curve(p('-20,-4! -8,6 -7,20 -9,40! -24,40!')), c[1], { w: 0.5, shade: [3, 3] });
            g.taper(p('-6,27 6,22 16,12'), c[2], 5.4);
            g.taper(p('2,29 13,24 22,16'), c[2], 3.6);
            g.soft(37, 17, 7, 4, '#ffffff', 0.4, 0.5);
          } else {
            g.paint(curve(p('-20,-4! -6,5 -2,16 -4,40! -24,40!')), c[1], { w: 0.5, shade: [3, 3] });
            g.taper(p('4,28 14,20 20,8'), c[2], 5);
            g.line(curve(p('-10,6 -9,16 -10,28'), false), c[2], 3);
          }
        },
      });
      if (front) {
        g.paint(curve(p('4,-9! 14,-8! 17,2 24,9 17,13 8,6')), light(c[1], 0.1), { w: 0.6, shade: [3, 2] });
        for (const [a, d] of [[0, 0], [1, 4.4], [2, 8.8]]) {
          const q = p('5,3 11,2.6 17,-0.4').map(([u, v]) => [u + d * 1.2, v + d * 0.86 + a * 0.2]);
          g.line(curve(q, false), mix('#efebe3', INK, 0.7), 3.4);
          g.line(curve(q, false), '#f4f1ea', 2);
        }
      }
      g.paint(curve(p(sneakerSole(r))), '#f1eee7', {
        w: 0.8,
        shade: [2, 3],
        inside: () => {
          g.line(curve(p(front ? '-20,34.6 4,35.6 28,36 50,30' : '-20,34 6,34.6 24,28 40,20'), false), c[2], 1.8);
          for (let i = -16; i < 46; i += 5) g.line(curve([[i, 37], [i + 1, 42]], false), '#8f8b84', 1.2, 0.8);
        },
      });
    });
  },
};
