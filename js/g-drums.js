/*
  ================================================================
   g-drums.js — BOOM BOOM DRUMS
  ================================================================
  Zuzu plays a beat on the big drums, and you play it back. Every time
  you get one right, the dinosaurs dance! If you mix it up, you just
  hear it again. Make the beats longer or shorter in ROUNDS.
*/
import * as THREE from "../lib/three.module.js";
import { heightAt, GAME_SPOTS, TAU, damp } from "./world.js";
import { Kit, V3 } from "./kit.js";
import { boulder } from "./carpenter.js";
import { puff } from "./fx.js";
import { me } from "./player.js";
import { makeAnimal, poseAnimal } from "./animals.js";
import { PEOPLE } from "./story.js";
import { G, addGame, show, shout, finish, stage, party, shine3, dots } from "./games.js";

const ROUNDS = [2, 3, 3, 4, 5];          // how many booms in each beat
const DRUMS = [{ x: -3.6, z: 0.5, r: 1.05, h: 1.0, color: "#d8502e", note: 130 }, { x: -1.25, z: 0, r: 0.95, h: 0.85, color: "#f2b632", note: 175 }, { x: 1.25, z: 0, r: 0.95, h: 0.85, color: "#4f9a4a", note: 220 }, { x: 3.6, z: 0.5, r: 0.85, h: 1.0, color: "#3d84c8", note: 294 }];
const DANCERS = [["triceratops", "RYYY", -5.2, -3.2, 3.5], ["pachycephalosaurus", "BB", -2.1, -3.9, 4], ["parasaurolophus", "BY", 2, -4, 3.6], ["ankylosaurus", "BR", 5.2, -3.2, 3.6]];
let drums = [], dancers = [], beat = [], at = 0, step = "watch", wait = 0, round = 0, wrong = 0, joy = 0, free = 0, C = null;

