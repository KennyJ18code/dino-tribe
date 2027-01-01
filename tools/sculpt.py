"""
  sculpt.py : SCULPTING THE DINOSAURS IN BLENDER
  The game builds each dinosaur out of tubes. This melts the tubes into one smooth skin, adds muscles,
  folds and scales, makes a light copy for the iPad, and saves the fine details as a picture.
      blender -b --factory-startup -P sculpt.py -- KIND IN_FOLDER OUT_FOLDER [picture size] [triangles] [look]
"""
import bpy, sys, json, time, os, numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; kind, IN, OUT = A[0], os.path.abspath(A[1]), os.path.abspath(A[2]); SIZE = int(A[3]) if len(A) > 3 else 1024; TRIS = int(A[4]) if len(A) > 4 else 7000; LOOK = len(A) > 5
T0 = time.time(); say = lambda *a: print("[%5.1fs]" % (time.time() - T0), *a, flush=True)
D = json.load(open(f"{IN}/in_{kind}.json")); Bb = json.load(open(f"{IN}/in_{kind}_baby.json")); S0 = D["S0"]; J = np.array([j or [0, 0, 0] for j in D["J"]], float)
arr = lambda d: (np.array(d["p"]).reshape(-1, 3), np.array(d["t"]).reshape(-1, 4), np.array(d["bi"]).reshape(-1, 4)[:, :2].astype(int), np.array(d["bw"]).reshape(-1, 4)[:, :2], np.array(d["ix"]).reshape(-1, 3))
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
HEAD, JAW = 4, 5

# ---------- Which tubes are skin? (not eyes, teeth, horns or claws) ----------
def split(p, t, bi, ix):
    par = np.arange(len(p))
    while True:                                   # label every connected bit
        m = par[ix].min(1); q = par.copy(); [np.minimum.at(q, ix[:, k], m) for k in range(3)]
        if (q == par).all(): break
        par = q
    out = []
    for c in np.unique(par):
        v = np.where(par == c)[0]; part = np.round(t[v, 0])
        if np.isin(part, [0, 1, 2]).any(): out.append((v, "jaw" if (bi[v, 0] == JAW).all() else "skin"))
    return par, out
p0, t0, bi0, bw0, ix0 = arr(D); pB, tB, biB, _, ixB = arr(Bb); lab, comps = split(p0, t0, bi0, ix0); _, compsB = split(pB, tB, biB, ixB)
assert len(comps) == len(compsB) and all(len(a[0]) == len(b[0]) for a, b in zip(comps, compsB)), "the baby is built differently"
toB = np.zeros(len(p0), int)
for a, b in zip(comps, compsB): toB[a[0]] = b[0]
tri_of = lambda w: ix0[np.isin(lab[ix0[:, 0]], [lab[v[0]] for v, k in comps if k == w])]

def mesh(name, p, f):
    m = bpy.data.meshes.new(name); m.from_pydata(p.tolist(), [], f.tolist() if hasattr(f, "tolist") else f); m.validate(); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o); return o
def only(o):
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
def co(o): a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get("co", a); return a.reshape(-1, 3)
def put(o, p): o.data.vertices.foreach_set("co", p.ravel()); o.data.update()
def nor(o): a = np.empty(len(o.data.vertices) * 3); o.data.vertex_normals.foreach_get("vector", a); return a.reshape(-1, 3)
def edges(o): a = np.empty(len(o.data.edges) * 2, int); o.data.edges.foreach_get("vertices", a); return a.reshape(-1, 2)
class Soft:          # average with your neighbors, over and over
    def __init__(s, o): s.e = edges(o); s.n = len(o.data.vertices); s.d = np.maximum(np.bincount(s.e.ravel(), minlength=s.n), 1)
    def avg(s, x):
        x2 = x.reshape(s.n, -1); return (np.stack([np.bincount(s.e[:, 0], x2[s.e[:, 1], k], s.n) + np.bincount(s.e[:, 1], x2[s.e[:, 0], k], s.n) for k in range(x2.shape[1])], 1) / s.d[:, None]).reshape(x.shape)
    def __call__(s, x, n, m=1.0, grow=True):
        m = np.asarray(m)[..., None] if np.ndim(m) else m
        for _ in range(n):
            x = x + 0.6 * m * (s.avg(x) - x)
            if grow: x = x - 0.61 * m * (s.avg(x) - x)
        return x
