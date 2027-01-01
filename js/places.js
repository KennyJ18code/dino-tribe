/*
  ================================================================
   places.js — CAVES, HUTS AND OTHER BIG THINGS IN THE VALLEY
  ================================================================
  Your own cave, the giant cave, the trading stones, the party ground,
  the secret cave in the woods, a camp, a lookout, the fire tower, the
  big drum, the painted huts, and bridges where paths cross the creek.
*/
import * as THREE from "../lib/three.module.js";
import { SPOTS, PATHS, CREEK, TAU, lerp, clamp, heightAt, seeded } from "./world.js";
import { Kit, addPlace, V3 } from "./kit.js";
import { shell, ramp, put, boulder, bigLeaf } from "./carpenter.js";
import { crystals } from "./farms.js";
import { shared } from "./land.js";

const BONE = "#f0e6cc", MUD = "#9a3c18";
// ---------- Pieces that get used a lot ----------
// A curved tusk standing on the ground. lean: which way it bends (-1 or 1)
function tusk(k, x, z, h, lean, r = 0.17) { const P = []; for (let i = 0; i <= 9; i++) { const t = i / 9; P.push([x + lean * (Math.sin(t * 2.2) * 0.1 - t * t * 0.42) * h, -0.3 + Math.sin(t * 1.5) * h, z]); } k.tube("plain", P, P.map((_, i) => r * (1 - i / 9.6) + 0.015), { color: BONE, sides: 9 }); }
function bone(k, a, b, r = 0.06) { const m = a.map((v, i) => (v + b[i]) / 2); k.tube("smooth", [a, m, b], [r, r * 0.72, r], { color: BONE, sides: 9 }); const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, flat = Math.hypot(dx, dz) > 0.3; for (const e of [a, b]) for (const g of [-1, 1]) k.ball("smooth", r * 1.45, e[0] + (flat ? (-dz / l) * g * r : g * r), e[1] + (flat ? g * r * 0.3 : 0), e[2] + (flat ? (dx / l) * g * r : 0), { color: BONE, sides: 10, rows: 8 }); }
// A fire: a ring of stones, crossed logs, and flames. Returns the flames, so they can dance (or be out)
function fire(k, x, y, z, s = 1, stones = true) {
  if (stones) for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; boulder(k, x + Math.cos(a) * 0.72 * s, y + 0.05, z + Math.sin(a) * 0.72 * s, 0.22 * s, i % 2 ? "#a39c90" : "#8b857a", i + 2); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.tube("wood", [[x + Math.cos(a) * 0.5 * s, y + 0.04, z + Math.sin(a) * 0.5 * s], [x, y + 0.5 * s, z]], 0.075 * s, { color: i % 2 ? "#5a3e28" : "#4a3220", sides: 7 }); }
  const g = new THREE.Group(), F = [["#ff6a1e", 0.3, 1.15, 0], ["#ff9a2a", 0.24, 0.95, 0.14], ["#ff8a22", 0.22, 0.85, -0.15], ["#ffd24a", 0.16, 0.7, 0.03]]; F.forEach(([c, r, h, o], i) => { const q = new Kit(); q.lathe("glow", [[0, 0], [r * 0.85, 0.08 * h], [r, 0.26 * h], [r * 0.6, 0.6 * h], [r * 0.2, 0.86 * h], [0, h]], { color: c, sides: 12 }); const m = q.glue(false); m.scale.setScalar(s); m.position.set(x + o * s, y + 0.1 * s, z + ((i % 2) - 0.5) * 0.16 * s); g.add(m); });
  g.dance = () => { const t = shared.uTime.value; g.children.forEach((m, i) => { m.scale.set(s * (1 + Math.sin(t * 7 + i * 2) * 0.09), s * (1 + Math.sin(t * 9.3 + i * 1.7) * 0.15), s * (1 + Math.cos(t * 6.1 + i) * 0.09)); m.rotation.z = Math.sin(t * 5 + i * 2.3) * 0.09; }); }; return g;
}
// A flat stone with a picture on it. draw(g, w, h) paints it
function paintedStone(w, h, draw, bg = "#cbb592") {
  const c = document.createElement("canvas"); c.width = 768; c.height = Math.round((768 * h) / w); const g = c.getContext("2d"), R = seeded(Math.round(w * 97 + h * 13)); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 9000; i++) { g.fillStyle = R() < 0.5 ? `rgba(50,28,10,${R(0.12)})` : `rgba(255,246,226,${R(0.14)})`; g.fillRect(R(c.width), R(c.height), R(1, 5), R(1, 5)); } g.lineCap = g.lineJoin = "round"; draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
}
export const signBoard = (text, w, h) => paintedStone(w, h, (g, W, H) => { let px = H * 0.6; const font = () => { g.font = `900 ${px}px "Marker Felt", "Chalkboard SE", ui-rounded, Nunito, system-ui, sans-serif`; }; font(); const m = g.measureText(text).width; if (m > W * 0.9) { px *= (W * 0.9) / m; font(); } g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(255,246,226,.7)"; g.fillText(text, W / 2, H / 2 + px * 0.09); g.fillStyle = "#6e2a0e"; g.fillText(text, W / 2, H / 2 + px * 0.05); });

// ---------- The painting in your cave (the last piece is missing until Bam finds it!) ----------
function thePainting(whole) {
  return paintedStone(2.6, 1.55, (g, W, H) => {
    const line = (w, c, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }, dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    const kid = (x, y, c, up) => { dot(x, y - 42, 13, c); line(9, c, x, y - 30, x, y + 8, x - 15, y + 42); line(9, c, x, y + 8, x + 15, y + 42); line(8, c, x - 27, y - (up ? 48 : 2), x, y - 20, x + 27, y - (up ? 48 : 2)); };
    const neck = (x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = c; g.lineWidth = 24; g.beginPath(); g.moveTo(-88, 18); g.quadraticCurveTo(-44, -10, 0, 0); g.quadraticCurveTo(38, 4, 50, -42); g.quadraticCurveTo(58, -78, 82, -80); g.stroke(); dot(0, 4, 25, c); dot(84, -79, 11, c); for (const q of [-20, -4, 16, 30]) line(11, c, q, 10, q, 56); g.restore(); };
    const trike = (x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 46, 25, 0, 0, TAU); g.fill(); dot(46, -12, 24, c); line(8, "#f6ead0", 52, -28, 70, -54); line(8, "#f6ead0", 60, -22, 84, -40); line(13, c, -44, 0, -78, 14); for (const q of [-28, -12, 14, 28]) line(13, c, q, 10, q, 42); g.restore(); };
    g.fillStyle = "#7a5a3a"; g.beginPath(); g.moveTo(W * 0.37, H * 0.62); g.lineTo(W * 0.475, H * 0.2); g.lineTo(W * 0.545, H * 0.2); g.lineTo(W * 0.66, H * 0.62); g.fill(); g.fillStyle = "#e0521a"; g.beginPath(); g.moveTo(W * 0.478, H * 0.2); g.lineTo(W * 0.542, H * 0.2); g.lineTo(W * 0.53, H * 0.42); g.lineTo(W * 0.505, H * 0.31); g.lineTo(W * 0.485, H * 0.46); g.fill(); for (let i = 0; i < 3; i++) { g.strokeStyle = "#5a4a3c"; g.lineWidth = 9; g.beginPath(); g.ellipse(W * 0.51, H * (0.13 - i * 0.042), 20 + i * 15, 8 + i * 3, 0, 0, TAU); g.stroke(); } dot(W * 0.492, H * 0.5, 8, "#2a1a10"); dot(W * 0.535, H * 0.5, 8, "#2a1a10"); g.strokeStyle = "#2a1a10"; g.lineWidth = 7; g.beginPath(); g.arc(W * 0.513, H * 0.555, 9, 0, TAU); g.stroke();
    kid(W * 0.07, H * 0.68, MUD); kid(W * 0.15, H * 0.73, "#3a2a20"); trike(W * 0.27, H * 0.74, 1, "#b8641e"); neck(W * 0.18, H * 0.31, 0.95, MUD); for (let i = 0; i < 9; i++) line(5, "#c8862a", W * 0.3 + Math.cos(i * 0.7) * 22, H * 0.16 + Math.sin(i * 0.7) * 22, W * 0.3 + Math.cos(i * 0.7) * 38, H * 0.16 + Math.sin(i * 0.7) * 38); dot(W * 0.3, H * 0.16, 17, "#c8862a");
    if (whole) { kid(W * 0.73, H * 0.72, MUD, 1); kid(W * 0.8, H * 0.76, "#3a2a20", 1); kid(W * 0.95, H * 0.74, "#b8641e", 1); neck(W * 0.84, H * 0.34, 0.85, "#4a6a2a"); for (let i = 0; i < 3; i++) { g.strokeStyle = "#e0521a"; g.lineWidth = 8; g.beginPath(); g.arc(W * 0.93, H * 0.2, 16 + i * 15, -0.7, 0.6); g.stroke(); } }
    else { g.fillStyle = "#54453a"; g.beginPath(); g.moveTo(W * 0.72, 0); [[0.69, 0.18], [0.73, 0.33], [0.68, 0.5], [0.72, 0.68], [0.69, 0.84], [0.73, 1], [1, 1], [1, 0]].forEach(([x, y]) => g.lineTo(x * W, y * H)); g.fill(); g.font = `900 ${H * 0.34}px "Marker Felt", "Chalkboard SE", ui-rounded, Nunito, sans-serif`; g.textAlign = "center"; g.fillStyle = "#c8b08a"; g.fillText("?", W * 0.855, H * 0.62); }
  });
}

// ---------- Your own cave ----------
// It has one big room you can walk into and decorate.
export const HOME = { w: 10.5, d: 8.4, fh: 0.3, wh: 2.75, rise: 3.1, door: -1.2 };
export function buildHome(scene, colors = {}) {
  const k = new Kit(), H = HOME, rock = colors.wall || "#b5a58c", broken = !!colors.broken, S = shell(k, { ...H, style: "cave", wallColor: rock, roofColor: colors.roof || "#7f9f4c", floorColor: colors.floor || "#c2a06c", lining: colors.paper || "#e6d3b0", doors: [{ side: "f", at: H.door, w: 1.7, h: 2.3 }] }), R = seeded(31);
  ramp(k, S, H.door, 1.9, H.fh, { color: "#a58458" });
  // two tusks over the door, torches, and a bone with a shell curtain
  if (!broken) { for (const g of [-1, 1]) { tusk(k, H.door + g * 1.75, 1.75, 3.5, g, 0.19); k.cyl("wood", 0.05, 0.065, 1.6, H.door + g * 2.5, 0, 1.7, { color: "#6e4f32", sides: 7 }); k.ball("glow", 0.12, H.door + g * 2.5, 1.72, 1.7, { color: "#ffb04a", sy: 1.5, sides: 8 }); S.walls.push({ x0: H.door + g * 2.1 - 0.5, x1: H.door + g * 2.1 + 0.5, z0: 1.55, z1: 1.9, y0: -0.5, y1: 1.7 }); } for (let i = 0; i < 5; i++) bigLeaf(k, H.door + 3 + i * 0.3, 0.02, 1.2 + (i % 2) * 0.4, R(TAU), R(0.5, 0.8), 0.24, 0.2, "#5f8a3a", 0.7); }
  else { for (let i = 0; i < 7; i++) boulder(k, H.door + 1.5 + R(0, 1.9), R(0, 0.3), 1.2 + R(0, 1.1), R(0.3, 0.55), "#948b80", i + 3); for (let i = 0; i < 4; i++) k.tube("wood", [[H.door - 1.3 - i * 0.3, 0.05, 2 + i * 0.1], [H.door - 2 - i * 0.2, 0.3, 1.2]], 0.08, { color: "#7a6a58", sides: 7 }); }
  // indoors: the fire, the painting, hand prints, and crystals in the corner
  const W = H.w / 2 - 0.3, fz = -H.d * 0.42, fx = W - 0.55, flames = fire(k, fx, H.fh, fz, 0.85); S.walls.push({ x0: fx - 0.75, x1: W + 0.3, z0: fz - 0.75, z1: fz + 0.75, y0: 0, y1: H.fh + 0.6 }); k.tube("wood", [[fx - 0.85, H.fh, fz], [fx - 0.8, H.fh + 1.1, fz]], 0.045, { color: "#6e4f32" }); k.tube("wood", [[fx + 0.5, H.fh, fz], [fx + 0.5, H.fh + 1.1, fz]], 0.045, { color: "#6e4f32" }); k.tube("wood", [[fx - 0.95, H.fh + 1.12, fz], [fx + 0.6, H.fh + 1.12, fz]], 0.035, { color: "#8a6540" }); k.lathe("rock", [[0, 0], [0.2, 0.03], [0.26, 0.16], [0.22, 0.28], [0.19, 0.28], [0.21, 0.16], [0, 0.07]], { color: "#6a625a", x: fx - 0.1, y: H.fh + 0.76, z: fz });
  k.box("rock", 2.95, 1.9, 0.3, -0.9, H.fh + 0.55, -H.d + 0.42, { color: "#b8a482" }); for (let i = 0; i < 9; i++) boulder(k, -2.3 + i * 0.35, H.fh + 0.12, -H.d + 0.6 + (i % 2) * 0.12, 0.2, "#a3988a", i + 2); for (const g of [-1, 1]) { const x = -0.9 + g * 1.72; k.cyl("wood", 0.035, 0.05, 1.5, x, H.fh, -H.d + 0.72, { color: "#6e4f32", sides: 7 }); k.ball("glow", 0.09, x, H.fh + 1.6, -H.d + 0.72, { color: "#ffb04a", sy: 1.5, sides: 8 }); }
  for (let i = 0; i < 5; i++) crystals(k, [W - 0.3, -W + 0.35, W - 0.6, -W + 0.2, W - 0.1][i], H.fh, [-H.d + 1.2, -H.d + 1.4, -H.d + 0.8, -5.6, -1.2][i], [1, 0.7, 0.6, 0.5, 0.55][i], "#7ae0d0");
  const s = SPOTS.farmhouse, B = put(scene, k, S, s.x, s.z + 2); B.door = H.door; B.obj.add(flames); flames.visible = !broken; B.flames = flames; B.fire = B.at(fx, H.fh + 0.5, fz); B.chimney = B.at(0.6, H.fh + H.wh + H.rise + 0.4, -H.d / 2);
  const pic = thePainting(colors.whole); pic.position.set(-0.9, H.fh + 1.5, -H.d + 0.585); B.obj.add(pic); return B;
}

// ---------- Big caves for the giants ----------
export const BARN = { w: 11, d: 14, fh: 0.12, wh: 4, rise: 3.6 };
export function buildBarn(k, H = BARN, o = {}) {
  const S = shell(k, { ...H, style: "cave", wallColor: o.wall || "#b0a08a", roofColor: o.roof || "#7f9f4c", floorMat: "straw", floorColor: "#d8c084", lining: o.lining || "#d2bf9e", doors: [{ side: "f", at: 0, w: H.w * 0.36, h: H.wh * 0.84 }] }), R = seeded(17), gem = o.gem || "#ffb04a";
  const n = Math.max(2, Math.round(H.d / 3.6)), cell = (H.d - 1.5) / n; S.stalls = []; for (const g of [-1, 1]) for (let i = 0; i < n; i++) { const x = g * (H.w / 2 - 1.9), z = -0.9 - (i + 0.5) * cell; S.stalls.push([x, z]); for (let q = 0; q < 9; q++) bigLeaf(k, x + R(-0.8, 0.8), H.fh + 0.06, z + R(-0.8, 0.8), R(TAU), R(0.5, 0.9), 0.24, 0.04, q % 2 ? "#7f9a45" : "#a59a4a", 0.06); }
  for (const g of [-1, 1]) { const w = H.w * 0.18; tusk(k, g * (w + 1.25), 1.5, H.wh * 1.12, g, 0.26); S.walls.push({ x0: g * (w + 1.25) - 0.3, x1: g * (w + 1.25) + 0.3, z0: 1.2, z1: 1.8, y0: -0.5, y1: 2.5 }); for (const t of [0.25, 0.6, 0.92]) crystals(k, g * (H.w / 2 - 0.75), H.fh, -H.d * t, 1 + t * 0.5, gem); }
  hayBale(k, -0.9, H.fh, -H.d + 1.5); hayBale(k, 0.9, H.fh, -H.d + 1.5, 0.3); S.walls.push({ x0: -1.6, x1: 1.6, z0: -H.d, z1: -H.d + 2, y0: 0, y1: 0.9 }); return S;
}
// A soft pile of ferns
export function hayBale(k, x, y, z, ry = 0) { const R = seeded(Math.round(Math.abs(x * 31 + z * 17 + ry * 7)) + 3), G = ["#6f9a45", "#86a552", "#5d8a3c", "#9ab05a"]; for (let i = 0; i < 7; i++) k.ball("straw", 0.26, x + Math.cos(i * 2.4) * 0.3, y + 0.14, z + Math.sin(i * 2.4) * 0.16, { color: "#8a9a4a", sy: 0.8, sides: 8, rows: 6 }); for (let i = 0; i < 24; i++) { const a = R(TAU), r = R(0.32); bigLeaf(k, x + Math.cos(a) * r * 1.3, y + 0.22 + R(0.24), z + Math.sin(a) * r * 0.7, a, R(0.35, 0.55), 0.17, 0.22, G[i % 4], 0.25); } }

// ---------- Bridges ----------
function bridges(scene) {
  const out = []; for (const P of PATHS) for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < CREEK.length - 1; j++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], [cx, cz, cy, cw] = CREEK[j], [dx, dz] = CREEK[j + 1], rX = bx - ax, rZ = bz - az, sX = dx - cx, sZ = dz - cz, den = rX * sZ - rZ * sX; if (Math.abs(den) < 1e-6) continue;
    const t = ((cx - ax) * sZ - (cz - az) * sX) / den, u = ((cx - ax) * rZ - (cz - az) * rX) / den; if (t < 0 || t > 1 || u < 0 || u > 1) continue;
    const x = ax + rX * t, z = az + rZ * t, l = Math.hypot(rX, rZ), ux = rX / l, uz = rZ / l, half = cw * 0.9 + 4.2; if (out.some((q) => Math.hypot(q.x - x, q.z - z) < 9)) continue; const Br = { x, z, ux, uz, half, main: P === PATHS[4] }; out.push(Br); void cy;
    const y0 = heightAt(x - ux * half, z - uz * half), y1 = heightAt(x + ux * half, z + uz * half), yAt = (a) => lerp(y0, y1, (a / half + 1) / 2) + 0.1 + Math.cos((a / half) * Math.PI / 2) * 0.75, k = new Kit(), bk = new Kit(), ry = Math.atan2(ux, uz), n = Math.round(half * 2 / 0.3), W = 2.3;
    for (let q = 0; q < n; q++) { const a = lerp(-half, half, (q + 0.5) / n), y = yAt(a), y2 = yAt(a + 0.1); const o = { color: q % 3 ? "#a8825a" : "#9a7650", flat: true, ry, rx: -Math.atan2(y2 - y, 0.1) }; k.box("wood", W, 0.08, 0.27, x + ux * a, y - 0.04, z + uz * a, o); if (Br.main && Math.abs(a) > half * 0.5) bk.box("wood", W, 0.08, 0.27, x + ux * a, y - 0.04 - (Math.abs(a) < half * 0.66 ? 0.25 : 0), z + uz * a, { ...o, color: q % 2 ? "#8a7a68" : "#7a6a58", rz: (q * 7) % 5 === 0 ? 0.16 : 0.01 }); }
    for (const g of [-1, 1]) { const ox = uz * g * (W / 2 - 0.05), oz = -ux * g * (W / 2 - 0.05), pts = []; for (let q = 0; q <= 8; q++) { const a = lerp(-half, half, q / 8), y = yAt(a); pts.push([x + ux * a + ox, y + 0.95, z + uz * a + oz]); k.cyl("wood", 0.06, 0.055, 1.05, x + ux * a + ox, y - 0.05, z + uz * a + oz, { color: "#7a5836", sides: 7 }); } k.tube("wood", pts, 0.055, { color: "#8a6642" }); k.tube("wood", pts.map((p) => [p[0], p[1] - 0.45, p[2]]), 0.035, { color: "#8a6642" }); k.tube("wood", pts.map((p) => [p[0], p[1] - 1.1, p[2]]), 0.11, { color: "#6e4e30" }); }
    for (const a of [-half * 0.45, half * 0.45]) for (const g of [-0.9, 0.9]) k.cyl("wood", 0.12, 0.11, 5, x + ux * a + uz * g, yAt(a) - 5.05, z + uz * a - ux * g, { color: "#6e4e30", sides: 8 });
    for (const a of [-half * 0.9, -half * 0.55, half * 0.55, half * 0.9]) for (const g of [-1, 1]) bk.cyl("wood", 0.075, 0.06, 1.1, x + ux * a + uz * g * 1.1, yAt(a) - 0.2, z + uz * a - ux * g * 1.1, { color: "#7a6a58", sides: 7, rz: g * 0.12 }); if (Br.main) for (let q = 0; q < 5; q++) bk.box("wood", 2, 0.07, 0.25, x + Math.sin(q * 2.3) * 2.2, cy + 0.02, z + Math.cos(q * 3.1) * 2.6, { color: "#7a6a58", flat: true, ry: q * 1.3, rx: 0.06 });
    Br.obj = k.glue(); Br.old = bk.glue(); Br.fixed = true; Br.old.visible = false; scene.add(Br.obj, Br.old); Br.set = (on) => { Br.fixed = on; Br.obj.visible = on; Br.old.visible = !on; }; const along = (X, Z) => (X - x) * ux + (Z - z) * uz, side = (X, Z) => (X - x) * uz - (Z - z) * ux;
    addPlace(x, z, half + 1, [], [{ x0: x - half, x1: x + half, z0: z - half, z1: z + half, has: (X, Z) => Math.abs(along(X, Z)) < half + 0.1 && (Br.fixed || Math.abs(along(X, Z)) > half * 0.62) && Math.abs(side(X, Z)) < W / 2, y: (X, Z) => yAt(clamp(along(X, Z), -half, half)) }]);
  }
  return out;
}

