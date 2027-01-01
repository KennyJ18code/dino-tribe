/*
  ================================================================
   volcano.js — SLEEPY VOLCANOES
  ================================================================
  Three volcanoes far away on the horizon. They puff and glow, but
  they never hurt anybody. The biggest one is Old Grumble. He has hiccups!

  Want another one? Add a line to VOLCANOES:
    [x, z, how wide, how tall, how much smoke (0 = none)]
*/
import { photoOf } from "./textures.js";
import { threeSides } from "./kit.js";
import * as THREE from "../lib/three.module.js";
import { TAU, clamp, lerp, smooth, seeded, noise, fbm } from "./world.js";
import { shared } from "./land.js";

export const VOLCANOES = [
  [470, -250, 330, 235, 1],       // the big one behind the plains
  [455, 395, 190, 128, 0.8],      // an island out in the bay
  [-760, 210, 380, 250, 0.6],     // far away in the west
];
const RIM = 0.1;      // how big the hole in the top is (compared to the whole volcano)

// How tall is the volcano at this angle, this far out? (0 = middle, 1 = edge)
function rise(a, r, seed) {
  const gully = noise(Math.cos(a) * 5 + seed, Math.sin(a) * 5) * 0.6 + noise(Math.cos(a) * 13 + seed, Math.sin(a) * 13 + r * 2) * 0.4;       // rain carves long grooves down the sides
  const side = Math.pow(1 - clamp((r - RIM) / (1 - RIM)), 1.75), lip = 1 + noise(Math.cos(a) * 2 + seed, Math.sin(a) * 2) * 0.05;
  if (r < RIM) return lip * lerp(0.8, 1, smooth(0.25, 1, r / RIM));
  return side * lip + gully * 0.1 * r * (1 - r) * 2.4 + fbm(Math.cos(a) * r * 9 + seed, Math.sin(a) * r * 9, 3) * 0.05 * (1 - r);
}
function smokeTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), R = seeded(12);
  for (let i = 0; i < 46; i++) { const a = R(TAU), d = R(34), r = R(12, 30), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(255,255,255,.17)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
  return new THREE.CanvasTexture(c);
}
export function makeVolcanoes(scene) {
  const clear = (m) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <fog_fragment>", THREE.ShaderChunk.fog_fragment.replaceAll("vFogDepth", "(vFogDepth * 0.58)")); }; return m; };      // (a little less haze, so you can see them from home)
  const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, ...(photoOf("cliff", 1024) || {}) }); if (rockMat.map) { rockMat.color.setScalar(3.2); threeSides(rockMat, 0.022); const was = rockMat.onBeforeCompile; clear(rockMat); const haze = rockMat.onBeforeCompile; rockMat.onBeforeCompile = (s) => { was(s); haze(s); }; } else clear(rockMat); const lavaMat = clear(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })), tex = smokeTexture(), puffs = [], col = new THREE.Color();
  VOLCANOES.forEach(([X, Z, W, H, smoke], n) => {
    const A = 120, N = 46, pos = [], color = [], idx = [], seed = n * 9.7 + 2, base = -12, radius = (j) => Math.pow(j / N, 1.25);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= A; i++) {
      const a = (i / A) * TAU, r = radius(j), h = rise(a, r, seed), k = fbm(Math.cos(a) * r * 14, Math.sin(a) * r * 14 + seed, 3); pos.push(X + Math.cos(a) * r * W, base + h * H, Z + Math.sin(a) * r * W);
      col.set("#574943").lerp(new THREE.Color("#7d5344"), clamp(h * 1.5 - 0.7 + k * 0.7)).lerp(new THREE.Color("#47603a"), clamp((0.36 - h + k * 0.32) * 4)).multiplyScalar(0.86 + k * 0.5); if (r < RIM * 0.9) col.set("#3a2420"); color.push(col.r, col.g, col.b);
      if (j < N && i < A) { const p = j * (A + 1) + i, q = p + A + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, rockMat); m.renderOrder = 11; m.matrixAutoUpdate = false; scene.add(m);
    // rivers of lava: bright at the top, dark red at the bottom, each with its own wiggle
    const lp = [], lc = [], li = [], R = seeded(n * 31 + 5), put = (a, r, up) => lp.push(X + Math.cos(a) * r * W, base + rise(a, r, seed) * H + up, Z + Math.sin(a) * r * W);
    for (let s = 0; s < 7; s++) { let a = R(TAU), far = R(0.28, 0.55), w = R(0.05, 0.09); const o = lp.length / 3, M = 34; for (let i = 0; i <= M; i++) { const t = i / M, r = lerp(RIM * 0.93, far, t); a += noise(t * 7 + s * 5, seed) * 0.035; const hw = (w * (1 - t * 0.55) * RIM) / r * 0.5; put(a - hw, r, 5); put(a + hw, r, 5); col.set("#ffb030").lerp(new THREE.Color("#e8380c"), clamp(t * 2.2)).lerp(new THREE.Color("#4a1a10"), clamp(t * 2.4 - 1.35)); for (let q = 0; q < 2; q++) lc.push(col.r, col.g, col.b); if (i < M) { const p = o + i * 2; li.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } } }
    { const o = lp.length / 3; lp.push(X, base + H * 0.9, Z); lc.push(1, 0.75, 0.25); for (let i = 0; i <= 32; i++) { const a = (i / 32) * TAU; lp.push(X + Math.cos(a) * RIM * W * 0.82, base + H * 0.9, Z + Math.sin(a) * RIM * W * 0.82); lc.push(1, 0.36, 0.06); if (i < 32) li.push(o, o + i + 2, o + i + 1); } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute("color", new THREE.Float32BufferAttribute(lc, 3)); lg.setIndex(li); const lava = new THREE.Mesh(lg, lavaMat); lava.renderOrder = 12; lava.matrixAutoUpdate = false; scene.add(lava);
    for (let i = 0; i < Math.round(16 * smoke); i++) { const sp = new THREE.Sprite(clear(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }))); sp.renderOrder = 21; scene.add(sp); puffs.push({ sp, t: i / Math.round(16 * smoke), X, Y: base + H * 0.95, Z, S: H * 0.34, k: R(-1, 1), turn: R(TAU) }); }
  });
  // HIC! A smoke ring pops out of the top. n = 1 for a hiccup, lots for a rainbow
  const rings = [], HOT = ["#ff5a4a", "#ffa23a", "#ffe04a", "#6ade6a", "#5ab4ff", "#b07aff"], big = VOLCANOES[0];
  const burp = (n) => { for (let i = 0; i < n * 14; i++) { const sp = new THREE.Sprite(clear(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color: n > 1 ? HOT[i % 6] : "#fff1dc" }))); sp.renderOrder = 22; scene.add(sp); const a = (i / 14) * TAU; rings.push({ sp, a, t: -(i / 14 | 0) * 0.55, up: n > 1 ? 1.6 + (i % 5) * 0.25 : 1 }); } };
  // every frame: smoke climbs, spreads out and fades. At night it glows orange from underneath.
  const tick = (dt) => {
    for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += dt * 0.28; const t = clamp(q.t), r = 16 + t * 75 * q.up; q.sp.visible = q.t > 0; q.sp.position.set(big[0] + Math.cos(q.a) * r, big[3] * 0.92 + t * 120 * q.up, big[1] + Math.sin(q.a) * r); q.sp.scale.setScalar(34 + t * 55); q.sp.material.opacity = smooth(0, 0.08, t) * (1 - t) * 0.9; if (q.t > 1) { scene.remove(q.sp); q.sp.material.dispose(); rings.splice(i, 1); } }
    const night = shared.uNight.value, glow = 0.85 + Math.sin(shared.uTime.value * 0.7) * 0.15; lavaMat.color.setScalar((0.8 + night * 0.5) * glow);
    for (const p of puffs) { p.t = (p.t + dt * 0.021) % 1; const t = p.t, s = p.S * (0.45 + t * 2.3); p.sp.position.set(p.X + p.k * p.S * 0.25 + t * t * p.S * 3.2, p.Y + t * p.S * 3.4, p.Z + p.k * p.S * 0.2 + t * p.S * 0.8); p.sp.scale.setScalar(s); p.sp.material.rotation = p.turn + t * 0.7; p.sp.material.opacity = smooth(0, 0.12, t) * smooth(1, 0.35, t) * 0.62; const d = lerp(0.84, 0.17, night), hot = smooth(0.3, 0, t) * (0.25 + night * 0.6); p.sp.material.color.setRGB(d + hot * 0.5, d * 0.97 + hot * 0.18, d * 0.96 + hot * 0.02); }
  };
  tick.burp = burp; return tick;
}
