/*
  ================================================================
   g-dig.js — DINO DIG
  ================================================================
  Brush away the sand with your finger to find the bones. Then drag
  each bone onto its shadow to put the dinosaur back together. When
  it's done it gets up and DANCES! Your skeletons stay on show here.
*/
import * as THREE from "../lib/three.module.js";
import { heightAt, GAME_SPOTS, TAU, damp, clamp, seeded } from "./world.js";
import { Kit, V3 } from "./kit.js";
import { boulder } from "./carpenter.js";
import { puff } from "./fx.js";
import { me } from "./player.js";
import { X } from "./bag.js";
import { PEOPLE } from "./story.js";
import { G, addGame, show, shout, finish, stage, party, shine3, dots, ding, touchAt } from "./games.js";

const W = 7.4, H = 4.8, COLS = 37, ROWS = 24, BRUSH = 0.62;      // how big the sand pit is, in meters, and how big your brush is
// The skeletons. Every bone is drawn from the side: x is forward (toward the head), y is up
const BONE = "#f3ead2", DARK = "#d8c9a4";
const bone = (k, pts, r, c = BONE) => { k.tube("plain", pts.map((p) => [p[0], p[1], p[2] || 0]), r, { color: c, sides: 9 }); const n = pts.length - 1, e = (i) => (Array.isArray(r) ? r[i] : r); for (const i of [0, n]) k.ball("plain", e(i) * 1.35, pts[i][0], pts[i][1], pts[i][2] || 0, { color: c, sides: 9, rows: 7 }); };
const leg = (k, x, y, h, r, back, z) => { const b = back ? 1 : -0.7; bone(k, [[x, y, z], [x + 0.13 * b, y - h * 0.48, z]], r); bone(k, [[x + 0.13 * b, y - h * 0.5, z], [x - 0.1 * b, y - h * 0.94, z]], r * 0.8); k.ball("plain", r * 1.3, x - 0.02 * b + 0.06, y - h * 0.97, z, { color: BONE, sx: 1.9, sy: 0.6 }); for (const t of [0, 1, 2]) k.ball("plain", r * 0.45, x + 0.1 + t * 0.045, y - h, z + (t - 1) * 0.05, { color: DARK, sides: 7, rows: 5 }); };
const spine = (k, a, b, n, r, rise = 0) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * rise, q = Array.isArray(r) ? r[0] + (r[1] - r[0]) * t : r; k.ball("plain", q, x, y, 0, { color: i % 2 ? BONE : DARK, sides: 9, rows: 7 }); k.add("plain", new THREE.ConeGeometry(q * 0.4, q * 1.9, 5), { color: BONE, x, y: y + q * 1.3, z: 0 }); } };
const SK = {
  trex: { name: "Tyrannosaurus rex", hip: [-0.35, 1.75], sh: [0.75, 1.9], head: [1.55, 2.5], tail: [-2.6, 1.9], legH: 1.72, arm: 0.5, big: 0.1, skull: (k) => { k.ball("plain", 0.36, 0, 0.05, 0, { color: BONE, sx: 1, sz: 0.62 }); k.box("plain", 0.75, 0.3, 0.3, 0.42, -0.06, 0, { color: BONE }); bone(k, [[-0.1, -0.2], [0.35, -0.3], [0.74, -0.24]], [0.09, 0.08, 0.06]); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.add("plain", new THREE.ConeGeometry(0.035, 0.14, 5).rotateX(Math.PI), { color: "#fffdf2", x: 0.16 + i * 0.11, y: -0.12, z: s * 0.13 }); } },
  triceratops: { name: "Triceratops", hip: [-0.95, 1.35], sh: [0.75, 1.3], head: [1.5, 1.35], tail: [-2.4, 0.85], legH: 1.32, front: 1.25, big: 0.1, skull: (k) => { k.add("plain", new THREE.SphereGeometry(0.62, 20, 12, 0, TAU, 0, 1.15).rotateZ(1.25), { color: DARK, x: 0.02, y: 0.16 }); for (let i = 0; i < 7; i++) { const a = -0.15 + i * 0.42; k.ball("plain", 0.07, -0.3 + Math.cos(a + 0.9) * 0.18, 0.2 + Math.sin(a - 0.9) * 0.6, 0, { color: BONE }); } k.ball("plain", 0.33, 0.2, 0, 0, { color: BONE, sx: 1.25, sz: 0.7 }); bone(k, [[0.4, -0.08], [0.72, -0.2]], [0.17, 0.07]); for (const s of [-1, 1]) k.add("plain", new THREE.ConeGeometry(0.075, 0.85, 9).rotateZ(-0.95), { color: "#fffdf2", x: 0.58, y: 0.48, z: s * 0.17 }); k.add("plain", new THREE.ConeGeometry(0.06, 0.28, 8).rotateZ(-0.3), { color: "#fffdf2", x: 0.66, y: 0.12 }); } },
  stegosaurus: { name: "Stegosaurus", hip: [-0.7, 1.6], sh: [0.8, 1.1], head: [1.75, 0.8], tail: [-2.5, 1.1], legH: 1.56, front: 1.05, big: 0.09, rise: 0.35, skull: (k) => { k.ball("plain", 0.2, 0, 0, 0, { color: BONE, sx: 1.5, sz: 0.7 }); bone(k, [[0.1, -0.05], [0.42, -0.12]], [0.13, 0.06]); }, extra: (k) => { for (let i = 0; i < 8; i++) { const t = i / 7, s = 0.18 + Math.sin(t * Math.PI) * 0.3; k.add("plain", new THREE.ConeGeometry(s * 0.72, s * 2, 4).scale(1, 1, 0.16), { color: i % 2 ? "#e8b878" : "#dfa562", x: -1.45 + t * 2.9, y: Math.sin(t * Math.PI) * 0.35 + s * 0.6 - 0.2, rz: 0.35 - t * 0.7 }); } }, at: [-0.05, 1.65] },
  brachiosaurus: { name: "Brachiosaurus", hip: [-0.75, 1.5], sh: [0.55, 1.75], head: [1.75, 3.75], tail: [-2.6, 0.8], legH: 1.46, front: 1.7, big: 0.11, skull: (k) => { k.ball("plain", 0.21, 0, 0.02, 0, { color: BONE, sx: 1.15, sz: 0.75 }); k.ball("plain", 0.13, 0.02, 0.17, 0, { color: DARK }); bone(k, [[0.1, -0.05], [0.4, -0.1]], [0.13, 0.09]); } },
  parasaurolophus: { name: "Parasaurolophus", hip: [-0.5, 1.65], sh: [0.75, 1.55], head: [1.65, 2.05], tail: [-2.6, 1.5], legH: 1.62, front: 1.45, big: 0.09, skull: (k) => { k.ball("plain", 0.22, 0, 0, 0, { color: BONE, sx: 1.2, sz: 0.7 }); bone(k, [[0.1, -0.04], [0.5, -0.14]], [0.13, 0.1]); bone(k, [[0.02, 0.14], [-0.35, 0.42], [-0.85, 0.5]], [0.1, 0.1, 0.05], "#e8b878"); } },
};
const ORDER = Object.keys(SK);
// The pieces of one skeleton: { name, x, y: where its middle goes, mesh }
function pieces(kind) {
  const S = SK[kind], [hx, hy] = S.hip, [sx, sy] = S.sh, out = [], add = (name, x, y, draw) => { const k = new Kit(); draw(k); const mesh = k.glue(); out.push({ name, x, y, mesh }); }, mx = (hx + sx) / 2, my = (hy + sy) / 2, r = S.big;
  add("tail", (hx + S.tail[0]) / 2, (hy + S.tail[1]) / 2, (k) => spine(k, [(hx - S.tail[0]) / 2 - 0.1, (hy - S.tail[1]) / 2], [(S.tail[0] - hx) / 2, (S.tail[1] - hy) / 2], 13, [r * 1.15, r * 0.35], -0.14));
  add("ribs", mx, my, (k) => { spine(k, [hx - mx, hy - my], [sx - mx, sy - my], 8, r * 1.2, S.rise || 0.1); for (let i = 0; i < 6; i++) { const t = (i + 0.9) / 6.6, x = hx - mx + (sx - hx) * t, y = hy - my + (sy - hy) * t + (S.rise || 0.1) * Math.sin(t * Math.PI), d = 0.72 * Math.sin(0.5 + t * 1.9); for (const s of [-1, 1]) k.tube("plain", [[x, y, s * 0.05], [x + 0.1, y - d * 0.45, s * 0.36], [x + 0.02, y - d, s * 0.14]], [0.05, 0.045, 0.025], { color: BONE, sides: 7 }); } k.ball("plain", 0.24, hx - mx, hy - my, 0, { color: DARK, sz: 1.1 }); });
  add("neck", (sx + S.head[0]) / 2, (sy + S.head[1]) / 2, (k) => spine(k, [(sx - S.head[0]) / 2 + 0.08, (sy - S.head[1]) / 2], [(S.head[0] - sx) / 2 - 0.12, (S.head[1] - sy) / 2], Math.max(4, Math.round(Math.hypot(S.head[0] - sx, S.head[1] - sy) / 0.19)), [r * 1.1, r * 0.8], 0.06));
  add("skull", S.head[0] + 0.15, S.head[1], (k) => { S.skull(k); for (const s of [-1, 1]) k.ball("plain", 0.075, 0.1, 0.09, s * (kind === "trex" ? 0.2 : 0.14), { color: "#3a2c20", sides: 9, rows: 7 }); });
  add("back legs", hx, hy - S.legH / 2, (k) => { for (const s of [-1, 1]) leg(k, s * 0.09, S.legH / 2, S.legH, r * 1.05, true, s * 0.24); });
  if (S.front) add("front legs", sx, sy - S.front / 2, (k) => { for (const s of [-1, 1]) leg(k, s * 0.08, S.front / 2, S.front, r * 0.95, false, s * 0.24); }); else add("arms", sx + 0.28, sy - 0.35, (k) => { for (const s of [-1, 1]) { bone(k, [[-0.14, 0.14, s * 0.2], [-0.02, -0.08, s * 0.24]], 0.05); bone(k, [[-0.02, -0.08, s * 0.24], [0.18, -0.02, s * 0.24]], 0.04); } });
  if (S.extra) add("plates", S.at[0], S.at[1] + 0.45, S.extra); return out;
}
// ---------- The place ----------
let C = null, ox = 0, oz = 0, oy = 0, sand = null, cv = null, tex = null, open = [], parts = [], step = "", holding = null, kind = "", pit = null, clock = 0, last = null, shadows = null, whole = null, stands = [];
const pt = (x, y, up = 0) => V3(ox + x, oy + up, oz - y);      // a spot in the pit -> a spot in the world (the pit lies flat, so "up" in the drawing is away from you)
function build(k) {
  C = GAME_SPOTS.dig; ox = C.x; oz = C.z + 1; oy = heightAt(C.x, C.z) + 0.1; const R = seeded(12); for (let i = 0; i < 34; i++) { const t = i / 34, p = t * 2 * (W + H + 1.2), a = W + 0.7, b = H + 0.7; let x, z; if (p < a) [x, z] = [p - a / 2, -b / 2]; else if (p < a + b) [x, z] = [a / 2, p - a - b / 2]; else if (p < 2 * a + b) [x, z] = [a / 2 - (p - a - b), b / 2]; else [x, z] = [-a / 2, b / 2 - (p - 2 * a - b)]; boulder(k, x, 0.1, z + 1, 0.3 + R() * 0.12, i % 2 ? "#a8895e" : "#b89a6a", i); }
  for (const g of [-1, 1]) { k.box("plain", W + 0.7, 0.62, 0.4, 0, -0.14, 1 + g * (H / 2 + 0.16), { color: "#d9bd84" }); k.box("plain", 0.4, 0.62, H + 0.7, g * (W / 2 + 0.16), -0.14, 1, { color: "#d9bd84" }); }
  for (const [x, z] of [[-5.2, 3.4], [5.3, 3]]) { k.cyl("wood", 0.06, 0.06, 1.3, x, -0.2, z, { color: "#8a6a4a", rz: 0.12 }); k.box("stone", 0.34, 0.42, 0.07, x + 0.02, 1, z, { color: "#9a948a" }); } for (let i = 0; i < 5; i++) k.ball("plain", 0.5 - i * 0.05, -5.4 + (i % 3) * 0.5, 0.1, -2.6 - i * 0.3, { color: "#dcc08a", sy: 0.55 });
}
function built() {
  cv = document.createElement("canvas"); cv.width = 512; cv.height = 332; tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; fill(); pit = new THREE.Group(); G.world.scene.add(pit);
  const dirt = document.createElement("canvas"); dirt.width = 256; dirt.height = 166; { const g = dirt.getContext("2d"), R = seeded(5); g.fillStyle = "#7d6042"; g.fillRect(0, 0, 256, 166); for (let i = 0; i < 1500; i++) { g.fillStyle = ["rgba(60,40,22,.35)", "rgba(170,135,92,.35)", "rgba(105,78,50,.5)"][i % 3]; g.beginPath(); g.arc(R(256), R(166), R() * R() * 3.2 + 0.5, 0, TAU); g.fill(); } } const dt = new THREE.CanvasTexture(dirt); dt.colorSpace = THREE.SRGBColorSpace;
  const under = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: dt, roughness: 1 })); under.position.copy(pt(0, 0, 0.04)); under.receiveShadow = true; G.world.scene.add(under);
  sand = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.02, roughness: 1 })); sand.position.copy(pt(0, 0, 0.5)); sand.receiveShadow = true; G.world.scene.add(sand); museum();
}
function fill() {
  const g = cv.getContext("2d"), R = seeded(Math.floor(Math.random() * 999) + 1); g.globalCompositeOperation = "source-over"; g.fillStyle = "#e2c78e"; g.fillRect(0, 0, 512, 332); for (let i = 0; i < 2600; i++) { g.fillStyle = ["rgba(255,240,200,.5)", "rgba(160,120,70,.35)", "rgba(200,160,100,.5)"][i % 3]; g.fillRect(R(512), R(332), 1.5 + R(2), 1.5); }
  g.strokeStyle = "rgba(150,110,60,.28)"; g.lineWidth = 3; for (let y = 14; y < 332; y += 21) { g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + y) * 5); g.stroke(); } open = new Uint8Array(COLS * ROWS); tex.needsUpdate = true;
}
// Skeletons you've finished stand around the garden
function museum() {
  for (const s of stands) G.world.scene.remove(s); stands = []; const done = (X().bones || []); done.forEach((kd) => {
    const i = ORDER.indexOf(kd), a = [[-9.6, -4], [-5, -9.4], [0.5, -10.6], [6, -9.2], [10, -3.6]][i]; if (!a) return; const g = new THREE.Group(), k = new Kit(); k.cyl("rock", 2, 1.85, 0.35, 0, 0, 0, { color: "#b4aa98", sides: 20 }); g.add(k.glue()); for (const p of pieces(kd)) { p.mesh.position.set(p.x, p.y + 0.36, 0); g.add(p.mesh); } const x = C.x + a[0], z = C.z + a[1]; g.position.set(x, heightAt(x, z) - 0.05, z); g.rotation.y = -0.25 + i * 0.12; G.world.scene.add(g); stands.push(g);
  });
}
function wipe(x, y) {      // brush the sand away at (x, y)
  const g = cv.getContext("2d"), px = ((x + W / 2) / W) * 512, py = ((H / 2 - y) / H) * 332, r = (BRUSH / W) * 512, q = g.createRadialGradient(px, py, r * 0.45, px, py, r); q.addColorStop(0, "rgba(0,0,0,1)"); q.addColorStop(1, "rgba(0,0,0,0)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = q; g.fillRect(px - r, py - r, r * 2, r * 2); tex.needsUpdate = true;
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { const cx = ((i + 0.5) / COLS - 0.5) * W, cy = (0.5 - (j + 0.5) / ROWS) * H; if (Math.hypot(cx - x, cy - y) < BRUSH * 0.85) open[j * COLS + i] = 1; }
}
const clear = (x, y, r) => { let n = 0, o = 0; for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { const cx = ((i + 0.5) / COLS - 0.5) * W, cy = (0.5 - (j + 0.5) / ROWS) * H; if (Math.hypot(cx - x, cy - y) < r) { n++; o += open[j * COLS + i]; } } return n ? o / n : 0; };
const MID = () => { const S = SK[kind]; return [0.35, (S.head[1] + 0.5) / 2]; }, home = (p) => { const [mx, my] = MID(), k = kind === "brachiosaurus" ? 0.94 : 1.12; return [(p.x - mx) * k, (p.y - my) * k, k]; };

function puzzle() {
  step = "build"; shout("Put it together!", 1600); G.say("Put the bones on their shadows!"); sand.visible = false; shadows = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: "#3e2a1a", transparent: true, opacity: 0.55, depthWrite: false });
  const edge = [[-3.1, -2.95], [-1.3, -3.0], [0.5, -2.95], [2.3, -3.0], [-3.9, -0.9], [3.95, -0.9], [3.95, 0.9]];
  parts.forEach((p, i) => { const [x, y, k] = home(p), s = p.mesh.clone(); s.traverse((o) => { if (o.isMesh) { o.material = m; o.castShadow = o.receiveShadow = false; } }); s.scale.set(k, k, 0.02); s.rotation.x = -Math.PI / 2; s.position.copy(pt(x, y, 0.06)); shadows.add(s); p.to = [x, y]; p.big = k; p.goal = [edge[i][0], edge[i][1], 0.55]; p.set = false; }); G.world.scene.add(shadows);
}
const inPit = (x, y) => { const p = touchAt(x, y, pt(0, 0, 0.5), V3(0, 1, 0)); return p ? [p.x - ox, oz - p.z] : null; };