// ---------- The trading stones: trade your eggs for new dinosaurs ----------
function marketStand(scene) {
  const s = SPOTS.market, k = new Kit(), S = { walls: [], floors: [] }, H = heightAt(s.x, s.z), R = seeded(12);
  for (const X of [-3.3, 3.3]) {
    // a flat stone to trade on, under a roof of giant leaves held up by tusks
    k.box("rock", 3.9, 0.28, 1.15, X, 0.72, 0.65, { color: "#b8a88e" }); for (const x of [-1.5, 1.5]) for (let i = 0; i < 3; i++) boulder(k, X + x, 0.1 + i * 0.25, 0.65, 0.42 - i * 0.05, i % 2 ? "#a39c90" : "#8f887c", i + 3); S.walls.push({ x0: X - 1.95, x1: X + 1.95, z0: 0.1, z1: 1.2, y0: 0, y1: 0.97 });
    for (const x of [-1.95, 1.95]) { k.cyl("wood", 0.1, 0.085, 3.1, X + x, -0.2, -1.4, { color: "#7a5836", sides: 8 }); k.cyl("wood", 0.1, 0.085, 2.6, X + x, -0.2, 1.35, { color: "#7a5836", sides: 8 }); } for (let i = 0; i < 7; i++) { const x = X - 2.2 + i * 0.73; k.tube("wood", [[x, 2.95, -1.7], [x, 2.35, 1.7]], 0.055, { color: "#8a6540", sides: 6 }); }
    for (let q = 0; q < 4; q++) for (let i = 0; i < 9; i++) bigLeaf(k, X - 2.2 + i * 0.55 + (q % 2) * 0.25, 3.02 - q * 0.17 + R(0.04), -1.5 + q * 0.85, Math.PI / 2 + R(-0.25, 0.25), 1.35, 0.62, 0.34, ["#5f8a3a", "#4f7a32", "#729a44", "#86a552"][(i + q) % 4]);
    for (let b = 0; b < 4; b++) { const bx = X - 1.45 + b * 0.97, C = X > 0 ? ["#e0702a", "#5a9a3a", "#c8303a", "#7a4ab8"] : ["#a8c86a", "#e0a86a", "#8ab4d0", "#c88ad0"]; k.lathe("wood", [[0, 0], [0.26, 0.02], [0.36, 0.16], [0.32, 0.17], [0.24, 0.07], [0, 0.06]], { color: "#8a6238", x: bx, y: 1, z: 0.65, sides: 14 }); for (let i = 0; i < (X > 0 ? 16 : 7); i++) { const a = i * 2.4, r = Math.sqrt(i / 16) * (X > 0 ? 0.26 : 0.34); k.ball("smooth", X > 0 ? 0.07 : 0.1, bx + Math.cos(a) * r, 1.16 + (i < 5 ? 0.05 : 0), 0.65 + Math.sin(a) * r, { color: C[b], sides: 10, rows: 8, sy: X > 0 ? 0.95 : 1.32 }); } }
  }
  k.box("rock", 3.3, 1.05, 0.3, 0, 2.35, -0.2, { color: "#b8a482" }); for (const g of [-1, 1]) { k.cyl("rock", 0.34, 0.25, 2.7, g * 1.3, -0.3, -0.25, { color: "#9a9082", sides: 7 }); S.walls.push({ x0: g * 1.3 - 0.3, x1: g * 1.3 + 0.3, z0: -0.5, z1: 0.05, y0: 0, y1: 2.4 }); }
  for (const [x, z, r] of [[-6.3, 0.4, 0.7], [6.4, 0.2, 0.8], [6.2, -1.3, 0.5]]) { boulder(k, x, 0.1, z, r, "#9a9286", Math.round(r * 9)); S.walls.push({ x0: x - r * 0.8, x1: x + r * 0.8, z0: z - r * 0.8, z1: z + r * 0.8, y0: 0, y1: r * 0.8 }); } hayBale(k, 5.6, 0, 2.6, 0.5);
  const B = put(scene, k, S, s.x, s.z, { y: H }); B.sign = signBoard("🥚 TRADE 🦖", 3, 0.82); B.sign.position.set(0, 2.875, -0.045); B.obj.add(B.sign); return B;
}

