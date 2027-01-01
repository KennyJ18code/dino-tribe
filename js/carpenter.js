/*
  ================================================================
   carpenter.js — HOW TO BUILD A BUILDING
  ================================================================
  shell() builds the outside of any building: a floor, four walls with
  holes for doors and windows, and a roof. The chicken coop, the barns,
  and your own house all start from it.

  Every building is made with its front door facing SOUTH (+z), and the
  middle of its front wall at (0, 0). put() then sets it on the land,
  and can turn it a quarter turn at a time.
*/
import { scansOf } from "./textures.js";
import * as THREE from "../lib/three.module.js";
import { Kit, addPlace, solidPlaces, V3 } from "./kit.js";
import { TAU, clamp, lerp, heightAt, seeded, noise, fbm } from "./world.js";
import { rockGeometry } from "./plants.js";

/*  o = { w, d: how wide and deep      fh: floor height    wh: wall height   rise: how tall the roof is
          style: "leaf" (log hut, leafy roof)   "stone" (boulder hut)   "cave" (a hollow hill of rock)
          wallColor, roofColor, lining (the color inside)
          doors / windows: [{ side: "f" front "b" back "l" left "r" right, at, w, h, y }] }                        */
const LOG = "#8f6c46", mixed = (c, k) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();

// A ring that is almost a rectangle, but with soft round corners. n: how square (2 = round, 12 = nearly a box)
function ringAt(A, B, n, a) { const c = Math.cos(a), s = Math.sin(a), r = Math.pow(Math.pow(Math.abs(c) / A, n) + Math.pow(Math.abs(s) / B, n), -1 / n); return [r * c, r * s]; }
// Stack rings on top of each other and wrap a skin around them. rings: [[half wide, half deep, height, how square], ...]
// skip(x, y, z): leave a hole here.   bump(x, y, z): push the skin in or out a bit
function skin(k, mat, rings, o = {}) {
  const N = o.around || 48, pos = [], uv = [], idx = [], cz = o.cz || 0, sc = o.scale || 0.5; let v = 0;
  rings.forEach((R, j) => { if (j) { const q = rings[j - 1]; v += Math.hypot(R[2] - q[2], Math.min(R[0] - q[0], R[1] - q[1])); } const round = Math.PI * (R[0] + R[1]); for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, [x, z] = ringAt(Math.max(0.01, R[0]), Math.max(0.01, R[1]), R[3], a), b = o.bump && R[0] > 0.02 ? o.bump(x, R[2], z + cz) : 0, l = Math.hypot(x, z) || 1; pos.push(x + (x / l) * b, R[2] + b * 0.35, cz + z + (z / l) * b); uv.push((i / N) * Math.max(1, Math.round(round * sc)), v * sc); } });
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) { const p = j * (N + 1) + i, q = p + N + 1, m = [0, 1, 2].map((c) => (pos[p * 3 + c] + pos[(q + 1) * 3 + c]) / 2); if (o.skip && o.skip(...m)) continue; if (o.inner) idx.push(p, p + 1, q, p + 1, q + 1, q); else idx.push(p, q, p + 1, p + 1, q, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j < rings.length; j++) { const p = j * (N + 1), q = p + N; for (let c = 0; c < 3; c++) { const m = (n.array[p * 3 + c] + n.array[q * 3 + c]) / 2; n.array[p * 3 + c] = n.array[q * 3 + c] = m; } }      // (hide the seam)
  return k.add(mat, g, o);
}
// One big leaf: it starts at (x, y, z), points along angle a, and droops
export function bigLeaf(k, x, y, z, a, L, w, droop, color, lift = 0) {
  const pos = [], idx = [], c = Math.cos(a), s = Math.sin(a), n = 5; for (let i = 0; i <= n; i++) { const t = i / n, r = L * t, h = lift * t * L - droop * t * t, W = w * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI) * 0.5 + 0.004; for (const g of [-1, 0, 1]) pos.push(x + c * r - s * g * W, y + h + (g ? -W * 0.45 : 0.01), z + s * r + c * g * W); if (i < n) for (const q of [0, 1]) { const p = i * 3 + q; idx.push(p, p + 1, p + 3, p + 1, p + 4, p + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.add("leaf", g, { color });
}
export function boulder(k, x, y, z, r, color = "#9a948a", seed = 1, sy = 1) { const L = scansOf("rock"); let g; if (L.length && r > 0.3) { g = L[Math.abs(Math.round(seed)) % L.length].clone(); g.computeBoundingBox(); g.translate(0, -g.boundingBox.max.y / 2, 0).scale(1, 1.15 * sy, 1); } else g = rockGeometry(seed * 13 + 3, 1, 0.85 * sy); g.scale(r, r, r).rotateY(seed * 2.4); k.add("rock", g, { color, x, y, z }); }
const mossy = (rock, moss, line) => { const A = new THREE.Color(rock), B = new THREE.Color(moss); return (c, x, y, z, ny) => { const n = noise(x * 0.9 + 3, z * 0.9 + y * 0.5); c.copy(A).multiplyScalar(0.94 + n * 0.26 + noise(y * 2.2 + n, 4) * 0.14).lerp(B, clamp((ny - line + n * 0.35) * 3)); }; };

export function shell(k, o) {
  const S = { walls: [], floors: [], o }, { w, d, fh, wh, rise } = o, style = o.style || "leaf", cave = style === "cave", t = 0.13, top = fh + wh, wallC = o.wallColor || LOG, trim = o.trim || "#7a5a38", over = o.over || 0.7, R = seeded(Math.round(w * 31 + d * 7));
  const box = (x0, x1, z0, z1, y0, y1) => S.walls.push({ x0, x1, z0, z1, y0, y1 });
  // the floor: packed earth on a bed of stone
  k.box("rock", w + 0.1, fh - 0.06 + 0.9, d + 0.1, 0, -0.9, -d / 2, { color: cave ? "#8d877c" : o.baseColor || "#a39c90" });
  k.box(o.floorMat || "plain", w, 0.06, d, 0, fh - 0.06, -d / 2, { color: o.floorColor || "#b59468", flat: o.floorFlat });
  S.floors.push({ x0: -w / 2, x1: w / 2, z0: -d, z1: 0.1, y: fh });
  const out = cave ? 0.85 : 0.05; box(-w / 2 - out, w / 2 + out, -d - out, -d, -1, fh - 0.3); box(-w / 2 - out, -w / 2, -d, 0, -1, fh - 0.3); box(w / 2, w / 2 + out, -d, 0, -1, fh - 0.3);
  const doors = [];
  for (const side of ["f", "b", "l", "r"]) {
    if ((o.open || "").includes(side)) continue;
    const long = side === "f" || side === "b", L = long ? w : d, holes = [];
    for (const q of o.doors || []) if (q.side === side) { holes.push({ a: q.at - q.w / 2, b: q.at + q.w / 2, y0: 0, y1: q.h, door: true, q }); doors.push(q); }
    if (!cave) for (const q of o.windows || []) if (q.side === side) holes.push({ a: q.at - q.w / 2, b: q.at + q.w / 2, y0: q.y, y1: q.y + q.h, q });
    holes.sort((a, b) => a.a - b.a);
    // at(): one board along this wall. out: how far it sticks out
    const spot = (m, off) => (side === "f" ? [m, off] : side === "b" ? [m, -d - off] : side === "l" ? [-w / 2 - off, m - d / 2] : [w / 2 + off, m - d / 2]);
    const at = (a, b, y0, y1, mat, color, th = t, off = 0) => { if (b - a < 0.01 || y1 - y0 < 0.01) return; const [x, z] = spot((a + b) / 2, off - t / 2); k.box(mat, long ? b - a : th, y1 - y0, long ? th : b - a, x, fh + y0, z, { color, lined: true }); };
    const pad = cave ? 0.75 : 0, deep = cave ? 0.35 : t;
    const solid = (a, b) => { if (b - a < 0.02) return; if (side === "f") box(a, b, -deep, pad * 0.6, fh - 0.3, top); else if (side === "b") box(a, b, -d - pad, -d + deep, fh - 0.3, top); else if (side === "l") box(-w / 2 - pad, -w / 2 + deep, a - d / 2, b - d / 2, fh - 0.3, top); else box(w / 2 - deep, w / 2 + pad, a - d / 2, b - d / 2, fh - 0.3, top); };
    const wall = (a, b, y0, y1) => {
      if (cave || b - a < 0.02 || y1 - y0 < 0.02) return;
      if (style === "stone") { at(a, b, y0, y1, "stone", wallC, 0.24); if (o.lining) at(a, b, y0, y1, "plain", o.lining, 0.02, -0.14); if (!y0) for (let m = a + 0.2; m < b - 0.1; m += R(0.5, 0.75)) { const [x, z] = spot(m, 0.16), r = R(0.26, 0.42); boulder(k, x, fh * 0.5 + R(-0.15, 0.12), z, r, mixed(wallC, R(0.72, 0.95)), Math.floor(R(40)) + 1); } return; }
      at(a, b, y0, y1, "plain", o.lining || "#c0a070", t);                                   // mud wall inside...
      const n = Math.max(1, Math.round((b - a) / 0.29)), g = (b - a) / n; for (let i = 0; i < n; i++) { const [x, z] = spot(a + (i + 0.5) * g, 0.05), r = g * 0.56; k.cyl("wood", r, r * R(0.9, 1), y1 - y0, x, fh + y0, z, { color: mixed(wallC, R(0.8, 1.06)), sides: 7 }); }      // ...and logs outside
    };
    let x = -L / 2, sx = -L / 2;
    for (const h of holes) {
      wall(x, h.a, 0, wh); wall(h.a, h.b, h.y1, wh); if (!h.door) wall(h.a, h.b, 0, h.y0); x = h.b;
      if (h.door) { solid(sx, h.a); sx = h.b; }
      if (cave) continue;
      // logs around the hole. They poke into the hole a tiny bit (e): two boards must never end in exactly the same place, or they flicker!
      const f = 0.11, e = 0.008, T = t + (style === "stone" ? 0.3 : 0.26);
      at(h.a - f, h.a + e, h.y0, h.y1 + f, "wood", trim, T); at(h.b - e, h.b + f, h.y0, h.y1 + f, "wood", trim, T); at(h.a - f * 2, h.b + f * 2, h.y1 - e, h.y1 + f - 0.002, "wood", mixed(trim, 0.9), T + 0.06);
      if (!h.door) {
        at(h.a - f * 1.6, h.b + f * 1.6, h.y0 - f, h.y0 + e, "wood", mixed(trim, 0.9), T + 0.08, 0.02); at(h.a, h.b, h.y0, h.y1, "glass", "#ffffff", 0.02); const m = (h.a + h.b) / 2, v = (h.y0 + h.y1) / 2; at(m - 0.025, m + 0.025, h.y0, h.y1, "wood", trim, 0.06); at(h.a, h.b, v - 0.025, v + 0.025, "wood", trim, 0.052);
        for (let i = 0; i < 4; i++) { const q = lerp(h.a - 0.05, h.b + 0.05, i / 3), [X, Z] = spot(q, 0.2); bigLeaf(k, X, fh + h.y1 + 0.16, Z, side === "f" ? Math.PI / 2 : side === "b" ? -Math.PI / 2 : side === "l" ? Math.PI : 0, 0.5, 0.36, 0.24, i % 2 ? "#5f8a3a" : "#4f7a32"); }
      }
    }
    wall(x, L / 2, 0, wh); solid(sx, L / 2);
  }
  S.top = top; S.peak = top + rise;
  if (cave) return hill(k, S, o, doors, R);
  // fat corner posts
  for (const cx of [-w / 2, w / 2]) for (const cz of [-d, 0]) { if (style === "stone") for (let i = 0; i < 5; i++) boulder(k, cx + R(-0.06, 0.06), fh - 0.25 + i * wh * 0.23, cz + R(-0.06, 0.06), R(0.36, 0.48) * (1 - i * 0.05), mixed(wallC, R(0.72, 0.98)), i + 2 + Math.round(R(20))); else k.cyl("wood", 0.2, 0.17, top + 0.45, cx, -0.4, cz, { color: mixed(trim, 0.9), sides: 9 }); }
  // the roof: shaggy layers of thatch or leaves, closing up to the middle
  const half = Math.min(w, d) / 2 + over, A = w / 2 + over, B = d / 2 + over, y0 = top - 0.12, up = rise + 0.12, RC = o.roofColor || "#a88a52", lay = 4, at3 = (q, drop = 0) => [A - half * q + 0.015, B - half * q + 0.015, y0 + up * Math.pow(q, 0.92) - drop, lerp(11, 2.6, q)];
  for (let i = 0; i < lay; i++) { const a = i / lay, b = (i + 1) / lay, flare = i ? 0.1 : 0, r0 = at3(a); r0[0] += flare; r0[1] += flare; r0[2] -= i ? 0.02 : 0; skin(k, "thatch", [[r0[0] - 0.05, r0[1] - 0.05, r0[2] - 0.17, r0[3]], r0, at3(lerp(a, b, 0.5)), at3(b)], { cz: -d / 2, color: mixed(RC, 0.88 + i * 0.05), around: 56, scale: 0.5 }); }
  skin(k, "thatch", [0, 0.3, 0.65, 1].map((q) => at3(q, 0.17)), { cz: -d / 2, color: mixed(RC, 0.7), around: 40, inner: true, scale: 0.5 });
  const rim = Math.round((A + B) * 2 / 0.42), LC = o.leafColor || "#5f8a3a"; if (o.leaves !== false) for (const [q, n, L] of [[0, rim, 0.75], [0.27, Math.round(rim * 0.72), 0.95], [0.54, Math.round(rim * 0.45), 1]]) { const r = at3(q); for (let i = 0; i < n; i++) { const a = ((i + R(0.5)) / n) * TAU, [x, z] = ringAt(r[0] - 0.12, r[1] - 0.12, r[3], a), c = ringAt(r[0], r[1], 4, a), g = Math.atan2(c[1] / (B * B), c[0] / (A * A)); if (style === "stone" && q) continue; bigLeaf(k, x, r[2] + 0.07, z - d / 2, g, L * R(0.8, 1.15), 0.42, q ? up * 0.3 * L : 0.34, mixed(LC, R(0.72, 1.12)), q ? -0.1 : -0.15); } }
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; k.tube("wood", [[-Math.cos(a) * 0.3, S.peak - 0.3, -d / 2 - Math.sin(a) * 0.3], [0, S.peak + 0.05, -d / 2], [Math.cos(a) * 0.38, S.peak + 0.62, -d / 2 + Math.sin(a) * 0.38]], [0.06, 0.055, 0.03], { color: LOG }); }      // crossed sticks on top
  // you can stand on the roof, if you can get up there!
  S.floors.push({ x0: -A, x1: A, z0: -d / 2 - B, z1: -d / 2 + B, roof: true, y: (x, z) => y0 + up * Math.pow(clamp(Math.min(A - Math.abs(x), B - Math.abs(z + d / 2)) / half), 0.92) });
  return S;
}
// A cave: a rocky hill outside, a smooth hollow inside, and a doorway ringed with boulders
function hill(k, S, o, doors, R) {
  const { w, d, fh, wh, rise } = o, top = fh + wh, rock = o.wallColor || "#9a9186", moss = o.roofColor || "#7f9f4c", peak = S.peak, cz = -d / 2;
  const near = (x, y, z, m) => doors.some((q) => Math.abs(x - q.at) < q.w / 2 + m && y < fh + q.h + m * 0.8 && (q.side === "f" ? z > -1.3 : z < -d + 1.3));
  const ledge = (x, y, z) => { const v = (y + fbm(x * 0.3, z * 0.3, 2) * 1.6) * 0.95, f = v - Math.floor(v); return Math.min(f * 1.5, (1 - f) * 5, 1); };       // layers of rock, like a stack of cushions
  const rough = (x, y, z) => (fbm(x * 0.42 + 7, z * 0.42 + y * 0.35, 3) * 1.5 + noise(x * 1.6, z * 1.6 + y * 1.3) * 0.3 + ledge(x, y, z) * 0.42 - 0.25) * clamp((y + 1.4) / 2);
  const out = []; for (let i = 0; i <= 30; i++) { const q = i / 30, a = q * Math.PI / 2, g = Math.pow(Math.cos(a), 0.62); out.push([(w / 2 + 1.05) * g, (d / 2 + 0.75) * g, -1 + (peak + 1) * Math.pow(Math.sin(a), 0.95), lerp(5, 2.2, q)]); }
  skin(k, "rock", out, { cz, around: 108, scale: 0.34, bump: rough, skip: (x, y, z) => near(x, y, z, 0.25), tint: mossy(rock, moss, 0.62) });
  const inn = []; for (let i = 0; i <= 10; i++) { const q = i / 10, a = q * Math.PI / 2, g = Math.pow(Math.cos(a), 0.45); inn.push([(w / 2 - 0.06) * g, (d / 2 - 0.06) * g, fh - 0.05 + (wh + rise * 0.42) * Math.sin(a), lerp(9, 2.4, q)]); }
  skin(k, "rock", inn, { cz, around: 60, scale: 0.3, inner: true, bump: (x, y, z) => -Math.max(0, noise(x * 0.9, z * 0.9 + y)) * 0.16, skip: (x, y, z) => near(x, y, z, 0.12), tint: (c, x, y, z) => c.set(o.lining || "#dccbb0").multiplyScalar(0.95 + noise(x * 1.3, z * 1.3 + y * 0.8) * 0.12) });
  // the doorway
  for (const q of doors) {
    const f = q.side === "f", z0 = f ? 0.22 : -d - 0.22, n = 13, hw = q.w / 2 + 0.36, hh = q.h + 0.32, ex = Math.max(0, q.h - 3.4) * 0.3; for (const g of [-1, 1]) k.box("rock", 0.5 + ex, q.h + 0.5 + ex, 1.5, q.at + g * (q.w / 2 + 0.25 + ex / 2), fh - 0.1, z0 * 0.4 + (f ? 0 : -d * 0.6), { color: mixed(rock, 0.82) }); k.box("rock", q.w + 0.9 + ex * 2, 0.55 + ex, 1.5, q.at, fh + q.h + 0.02, z0 * 0.4 + (f ? 0 : -d * 0.6), { color: mixed(rock, 0.78) });
    for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * Math.PI, side = Math.abs(Math.cos(a)) > 0.75, x = q.at - Math.sign(Math.cos(a)) * hw * Math.min(1, Math.abs(Math.cos(a)) * 1.25), y = fh + hh * Math.pow(Math.sin(a), 0.6); boulder(k, x + (side ? -Math.sign(Math.cos(a)) * R(0.08, 0.25) : 0), Math.max(0.1, y) + R(0.05), z0 + (f ? 1 : -1) * R(0.1, 0.45), R(0.34, 0.52), mixed(rock, R(0.84, 1.08)), i + 3); }
    for (let i = 0; i < 9; i++) bigLeaf(k, q.at - hw + (i / 8) * hw * 2, fh + hh + R(0.28, 0.5), z0 + (f ? 0.5 : -0.5), (f ? 1 : -1) * Math.PI / 2 + R(-0.5, 0.5), R(0.5, 0.8), 0.24, R(0.35, 0.7), mixed("#5f8a3a", R(0.7, 1.1)));
  }
  for (let i = 0; i < 24; i++) { const a = R(TAU), [x, z] = ringAt(w / 2 + 1.1, d / 2 + 0.85, 5, a); if (near(x, 0, z + cz, 0.9) || (z + cz > 0 && doors.some((q) => q.side === "f" && Math.abs(x - q.at) < q.w / 2 + 0.9))) continue; boulder(k, x, R(0, 0.3), z + cz, R(0.4, 1.15), mixed(rock, R(0.8, 1.05)), i + 5); }
  const A = w / 2 + 0.95, B = d / 2 + 0.75; S.floors.push({ x0: -A, x1: A, z0: cz - B, z1: cz + B, roof: true, under: 0.6, y: (x, z) => { const q = clamp(Math.pow(Math.pow(Math.abs(x) / A, 3.4) + Math.pow(Math.abs(z - cz) / B, 3.4), 1 / 3.4)); return Math.max(fh + wh * 0.9, -1 + (peak + 1) * Math.pow(1 - Math.pow(q, 3.2), 0.48)) + 0.12; } });
  return S;
}
// A ramp or steps going up to a door. Returns how long it is.
export function ramp(k, S, x, w, fh, o = {}) {
  const len = o.len || Math.max(0.9, fh * 2.6), ang = Math.atan2(fh, len);
  k.box("wood", w, 0.07, Math.hypot(fh, len), x, fh / 2 - 0.035, len / 2, { color: o.color || "#b58a5a", rx: ang });
  for (let i = 1; i < 7; i++) k.box("wood", w, 0.035, 0.05, x, fh * (1 - i / 7) + 0.015, (len * i) / 7, { color: "#8a6238", rx: ang });
  S.floors.push({ x0: x - w / 2 - 0.05, x1: x + w / 2 + 0.05, z0: -0.05, z1: len + 0.05, y: (a, z) => fh * clamp(1 - z / len) });
  return len;
}
export function steps(k, S, x, w, fh, o = {}) {
  const n = Math.max(1, Math.round(fh / 0.19)), dz = 0.32; for (let i = 0; i < n; i++) { const y = fh * (1 - (i + 1) / (n + 1)); k.box(o.mat || "stone", w, y + 0.5, dz, x, -0.5, dz * (i + 0.5), { color: o.color || "#c6bfb4" }); }
  S.floors.push({ x0: x - w / 2, x1: x + w / 2, z0: -0.05, z1: dz * n + 0.1, y: (a, z) => fh * clamp(1 - z / (dz * n + 0.1)) }); return dz * n;
}
// An open door leaf, swung back against the wall
export function doorLeaf(k, x, fh, w, h, o = {}) {
  const a = o.swing === undefined ? 1.9 : o.swing, g = o.hinge || -1; const cx = x + g * (w / 2) - Math.cos(a) * (w / 2) * g, cz = Math.sin(a) * w / 2;
  k.box("wood", w, h, 0.06, cx, fh + h / 2, cz, { color: o.color || "#8a5a36", ry: g * a }); return [cx, cz];
}

