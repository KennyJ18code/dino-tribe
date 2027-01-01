"""  clothes.py : clothes are the body's shape, a little bigger, cut off where you want the edge, with folds  """
from body import *
def arm_len(P):      # how far down the arm (0 shoulder, 0.2 elbow) and which arm. Only for spots outside the chest
    g = np.where(P[..., 0] > 0, 1, -1).astype(f32); x = P[..., 0] * g - SX; y = P[..., 1] - SY; c, s = f32(math.cos(ARM)), f32(math.sin(ARM)); return x * s - y * c, x * c + y * s, P[..., 2]
def wavy(P, f, seed=0.0):      # soft lumps
    return np.sin(P[..., 0] * f * 1.3 + seed + 2 * np.sin(P[..., 1] * f * 0.37 + seed)) * np.sin(P[..., 1] * f + seed * 2 + 1.5 * np.sin(P[..., 2] * f * 0.6)) * np.sin(P[..., 2] * f * 1.1 + seed * 3 + np.sin(P[..., 0] * f * 0.5))
def fold(x): return (np.abs(np.sin(x)) ** 0.7 - 0.6)
def suit(base, off, region, k=0.006):      # the body's shape, puffed up by off, only where region is below 0
    g = base.copy(); P = g.spots((slice(None),) * 3); g.v = smax(base.v - off(P).astype(f32), region(P).astype(f32), k); return g
def sheet(base, off, region, thick=0.0045, k=0.003):      # the same, but hollow, like real cloth
    g = suit(base, off, region, k); return g
def shirt(base):
    def off(P):
        a, c, _ = arm_len(P); slv = ss(0.0, 0.05, a) * ss(-0.085, -0.055, c); y = P[..., 1]
        f = 0.0062 + slv * (0.004 + 0.006 * ss(0.03, 0.115, a)) + 0.0022 * wavy(P, 42) + 0.0018 * ss(0.84, 0.77, y) * fold(y * 150 + 3 * np.sin(P[..., 0] * 22 + P[..., 2] * 9)) + slv * 0.0016 * fold(a * 95 + P[..., 2] * 40)
        pit = np.exp(-(((np.abs(P[..., 0]) - 0.1) / 0.035) ** 2 + ((y - 0.9) / 0.05) ** 2)); return f + pit * 0.0026 * fold((np.abs(P[..., 0]) * 0.7 + y) * 120)
    def region(P):
        a, c, _ = arm_len(P); y = P[..., 1]; r = mx(0.735 - y, mn(a - 0.122, c + 0.062)); hole = Egg((0, 1.045, 0.012), (0.061, 0.062, 0.064), "", 0).d(P); return mx(r, -hole)
    g = suit(base, off, region, 0.004)
    def ring(P): t = (P[..., 2] - 0.004) / 0.05; yc = 0.9995 - 0.0125 * t; r = np.hypot(P[..., 0] / 1.02, (P[..., 2] - 0.0)); return np.hypot(r - 0.0535, (P[..., 1] - yc) * 0.8) - 0.0068
    g.mix([Fn(ring, ((-0.08, 0.96, -0.08), (0.08, 1.04, 0.08)), "chest", 0.004)]); return g
def leg_x(P): return np.abs(P[..., 0]) - LX
def pants(base, low=0.085, wide=0.0, top=0.772):
    def off(P):
        y = P[..., 1]; ang = np.arctan2(leg_x(P), P[..., 2]); leg = ss(0.56, 0.5, y); f = 0.0095 + leg * (0.003 + wide * ss(0.5, low, y)) + ss(0.3, 0.16, y) * 0.009 * (wide < 0.01)
        f = f + 0.0022 * wavy(P, 34, 1.0) + 0.0028 * np.exp(-((y - 0.315) / 0.045) ** 2) * fold(y * 105 + 1.2 * np.sin(ang * 2)) + 0.003 * ss(0.24, 0.13, y) * fold(y * 120 + np.sin(ang * 2 + 1)) + 0.0022 * np.exp(-((y - 0.575) / 0.04) ** 2) * fold((y + np.abs(P[..., 0]) * 0.9) * 110)
        return f + 0.003 * (np.abs(y - (top - 0.013)) < 0.012) + 0.0015 * (np.abs(y - low - 0.008) < 0.008)
    def region(P): y = P[..., 1]; ax = np.abs(P[..., 0]); return mx(mx(mx(y - top, low - y), ax - 0.155), mn(0.555 - y, 0.003 - ax))
    g = suit(base, off, region, 0.004); 
    return g
