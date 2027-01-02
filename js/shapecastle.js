/*
  ================================================================
   shapecastle.js — THE PRIZES FOR SOLVING PUZZLES
  ================================================================
  A sundial that really tells the time on your farm, and a HUGE castle
  made of solid shapes: cubes, cylinders, cones, pyramids, and a ball.
  (These go in the build box with everything else. See catalog.js.)
*/
import * as THREE from "../lib/three.module.js";
import { TAU, lerp, clamp } from "./world.js";
import { Kit } from "./kit.js";
const solid = (S, w, d, h, x = 0, z = 0) => S.walls.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: -0.6, y1: h }), stand = (S, w, d, h, x = 0, z = 0) => S.floors.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y: h });
const C = ["#e0505e", "#3f8fd8", "#f0b429", "#4ba35a", "#9a62c8", "#f08a3c"];
export const SHAPES3D = {
  p_sundial: ["🕰️", "Sundial", {}, 2.2, 2.2, (k, S) => {
    k.cyl("smooth", 1, 0.95, 0.3, 0, -0.1, 0, { color: "#c9c0ae", sides: 32 }); k.cyl("smooth", 0.34, 0.3, 0.55, 0, 0.2, 0, { color: "#b8ae9c", sides: 20 }); k.cyl("smooth", 0.78, 0.82, 0.12, 0, 0.72, 0, { color: "#e4dcc8", sides: 36 }); k.cyl("smooth", 0.8, 0.8, 0.03, 0, 0.83, 0, { color: "#e6b23a", sides: 36, open: true });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = 0.66; k.box("gold", i % 3 ? 0.03 : 0.06, 0.02, i % 3 ? 0.1 : 0.18, Math.sin(a) * r, 0.835, -Math.cos(a) * r, { color: "#c8902a", ry: -a }); } k.poly("gold", [[0, 0.84, 0.3], [0, 0.84, -0.3], [0, 1.32, -0.3]], { color: "#e6b23a" }); k.poly("gold", [[0, 0.84, 0.3], [0, 1.32, -0.3], [0, 0.84, -0.3]], { color: "#e6b23a" });
    const H = new Kit(); H.box("plain", 0.07, 0.012, 0.56, 0, 0.843, -0.28, { color: "#4a4238" }); S.parts = [{ k: H, move: (o) => { o.rotation.y = -(game.time + 0.25) * TAU; } }]; solid(S, 1.5, 1.5, 1.1);      // (the shadow goes around once every farm day)
  }, { cat: "prize", prize: "sundial", from: "Puzzle Stones", how: "Open 4 different Puzzle Stones to win this!" }],
  g_shapes: ["🏰", "Shape Castle", { wood: 16, stone: 16 }, 9.4, 8.4, (k, S) => {
    const box = (c, s, x, y, z) => k.box("smooth", s - 0.03, s - 0.03, s - 0.03, x, y, z, { color: C[c] }), cone = (c, r, h, x, y, z) => k.add("smooth", new THREE.ConeGeometry(r, h, 28), { color: C[c], x, y: y + h / 2, z }), pyr = (c, r, h, x, y, z) => k.add("smooth", new THREE.ConeGeometry(r * 1.414, h, 4).rotateY(Math.PI / 4), { color: C[c], x, y: y + h / 2, z });
    k.box("stone", 9.2, 1.4, 8.2, 0, -1.28, 0, { color: "#d8cfba" }); stand(S, 9.2, 8.2, 0.12); const Y = 0.12;
    // a rainbow ramp up to the door, for when it's built on a hill
    const rampY = (z) => Y - ((z - 4.05) / 3.6) * 1.55; for (let i = 0; i < 6; i++) { const z0 = 4.05 + i * 0.6, z1 = z0 + 0.6, s = new THREE.Shape(); s.moveTo(z0, rampY(z0)); s.lineTo(z1, rampY(z1)); s.lineTo(z1, -1.8); s.lineTo(z0, -1.8); k.add("smooth", new THREE.ExtrudeGeometry(s, { depth: 2.6, bevelEnabled: false }).rotateY(-Math.PI / 2), { color: C[i], x: 1.3 }); } S.floors.push({ x0: -1.3, x1: 1.3, z0: 4.05, z1: 7.65, y: (x, z) => rampY(z) });
    // four round towers (cylinders) with pointy hats (cones)
    for (const [x, z, c, d] of [[-3.6, -3, 1, 0], [3.6, -3, 4, 2], [-3.6, 2.9, 3, 5], [3.6, 2.9, 0, 1]]) { const h = z < 0 ? 4.6 : 3.3; k.cyl("smooth", 0.85, 0.85, h, x, Y, z, { color: C[c], sides: 30 }); k.cyl("smooth", 0.98, 0.98, 0.22, x, Y + h, z, { color: "#fff6e4", sides: 30 }); cone(d, 1.05, 1.7, x, Y + h + 0.22, z); k.ball("gold", 0.16, x, Y + h + 2, z, { color: "#f0c040" }); k.cyl("plain", 0.3, 0.3, 0.05, x, Y + h * 0.62, z + 0.84, { color: "#3a2a20", rx: Math.PI / 2, sides: 20 }); solid(S, 1.6, 1.6, h, x, z); }
    // walls made of cubes, with an arch to walk through
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) box((i + j * 2) % 6, 1, -2.5 + i, Y + j, -3.2); for (const x of [-2.6, 2.6]) for (let j = 0; j < 2; j++) box((j + (x > 0 ? 3 : 1)) % 6, 1, x, Y + j, 3); solid(S, 6, 1, 2.1, 0, -3.2); solid(S, 1, 1, 2.1, -2.6, 3); solid(S, 1, 1, 2.1, 2.6, 3); for (const g of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -2.1 + i; box((i + (g > 0 ? 2 : 4)) % 6, 1, g * 3.9, Y, z); } solid(S, 1, 5, 1.1, -3.9, -0.1); solid(S, 1, 5, 1.1, 3.9, -0.1);
    { const s = new THREE.Shape(); s.moveTo(-2.1, 0); s.lineTo(-2.1, 2.1); s.absarc(0, 2.1, 2.1, Math.PI, 0, true); s.lineTo(2.1, 0); s.lineTo(1.35, 0); s.lineTo(1.35, 2.1); s.absarc(0, 2.1, 1.35, 0, Math.PI, false); s.lineTo(-1.35, 0); k.add("smooth", new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false, curveSegments: 24 }), { color: C[2], y: Y, z: 2.55 }); } solid(S, 0.75, 0.9, 2.2, -1.72, 3); solid(S, 0.75, 0.9, 2.2, 1.72, 3);
    // the middle: steps made of boxes, up to a tower with a pyramid roof
    for (let i = 0; i < 4; i++) { const w = 3.6 - i * 0.55, h = 0.42, z = -1.5; k.box("smooth", w, h * (i + 1), w * 0.86, 0, Y, z, { color: C[(i + 1) % 6] }); stand(S, w, w * 0.86, Y + h * (i + 1), 0, z); } for (const x of [-0.72, 0.72]) for (const z of [-2.1, -0.9]) k.cyl("smooth", 0.1, 0.1, 2, x, Y + 1.66, z, { color: "#fff6e4", sides: 14 }); pyr(0, 1.1, 1.3, 0, Y + 3.66, -1.5); k.ball("gold", 0.2, 0, Y + 5.1, -1.5, { color: "#f0c040" });
    // blocks to climb on: a ball, a wedge, and a big cube
    k.ball("smooth", 0.62, -2.3, Y + 0.6, 1.2, { color: C[5], sides: 30, rows: 20 }); solid(S, 1, 1, 1.1, -2.3, 1.2); box(1, 1, 2.2, Y, 1.1); stand(S, 1, 1, Y + 1, 2.2, 1.1); { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1.7, 0); s.lineTo(1.7, 0.98); k.add("smooth", new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }), { color: C[3], x: 0, y: Y, z: 0.6 }); } S.floors.push({ x0: 0, x1: 1.72, z0: 0.6, z1: 1.6, y: (x) => Y + clamp(x / 1.7) * 0.98 }); void lerp;
  }, { cat: "prize", prize: "shapecastle", from: "Puzzle Stones", how: "Open all 13 Puzzle Stones to win this!", huge: true, big: true }],
};
