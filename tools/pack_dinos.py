"""pack_dinos.py : squeeze the sculptures into tex/ so they load fast.   python tools/pack_dinos.py FOLDER"""
import sys,json,glob,os,numpy as np
from PIL import Image
F=sys.argv[1]; L={}; out=b""
unit=lambda v:v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-9)
def smooth_normals(p,ix,weld):      # corners that are the same spot must point the same way
    f=unit(np.cross(p[ix[:,1]]-p[ix[:,0]],p[ix[:,2]]-p[ix[:,0]]))*np.linalg.norm(np.cross(p[ix[:,1]]-p[ix[:,0]],p[ix[:,2]]-p[ix[:,0]]),axis=1,keepdims=True); s=np.zeros((weld.max()+1,3)); [np.add.at(s,weld[ix[:,k]],f) for k in range(3)]; return unit(s)[weld]
for path in sorted(glob.glob(F+"/*.npz")):
    k=os.path.basename(path)[:-4]; z=np.load(path); E={}
    def put(name,t,a):
        global out
        a=np.ascontiguousarray(a).astype({"h":"<i2","b":"i1","B":"u1","H":"<u2"}[t]); out+=b"\0"*(-len(out)%4); E[name]=[t,len(out),a.size]; out+=a.tobytes()
    for q,w in (("",z["weld"]),("f",np.arange(len(z["fp"])))):
        g=lambda n:z[q+n]; r=np.round; ix=g("ix"); put(q+"p","h",r(g("p")*8000)); put(q+"n","b",r(unit(g("n"))*127)); put(q+"kid","h",r(g("kid")*8000)); put(q+"kidn","b",r(smooth_normals(g("kid"),ix,w)*127)); put(q+"tag","h",r(np.clip(g("tag"),-16,16)*2000)); put(q+"skin","B",r(np.clip(np.stack([g("leg"),g("legT"),g("head"),np.full(len(g("leg")),0.7 if q else 1)],1),0,1)*255)); put(q+"bi","B",g("bi"))
        b=r(g("bw")*255); b[:,0]+=255-b.sum(1); put(q+"bw","B",b); put(q+"ix","H",ix)
    put("uv","H",np.round(np.clip(z["uv"],0,1)*65535)); L[k]=E; im=Image.fromarray(np.load(F+"/"+k+".npy")); im.save("tex/dino-"+k+".webp",quality=88,method=6); print(k,len(z["p"]),len(z["ix"]),os.path.getsize("tex/dino-"+k+".webp")//1024,"KB")
open("tex/dinos.bin","wb").write(out); json.dump(L,open("tex/dinos.json","w"),separators=(",",":")); print(len(out)//1024,"KB")
