"""  hair.py : every hairdo is a pile of clay locks on a cap. Locks are measured on the head (see head() in body.py).  """
from body import *
C, R = V(0, 0.142, -0.006), V(0.0965, 0.096, 0.1015)       # the skull
def on(az, el, out=1.0): out = out + 0.065 * float(ss(0.5, 1.25, el)); return C + R * V(math.sin(az) * math.cos(el), math.sin(el), math.cos(az) * math.cos(el)) * out      # az: 0 is the face, pi the back. el: pi/2 is the very top
def lock(pts, rs, k=0.006, flat=None):      # a lock that follows a smooth curve through the points
    P = np.array(pts, float); n = len(P); T = np.linspace(0, n - 1, (n - 1) * 5 + 1); E = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); r = np.interp(T, np.linspace(0, n - 1, len(rs)), rs); Q = []
    for t in T: i = min(int(t), n - 2); u = t - i; a, b, c, d = E[i:i + 4]; Q.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return [Cone(Q[i], Q[i + 1], r[i], r[i + 1], "head", k if i == 0 else 0.002) for i in range(len(Q) - 1)]
def cap(front, back, thick=0.009, side=0.0, part=None, wave=0.0025, k=0.012):      # hair close to the head. front, back: how low it comes (the angle el)
    def f(P):
        X = (P - C.astype(f32)) / R.astype(f32); rr = np.sqrt((X ** 2).sum(-1)) + 1e-6; az = np.arctan2(X[..., 0], X[..., 2]); el = np.arcsin(np.clip(X[..., 1] / rr, -1, 1)); t = ss(0.75, 1.9, np.abs(az)); line = front + (back - front) * t + side * np.exp(-((np.abs(az) - 1.15) / 0.3) ** 2)
        d = (rr - 1) * 0.0965 - thick - 0.0135 * ss(0.5, 1.35, el) * (thick > 0.006) - wave * np.sin(az * 17 + el * 5) * np.sin(az * 7 - el * 9 + 1)
        if part is not None: d = d + 0.005 * np.exp(-((P[..., 0] - part) / 0.0035) ** 2) * ss(-0.2, 0.3, P[..., 1] - C[1] + 0.05) * ss(1.9, 1.3, np.abs(az))
        edge = (line - el) * 0.095 + 0.002 * np.sin(az * 23); return smax(smax(d, edge, 0.012), -(rr - 0.9) * 0.0965, 0.004)
    return Fn(f, (C - R * 1.3, C + R * 1.3), "head", k)
RND = np.random.default_rng(7)
def swept(rows, r, lift, length, lean=0.0, k=0.006, mess=0.1, tip=0.003):      # rows of locks that lie along the head, like combed hair
    S = []
    for el, n, a0, a1 in rows:
        for i in range(n):
            az = a0 + (a1 - a0) * (i + 0.5 * (RND.random() - 0.5) * mess * 8) / max(1, n - 1); j = lambda q: (RND.random() - 0.5) * mess * q
            S += lock([on(az, el, 1.0), on(az + lean * 0.5 + j(1), el - length * 0.5, 1.03 + lift), on(az + lean + j(1.6), el - length, 1.02 + lift * 0.5 + j(0.4))], (r * 0.8, r, tip), k)
    return S
pi = math.pi
def fringe(n=7, low=0.35, sweep=0.35, r=0.0135, a=0.8, top=1.15, lift=0.09):
    S = []
    for i in range(n): az = -a + 2 * a * i / (n - 1); S += lock([on(az * 0.6 - sweep * 0.5, top, 1.0), on(az * 0.9, (top + low) / 2 + 0.1, 1.03 + (lift + 0.03) * math.cos(az * 1.35)), on(az + sweep * 0.5, low + 0.05 * math.sin(i * 2.3), 1.035 + lift * 0.4)], (r * 0.9, r, 0.003))
    return S
def hang(y1, n, a0, a1, r=0.017, out=1.1, curl=0.0, tip=0.004, el=0.55, k=0.007):      # locks that hang down
    S = []
    for i in range(n):
        az = a0 + (a1 - a0) * i / (n - 1); p = on(az, el, 1.02); q = on(az, 0.0, out); w = V(math.sin(az), 0, math.cos(az)); e = V(q[0] * 1.02, y1 + 0.008 * math.sin(i * 2.1), q[2] * 0.97); m = (q + e) / 2
        pts = [p, q, m + w * 0.003 + V(math.cos(az), 0, -math.sin(az)) * curl, e - w * 0.008 - V(math.cos(az), 0, -math.sin(az)) * curl * 0.8]; S += lock(pts, (r * 0.8, r, r * 0.95, tip), k)
    return S
def balls(n, r, size, keep): 
    S = []
    for i in range(n):
        y = 1 - 2 * (i + 0.5) / n; q = math.sqrt(1 - y * y); a = i * 2.39996; d = V(math.sin(a) * q, y, math.cos(a) * q)
        if keep(d): S.append(Egg(C + R * d * r, size * (0.9 + 0.25 * RND.random()), "head", 0.004))
    return S
