/*
  ================================================================
   tablet.js — STONE TABLETS
  ================================================================
  All the menus are carved into rock. The tablets aren't picture files:
  this code makes it when the game starts. First a photo of real stone, then little
  holes and cracks, then a few cave paintings that somebody made a long,
  long time ago.
*/
import { canvas, photo } from "./textures.js";
import { seeded, TAU } from "./world.js";

// A slab of rock. light: how bright the stone is    art: 0 to 1, how much cave art to paint on it
function rock(size, color, rough, seed, art = 0) {
  const c = canvas(size), g = c.getContext("2d"), R = seeded(seed), blob = (x, y, r, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); g.fillStyle = q; for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) { g.save(); g.translate(ox, oy); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); } };
  g.fillStyle = color; g.fillRect(0, 0, size, size); if (photo("boulder")) { g.globalCompositeOperation = "hard-light"; g.globalAlpha = 0.4; g.drawImage(photo("boulder"), 0, 0, size, size); g.globalCompositeOperation = "multiply"; g.globalAlpha = 0.75; g.drawImage(photo("boulder"), 0, 0, size, size); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; }      // a photo of real rock
  for (let i = 0; i < 46; i++) blob(R(size), R(size), R(40, 130), R() < 0.5 ? `rgba(255,236,200,${0.1 * rough})` : `rgba(60,34,14,${0.11 * rough})`);
  for (let i = 0; i < size * 14; i++) { g.fillStyle = R() < 0.5 ? `rgba(40,24,10,${R(0.1) * rough})` : `rgba(255,246,226,${R(0.12) * rough})`; g.fillRect(R(size), R(size), R(1, 3), R(1, 3)); }
  for (let i = 0; i < 70 * rough; i++) { const x = R(size), y = R(size), r = R(1, 4.5); g.fillStyle = "rgba(50,30,14,.28)"; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, TAU); g.fill(); g.fillStyle = "rgba(255,248,230,.3)"; g.beginPath(); g.ellipse(x + 0.8, y + r * 0.9, r * 0.8, r * 0.3, 0, 0, TAU); g.fill(); }      // little holes
  for (let i = 0; i < 5; i++) { let x = R(size), y = R(size), a = R(TAU); for (const [col, d] of [["rgba(255,248,230,.3)", 1.4], ["rgba(50,28,12,.38)", 0]]) { const Q = seeded(seed + i); let px = x, py = y, pa = a; g.strokeStyle = col; g.lineWidth = 1.3; g.beginPath(); g.moveTo(px, py + d); for (let n = 0; n < 9; n++) { pa += Q(-0.7, 0.7); px += Math.cos(pa) * Q(6, 18); py += Math.sin(pa) * Q(6, 18); g.lineTo(px, py + d); } g.stroke(); } }
  if (art) paintings(g, size, R, art); return c;
}
// Cave art: a hand, dinosaurs, the sun, and a cave kid. All painted with red mud.
function paintings(g, S, R, a) {
  g.save(); g.strokeStyle = g.fillStyle = `rgba(150,62,26,${a})`; g.lineCap = g.lineJoin = "round"; const at = (x, y, k, f) => { g.save(); g.translate(x * S, y * S); g.rotate(R(-0.15, 0.15)); g.scale(k, k); f(); g.restore(); }, line = (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }, dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const long = () => { g.lineWidth = 15; g.beginPath(); g.moveTo(-62, 12); g.quadraticCurveTo(-34, -8, 0, 0); g.quadraticCurveTo(28, 2, 38, -24); g.quadraticCurveTo(44, -50, 56, -54); g.stroke(); dot(2, 4, 15); dot(60, -54, 7); for (const x of [-12, -4, 12, 20]) line(7, x, 8, x + 1, 38); };
  const rex = () => { line(13, -50, 4, -20, 0, 8, -6); dot(4, -4, 14); line(12, 12, -12, 22, -30); g.beginPath(); g.ellipse(33, -34, 17, 9, 0.1, 0, TAU); g.fill(); line(5, 16, -4, 26, -2, 28, 3); line(8, -2, 6, 6, 22, 0, 38, 10, 38); line(8, 8, 6, 16, 22, 12, 38, 22, 38); };
  const kid = () => { dot(0, -28, 9); line(6, 0, -20, 0, 8, -11, 30); line(6, 0, 8, 11, 30); line(5, -20, -26, 0, -10, 20, -28); line(3, -8, -36, -14, -44); line(3, 0, -38, 0, -48); line(3, 8, -36, 14, -44); };
  const hand = () => { dot(0, 0, 15); [[-15, -20, 5], [-7, -31, 5], [2, -34, 5], [11, -29, 5], [19, -7, 5]].forEach(([x, y, r]) => { line(r * 1.8, x * 0.45, y * 0.35, x, y); }); };
  const sun = () => { g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 40; i++) { const q = i * 0.42, r = i * 0.45; g.lineTo(Math.cos(q) * r, Math.sin(q) * r); } g.stroke(); for (let i = 0; i < 10; i++) { const q = (i / 10) * TAU; line(4, Math.cos(q) * 25, Math.sin(q) * 25, Math.cos(q) * 35, Math.sin(q) * 35); } };
  at(0.17, 0.2, 1, long); at(0.55, 0.14, 0.9, sun); at(0.84, 0.3, 0.9, hand); at(0.42, 0.5, 1, rex); at(0.15, 0.66, 0.9, kid); at(0.28, 0.69, 0.7, kid); at(0.72, 0.68, 1.05, long); at(0.5, 0.88, 0.85, hand); at(0.9, 0.9, 0.7, rex); g.restore();
}
// The bumpy, broken outside edge, as a CSS shape. n: how many chips on each side   d: how deep they are
function chips(n, d, seed) {
  const R = seeded(seed), P = [], j = () => R(0, d).toFixed(1) + "px", at = (i) => ((i + 0.5 + R(-0.3, 0.3)) / n * 100).toFixed(1); for (let i = 0; i < n; i++) P.push(`${at(i)}% ${j()}`); for (let i = 0; i < n; i++) P.push(`calc(100% - ${j()}) ${at(i)}%`); for (let i = n - 1; i >= 0; i--) P.push(`${at(i)}% calc(100% - ${j()})`); for (let i = n - 1; i >= 0; i--) P.push(`${j()} ${at(i)}%`); return `polygon(${P.join(",")})`;
}
export function carveTablets() {
  const root = document.documentElement.style, url = (c, q) => `url(${c.toDataURL("image/jpeg", q)})`; root.setProperty("--face", url(rock(640, "#bfb19a", 1, 5, 0.15), 0.8)); root.setProperty("--edge", url(rock(320, "#6b6055", 1.9, 8), 0.78)); root.setProperty("--slab", url(rock(200, "#ada08a", 0.9, 12), 0.78)); root.setProperty("--dark", url(rock(240, "#40362c", 1.3, 21), 0.75));
  root.setProperty("--chip1", chips(17, 9, 3)); root.setProperty("--chip2", chips(15, 6, 9)); root.setProperty("--chip3", chips(6, 4, 14));
}
