/*
  ================================================================
   farms.js — DINOSAUR HOMES, FENCES, FEEDERS
  ================================================================
  Everything that belongs to one of your four bird farms. HOUSES says how
  big each house is. Change the numbers and the whole house changes,
  inside and out, and the birds still find their perches.
*/
import * as THREE from "../lib/three.module.js";
import { U, YARD_W, YARD_H, FARM_SPOTS, TAU, lerp, clamp, heightAt, seeded } from "./world.js";
import { Kit, materials, addPlace, V3 } from "./kit.js";
import { shell, ramp, put, bigLeaf, boulder } from "./carpenter.js";
import { rockGeometry } from "./plants.js";
import { shared } from "./land.js";

// ---------- From game.js's measuring units to the 3D world, and back ----------
export const toX = (id, gx) => FARM_SPOTS[id].x + gx / U - YARD_W / 2;
export const toZ = (id, gy) => FARM_SPOTS[id].z + gy / U - YARD_H / 2;
export const toGX = (id, x) => (x - FARM_SPOTS[id].x + YARD_W / 2) * U;
export const toGY = (id, z) => (z - FARM_SPOTS[id].z + YARD_H / 2) * U;
export const inFarm = (id, x, z, pad = 0) => Math.abs(x - FARM_SPOTS[id].x) < YARD_W / 2 + pad && Math.abs(z - FARM_SPOTS[id].z) < YARD_H / 2 + pad;

// w: wide, d: deep, fh: floor height, wh: wall height, rise: roof height (all in meters)
const SIZES = [null, { w: 7.8, d: 6.4, fh: 0.25, wh: 2.25, rise: 2.5 }, { w: 9.4, d: 7.6, fh: 0.28, wh: 2.5, rise: 2.8 }, { w: 11.6, d: 9.2, fh: 0.2, wh: 3, rise: 2.9, rock: 0.9 }];
export const HOUSES = { backyard: SIZES, pond: SIZES, meadow: SIZES, lagoon: SIZES };
// First a leaf hut, then a stone hut, then a great cave. Every valley has its own colors.
const STYLE = {
  backyard: [null, { style: "leaf", wallColor: "#c79a66", roofColor: "#d8c270" }, { style: "stone", wallColor: "#b5ab9a", roofColor: "#b8955a" }, { style: "cave", wallColor: "#c4b8a4", roofColor: "#6f8f45", gem: "#7ae0d0" }],
  pond: [null, { style: "leaf", wallColor: "#b09c70", roofColor: "#b2c474", leafColor: "#4f8a4a" }, { style: "stone", wallColor: "#9aa8a2", roofColor: "#8f9a5a" }, { style: "cave", wallColor: "#a8b3a8", roofColor: "#4f7f45", gem: "#8ab4ff" }],
  meadow: [null, { style: "leaf", wallColor: "#dba868", roofColor: "#f0c870", leafColor: "#7f9a3f" }, { style: "stone", wallColor: "#c9a582", roofColor: "#c89c52" }, { style: "cave", wallColor: "#d4ab84", roofColor: "#8a9a4a", gem: "#ffb0e0" }],
  lagoon: [null, { style: "leaf", wallColor: "#d0ac78", roofColor: "#e6cb84", leafColor: "#5f9a4a" }, { style: "stone", wallColor: "#6e6a68", roofColor: "#b09a5e" }, { style: "cave", wallColor: "#857c78", roofColor: "#5f7f3f", gem: "#ff9a4a" }],
};
export const DOOR_W = 1.15, DOOR_H = 1.95;
export const doorX = (H) => -H.w * 0.16;

