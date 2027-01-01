"""pack_people.py : squeeze the sculpted people into tex/people.bin.   python tools/pack_people.py FOLDER piece,piece,..."""
import sys, json, numpy as np
F, names = sys.argv[1], sys.argv[2].split(","); L = {}; out = b""; HK, HY, HZ = 1.12, 1.05, 0.006
for k in names:
    z = np.load(f"{F}/{k}.npz"); E = {}; p, n, uv, r = z["p"], z["n"], z["uv"].copy(), np.round
    def put(name, t, a):
        global out
        a = np.ascontiguousarray(a).astype({"h": "<i2", "b": "i1", "B": "u1", "H": "<u2"}[t]); out += b"\0" * (-len(out) % 4); E[name] = [t, len(out), a.size]; out += a.tobytes()
    if k.startswith("skin"):      # only the front of the head gets a painted face
        ix = z["ix"].astype(int); cut = z["cut"]; part = np.concatenate([np.full(cut[q + 1] - cut[q], q) for q in range(7)]); part[(np.abs(p[ix][:, :, 0]).min(1) > 0.2) & (part > 2)] = 1; o = np.argsort(part, kind="stable"); ix = ix[o]; z = dict(z); z["cut"] = np.concatenate([[0], np.cumsum(np.bincount(part, minlength=7))])      # fingertips hang low, but they aren't legs!
        side = (p[ix][:, :, 2] < HZ + 0.018).any(1); used = np.unique(ix[side]); to = np.zeros(len(p), int); to[used] = len(p) + np.arange(len(used)); ix[side] = to[ix[side]]; uv = np.concatenate([np.clip(uv, 0, 1), np.full((len(used), 2), 0.01)])
        for q in ("p", "n", "ao", "b", "bw"): z[q] = np.concatenate([z[q], z[q][used]])
        z["ix"] = ix; p, n = z["p"], z["n"]; E["cut"] = [int(q) * 3 for q in z["cut"]]
    n4 = np.zeros((len(p), 4)); n4[:, :3] = n * 127; bw = r(z["bw"] * 255); bw[:, 0] += 255 - bw.sum(1); pad = lambda a: np.concatenate([a, np.zeros((len(a), 1))], 1)
    put("p", "h", r(pad(p) * 20000)); put("n", "b", r(n4)); put("uv", "h", r(uv * 4000)); put("ao", "B", r(np.clip(z["ao"], 0, 1) * 255)); put("bi", "B", pad(z["b"])); put("bw", "B", pad(bw)); put("ix", "H", z["ix"].ravel()); L[k] = E; print(k, len(p), len(z["ix"]), end="  ")
open("tex/people.bin", "wb").write(out); json.dump(L, open("tex/people.json", "w"), separators=(",", ":")); print("\n", len(out) // 1024, "KB")
