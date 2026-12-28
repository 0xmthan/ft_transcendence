import { along, SILVER } from '../../cloth.js';
import { curve, dark, ellipse, INK, light, mix, p, sheen } from '../../draw.js';
import { mid, shirt } from '../../fit.js';
import { form, onHalf, sleeve } from '../../sew.js';
import { flat, ribHem, ribs } from './shared.js';
export default {
  label: 'Padded jacket',
  hang: 11,
  cuff: (g, r, a, c) => ribs(g, a, c[1], 1.7, 0.18, r.b.wrist + 6.6),
  loose: true,
  colors: [['#c2622c', '#3a2a28'], ['#25262e', '#15161b'], ['#3f6a58', '#22382f'], ['#a83440', '#4a1a22'], ['#3a5688', '#1f2e4a'], ['#d8b04a', '#5a4424'], ['#8a86a0', '#46435a'], ['#dcd6ca', '#7a7064']],
  long: true,
  arm(g, r, a, c) {
    const { b } = r;
    const L = a.limb;
    const k = b.elbow + 14;
    sleeve(g, r, a, c[0], 1.76, [[0, b.arm + 11], [0.7, k + 1], [1.36, k], [1.76, b.wrist + 8]], {
      join: 11,
      wide: 11,
      inside: (half) => {
        for (let t = -0.04; t < 1.8; t += 0.24) {
          if (!onHalf(half, t)) continue;
          g.taper([L.off(t - 0.12, k * 0.5), L.off(t - 0.1, 0), L.off(t - 0.12, -k * 0.7)], sheen(c[0], 0.5), 9, 0.3);
          g.line(flat([L.off(t, -k - 6), L.off(t + 0.05, 0), L.off(t, k + 6)]), dark(c[0], 0.5), 6, 0.3);
          g.line(flat([L.off(t, -k - 6), L.off(t + 0.05, 0), L.off(t, k + 6)]), dark(c[0], 0.75), 1.6, 0.95);
          for (const s of [-0.6, -0.1, 0.4]) g.taper([L.off(t + 0.02, k * s), L.off(t + 0.09, k * s + 1.5)], dark(c[0], 0.6), 1.6, 0.7);
        }
      },
    });
    ribs(g, a, c[1], 1.7, 0.18, b.wrist + 6.6);
  },
  body(g, r, c) {
    const front = r.view === 'front';
    const M = (y) => mid(r, y);
    g.paint(shirt(r, -21, 11, [[5, -186]], [[2, -12]]), c[0], {
      shade: [10, 6],
      inside: () => {
        form(g, r, c[0]);
        for (let y = -170; y < -20; y += 25) {
          const q = [[-70, y - 3], [M(y), y + 6], [74, y - 3]];
          const shift = (d) => q.map(([x, v]) => [x, v + d]);
          g.taper([[-44, y - 14], [-22, y - 10], [2, y - 9]], sheen(c[0], 0.5), 10, 0.32);
          g.taper([[20, y - 10], [32, y - 11], [44, y - 14]], sheen(c[0], 0.5), 8, 0.24);
          g.line(flat(shift(-1)), dark(c[0], 0.5), 8, 0.28);
          g.line(flat(q), dark(c[0], 0.75), 1.8, 0.95);
          g.line(flat(shift(1.6)), light(c[0], 0.5), 0.9, 0.5);
          for (let i = -5; i < 6; i++) g.taper([[i * 11 + 3, y + 5 - Math.abs(i) * 1.4], [i * 11 + 5, y + 12 - Math.abs(i) * 1.4]], dark(c[0], 0.6), 1.7, 0.6);
        }
        if (!front) return;
        const zip = [-186, -150, -120, -80, -44, -8].map((y) => [M(y), y]);
        g.line(flat(zip), mix(c[1], INK, 0.7), 8);
        g.line(flat(zip), c[1], 6);
        along(zip, 3.4, (x, y, t) => g.at(x, y, t, 1, 1, () => g.fill(ellipse(0, 0, 0.8, 2), SILVER)));
        const [x, y] = [M(-150), -150];
        g.line(flat([[x, y], [x + 1, y + 9]]), mix(SILVER, INK, 0.7), 4.6);
        g.line(flat([[x, y], [x + 1, y + 8.6]]), SILVER, 2.8);
        for (const s of [-1, 1]) {
          const q = [[M(-60) + s * 22, -64], [M(-60) + s * 31, -36]];
          g.line(flat(q), mix(c[1], INK, 0.7), 5);
          g.line(flat(q), c[1], 3.2);
        }
      },
    });
    ribHem(g, r, c[1], -29, 16, 12.4);
  },
  collar(g, r, c) {
    const k = r.sex === 'male' ? 1.22 : 1;
    const at = (list) => p(list).map(([x, y, s]) => (s ? [x * k, y, s] : [x * k, y]));
    const front = r.view === 'front';
    g.paint(curve(at(front ? '-18,-211 -10,-204 4,-197 16,-203 23,-211 28,-203 28,-190 20,-180 6,-174 -10,-179 -22,-189 -24,-202' : '-22,-212 0,-207 22,-212 27,-200 25,-187 0,-181 -25,-187 -27,-200')), c[0], {
      shade: [6, 6],
      inside: () => {
        const q = at(front ? '-26,-197 -10,-190 5,-185 18,-191 30,-199' : '-28,-197 0,-191 28,-197');
        g.taper(q.map(([x, y]) => [x, y - 5]), sheen(c[0], 0.5), 6, 0.3);
        g.line(flat(q), dark(c[0], 0.5), 6, 0.3);
        g.line(flat(q), dark(c[0], 0.75), 1.6, 0.95);
        if (front) {
          g.line(flat(at('4,-199 5,-186 6,-172')), mix(c[1], INK, 0.7), 7);
          g.line(flat(at('4,-199 5,-186 6,-172')), c[1], 5);
        }
      },
    });
  },
};