// Where the nests, beds and the egg warmer go inside. hooks.js uses this so the dinosaurs sleep in the right places.
export function inside(id, tier, nests, need) {
  const H = HOUSES[id][tier], { w, d, fh } = H, out = { nests: [], slots: [], bars: [], H }, R = seeded(5), nw = 1.05;
  for (let i = 0; i < nests; i++) out.nests.push({ x: -w / 2 + 0.75 + i * nw, y: fh + 0.14, z: -d + 0.8, w: nw });
  const gap = 1.3, cols = Math.floor((w - 1.5) / gap), rows = Math.ceil(need / cols), za = -d + (rows > 2 ? 2.3 : 2.5), zb = -1.5;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) out.slots.push({ x: w / 2 - 0.85 - i * gap + (R() - 0.5) * 0.2 - (j % 2) * 0.3, y: fh, z: rows > 1 ? lerp(za, zb, j / (rows - 1)) : (za + zb) / 2, yaw: (R() - 0.5) * 1.2 + (i % 2) * 0.4 });
  out.incubator = { x: -w / 2 + 0.75, y: fh + 0.72, z: -0.95 };
  out.lamp = { x: 0, y: fh + H.wh - 0.05, z: -d / 2 };
  return out;
}
// A round nest made of twigs and straw
export function nestRing(k, x, y, z, r = 0.34) {
  k.cyl("straw", r, r, 0.05, x, y - 0.1, z, { color: "#dcbf74", sides: 16 }); k.add("straw", new THREE.TorusGeometry(r, 0.11, 7, 18).rotateX(Math.PI / 2), { color: "#c9a25c", x, y: y - 0.05, z });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + 0.1, b = a + 0.75 * (i % 2 ? 1 : -1), h = 0.03 + (i % 3) * 0.035; k.tube("wood", [[x + Math.cos(a) * (r + 0.13), y - 0.06 + h, z + Math.sin(a) * (r + 0.13)], [x + Math.cos(b) * (r + 0.06), y + h, z + Math.sin(b) * (r + 0.06)]], 0.017, { color: i % 3 ? "#7a5a3a" : "#94714a", sides: 4 }); }
}
export function crystals(k, x, y, z, s, color) { [[0, 0, 1, 0], [0.16, 0.05, 0.66, -0.35], [-0.15, 0.04, 0.72, 0.32], [0.03, 0.15, 0.5, 0.1], [-0.05, -0.14, 0.58, -0.12]].forEach(([a, b, h, r]) => { const g = new THREE.CylinderGeometry(0.075 * s, 0.1 * s, h * 0.7 * s, 6).translate(0, h * 0.35 * s, 0), c = new THREE.ConeGeometry(0.075 * s, 0.16 * s, 6).translate(0, h * 0.7 * s + 0.08 * s, 0); for (const q of [g, c]) k.add("gem", q, { color, x: x + a * s, y, z: z + b * s, rz: r }); }); }