function build(k) {
  const y = (x, z) => heightAt(C.x + x, C.z + z) - heightAt(C.x, C.z);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, x = Math.cos(a) * 8.6, z = Math.sin(a) * 7 - 1.2; if (z > 3.4) continue; boulder(k, x, y(x, z) + 0.3, z, 0.55 + (i % 3) * 0.16, i % 2 ? "#9a948a" : "#b4aa98", i); }
  for (const g of [-1, 1]) { const x = g * 7, z = -2.4; k.cyl("wood", 0.11, 0.14, 2, x, y(x, z) - 0.2, z, { color: "#7a5a3c" }); k.ball("glow", 0.2, x, y(x, z) + 2, z, { color: "#ff9a3a", sy: 1.2 }); k.add("glow", new THREE.ConeGeometry(0.17, 0.55, 8), { color: "#ffc24a", x, y: y(x, z) + 2.25, z }); }
}
// Each drum is its own thing, so it can bounce and light up
function built() {
  drums = DRUMS.map((d, i) => {
    const g = new THREE.Group(), k = new Kit(), y = heightAt(C.x + d.x, C.z + d.z); k.lathe("wood", [[d.r * 0.8, -0.3], [d.r * 0.82, 0], [d.r * 1.04, d.h * 0.55], [d.r * 0.95, d.h]], { color: "#9a7450", sides: 26 });
    for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU, b = ((j + 0.5) / 12) * TAU, r = d.r * 1.03; k.tube("plain", [[Math.cos(a) * r, d.h - 0.06, Math.sin(a) * r], [Math.cos(b) * d.r * 1.07, d.h * 0.55, Math.sin(b) * d.r * 1.07], [Math.cos(a) * d.r * 0.92, 0.12, Math.sin(a) * d.r * 0.92]], 0.02, { color: "#e8d8b0", sides: 5 }); }
    k.add("plain", new THREE.TorusGeometry(d.r * 0.98, 0.07, 8, 30).rotateX(Math.PI / 2), { color: "#f0e6cc", y: d.h }); g.add(k.glue());
    const c = document.createElement("canvas"); c.width = c.height = 256; const q = c.getContext("2d"); q.fillStyle = d.color; q.fillRect(0, 0, 256, 256); q.strokeStyle = q.fillStyle = "#fff3d6"; q.lineWidth = 12; q.lineCap = "round"; q.beginPath(); q.arc(128, 128, 100, 0, TAU); q.stroke(); q.beginPath();
    if (i === 0) { for (let a = 0; a < 26; a++) q.lineTo(128 + Math.cos(a * 0.45) * a * 2.5, 128 + Math.sin(a * 0.45) * a * 2.5); } else if (i === 1) { for (let a = 0; a < 8; a++) { const t = (a / 8) * TAU; q.moveTo(128 + Math.cos(t) * 44, 128 + Math.sin(t) * 44); q.lineTo(128 + Math.cos(t) * 76, 128 + Math.sin(t) * 76); } q.moveTo(158, 128); q.arc(128, 128, 30, 0, TAU); } else if (i === 2) { q.ellipse(128, 142, 30, 36, 0, 0, TAU); for (const u of [-1, 0, 1]) { q.moveTo(128 + u * 26, 104); q.lineTo(128 + u * 38, 66); } } else for (const v of [-34, 0, 34]) for (let a = -60; a <= 60; a += 6) q[a === -60 ? "moveTo" : "lineTo"](128 + a, 128 + v + Math.sin(a * 0.12) * 12); q.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const skin = new THREE.Mesh(new THREE.CylinderGeometry(d.r * 0.97, d.r * 0.97, 0.05, 30), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, emissive: new THREE.Color(d.color), emissiveIntensity: 0 })); skin.position.y = d.h + 0.02; skin.rotation.y = Math.PI / 2; skin.receiveShadow = true; g.add(skin); g.position.set(C.x + d.x, y, C.z + d.z); g.rotation.x = 0.16; G.world.scene.add(g); return { ...d, g, skin, y, hit: 0, n: i };
  });
}
function boom(i, by) {
  const d = drums[i]; d.hit = 1; Sound.tone({ f0: d.note * 1.5, f1: d.note * 0.62, dur: 0.42, gain: 0.3 }); Sound.noise({ dur: 0.09, gain: 0.16, type: "lowpass", f: 900 }); for (let q = 0; q < 10; q++) { const a = (q / 10) * TAU; puff("sparkle", d.g.position.x + Math.cos(a) * d.r, d.y + d.h + 0.15, d.g.position.z + Math.sin(a) * d.r, { life: 0.5, size: 0.2, vx: Math.cos(a) * 2, vz: Math.sin(a) * 2, vy: 1.2, color: d.color, vr: 3 }); }
  if (by === "me") { me.reach3 = 0.25; me.face = Math.atan2(d.g.position.x - me.x, d.g.position.z - me.z); }
}
function newBeat() { const n = ROUNDS[round]; beat = []; for (let i = 0; i < n; i++) { let d; do d = Math.floor(Math.random() * 4); while (i > 1 && d === beat[i - 1] && d === beat[i - 2]); beat.push(d); } again(); }
function again() { at = 0; step = "watch"; wait = 1.5; shout("Listen!", 1000); G.say("Listen!"); }
const head = () => show(`<span>🥁</span>${dots(round, ROUNDS.length, "⭐")}${step === "play" ? `<span>${dots(at, beat.length, "●", "○")}</span>` : ""}`);

