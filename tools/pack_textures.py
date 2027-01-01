"""
pack_textures.py — squeezes the game's pictures into KTX2 files.
A normal picture (jpg) is small to download, but it gets unpacked to full size in the
graphics chip's memory. A KTX2 picture STAYS squeezed in there, about 4 times smaller,
so an iPad can hold many more of them.

  python tools/pack_textures.py FOLDER_WITH_LIBKTX [names...]
libktx.js and libktx.wasm come from https://github.com/KhronosGroup/KTX-Software/releases
(the Web-libktx zip). It needs Python with Pillow, numpy and playwright.
"""
import sys, base64, time, numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
LIB, ONLY = sys.argv[1], sys.argv[2:]
DINOS = "ankylosaurus brachiosaurus dilophosaurus gallimimus oviraptor pachycephalosaurus parasaurolophus spinosaurus stegosaurus therizinosaurus trex triceratops velociraptor".split()
img = lambda f: np.asarray(Image.open("tex/" + f).convert("RGBA")).astype(np.float32) / 255
def mips(a, kind):
    """every picture comes with smaller and smaller copies of itself, for when it's far away"""
    out = [a]; lin = a.copy()
    if kind == "color": lin[..., :3] **= 2.2
    while max(lin.shape[:2]) > 1:
        h, w = lin.shape[:2]; lin = lin[:h - h % 2 or 1, :w - w % 2 or 1]
        if h > 1: lin = (lin[0::2] + lin[1::2]) / 2
        if w > 1: lin = (lin[:, 0::2] + lin[:, 1::2]) / 2
        q = lin.copy()
        if kind == "color": q[..., :3] **= 1 / 2.2
        if kind == "bumps": n = q[..., :3] * 2 - 1; q[..., :3] = n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-4) * 0.5 + 0.5
        out.append(q)
    return [(np.clip(m, 0, 1) * 255 + 0.5).astype(np.uint8) for m in out]
JOBS = {}      # name: (list of layers, kind, best quality?)
G = ["grass", "path", "cliff", "sand", "forest"]; cols = [img(g + ".jpg") for g in G]
for c in cols: c[..., 3] = c[..., :3] @ np.array([0.3, 0.59, 0.11], np.float32)      # remember how "tall" each dot is
for g, c in zip(G, cols): JOBS["ground-" + g] = ([c], "color", True); JOBS["ground-" + g + "-bumps"] = ([img(g + "-bumps.jpg")], "bumps", True)      # (the game stacks these five on top of each other)
for n in "cliff boulder bark pine palm planks thatch stones cloth hide".split(): JOBS[n] = ([img(n + ".jpg")[::-1]], "color", False); JOBS[n + "-bumps"] = ([img(n + "-bumps.jpg")[::-1]], "bumps", True)
JOBS["fern"] = ([img("fern.webp")], "color", True); JOBS["leafy"] = ([img("leafy.webp")], "color", True); JOBS["tufts"] = ([img("tufts.webp")[::-1]], "color", True)
for d in DINOS: JOBS["dino-" + d] = ([img(f"dino-{d}.webp")[::-1]], "data", True)
JS = """async([levels,w,h,layers,srgb,best,rdo])=>{const K=window.K||(window.K=await createKtxModule()),I=new K.textureCreateInfo();I.vkFormat=srgb?K.VkFormat.R8G8B8A8_SRGB:K.VkFormat.R8G8B8A8_UNORM;I.baseWidth=w;I.baseHeight=h;I.baseDepth=1;I.numDimensions=2;I.numLevels=levels.length;I.numLayers=layers;I.numFaces=1;I.isArray=layers>1;I.generateMipmaps=false;
const T=new K.texture(I,K.TextureCreateStorageEnum.ALLOC_STORAGE);for(let m=0;m<levels.length;m++)for(let y=0;y<layers;y++){const r=T.setImageFromMemory(m,y,0,Uint8Array.from(atob(levels[m][y]),c=>c.charCodeAt(0)));if(r.value)throw 'set '+r.value}
const P=new K.basisParams();P.uastc=best;P.verbose=false;P.threadCount=1;if(best){P.uastcFlags=K.pack_uastc_flag_bits.LEVEL_DEFAULT.value??2;P.uastcRDO=true;P.uastcRDOQualityScalar=rdo;P.uastcRDODictSize=8192;}else{P.compressionLevel=2;P.qualityLevel=255}
let r=T.compressBasis(P);if(r.value)throw 'squeeze '+r.value;if(best){r=T.deflateZstd(19);if(r.value)throw 'zstd '+r.value}const b=T.writeToMemory();T.delete();let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(s)}"""
def route(r):
    u = r.request.url.rsplit("/", 1)[1]
    if u.startswith("libktx"): r.fulfill(body=open(f"{LIB}/{u}", "rb").read(), content_type="application/wasm" if u.endswith("wasm") else "text/javascript")
    else: r.fulfill(body="<script src=/libktx.js></script>", content_type="text/html")
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge", headless=True); p = b.new_page(); p.route("**/*", route); p.goto("http://packer.test/"); p.set_default_timeout(0); total = 0
    for name in ONLY or JOBS:
        layers, kind, best = JOBS[name]; t = time.time(); M = [mips(a, kind) for a in layers]; h, w = layers[0].shape[:2]
        d = base64.b64decode(p.evaluate(JS, [[[base64.b64encode(M[y][m].tobytes()).decode() for y in range(len(M))] for m in range(len(M[0]))], w, h, len(M), kind == "color", best, 1.5 if kind == "bumps" else 1.0]))
        open(f"tex/{name}.ktx2", "wb").write(d); total += len(d); print(f"{name}: {len(d) // 1000} KB, {time.time() - t:.1f}s", flush=True)
    print("total", total // 1000, "KB"); b.close()
