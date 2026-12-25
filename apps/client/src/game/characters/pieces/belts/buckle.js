import { gemstone, stitch, worn } from '../../cloth.js';
import { dark, ellipse, light, sheen } from '../../draw.js';
import { band, mid } from '../../fit.js';
export default {
  label: 'Wide carved belt',
  colors: [['#5c3826', '#c3c8d0'], ['#2c2a34', '#d8b054'], ['#7a4a30', '#d8b054'], ['#3a4a3c', '#c0a878'], ['#6a2830', '#e0c070'], ['#8a7050', '#a0a8b0'], ['#1c191d', '#aeb6c2'], ['#1f1a1c', '#c08a40']],
  draw(g, r, c) {
    const f = r.view === 'front';
    const m = mid(r, -52);
    g.paint(band(r, -70, 34, 4.5, 8), c[0], {
      shade: [6, 5],
      inside: () => {
        worn(g, c[0], -46, -70, 92, 44, 17, 16);
        for (const y of [-66, -40]) stitch(g, [[-50, y], [0, y + 8], [50, y]], light(c[0], 0.5));
        for (let i = -3; i < 4; i++) {
          const x = (f ? m : 0) + i * 15;
          const y = -53 + 7 * (1 - Math.min(1, (x / 46) ** 2));
          const q = [];
          for (let u = 0; u < 9; u++) q.push([x + Math.cos(u * 0.8) * (6.4 - u * 0.62), y + Math.sin(u * 0.8) * (6.4 - u * 0.62)]);
          g.taper(q.map(([a, b]) => [a + 0.7, b + 0.8]), light(c[0], 0.4), 2, 0.6);
          g.taper(q, dark(c[0], 0.7), 2);
        }
      },
    });
    if (f) {
      g.fill(ellipse(m + 1.4, -47, 18, 16.4), '#0e0a14', 0.4);
      g.paint(ellipse(m, -49, 17, 15.6), c[1], { w: 0.6, shade: [4, 5], shadow: dark(c[1], 0.5), rim: 0.8 });
      g.line(ellipse(m, -49, 13.6, 12.2), dark(c[1], 0.55), 1.2);
      g.line(ellipse(m - 0.4, -49.6, 13.8, 12.4), sheen(c[1], 0.6), 0.6, 0.8);
      for (let i = 0; i < 16; i++) g.fill(ellipse(m + Math.cos(i * 0.3927) * 15.3, -49 + Math.sin(i * 0.3927) * 13.9, 0.95), i > 8 ? sheen(c[1], 0.7) : dark(c[1], 0.4));
      for (const s of [-1, 1]) {
        g.taper([[m + s * 3, -40], [m + s * 10, -44], [m + s * 9, -52], [m + s * 5, -50]], dark(c[1], 0.6), 1.9);
        g.taper([[m + s * 2.6, -58], [m + s * 7, -57], [m + s * 8.6, -54]], dark(c[1], 0.6), 1.5);
      }
      gemstone(g, m, -49, 4, '#8f2438');
    }
  },
};