addGame({
  id: "dig", emoji: "🦴", name: "Dino Dig", spot: "dig", sign: [-8.5, 7.5, 0.5], host: "Grandpa Ugg", who: { ...PEOPLE.ugg.look, top: 5, hat: 0 }, win: "YOU BUILT IT!", touch: true,
  hi: "Ugg find old bones! Brush sand with finger. Then fix dinosaur!", again: "More bones in sand! You dig?", how: "Rub the sand away!", hat: ["frill", "🦖", "Triceratops hat"], toy: ["skeleton", "🦴", "dinosaur skeleton"], big: ["skull", "🦖", "giant T. rex skull"],
  build, built,
  start() {
    const done = X().bones || (X().bones = []), left = ORDER.filter((q) => !done.includes(q)); kind = (left.length ? left : ORDER)[left.length ? 0 : Math.floor(Math.random() * ORDER.length)]; fill(); sand.visible = true; step = "dig"; clock = 0; holding = null; whole = null;
    me.x = ox - 5; me.z = oz + 0.6; me.y = heightAt(me.x, me.z); me.face = Math.PI / 2; stage({ cam: [ox, oy + 8.2, oz + 4.4], look: [ox, oy + 0.2, oz + 0.35], wide: 9.6, tall: 7.4, pose: { reach: 1 } });
    const R = Math.random, slots = []; parts = pieces(kind); for (const p of parts) { let x, y, n = 0; do { x = (R() - 0.5) * (W - 2); y = (R() - 0.5) * (H - 1.5); } while (n++ < 300 && slots.some((s) => Math.hypot((s[0] - x) * 0.85, s[1] - y) < 1.75 - n * 0.004)); slots.push([x, y]); p.at = [x, y, 0.1]; p.goal = null; p.turn = (R() - 0.5) * 1.4; p.found = false; p.mesh.rotation.set(-Math.PI / 2, 0, p.turn); p.mesh.scale.setScalar(0.62); p.mesh.position.copy(pt(x, y, 0.16)); p.mesh.scale.z = 0.5; G.world.scene.add(p.mesh); }
  },
  down(x, y) {
    const q = inPit(x, y); last = q; if (!q) return; if (step === "dig") this.drag(x, y); else if (step === "build") { let bd = 1.5; holding = null; for (const p of parts) if (!p.set) { const d = Math.hypot(p.at[0] - q[0], p.at[1] - q[1]); if (d < bd) { bd = d; holding = p; } } if (holding) { Sound.pop(); holding.goal = null; } }
  },
  peek: () => parts,      // (the test robot looks at this)
  drag(x, y) {
    const q = inPit(x, y); if (!q) return;
    if (step === "dig") { const a = last || q, d = Math.hypot(q[0] - a[0], q[1] - a[1]), n = Math.max(1, Math.ceil(d / 0.3)); for (let i = 1; i <= n; i++) wipe(a[0] + ((q[0] - a[0]) * i) / n, a[1] + ((q[1] - a[1]) * i) / n); if (Math.random() < 0.5) Sound.noise({ dur: 0.1, gain: 0.05, type: "highpass", f: 2600 }); const p = pt(q[0], q[1], 0.6); for (let i = 0; i < 2; i++) puff("dust", p.x + Math.random() * 0.5 - 0.25, p.y, p.z + Math.random() * 0.5 - 0.25, { life: 0.6, size: 0.3, grow: 0.7, vy: 0.7, vx: Math.random() - 0.5, vz: Math.random() - 0.5, a: 0.5, color: "#e2c78e" }); last = q; }
    else if (holding) { holding.at = [clamp(q[0], -4.6, 4.6), clamp(q[1] + 0.25, -3.5, 3.2), 0.9]; }
  },
  up() { last = null; if (!holding) return; const p = holding; holding = null; if (Math.hypot(p.at[0] - p.to[0], p.at[1] - p.to[1]) < 1.15) { p.set = true; p.goal = [p.to[0], p.to[1], 0.16]; const n = parts.filter((q) => q.set).length; ding(n * 2); Sound.thunk(); const w = pt(...p.to, 0.5); shine3(w.x, w.y, w.z, 10); shout(["CLICK!", "YES!", "PERFECT!"][n % 3], 650); } else p.goal = [p.at[0], p.at[1], 0.3]; },
  tick(dt) {
    clock += dt; const n = parts.filter((p) => (step === "dig" ? p.found : p.set)).length; if (step !== "dance") show(`<span>${step === "dig" ? "🖌️" : "🧩"}</span>${dots(n, parts.length, "🦴")}`);
    for (const p of parts) {
      if (step === "dig" && !p.found && clear(p.at[0], p.at[1], 0.62) > 0.72) { p.found = true; p.pop = 1; ding(n * 2); Sound.sparkle(); const w = pt(p.at[0], p.at[1], 0.7); shine3(w.x, w.y, w.z, 12); shout(p.name.toUpperCase() + "!", 900); G.say(p.name); p.goal = [p.at[0], p.at[1], 0.62]; if (parts.every((q) => q.found)) setTimeout(() => { if (G.now && step === "dig") puzzle(); }, 1300); }
      if (step === "dance") continue; if (p.goal) for (let i = 0; i < 3; i++) p.at[i] = damp(p.at[i], p.goal[i], 6, dt); p.pop = Math.max(0, (p.pop || 0) - dt); const s = step === "dig" ? (p.found ? 0.84 : 0.62) : p === holding || p.set ? p.big : 0.66, k = (p.k = damp(p.k || 0.62, s, 9, dt)); p.turn = damp(p.turn, step === "dig" ? p.turn : 0, 6, dt); p.mesh.position.copy(pt(...p.at)); p.mesh.position.y += Math.sin(p.pop * Math.PI) * 0.8; p.mesh.scale.set(k, k, k * (p.found ? 0.9 : 0.5)); p.mesh.rotation.set(-Math.PI / 2, 0, p.turn + (p === holding ? Math.sin(clock * 9) * 0.05 : 0));
    }
    if (step === "build" && n === parts.length && !holding) { step = "wait"; setTimeout(() => G.now && step === "wait" && this.rise(), 900); }
    if (step === "dance") { whole.t += dt; const up = clamp(whole.t / 1.3), e = up * up * (3 - 2 * up); whole.g.rotation.x = (-Math.PI / 2) * (1 - e); whole.g.position.y = oy + 0.15 + (e >= 1 ? Math.abs(Math.sin(whole.t * 6)) * 0.35 : 0); if (e >= 1) { whole.g.rotation.y = Math.sin(whole.t * 2.4) * 0.5; whole.g.rotation.z = Math.sin(whole.t * 6) * 0.09; for (const p of parts) p.mesh.rotation.z = Math.sin(whole.t * 6 + p.x * 2) * (p.name === "ribs" ? 0.02 : 0.13); } if (whole.t > 6.2) { const list = X().bones, fresh = !list.includes(kind); if (fresh) list.push(kind); museum(); finish({ stars: 3, text: `It's a ${SK[kind].name}!${fresh ? " Now it stands in your bone garden!" : ""}` }); } }
  },
  rise() {
    step = "dance"; const k = parts[0].big, [mx, my] = MID(); whole = { g: new THREE.Group(), t: 0 }; whole.g.position.copy(pt(-mx * k, -my * k, 0.15)); for (const p of parts) { G.world.scene.remove(p.mesh); p.mesh.scale.setScalar(k); p.mesh.rotation.set(0, 0, 0); p.mesh.position.set(p.x * k, p.y * k, 0); whole.g.add(p.mesh); } whole.g.rotation.x = -Math.PI / 2; G.world.scene.add(whole.g); if (shadows) { G.world.scene.remove(shadows); shadows = null; }
    show(`<span>🦴 ${SK[kind].name}!</span>`); shout("IT'S ALIVE!", 1700); G.say(`It's a ${SK[kind].name}!`); Sound.fanfare(); party(ox, oy + 2, oz, 60, 7); Object.assign(me.stage, { cam: [ox + 0.5, oy + 3.4, oz + 8.5], look: [ox, oy + 1.7, oz], wide: 8, tall: 6.6, slow: 2.2, pose: { wave: 1 } }); me.face = 0.6;
  },
  stop() { for (const p of parts) { G.world.scene.remove(p.mesh); p.mesh.traverse((m) => m.isMesh && m.geometry.dispose()); } parts = []; if (whole) G.world.scene.remove(whole.g); if (shadows) G.world.scene.remove(shadows); whole = shadows = holding = null; fill(); sand.visible = true; step = ""; },
});