addGame({
  id: "drums", emoji: "🥁", name: "Boom Boom Drums", spot: "drums", sign: [-9.5, 5, 0.5], host: "Zuzu", who: { ...PEOPLE.zuzu.look, top: 6, hat: 5 }, win: "BOOM BOOM BOOM!", touch: true,
  hi: "BOOM! Listen to my drums, then you play! The dinos love to dance!", again: "More drums? The dinos want to DANCE!", hat: ["mushroom", "🍄", "mushroom hat"], toy: ["bongos", "🥁", "set of bongo drums"], big: ["stage", "🎪", "Boom Boom Stage"],
  build: (k) => { C = GAME_SPOTS.drums; build(k); }, built,
  start() {
    round = wrong = joy = free = 0; const y = heightAt(C.x, C.z); me.x = C.x; me.z = C.z - 1.9; me.y = heightAt(me.x, me.z); me.face = 0;
    stage({ cam: [C.x, y + 4.3, C.z + 8.4], look: [C.x, y + 1.35, C.z - 1], wide: 10.6, tall: 6.4, pose: {} });
    dancers = DANCERS.map(([kind, p, x, z, k], i) => { const A = makeAnimal(kind, dinoLook(kind, genesFor(kind, { paint: [p[0], p[1]], pat: BREEDS[kind].genes.pat }, "hen"), i % 2 === 0), i * 0.3, { k }); A.group.position.set(C.x + x, heightAt(C.x + x, C.z + z), C.z + z); A.group.rotation.y = -x * 0.06; G.world.scene.add(A.group); return { A, y: A.group.position.y, turn: -x * 0.06, t: i * 0.4 }; }); newBeat(); head();
  },
  down(x, y, r) {      // which drum is closest to your finger?
    if (step !== "play" && step !== "free") return; let best = -1, bd = Math.max(70, r.width * 0.13); drums.forEach((d, i) => { const p = V3(d.g.position.x, d.y + d.h * 0.8, d.g.position.z).project(G.world.cam), e = Math.hypot(((p.x + 1) / 2) * r.width - x, ((1 - p.y) / 2) * r.height - y); if (e < bd) { bd = e; best = i; } }); if (best >= 0) this.hit(best);
  },
  press(k) { if (k >= "1" && k <= "4" && (step === "play" || step === "free")) this.hit(+k - 1); },
  hit(i) {
    boom(i, "me"); if (step === "free") { joy = Math.max(joy, 1.2); return; }
    if (i !== beat[at]) { wrong++; step = "wait"; wait = 0.9; shout("Oopsie!", 800); setTimeout(() => { if (G.now && step === "wait") again(); }, 900); return; }
    at++; head(); if (at < beat.length) return; joy = 2.6; round++; step = "cheer"; wait = 2.3; Sound.fanfare(); shout(["YEAH!", "WOW!", "BOOM!", "AWESOME!", "AMAZING!"][round - 1], 1300); head(); for (const d of dancers) shine3(d.A.group.position.x, d.y + d.A.height + 0.5, d.A.group.position.z, 5);
  },
  tick(dt) {
    wait -= dt; joy = Math.max(0, joy - dt); const beatNow = 0.66 - round * 0.03;
    if (step === "watch" && wait <= 0) { if (at < beat.length) { boom(beat[at], "zuzu"); at++; wait = beatNow; } else { step = "play"; at = 0; shout("Your turn!", 1000); G.say("Your turn!"); head(); } }
    if (step === "cheer" && wait <= 0) { if (round >= ROUNDS.length) { step = "free"; free = 9; shout("GO WILD!", 1600); G.say("Go wild!"); show("<span>🎉 Play anything! 🎉</span>"); } else newBeat(); }
    if (step === "free") { joy = Math.max(joy, 0.5); if ((free -= dt) <= 0) { step = "done"; party(C.x, heightAt(C.x, C.z) + 3, C.z, 80, 10); finish({ stars: wrong <= 2 ? 3 : 2, text: "You played every beat! The dinosaurs danced and danced!" }); return; } }
    for (const d of drums) { d.hit = damp(d.hit, 0, 7, dt); d.g.scale.set(1 + d.hit * 0.07, 1 - d.hit * 0.16, 1 + d.hit * 0.07); d.skin.material.emissiveIntensity = d.hit * 1.3; }
    me.reach3 = Math.max(0, (me.reach3 || 0) - dt); me.stage.pose.reach = me.reach3 > 0 ? 1 : 0; me.stage.pose.air = joy > 0 ? Math.abs(Math.sin(G.t * 7)) * 0.3 : 0;
    const B = drums.reduce((a, d) => Math.max(a, d.hit), 0); for (const d of dancers) { d.t += dt; const j = joy > 0 ? 1 : 0, hop = j ? Math.abs(Math.sin(d.t * 6.2)) * 0.55 : B * 0.12; d.A.group.position.y = d.y + hop; d.A.group.rotation.y = damp(d.A.group.rotation.y, d.turn + (j ? Math.sin(d.t * 3.1) * 0.7 : 0), 8, dt); poseAnimal(d.A, { speed: j ? 0.8 : 0, wag: j || B, tilt: Math.sin(d.t * (j ? 6.2 : 1.5)) * (j ? 0.9 : 0.25), up: 0.4 + B * 0.5, look: Math.sin(d.t * 1.3) * 0.4, call: j && Math.sin(d.t * 2 + d.turn * 9) > 0.9, hop: j ? hop : 0 }, dt); }
  },
  stop() { for (const d of dancers) { G.world.scene.remove(d.A.group); d.A.dispose(); } dancers = []; for (const d of drums) { d.hit = 0; d.g.scale.set(1, 1, 1); d.skin.material.emissiveIntensity = 0; } step = "done"; },
});