// ---------- The party ground: a giant fire, drums, and a ring of painted stones ----------
function partyGround(scene) {
  const s = SPOTS.fair, k = new Kit(), S = { walls: [], floors: [] }, y = heightAt(s.x, s.z), up = (x, z) => heightAt(s.x + x, s.z + z) - y, R = seeded(77), solid = (x, z, r, h) => S.walls.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0: -1, y1: up(x, z) + h });
  // tall stones in a big half circle, with cave art on them
  const art = []; for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + (i / 8) * 0.96), x = Math.cos(a) * 15, z = Math.sin(a) * 13 - 1, h = 3.6 + (i % 3) * 0.7, g = up(x, z); k.box("rock", 2, h + 0.6, 0.85, x, g - 0.6, z, { color: i % 2 ? "#a89c8a" : "#b8aa94", ry: Math.PI / 2 - a + Math.PI, scale: 0.4 }); solid(x, z, 0.85, h); art.push([x, g + h * 0.55, z, a, i]); if (i % 2 === 0 && i < 8) { const b = Math.PI * (1.02 + ((i + 1) / 8) * 0.96), X = Math.cos(b) * 15, Z = Math.sin(b) * 13 - 1; void X; void Z; } }
  // the giant fire pit, with logs to sit on
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; boulder(k, Math.cos(a) * 2.3, up(Math.cos(a) * 2.3, -6 + Math.sin(a) * 2.3) + 0.15, -6 + Math.sin(a) * 2.3, R(0.42, 0.6), i % 2 ? "#a39c90" : "#8b857a", i + 1); } S.walls.push({ x0: -2.2, x1: 2.2, z0: -8.2, z1: -3.8, y0: -1, y1: 0.9 }); for (const [a, r] of [[0.15, 6], [0.9, 6.3], [2.25, 6.3], [3, 6]]) { const x = Math.cos(a) * r, z = -6 + Math.sin(a) * r, t = a + Math.PI / 2, g = up(x, z); k.tube("wood", [[x - Math.cos(t) * 1.3, g + 0.25, z - Math.sin(t) * 1.3], [x + Math.cos(t) * 1.3, g + 0.25, z + Math.sin(t) * 1.3]], 0.28, { color: "#7a5836", sides: 10 }); }
  // food stones, drums, and a gate of tusks
  for (const g of [-1, 1]) { const x = g * 7.2, z = 5, h = up(x, z); k.box("rock", 3, 0.25, 1.2, x, h + 0.6, z, { color: "#b8a88e" }); for (const q of [-1, 1]) boulder(k, x + q, h + 0.25, z, 0.5, "#948b80", 4 + q); S.walls.push({ x0: x - 1.5, x1: x + 1.5, z0: z - 0.6, z1: z + 0.6, y0: -1, y1: h + 0.85 }); const DX = g * 11, DZ = -1.5, dh = up(DX, DZ); k.cyl("wood", 0.62, 0.78, 1.1, DX, dh, DZ, { color: "#8a5a34", sides: 18 }); k.cyl("cloth", 0.8, 0.8, 0.06, DX, dh + 1.1, DZ, { color: "#e8d4b0", sides: 18 }); k.add("wood", new THREE.TorusGeometry(0.79, 0.05, 6, 24).rotateX(Math.PI / 2), { color: "#5a3a22", x: DX, y: dh + 1.04, z: DZ }); solid(DX, DZ, 0.7, 1.15); tusk(k, g * 3.4, 12, 4.6, g, 0.26); solid(g * 3.4, 12, 0.3, 3); }
  // strings of fireflies in little bottles... made of leaves!
  const poles = [[-9, 9], [0, 11.6], [9, 9], [16, 3], [-16, 3]]; for (const [x, z] of poles) if (x) k.cyl("wood", 0.09, 0.07, 4.3, x, up(x, z) - 0.2, z, { color: "#7a5836" }); const lights = new Kit(); for (const [a, b] of [[4, 0], [0, 1], [1, 2], [2, 3]]) { const A = poles[a], B = poles[b], pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, x = lerp(A[0], B[0], t), z = lerp(A[1], B[1], t), q = [x, up(x, z) + 3.95 - Math.sin(t * Math.PI) * 0.7, z]; pts.push(q); if (i && i < 12) { lights.ball("glow", 0.09, q[0], q[1] - 0.14, q[2], { color: i % 2 ? "#fff07a" : "#ffb84a", sides: 8, rows: 6 }); bigLeaf(k, q[0], q[1] - 0.02, q[2], i * 1.3, 0.2, 0.15, 0.1, "#5f8a3a"); } } k.tube("wood", pts, 0.016, { color: "#6a5236", sides: 4 }); }
  const B = put(scene, k, S, s.x, s.z, { y }), L = lights.glue(false), fk = new Kit(), flames = fire(fk, 0, up(0, -6), -6, 2.9, false); B.obj.add(fk.glue(), flames, L);
  const PIC = [(g, W) => { g.lineWidth = 46; g.strokeStyle = MUD; g.beginPath(); g.moveTo(W * 0.14, 560); g.quadraticCurveTo(W * 0.4, 400, W * 0.55, 470); g.quadraticCurveTo(W * 0.78, 470, W * 0.72, 200); g.stroke(); for (const x of [0.36, 0.44, 0.56, 0.63]) { g.beginPath(); g.moveTo(W * x, 480); g.lineTo(W * x, 690); g.stroke(); } }, (g, W) => { g.fillStyle = "#3a2a20"; g.beginPath(); g.arc(W / 2, 480, 120, 0, TAU); g.fill(); [[-170, -90], [-90, -210], [0, -240], [90, -205], [200, -20]].forEach(([x, y]) => { g.lineWidth = 62; g.strokeStyle = "#3a2a20"; g.beginPath(); g.moveTo(W / 2 + x * 0.3, 480 + y * 0.3); g.lineTo(W / 2 + x, 480 + y); g.stroke(); }); }, (g, W) => { g.lineWidth = 26; g.strokeStyle = "#c8862a"; g.beginPath(); for (let i = 0; i < 60; i++) g.lineTo(W / 2 + Math.cos(i * 0.42) * i * 2.6, 430 + Math.sin(i * 0.42) * i * 2.6); g.stroke(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * 190, 430 + Math.sin(a) * 190); g.lineTo(W / 2 + Math.cos(a) * 270, 430 + Math.sin(a) * 270); g.stroke(); } }];
  for (const [x, h, z, a, i] of art) { const m = paintedStone(1.7, 2.3, PIC[i % 3], i % 2 ? "#a89c8a" : "#b8aa94"), n = [-Math.cos(a), -Math.sin(a)]; m.position.set(x + n[0] * 0.44, h, z + n[1] * 0.44); m.rotation.y = Math.atan2(n[0], n[1]); B.obj.add(m); }
  B.tick = () => { flames.visible = L.visible = !B.still; if (!B.still) flames.dance(); }; return B;
}

