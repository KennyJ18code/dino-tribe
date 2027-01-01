"""  body.py : THE PERSON, MADE OF CLAY. y is up, z is forward, x is to the person's left. 1.3 m tall. """
from clay import *
mn, mx = np.minimum, np.maximum
ARM = 0.72       # the arms are sculpted sticking out a bit, so the armpits come out nicely
HEADC, HK, EYE = V(0, 1.05, 0.006), 1.12, (0.0385, 0.118, 0.0695)       # the head joint, and how big the head is
SX, SY, UP, FORE = 0.122, 0.959, 0.2, 0.185; LX, LY, THIGH, SHIN = 0.058, 0.6, 0.29, 0.28
def joints(girl):
    sx = SX; J = {"hips": V(0, 0.62, 0), "chest": V(0, 0.82, 0), "neck": V(0, 1.018, 0), "head": HEADC}
    for n, g in (("L", 1), ("R", -1)): M = rot("z", g * ARM); s = V(g * sx, SY, 0); J["arm" + n] = s; J["fore" + n] = s + M @ V(0, -UP, 0); J["hand" + n] = s + M @ V(0, -UP - FORE, 0); J["leg" + n] = V(g * LX, LY, 0); J["shin" + n] = V(g * LX, LY - THIGH, 0); J["foot" + n] = V(g * LX, LY - THIGH - SHIN, 0)
    return J
def hand(g, b):      # fingers point down, palm faces the body (before the arm is turned)
    S = [Egg((0, -0.032, 0.001), (0.0125, 0.034, 0.0275), b, 0.014), Egg((-g * 0.003, -0.03, 0.02), (0.011, 0.022, 0.013), b, 0.012), Cone((0, 0.012, 0), (0, -0.02, 0), 0.0195, 0.021, b, 0.014, squash=(1.3, 1, 1))]
    for i, (z, L) in enumerate(((0.0215, 0.032), (0.0075, 0.037), (-0.0065, 0.034), (-0.019, 0.026))):
        a = V(0, -0.054 + abs(i - 1.2) * 0.003, z); m = a + V(-g * 0.002, -L * 0.52, (i - 1.4) * -0.0014); e = m + V(-g * 0.0055, -L * 0.48, (i - 1.4) * -0.0008); r = 0.0083 - (i == 3) * 0.0012; S += [Cone(a + V(0, 0.018, 0), m, r * 1.05, r, b, 0.005), Cone(m, e, r, r * 0.86, b, 0.003)]
    a = V(-g * 0.003, -0.014, 0.022); m = a + V(-g * 0.005, -0.022, 0.015); e = m + V(-g * 0.004, -0.021, 0.006); S += [Cone(a, m, 0.0115, 0.0095, b, 0.01), Cone(m, e, 0.0095, 0.0078, b, 0.004)]; 
    for s in S:
        if isinstance(s, Cone): s.__init__(s.a * 1.1, s.b * 1.1, s.r1 * 1.16, s.r2 * 1.16, s.bone, s.k, s.op, s.q)
        else: s.__init__(s.c * 1.1, s.r * 1.14, s.bone, s.k, s.op, s.m)
    return S
def foot(g, b, at):
    S = [Egg(at + V(0, -0.002, -0.022), (0.0265, 0.0265, 0.028), b, 0.02), Cone(at + V(0, 0.01, -0.006), at + V(g * 0.002, -0.006, 0.055), 0.03, 0.0195, b, 0.02, squash=(0.92, 1, 1)), Egg(at + V(g * 0.001, -0.014, 0.06), (0.037, 0.0145, 0.03), b, 0.016)]
    for i in range(5): x = -0.0235 + i * 0.0125 + (i == 0) * -0.0015; z = 0.09 - i * i * 0.0021 + (i == 0) * 0.002; r = 0.0125 if i == 0 else 0.0092 - i * 0.0005; S.append(Cone(at + V(g * x * 0.95, -0.014, z - 0.022), at + V(g * x, -0.0175, z), r, r, b, 0.0045))
    return S + [Fn(lambda P: P[..., 1] + 0 * P[..., 0], ((-0.2, -0.05, -0.1), (0.2, 0.004, 0.2)), b, 0.006, "cut")]