def stick(P, tris):  # the closest spot on the old tubes: which triangle, and where in it
    bv = BVHTree.FromPolygons(p0.tolist(), tris.tolist()); I = np.empty((len(P), 3), int); W = np.empty((len(P), 3))
    for i, q in enumerate(P):
        h, _, k, _ = bv.find_nearest(Vector(q)); I[i] = tris[k]; W[i] = h
    a, b, c = p0[I[:, 0]], p0[I[:, 1]], p0[I[:, 2]]; v0, v1, v2 = b - a, c - a, W - a; d = lambda x, y: (x * y).sum(1); q = d(v0, v0) * d(v1, v1) - d(v0, v1) ** 2; q = np.where(np.abs(q) < 1e-14, 1e-14, q)
    u = (d(v1, v1) * d(v2, v0) - d(v0, v1) * d(v2, v1)) / q; w = (d(v0, v0) * d(v2, v1) - d(v0, v1) * d(v2, v0)) / q; B = np.clip(np.stack([1 - u - w, u, w], 1), 0, 1); return I, B / np.maximum(B.sum(1, keepdims=True), 1e-9), W
def info(P, tris):   # what the skin is there, and which bones move it
    I, B, W = stick(P, tris); part = np.round(t0[I[:, 0], 0]).astype(int); T = (t0[I] * B[..., None]).sum(1); M = np.zeros((len(P), 22))
    for k in range(3):
        for j in range(2): np.add.at(M, (np.arange(len(P)), bi0[I[:, k], j]), B[:, k] * bw0[I[:, k], j])
    return dict(part=part, T=T, M=M, I=I, B=B, W=W)

# ---------- Little helpers for muscles ----------
def seg(P, a, b): a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1), t
def rope(P, a, b, r, amp): d, t = seg(P, a, b); return amp * np.exp(-(d / r) ** 2) * (0.35 + 0.65 * np.sin(np.pi * np.clip(t, 0.05, 0.95)))
def blob(P, c, r, amp): return amp * np.exp(-(((P - np.array(c)) / np.array(r)) ** 2).sum(1))
def rnd(i): i = i.astype(np.int64); h = (i[..., 0] * 73856093) ^ (i[..., 1] * 19349663) ^ (i[..., 2] * 83492791); return np.stack([np.modf(np.abs(np.sin(h * k % 100003) * 43758.5453))[0] for k in (1, 3, 7)], -1)
def cells(P, f):     # pebbly scales: how far you are from the crack between two pebbles, and a number for each pebble
    X = P * f; C = np.floor(X); d1 = np.full(len(P), 9.0); d2 = d1.copy(); who = np.zeros(len(P))
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                q = C + (a, b, c); R = rnd(q); d = ((q + 0.15 + 0.7 * R - X) ** 2).sum(1); n = d < d1; d2 = np.where(n, d1, np.minimum(d2, d)); d1 = np.where(n, d, d1); who = np.where(n, R[:, 0], who)
    return np.sqrt(d2) - np.sqrt(d1), who
def cloud(P, f):     # soft lumpy noise, -1 to 1
    X = P * f; C = np.floor(X); u = X - C; u = u * u * (3 - 2 * u); s = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): s = s + rnd(C + (a, b, c))[:, 0] * (u[:, 0] if a else 1 - u[:, 0]) * (u[:, 1] if b else 1 - u[:, 1]) * (u[:, 2] if c else 1 - u[:, 2])
    return s * 2 - 1