// ---------- The secret cave in the woods ----------
function secretCave(scene, open) {
  const s = SPOTS.oldbarn, k = new Kit(), H = { w: 10, d: 12, fh: 0.12, wh: 3.9, rise: 3.6 }, S = buildBarn(k, H, { wall: "#8a857c", roof: "#4f7f45", lining: "#a8a4a0", gem: "#8ab4ff" }), R = seeded(44); for (let i = 0; i < 30; i++) { const x = R(-3.6, 3.6), L = R(0.6, 2); if (open && Math.abs(x) < 1.7) continue; k.tube("leaf", [[x, 4.7 + R(0.4), 1.1], [x + R(-0.2, 0.2), 4.5 - L * 0.5, 1.5], [x + R(-0.3, 0.3), 4.4 - L, 1.4]], [0.05, 0.035, 0.01], { color: i % 2 ? "#3f6a2c" : "#4e7e36", sides: 5 }); }
  if (!open) rockPile(k, S, 2.1, 3.5); const B = put(scene, k, S, s.x, s.z + 4, { y: heightAt(s.x, s.z) }); B.stalls = S.stalls; return B;
}
// Rocks that fell in front of a door. HIC!
function rockPile(k, S, hw, h) { const R = seeded(9); for (let j = 0; j < 5; j++) { const n = 5 - Math.floor(j * 0.8); for (let i = 0; i < n; i++) boulder(k, lerp(-hw, hw, (i + 0.5) / n) * (1 - j * 0.09) + R(-0.1, 0.1), 0.35 + (j / 5) * h, 1.35 - j * 0.14 + R(0.2), R(0.62, 0.86) * (1 - j * 0.06), ["#a39a8c", "#8f877b", "#b2a898"][(i + j) % 3], i + j * 5 + 2); } S.walls.push({ x0: -hw - 0.4, x1: hw + 0.4, z0: 0, z1: 1.9, y0: -0.5, y1: h }); }
function giantCave(scene, open) { const k = new Kit(), S = buildBarn(k), s = SPOTS.redbarn; if (!open) rockPile(k, S, 2.2, 3.5); const B = put(scene, k, S, s.x, s.z + 4); B.stalls = S.stalls; return B; }

