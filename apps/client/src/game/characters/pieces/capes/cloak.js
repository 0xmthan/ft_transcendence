import { brooch, fold, folds, rope, stitch, trim } from '../../cloth.js';
import { clamp, curve, dark, lerp, light, p, rnd } from '../../draw.js';
import { edges, hem, mid } from '../../fit.js';
import { clothPart, drape, shoulders } from './shared.js';
const cloakPath = (r, k, amp = 5, n = 9) => {
  const phase = (r.pose.wind ?? 0) * 7 + (k.swing ?? 0) * 0.12;
  const corner = k.corner ?? 1;
  const low = [];
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const a = amp * (1 + Math.abs(r.pose.wind ?? 0) * 0.8);
    low.push([lerp(k.r2[0], k.l2[0], t) + Math.cos(i * 2.2 + phase) * a * 0.6, lerp(k.r2[1], k.l2[1], t) + Math.sin(Math.PI * t) * 7 + Math.sin(i * 2.2 + phase) * a]);
  }
  return curve([[...k.wl, 1], [...k.wr, 1], k.hr, k.r1, [...k.r2, corner], ...low, [...k.l2, corner], k.l1, k.hl]);
};
const cloakFolds = (g, r, k, c, n) => {
  const at = (t, u, d = 0) => [lerp(lerp(k.wl[0], k.wr[0], t), lerp(k.l2[0], k.r2[0], t), u ** 1.15) + (k.sag ?? 0) * Math.sin(u * Math.PI) + Math.sin(u * 4 + t * 11) * 2 + d, lerp(lerp(k.wl[1], k.wr[1], t), lerp(k.l2[1], k.r2[1], t) + 12, u)];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.3 + rnd(i) * 0.4) / n;
    const from = 0.05 + rnd(i + 7) * 0.3;
    g.taper([at(t, from, 5), at(t, 0.55, 7), at(t, 1.04, 11)], dark(c, 0.62), 13, 0.42);
    g.taper([at(t, from, -3), at(t, 0.55, -4), at(t, 1.04, -6)], light(c, 0.32), 8, 0.32);
    fold(g, c, [at(t, from, 2), at(t, 0.6, 2), at(t, 1.03, 3)], 3);
  }
  if (k.seated) {
    const y = r.pelvis[1] + (r.pose.seat === 'ground' ? 4 : 0);
    g.taper([[k.l1[0] - 6, y], [r.pelvis[0], y + 9], [k.r1[0] + 6, y - 2]], light(c, 0.3), 12, 0.3);
    g.taper([[k.l1[0] - 6, y + 12], [r.pelvis[0], y + 21], [k.r1[0] + 6, y + 9]], dark(c, 0.62), 11, 0.42);
  }
  g.taper([[k.l2[0], k.l2[1] - 1], [lerp(k.l2[0], k.r2[0], 0.5), k.low + 7], [k.r2[0], k.r2[1] - 1]], dark(c, 0.6), 15, 0.4);
};
const openCloak = (g, r, c) => {
  const k = drape(r, 1.72, 26);
  for (const s of [-1, 1]) {
    const l = s < 0 ? r.legR : r.legL;
    const push = clamp((l.c[2] - (s < 0 ? r.legL : r.legR).c[2]) / 60, 0, 1);
    const [top, side, low] = s < 0 ? [k.hl, k.l1, k.l2] : [k.hr, k.r1, k.r2];
    const hip = r.m([s * 31, -26]);
    const px = r.pelvis[0];
    const inner = [r.m([s * 17, -146]), r.m([s * 27, -84]), hip, [lerp(hip[0], px + s * 38 + k.swing, 0.6) + s * push * 7, lerp(hip[1], low[1], 0.5)], [px + s * (40 + push * 11) + k.swing * 1.25, low[1] + 1 - push * 5]];
    const outer = [r.m([s * 40, -150]), r.m([s * 47, -84]), top, side, [low[0] + s, low[1] - 4]].map(([x, y]) => [x + s * 1.2, y]);
    const pt = (q, u) => {
      const v = u * (q.length - 1);
      const i = Math.min(q.length - 2, Math.floor(v));
      return [lerp(q[i][0], q[i + 1][0], v - i), lerp(q[i][1], q[i + 1][1], v - i)];
    };
    const on = (t, u) => {
      const [a, b] = [pt(outer, u), pt(inner, u)];
      return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + (u === 1 ? Math.sin(Math.PI * t) * 7 : 0)];
    };
    const path = curve([[...outer[0], 1], [...inner[0], 1], ...inner.slice(1, -1), inner.at(-1), on(0.72, 1), on(0.4, 1), outer.at(-1), ...outer.slice(1, -1).reverse()]);
    clothPart(g, path, c[0], () => {
      for (const t of [0.16, 0.42, 0.68]) {
        const q = [0.1, 0.35, 0.6, 0.8, 1.02].map((u) => on(t, Math.min(1, u)));
        const by = (d) => q.map(([x, y]) => [x + d, y]);
        g.taper(by(5), dark(c[0], 0.62), 9, 0.45);
        g.taper(by(-4), light(c[0], 0.36), 7, 0.36);
        fold(g, c[0], q, 2.8);
      }
      trim(g, [0, 0.25, 0.5, 0.75, 0.97].map((u) => on(0.86, u)), 5, dark(c[0], 0.35), c[2], 'vine');
    });
  }
};
const evenCape = (g, r, c) => {
  for (const s of [-1, 1]) {
    const a = s * shoulders(r, 0, s);
    const q = (list) => list.map(([x, y, k]) => [s * x, y, k]);
    const shape = q([[12, -205, 1], [27, -194], [a - 5, -178], [a + 4, -150], [a + 8, -106], [a - 2, -88], [a - 19, -84], [a - 27, -94], [a - 33, -114], [15, -140], [0, -156, 1]]);
    clothPart(g, curve(shape), c[0], () => {
      folds(g, c[0], [q([[20, -196], [a - 11, -160], [a - 2, -94]]), q([[15, -190], [a - 23, -152], [a - 15, -90]]), q([[9, -180], [16, -156], [a - 26, -108]])], 3.4);
      g.taper(q([[2, -152], [17, -136], [a - 30, -108], [a - 24, -92]]), dark(c[1], 0.1), 5, 0.95);
      trim(g, q([[a + 9, -112], [a - 1, -95], [a - 14, -91], [a - 27, -97]]), 5, dark(c[0], 0.35), c[2], 'vine');
    });
  }
  clothPart(g, curve([[-23, -210], [-10, -196], [0, -188], [10, -196], [23, -210], [34, -194], [24, -174], [0, -158], [-24, -174], [-34, -194]]), c[0], () => folds(g, c[0], [p('-28,-202 -14,-184 -2,-175'), p('28,-202 15,-184 3,-174'), p('-22,-206 -6,-190 0,-185'), p('26,-192 14,-174 2,-166')], 3));
  brooch(g, 0, -154, 13, c[2]);
  for (const d of [-1, 1]) rope(g, [[d * 3, -143], [d * 5, -132], [d * 5 - 1, -120]], 1.9, '#8a7a5c');
};
export default {
  label: 'Travelling cloak with ring brooch',
  colors: [['#25272e', '#3a3d48', '#c08a40'], ['#1d2a30', '#2f4650', '#b4bcc8'], ['#33202a', '#5a2434', '#d5a044'], ['#3a4634', '#55644a', '#c08a40'], ['#54402e', '#7a5c40', '#b4bcc8'], ['#6a2028', '#3a1418', '#d5a044'], ['#4a5a78', '#2c3850', '#b4bcc8'], ['#2c2b33', '#9a4028', '#d09a48']],
  behind(g, r, c) {
    const k = drape(r, 1.72, 26);
    clothPart(g, cloakPath(r, k), dark(c[1], 0.3), () => cloakFolds(g, r, k, dark(c[1], 0.3), 7));
  },
  front(g, r, c) {
    if (r.pose.straight > 0.5 && !r.pose.seat) return openCloak(g, r, c);
    const k = drape(r, 1.72, 26);
    const L = r.legR.limb;
    const { b } = r;
    const e = edges(r);
    const wind = r.pose.wind ?? 0;
    const top = [r.m([e.L(-150) - 3, -156]), r.m([e.L(-150) + 13, -150])];
    const waist = r.m([-12, -66]);
    let outer, inner, hemline;
    if (r.pose.seat) {
      const [kx, ky] = L.b;
      const ground = r.pose.seat === 'ground';
      const w = b.knee;
      const y = ground ? Math.min(ky + w + 16, 2) : ky + 58;
      const hip = r.m([e.L(-16) - 10, -20]);
      inner = [waist, [lerp(waist[0], kx, 0.6) + 4, Math.min(waist[1], ky) * 0.35 + ky * 0.65 - w - 8], [kx + w + 3, ky - w * 0.5], [kx + w + 6, y - 6]];
      outer = [r.m([e.L(-60) - 6, -62]), hip, [lerp(hip[0], kx - w, 0.35) - 6, lerp(hip[1], y, 0.55)], [Math.min(kx - w - 10, hip[0] + 16), y + 2]];
      hemline = 5;
    } else {
      const hip = L.off(0.3, -b.thigh * 0.5);
      const knee = L.off(1, -b.knee * 0.55);
      const x = lerp(L.off(1.6, -b.calf * 0.6)[0], k.l2[0] + 56, 0.4 + Math.min(0.4, Math.abs(wind) * 0.5));
      const y = Math.min(k.l2[1] - 4, L.c[1] + 26);
      inner = [waist, hip, [lerp(knee[0], x, 0.25), knee[1]], [x, y - 2]];
      outer = [k.hl, k.l1, [k.l2[0] + 1, k.l2[1] - 5]].map(([a2, b2]) => [a2 - 1.5, b2]);
      hemline = 8;
    }
    const [lo, li] = [outer.at(-1), inner.at(-1)];
    const low = [0.25, 0.5, 0.75].map((t, i) => [lerp(li[0], lo[0], t), lerp(li[1], lo[1], t) + hemline * Math.sin(Math.PI * t) + (i % 2 ? 3 : -2)]);
    const path = curve([[...top[0], 1], [...top[1], 1], ...inner.slice(0, -1), [...li, 1], ...low, [...lo, 1], ...outer.slice(0, -1).reverse()]);
    clothPart(g, path, c[0], () => {
      const pt = (q, u) => {
        const s = u * (q.length - 1);
        const i = Math.min(q.length - 2, Math.floor(s));
        return [lerp(q[i][0], q[i + 1][0], s - i), lerp(q[i][1], q[i + 1][1], s - i)];
      };
      const [A, B] = [[top[0], ...outer], [top[1], ...inner]];
      const on = (t, u) => {
        const [x, y] = [pt(A, u), pt(B, u)];
        return [lerp(x[0], y[0], t), lerp(x[1], y[1], t)];
      };
      for (const t of [0.2, 0.46, 0.72]) {
        const q = [0.08, 0.35, 0.65, 1].map((u) => on(t, u));
        g.taper(q.map(([x, y]) => [x + 5, y]), dark(c[0], 0.62), 10, 0.45);
        g.taper(q.map(([x, y]) => [x - 3, y]), light(c[0], 0.34), 7, 0.34);
        fold(g, c[0], q, 2.8);
      }
      trim(g, [0.02, 0.3, 0.5, 0.75, 0.98].map((u) => on(0.93, u)), 4.6, dark(c[0], 0.35), c[2], 'vine');
    });
  },
  back(g, r, c) {
    const k = drape(r, 1.74, 30);
    clothPart(g, cloakPath(r, k), c[0], () => {
      cloakFolds(g, r, k, c[0], 7);
      trim(g, hem(k).map(([x, y]) => [x, y - 12]), 6, dark(c[0], 0.35), c[2], 'vine');
    });
    r.inTorso(() => {
      const [a, b] = [shoulders(r, 0, -1), shoulders(r, 0, 1)];
      clothPart(g, curve([[-16, -200], [0, -196], [16, -200], [b - 12, -184], [b, -160], [b + 6, -112, 1], [0, -96], [a - 6, -112, 1], [a, -160], [a + 12, -184]]), c[0], () => {
        for (const x of [-0.8, -0.45, -0.1, 0.3, 0.68]) fold(g, c[0], [[x * 26, -186], [x * 46, -150], [x * 56, -104]], 3.2);
        stitch(g, [[a - 8, -118], [0, -102], [b + 8, -118]], c[2], 1.2);
      });
      clothPart(g, curve([[-27, -208], [0, -200], [27, -208], [35, -186], [24, -152], [2, -132], [-20, -150], [-35, -184]]), c[0], () => {
        folds(g, c[0], [p('-28,-196 -12,-166 2,-142'), p('28,-196 14,-166 2,-146'), p('-16,-198 -2,-172 4,-150')], 3.4);
        g.taper(p('-26,-204 0,-190 26,-204'), dark(c[1], 0.5), 9, 0.9);
      });
    });
  },
  over(g, r, c) {
    if (r.pose.straight > 0.5) return evenCape(g, r, c);
    const [a, b] = [shoulders(r, 0, -1), shoulders(r, 0, 1)];
    const m = mid(r, -150);
    const far = curve([[14, -204, 1], [27, -192], [b - 5, -176], [b + 3, -150], [b + 6, -104], [b - 10, -92, 1], [b - 19, -118], [m + 14, -142], [m + 6, -156, 1]]);
    const near = curve([[-14, -205, 1], [-28, -194], [a + 5, -178], [a - 4, -150], [a - 8, -100], [a + 6, -84], [a + 24, -84, 1], [a + 33, -112], [m - 14, -138], [m + 4, -154, 1], [2, -178]]);
    const lining = (q) => g.taper(q, dark(c[1], 0.1), 5, 0.95);
    clothPart(g, far, c[0], () => {
      folds(g, c[0], [[[20, -194], [b - 12, -160], [b - 6, -100]], [[16, -186], [m + 20, -156], [b - 14, -110]], [[12, -172], [m + 18, -148]]], 3);
      lining([[m + 6, -152], [m + 18, -136], [b - 16, -100]]);
    });
    clothPart(g, near, c[0], () => {
      folds(g, c[0], [[[-20, -196], [a + 12, -160], [a + 2, -92]], [[-14, -192], [a + 24, -152], [a + 14, -88]], [[-8, -182], [-14, -156], [a + 26, -106]], [[-2, -172], [-4, -156], [m - 20, -138]]], 3.4);
      lining([[m, -150], [m - 16, -134], [a + 28, -96]]);
      stitch(g, [[a - 9, -106], [a + 6, -90], [a + 26, -90]], c[2], 1.2);
    });
    clothPart(g, curve([[-22, -210], [-8, -196], [6, -184], [20, -198], [23, -210], [34, -196], [26, -176], [m, -158], [-14, -170], [-33, -192]]), c[0], () => folds(g, c[0], [p('-28,-200 -10,-182 6,-172'), p('28,-202 18,-184 8,-174'), p('-20,-206 -4,-188 6,-180')], 3));
    brooch(g, m - 1, -154, 13, c[2]);
    for (const d of [-1, 1]) rope(g, [[m - 2 + d * 3, -143], [m + d * 5, -132], [m - 2 + d * 6, -120]], 1.9, '#8a7a5c');
  },
};