def bib(base):
    def strap_x(P): y = P[..., 1]; back = P[..., 2] < 0; return np.where(back, 0.022 + 0.036 * ss(0.80, 0.985, y) + 0.012 * ss(0.93, 1.0, y), 0.056 + 0.016 * ss(0.93, 1.0, y))
    def off(P):
        y = P[..., 1]; ax = np.abs(P[..., 0]); f = 0.0138 + 0.001 * wavy(P, 34) + 0.0035 * ss(0.8, 0.775, y); pk = mx(mx(ax - 0.037, np.abs(y - 0.872) - 0.027), -P[..., 2] * 0 - 0.5); f = f + 0.0032 * ss(0.002, -0.001, pk) * (P[..., 2] > 0.02)
        edge = np.minimum(np.abs(ax - 0.066), np.abs(y - 0.938)); return f + 0.0012 * (edge < 0.005) * (P[..., 2] > 0)
    def region(P):
        y = P[..., 1]; ax = np.abs(P[..., 0]); z = P[..., 2]; waist = mx(mx(y - 0.795, 0.748 - y), ax - 0.15); fr = mx(mx(ax - 0.07 + 0.02 * ss(0.8, 0.94, y), y - 0.944), mx(0.755 - y, -z + 0.01)); bk = mx(mx(ax - 0.085 + 0.055 * ss(0.79, 0.86, y), y - 0.87), mx(0.755 - y, z + 0.01))
        st = mx(np.abs(ax - strap_x(P)) - 0.0115, 0.83 - y); return mn(mn(waist, mn(fr, bk)), st)
    return suit(base, off, region, 0.0035)
def skirt(base, hem=0.44, top=0.775):
    def d(P):
        y = P[..., 1]; z = P[..., 2] + 0.004; a = np.arctan2(P[..., 0], z); t = np.clip((top - y) / (top - hem), 0, 1); R0 = 0.109 + 0.072 * t ** 0.85; pl = (np.abs(np.sin(a * 8 + 0.3 * np.sin(a * 3))) ** 0.8 - 0.6) * 0.011 * ss(0.03, 0.5, t) * (0.6 + 0.4 * t)
        r = np.hypot(P[..., 0], z * (1.22 - 0.1 * t)); return (r - R0 - pl) * 0.9
    def all_(P): y = P[..., 1]; o = d(P); inner = mx(o + 0.0065, y - top + 0.05); hem_y = hem + 0.003 * np.sin(np.arctan2(P[..., 0], P[..., 2]) * 8); return mx(mx(o, -inner), mx(hem_y - y, y - top))
    g = base.copy(); g.v[:] = 0.06; g.mix([Fn(all_, ((-0.22, hem - 0.02, -0.2), (0.22, top + 0.01, 0.2)), "hips", 0.001)]); g.mix([Fn(lambda P: mx(np.hypot(P[..., 0], (P[..., 2] + 0.004) * 1.22) - 0.1135, np.abs(P[..., 1] - top + 0.012) - 0.0125), ((-0.13, top - 0.03, -0.12), (0.13, top + 0.01, 0.12)), "hips", 0.003)]); return g
def boots(base):
    S = []
    for n, g in (("L", 1), ("R", -1)):
        x = g * LX; b = "foot" + n; q = "shin" + n
        S += [Cone((x, 0.175, 0), (x, 0.075, -0.002), 0.0495, 0.0455, q, 0.01), Egg((x, 0.042, -0.01), (0.044, 0.045, 0.048), b, 0.02), Cone((x, 0.075, 0.0), (x + g * 0.002, 0.036, 0.062), 0.044, 0.0335, b, 0.02), Egg((x + g * 0.002, 0.031, 0.08), (0.0415, 0.031, 0.043), b, 0.016)]
        S.append(Fn(lambda P, x=x: np.hypot(np.hypot(P[..., 0] - x, P[..., 2]) - 0.0475, P[..., 1] - 0.184) - 0.0058, ((x - 0.06, 0.17, -0.06), (x + 0.06, 0.2, 0.06)), q, 0.004))
        S.append(Cone((x, 0.24, 0), (x, 0.165, 0), 0.0445, 0.043, q, 0.004, "cut"))
        S.append(Fn(lambda P, x=x, g=g: mx(mx(np.hypot(P[..., 0] - x - g * 0.0015, mx(np.abs(P[..., 2] - 0.033) - 0.05, 0)) - 0.0465, -P[..., 1]), P[..., 1] - 0.0145), ((x - 0.06, -0.01, -0.08), (x + 0.06, 0.03, 0.14)), b, 0.0025))
    S.append(Fn(lambda P: P[..., 1] + 0 * P[..., 0], ((-0.2, -0.05, -0.1), (0.2, 0.004, 0.2)), "footL", 0.002, "cut"))
    g = base.copy(); g.v[:] = 0.06; return g.mix(S)
