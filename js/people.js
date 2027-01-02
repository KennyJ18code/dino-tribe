/*
  ================================================================
   people.js — CAVE PEOPLE!
  ================================================================
  Builds a person out of soft shapes, from the choices in the character
  creator. CHOICES is the list of everything you can pick. Want purple
  hair or a new kind of fur? Add it here!
*/
import { photoOf } from "./textures.js";
import * as THREE from "../lib/three.module.js";
import { TAU, clamp, lerp, damp, smooth } from "./world.js";
import { V3 } from "./kit.js";
import { sculpted, makeBody, paintFace, isShared, EYE_UP } from "./bodies.js";
import { merge } from "./plants.js";
import { tex, normalTex, plainNoiseCanvas } from "./textures.js";

export const CHOICES = {
  kid: ["boy", "girl"],
  skin: ["#fbe0cf", "#f3c9a8", "#e3ab7f", "#c68a5c", "#9a633e", "#74472b", "#4e2f1f"],
  hair: ["wild", "shaggy", "topknot", "spiky", "curly", "braid", "pigtails", "ponytail", "long", "puffs", "short"],
  hairColor: ["#1d1512", "#3b2417", "#6a4226", "#9a6a3a", "#d3a75c", "#efd698", "#b3502a", "#a8a49c", "#4f8f5a", "#5a7ad8", "#d86aa8"],
  eyes: ["#4a2c18", "#7a5230", "#4f7a3e", "#3f76b0", "#6b7f8c"],
  outfit: ["tunic", "shorts", "skirt", "robe"],
  top: ["#c98a3c", "#d8b06a", "#7a4a2a", "#9a948a", "#ece2cc", "#3c332e", "#a0482a", "#6a8a46"],
  pattern: ["spots", "stripes", "patches", "plain"],
  bottom: ["#5a3a22", "#d8c8a8", "#3a2e28", "#a8703c", "#8a8478", "#8f3f26"],
  boots: ["bare", "fur", "wraps"],
  neck: ["none", "tooth", "shells", "stones"],
  hat: ["none", "bone", "dino", "horns", "leaves", "feathers", "crown", "mushroom", "eggshell", "frill"],
  glasses: ["none", "stripes", "dots", "sun"],
  beard: ["none", "short", "long"],
  height: [0.86, 0.94, 1, 1.08, 1.18],
};
export const START_LOOK = { kid: 0, skin: 2, hair: 0, hairColor: 1, eyes: 0, outfit: 0, top: 0, pattern: 0, bottom: 0, boots: 0, neck: 1, hat: 1, glasses: 0, beard: 0, height: 1 };
export const pickOf = (L, k) => { const list = CHOICES[k], i = L && Number.isInteger(L[k]) ? L[k] : START_LOOK[k]; return list[clamp(i, 0, list.length - 1)]; };
// What a boy or a girl starts out with. You can still change every bit of it afterward!
const anyOf = (k, names) => CHOICES[k].indexOf(names[Math.floor(Math.random() * names.length)]);
export const startAs = (kid) => (CHOICES.kid[kid] === "girl" ? { kid, hair: anyOf("hair", ["pigtails", "long", "puffs"]), outfit: anyOf("outfit", ["tunic", "skirt"]), hat: anyOf("hat", ["leaves", "bone", "none"]), neck: anyOf("neck", ["shells", "stones"]), beard: 0 } : { kid, hair: anyOf("hair", ["short", "spiky", "wild"]), outfit: anyOf("outfit", ["tunic", "shorts"]), hat: anyOf("hat", ["bone", "none", "horns"]), neck: anyOf("neck", ["tooth", "none"]), beard: 0 });
export const PRIZE_HATS = 6;      // hats from this number on are prizes from the mini games
export function randomLook(kid = Math.floor(Math.random() * 2)) { const L = {}; for (const k in CHOICES) L[k] = Math.floor(Math.random() * CHOICES[k].length); L.hat %= 6; Object.assign(L, startAs(kid)); if (Math.random() < 0.5) L.glasses = 0; L.beard = 0; if (L.hairColor > 7) L.hairColor = 1; L.height = Math.floor(Math.random() * 3); return L; }

