/*
  ================================================================
   g-hide.js — HIDE AND SEEK
  ================================================================
  Five baby dinos are hiding behind bushes, rocks, and logs. They
  giggle, and their tails stick out! Walk up close to find one, and it
  follows you. Change HOW_MANY to hide more.
*/
import * as THREE from "../lib/three.module.js";
import { heightAt, waterAt, normalAt, GAME_SPOTS, TAU, damp, seeded } from "./world.js";
import { trunkIn } from "./plants.js";
import { boulder } from "./carpenter.js";
import { puff } from "./fx.js";
import { me } from "./player.js";
import { makeAnimal, poseAnimal } from "./animals.js";
import { PEOPLE } from "./story.js";
import { G, addGame, show, shout, finish, party, shine3, dots, ding } from "./games.js";

const HOW_MANY = 5, KINDS = [["triceratops", "RY"], ["velociraptor", "BB"], ["parasaurolophus", "BY"], ["stegosaurus", "RR"], ["brachiosaurus", "BR"], ["ankylosaurus", "YY"], ["pachycephalosaurus", "RW"]];
let C = null, spots = [], babies = [], trail = [], time = 0, quiet = 0, over = 0;

// A dozen hiding places, always in the same spots
function build(k) {
  C = GAME_SPOTS.hide; const R = seeded(31), base = heightAt(C.x, C.z), n = new THREE.Vector3(); spots = [];
  for (let i = 0; i < 400 && spots.length < 13; i++) {
    const a = R(TAU), d = 7 + R() * 19, x = C.x + Math.cos(a) * d, z = C.z + Math.sin(a) * d; if (normalAt(x, z, n).y < 0.93 || waterAt(x, z) > heightAt(x, z) - 0.2 || trunkIn(x, z, 2.4, 2.4) || Math.hypot(x - C.x - 6, z - C.z - 12) < 6 || spots.some((s) => Math.hypot(s.x - x, s.z - z) < 6.5)) continue;
    const X = x - C.x, Z = z - C.z, y = heightAt(x, z) - base, kind = spots.length % 4; spots.push({ x, z, r: 1 });
    if (kind === 0) { for (let j = 0; j < 26; j++) { const b = j * 2.4, t = j / 26, w = 0.35 + t * 1.15, h = 1.75 - t * 0.95, c = Math.cos(b), s = Math.sin(b); k.tube("plain", [[X, y - 0.1, Z], [X + c * w * 0.35, y + h * 0.7, Z + s * w * 0.35], [X + c * w * 0.75, y + h, Z + s * w * 0.75], [X + c * w * 1.15, y + h * 0.66, Z + s * w * 1.15]], [0.05, 0.13, 0.12, 0.012], { color: ["#6fae45", "#5b9a3c", "#86c052", "#4c8a36"][j % 4], sides: 6 }); } for (let j = 0; j < 5; j++) k.ball("plain", 0.13, X + Math.cos(j * 1.3) * 0.35, y + 1.45 + (j % 2) * 0.2, Z + Math.sin(j * 1.3) * 0.35, { color: ["#e8556a", "#ff9a5a"][j % 2], sides: 8, rows: 6 }); }      // a big leafy plant with flowers
    else if (kind === 1) { boulder(k, X, y + 0.35, Z, 1.15, "#9a948a", i); boulder(k, X + 0.9, y + 0.1, Z + 0.3, 0.55, "#b4aa98", i + 2); }
    else if (kind === 2) { k.cyl("wood", 0.62, 0.55, 2.7, X, y + 0.5, Z, { color: "#7a5a3c", rz: Math.PI / 2, sides: 14 }); for (const g of [-1, 1]) k.cyl("plain", 0.5, 0.5, 0.02, X + g * 1.36, y + 0.5, Z, { color: "#dab888", rz: Math.PI / 2, sides: 14 }); for (let j = 0; j < 5; j++) k.ball("plain", 0.16, X - 1 + j * 0.5, y + 1.05, Z + (j % 2) * 0.2, { color: "#5b8a40", sy: 0.4, sides: 7, rows: 5 }); }
    else for (let j = 0; j < 30; j++) { const b = j * 2.4, q = Math.sqrt(j / 30) * 1.3, h = (1 - j / 30) * 0.9; k.ball("plain", 0.38, X + Math.cos(b) * q, y + 0.12 + h, Z + Math.sin(b) * q, { color: ["#d8862e", "#c8502e", "#e0b03a"][j % 3], sy: 0.45, sides: 6, rows: 4, rz: b }); }
  }
  // home base: a ring of stones
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, x = Math.cos(a) * 3, z = Math.sin(a) * 3; boulder(k, x, heightAt(C.x + x, C.z + z) - base + 0.08, z, 0.3, i % 2 ? "#e0cfa0" : "#b4aa98", i); }
}
addGame({
  id: "hide", emoji: "🙈", name: "Hide and Seek", spot: "hide", sign: [5, 13.5, Math.PI + 0.2], host: "Bam", who: { ...PEOPLE.bam.look, top: 2, hat: 4 }, win: "FOUND THEM ALL!", walk: true, jump: true,
  hi: "Shhh! Five baby dinos are hiding! Look for the tails and listen for the giggles!", again: "They want to hide AGAIN! Ready?", how: "Find 5 baby dinos!", hat: ["eggshell", "🥚", "eggshell hat"], toy: ["bigegg", "🥚", "giant egg playhouse"], big: ["mushhouse", "🍄", "giant mushroom house"],
  build,
  peek: () => babies,      // (the test robot looks at this)
  start() {
    time = quiet = over = 0; trail = []; const list = spots.slice().sort(() => Math.random() - 0.5).slice(0, HOW_MANY), who = KINDS.slice().sort(() => Math.random() - 0.5); me.x = C.x; me.z = C.z; me.y = heightAt(C.x, C.z); me.third = true; me.yaw = Math.PI * 0.1;
    babies = list.map((s, i) => { const [kind, p] = who[i], A = makeAnimal(kind, dinoLook(kind, genesFor(kind, { paint: [p[0], p[1]], pat: BREEDS[kind].genes.pat }, "hen"), false), i * 0.2, { baby: true, k: 2.1 }); const a = Math.atan2(s.x - C.x, s.z - C.z), g = i % 2 ? 1 : -1, x = s.x + Math.sin(a) * 0.75 + Math.cos(a) * 1.05 * g, z = s.z + Math.cos(a) * 0.75 - Math.sin(a) * 1.05 * g; A.group.position.set(x, heightAt(x, z), z); G.world.scene.add(A.group); return { A, s, x, z, y: heightAt(x, z), yaw: a - g * 0.9, found: -1, t: i * 1.3, hop: 0, v: 0 }; });
    shout("Ready or not!", 1500); G.say("Ready or not, here I come!");
  },
  tick(dt) {
    time += dt; quiet += dt; const n = babies.filter((b) => b.found >= 0).length; show(`${dots(n, babies.length, "🦕", "❔")}`);
    const L = trail[trail.length - 1]; if (!L || Math.hypot(L[0] - me.x, L[1] - me.z) > 0.25) trail.push([me.x, me.z]); if (trail.length > 90) trail.shift();
    for (const b of babies) {
      b.t -= dt; b.hop = Math.max(0, b.hop - dt); const d = Math.hypot(me.x - b.x, me.z - b.z); let speed = 0;
      if (b.found < 0) {
        if (b.t <= 0) { b.t = 3.2 + Math.random() * 3; b.wig = 1.1; const near = clamp(1.25 - d / 32, 0.12, 1); Sound.tone({ type: "triangle", f0: 900, f1: 1250, dur: 0.08, gain: 0.09 * near }); for (const q of [0.11, 0.22, 0.33]) Sound.tone({ type: "triangle", t: q, f0: 1000 + q * 500, f1: 1350, dur: 0.07, gain: 0.08 * near }); for (let i = 0; i < 3; i++) puff("heart", b.x + (Math.random() - 0.5), b.y + 1.3, b.z + (Math.random() - 0.5), { life: 1.2, size: 0.22, vy: 0.8, color: "#ffd24a" }); }
        if (quiet > 18 && Math.random() < dt * 9 && b === babies.filter((q) => q.found < 0).sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z))[0]) puff("sparkle", b.x + (Math.random() - 0.5), b.y + 1 + Math.random() * 3.5, b.z + (Math.random() - 0.5), { life: 1.4, size: 0.34, vy: 1.3, color: "#fff2a8", vr: 2 });      // stuck? Look for the sparkles
        if (d < 2.5) { b.found = babies.filter((q) => q.found >= 0).length; b.hop = 1; quiet = 0; ding(n * 3); Sound.sparkle(); shout("FOUND YOU!", 1000); G.say("Found you!"); shine3(b.x, b.y + 0.9, b.z, 14); if (babies.every((q) => q.found >= 0)) { over = 3.4; setTimeout(() => G.now && Sound.fanfare(), 500); party(me.x, me.y + 2, me.z, 70, 6); } }
      } else { const q = trail[Math.max(0, trail.length - 6 - b.found * 5)] || [me.x, me.z], dx = q[0] - b.x, dz = q[1] - b.z, e = Math.hypot(dx, dz); speed = e > 0.35 ? Math.min(6.5, 1 + e * 2.2) : 0; if (e > 9) { b.x = q[0]; b.z = q[1]; } if (speed) { b.x += (dx / e) * Math.min(e, speed * dt); b.z += (dz / e) * Math.min(e, speed * dt); const y = Math.atan2(dx, dz); b.yaw += Math.atan2(Math.sin(y - b.yaw), Math.cos(y - b.yaw)) * Math.min(1, dt * 8); } b.y = heightAt(b.x, b.z); }
      b.wig = Math.max(0, (b.wig || 0) - dt); const up = b.hop > 0 ? Math.abs(Math.sin(b.hop * 9)) * 0.7 : over > 0 ? Math.abs(Math.sin(G.t * 7 + b.found)) * 0.5 : 0; b.A.group.position.set(b.x, b.y + up, b.z); b.A.group.rotation.y = b.yaw + (b.wig > 0 ? Math.sin(G.t * 26) * 0.09 : 0); b.v = damp(b.v, speed, 8, dt); poseAnimal(b.A, { speed: b.v, wag: b.wig > 0 || b.found >= 0 ? 1 : 0.2, lie: b.found < 0 && b.wig <= 0 ? 0.6 : 0, up: b.found >= 0 ? 0.6 : 0, tilt: b.hop > 0 ? 0.8 : 0, hop: up }, dt);
    }
    if (Math.hypot(me.x - C.x, me.z - C.z) > 42 && !this.far) { this.far = 1; toast("The babies are hiding back by the stone ring! 🙈", 2600); } else if (Math.hypot(me.x - C.x, me.z - C.z) < 34) this.far = 0;
    if (over > 0 && (over -= dt) <= 0) finish({ stars: time < 150 ? 3 : 2, text: `You found all ${babies.length} baby dinos! What a good finder!` });
  },
  stop() { for (const b of babies) { G.world.scene.remove(b.A.group); b.A.dispose(); } babies = []; },
});
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