export function buildHouse(scene, id, tier, nests, need) {
  const H = HOUSES[id][tier], st = STYLE[id][tier], k = new Kit(), { w, d, fh, wh } = H, dx = doorX(H), N = inside(id, tier, nests, need), cave = tier === 3;
  const win = (side, at, W = 0.9) => ({ side, at, w: W, h: 0.8, y: 1.1 }), windows = [win("f", w * 0.27, 1.1), win("l", -d * 0.14), win("b", w * 0.24), win("r", 0.3)];
  const S = shell(k, Object.assign({}, H, st, { floorColor: "#b08f62", windows, doors: [{ side: "f", at: dx, w: DOOR_W, h: DOOR_H }] }));
  const len = ramp(k, S, dx, 1.3, fh, { color: "#a58458" });
  // soft ferns and straw to sleep on
  k.box("straw", w - 0.5, 0.03, d - 0.5, 0, fh, -d / 2, { color: "#dcc384", scale: 0.45 }); const R = seeded(9); for (let i = 0; i < 26; i++) { const x = R(-w / 2 + 0.6, w / 2 - 0.6), z = R(-d + 0.6, -0.6); for (let j = 0; j < 3; j++) bigLeaf(k, x, fh + 0.05, z, R(TAU), R(0.35, 0.6), 0.2, 0.03, ["#6f9a45", "#86a552", "#5d8a3c"][j], 0.05); }
  for (const q of N.nests) nestRing(k, q.x, q.y, q.z);
  // the egg warmer sits on a tree stump
  const q = N.incubator; k.cyl("wood", 0.5, 0.42, q.y - fh - 0.04, q.x, fh, q.z, { color: "#7a5a3a", sides: 13 }); k.cyl("plain", 0.42, 0.42, 0.04, q.x, q.y - 0.045, q.z, { color: "#d0a870", sides: 13 }); k.cyl("plain", 0.28, 0.28, 0.005, q.x, q.y - 0.005, q.z, { color: "#b98f58", sides: 13 }); for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; k.tube("wood", [[q.x + Math.cos(a) * 0.36, fh + 0.25, q.z + Math.sin(a) * 0.36], [q.x + Math.cos(a) * 0.62, fh + 0.03, q.z + Math.sin(a) * 0.62]], [0.12, 0.04], { color: "#6e4f32" }); } S.walls.push({ x0: q.x - 0.45, x1: q.x + 0.45, z0: q.z - 0.45, z1: q.z + 0.45, y0: fh - 0.3, y1: q.y + 0.4 });
  // log beams, and a lantern full of fireflies
  if (!cave) for (let i = -1; i <= 1; i++) k.add("beam", new THREE.CylinderGeometry(0.1, 0.1, d + 0.5, 8).rotateX(Math.PI / 2), { color: "#8a6540", x: i * w * 0.3, y: fh + wh + 0.02, z: -d / 2 });
  const l = N.lamp; k.cyl("lampTop", 0.012, 0.012, 0.5, l.x, l.y - 0.02, l.z, { color: "#6a5236", sides: 4 }); k.ball("lamp", 0.13, l.x, l.y - 0.14, l.z, { color: "#ffe2a8", sy: 1.15 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; k.tube("lampTop", [[l.x, l.y + 0.03, l.z], [l.x + Math.cos(a) * 0.15, l.y - 0.12, l.z + Math.sin(a) * 0.15], [l.x, l.y - 0.31, l.z]], 0.012, { color: "#6a5236", sides: 4 }); }
  // torches by the door
  for (const g of cave ? [-1, 1] : [1]) { const x = dx + g * (cave ? 1.55 : 0.95), z = cave ? 1.25 : 0.24, y = cave ? 0 : fh + 1.05; k.cyl("wood", 0.05, 0.065, cave ? 1.6 : 0.55, x, y, z, { color: "#6e4f32", sides: 7 }); k.ball("glow", 0.11, x, y + (cave ? 1.72 : 0.67), z, { color: "#ffb04a", sy: 1.5, sides: 8 }); k.ball("glow", 0.06, x, y + (cave ? 1.85 : 0.8), z, { color: "#ffe28a", sy: 1.8, sides: 7 }); }
  if (tier === 2) for (let i = 0; i < 12; i++) { const x = w * 0.27 - 0.55 + i * 0.1; k.ball("plain", 0.07, x, fh + 1.02 + (i % 3) * 0.04, 0.32 + (i % 2) * 0.06, { color: ["#e8556a", "#f2c14e", "#ffffff", "#b46ad8"][i % 4], sides: 7, rows: 5 }); bigLeaf(k, x, fh + 0.98, 0.3, R(0, Math.PI), 0.24, 0.1, 0.12, "#5f8a3a", 0.2); }
  if (cave) { const r = w / 2 - 0.55; for (const [x, y, z, s] of [[-r, fh, -d * 0.5, 0.9], [r, fh, -d + 0.75, 1.1], [r - 0.5, fh, -d + 0.5, 0.6], [r, fh, -0.9, 0.7], [-w / 2 - 0.9, 0.1, 0.5, 1.3], [w / 2 + 0.6, 0.1, 0.7, 1]]) crystals(k, x, y, z, s, st.gem); }
  const X = toX(id, PLACES[id].coop.x), Z = toZ(id, PLACES[id].coop.y), B = put(scene, k, S, X, Z); B.N = N; B.H = H; B.rampLen = len; B.doorX = dx;
  // the door that closes at night: a big round stone for the caves, a log door for the huts
  const dk = new Kit(); if (tier > 1) { const g = rockGeometry(4, 2, 1).scale(DOOR_W * 0.57, DOOR_H * 0.53, 0.14); dk.add("rock", g, { color: st.wallColor, y: DOOR_H * 0.5 }); dk.add("plain", new THREE.TorusGeometry(0.3, 0.035, 6, 20), { color: "#fff2d0", y: DOOR_H * 0.5, z: 0.13 }); } else { for (let i = 0; i < 5; i++) dk.cyl("wood", 0.12, 0.12, DOOR_H - 0.05, -0.46 + i * 0.23, 0, 0, { color: i % 2 ? "#8a6540" : "#9a744a", sides: 8 }); for (const y of [0.35, 1.5]) dk.box("wood", DOOR_W - 0.06, 0.12, 0.07, 0, y, 0.1, { color: "#6e4f32" }); }
  const hinge = new THREE.Group(), leaf = dk.glue(); leaf.position.x = DOOR_W / 2; hinge.add(leaf); hinge.position.set(dx - DOOR_W / 2, fh + 0.02, 0.06); B.obj.add(hinge); B.door = hinge;
  const dw = B.at(dx, fh, 0); B.doorWall = { x0: dw.x - DOOR_W / 2, x1: dw.x + DOOR_W / 2, z0: dw.z - 0.13, z1: dw.z, y0: dw.y - 0.3, y1: dw.y + DOOR_H, off: true }; B.place.walls.push(B.doorWall);
  return B;
}

