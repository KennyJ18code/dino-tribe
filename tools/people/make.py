"""  make.py : sculpt the pieces, make light copies, and save them.   blender -b -P make.py -- piece,piece,...  """
import sys; sys.path.insert(0, "."); from furs import *; from hair import *
TRI = dict(skin=8200, shirt=1700, pants=1700, shorts=1100, bib=1100, overalls=2700, skirt=1300, boots=1500, lash=420, vest=1900, one=1900, robe=2000, furskirt=1900, furlong=2100, furshortsB=1500, furshortsG=1300, furboots=2200, wraps=1700)
HT = dict(buzz=500, short=2200, spiky=2400, curly=3600, bob=2400, long=3000, ponytail=2300, pigtails=2500, braid=2500, bun=2300, puffs=2800, wild=3000, shaggy=2700, topknot=2200)
bpy.ops.wm.read_factory_settings(use_empty=True); BASE = None; BODY = body(0); SKINT = {}
def base():
    global BASE
    if BASE is None: BASE = Grid((-0.3, -0.02, -0.22), (0.3, 1.06, 0.22), 0.0028).mix(body(limbs=False))
    return BASE
def skinmesh(girl, h):
    if (girl, h) not in SKINT: SKINT[girl, h] = Grid((-0.5, -0.02, -0.13), (0.5, 1.36, 0.17), h).mix(body(girl))
    return SKINT[girl, h]
def cyl(P, mode):      # wrap the cloth pattern around: across, and up. mode: 0 around the body, 1 an arm, 2 a leg, 3 hair, 4 a face
    if mode == 4: return np.stack([0.5 + P[:, 0] / (0.24 * HK), (P[:, 1] - HEADC[1]) / (0.25 * HK)], 1), 0
    if mode == 3: X = P - HEADC - C * HK; return np.stack([np.arctan2(X[:, 0], X[:, 2]) / (2 * math.pi) * 4, X[:, 1] * 3], 1), 4
    a, c, _ = [np.asarray(q) for q in arm_len(P.astype(f32))]; g = np.sign(P[:, 0] + 1e-9)
    if mode == 1: return np.stack([np.arctan2(P[:, 2], c) / (2 * math.pi), -a * 4], 1), 1
    if mode == 2: return np.stack([np.arctan2(P[:, 0] - g * LX, P[:, 2]) / (2 * math.pi), P[:, 1] * 4], 1), 1
    return np.stack([np.arctan2(P[:, 0], P[:, 2]) / (2 * math.pi) * 2, P[:, 1] * 4], 1), 2
def wrap(p, ix, kind):      # each triangle picks one way of wrapping. Corners that two ways share get a copy, so nothing smears
    if kind == "face": return cyl(p, 4)[0], np.arange(len(p)), ix
    m = p[ix].mean(1); _, c, _ = arm_len(m.astype(f32)); mode = np.full(len(ix), 3) if kind == "hair" else np.where((np.abs(m[:, 0]) > 0.128) & (c > -0.07) & (m[:, 1] > 0.6), 1, np.where((m[:, 1] < 0.55) & (kind == "legs"), 2, 0)); new, src, uv, out = {}, [], [], ix.copy(); T = {q: cyl(p, q) for q in np.unique(mode)}
    for t in range(len(ix)):
        U, per = T[mode[t]]; u = U[ix[t], 0]; span = np.ptp(u) > per * 0.5
        for k in range(3):
            v = ix[t, k]; up = bool(span and u[k] < 0); key = (v, mode[t], up)
            if key not in new: new[key] = len(src); src.append(v); uv.append(U[v] + [per if up else 0, 0])
            out[t, k] = new[key]
    return np.array(uv), np.array(src), out
def save(name, o, want, keep, field, W, uvk, extra=None):
    P = co(o); N0 = field.slope(P, 0.003); bend = soften(o, np.linalg.norm(N0 - soften(o, N0, 4), axis=1)[:, None], 2)[:, 0]; keep = np.clip(keep + 2.2 * bend, 0, 1); lo = lighter(o, want, keep); p = co(lo); ix = tris(lo); n = field.slope(p, 0.003); w = W(lo, p); ao = soften(lo, shade(p, n, tree([lo] + (extra or [])), 40, 0.09)[:, None], 2, 0.5)[:, 0]
    uv, src, ix = wrap(p, ix, uvk); p, n, w, ao = p[src], n[src], w[src], ao[src]
    b = np.argsort(-w, 1)[:, :3]; bw = np.take_along_axis(w, b, 1); bw /= bw.sum(1, keepdims=True); fn = np.cross(p[ix[:, 1]] - p[ix[:, 0]], p[ix[:, 2]] - p[ix[:, 0]]); flip = (fn * n[ix].mean(1)).sum(1).mean() < 0
    if flip: ix = ix[:, ::-1]
    d = dict(p=p, n=n, uv=uv, ao=ao, b=b, bw=bw)
    if name.startswith("skin"):      # which part of the body is each triangle? Parts under clothes aren't drawn
        c = p[ix].mean(1); a, cr, _ = arm_len(c.astype(f32)); arm = (cr > -0.05) & (np.abs(c[:, 0]) > 0.105) & (c[:, 1] > 0.6); hd = w[:, BONES.index("head")] + w[:, BONES.index("neck")]; h = hd[ix].mean(1)
        part = np.where(c[:, 1] > 1.005, 0, np.where(arm & (a > 0.095), 1, np.where(arm, 2, np.where(c[:, 1] > 0.735, 3, np.where(c[:, 1] > 0.545, 4, np.where(c[:, 1] > 0.15, 5, 6)))))); q = np.argsort(part, kind="stable"); ix = ix[q]; d["cut"] = np.searchsorted(part[q], range(8))
    np.savez(f"out/{name}.npz", ix=ix, **d); say(name, len(p), "corners", len(ix), "triangles, ao %.2f-%.2f" % (ao.min(), ao.max()))