// ---------- Fur! Thousands of little hairs, with spots or stripes ----------
function furMap(color, pattern) {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), C = new THREE.Color(color), lum = C.getHSL({}).l, dark = C.clone().multiplyScalar(lum < 0.16 ? 2.6 : 0.32).getStyle(), shade = (k) => C.clone().multiplyScalar(k).getStyle(), R = Math.random; g.fillStyle = color; g.fillRect(0, 0, 256, 256);
  const blob = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 9; i++) { const a = (i / 9) * TAU, q = r * (0.72 + 0.4 * Math.abs(Math.sin(i * 7.3 + x))); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
  for (let i = 0; i < 12; i++) blob(R() * 256, R() * 256, 30, shade(0.9 + R() * 0.22));
  if (pattern === "spots") for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { const a = x * 44 + (y % 2) * 22 + R() * 12, b = y * 52 + 20 + R() * 12; blob(a, b, 15, dark); blob(a + 1, b, 7, shade(0.72)); }
  if (pattern === "stripes") { g.strokeStyle = dark; g.lineCap = "round"; for (let i = 0; i < 9; i++) { const y = i * 30 + 8; for (let q = 0; q < 2; q++) { g.lineWidth = 9 + R() * 5; g.beginPath(); const x = q * 128 + (i % 2) * 50; g.moveTo(x, y); g.quadraticCurveTo(x + 44, y + 16, x + 92, y - 4); g.stroke(); } } }
  if (pattern === "patches") for (let i = 0; i < 8; i++) blob(R() * 256, R() * 256, 24 + R() * 18, i % 2 ? dark : shade(1.6));
  for (let i = 0; i < 5200; i++) { const x = R() * 256, y = R() * 256; g.strokeStyle = R() < 0.5 ? "rgba(255,240,210,.17)" : "rgba(20,10,4,.2)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R() * 5 - 2.5, y + 5 + R() * 7); g.stroke(); }
  return tex(c);
}
// Cut the edge of a piece of fur into jagged zigzags, like a cave person did it with a sharp rock.
// high(a) says how tall it is at each angle around you. Anything above that tucks in and hides.
function wrapOf(rings, high, low) {
  const g = limb(rings, 44), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), top = high ? high(a) : 9, bot = low ? low(a) : -9; if (y > top) p.setXYZ(i, x * 0.8, top, z * 0.8); else if (y < bot) p.setXYZ(i, x * 0.97, bot, z * 0.97); } g.computeVertexNormals(); return g;
}
const zig = (a, n, size) => Math.abs(((a * n) / TAU % 1 + 1) % 1 - 0.5) * 2 * size;      // 0 up to size and back, n times around
// A soft tube with an oval shape. rings: [x, y, z, wide, deep]
function limb(rings, sides = 14) {
  const pos = [], uv = [], idx = []; const n = rings.length;
  // extra rings at both ends round off the tips
  const R = []; const cap = (r, d) => { for (const a of [0.02, 0.5, 0.82]) R.push([r[0], r[1] + d * Math.sqrt(1 - a * a) * Math.min(r[3], r[4]) * 0.8, r[2], r[3] * a, r[4] * a]); };
  const dir = Math.sign(rings[n - 1][1] - rings[0][1]) || 1; cap(rings[0], -dir); for (const r of rings) R.push(r); const e = R.length; cap(rings[n - 1], dir); const tail = R.splice(e); tail.reverse(); R.push(...tail);
  R.forEach((r, i) => { for (let s = 0; s <= sides; s++) { const a = (s / sides) * TAU; pos.push(r[0] + Math.sin(a) * r[3], r[1], r[2] + Math.cos(a) * r[4]); uv.push((s / sides) * 2, r[1] * 4); if (i < R.length - 1 && s < sides) { const k = i * (sides + 1) + s; if (dir > 0) idx.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1); else idx.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b).scale(sx, sy, sz).translate(x, y, z);

// ---------- The head: a ball, pushed and pulled into a face ----------
function headShape(girl) {      // boys get a wider jaw, girls a rounder face with a small chin
  const g = new THREE.SphereGeometry(1, 44, 34), p = g.attributes.position, v = V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); let { x, y, z } = v; const front = smooth(0, 0.8, z);
    let w = 0.098, h = 0.12, d = 0.108; if (y < 0) { const t = -y; w *= 1 - (girl ? 0.27 : 0.1) * t * t; d *= 1 - 0.13 * t * t; }                     // narrower toward the chin
    const cheek = Math.exp(-((Math.abs(x) - 0.5) ** 2 + (y + 0.24) ** 2) * 9) * front; x *= 1 + cheek * (girl ? 0.09 : 0.05); z *= 1 + cheek * 0.07;
    const nose = Math.exp(-(x * x * 46 + (y + 0.13) ** 2 * 30)) * front, sock = Math.exp(-((Math.abs(x) - 0.37) ** 2 * 26 + (y - 0.08) ** 2 * 40)) * front, chin = Math.exp(-(x * x * 9 + (y + 0.86) ** 2 * 18)) * smooth(-0.2, 0.5, z), lips = Math.exp(-(x * x * 14 + (y + 0.47) ** 2 * 90)) * front;
    const wing = Math.exp(-((Math.abs(x) - 0.1) ** 2 * 190 + (y + 0.2) ** 2 * 130)) * front, tip = Math.exp(-(x * x * 120 + (y + 0.17) ** 2 * 90)) * front; z += nose * 0.1 + wing * 0.05 + tip * 0.1 - sock * 0.085 + chin * 0.12 + lips * 0.035; y -= nose * 0.02; if (y > 0.5 && z > 0) z *= 1 - (y - 0.5) * 0.1;
    p.setXYZ(i, x * w, y * h, z * d);
  }
  g.computeVertexNormals(); return g;
}
function faceMap(skin, L) {       // rosy cheeks, freckles, lips and eyebrows, painted on
  const girl = pickOf(L, "kid") === "girl", c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d"), s = new THREE.Color(skin), hsl = s.getHSL({}); g.fillStyle = skin; g.fillRect(0, 0, 512, 512);
  const at = (x, y) => { const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), ph = Math.atan2(z, -x); return [((ph / TAU) % 1) * 512, (Math.acos(y) / Math.PI) * 512]; };
  const blush = (x, y, r, col) => { const [a, b] = at(x, y), q = g.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); g.fillStyle = q; g.fillRect(a - r, b - r, r * 2, r * 2); };
  for (const e of [-1, 1]) { blush(e * 0.5, -0.27, 46, girl ? "rgba(236,84,92,.34)" : "rgba(220,100,76,.1)"); } blush(0, -0.16, 22, "rgba(225,96,76,.13)");
  if (hsl.l > 0.66) for (let i = 0; i < 26; i++) { const x = (Math.random() - 0.5) * 1.1, [a, b] = at(x, -0.14 - Math.random() * 0.17); g.fillStyle = "rgba(160,90,50,.3)"; g.beginPath(); g.arc(a, b, 1.4, 0, TAU); g.fill(); }
  const m = (x, y) => at(x, y); g.lineCap = "round"; g.lineJoin = "round"; const lip = girl ? `hsl(354 52% ${hsl.l * 68}%)` : `hsl(${hsl.h * 360 - 6} 34% ${hsl.l * 80}%)`;
  { const a = m(-0.24, -0.43), b = m(0, -0.53), e = m(0.24, -0.43), t = m(0, -0.465); g.fillStyle = lip; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(b[0], b[1] + 12, ...e); g.quadraticCurveTo(t[0], t[1] + 2, ...a); g.fill(); g.strokeStyle = "rgba(90,30,24,.65)"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(t[0], t[1] + 10, ...e); g.stroke(); }
  g.strokeStyle = new THREE.Color(pickOf(L, "hairColor")).multiplyScalar(0.72).getStyle(); g.lineWidth = girl ? 4.5 : 12; for (const e of [-1, 1]) { const a = m(e * (girl ? 0.22 : 0.17), girl ? 0.3 : 0.25), b = m(e * 0.4, girl ? 0.41 : 0.32), q = m(e * (girl ? 0.56 : 0.6), girl ? 0.27 : 0.25); g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(b[0], b[1] - 3, ...q); g.stroke(); }
  const paint = pickOf(L, "glasses"), line = (x0, y0, x1, y1, col, w = 9) => { const a = m(x0, y0), b = m(x1, y1); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
  for (const e of [-1, 1]) { if (paint === "stripes") for (let i = 0; i < 3; i++) line(e * 0.42, -0.08 - i * 0.11, e * 0.66, -0.05 - i * 0.11, i % 2 ? "#f4ead2" : "#b23a22", 8); if (paint === "dots") for (let i = 0; i < 4; i++) { const [a, b] = m(e * (0.34 + i * 0.1), -0.06 - Math.sin(i) * 0.08); g.fillStyle = "#f4ead2"; g.beginPath(); g.arc(a, b, 5.5, 0, TAU); g.fill(); } }
  if (paint === "sun") { const [a, b] = m(0, 0.5); g.fillStyle = "#d89a2a"; g.beginPath(); g.arc(a, b, 9, 0, TAU); g.fill(); g.strokeStyle = "#d89a2a"; g.lineWidth = 3.5; for (let i = 0; i < 8; i++) { const q = (i / 8) * TAU; g.beginPath(); g.moveTo(a + Math.cos(q) * 12, b + Math.sin(q) * 12); g.lineTo(a + Math.cos(q) * 19, b + Math.sin(q) * 19); g.stroke(); } }
  return tex(c, { repeat: false });
}
// An eyeball: white, with little red threads at the edges, and an iris made of hundreds of thin lines
function eyeMap(color, r = 41) {        // r: how big the colored part is
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d"), C = new THREE.Color(color), shade = (k) => C.clone().multiplyScalar(k).getStyle(), X = 256, Y = 128, p = r * 0.37;
  const w = g.createRadialGradient(X, Y, r, X, Y, 118); w.addColorStop(0, "#f3efe9"); w.addColorStop(0.6, "#e6dcd4"); w.addColorStop(1, "#d3a99c"); g.fillStyle = w; g.fillRect(0, 0, 512, 256);
  const q = g.createRadialGradient(X, Y, 8, X, Y, r + 3); q.addColorStop(0, shade(1.5)); q.addColorStop(0.55, shade(1)); q.addColorStop(0.86, shade(0.55)); q.addColorStop(1, "rgba(20,14,12,0)"); g.fillStyle = q; g.beginPath(); g.arc(X, Y, r + 3, 0, TAU); g.fill();
  for (let i = 0; i < 130; i++) { const a = Math.random() * TAU, r1 = 15 + Math.random() * 8, r2 = r - 3 - Math.random() * 9; g.strokeStyle = Math.random() < 0.55 ? "rgba(255,245,220,.24)" : "rgba(10,8,8,.25)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(X + Math.cos(a) * r1, Y + Math.sin(a) * r1); g.lineTo(X + Math.cos(a) * r2, Y + Math.sin(a) * r2); g.stroke(); }
  g.fillStyle = "#070506"; g.beginPath(); g.arc(X, Y, p, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.arc(X + 12, Y - 13, 5.5, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.arc(X - 11, Y + 13, 4, 0, TAU); g.fill();
  return tex(c, { repeat: false });
}
// Strands of hair: light and dark streaks that run from the roots to the ends
function strands() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d"); g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 420; i++) { const x = Math.random() * 256, v = Math.random() < 0.55 ? 40 : 255; g.fillStyle = `rgba(${v},${v},${v},${0.05 + Math.random() * 0.2})`; g.fillRect(x, 0, 0.6 + Math.random() * 1.8, 64); }
  return tex(c);
}
// Skin isn't plastic: a little sunlight goes in, bounces around, and comes back out red
// (that's why your ears glow when the sun is behind you)
function alive(m) {
  m.customProgramCacheKey = () => "skin" + (m.map ? 1 : 0);
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", /* glsl */`
    #if NUM_DIR_LIGHTS > 0
    { vec3 L0 = directionalLights[0].direction, V0 = normalize(vViewPosition); float nl = dot(normal, L0), rim = pow(1.0 - max(dot(normal, V0), 0.0), 3.0);
      outgoingLight += diffuseColor.rgb * directionalLights[0].color * (vec3(1.0, 0.3, 0.16) * 0.085 * smoothstep(-0.55, 0.05, nl) * smoothstep(0.6, 0.05, nl) + vec3(1.0, 0.72, 0.6) * 0.05 * rim); }
    #endif
    #include <opaque_fragment>`); };
  return m;
}

// ---------- Hair ----------
function hairShape(style, hatOn, boy) {
  const out = [], cap = (top, front, back, puff = 1.07, rough = 0.012) => {       // covers the head above a wavy hairline
    const g = new THREE.SphereGeometry(1, 40, 26), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const fr = smooth(-0.15, 0.75, z), line = lerp(back, front, fr) + Math.sin(x * 9) * 0.03 * fr, k = y < line ? 0.86 : puff + rough / 0.1 * (Math.sin(x * 31 + y * 9) * 0.25 + Math.sin(z * 27 - y * 13) * 0.25) * smooth(line, line + 0.3, y); if (y < 0) { const t = -y; x *= 1 - 0.21 * t * t; z *= 1 - 0.13 * t * t; } p.setXYZ(i, x * 0.098 * k, y * 0.12 * k + (hatOn && y > 0.6 ? -0.006 : 0), z * 0.108 * k); }
    g.computeVertexNormals(); out.push(g); void top;
  };
  const lock = (pts, r, sides = 9) => out.push(limb2(pts, r, sides));
  const back = (len, wide, curl = 0) => { for (let i = -4; i <= 4; i++) { const a = (i / 4) * 1.5, x = Math.sin(a) * 0.088, z = -Math.cos(a) * 0.096; lock([[x * 0.9, 0.06, z * 0.9], [x * 1.12, -0.02, z * 1.12], [x * wide, -0.02 - len * 0.5, z * 1.05 - 0.006], [x * wide + Math.sin(i * 2.1) * curl, -0.02 - len, z * 0.9 + curl]], [0.026, 0.034, 0.031, 0.007]); } };
  const fringe = () => { if (boy) { for (let i = 0; i < 7; i++) { const x = -0.06 + i * 0.02, up = hatOn ? 0 : 1; lock([[x * 0.9, 0.088, 0.066], [x * 1.05 + 0.006, 0.106 + up * 0.014, 0.096], [x * 1.1 + 0.02, 0.112 + up * (0.034 + Math.sin(i * 2.3) * 0.008), 0.1]], [0.017, 0.017, 0.003]); } return; }      // boys: swept up at the front
    for (let i = 0; i < 6; i++) { const x = -0.06 + i * 0.024; lock([[x * 0.7, 0.108, 0.05], [x * 1.05, 0.088, 0.096], [x * 1.25 + 0.008, 0.05, 0.108]], [0.018, 0.018, 0.004]); } };
  if (style === "wild" || style === "shaggy") {      // never, ever brushed
    cap(1, 0.44, -0.4, 1.12, 0.02); const long = style === "shaggy" ? 1.5 : 1; for (let i = 0; i < 46; i++) { const t = i / 46, y = 1 - t * 1.32, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, x = Math.cos(a) * q, z = Math.sin(a) * q; if (z > 0.35 && y < 0.5) continue; if (hatOn && boy && Math.abs(x) > 0.5 && z > -0.5) continue; const out2 = 1.3 + Math.sin(i * 5.1) * 0.12, drop = (0.03 + t * 0.07) * long; lock([[x * 0.095, y * 0.115, z * 0.102], [x * 0.1 * out2, y * 0.13 + 0.004, z * 0.11 * out2], [x * 0.108 * out2 + Math.sin(i * 3) * 0.02, y * 0.13 - drop + (hatOn ? 0 : 0.024 * y), z * 0.116 * out2]], [0.025, 0.024, 0.002], 7); } fringe();
  }
  else if (style === "topknot") { cap(1, 0.42, -0.34, 1.08); if (!hatOn) { lock([[0, 0.115, -0.015], [0, 0.17, -0.02], [0, 0.2, -0.03]], [0.026, 0.02, 0.03], 10); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; lock([[0, 0.185, -0.025], [Math.cos(a) * 0.04, 0.225, -0.03 + Math.sin(a) * 0.04], [Math.cos(a) * 0.085, 0.19 + Math.sin(i * 4) * 0.02, -0.03 + Math.sin(a) * 0.085]], [0.016, 0.018, 0.002], 6); } } fringe(); }
  else if (style === "buzz") cap(1, 0.42, -0.25, 1.022, 0.003);
  else if (style === "short") { cap(1, boy ? 0.5 : 0.4, boy ? -0.16 : -0.32, boy ? 1.06 : 1.1); fringe(); }
  else if (style === "spiky") { cap(1, 0.42, -0.3, 1.07); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26) * 1.25, x = Math.sin(q) * Math.cos(a), z = Math.sin(q) * Math.sin(a), y = Math.cos(q); lock([[x * 0.09, y * 0.11, z * 0.1], [x * 0.128, y * 0.15 + 0.008, z * 0.135 + 0.008]], [0.024, 0.002]); } }
  else if (style === "curly" || style === "puffs") { const py = hatOn ? -0.035 : 0.108, px = hatOn ? 0.108 : 0.086;
    cap(1, 0.4, -0.3, style === "puffs" ? 1.04 : 1.1); const N = style === "puffs" ? 0 : 86; for (let i = 0; i < N; i++) { const t = i / N, y = 1 - t * 1.28, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, x = Math.cos(a) * q, z = Math.sin(a) * q; if (z > 0.42 && y < 0.46) continue; out.push(ball(0.025, x * 0.105, y * 0.128, z * 0.113, 1, 1, 1, 9, 7)); }
    if (style === "puffs") for (const g of [-1, 1]) for (let i = 0; i < 34; i++) { const y = 1 - (i / 33) * 2, q = Math.sqrt(1 - y * y), a = i * 2.4; out.push(ball(0.025, g * px + Math.cos(a) * q * 0.042, py + y * 0.042, -0.02 + Math.sin(a) * q * 0.042, 1, 1, 1, 8, 6)); }
  }
  else { cap(1, 0.42, style === "bob" || style === "long" ? -0.1 : -0.34, 1.09); fringe();
    if (style === "bob") back(0.1, 1.2); if (style === "long") back(0.23, 1.15, 0.006);
    if (style === "ponytail") { lock([[0, 0.04, -0.1], [0, 0.045, -0.155], [0, -0.04, -0.175], [0.006, -0.15, -0.15]], [0.02, 0.036, 0.034, 0.004], 12); }
    if (style === "pigtails") for (const g of [-1, 1]) lock([[g * 0.088, 0.0, -0.035], [g * 0.135, 0.0, -0.045], [g * 0.148, -0.08, -0.04], [g * 0.128, -0.165, -0.03]], [0.016, 0.031, 0.029, 0.004], 11);
    if (style === "braid") for (let i = 0; i < 9; i++) out.push(ball(0.027 - i * 0.0014, (i % 2 ? 1 : -1) * 0.007, -0.035 - i * 0.027, -0.113 + Math.min(i, 3) * 0.004, 1.1, 0.85, 0.85, 10, 8));
    if (style === "bun") out.push(hatOn ? ball(0.045, 0, -0.01, -0.125) : ball(0.05, 0, 0.135, -0.045, 1, 0.88, 1)); }
  if (hatOn) for (const g of out) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), far = Math.hypot(x / 0.1, y / 0.12, z / 0.108), k = lerp(1, 1 / Math.max(1, far), smooth(0.035, 0.065, y)); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); }
  return merge(out.map((g) => { if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }));
}
function limb2(pts, radii, sides) {      // a tube that follows a curve
  const c = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), n = (pts.length - 1) * 4, pos = [], idx = [], uv = [], f = c.computeFrenetFrames(n);
  for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), q = t * (radii.length - 1), a = Math.floor(q), r = lerp(radii[a], radii[Math.min(radii.length - 1, a + 1)], smooth(0, 1, q - a)); for (let s = 0; s <= sides; s++) { const w = (s / sides) * TAU, cs = Math.cos(w) * r, sn = Math.sin(w) * r; pos.push(p.x + f.normals[i].x * cs + f.binormals[i].x * sn, p.y + f.normals[i].y * cs + f.binormals[i].y * sn, p.z + f.normals[i].z * cs + f.binormals[i].z * sn); uv.push(s / sides, t); if (i < n && s < sides) { const k = i * (sides + 1) + s; idx.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const COMMON = {}; const share = (k, f) => COMMON[k] || (COMMON[k] = f());

// ================================================================
//  PUTTING A PERSON TOGETHER
// ================================================================
// The joints, in meters, for someone 1.3 m tall. Each part hangs from the one before it.
const HIP = 0.62, CHEST = 0.2, NECK = 0.212, THIGH = 0.29, SHIN = 0.28, UP = 0.2, FORE = 0.185;
export function buildPerson(L) {
  const girl = pickOf(L, "kid") === "girl", vest = !girl && pickOf(L, "outfit") === "tunic", wide = girl ? 0.94 : 1.12, group = new THREE.Group(), J = {}, own = [], mat = (o) => { const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.8 }, o)); own.push(m); return m; };
  const skinC = pickOf(L, "skin"), skin = alive(mat({ color: skinC, roughness: 0.58 })), hat = pickOf(L, "hat"), feet0 = pickOf(L, "boots"), face = sculpted() ? null : alive(mat({ map: faceMap(skinC, L), roughness: 0.55 })), cloth = share("clothN", () => normalTex(plainNoiseCanvas("#808080", 0.4, 3), 0.8));
  const top = mat({ map: furMap(pickOf(L, "top"), pickOf(L, "pattern")), roughness: 1, side: THREE.DoubleSide }); top.normalMap = share("furN", () => { const h = photoOf("hide"); return h ? h.normalMap : normalTex(furMap("#808080", "plain").image, 1.5); }); const botC = pickOf(L, "bottom"), bottom = mat({ map: furMap(botC, "plain"), normalMap: top.normalMap, roughness: 1, side: THREE.DoubleSide }), rope = share("rope", () => new THREE.MeshStandardMaterial({ color: "#b8935a", roughness: 1 })), bone = share("bone", () => new THREE.MeshStandardMaterial({ color: "#efe4c8", roughness: 0.6 })), hair = mat({ color: pickOf(L, "hairColor"), map: share("strands", strands), normalMap: share("strandsN", () => normalTex(strands().image, 1.6)), roughness: 0.5 }), outfit = pickOf(L, "outfit"), eyeM = mat({ map: eyeMap(pickOf(L, "eyes"), sculpted() ? 52 : 41), roughness: 0.08 }), lash = mat({ color: "#1c120c", roughness: 0.9 }), brass = share("brass", () => new THREE.MeshStandardMaterial({ color: "#d8b048", metalness: 0.8, roughness: 0.3 }));
  const dress = () => {      // who wears what (the names are sculpted pieces, see bodies.js)
    const c = (m) => { m.vertexColors = true; m.side = THREE.FrontSide; return m; }, pants = ["furshorts" + (girl ? "G" : "B"), bottom]; for (const m of [skin, top, bottom, hair, lash]) c(m);
    const wear = { tunic: girl ? [["one", top], ["furskirt", top]] : [["vest", top], pants], shorts: [["one", top], pants], skirt: [["one", top], ["furskirt", bottom]], robe: [["robe", top], ["furlong", top]] }[outfit], rope2 = mat({ color: "#b8935a", roughness: 1, vertexColors: true }); if (feet0 === "fur") wear.push(["furboots", bottom]); if (feet0 === "wraps") wear.push(["wraps", rope2]);
    hair.color.multiplyScalar(1.15); const bare = alive(mat({ color: skinC, roughness: 0.58 })), face = alive(c(mat({ map: paintFace(skinC, pickOf(L, "hairColor"), girl, { paint: pickOf(L, "glasses") }), roughness: 0.55 })));
    return makeBody({ girl, out: girl ? -0.006 : 0.012 + Math.max(0, pickOf(L, "height") - 1) * 0.08, face, body: skin, show: "1235" + (feet0 === "fur" ? "" : "6"), wear, legs: { tunic: girl ? 0.425 : 0.35, skirt: 0.425, shorts: girl ? 0.425 : 0.35, robe: 0.35 }[outfit], under: outfit !== "shorts" && !(outfit === "tunic" && !girl) ? ["furshorts" + (girl ? "G" : "B"), bottom] : null, hair: pickOf(L, "hair"), hairMat: hair, lash, eye: eyeM, lid: bare, hat: hat !== "none" && hat !== "bone" && hat !== "leaves" && hat !== "feathers" });
  };
  const joint = (name, parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); J[name] = g; return g; }, put = (j, geo, m) => { const q = new THREE.Mesh(geo, m); q.castShadow = true; q.receiveShadow = true; j.add(q); return q; };
  // The sculpted pieces, if they loaded. Otherwise we make a simpler person out of tubes and balls
  const B = sculpted() ? dress() : null; if (B) { Object.assign(J, B.J); group.add(B.group); }
  const hips = B ? J.hips : joint("hips", group, 0, HIP, 0), chest = B ? J.chest : joint("chest", hips, 0, CHEST, 0), neck = B ? J.neck : joint("neck", chest, 0, NECK, 0), head = B ? B.deco : joint("head", neck, 0, 0.034, 0.006);
  if (!B) {
  // body: skin, with fur wrapped around it. One shoulder is bare, and the edges are all zigzags.
  const waist = [[0, -0.05, 0, 0.11, 0.086], [0, 0.03, 0, 0.113, 0.086], [0, 0.11, 0, 0.1, 0.076]], ribs = [[0, -0.13, 0, 0.102, 0.078], [0, -0.03, 0, 0.11, 0.082], [0, 0.08, 0, 0.12, 0.083], [0, 0.135, 0, 0.121, 0.077], [0, 0.166, 0, 0.1, 0.067], [0, 0.188, 0, 0.062, 0.052]].map((r, i) => [r[0], r[1], r[2], r[3] * lerp(1, wide, Math.min(1, i / 2)), r[4]]), fat = (R, o) => { const out = []; for (let i = 0; i < R.length - 1; i++) for (let q = 0; q < 5; q++) out.push(R[i].map((v, n) => lerp(v, R[i + 1][n], q / 5) + (n > 2 ? o : 0))); return [...out, R[R.length - 1].map((v, n) => v + (n > 2 ? o : 0))]; };
  put(hips, limb(waist), bottom); put(chest, limb(ribs, 20), skin); put(neck, limb([[0, -0.03, 0, 0.037, 0.037], [0, 0.05, 0.004, 0.035, 0.036]]), skin);
  put(chest, wrapOf(fat(ribs, 0.0085), outfit === "robe" ? (a) => 0.17 + zig(a, 9, 0.01) : vest ? (a) => 0.172 - Math.max(0, 1 - Math.abs(a) / 0.62) * 0.115 + zig(a, 15, 0.008) : (a) => 0.115 + Math.sin(a) * 0.085 - zig(a, 11, 0.02)), top);
  for (const g of outfit === "robe" || vest ? [-1, 1] : [1]) for (let i = 0; i < 9; i++) { const t = i / 8 - 0.5; put(chest, ball(0.024 - Math.abs(t) * 0.012, g * (0.088 + Math.cos(t * 3) * 0.008) * wide, 0.15 + Math.cos(t * 3) * 0.035, t * 0.15, 1.1, 0.85, 1.1, 9, 7), bottom); }      // a fluffy shoulder
  // the skirt part (long for a robe, short for shorts)
  const pants = outfit === "shorts" || (!girl && outfit === "tunic"), len = pants ? (girl ? -0.045 : -0.005) : { tunic: -0.16, skirt: -0.14, robe: -0.27 }[outfit], flare = outfit === "robe" ? 0.165 : 0.158, SK = []; for (let i = 0; i <= 12; i++) { const t = i / 12; SK.push([0, lerp(0.085, len - 0.05, t), 0, lerp(0.113, flare, Math.pow(t, 0.8)), lerp(0.089, flare * 0.9, Math.pow(t, 0.8))]); } SK.reverse();
  { const s = wrapOf(SK, null, (a) => len - zig(a, 10, 0.05)); J.skirt = put(hips, s, outfit === "skirt" || outfit === "shorts" ? bottom : top); }
  }
  put(hips, new THREE.TorusGeometry(B ? 0.114 : 0.108, 0.0095, 8, 30).scale(1, 0.8, 1.5).rotateX(Math.PI / 2).translate(0, 0.082, 0), rope); put(hips, limb2([[0.03, 0.08, 0.092], [0.045, 0.03, 0.108], [0.038, -0.03, 0.12]], [0.006, 0.006, 0.004], 6), rope); put(hips, limb2([[-0.024, 0.088, 0.1], [0.024, 0.076, 0.1]], [0.007, 0.007], 7), bone); for (const g of [-1, 1]) for (const q of [-1, 1]) put(hips, ball(0.009, g * 0.027, 0.082 - g * 0.006 + q * 0.006, 0.1, 1, 1, 1, 8, 6), bone);
  // necklaces
  const neckl = pickOf(L, "neck"); if (neckl !== "none") { const ring = (a) => [Math.sin(a) * 0.078, 0.158 - Math.cos(a) * 0.045, Math.cos(a) * 0.066 + 0.018]; put(chest, limb2([-3, -2.2, -1.3, -0.5, 0.5, 1.3, 2.2, 3].map(ring), [0.0035, 0.0035], 5), rope); const bead = mat({ color: neckl === "shells" ? "#f0c8b4" : "#4a9a9a", roughness: 0.3 }); for (let i = -3; i <= 3; i++) { const [x, y, z] = ring(i * 0.3); if (neckl === "tooth") put(chest, new THREE.ConeGeometry(0.008, i ? 0.026 : 0.042, 8).rotateX(Math.PI).translate(x, y - (i ? 0.013 : 0.021), z + 0.005), bone); else put(chest, ball(neckl === "shells" ? 0.011 : 0.0105, x, y - 0.004, z + 0.004, 1, neckl === "shells" ? 1.1 : 1, 0.7, 10, 8), i % 2 && neckl === "stones" ? bone : bead); } }
  if (!B) {
  // arms and legs
  for (const [n, g] of [["L", 1], ["R", -1]]) {
    const a = joint("arm" + n, chest, g * 0.118 * wide, 0.139, 0), f = joint("fore" + n, a, 0, -UP, 0), h = joint("hand" + n, f, 0, -FORE, 0);
    put(a, limb([[g * -0.008, 0.008, 0, 0.033, 0.039], [0, -0.03, 0, 0.036, 0.038], [0, -0.07, 0, 0.034, 0.035], [0, -0.118, 0, 0.031, 0.031]]), skin); put(a, limb([[0, -0.1, 0, 0.03, 0.03], [0, -UP, 0, 0.027, 0.027]]), skin); put(f, limb([[0, 0, 0, 0.0275, 0.0275], [0, -0.08, 0, 0.027, 0.026], [0, -FORE, 0, 0.0195, 0.0185]]), skin);
    put(h, ball(0.03, 0, -0.035, 0.002, 0.62, 1.15, 0.95, 14, 10), skin); for (let i = 0; i < 4; i++) put(h, limb([[0, -0.055, -0.02 + i * 0.0135, 0.0078, 0.0072], [g * -0.006, -0.088 + Math.abs(i - 1.5) * 0.004, -0.02 + i * 0.0135, 0.0066, 0.0064]], 7), skin); put(h, limb([[0, -0.02, 0.025, 0.0085, 0.0085], [g * -0.004, -0.055, 0.037, 0.0072, 0.0072]], 7), skin);
    const t = joint("leg" + n, hips, g * 0.056, -0.02, 0), s = joint("shin" + n, t, 0, -THIGH, 0), ft = joint("foot" + n, s, 0, -SHIN, 0);
    put(t, limb([[0, 0.01, 0, 0.06, 0.066], [0, -0.14, 0, 0.052, 0.056], [0, -THIGH, 0, 0.043, 0.045]]), skin); if (pants) put(t, wrapOf((girl ? [[0, -0.2, 0, 0.066, 0.072], [0, -0.14, 0, 0.066, 0.072], [0, -0.06, 0, 0.066, 0.073], [0, 0.02, 0, 0.064, 0.072]] : [[0, -0.27, 0, 0.0525, 0.06], [0, -0.2, 0, 0.055, 0.063], [0, -0.12, 0, 0.059, 0.067], [0, -0.05, 0, 0.063, 0.071], [0, 0.02, 0, 0.064, 0.072]]), null, (a) => (girl ? -0.13 : -0.225) - zig(a, 7, girl ? 0.035 : 0.028)), bottom);
    put(s, limb([[0, 0, 0, 0.0425, 0.0445], [0, -0.1, -0.004, 0.04, 0.043], [0, -0.2, 0, 0.033, 0.035], [0, -0.27, 0, 0.028, 0.032]]), skin);
    const feet = pickOf(L, "boots"); put(ft, ball(0.046, 0, -0.022, 0.03, 0.86, 0.66, 1.7, 18, 12), feet === "fur" ? bottom : skin);
    if (feet !== "fur") for (let i = 0; i < 5; i++) put(ft, ball(0.0125 - i * 0.0011, g * (-0.022 + i * 0.0115), -0.03, 0.097 - i * i * 0.0022, 0.9, 0.85, 1.25, 8, 6), skin);      // ten little toes
    if (feet === "fur") { for (const [y, n, r2] of [[-0.17, 13, 0.046], [-0.2, 12, 0.042]]) for (let i = 0; i < n; i++) { const q = (i / n) * TAU; put(s, limb2([[Math.cos(q) * r2 * 0.8, y + 0.012, Math.sin(q) * r2 * 0.85], [Math.cos(q) * r2 * 1.1, y, Math.sin(q) * r2 * 1.12], [Math.cos(q) * r2 * 1.12, y - 0.034, Math.sin(q) * r2 * 1.14]], [0.012, 0.013, 0.002], 5), bottom); } put(s, limb([[0, -0.17, 0, 0.04, 0.043], [0, -0.28, 0, 0.037, 0.042]]), bottom); }
    if (feet === "wraps") for (let i = 0; i < 5; i++) put(s, new THREE.TorusGeometry(0.039 - i * 0.0012, 0.0058, 6, 18).rotateX(Math.PI / 2 + (i % 2 ? 0.3 : -0.3)).translate(0, -0.15 - i * 0.026, 0), rope);
    a.scale.set(girl ? 1.02 : 1.24, 1, girl ? 1.02 : 1.24); t.scale.set(girl ? 1.02 : 1.14, 1, girl ? 1.02 : 1.14);      // sturdy cave kid arms and legs
    // ears and eyes
    put(head, ball(0.022, g * 0.099, 0.108, -0.004, 0.45, 1.1, 0.8, 12, 10), skin); const e = joint("eye" + n, head, g * 0.0365, 0.131, 0.0815); put(e, new THREE.SphereGeometry(0.0205, 28, 20).rotateY(-Math.PI / 2), eyeM).castShadow = false; const lid = joint("lid" + n, e, 0, 0, 0); put(lid, new THREE.SphereGeometry(0.0218, 24, 12, 0, TAU, 0, Math.PI / 2), skin); put(lid, new THREE.TorusGeometry(0.0219, girl ? 0.0019 : 0.0009, 5, 22, Math.PI).rotateX(Math.PI / 2), lash).castShadow = false; if (girl) for (let i = 0; i < 4; i++) { const q = 0.42 + i * 0.3, x = g * Math.cos(q), z = Math.sin(q); put(lid, limb2([[x * 0.0215, 0, z * 0.0215], [x * 0.0265, 0.001, z * 0.0265], [x * 0.0305, 0.0045, z * 0.029]], [0.0013, 0.001, 0.0003], 5), lash).castShadow = false; } lid.rotation.x = -0.62; const low = put(e, new THREE.SphereGeometry(0.0214, 24, 10, 0, TAU, Math.PI / 2, Math.PI / 2), skin); low.rotation.x = 0.5;      // an upper and a lower eyelid
  }
  put(head, share(girl ? "headG" : "headB", () => headShape(girl)).clone().translate(0, 0.12, 0), face);
  const HG = hairShape(pickOf(L, "hair"), hat !== "none", !girl); HG.translate(0, 0.12, 0); J.hair = put(head, HG, hair);
  }
  const beard = pickOf(L, "beard"); if (beard !== "none") { const long = beard === "long" ? 0.15 : 0.05, out = []; for (let r2 = 0; r2 < 2; r2++) for (let i = -5; i <= 5; i++) { const a = i * 0.25, x = Math.sin(a) * 0.086, z = Math.cos(a) * 0.09, d = long * (1 - Math.abs(i) * 0.1) * (1 - r2 * 0.35); out.push(limb2([[x, 0.072 - r2 * 0.02 + Math.abs(i) * 0.008, z * 0.9], [x * 1.06, 0.045 - r2 * 0.018, z * 1.12], [x * 0.75, 0.03 - d, z * 1.12 + 0.01 + Math.sin(i * 5) * 0.008]], [0.018, 0.022, 0.003], 7)); } for (const g of [-1, 1]) out.push(limb2([[0, 0.083, 0.108], [g * 0.03, 0.078, 0.108], [g * 0.056, 0.058, 0.092]], [0.009, 0.0095, 0.002], 6)); put(head, merge(out), hair); }
  if (hat !== "none") {
    const hg = joint("hat", head, 0, 0.19, -0.006); hg.rotation.x = -0.1;
    if (hat === "bone") { put(hg, limb2([[-0.115, 0.042, 0.03], [0, 0.03, 0.05], [0.115, 0.042, 0.03]], [0.0115, 0.0095, 0.0115], 9), bone); for (const g of [-1, 1]) for (const q of [-1, 1]) put(hg, ball(0.018, g * 0.124, 0.045 + q * 0.0125, 0.03, 1, 1, 1, 10, 8), bone); }
    if (hat === "leaves") { const lf = mat({ color: "#4f8a3c", roughness: 0.8, side: THREE.DoubleSide }), fl = mat({ color: "#e8b83a", roughness: 0.7 }); for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, up = i % 2, g = new THREE.SphereGeometry(0.03, 8, 6).scale(0.5, 1.25, 0.16).rotateX(0.5 - up * 0.3).rotateZ(up ? 0.4 : -0.4).translate(0, 0.014, 0.117).rotateY(a); put(hg, g, lf); } for (const a of [0.5, -0.45, 0.02]) put(hg, ball(0.013, Math.sin(a) * 0.126, 0.01, Math.cos(a) * 0.128, 1, 1, 0.7, 9, 7), fl); }
    if (hat === "feathers") { put(hg, new THREE.TorusGeometry(0.11, 0.0085, 7, 30).scale(1, 1.06, 1.6).rotateX(Math.PI / 2), rope); ["#c8402f", "#e8b83a", "#3a86a0"].forEach((c, i) => { const a = -0.5 + i * 0.35; put(hg, new THREE.SphereGeometry(0.06, 10, 8).scale(0.26, 1.2, 0.07).rotateZ(-a * 0.9).translate(0.02 + i * 0.03, 0.065 - Math.abs(i - 1) * 0.008, -0.1), mat({ color: c, roughness: 0.9 })); }); }
    if (hat === "horns" || hat === "dino") {
      const dino = hat === "dino", hm = dino ? mat({ color: "#6a9a4a", roughness: 0.75, side: THREE.DoubleSide }) : bottom, dome = new THREE.SphereGeometry(0.124, 34, 20, 0, TAU, 0, 1.75), p = dome.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x, y * 0.86 - 0.04 - (z < 0 ? -z * 0.35 : 0) + (z > 0.05 && y < 0.02 ? 0.03 : 0), z * 1.06); } dome.computeVertexNormals(); put(hg, dome, hm);
      if (dino) { // a dinosaur hood: two big eyes, a snout, and a row of spikes down the back
        put(hg, ball(0.07, 0, 0.032, 0.1, 1.02, 0.55, 0.8, 20, 14), hm); for (const g of [-1, 1]) { put(hg, ball(0.026, g * 0.06, 0.078, 0.062, 1, 1, 1, 14, 10), mat({ color: "#fbf6e4", roughness: 0.3 })); put(hg, ball(0.0145, g * 0.066, 0.083, 0.082, 1, 1.15, 0.7, 12, 9), lash); put(hg, ball(0.006, g * 0.02, 0.055, 0.15, 1, 1, 1, 7, 5), lash); for (let i = 0; i < 2; i++) put(hg, new THREE.ConeGeometry(0.009, 0.022, 7).rotateX(Math.PI).translate(g * (0.022 + i * 0.026), 0.002 + i * 0.004, 0.142 - i * 0.02), bone); }
        const sp = mat({ color: "#e0a03a", roughness: 0.7 }); for (let i = 0; i < 6; i++) { const a = 0.15 + i * 0.36; put(hg, new THREE.ConeGeometry(0.02 - i * 0.001, 0.045, 4).scale(0.45, 1, 1).translate(0, 0.14, 0).rotateX(-a).translate(0, -0.035, 0), sp); } }
      else for (const g of [-1, 1]) put(hg, limb2([[g * 0.1, 0.02, 0], [g * 0.155, 0.045, 0.004], [g * 0.172, 0.11, 0.02], [g * 0.15, 0.15, 0.035]], [0.024, 0.02, 0.012, 0.001], 11), bone);
    }
    // Prizes from the mini games
    if (hat === "crown") { put(hg, new THREE.TorusGeometry(0.114, 0.0125, 8, 34).rotateX(Math.PI / 2).translate(0, -0.004, 0), bone); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, big = i % 3 === 0; put(hg, new THREE.ConeGeometry(0.0155, big ? 0.082 : 0.056, 8).translate(0, big ? 0.045 : 0.032, 0).rotateX(0.16).translate(0, 0, 0.115).rotateY(a), bone); if (big) put(hg, ball(0.0125, Math.sin(a) * 0.128, 0.002, Math.cos(a) * 0.128, 1, 1, 1, 10, 8), mat({ color: ["#d8402c", "#3aa0c0", "#e8b83a"][i / 3], roughness: 0.3 })); } }
    if (hat === "mushroom") { const cap = new THREE.LatheGeometry([[0, 0.125], [0.05, 0.118], [0.11, 0.085], [0.155, 0.03], [0.166, -0.012], [0.155, -0.022], [0.1, -0.008]].map((p) => new THREE.Vector2(p[0], p[1])), 36); put(hg, cap, mat({ color: "#cf3a2c", roughness: 0.5, side: THREE.DoubleSide })); const dot = mat({ color: "#fbf4e2", roughness: 0.8 }); for (const [a, r, y, s] of [[0.1, 0.1, 0.09, 0.021], [1.5, 0.12, 0.072, 0.018], [2.7, 0.085, 0.1, 0.02], [3.9, 0.125, 0.066, 0.021], [5.1, 0.1, 0.09, 0.018], [0.75, 0.146, 0.035, 0.016], [5.6, 0.148, 0.03, 0.017], [0, 0.015, 0.123, 0.021]]) put(hg, ball(s, Math.sin(a) * r, y, Math.cos(a) * r, 1, 0.55, 1, 12, 8), dot); }
    if (hat === "eggshell") { const g = new THREE.SphereGeometry(0.13, 36, 18, 0, TAU, 0, 1.72), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0.012) { const a = Math.atan2(p.getX(i), p.getZ(i)); p.setY(i, y + (Math.round((a / TAU) * 36) % 2 ? 0.026 : -0.006)); } } g.scale(1, 1.12, 1).translate(0, -0.014, 0); g.computeVertexNormals(); put(hg, g, mat({ color: "#f4ecd8", roughness: 0.55, side: THREE.DoubleSide })); const sp = mat({ color: "#6aa85a", roughness: 0.7 }); for (const [a, q, s] of [[0.5, 0.75, 0.02], [1.9, 0.5, 0.017], [-0.7, 0.95, 0.018], [3.2, 0.85, 0.021], [4.4, 0.6, 0.018], [0, 0.25, 0.015]]) put(hg, ball(s, Math.sin(a) * Math.sin(q) * 0.126, Math.cos(q) * 0.141 - 0.014, Math.cos(a) * Math.sin(q) * 0.126, 1, 1, 1, 10, 8), sp); }
    if (hat === "frill") { const hm = mat({ color: "#d0803a", roughness: 0.75, side: THREE.DoubleSide }), fr = new THREE.CircleGeometry(0.2, 34, -0.35, Math.PI + 0.7), p = fr.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y); p.setZ(i, -0.05 - r * 0.28 + (r > 0.19 && i % 2 ? 0.01 : 0)); } fr.computeVertexNormals(); put(hg, fr, hm); for (let i = 0; i < 9; i++) { const a = -0.25 + (i / 8) * (Math.PI + 0.5); put(hg, new THREE.ConeGeometry(0.014, 0.034, 7).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * 0.207, Math.sin(a) * 0.207, -0.106), bone); } const dome = new THREE.SphereGeometry(0.123, 30, 14, 0, TAU, 0, 1.5).scale(1, 0.82, 1.04).translate(0, -0.03, 0); put(hg, dome, hm); for (const g of [-1, 1]) put(hg, limb2([[g * 0.045, 0.05, 0.085], [g * 0.055, 0.085, 0.13], [g * 0.056, 0.14, 0.155]], [0.018, 0.012, 0.001], 10), bone); put(hg, new THREE.ConeGeometry(0.013, 0.04, 9).rotateX(0.9).translate(0, 0.014, 0.132), bone); }
  }
  const k = pickOf(L, "height") * 0.985; group.scale.setScalar(k);
  if (!B) { head.scale.setScalar(1.12); hips.scale.set(1.06, 1, 1.06); }
  const me = { group, J, k, s: { ph: 0, walk: 0, blink: 2, arm: 0, t: Math.random() * 9, pet: 0, sit: 0 }, shut: B ? 0.62 : 0.52, eye: (B ? EYE_UP : HIP + CHEST + NECK + 0.034 + 0.148) * k };
  me.dispose = () => { group.traverse((o) => { if (o.geometry && o.geometry !== COMMON.headB && o.geometry !== COMMON.headG && !isShared(o.geometry)) o.geometry.dispose(); }); own.forEach((m) => { if (m.map && m.map !== COMMON.strands) m.map.dispose(); m.dispose(); }); };
  return me;
}