// ================================================================
//  WHERE THINGS GO IN EACH YARD (in game.js units: 50 = one meter)
// ================================================================
const W = YARD_W * U, HH = YARD_H * U;
export const PLACES = {
  backyard: { coop: { x: W * 0.2, y: HH * 0.36 }, feeder: { x: W * 0.57, y: HH * 0.74 }, waterer: { x: W * 0.79, y: HH * 0.64 }, tree: { x: W * 0.93, y: HH * 0.08, kind: "araucaria" }, dust: { x: W * 0.8, y: HH * 0.26 }, fountain: { x: W * 0.47, y: HH * 0.3 } },
  pond: { coop: { x: W * 0.17, y: HH * 0.34 }, feeder: { x: W * 0.2, y: HH * 0.8 }, water: { x: W * 0.61, y: HH * 0.57, rx: W * 0.285, ry: HH * 0.27 }, tree: { x: W * 0.95, y: HH * 0.06, kind: "willow" } },
  meadow: { coop: { x: W * 0.2, y: HH * 0.36 }, feeder: { x: W * 0.55, y: HH * 0.76 }, waterer: { x: W * 0.77, y: HH * 0.66 }, tree: { x: W * 0.92, y: HH * 0.1, kind: "cycad" }, dust: { x: W * 0.6, y: HH * 0.3 } },
  lagoon: { coop: { x: W * 0.19, y: HH * 0.34 }, feeder: { x: W * 0.22, y: HH * 0.8 }, water: { x: W * 0.62, y: HH * 0.56, rx: W * 0.295, ry: HH * 0.26 }, tree: { x: W * 0.94, y: HH * 0.2, kind: "palm" }, tree2: { x: W * 0.36, y: HH * 0.05, kind: "palm" } },
};
// Openings in each fence: which side, and how far along it (in meters from the middle)
export const GATES = { backyard: [["s", 0], ["w", 3], ["e", 4]], pond: [["e", 0]], meadow: [["s", -2], ["n", 0]], lagoon: [["w", -4], ["e", -4]] };