H = S0["head"]; cp, sp = np.cos(H["pitch"]), np.sin(H["pitch"]); big = S0["hind"]["r"][0] / 0.22; fuzzy = S0.get("fuzz", 0); biped = S0["front"]["foot"] == "hand"
spine = np.array(S0["spine"]); rowsH = np.array(H["rows"])
def around(P):       # where along the back is this? (0 tail tip ... ) and how big is it there
    k = np.interp(P[:, 2], spine[:, 0], np.arange(len(spine))) ; g = lambda c: np.interp(k, np.arange(len(spine)), spine[:, c]); return g(5), g(1), g(2), g(3), g(4)
def muscles(P, N, I):
    M = I["M"]; out = np.abs(N[:, 0]); d = np.zeros(len(P)); ax = np.abs(P[:, 0]); Q = P.copy(); Q[:, 0] = ax; hind = M[:, 9:15].sum(1); arm = M[:, 15:21].sum(1); hd = M[:, HEAD] + M[:, JAW]; s, yc, w, u, dn = around(P); torso = np.clip(1 - hd, 0, 1)
    for side, key in ((0, "hind"), (1, "front")):
        G = S0[key]; x = G["x"]; hip, knee, ank = [np.array([x, *G[k]]) for k in ("hip", "knee", "ankle")]; r = G["r"]; up = ss(0.0, 0.5, out)
        if G["foot"] == "hand":
            a = r[0]; d += rope(Q, hip + [0, a, -a], hip + [0, -a, a], a * 1.6, a * 0.5) * torso; d += rope(Q, hip + (knee - hip) * 0.2, hip + (knee - hip) * 0.8, a * 0.9, a * 0.28); d += rope(Q, knee, ank, r[1] * 0.9, r[1] * 0.2); continue
        L = r[0]; down = knee - hip; f = np.array([0, 0, 1.0])
        d += rope(Q, hip + f * L * 0.45 + [0, L * 0.5, 0], knee + f * L * 0.2 - down * 0.1, L * 0.5, L * 0.17) * up                # front of the thigh
        d += rope(Q, hip - f * L * 0.55 + [0, L * 0.2, 0], knee - f * L * 0.28 - down * 0.15, L * 0.42, L * 0.15) * up              # back of the thigh
        d -= rope(Q, hip + [r[0] * 0.6, L * 0.2, -L * 0.05], knee + [r[1] * 0.6, 0, -L * 0.05] - down * 0.15, L * 0.16, L * 0.085) * up   # the dip between them
        d -= rope(Q, hip + f * L * 1.05 + [0, L * 0.3, 0], knee + f * L * 0.75 - down * 0.35, L * 0.22, L * 0.1) * torso             # where the leg meets the tummy
        d += rope(Q, hip + [0, L * 0.95, -L * 0.9], hip + [0, L * 1.0, L * 0.9], L * 0.28, L * 0.1) * torso * (1 - side)              # hip bone
        sh = ank - knee; d += rope(Q, knee - f * r[1] * 0.55 + sh * 0.02, knee - f * r[1] * 0.5 + sh * 0.5, r[1] * 0.75, r[1] * 0.34)  # calf
        d += blob(Q, knee + f * r[1] * 0.8, [r[1] * 0.7] * 3, r[1] * 0.2); d -= rope(Q, knee + sh * 0.35 + [r[1] * 0.8, 0, 0], ank + [r[2] * 0.9, r[2], 0], r[1] * 0.35, r[1] * 0.14)      # kneecap, and the thin part of the shin
        d += blob(Q, ank + [r[2] * 0.8, 0, 0], [r[2] * 0.6] * 3, r[2] * 0.22)
        if side: d += rope(Q, hip + [0, L * 1.6, -L * 0.6], hip + [0, -L * 0.1, L * 0.2], L * 0.5, L * 0.18) * torso               # shoulder blade
    side = ss(0.35, 0.8, out); back = ss(0.55, 0.9, N[:, 1])
    d += 0.12 * w * np.exp(-((P[:, 1] - yc + u * 0.2) / (u * 0.45 + 1e-3)) ** 2) * side * ss(-2.9, -1.6, s) * (1 - ss(-0.6, 0.1, s)) * torso      # the strong tail muscle
    d -= 0.10 * w * np.exp(-((P[:, 1] - yc - u * 0.42) / (u * 0.22 + 1e-3)) ** 2) * side * ss(-2.9, -2, s) * (1 - ss(0.6, 1.4, s)) * torso * (1 - hind)
    rib = ss(0.25, 0.5, s) * (1 - ss(0.95, 1.2, s)) * side * (1 - arm) * (1 - hind) * torso; d += (0 if S0.get("armor") else 0.008) * w * rib * np.sin(P[:, 2] * 46 / big ** 0.5 + (P[:, 1] - yc) * 6) * np.exp(-((P[:, 1] - yc) / (dn * 0.7)) ** 2)
    nk = ss(1.2, 1.9, s) * (1 - ss(3.4, 4.0, s)) * torso
    for t, a in ((0.45, 0.07), (-0.35, 0.06)): d += a * w * np.exp(-((((P - np.stack([0 * s, yc, P[:, 2]], 1)) @ np.array([0, 0.75, 0.0])) / (u + 1e-3) - t) / 0.28) ** 2) * side * nk
    if not S0.get("armor") and not S0.get("plates"): d += 0.04 * u * back * np.exp(-(ax / (w * 0.22 + 0.01)) ** 2) * (0.55 + 0.45 * np.cos(P[:, 2] * 40 / big ** 0.5)) * (1 - ss(3.2, 3.8, s)) * torso * (1 - 0.7 * fuzzy)
    # the head, measured along the snout
    y, z = P[:, 1] - H["at"][0], P[:, 2] - H["at"][1]; L = H["len"]; t = (z * cp - y * sp) / L; h = y * cp + z * sp; wd = np.interp(t, rowsH[:, 0], rowsH[:, 1]); ht = np.interp(t, rowsH[:, 0], rowsH[:, 2]); hh = h / (ht + 1e-3); et, eh, er = H["eye"]; up = M[:, HEAD]; W0 = rowsH[1, 1]
    dot = lambda ct, ch, rt, rh, am: am * np.exp(-((t - ct) / rt) ** 2 - ((h - ch) / rh) ** 2) * ss(0.15, 0.55, out)
    e = np.zeros(len(P)); e += dot(et - 0.01, eh + er * 1.75, 0.11, er * 0.6, W0 * 0.2); e -= dot(et + 0.13, eh * 0.95, 0.055, er * 1.1, W0 * 0.14); e += dot(et + 0.02, eh - er * 1.7, 0.16, er * 0.7, W0 * 0.1)
    e -= dot(et - 0.17, eh * 1.05, 0.06, er * 1.5, W0 * 0.13); e += dot(0.05, ht.mean() * 0.1, 0.11, rowsH[1, 2] * 0.35, W0 * 0.2); e += dot(et + 0.3, ht.mean() * 0.62, 0.16, er * 0.6, W0 * 0.08)
    if not H.get("beak"): e += W0 * 0.07 * np.exp(-((h - 0.05 * L * (1 - np.clip(t, 0, 1)) ** 2 - 0.012) / 0.014) ** 2) * ss(0.2, 0.6, out) * ss(0.1, 0.3, t); e += back * W0 * 0.03 * (0.5 + 0.5 * np.cos(t * 42)) * ss(0.38, 0.5, t) * (1 - ss(0.86, 0.95, t)) * np.exp(-(ax / (wd * 0.5 + 0.004)) ** 2)
    e += dot(0.91, ht.mean() * 0.6, 0.035, 0.03, W0 * 0.06); return d * 1.5 + e * 1.25 * ss(0.3, 0.9, up)
