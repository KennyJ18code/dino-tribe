"""  furs.py : cave clothes! Shaggy fur with ragged edges, like somebody cut it with a sharp rock.  """
from clothes import *
def zig(a, n, size): q = (a * n / 6.28318) % 1.0; return np.abs(q - 0.5) * 2 * size      # 0 up to size and back, n times around
def shag(P, n=15):      # clumps of fur, running down
    a = np.arctan2(P[..., 0], P[..., 2]); y = P[..., 1]; r = np.floor(y * 26); k = a * n / 3.14159 + np.sin(r * 12.9) * 3 + 0.5 * np.sin(y * 31); t = (y * 26) % 1.0
    return (np.abs(np.sin(k * 1.5708)) ** 0.8) * (0.35 + 0.65 * (1 - t)) - 0.35
def around(P): return np.arctan2(P[..., 0], P[..., 2])
def furtop(base, kind):
    def off(P): return 0.0095 + 0.0052 * shag(P) + 0.0015 * wavy(P, 30)
    def region(P):
        a, c, _ = arm_len(P); y = P[..., 1]; an = around(P); ax = np.abs(P[..., 0]); arm = mn(a - (0.032 if kind == "robe" else 0.006) - zig(P[..., 2] * 24, 4, 0.006), c + 0.062); r = mx(0.738 - y, arm)
        if kind == "one": return mx(mx(r, (y - 0.928 - P[..., 0] * 0.35 - np.maximum(0, P[..., 0] - 0.02) * 1.2 - zig(an, 12, 0.011)) * 0.7), y - 1.02)      # only one shoulder
        hole = Egg((0, 1.05, 0.004), (0.072, 0.075, 0.064), "", 0).d(P); r = mx(r, -hole)
        if kind == "vest": r = mx(r, np.where(P[..., 2] > 0, -(ax - (y - 0.868) * 0.42 - zig(y * 30, 6, 0.006)) * 0.9, -1))      # open in front
        return r
    return suit(base, off, region, 0.0045)
def furskirt(base, hem, flare, top=0.782):
    def f(P):
        y = P[..., 1]; z = P[..., 2] + 0.004; a = np.arctan2(P[..., 0], z); t = np.clip((top - y) / (top - 0.44), 0, 1.4); R0 = 0.111 + flare * t ** 0.85 + 0.005 * np.sin(a * 5 + 1) * t; o = np.hypot(P[..., 0], z * (1.22 - 0.1 * np.minimum(t, 1))) - R0 - 0.0055 * shag(P, 17)
        edge = hem + zig(a, 11, 0.045) + 0.012 * np.sin(a * 3 + 1) - y; return mx(mx(mx(o, -(o + 0.011)), edge * 0.6), y - top)
    g = base.copy(); g.v[:] = 0.06; g.mix([Fn(f, ((-0.24, hem - 0.03, -0.22), (0.24, top + 0.01, 0.22)), "hips", 0.001)]); g.mix([Fn(lambda P: mx(np.hypot(P[..., 0], (P[..., 2] + 0.004) * 1.22) - 0.1135, np.abs(P[..., 1] - top + 0.02) - 0.02), ((-0.13, top - 0.05, -0.12), (0.13, top + 0.01, 0.12)), "hips", 0.004)]); return g
def furshorts(base, low):
    def off(P): return 0.0125 + 0.0045 * shag(P + V(0.3, 0, 0).astype(f32), 15) + 0.012 * ss(0.58, low, P[..., 1])
    def region(P): y = P[..., 1]; ax = np.abs(P[..., 0]); la = np.arctan2(ax - LX, P[..., 2]); return mx(mx(mx(y - 0.775, (low + zig(la, 7, 0.035) - y) * 0.7), ax - 0.155), mn(0.555 - y, 0.0035 - ax))
    return suit(base, off, region, 0.0045)
def furboots(base):
    S = []
    for n, g in (("L", 1), ("R", -1)):
        x = g * LX; b = "foot" + n; q = "shin" + n
        S += [Cone((x, 0.15, 0), (x, 0.06, -0.002), 0.043, 0.042, q, 0.01), Egg((x, 0.034, -0.01), (0.041, 0.037, 0.045), b, 0.02), Cone((x, 0.065, 0.0), (x + g * 0.002, 0.03, 0.06), 0.041, 0.029, b, 0.02), Egg((x + g * 0.002, 0.024, 0.075), (0.039, 0.025, 0.037), b, 0.016)]
        for row, (y, N, r) in enumerate(((0.185, 13, 0.0455), (0.155, 13, 0.0465), (0.122, 12, 0.0445))):
            for i in range(N): a = (i + row * 0.5) / N * 2 * math.pi; d = V(math.sin(a), 0, math.cos(a)); S += [Cone(V(x, y, 0) + d * r * 0.9, V(x, y - 0.02, 0) + d * r * 1.12, 0.0125, 0.0115, q, 0.006), Cone(V(x, y - 0.02, 0) + d * r * 1.12, V(x, y - 0.046, 0) + d * r * 1.13, 0.0115, 0.002, q, 0.003)]
        S.append(Cone((x, 0.25, 0), (x, 0.165, 0), 0.0395, 0.038, q, 0.004, "cut"))
    S.append(Fn(lambda P: P[..., 1] + 0 * P[..., 0], ((-0.2, -0.05, -0.1), (0.2, 0.004, 0.2)), "footL", 0.002, "cut")); g = base.copy(); g.v[:] = 0.06; return g.mix(S), S
def wraps(base):      # strips of hide wound around the shins
    S = []
    for n, g in (("L", 1), ("R", -1)):
        for w in (1, -1):
            q = [V(g * LX + w * math.sin(t) * (0.0335 + 0.00035 * t), 0.055 + 0.0047 * t, math.cos(t) * (0.0335 + 0.00035 * t) * 1.04 - 0.003) for t in np.arange(0, 25.2, 0.45)]
            S += [Cone(q[i], q[i + 1], 0.0052, 0.0052, "shin" + n, 0.001) for i in range(len(q) - 1)]
    g = base.copy(); g.v[:] = 0.06; return g.mix(S), S