// ================================================================
//  MOVING A PERSON
// ================================================================
// P: { speed (m/s), hold (0-1: arms cradling a dinosaur), look (head up or down), sit, wave, reach, air, ride }
export function posePerson(me, P, dt) {
  const J = me.J, s = me.s, sp = P.speed || 0, run = smooth(1.9, 5.8, sp), w = s.walk = damp(s.walk, clamp(sp / 1.2), 10, dt); s.t += dt; s.ph += (dt * sp) / lerp(0.2, 0.36, smooth(1.4, 4.6, sp)) / me.k;      // longer steps when you go faster
  s.duck = damp(s.duck || 0, P.sneak || 0, 12, dt); const duck = s.duck; s.arm = damp(s.arm, P.hold || 0, 9, dt); s.sit = damp(s.sit, P.sit || 0, 8, dt); s.pet = damp(s.pet, P.reach || 0, 9, dt);
  const q = s.ph, sit = s.sit, stride = lerp(0.5, 0.95, run) * w, br = Math.sin(s.t * 1.7) * 0.012, air = P.air || 0;
  J.hips.position.y = HIP + Math.abs(Math.cos(q)) * (0.018 + run * 0.03) * w - 0.012 * w - sit * (THIGH + 0.03) + (P.ride ? -0.02 : 0); J.hips.rotation.set(run * 0.12 * w, Math.sin(q) * 0.1 * w, 0); J.chest.rotation.set(0.02 + br + run * 0.1 * w + s.pet * 0.5, -Math.sin(q) * 0.18 * w, Math.sin(q) * 0.02 * w);
  J.hips.position.y -= duck * 0.085; J.hips.rotation.x += duck * 0.12; J.chest.rotation.x += duck * 0.42;
  J.neck.rotation.x = -duck * 0.3 + clamp((P.look || 0) * 0.45, -0.5, 0.5) - s.pet * 0.2; J.head.rotation.set(clamp((P.look || 0) * 0.45, -0.5, 0.5) - run * 0.1 * w, (P.turn || 0) + Math.sin(s.t * 0.53) * 0.05, Math.sin(s.t * 0.37) * 0.025);
  for (const [n, g, o] of [["L", 1, 0], ["R", -1, Math.PI]]) {
    const a = Math.sin(q + o), c = Math.cos(q + o), up = Math.max(0, c);
    let th = -a * stride - up * 0.16 * w, sh = (up * lerp(0.75, 1.35, run) + 0.06) * w, sw = a * lerp(0.45, 0.85, run) * w, el = -(0.18 + w * 0.2 + run * 1.05 * w), out = g * 0.085, tw = 0;
    th -= duck * 0.55; sh += duck * 0.95; th = lerp(th, -1.5, sit); sh = lerp(sh, 1.45, sit); if (P.ride) { th = -1.15; sh = 1.35; } if (air) { th -= air * 0.5 * (n === "L" ? 1 : 0.3); sh += air * 0.9; }
    J["leg" + n].rotation.set(th, 0, P.ride ? g * 0.52 : g * 0.045 * (1 - w) * (1 - sit)); J["shin" + n].rotation.x = sh; J["foot" + n].rotation.x = -(th + sh) * (w > 0.1 ? 0.55 : 1) + (sit || P.ride ? 0.1 : 0);
    const h = s.arm; sw = lerp(sw, -0.5 - 0.02 * Math.sin(s.t * 1.7), h); el = lerp(el, -1.15, h); out = lerp(out, g * 0.1, h); tw = lerp(0, g * -0.78, h);
    if (n === "R") { sw = lerp(sw, -1.35, s.pet); el = lerp(el, -0.25 + Math.sin(s.t * 6) * 0.12 * s.pet, s.pet); if (P.wave) { sw = lerp(sw, -0.3, P.wave); out = lerp(out, -2.5, P.wave); el = lerp(el, -0.5 + Math.sin(s.t * 9) * 0.35, P.wave); } } if (P.ride) { sw = -0.7; el = -0.75; }
    J["arm" + n].rotation.set(sw, tw, out); J["fore" + n].rotation.set(el, 0, 0); J["hand" + n].rotation.set(h * -0.15, 0, 0);
  }
  if (J.skirt) { J.skirt.rotation.x = -stride * 0.1 + (sit ? -0.4 * sit : 0); J.skirt.scale.set(1, 1, 1 + w * 0.18 + sit * 0.5); }
  s.blink -= dt; if (s.blink < -0.12) s.blink = 1.6 + Math.random() * 3.6; const shut = s.blink < 0 ? 1 : 0; if (J.under) J.under.visible = !!P.ride || s.sit > 0.2; J.lidL.rotation.x = J.lidR.rotation.x = lerp(-0.62, me.shut, shut);
}
