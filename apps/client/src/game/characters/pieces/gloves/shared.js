export const tubeOn = (g, a, c, t0, t1, w0, w1, inside, end = 0.3) => g.paint(a.limb.tube(t0, t1, [[t0, w0], [t1, w1]], end, 0.2), c, { shade: [5, 2], inside });