def skin(P, N, I):   # folds and scales: too small for the light copy, so they go in the picture
    M = I["M"]; s, yc, w, u, dn = around(P); hd = np.clip(M[:, HEAD] + M[:, JAW], 0, 1); leg = np.clip(M[:, 10:12].sum(1) + M[:, 13:15].sum(1) + M[:, 16:18].sum(1) + M[:, 19:21].sum(1), 0, 1); low = ss(0.35, 0.8, -N[:, 1]); k = 1 / max(0.55, big) ** 0.5; d = np.zeros(len(P))
    wob = cloud(P, 5) * 0.9; fold = lambda x: 1 - np.abs(np.sin(x)) ** 0.6
    nk = ss(0.9, 1.7, s) * (1 - ss(3.3, 3.9, s)) * (1 - hd); d -= 0.006 * nk * (0.45 + 0.55 * ss(0.2, -0.5, N[:, 1])) * fold((P[:, 2] + P[:, 1]) * 26 * k + wob * 2.2) * ss(-0.35, 0.35, cloud(P, 4) + 0.1)
    for key, b in (("hind", 9), ("hind", 12), ("front", 15), ("front", 18)):
        G = S0[key]
        if G["foot"] == "hand": continue
        for j, c in ((1, G["knee"]), (2, G["ankle"])):
            r = G["r"][j] * 1.5; q = np.exp(-(((P[:, 1] - c[0]) / r) ** 2)) * M[:, b + j - 1:b + j + 1].sum(1).clip(0, 1); d -= 0.0045 * q * fold(P[:, 1] * 46 * k + wob * 1.6 + P[:, 2] * 7)
        q = np.exp(-(((P[:, 1] - G["hip"][0] + G["r"][0] * 0.2) / (G["r"][0] * 1.3)) ** 2 + ((P[:, 2] - G["hip"][1] - G["r"][0]) / (G["r"][0] * 0.6)) ** 2)) * (np.abs(N[:, 0]) > 0.2); d -= 0.005 * q * fold((P[:, 2] * 1.5 - P[:, 1] * 0.6) * 24 * k + wob * 2)
    d -= 0.004 * ss(-0.5, 0.1, s) * (1 - ss(0.5, 0.9, s)) * ss(0.1, 0.6, -N[:, 1] + 0.2) * (1 - leg) * fold(P[:, 2] * 24 * k + wob * 2.4) * (1 - hd)
    if fuzzy: d *= 0.5
    sc = (1 - fuzzy) + fuzzy * ss(0.5, 0.9, leg); scute = low * (1 - leg) * (1 - hd) * (1 - fuzzy)
    a, wa = cells(P, 30 * k); b, wb = cells(P + 3.1, 62 * k); c, wc = cells(P * [1, 1, 0.8] + 1.7, 15 * k); pill = lambda q, e: ss(0.0, e, q)
    large = np.clip(ss(0.1, 0.75, N[:, 1]) * (1 - hd) * (1 - leg * 0.6) + 0.5 * (cloud(P, 2.5) > 0.35), 0, 1) * 0.8
    sca = (0.0052 * pill(a, 0.3) * (0.6 + 0.6 * wa)) * (1 - hd * 0.45) + 0.0024 * pill(b, 0.35) * (0.5 + 0.7 * wb); sca += large * 0.0075 * pill(c, 0.22) * (wc > 0.45) * wc; d += 0.6 * sc * k ** -0.4 * sca * (1 - 0.75 * scute)
    sv = np.mod(P[:, 2] * 19 * k + P[:, 1] * 6 * nk, 1); d += scute * 0.009 * (ss(0, 0.16, sv) * (1 - 0.35 * sv) - 0.6)
    if fuzzy: d += fuzzy * (1 - ss(0.5, 0.9, leg)) * 0.006 * cloud(P * [1, 1, 0.22], 55)
    return d, np.clip(0.55 + (sc * (0.25 * pill(a, 0.35) + 0.15 * pill(b, 0.4)) + 0.2 * (1 - sc)) + 0.1, 0, 1)

