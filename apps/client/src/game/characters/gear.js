import { along, stud } from './cloth.js';
import { curve, dark, ellipse, INK, light, mix, p, rnd, sheen } from './draw.js';

export const C = curve;
export const lineOf = (g, q, c, w, a) => g.line(C(q, false), c, w, a);
export const bark = (g, x, y, w, h, seed, n = 14, upright = false) => {
  for (let i = 0; i < n; i++) {
    const [a, b, l] = [x + rnd(i + seed) * w, y + rnd(i + seed + 40) * h, 6 + rnd(i + seed + 80) * 12];
    const q = upright ? [[a, b], [a + 1.4, b + l * 0.5], [a, b + l]] : [[a, b], [a + l * 0.5, b + 1.4], [a + l, b]];
    g.taper(q, i % 3 ? '#3c261c' : '#a87a50', i % 3 ? 2 : 1.2, 0.7);
  }
};
export const rings = (g, x, y, rx, ry) => {
  g.paint(ellipse(x, y, rx, ry), '#d9b07a', { w: 0.6, shade: [rx * 0.2, ry * 0.2], shadow: '#a87440' });
  for (const k of [0.78, 0.56, 0.34, 0.14]) g.line(ellipse(x + rx * 0.05, y, rx * k, ry * k), '#8f6034', 0.8, 0.75);
  g.taper([[x, y], [x + rx * 0.4, y - ry * 0.4], [x + rx * 0.8, y - ry * 0.55]], '#6a4426', 1, 0.8);
};
export const AXES = {
  colors: [['#8a5a34', '#9aa6b2', '#a83a34'], ['#5a3a2a', '#c4ccd4', '#35608c'], ['#b08450', '#6a727e', '#4a7a48'], ['#3a2c2c', '#d0a85a', '#2c2a30'], ['#7a4a3a', '#7fa8b8', '#e0d4bc'], ['#6a5a48', '#8a5a48', '#d08c2c'], ['#231d1d', '#565c66', '#5a2236']],
  draw(g, c) {
    g.paint(C(p('-44,-5 -47.6,0 -46,6 -36,7 -16,4.4 20,3.8 60,4.6 96,4 97,-4.6 60,-4.6 20,-4.2 -14,-4.2 -34,-5')), c[0], {
      shade: [0, 3],
      inside: () => {
        for (let i = 0; i < 16; i++) {
          const x = -42 + i * 8.6;
          const y = -3 + rnd(i) * 6;
          g.taper([[x, y], [x + 8, y + rnd(i + 4) * 1.6 - 0.8], [x + 17, y]], i % 3 ? dark(c[0], 0.5) : light(c[0], 0.4), 1, 0.7);
        }
        g.line(ellipse(38, 0.4, 3.4, 1.6), dark(c[0], 0.6), 0.9);
      },
    });
    for (let x = -31; x < -8; x += 4.4) g.paint(C([[x, -6.2], [x + 4.4, -6], [x + 7, 6.6], [x + 2.4, 6.8]]), c[2], { w: 0.45, shade: [1.2, 1.4] });
    g.fill(C(p('66,-13! 92,-11! 94,6 104,24 113,44! 86,53 57,47! 68,26 69,6')), '#0e0a14', 0.3);
    g.paint(C(p('66,-15! 90,-13.6! 91.6,3 100,21 110,41! 98,46.4 84,48.4 70,47 56,43! 66,24 68,4')), c[1], {
      shade: [4, 5],
      shadow: dark(c[1], 0.42),
      inside: () => {
        for (let i = 0; i < 22; i++) g.soft(62 + rnd(i) * 42, -10 + rnd(i + 30) * 46, 3.4, 2.6, i % 2 ? dark(c[1], 0.55) : sheen(c[1], 0.5), 0.36);
        g.fill(C(p('50,35 68,36.6 84,37.4 100,34 114,29 116,54 50,54')), light(c[1], 0.6));
        lineOf(g, p('56,34.4 70,37 84,37.6 98,35 108,30.6'), dark(c[1], 0.5), 1.1, 0.8);
        lineOf(g, p('57,42 70,45.6 84,47 98,45 109,40'), '#ffffff', 1.3, 0.9);
        for (const [x, y] of [[64, 41], [92, 44]]) g.taper([[x, y + 3], [x + 1.6, y], [x + 1, y - 3]], dark(c[1], 0.4), 1, 0.7);
        g.taper(p('76,22 82,16 88,22 82,28 76,22'), dark(c[1], 0.6), 1.7);
        g.taper(p('79,10 83,14 88,10'), dark(c[1], 0.6), 1.4);
        g.taper(p('72,8 71,22 64,34'), light(c[1], 0.6), 3, 0.6);
      },
    });
    g.paint(C(p('66,-9.6! 91,-9! 91.4,5.4! 67,5.8!')), dark(c[1], 0.3), { w: 0.55, shade: [2, 3] });
    for (const x of [71, 87]) stud(g, x, -2, c[1], 1.9);
    for (let x = 58; x < 65; x += 3) lineOf(g, [[x, -5.4], [x + 1, 5.4]], c[2], 2);
  },
};
export const LANTERNS = {
  colors: [['#5a4636', '#d8a850'], ['#33343e', '#b8bcc4'], ['#8a3a30', '#e0b860'], ['#3f6a64', '#d0a860'], ['#b08038', '#6a4424'], ['#4c4a6a', '#c8c0d8'], ['#201e24', '#c08a40']],
  draw(g, c, flick, lit = true) {
    const { ctx } = g;
    const handle = p('-15,25 -17,8 -10,0 0,-1.6 10,0 17,8 15,25');
    lineOf(g, handle, INK, 3.2);
    lineOf(g, handle, c[1], 2);
    g.paint(C(p('-5,10 5,10 7,15! -7,15!')), c[1], { w: 0.6, shade: [1.6, 1.4], rim: 0.7 });
    g.paint(C(p('-7,14! 7,14! 11,20 20,28! 0,31 -20,28! -11,20')), c[0], {
      w: 0.8,
      shade: [4, 2],
      rim: 0.6,
      inside: () => {
        for (const x of [-9, -3, 3, 9]) g.fill(ellipse(x, 23.4 - Math.abs(x) * 0.1, 1.1, 1.9), lit ? '#ffc760' : '#1a1418');
      },
    });
    g.paint(C(p('-15,28.6! 15,28.6! 18.6,42 15,59! -15,59! -18.6,42')), lit ? '#ffcf74' : '#8fa0a8', {
      w: 0.8,
      shade: null,
      inside: () => {
        if (lit) {
          const gr = ctx.createRadialGradient(0, 47, 1, 0, 44, 24);
          gr.addColorStop(0, '#fffbe0');
          gr.addColorStop(0.42, '#ffd676');
          gr.addColorStop(1, '#e8781f');
          ctx.fillStyle = gr;
          ctx.fillRect(-20, 24, 40, 40);
          g.paint(C([[0, 31 - flick * 2.4, 1], [4.4 + flick, 41], [6.4, 48], [4, 55], [-4, 55], [-6.4, 48], [-3.4 + flick, 41]]), '#ff8f2a', { w: 0, shade: null });
          g.fill(C([[0.4, 38 - flick * 1.4, 1], [3.4, 47], [2.4, 54], [-2.4, 54], [-3.6, 47]]), '#ffe28a');
          g.fill(C([[0, 45 - flick, 1], [1.8, 50], [0, 54], [-1.8, 50]]), '#ffffff');
        }
        g.paint(C(p('-3,54! 3,54! 4,60! -4,60!')), '#f0e6cc', { w: 0.4, shade: [1, 1] });
        g.soft(-10, 38, 3.4, 9, '#ffffff', 0.7);
        g.taper(p('11,34 13,44 11,54'), '#ffffff', 1.4, 0.5);
      },
    });
    for (const s of [-1, 1]) {
      lineOf(g, [[s * 7, 29], [s * 8.8, 43], [s * 7, 59]], mix(c[0], INK, 0.6), 2.1);
      lineOf(g, [[s * 7 - 0.4, 29], [s * 8.8 - 0.4, 43], [s * 7 - 0.4, 59]], light(c[0], 0.3), 0.7);
    }
    lineOf(g, p('-18,42 0,45 18,42'), mix(c[0], INK, 0.6), 1.7);
    g.paint(C(p('-17,58! 17,58! 21,64 21.6,69! 0,71 -21.6,69! -21,64')), c[0], { w: 0.8, shade: [4, 2], rim: 0.6, inside: () => along(p('-19,64.6 0,66.6 19,64.6'), 5, (x, y) => stud(g, x, y, c[1], 1.2)) });
  },
};
export function glow(g, x, y, r, a) {
  const { ctx } = g;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(255,176,82,${0.42 * a})`);
  gr.addColorStop(0.35, `rgba(255,140,50,${0.17 * a})`);
  gr.addColorStop(1, 'rgba(255,110,30,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  ctx.restore();
}
export const snowball = (g, x, y, r = 14) => g.paint(C([[x - r, y], [x - r * 0.7, y - r * 0.75], [x, y - r], [x + r * 0.75, y - r * 0.68], [x + r, y + 1], [x + r * 0.7, y + r * 0.74], [x, y + r], [x - r * 0.74, y + r * 0.7]]), '#f6fafe', {
  w: 0.7,
  shade: [4, 4],
  shadow: '#94aed2',
  line: '#5a6f94',
  inside: () => {
    for (let i = 0; i < 16; i++) {
      const [a, d] = [rnd(i) * 6.283, Math.sqrt(rnd(i + 20)) * r * 0.9];
      g.fill(ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.7 + rnd(i + 40) * 1.2, 0.6 + rnd(i + 40)), i % 2 ? '#a9c0e0' : '#ffffff', 0.8);
    }
  },
});
export const log = (g, x, y, rot, l = 46, r = 11, twig = true) => g.at(x, y, rot, 1, 1, () => {
  g.paint(C([[-l, -r, 1], [-l * 0.4, -r * 1.05], [l * 0.3, -r * 0.94], [l, -r, 1], [l + r * 0.3, 0], [l, r, 1], [l * 0.2, r * 1.04], [-l * 0.5, r * 0.96], [-l, r, 1]]), '#7c5134', {
    shade: [0, r * 0.55],
    inside: () => {
      bark(g, -l, -r, l * 2, r * 2, l, Math.round(l * 0.7));
      if (r > 20) {
        g.line(ellipse(l * 0.3, -2, 8, 5), '#3c261c', 1.8, 0.8);
        g.line(ellipse(l * 0.3, -2, 4, 2.2), '#3c261c', 1.4, 0.8);
        for (let i = 0; i < 9; i++) g.soft(-l * 0.8 + rnd(i) * l * 1.5, -r * 0.8, 9, 3.4, '#6f8a4a', 0.55);
      }
    },
  });
  if (twig) g.paint(C([[-8, -r + 1], [-4, -r - 9], [3, -r - 9], [6, -r + 1]]), '#7c5134', { w: 0.6, shade: [2, 2] });
  rings(g, -l, 0, r * 0.62, r);
});
export const seatLog = (g, x, y) => {
  g.soft(x + 6, y + 27, 112, 22, '#10131f', 0.5);
  log(g, x, y, 0.03, 82, 29, false);
};