export function buildFence(scene, id) {
  const f = FARM_SPOTS[id], k = new Kit(), walls = [], beach = false, color = { backyard: "#8f6c46", pond: "#7a6a4a", meadow: "#a8804e", lagoon: "#8a7458" }[id], hw = YARD_W / 2 + 0.6, hh = YARD_H / 2 + 0.6, G = 1.7;
  for (const [side, L] of [["n", hw], ["s", hw], ["w", hh], ["e", hh]]) {
    const along = side === "n" || side === "s", pt = (a) => (along ? [f.x + a, f.z + (side === "n" ? -hh : hh)] : [f.x + (side === "w" ? -hw : hw), f.z + a]), gates = GATES[id].filter((g) => g[0] === side).map((g) => g[1]).sort((a, b) => a - b);
    const runs = []; let s = -L; for (const g of gates) { runs.push([s, g - G]); s = g + G; } runs.push([s, L]);
    for (const [a, b] of runs) {
      const n = Math.max(1, Math.round((b - a) / 2.3)), P = []; for (let i = 0; i <= n; i++) { const t = lerp(a, b, i / n), [x, z] = pt(t); P.push([x, heightAt(x, z), z]); }
      P.forEach(([x, y, z], i) => { const end = i === 0 || i === n; k.cyl("wood", 0.13, 0.11, end ? 1.6 : 1.35, x, y - 0.15, z, { color, sides: 8 }); k.cyl("plain", 0.1, 0.1, 0.02, x, y + (end ? 1.445 : 1.195), z, { color: "#d8b482", sides: 8 }); });
      for (let i = 0; i < n; i++) for (const h of [0.42, 0.95]) { const A = P[i], B = P[i + 1], e = (i % 2) * 0.05; k.tube("wood", [[A[0], A[1] + h + e, A[2]], [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + h + 0.02, (A[2] + B[2]) / 2], [B[0], B[1] + h + 0.05 - e, B[2]]], [0.075, 0.07, 0.06], { color: i % 3 ? color : "#7a5a38", sides: 6 }); k.add("straw", new THREE.TorusGeometry(0.135, 0.022, 5, 10).rotateX(Math.PI / 2), { color: "#d8c08a", x: A[0], y: A[1] + h, z: A[2] }); }
      const [x0, z0] = pt(a), [x1, z1] = pt(b); walls.push({ x0: Math.min(x0, x1) - 0.06, x1: Math.max(x0, x1) + 0.06, z0: Math.min(z0, z1) - 0.06, z1: Math.max(z0, z1) + 0.06, y0: f.y - 3, y1: f.y + 1.05 });
    }
    for (const g of gates) {          // two giant curved tusks over each gate
      for (const e of [-1, 1]) { const P = []; for (let i = 0; i <= 9; i++) { const t = i / 9, q = e * (G + 0.1 + Math.sin(t * 2.2) * 0.35 - t * t * 1.75), [x, z] = pt(g + q); P.push([x, heightAt(...pt(g + e * G)) - 0.4 + Math.sin(t * 1.5) * 3.9, z]); } k.tube("plain", P, P.map((_, i) => 0.2 * (1 - i / 9.6) + 0.02), { color: "#f0e6cc", sides: 9 }); const [bx, bz] = pt(g + e * (G + 0.1)), by = heightAt(bx, bz); for (let i = 0; i < 6; i++) { const a = i * 1.05; boulder(k, bx + Math.cos(a) * 0.36, by + 0.06, bz + Math.sin(a) * 0.36, 0.2 + (i % 3) * 0.05, i % 2 ? "#a39c90" : "#8f887c", i + 2); } }
    }
  }
  const obj = k.glue(); scene.add(obj); addPlace(f.x, f.z, Math.max(hw, hh) + 1, walls, []); return obj;
}
// A locked farm has a board across each gate. Tap it to open the map.
export function buildLock(scene, id, draw) {
  const f = FARM_SPOTS[id], grp = new THREE.Group(), walls = [], hw = YARD_W / 2 + 0.6, hh = YARD_H / 2 + 0.6;
  for (const [side, g] of GATES[id]) {
    const along = side === "n" || side === "s", x = along ? f.x + g : f.x + (side === "w" ? -hw : hw), z = along ? f.z + (side === "n" ? -hh : hh) : f.z + g, y = heightAt(x, z), k = new Kit();
    for (const h of [0.35, 0.75]) k.box("wood", 3.3, 0.14, 0.05, 0, h, 0, { color: "#c9a06a", flat: true }); k.box("wood", 3.3, 0.12, 0.05, 0, 0.62, 0.03, { color: "#b58a5a", rz: 0.16, flat: true });
    const o = k.glue(), sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), new THREE.MeshStandardMaterial({ map: draw(id), roughness: 0.9 })); o.position.set(x, y, z); o.rotation.y = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[side]; sign.position.set(0, 1.35, 0.09); o.add(sign); const bk = new Kit(); bk.box("wood", 1.84, 0.98, 0.06, 0, 0.86, 0.04, { color: "#8a6238", flat: true }); o.add(bk.glue()); grp.add(o);
    walls.push({ x0: x - (along ? 1.7 : 0.1), x1: x + (along ? 1.7 : 0.1), z0: z - (along ? 0.1 : 1.7), z1: z + (along ? 0.1 : 1.7), y0: y - 1, y1: y + 1.2 }); o.userData.tap = { kind: "lock", id };
  }
  scene.add(grp); const p = addPlace(f.x, f.z, Math.max(hw, hh) + 1, walls, []); return { obj: grp, place: p };
}