# ---------- Melt, sculpt, and make the light copy ----------
bpy.ops.wm.read_factory_settings(use_empty=True); vox = 0.0078 * max(0.8, min(1.15, big)); made = []
for what in ("skin", "jaw"):
    tr = tri_of(what); o = mesh(what, p0, tr); only(o); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.delete_loose(); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=0.0004); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
    o.data.remesh_voxel_size = vox * (1 if what == "skin" else 0.75); o.data.use_remesh_fix_poles = False; bpy.ops.object.voxel_remesh(); P = co(o); I = info(P, tr); S = Soft(o)
    M = I["M"]; tip = M[:, [11, 14, 17, 20]].sum(1) + M[:, HEAD] * 0.72 + M[:, JAW]; tip = np.clip(tip + (M[:, 15:21].sum(1) if biped else 0), 0, 1); tip = S(tip, 12, grow=False)
    P = S(P, 30 if what == "skin" else 6, np.clip(1 - tip * 0.93, 0.05, 1)); P = S(P, 14, np.clip(1 - tip, 0, 1) * 0.9, grow=False); put(o, P); I = info(P, tr); I["M"] = S(I["M"], 14, np.clip(1 - I["M"][:, [HEAD, JAW]].sum(1) * 0.9, 0, 1), grow=False); N = nor(o); d = S(muscles(P, N, I), 3, grow=False); P = P + N * d[:, None]; put(o, P); say(what, "melted", len(P), "moved up to %.3f" % np.abs(d).max())
    made.append((what, o, tr, P))
