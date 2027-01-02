/*
  ================================================================
   stones.js — THE PUZZLE STONES, AND THEIR TREASURE CHESTS
  ================================================================
  Thirteen old stones stand around the land. Each one has a picture of
  its puzzle, and a treasure chest that opens when you solve it. Half
  a farm day later there's new treasure inside.
  The puzzles themselves are in puzzles.js.
*/
import * as THREE from "../lib/three.module.js";
import { FARM_SPOTS, YARD_W, YARD_H, SPOTS, HALF, heightAt, waterAt, normalAt, pathAt, gameLand, seeded, TAU, damp } from "./world.js";
import { Kit, addPlace } from "./kit.js";
import { trunkIn, addSolid } from "./plants.js";
import { CATALOG } from "./catalog.js";
import { me } from "./player.js";
import { puff } from "./fx.js";
import { X, clock, give, icon } from "./bag.js";
import { big, talking } from "./story.js";
import { KINDS, openPuzzle, brain } from "./puzzles.js";

const AGAIN = 0.5; export const stones = []; let W = null, t0 = 0;
const opened = () => brain().st || (brain().st = {});          // when you opened each chest
export const stonesFound = () => Object.keys(opened()).length;
const full = (s) => { const t = opened()[s.k]; return t === undefined || clock() - t > AGAIN || clock() < t; };
// Find a good spot for each: near a path, flat, and not in anybody's way. (Always the same spots.)
function place() {
  const R = seeded(1212), ks = Object.keys(KINDS), ok = (x, z) => Math.abs(x) < HALF - 30 && Math.abs(z) < HALF - 30 && heightAt(x, z) > waterAt(x, z) + 0.5 && heightAt(x, z) > 0.8 && normalAt(x, z).y > 0.93 && !gameLand(x, z, 4) && !trunkIn(x, z, 5, 5) && !Object.values(FARM_SPOTS).some((f) => Math.abs(x - f.x) < YARD_W / 2 + 4 && Math.abs(z - f.z) < YARD_H / 2 + 4) && !Object.values(SPOTS).some((s) => Math.hypot(x - s.x, z - s.z) < 13);
  for (let gap = 62; gap > 10 && stones.length < ks.length; gap *= 0.8) for (let i = 0; i < 2600 && stones.length < ks.length; i++) { const far = HALF * (0.25 + 0.6 * (stones.length / ks.length)), x = R(-far, far), z = R(-far, far); if (!ok(x, z)) continue; const d = pathAt(x, z).d; if (d < 4.5 || d > 12 || stones.some((s) => Math.hypot(s.x - x, s.z - z) < gap)) continue; let face = 0, bd = 99; for (let a = 0; a < 16; a++) { const t = (a / 16) * TAU, q = pathAt(x + Math.sin(t) * 3, z + Math.cos(t) * 3).d; if (q < bd) { bd = q; face = t; } } stones.push({ k: ks[stones.length], x, z, y: heightAt(x, z), face, lid: 0 }); }
  // Did you already build something there? Then the stone scoots over.
  const clash = (x, z) => (X().built || []).some((b) => CATALOG[b.k] && Math.hypot(b.x - x, b.z - z) < Math.max(CATALOG[b.k][3], CATALOG[b.k][4]) / 2 + 3.2);
  for (const s of stones) { const x0 = s.x, z0 = s.z; for (let i = 1; i < 400 && clash(s.x, s.z); i++) { const r = 2 + i * 0.16, x = x0 + Math.cos(i * 2.4) * r, z = z0 + Math.sin(i * 2.4) * r; if (ok(x, z) && pathAt(x, z).d > 4) { s.x = x; s.z = z; } } s.y = heightAt(s.x, s.z); s.cx = s.x + Math.sin(s.face) * 1.15; s.cz = s.z + Math.cos(s.face) * 1.15; addSolid(s.x, s.z, 0.8); addSolid(s.cx, s.cz, 0.5); }      // (cx, cz: the chest)
}
function build(s, i) {
  const k = new Kit(), R = seeded(50 + i), K = KINDS[s.k], g = new THREE.Group(), c = ["#b8b0a0", "#a8a294", "#c2b8a4"][i % 3], glow = ["#8ae0ff", "#ffd27a", "#a8f0a0"][["Numbers", "Shapes", "Thinking"].indexOf(K.skill)];
  const q = new THREE.BoxGeometry(1.7, 2.7, 0.55, 5, 7, 2), p = q.attributes.position; for (let j = 0; j < p.count; j++) { const y = p.getY(j) / 2.7 + 0.5, x = p.getX(j), w = 1 - 0.28 * y * y - (y > 0.95 ? 0.16 : 0); p.setXYZ(j, x * w + Math.sin(y * 7 + i) * 0.03, p.getY(j) + 1.05 - (y > 0.95 ? Math.abs(x) * 0.28 : 0), p.getZ(j) * w + Math.sin(x * 5 + y * 9 + i) * 0.025); } q.computeVertexNormals(); k.add("rock", q, { color: c });
  for (let j = 0; j < 6; j++) { const a = j * 1.05 + R(0.4); k.ball("stone", R(0.16, 0.34), Math.cos(a) * 1.15, 0.02, Math.sin(a) * 0.75 - 0.1, { color: c, sy: 0.65, sides: 8, rows: 6 }); } k.add("glow", new THREE.TorusGeometry(0.55, 0.035, 8, 32), { color: glow, y: 1.5, z: 0.29 }); for (const x of [-0.4, 0, 0.4]) k.ball("glow", 0.05, x, 0.55, 0.3, { color: glow, sides: 8, rows: 6 });
  // the chest
  const wood = "#8a5a2e", gold = "#e6b23a"; k.box("wood", 0.95, 0.42, 0.6, 0, 0, 1.15, { color: wood }); for (const x of [-0.4, 0.4]) k.box("gold", 0.09, 0.44, 0.62, x, 0, 1.15, { color: gold }); k.box("gold", 0.18, 0.2, 0.04, 0, 0.28, 1.46, { color: gold }); g.add(k.glue());
  const L = new Kit(); L.add("wood", new THREE.CylinderGeometry(0.3, 0.3, 0.95, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 0.8, 1), { color: wood, z: 0.3 }); for (const x of [-0.4, 0.4]) L.add("gold", new THREE.CylinderGeometry(0.315, 0.315, 0.09, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 0.8, 1), { color: gold, x, z: 0.3 }); const lid = L.glue(); lid.position.set(0, 0.42, 0.85); g.add(lid);
  const cv = document.createElement("canvas"); cv.width = cv.height = 128; const x = cv.getContext("2d"); x.font = "92px system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(K.emoji, 64, 72); const m = new THREE.CanvasTexture(cv); m.colorSpace = THREE.SRGBColorSpace; const face = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), new THREE.MeshBasicMaterial({ map: m, transparent: true, alphaTest: 0.05, toneMapped: false })); face.position.set(0, 1.5, 0.325); const back = new THREE.Mesh(new THREE.CircleGeometry(0.53, 32), new THREE.MeshStandardMaterial({ color: "#f3e8cc", roughness: 0.9 })); back.position.set(0, 1.5, 0.3); g.add(back, face);
  g.position.set(s.x, s.y - 0.08, s.z); g.rotation.y = s.face; W.scene.add(g); s.g = g; s.lidObj = lid; const { cx, cz } = s; addPlace(s.x, s.z, 2.6, [{ x0: s.x - 0.6, x1: s.x + 0.6, z0: s.z - 0.6, z1: s.z + 0.6, y0: s.y - 1, y1: s.y + 2.4 }, { x0: cx - 0.42, x1: cx + 0.42, z0: cz - 0.42, z1: cz + 0.42, y0: s.y - 1, y1: s.y + 0.6 }], []);
}
function loot(s) {
  const first = opened()[s.k] === undefined, got = { egg: 6, [["wood", "stone"][Math.floor(Math.random() * 2)]]: 4 }; if (first || Math.random() < 0.15) got.feather = 1; opened()[s.k] = clock(); for (const k in got) give(k, got[k], true); s.pop = 1; const n = stonesFound(), won = X().won || (X().won = {}); let title = "Treasure!", text = `You opened the chest! ${n < stones.length ? `That's ${n} of the ${stones.length} Puzzle Stones.` : ""}`;
  if (n >= 4 && !won.sundial) { won.sundial = 1; title = "You won a Sundial!"; text = "4 Puzzle Stones! Look in the Prizes part of your build box. Its shadow tells the time."; } else if (n >= stones.length && !won.shapecastle) { won.shapecastle = 1; title = "You won the Shape Castle!"; text = "You opened every Puzzle Stone! It's HUGE, and it's in the Prizes part of your build box."; } save(); return () => { big("🎁", title, text, got); for (let i = 0; i < 24; i++) puff(i % 2 ? "sparkle" : "confetti", s.cx, s.y + 0.7, s.cz, { vx: (Math.random() - 0.5) * 2.4, vz: (Math.random() - 0.5) * 2.4, vy: 2 + Math.random() * 2, grav: 3, life: 1.6, size: 0.14, vr: 5, color: ["#ffd24a", "#fff2b8", "#e8556a", "#5aa8e0"][i % 4] }); };
}
function use(s) { let show = null; openPuzzle(s.k, { title: `${KINDS[s.k].emoji} ${KINDS[s.k].name}`, why: "Solve it, and the treasure chest will open!", done: () => { show = loot(s); }, closed: () => show && show() }); }
export function startStones(world) {
  W = world; if (window.BIRD3D.visit) return; place();
  world.things.push((add) => { if (talking()) return; for (const s of stones) if (s.g && Math.hypot(s.cx - me.x, s.cz - me.z) < 9) add(s.cx, s.y + 0.9, s.cz, 0.8, full(s) ? `🧩 ${KINDS[s.k].name}` : "🧩 Play again", () => (full(s) ? use(s) : openPuzzle(s.k)), 2.7, { first: 0.6, ride: true }); });
  world.ticks.push((dt) => {
    t0 -= dt; if (t0 <= 0) { t0 = 0.5; stones.forEach((s, i) => { const d = Math.hypot(s.x - me.x, s.z - me.z); if (!s.g && d < 120) build(s, i); if (s.g) s.g.visible = d < 170; }); }
    for (const s of stones) { if (!s.g || !s.g.visible) continue; const f = full(s); s.pop = Math.max(0, (s.pop || 0) - dt * 0.2); s.lid = damp(s.lid, f ? 0 : 1, 5, dt); s.lidObj.rotation.x = -s.lid * 1.7; if (f && Math.random() < dt * 2.5) puff("sparkle", s.cx + (Math.random() - 0.5) * 0.9, s.y + 0.4 + Math.random() * 0.5, s.cz + (Math.random() - 0.5) * 0.6, { life: 1.1, size: 0.13, vy: 0.3, color: "#ffe28a", vr: 2 }); }
  });
  // the Puzzles page can take you to a stone that has treasure in it
  world.goStone = () => { const go = stones.filter(full).sort((a, b) => (opened()[a.k] === undefined ? 0 : 500) + Math.hypot(a.x - me.x, a.z - me.z) - (opened()[b.k] === undefined ? 0 : 500) - Math.hypot(b.x - me.x, b.z - me.z))[0]; if (!go) return null; return [go.x + Math.sin(go.face) * 4.2, go.z + Math.cos(go.face) * 4.2, go.face]; }; void icon;
}