def head(girl):
    b = "head"; S = [Egg((0, 0.142, -0.006), (0.0965, 0.096, 0.1015), b, 0.03), Egg((0, 0.097, 0.016), (0.0895, 0.083, 0.081), b, 0.045), Egg((0, 0.054, 0.03), (0.061, 0.036, 0.056), b, 0.035), Egg((0, 0.0275, 0.0765), (0.017, 0.0115, 0.0115), b, 0.022)]
    for g in (1, -1): S += [Egg((g * 0.043, 0.0745, 0.0605), (0.034, 0.031, 0.0335), b, 0.03)]                                                          # big soft cheeks
    for g in (1, -1): S += [Egg((g * EYE[0], EYE[1], EYE[2]), 0.0287, b, 0.018), Egg((g * (EYE[0] + 0.0005), EYE[1] - 0.0012, EYE[2] + 0.027), (0.0215, 0.0136, 0.03), b, 0.003, "cut", turn=rot("z", g * 0.12))]      # eyelids, with the eye showing through
    for g in (1, -1): S += [Cone((g * (EYE[0] - 0.02), EYE[1] + 0.0165, EYE[2] + 0.0235), (g * (EYE[0] + 0.02), EYE[1] + 0.0185, EYE[2] + 0.0145), 0.0012, 0.001, b, 0.005, "cut")]
    S += [Cone((0, 0.122, 0.0925), (0, 0.101, 0.1035), 0.0058, 0.0075, b, 0.018), Egg((0, 0.0945, 0.1085), (0.0112, 0.0094, 0.0102), b, 0.009)]          # a button nose
    for g in (1, -1): S += [Egg((g * 0.0098, 0.0922, 0.1015), (0.0066, 0.006, 0.0078), b, 0.006)]
    S += [Egg((0, 0.0615, 0.0815), (0.031, 0.0165, 0.0165), b, 0.018)]
    for g in (1, -1): S += [Cone((g * 0.003, 0.0665, 0.0968), (g * 0.0285, 0.0752, 0.0845), 0.0034, 0.0014, b, 0.005), Cone((0, 0.0565, 0.0955), (g * 0.0225, 0.0665, 0.0868), 0.0048, 0.0018, b, 0.006)]                  # lips
    for g in (1, -1): S += [Cone((g * 0.021, 0.0695, 0.0935), (g * 0.0325, 0.0795, 0.0815), 0.0009, 0.0012, b, 0.005, "cut")]       # just the corners of a smile. The rest is painted
    for g in (1, -1):        # ears
        M = rot("y", g * 0.42) @ rot("x", -0.12); c = V(g * 0.0985, 0.106, -0.012); S += [Egg(c, (0.008, 0.0255, 0.0175), b, 0.007, turn=M), Egg(c + M @ V(g * 0.0078, 0.002, 0.002), (0.007, 0.017, 0.0098), b, 0.005, "cut", turn=M), Egg(c + M @ V(g * 0.0025, -0.002, 0.012), (0.0042, 0.006, 0.0038), b, 0.005, turn=M), Egg(c + M @ V(g * 0.001, -0.0215, 0.005), (0.006, 0.008, 0.007), b, 0.008, turn=M)]
    for s in S:      # the head joint is where the neck starts, and heads are a little big
        if isinstance(s, Cone): s.__init__(s.a * HK + HEADC, s.b * HK + HEADC, s.r1 * HK, s.r2 * HK, b, s.k * HK, s.op)
        else: s.__init__(s.c * HK + HEADC, s.r * HK, b, s.k * HK, s.op, s.m)
    return S