def tie(c, r, t=0.0035): return [Cone(V(*c) + V(-0.001, 0, 0), V(*c) + V(0.001, 0, 0), r, r, "head", 0.002)]
def braid(c, step, n, r, side=V(1, 0, 0)):
    S = []
    for i in range(n): s = r * (1 - 0.35 * i / n); o = V(*c) + V(*step) * i; g = 1 if i % 2 else -1; S += [Egg(o + side * g * s * 0.42, (s * 0.8, s * 1.05, s * 0.8), "head", 0.003, turn=rot("z", g * 0.55) if abs(side[0]) > 0.5 else rot("x", g * 0.55))]
    o = V(*c) + V(*step) * n; return S + [Egg(o, r * 0.45, "head", 0.002)] + lock([o, o + V(*step) * 1.4], (r * 0.45, r * 0.6, 0.002))
STY = {
  "buzz": lambda: [cap(0.5, -0.35, 0.0035, -0.28, wave=0.0005)],
  "short": lambda: [cap(0.62, -0.4, 0.008, -0.35)] + swept([(1.35, 10, 0.9, 5.4), (0.9, 15, 1.1, 5.2)], 0.0125, 0.07, 0.55, 0.2) + swept([(0.3, 16, 1.25, 5.03)], 0.011, 0.02, 0.42, 0.15) + fringe(8, 0.52, 0.5, 0.0145, 0.75, 1.3, 0.13),
  "spiky": lambda: [cap(0.6, -0.4, 0.007, -0.35)] + [q for i in range(44) for q in (lambda y, a: (lambda d: lock([C + R * d * 0.98, C + R * d * 1.13 + V(0, 0.006, 0.002), C + R * d * (1.3 + 0.08 * math.sin(i * 5.1)) + V(0, 0.022, 0.006)], (0.0165, 0.0125, 0.0008), 0.007))(V(math.sin(a) * math.sqrt(1 - y * y), y, math.cos(a) * math.sqrt(1 - y * y))))(1 - 1.02 * (i + 0.5) / 44, i * 2.39996) if (1 - 1.02 * (i + 0.5) / 44) > 0.45 or math.cos(i * 2.39996) < 0.2],
  "curly": lambda: [cap(0.5, -0.4, 0.008, -0.25)] + balls(190, 1.11, 0.0165, lambda d: d[1] > -0.45 and not (d[2] > 0.3 and d[1] < 0.5)) + balls(90, 1.2, 0.0145, lambda d: d[1] > 0.0 and not (d[2] > 0.3 and d[1] < 0.62)),
  "bob": lambda: [cap(0.5, -0.35, 0.009, -0.2)] + swept([(1.35, 8, 0.6, 5.7), (0.95, 12, 0.95, 5.3)], 0.0155, 0.06, 0.55) + hang(0.062, 15, 1.12, 2 * pi - 1.12, 0.018, 1.14, tip=0.0095) + fringe(9, 0.3, 0.12, 0.0135, 0.85),
  "long": lambda: [cap(0.5, -0.35, 0.009, -0.2, 0.012)] + swept([(1.35, 8, 0.6, 5.7), (0.95, 12, 0.95, 5.3)], 0.0155, 0.05, 0.55) + hang(-0.07, 17, 1.25, 2 * pi - 1.25, 0.0178, 1.1, 0.004, 0.007) + hang(-0.045, 12, 1.6, 2 * pi - 1.6, 0.017, 1.02, -0.004, 0.006) + fringe(6, 0.42, 0.7, 0.0145, 0.8, 1.25, 0.1),
  "ponytail": lambda: [cap(0.52, -0.38, 0.009, -0.3)] + swept([(0.62, 9, -1.1, 1.1)], 0.0125, 0.03, -0.55) + swept([(0.3, 11, 1.2, 5.1)], 0.0125, 0.03, -0.3) + [Egg((0, 0.175, -0.108), (0.014, 0.014, 0.012), "head", 0.004)] + [q for x, z, l in ((-0.013, 0, 0), (0.013, 0, 0.008), (0, -0.011, 0.014), (0, 0.01, 0.003)) for q in lock([(x * 0.5, 0.177, -0.112), (x * 1.2, 0.182, -0.142 + z), (x * 1.5, 0.12, -0.163 + z), (x * 1.3, 0.045 - l, -0.147 + z * 0.5), (x * 0.5, 0.01 - l, -0.135)], (0.0125, 0.0185, 0.0195, 0.0145, 0.0015), 0.005)] + fringe(5, 0.42, 0.6, 0.0125, 0.62, 1.15, 0.07),
  "pigtails": lambda: [cap(0.5, -0.38, 0.009, -0.25, 0.0)] + [q for g in (1, -1) for q in [Egg((g * 0.102, 0.15, -0.028), (0.012, 0.0145, 0.0145), "head", 0.004)] + [w for x, z, l in ((0.004, 0.012, 0), (0.0, -0.013, 0.01), (0.013, 0, 0.005)) for w in lock([(g * 0.106, 0.15, -0.028), (g * (0.128 + x), 0.155, -0.03 + z), (g * (0.143 + x), 0.1, -0.03 + z * 1.2), (g * (0.137 + x), 0.045 - l, -0.022 + z), (g * 0.128, 0.018 - l, -0.016)], (0.011, 0.0165, 0.0175, 0.013, 0.0015), 0.005)]] + fringe(8, 0.36, 0.1, 0.0125, 0.75),
  "braid": lambda: [cap(0.52, -0.38, 0.009, -0.3)] + swept([(0.62, 9, -1.1, 1.1)], 0.0125, 0.03, -0.5) + swept([(0.3, 11, 1.2, 5.1)], 0.0125, 0.03, -0.25) + braid((0, 0.1, -0.113), (0, -0.0215, -0.0012), 9, 0.0225) + fringe(5, 0.42, 0.6, 0.0125, 0.62, 1.15, 0.07),
  "bun": lambda: [cap(0.52, -0.38, 0.008, -0.3)] + swept([(0.7, 14, -1.3, 4.9)], 0.0125, 0.03, -0.5) + [Egg((0, 0.245, -0.045), (0.041, 0.034, 0.041), "head", 0.006)] + [q for i in range(7) for q in lock([V(0, 0.245, -0.045) + V(math.cos(i * 0.9) * 0.04, -0.017, math.sin(i * 0.9) * 0.04), V(0, 0.245, -0.045) + V(math.cos(i * 0.9 + 0.8) * 0.0385, 0.008, math.sin(i * 0.9 + 0.8) * 0.0385), V(0, 0.245, -0.045) + V(math.cos(i * 0.9 + 1.9) * 0.019, 0.031, math.sin(i * 0.9 + 1.9) * 0.019)], (0.0095, 0.0125, 0.006), 0.003)],
  "puffs": lambda: [cap(0.5, -0.38, 0.0055, -0.25, 0.0, 0.0012)] + [Egg(V(g * 0.083, 0.226, -0.016) + d * 0.033, 0.0145, "head", 0.0045) for g in (1, -1) for i in range(46) for d in [(lambda y, a: V(math.sin(a) * math.sqrt(1 - y * y), y, math.cos(a) * math.sqrt(1 - y * y)))(1 - 2 * (i + 0.5) / 46, i * 2.39996)]] + [Egg((g * 0.083, 0.226, -0.016), 0.034, "head", 0.006) for g in (1, -1)],
  "wild": lambda: [cap(0.5, -0.45, 0.009, -0.3)] + [q for i in range(60) for q in (lambda y, a: (lambda d, o: lock([C + R * d * 0.98, C + R * d * 1.17 + o * 0.8, C + R * d * 1.36 + o * 1.7], (0.0175, 0.0135, 0.001), 0.007))(V(math.sin(a) * math.sqrt(max(0, 1 - y * y)), y, math.cos(a) * math.sqrt(max(0, 1 - y * y))), V(0.012 * math.sin(i * 7.7), 0.012 * math.sin(i * 3.1) - 0.004, 0.012 * math.cos(i * 5.3))))(1 - 1.45 * (i + 0.5) / 60, i * 2.39996) if (1 - 1.45 * (i + 0.5) / 60) > 0.4 or math.cos(i * 2.39996) < 0.25],
  "shaggy": lambda: [cap(0.5, -0.4, 0.009, -0.25)] + swept([(1.4, 9, 0.5, 5.8), (1.0, 13, 0.9, 5.4), (0.5, 15, 1.1, 5.2), (0.05, 14, 1.3, 5.0)], 0.0155, 0.11, 0.62, 0.1, mess=0.28) + fringe(9, 0.24, 0.25, 0.014, 0.9, 1.2, 0.14),
  "topknot": lambda: [cap(0.52, -0.38, 0.008, -0.3)] + swept([(0.7, 14, -1.3, 4.9)], 0.0125, 0.03, -0.5) + [Egg((0, 0.243, -0.02), (0.015, 0.014, 0.015), "head", 0.005)] + [q for i in range(9) for q in lock([(0, 0.245, -0.02), (0.016 * math.cos(i * 0.7), 0.272, -0.02 + 0.016 * math.sin(i * 0.7)), (0.05 * math.cos(i * 0.7), 0.29 + 0.01 * (i % 3), -0.02 + 0.05 * math.sin(i * 0.7))], (0.011, 0.0125, 0.0015), 0.004)],
}
def hair(style):
    S = STY[style]()
    for s in S:
        if isinstance(s, Cone): s.__init__(s.a * HK + HEADC, s.b * HK + HEADC, s.r1 * HK, s.r2 * HK, "head", s.k * HK, s.op)
        elif isinstance(s, Egg): s.__init__(s.c * HK + HEADC, s.r * HK, "head", s.k * HK, s.op, s.m)
        else: f = s.f; s.f = lambda P, f=f: f((P - HEADC.astype(f32)) / HK) * HK; s.box = (s.box[0] * HK + HEADC, s.box[1] * HK + HEADC)
    return S
