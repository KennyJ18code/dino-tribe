import sys; sys.path.insert(0, "."); from clothes import *; from hair import *
bpy.ops.wm.read_factory_settings(use_empty=True); A = sys.argv[sys.argv.index("--") + 1:]; O, col = [], []; SKIN = (0.72, 0.42, 0.27); BLUE = (0.1, 0.18, 0.35); RED = (0.55, 0.07, 0.05); GRN = (0.08, 0.28, 0.07); PINK = (0.75, 0.2, 0.4)
def add(g, c, x, name, y=0):
    o = g.mesh(name); P = co(o); P[:, 0] += x; P[:, 1] += y; put(o, P); O.append(o); col.append(c)
def eyes(x, y=0):
    for g in (1, -1): bpy.ops.mesh.primitive_uv_sphere_add(radius=0.026 * HK, location=V(x, y, 0) + HEADC + V(g * EYE[0], EYE[1], EYE[2]) * HK, segments=32, ring_count=16); O.append(bpy.context.object); col.append((0.88, 0.86, 0.83)); bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0145 * HK, location=V(x, y, 0) + HEADC + V(g * (EYE[0] - 0.001), EYE[1] - 0.0005, EYE[2] + 0.0135) * HK, segments=24, ring_count=12); O.append(bpy.context.object); col.append((0.05, 0.03, 0.02))
if A[0] == "head":
    for i, girl in enumerate((0, 1)): add(Grid((-0.16, 1.0, -0.14), (0.16, 1.36, 0.17), 0.0017).mix(body(girl)), SKIN, i * 0.34 - 0.17, "s"); eyes(i * 0.34 - 0.17)
    studio(O, col, "out", [("h1", (0, 1.2, 1.5), (0, 1.17, 0), 0.5), ("h2", (0.95, 1.22, 1.0), (0, 1.17, 0), 0.52)], (840, 520), 24)
elif A[0] == "hair":
    names = A[1].split(","); g0 = Grid((-0.16, 1.0, -0.14), (0.16, 1.36, 0.17), 0.0025).mix(body())
    for i, n in enumerate(names): x = (i - (len(names) - 1) / 2) * 0.42; add(g0, SKIN, x, "s"); eyes(x); add(Grid((-0.2, 0.9, -0.22), (0.2, 1.42, 0.18), 0.0026).mix(hair(n)), [(0.16, 0.07, 0.03), (0.5, 0.3, 0.1), (0.03, 0.02, 0.015), (0.35, 0.1, 0.03)][i % 4], x, n); say(n)
    w = len(names) * 0.42; studio(O, col, "out", [("r1" + A[2], (0, 1.2, 4), (0, 1.17, 0), 2 * math.atan(w / 2 / 4)), ("r2" + A[2], (2.3, 1.4, -3.2), (0, 1.17, 0), 2 * math.atan(w / 2 / 4))], (1600, 440), 14)
else:
    sk = Grid((-0.5, -0.02, -0.13), (0.5, 1.36, 0.17), 0.0025).mix(body()); base = Grid((-0.3, -0.02, -0.22), (0.3, 1.06, 0.22), 0.003).mix(body(limbs=False)); say("fields")
    sh, pa, bi, bo = shirt(base), pants(base), bib(base), boots(base); say("sewn")
    for x in (-0.75, 0, 0.75): add(sk, SKIN, x, "s"); eyes(x); add(bo, GRN, x, "bo")
    add(sh, RED, -0.75, "a"); add(pa, BLUE, -0.75, "b"); add(bi, BLUE, -0.75, "c"); add(sh, RED, 0, "a2"); add(pants(base, 0.37, 0.016), BLUE, 0, "d"); add(sh, PINK, 0.75, "a3"); add(skirt(base), PINK, 0.75, "e"); say("meshes")
    studio(O, col, "out", [("c1", (0, 0.85, 4.2), (0, 0.66, 0), 0.56), ("c2", (1.6, 1.0, -3.6), (0, 0.66, 0), 0.58)], (1300, 800), 12)
say("done")