def body(girl=0, limbs=True):
    J = joints(girl); w = hw = 1.0
    S = [Egg((0, 0.63, -0.012), (0.104 * hw, 0.08, 0.088), "hips", 0.03), Egg((0, 0.725, 0.006), (0.094 if girl else 0.099, 0.09, 0.0755), "hips", 0.05), Egg((0, 0.86, -0.002), (0.107 * w, 0.115, 0.078), "chest", 0.05), Cone((0.085 * w, 0.95, -0.006), (-0.085 * w, 0.95, -0.006), 0.038, 0.038, "chest", 0.035), Cone((0, 0.985, -0.012), (0, 1.08, 0.0), 0.0445, 0.041, "neck", 0.03)]
    for g in (1, -1): S += [Cone((g * 0.012, 1.03, -0.012), (g * 0.085 * w, 0.972, -0.01), 0.027, 0.026, "chest", 0.03), Cone((g * 0.02, 0.985, 0.03), (g * 0.09 * w, 0.972, 0.014), 0.007, 0.006, "chest", 0.018)]
    for n, g in (("L", 1), ("R", -1)):
        M = rot("z", g * ARM); o = J["arm" + n]; t = 1.12
        S += place([Egg((-g * 0.006, -0.008, 0), (0.0365 * t, 0.046, 0.039 * t), "arm" + n, 0.03), Cone((0, -0.02, 0), (0, -UP, 0), 0.0335 * t, 0.0275 * t, "arm" + n, 0.02), Egg((0, -0.095, 0.007), (0.029 * t, 0.055, 0.029 * t), "arm" + n, 0.02), Egg((0, -UP, -0.006), (0.0255 * t, 0.03, 0.0255 * t), "fore" + n, 0.016), Cone((0, -UP, 0), (0, -UP - FORE, 0), 0.0275 * t, 0.0195 * t, "fore" + n, 0.014), Egg((0, -UP - 0.06, 0.002), (0.0295 * t, 0.055, 0.0285 * t), "fore" + n, 0.02)], M, o)
        S += place(hand(g, "hand" + n), M, J["hand" + n])
        h, kn, a = J["leg" + n], J["shin" + n], J["foot" + n]; t = 0.98 if girl else 1.03
        S += [Cone(h + V(0, 0.0, 0), kn, 0.0615 * t, 0.041 * t, "leg" + n, 0.03), Egg(h + V(g * 0.006, -0.07, 0.008), (0.054 * t, 0.09, 0.057 * t), "leg" + n, 0.03), Egg(kn + V(0, 0.004, 0.012), (0.034 * t, 0.036, 0.034 * t), "shin" + n, 0.02), Cone(kn, a + V(0, 0.01, -0.003), 0.039 * t, 0.0265 * t, "shin" + n, 0.016), Egg(kn + V(g * 0.001, -0.085, -0.014), (0.036 * t, 0.07, 0.036 * t), "shin" + n, 0.025)]
        S += foot(g, "foot" + n, a) + [Egg(a + V(q * 0.025, 0.006, -0.006), (0.008, 0.01, 0.009), "foot" + n, 0.012) for q in (1, -1)]
    S.append(Fn(lambda P: mx(np.abs(P[..., 0]) - 0.0035, P[..., 1] - 0.545), ((-0.01, 0, -0.12), (0.01, 0.55, 0.12)), "hips", 0.008, "cut"))      # two legs, not one!
    return (S + head(girl)) if limbs else [q for q in S if q.bone[:4] not in ('hand', 'foot')]
BONES = ["hips", "chest", "neck", "head"] + [b + n for n in "LR" for b in ("arm", "fore", "hand", "leg", "shin", "foot")]
def weights(o, P, shapes, n=10, tau=0.011):      # which bones move each spot: the ones whose shapes are closest
    W = np.zeros((len(P), len(BONES)))
    for s in shapes:
        if s.op == "add" and s.bone in BONES: i = BONES.index(s.bone); W[:, i] = np.maximum(W[:, i], np.exp(-np.clip(s.d(P.astype(f32)), -0.02, 0.5) / tau))
    for lr, bad in (("R", P[:, 0] > 0.0), ("L", P[:, 0] <= 0.0)):
        for i, q in enumerate(BONES):
            if q.endswith(lr): W[bad, i] = 0
    W /= W.sum(1, keepdims=True); W = soften(o, W, n); return W

def lashes(girl):      # a dark line along the top eyelid. Girls get long lashes
    S = []
    for g in (1, -1):
        c = V(g * EYE[0], EYE[1] - 0.0008, EYE[2]); m = rot("z", g * 0.12); q = []
        for i in range(11):
            a = math.pi * (0.06 + 0.9 * i / 10); u = m @ V(g * math.cos(a) * 0.0207, math.sin(a) * 0.0132, 0); q.append((c + u + V(0, 0, math.sqrt(max(0, 0.0283 ** 2 - u[0] ** 2 - u[1] ** 2)) - 0.0005), a))
        r = lambda a: (0.0011 if girl else 0.0006) + (0.0009 if girl else 0.0003) * max(0, math.cos(a))
        S += [Cone(q[i][0], q[i + 1][0], r(q[i][1]), r(q[i + 1][1]), "head", 0.001) for i in range(10)]
        if girl: S += [Cone(q[i][0], q[i][0] + m @ V(g * math.cos(q[i][1]) * L, math.sin(q[i][1]) * L * 0.75 + 0.0015, 0.0035), 0.0011, 0.0003, "head", 0.001) for i, L in ((0, 0.0085), (1, 0.009), (2, 0.0085), (3, 0.0075), (5, 0.006))]
    for s in S: s.__init__(s.a * HK + HEADC, s.b * HK + HEADC, s.r1 * HK, s.r2 * HK, "head", s.k * HK)
    return S