LOW, HIGH, AT = [], [], 0
for what, o, tr, P in made:
    I = info(P, tr); S = Soft(o); I["M"] = S(I["M"], 6, grow=False); lo = o.copy(); lo.data = o.data.copy(); bpy.context.scene.collection.objects.link(lo); only(lo); M = I["M"]; keep = 0.8 * np.clip(0.1 + M[:, HEAD] * 0.75 + M[:, JAW] * 0.5 + M[:, [11, 14]].sum(1) * 0.3 + M[:, [17, 20]].sum(1) * 0.5, 0, 1); g = lo.vertex_groups.new(name="keep")
    for q in range(11): g.add(np.where(np.round(keep * 10) == q)[0].tolist(), q / 10, "REPLACE")
    want = TRIS * (0.9 if what == "skin" else 0.1); 
    m = lo.modifiers.new("t", "TRIANGULATE"); bpy.ops.object.modifier_apply(modifier="t")
    for step in (6, 2.2, 1.0):
        m = lo.modifiers.new("d", "DECIMATE"); m.ratio = min(1, want * step / len(lo.data.polygons)); m.use_collapse_triangulate = True
        if step > 1: m.vertex_group = "keep"; m.invert_vertex_group = True; m.vertex_group_factor = 2.0
        bpy.ops.object.modifier_apply(modifier="d")
   
    ed = edges(o); fc = np.array([q.vertices[:] for q in o.data.polygons]); only(o); m = o.modifiers.new("s", "SUBSURF"); m.subdivision_type = "SIMPLE"; m.levels = 1; bpy.ops.object.modifier_apply(modifier="s"); raw = co(o); mix = lambda x: np.concatenate([x, x[ed].mean(1), x[fc].mean(1)]); assert np.abs(mix(P) - raw).max() < 1e-3, "Blender numbered them differently"; P = Soft(o)(raw, 2, grow=False); put(o, P); N = nor(o)
    d, crack = skin(P, N, dict(M=mix(I["M"]))); P = P + N * d[:, None]; put(o, P); ca = o.data.color_attributes.new("crack", "FLOAT_COLOR", "POINT"); ca.data.foreach_set("color", np.column_stack([crack, crack, crack, np.ones(len(P))]).astype(np.float32).ravel())
    say(what, "detail", len(P), "light copy", len(lo.data.polygons)); LOW.append(lo); HIGH.append(o)
for lo, o in zip(LOW, HIGH):
    for q in (lo, o): only(q); bpy.ops.object.shade_smooth()
