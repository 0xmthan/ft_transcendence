import { folds, stitch } from '../../cloth.js';
import { curve, ellipse, p } from '../../draw.js';
export default {
  label: 'Neckerchief',
  colors: [['#b83a34', '#f4e2c0'], ['#35648c', '#e2ecf0'], ['#4c7a4a', '#f0ecc4'], ['#d08f30', '#5a2e24'], ['#6c4688', '#ecdcf0'], ['#2c2a32', '#d9cfc0'], ['#1e1c22', '#7a2434'], ['#40141e', '#d5a044']],
  draw(g, r, c) {
    const f = r.view === 'front';
    const w = (r.pose.wind ?? 0) * 10;
    const print = () => {
      for (let i = 0; i < 26; i++) {
        const [x, y] = [-34 + (i % 6) * 13 + (Math.floor(i / 6) % 2) * 6.5, -204 + Math.floor(i / 6) * 13];
        if (i % 3 === 0) {
          g.taper([[x - 3, y + 2], [x, y - 3], [x + 3, y], [x + 1, y + 2.4]], c[1], 1.8, 0.95);
          g.fill(ellipse(x + 0.4, y, 0.8), c[1]);
        } else g.fill(ellipse(x, y, 1.15), c[1]);
      }
    };
    if (f) {
      g.paint(curve([[-19, -205], [0, -197], [20, -205], [31, -188], [26, -168], [16 + w, -136, 1], [-4, -157], [-29, -182]]), c[0], {
        shade: [6, 5],
        inside: () => {
          print();
          stitch(g, [[-28, -178], [-4, -153], [15 + w, -141], [25, -168]], c[1]);
          folds(g, c[0], [p('-26,-190 -6,-174 10,-150'), p('28,-190 21,-172 16,-150'), p('-16,-200 2,-188 14,-172'), p('16,-200 14,-186 13,-170')], 2.4);
        },
      });
    } else {
      g.paint(curve([[-23, -205], [0, -199], [21, -205], [29, -186], [0, -177], [-29, -186]]), c[0], {
        shade: [5, 5],
        inside: () => {
          print();
          folds(g, c[0], [p('-24,-196 0,-186 22,-196')], 2.4);
        },
      });
      for (const q of [[[-6, -186], [-25 + w, -170], [-23 + w, -154, 1], [-10, -172]], [[-4, -184], [8 + w, -170], [2 + w, -150, 1], [-10, -170]]]) g.paint(curve(q), c[0], { w: 0.8, shade: [3, 3], inside: print });
      g.paint(ellipse(-6, -184, 5.4, 4.4), c[0], { w: 0.7, shade: [2, 2] });
    }
  },
};