// ================================================================
//  PUTTING IT ON THE LAND
// ================================================================
// rot: 0, 1, 2 or 3 quarter turns. Everything solid gets turned too.
export const turn = (x, z, rot) => (rot === 1 ? [z, -x] : rot === 2 ? [-x, -z] : rot === 3 ? [-z, x] : [x, z]);
export function put(scene, k, S, x, z, { rot = 0, y = heightAt(x, z), shadow = true } = {}) {
  const obj = k instanceof Kit ? k.glue(shadow) : k; obj.position.set(x, y, z); obj.rotation.y = rot * Math.PI / 2; obj.updateMatrixWorld(true); scene.add(obj);
  const flip = (b) => { const [ax, az] = turn(b.x0, b.z0, rot), [bx, bz] = turn(b.x1, b.z1, rot); return { x0: x + Math.min(ax, bx), x1: x + Math.max(ax, bx), z0: z + Math.min(az, bz), z1: z + Math.max(az, bz) }; };
  const back = (4 - rot) % 4, walls = (S ? S.walls : []).map((w) => Object.assign(flip(w), { y0: y + w.y0, y1: y + w.y1, tag: w.tag })), floors = (S ? S.floors : []).map((f) => Object.assign(flip(f), { roof: f.roof, under: f.under, porch: f.porch, y: typeof f.y === "function" ? (a, b) => { const [lx, lz] = turn(a - x, b - z, back); return y + f.y(lx, lz); } : y + f.y }));
  let r = 0.5; for (const b of [...walls, ...floors]) r = Math.max(r, Math.abs(b.x0 - x), Math.abs(b.x1 - x), Math.abs(b.z0 - z), Math.abs(b.z1 - z));
  const place = addPlace(x, z, r, walls, floors);
  return { obj, place, x, y, z, rot, S,
    at: (lx, ly, lz) => { const [a, b] = turn(lx, lz, rot); return V3(x + a, y + ly, z + b); },          // a spot in the building -> a spot in the world
    local: (wx, wz) => turn(wx - x, wz - z, back),
    remove() { scene.remove(obj); solidPlaces.delete(place); obj.traverse((q) => q.geometry && q.geometry.dispose()); } };
}
// Is the ground under here flat enough? (Used when you place something.)
export function slopeUnder(x, z, w, d) { let lo = 1e9, hi = -1e9; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const h = heightAt(x + (i / 4 - 0.5) * w, z + (j / 4 - 0.5) * d); lo = Math.min(lo, h); hi = Math.max(hi, h); } return { lo, hi }; }
export { lerp, THREE };