// ---------- Nana Yumma's big drum ----------
function bigDrum(scene, x, z) {
  const base = new Kit(), y = heightAt(x, z), g = new THREE.Group(); base.cyl("rock", 3, 2.7, 1.3, 0, -0.8, 0, { color: "#a89c8a", sides: 18 }); for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU; boulder(base, Math.cos(a) * 2.8, 0.1, Math.sin(a) * 2.8, 0.5 + (i % 3) * 0.1, i % 2 ? "#a39c90" : "#8b857a", i + 2); } for (const q of [-1, 1]) { const o = new Kit(); tusk(o, q * 2.7, -1.2, 5.6, q, 0.3); g.add(o.glue()); } g.add(base.glue());
  const body = (dull) => { const k = new Kit(), C = dull ? "#8a7a68" : "#a8542a", T = dull ? "#a8987e" : "#ecd9b4"; k.lathe("wood", [[1.25, 0], [1.62, 0.5], [1.8, 1.3], [1.72, 2.1], [1.55, 2.5]], { color: C, sides: 28 }); for (const [r, h] of [[1.44, 0.22], [1.6, 2.36]]) k.add("wood", new THREE.TorusGeometry(r, 0.11, 7, 32).rotateX(Math.PI / 2), { color: "#5a3a22", y: h }); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, b = ((i + 0.5) / 14) * TAU; for (const e of [a, a + TAU / 14]) k.tube("plain", [[Math.cos(b) * 1.5, 0.25, Math.sin(b) * 1.5], [Math.cos((b + e) / 2) * 1.86, 1.35, Math.sin((b + e) / 2) * 1.86], [Math.cos(e) * 1.64, 2.38, Math.sin(e) * 1.64]], 0.032, { color: BONE, sides: 5 }); } k.cyl("cloth", 1.58, 1.58, 0.09, 0, 2.46, 0, { color: T, sides: 32 }); if (!dull) { k.cyl("cloth", 0.72, 0.72, 0.02, 0, 2.545, 0, { color: "#c86a2a", sides: 28 }); k.cyl("cloth", 0.42, 0.42, 0.02, 0, 2.56, 0, { color: T, sides: 24 }); } else k.cyl("plain", 0.62, 0.62, 0.02, 0.3, 2.55, 0.2, { color: "#2a2018", sides: 9 }); return k.glue(); };
  const good = body(false), bad = body(true); good.position.y = 0.5; bad.position.set(0.4, 1.9, 0.3); bad.rotation.set(0.35, 0, 1.25); g.add(good, bad); const sticks = [-1, 1].map((q) => { const o = new Kit(); bone(o, [0, 0, 0], [0, 1.9, 0], 0.1); o.ball("cloth", 0.27, 0, 1.95, 0, { color: "#8a5a34", sides: 12, rows: 9 }); const m = o.glue(), P = new THREE.Group(); P.add(m); P.position.set(q * 2.1, 2.5, 0.3); P.rotation.z = q * -0.2; g.add(P); return P; });
  g.position.set(x, y, z); scene.add(g); addPlace(x, z, 3.5, [{ x0: x - 2.1, x1: x + 2.1, z0: z - 2.1, z1: z + 2.1, y0: y - 1, y1: y + 3 }], [{ x0: x - 2.6, x1: x + 2.6, z0: z - 2.6, z1: z + 2.6, y: y + 0.5 }]); let t = 9; const D = [0, 0.38, 0.76];
  g.torn = (on) => { good.visible = !on; bad.visible = on; sticks.forEach((q) => { q.visible = !on; }); }; g.hit = () => { if (good.visible) t = 0; };
  g.tick = (dt) => { if (t > 1.6) return; t += dt; let pop = 0; sticks.forEach((q, i) => { let a = 0; D.forEach((d, n) => { const u = t - d; if (n % 2 === i || n === 2) { if (u > -0.18 && u < 0.24) a = Math.max(a, u < 0 ? (u + 0.18) / 0.18 : 1 - u / 0.24); } if (u > 0 && u < 0.3) pop = Math.max(pop, 1 - u / 0.3); }); q.rotation.z = (i ? 1 : -1) * (-0.2 + a * 1.55); }); good.scale.set(1 + pop * 0.035, 1 - pop * 0.045, 1 + pop * 0.035); }; return g;
}