if LOOK:
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = 1100, 720; mt = bpy.data.materials.new("m"); mt.use_nodes = True; bs = mt.node_tree.nodes["Principled BSDF"]; bs.inputs["Base Color"].default_value = (0.45, 0.33, 0.24, 1); bs.inputs["Roughness"].default_value = 0.6
    for o in HIGH: o.data.materials.append(mt)
    for o in LOW: o.hide_render = True
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sun.data.energy = 4; sun.rotation_euler = Vector((-0.5, -1, -0.55)).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(sun); wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.65, 0.9, 1); wd.node_tree.nodes["Background"].inputs[1].default_value = 0.5
    P = co(HIGH[0]); c = (P.min(0) + P.max(0)) / 2; R = np.ptp(P, 0).max(); cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    def snap(name, frm, at, fov):
        cam.data.angle = fov; d = Vector(np.array(at) - np.array(frm)); z = -d.normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); y = z.cross(x); from mathutils import Matrix; m = Matrix((x, y, z)).transposed().to_4x4(); m.translation = Vector(frm); cam.matrix_world = m; sc.render.filepath = f"{OUT}/{name}.png"; bpy.ops.render.render(write_still=True)
    snap(f"look_{kind}", [c[0] + R * 1.15, c[1] + R * 0.18, c[2] + R * 0.55], c, 0.75); hp = [0, H["at"][0], H["at"][1] + H["len"] * 0.3]; snap(f"look_{kind}_head", [H["len"] * 1.9, hp[1] + 0.15, hp[2] + H["len"] * 1.3], hp, 0.6); say("pictures"); sys.exit()

# ---------- Unwrap it flat, and bake the details into a picture ----------
for lo, o in zip(LOW[1:], HIGH[1:]):        # (move the jaw away first, so the lips don't print on each other)
    for q in (lo, o): P = co(q); P[:, 1] -= 5; put(q, P)