def legs_follow(w, p, t0=0.72, t1=0.5, most=0.85):      # skirts swing with both legs
    k = ss(t0, t1, p[:, 1]) * most; s = ss(-0.07, 0.07, p[:, 0]); w = np.zeros((len(p), len(BONES))); w[:, 0] = 1 - k; w[:, BONES.index("legL")] = k * s; w[:, BONES.index("legR")] = k * (1 - s); return w
def one(name):
    flat = lambda o: np.full(len(o.data.vertices), 0.1)
    if name in ("skinB", "skinG"):
        g = skinmesh(name == "skinG", 0.0022); o = g.mesh(name); P = co(o); put(o, soften(o, P, 1, 0.3)); X = (P - HEADC) / HK; face = ss(0.02, 0.05, P[:, 2]) * (P[:, 1] > 1.07); eye = np.exp(-(((np.abs(X[:, 0]) - EYE[0]) / 0.026) ** 2 + ((X[:, 1] - EYE[1]) / 0.02) ** 2)) * face; mouth = np.exp(-((X[:, 0] / 0.033) ** 2 + ((X[:, 1] - 0.067) / 0.014) ** 2)) * face; nose = np.exp(-((X[:, 0] / 0.018) ** 2 + ((X[:, 1] - 0.095) / 0.014) ** 2)) * face; ear = (np.abs(X[:, 0]) > 0.092) * (P[:, 1] > 1.1); hand = arm_len(P.astype(f32))[0] > 0.375
        keep = np.clip(0.12 + 0.3 * face + 0.75 * eye + 0.75 * mouth + 0.4 * nose + 0.35 * ear + 0.4 * hand + 0.25 * (P[:, 1] < 0.05), 0, 1); return save(name, o, TRI["skin"], keep, g, lambda lo, p: weights(lo, p, BODY, 4), "face")
    if name.startswith("lash"): g = Grid((-0.1, 1.14, 0.03), (0.1, 1.23, 0.15), 0.0009).mix(lashes(name == "lashG")); o = g.mesh(name); return save(name, o, TRI["lash"] * (2 if name == "lashG" else 1), flat(o), g, lambda lo, p: np.eye(len(BONES))[np.full(len(p), 3)], "hair")
    if name in STY:
        g = Grid((-0.22, 0.9, -0.24), (0.22, 1.5, 0.19), 0.0024).mix(hair(name)); o = g.mesh(name); put(o, soften(o, co(o), 2, 0.5)); body_ = Grid((-0.16, 1.0, -0.14), (0.16, 1.36, 0.17), 0.004).mix(body(0)).mesh("h")
        def W(lo, p): w = np.zeros((len(p), len(BONES))); k = ss(1.1, 0.96, p[:, 1]) * 0.6; w[:, 3] = 1 - k; w[:, 1] = k; return w
        P = co(o); inside = skinmesh(0, 0.004).at(P); return save(name, o, HT[name], np.clip(0.3 + inside * 8, 0, 0.6) * (inside > -0.002), g, W, "hair", [body_])
    B = base(); cloth = lambda lo, p: weights(lo, p, BODY, 6); wf = cloth; uv = "body"
    if name == "shirt": g = shirt(B)
    elif name == "pants": g = pants(B); uv = "legs"
    elif name == "shorts": g = pants(B, 0.37, 0.016); uv = "legs"
    elif name == "bib": g = bib(B)
    elif name == "overalls": g = pants(B, top=0.765); q = bib(B); g.v = smin(g.v, q.v, 0.008); uv = "legs"
    elif name == "skirt": g = skirt(B); wf = lambda lo, p: legs_follow(None, p)
    elif name == "boots": g, S = boots(B), BOOTS_S; wf = lambda lo, p: weights(lo, p, S, 3)
    elif name in ("vest", "one", "robe"): g = furtop(B, name)
    elif name == "furskirt": g = furskirt(B, 0.445, 0.058); wf = lambda lo, p: legs_follow(None, p)
    elif name == "furlong": g = furskirt(B, 0.335, 0.056); wf = lambda lo, p: legs_follow(None, p)
    elif name == "furshortsB": g = furshorts(B, 0.345); uv = "legs"
    elif name == "furshortsG": g = furshorts(B, 0.425); uv = "legs"
    elif name == "furboots": g, S = furboots(B); wf = lambda lo, p: weights(lo, p, S, 3)
    elif name == "wraps": g, S = wraps(B); wf = lambda lo, p: weights(lo, p, S, 2)
    o = g.mesh(name); return save(name, o, TRI[name], flat(o), g, wf, uv)
import clothes; _old = clothes.boots
def boots(b):      # remember the boot shapes, so the foot bends where it should
    global BOOTS_S; keep = []; mix = Grid.mix
    def spy(g, S): keep.extend(S); return mix(g, S)
    Grid.mix = spy; r = _old(b); Grid.mix = mix; BOOTS_S = keep; return r
for n in sys.argv[sys.argv.index("--") + 1].split(","): one(n)