// ---------- A camp, a lookout, and the fire tower ----------
function smallSpots(scene) {
  const out = {}; {      // the camp by the waterfall
    const s = SPOTS.camp, k = new Kit(), S = { walls: [], floors: [] }, flames = fire(k, 0, 0, 0, 1); S.walls.push({ x0: -0.7, x1: 0.7, z0: -0.7, z1: 0.7, y0: 0, y1: 0.6 }); for (const [x, z, r] of [[-2, 0.6, 1.3], [1.6, 1.7, -0.7], [1.5, -1.9, 0.8]]) k.add("wood", new THREE.CylinderGeometry(0.22, 0.24, 1.9, 9).rotateZ(Math.PI / 2), { color: "#7a5836", x, y: 0.2, z, ry: r });
    const tx = -4.2, tz = -3.2, n = 9; for (let i = 0; i < n; i++) { const a = Math.PI / 4 + 0.35 + (i / n) * (TAU - 0.7), b = Math.PI / 4 + 0.35 + ((i + 1) / n) * (TAU - 0.7); k.poly("cloth", [[tx + Math.cos(a) * 1.7, 0, tz + Math.sin(a) * 1.7], [tx, 2.7, tz], [tx + Math.cos(b) * 1.7, 0, tz + Math.sin(b) * 1.7]], { color: i % 3 ? "#b8895a" : "#9a6a40" }); k.tube("wood", [[tx + Math.cos(a) * 1.74, 0, tz + Math.sin(a) * 1.74], [tx - Math.cos(a) * 0.2, 3.1, tz - Math.sin(a) * 0.2]], 0.045, { color: "#7a5836", sides: 6 }); } S.walls.push({ x0: tx - 1.3, x1: tx + 0.9, z0: tz - 1.3, z1: tz + 0.9, y0: 0, y1: 2 });
    out.camp = put(scene, k, S, s.x, s.z); out.camp.obj.add(flames); out.camp.tick = flames.dance; out.camp.fire = V3(s.x, heightAt(s.x, s.z) + 0.4, s.z);
  } {                    // the lookout deck on the mountain
    const s = SPOTS.lookout, k = new Kit(), S = { walls: [], floors: [] }; k.box("wood", 5, 0.12, 4, 0, 0.6, 0, { color: "#b58a5a", flat: true }); S.floors.push({ x0: -2.5, x1: 2.5, z0: -2, z1: 2, y: 0.72 }); for (const x of [-2.4, 2.4]) for (const z of [-1.9, 1.9]) k.cyl("wood", 0.12, 0.1, 3.4, x, -1.6, z, { color: "#7a5836" }); for (const [a, b, c, d] of [[-2.4, -1.9, 2.4, -1.9], [-2.4, -1.9, -2.4, 1.9], [2.4, -1.9, 2.4, 1.9]]) { for (const y of [1.2, 1.7]) k.tube("wood", [[a, y, b], [(a + c) / 2, y, (b + d) / 2], [c, y, d]], 0.055, { color: "#8a6642" }); S.walls.push({ x0: Math.min(a, c) - 0.05, x1: Math.max(a, c) + 0.05, z0: Math.min(b, d) - 0.05, z1: Math.max(b, d) + 0.05, y0: 0.5, y1: 1.7 }); } const F = { walls: [], floors: [] }; ramp(k, F, 0, 1.5, 0.72, { len: 1.9 }); for (const g of k.parts.wood.slice(-7)) g.translate(0, 0, 2); const f = F.floors[0], y = f.y; f.z0 += 2; f.z1 += 2; f.y = (X, Z) => y(X, Z - 2); S.floors.push(f);
    out.lookout = put(scene, k, S, s.x, s.z, { rot: 2 });
  } {                    // the fire tower: a pile of giant rocks with a great big fire on top
    const s = SPOTS.lighthouse, k = new Kit(), S = { walls: [], floors: [] }, R = seeded(61); for (let j = 0; j < 9; j++) { const r = 2.5 - j * 0.13, n = 9; k.cyl("rock", r, r - 0.12, 1.2, 0, -0.8 + j * 1.15, 0, { color: "#8d8478", sides: 14 }); for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * TAU; boulder(k, Math.cos(a) * r * 0.93, -0.3 + j * 1.15, Math.sin(a) * r * 0.93, R(0.72, 0.95), ["#a89c8a", "#948b80", "#b8aa94"][(i + j) % 3], i + j * 7 + 3); } } const y = 10.1; k.cyl("rock", 2.5, 2.7, 0.4, 0, y - 0.35, 0, { color: "#a89c8a", sides: 16 }); k.lathe("rock", [[0.7, 0], [1.3, 0.4], [1.75, 1], [1.5, 1], [1.1, 0.6], [0, 0.45]], { color: "#8d8478", y, sides: 20 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.78, P = []; for (let q = 0; q <= 8; q++) { const t = q / 8; P.push([Math.cos(a) * (2.3 + Math.sin(t * 2.4) * 0.5 - t * t * 1.3), y - 0.2 + t * 3.6, Math.sin(a) * (2.3 + Math.sin(t * 2.4) * 0.5 - t * t * 1.3)]); } k.tube("plain", P, P.map((_, q) => 0.2 * (1 - q / 8.6) + 0.02), { color: BONE, sides: 8 }); }
    for (let i = 0; i < 16; i++) { const a = i * 0.42 + 1, h = 0.3 + i * 0.58, r = 2.95 - i * 0.07; k.tube("wood", [[Math.cos(a) * (r - 0.6), h, Math.sin(a) * (r - 0.6)], [Math.cos(a) * (r + 0.55), h + 0.03, Math.sin(a) * (r + 0.55)]], 0.13, { color: "#7a5836", sides: 7 }); } S.walls.push({ x0: -2.5, x1: 2.5, z0: -2.5, z1: 2.5, y0: -1, y1: 10 }); const fk = new Kit(), flames = fire(fk, 0, y + 0.5, 0, 2.5, false); for (let i = 0; i < 3; i++) crystals(fk, Math.cos(i * 2.1) * 1.9, y + 0.05, Math.sin(i * 2.1) * 1.9, 1.5, "#ff9a3a");
    out.lighthouse = put(scene, k, S, s.x, s.z); const fl = fk.glue(); out.lighthouse.obj.add(fl, flames); const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: "#ffa040", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.scale.setScalar(26); halo.position.set(0, y + 2.4, 0); out.lighthouse.obj.add(halo); out.lighthouse.tick = (dt, night) => { const on = out.lighthouse.lit; flames.visible = fl.visible = on; if (on) flames.dance(); halo.visible = on && night > 0.05; halo.material.opacity = night * (0.5 + Math.sin(shared.uTime.value * 6) * 0.05); }; out.lighthouse.lit = true;
  }
  return out;
}
function glowTex() { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, "rgba(255,255,255,.9)"); q.addColorStop(0.25, "rgba(255,255,255,.3)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }

// ---------- The painted huts ----------
const COTTAGES = [["cottage1", 2, "#d88a4a", "#e0c070", "#c8402f"], ["cottage2", 2, "#8aa8b8", "#c8b070", "#3d74b8"], ["cottage3", 0, "#b88ac0", "#d8c080", "#7a4ab8"]];
function cottage(scene, [spot, rot, wall, roof, dye], fixed) {
  const H = { w: 5.6, d: 5, fh: 0.15, wh: 2.25, rise: 2.5 }, k = new Kit(), R = seeded(spot.length + dye.charCodeAt(2)); let S;
  if (fixed) {
    S = shell(k, { ...H, style: "leaf", wallColor: wall, roofColor: roof, lining: "#d8b888", doors: [], windows: [{ side: "f", at: -1.75, w: 0.8, h: 0.8, y: 1 }, { side: "l", at: 0, w: 0.9, h: 0.8, y: 1 }, { side: "r", at: 0, w: 0.9, h: 0.8, y: 1 }] });
    k.box("cloth", 1.15, 2, 0.1, 0, H.fh, 0.24, { color: dye }); for (let i = 0; i < 4; i++) k.ball("plain", 0.1, -0.32 + (i % 2) * 0.6, H.fh + 0.45 + i * 0.4, 0.29, { color: "#fff2d8", sz: 0.25, sides: 10, rows: 6 }); bone(k, [-0.85, H.fh + 2.12, 0.3], [0.85, H.fh + 2.12, 0.3], 0.07); for (const g of [-1, 1]) { k.cyl("wood", 0.05, 0.065, 1.5, g * 1.05, 0, 0.9, { color: "#6e4f32", sides: 7 }); k.ball("glow", 0.11, g * 1.05, 1.6, 0.9, { color: "#ffb04a", sy: 1.5, sides: 8 }); } for (let i = 0; i < 5; i++) bigLeaf(k, 1.9 + R(-0.5, 0.5), 0, 0.6 + R(0.3), R(TAU), 0.6, 0.22, 0.2, "#5f8a3a", 0.7);
  } else {          // it fell over!  Short walls, a roof on the ground, and logs everywhere
    S = { walls: [{ x0: -2.9, x1: 2.9, z0: -5.1, z1: 0.1, y0: -0.5, y1: 1.2 }], floors: [] }; k.box("rock", 5.8, 0.9, 5.2, 0, -0.75, -2.5, { color: "#9a9082" }); for (const [x0, z0, x1, z1] of [[-2.8, 0, 2.8, 0], [-2.8, -5, 2.8, -5], [-2.8, 0, -2.8, -5], [2.8, 0, 2.8, -5]]) for (let i = 0; i < 18; i++) { const t = (i + 0.5) / 18, h = R(0.3, 1.5); k.cyl("wood", 0.16, 0.14, h, lerp(x0, x1, t), 0.1, lerp(z0, z1, t), { color: i % 2 ? "#8a7a66" : "#786a58", sides: 7 }); }
    k.add("thatch", new THREE.ConeGeometry(3.3, 1.9, 22, 3, true).rotateZ(0.42).rotateX(0.2), { color: "#a8986a", x: 0.6, y: 1.5, z: -2.6 }); k.add("thatch", new THREE.ConeGeometry(3.25, 1.85, 22, 3, true).scale(-1, 1, 1).rotateZ(0.42).rotateX(0.2), { color: "#6a5e42", x: 0.6, y: 1.46, z: -2.6 }); for (let i = 0; i < 8; i++) { const x = R(-3, 3), a = R(-0.6, 0.6); k.tube("wood", [[x - Math.cos(a), 0.14, 0.9 + R(1) - Math.sin(a)], [x + Math.cos(a), 0.18, 1 + R(0.8) + Math.sin(a)]], 0.13, { color: "#84745f", sides: 7 }); }
  }
  const s = SPOTS[spot]; return put(scene, k, S, s.x, s.z, { rot });
}

// fixed: what you've repaired so far, like { barn: 1, bridge: 1 }
export function buildPlaces(scene, fixed = {}) {
  const P = {}; P.bridges = bridges(scene); P.bridge = P.bridges.find((b) => b.main); P.redbarn = giantCave(scene, fixed.barn); P.market = marketStand(scene); P.fair = partyGround(scene); P.oldbarn = secretCave(scene, fixed.oldbarn); Object.assign(P, smallSpots(scene)); P.windmill = bigDrum(scene, 84, -116); P.cottages = COTTAGES.map((c) => cottage(scene, c, fixed.market));
  // Call this when something gets repaired: it swaps the old one for the new one
  P.fix = (what, on = true) => {
    if (what === "bridge" && P.bridge) P.bridge.set(on); if (what === "mill") P.windmill.torn(!on); if (what === "light") P.lighthouse.lit = on; if (what === "fair") P.fair.still = !on;
    if (what === "barn" && on) { P.redbarn.remove(); P.redbarn = giantCave(scene, true); } if (what === "oldbarn" && on) { P.oldbarn.remove(); P.oldbarn = secretCave(scene, true); } if (what === "market" && on) { P.cottages.forEach((c) => c.remove()); P.cottages = COTTAGES.map((c) => cottage(scene, c, true)); }
  };
  for (const w of ["bridge", "mill", "light", "fair"]) P.fix(w, !!fixed[w]); return P;
}