// ---------- Feeder, waterer, fountain ----------
export function buildFeeder() {      // a hollow log, full of leaves and berries
  const k = new Kit(), L = 1.5, pts = []; for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; pts.push([Math.cos(a) * 0.34, 0.42 + Math.sin(a) * 0.3]); }
  for (let i = 0; i < 10; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], m = Math.atan2(d - b, c - a); k.box("wood", L, Math.hypot(c - a, d - b) + 0.03, 0.07, 0, (b + d) / 2, (a + c) / 2, { color: i % 2 ? "#7a5a3a" : "#86643f", rx: Math.PI / 2 - m, flat: true }); } for (const g of [-1, 1]) { k.add("plain", new THREE.CircleGeometry(0.34, 14, Math.PI, Math.PI).rotateY(g * Math.PI / 2), { color: "#d0a870", x: g * (L / 2 - 0.02), y: 0.42 }); k.add("plain", new THREE.CircleGeometry(0.34, 14, Math.PI, Math.PI).rotateY(-g * Math.PI / 2), { color: "#a87f4c", x: g * (L / 2 - 0.03), y: 0.42 }); for (const e of [-1, 1]) boulder(k, g * 0.5, 0.06, e * 0.24, 0.17, "#948d82", 3 + g + e); }
  const g = k.glue(), f = new Kit(), R = seeded(4); for (let i = 0; i < 46; i++) bigLeaf(f, R(-0.6, 0.6), R(0.28, 0.42), R(-0.18, 0.18), R(TAU), R(0.16, 0.3), 0.11, 0.06, ["#6fa03c", "#86b54a", "#5a8a34", "#a4c45a"][i % 4], 0.35); for (let i = 0; i < 26; i++) f.ball("smooth", 0.045, R(-0.6, 0.6), R(0.38, 0.45), R(-0.16, 0.16), { color: ["#d8324a", "#7a4ab8", "#f2a83a"][i % 3], sides: 7, rows: 5 }); g.fill = f.glue(false); g.add(g.fill); return g;
}
export function buildWaterer() {     // a stone bowl
  const k = new Kit(); k.lathe("rock", [[0.62, -0.1], [0.7, 0.14], [0.66, 0.34], [0.56, 0.38], [0.47, 0.3], [0.3, 0.14], [0, 0.11]], { color: "#a8a296", sides: 18 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; boulder(k, Math.cos(a) * 0.7, 0.05, Math.sin(a) * 0.7, 0.17 + (i % 3) * 0.04, i % 2 ? "#a39c90" : "#8b857a", i + 2); }
  const g = k.glue(), f = new Kit(); f.cyl("water", 0.3, 0.47, 0.16, 0, 0.12, 0, { sides: 20 }); g.fill = f.glue(false); g.add(g.fill); g.ring = new THREE.Group(); g.add(g.ring); return g;
}
export function buildFountain() {
  const k = new Kit(); k.lathe("stone", [[1.25, -0.2], [1.3, 0.4], [1.38, 0.46], [1.38, 0.52], [1.15, 0.52], [1.12, 0.2], [0, 0.2]], { color: "#e8e2d6", sides: 32 }); k.lathe("stone", [[0.3, 0.2], [0.16, 0.5], [0.14, 1], [0.62, 1.2], [0.68, 1.28], [0.6, 1.26], [0.1, 1.16]], { color: "#f2ece0", sides: 24 }); k.lathe("gold", [[0.08, 1.16], [0.06, 1.5], [0.3, 1.64], [0.33, 1.7], [0.04, 1.64], [0.05, 1.8], [0, 1.9]], { color: "#e6b23a", sides: 20 }); k.cyl("water", 1.14, 1.14, 0.02, 0, 0.4, 0, { sides: 32 }); k.cyl("water", 0.6, 0.6, 0.02, 0, 1.23, 0, { sides: 24 }); k.lathe("water", [[0.66, 1.26], [0.78, 1.1], [0.86, 0.8], [0.9, 0.42]], { sides: 24 }); return k.glue();
}
export { clamp, materials, V3 };