nlow = len(LOW[0].data.vertices); only(LOW[0]); LOW[1].select_set(True); bpy.ops.object.join(); low = LOW[0]; only(HIGH[0]); HIGH[1].select_set(True); bpy.ops.object.join(); high = HIGH[0]
only(low); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=1.25, island_margin=0.0, area_weight=0.2, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=4 / SIZE, rotate=True); bpy.ops.object.mode_set(mode="OBJECT"); say("unwrapped")
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.render.bake.use_selected_to_active = True; sc.render.bake.cage_extrusion = 0.02; sc.render.bake.max_ray_distance = 0.045; sc.render.bake.margin = 6; sc.world = bpy.data.worlds.new("w"); pix = {}
mt = bpy.data.materials.new("low"); mt.use_nodes = True; low.data.materials.clear(); low.data.materials.append(mt); node = mt.node_tree.nodes.new("ShaderNodeTexImage"); mt.node_tree.nodes.active = node
mh = bpy.data.materials.new("high"); mh.use_nodes = True; nt = mh.node_tree; at = nt.nodes.new("ShaderNodeVertexColor"); at.layer_name = "crack"; em = nt.nodes.new("ShaderNodeEmission"); nt.links.new(at.outputs[0], em.inputs[0]); high.data.materials.clear(); high.data.materials.append(mh); plain = [l for l in nt.links if l.to_node.type == "OUTPUT_MATERIAL"][0].from_socket; end = [n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"][0]
for what, smp in (("NORMAL", 2), ("AO", 20), ("EMIT", 1)):
    im = bpy.data.images.new(what, SIZE, SIZE, float_buffer=True); im.colorspace_settings.name = "Non-Color"; node.image = im; sc.cycles.samples = smp; nt.links.new(em.outputs[0] if what == "EMIT" else plain, end.inputs[0]); only(low); high.select_set(True); bpy.context.view_layer.objects.active = low; bpy.ops.object.bake(type=what, normal_space="TANGENT") if what == "NORMAL" else bpy.ops.object.bake(type=what)
    a = np.empty(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a); pix[what] = a.reshape(SIZE, SIZE, 4)[::-1]; say("baked", what)
img = np.stack([pix["NORMAL"][..., 0], pix["NORMAL"][..., 1], np.clip(pix["AO"][..., 0], 0, 1) ** 0.8 * np.clip(pix["EMIT"][..., 0], 0, 1)], -1); img[pix["NORMAL"][..., 3] < 0.5] = (0.5, 0.5, 0.7); np.save(f"{OUT}/{kind}.npy", (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8))

# ---------- Save the light copy: one corner for every spot on the picture ----------
P = co(low); P[nlow:, 1] += 5; me = low.data; me.calc_loop_triangles(); lv = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", lv); uv = np.empty(len(me.loops) * 2); me.uv_layers.active.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); N = nor(low); tl = np.array([t.loops[:] for t in me.loop_triangles]); key, first, back = np.unique(np.column_stack([lv, np.round(uv * 8192)]).astype(int), axis=0, return_index=True, return_inverse=True); ix = back.ravel()[tl]; vi = lv[first]
X = dict(part=np.zeros(len(P), int), T=np.zeros((len(P), 4)), M=np.zeros((len(P), 22)), I=np.zeros((len(P), 3), int), B=np.zeros((len(P), 3)), W=np.zeros((len(P), 3)))
for a, b, tr in ((0, nlow, tri_of("skin")), (nlow, len(P), tri_of("jaw"))):
    q = info(P[a:b], tr)
    for k in X: X[k][a:b] = q[k]
S = Soft(low); part = X["part"]; T = X["T"]; legT = np.where(part == 1, T[:, 1], 0); legW = (part == 1).astype(float); legT = S(legT, 2, grow=False); legW = S(legW, 3, grow=False); hdW = X["M"][:, [HEAD, JAW]].sum(1)
M = S(X["M"], 3, np.clip(1 - hdW, 0, 1), grow=False); top = np.argsort(-M, 1)[:, :4]; tw = np.take_along_axis(M, top, 1); tw /= tw.sum(1, keepdims=True)
def on(pp): a = (pp[X["I"]] * X["B"][..., None]).sum(1); f = pp[X["I"]]; n = unit(np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0])); return a, n
a0, n0 = on(p0); pm = np.zeros_like(p0); pm[:] = p0; ok = np.unique(np.concatenate([tri_of("skin").ravel(), tri_of("jaw").ravel()])); pm[ok] = pB[toB[ok]]; a1, n1 = on(pm); off = P - a0; h = (off * n0).sum(1, keepdims=True); kid = a1 + (off - h * n0) * 0.8 + h * n1 * 0.8; move = S(kid - P, 5, np.clip(1 - hdW * 0.7, 0, 1), grow=False); kid = P + move
mouth = (part == 6) | ((part == 4) * 2); tag = np.column_stack([part, T[:, 1:]])
# ---------- And a tiny copy for when it's far away ----------
fo = low.copy(); fo.data = low.data.copy(); sc.collection.objects.link(fo); put(fo, P); only(fo); m = fo.modifiers.new("d", "DECIMATE"); m.ratio = 0.2; m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier="d"); FP = co(fo); from mathutils.kdtree import KDTree
kd = KDTree(len(P)); [kd.insert(v, i) for i, v in enumerate(P)]; kd.balance(); fv = np.array([kd.find(v)[1] for v in FP]); fx = np.array([q.vertices[:] for q in fo.data.polygons if len(q.vertices) == 3]); FN = nor(fo); far = dict(p=FP, n=FN, ix=fx, v=fv)
np.savez(f"{OUT}/{kind}.npz", weld=vi, fp=FP, fn=FN, fix=fx, ftag=tag[fv], fleg=legW[fv], flegT=legT[fv], fhead=hdW[fv], fbi=top[fv], fbw=tw[fv], fkid=FP + move[fv], p=P[vi], n=N[vi], uv=uv[first], ix=ix, tag=tag[vi], leg=legW[vi], legT=legT[vi], head=hdW[vi], bi=top[vi], bw=tw[vi], kid=kid[vi]); say("saved", len(vi), "corners", len(ix), "triangles")
