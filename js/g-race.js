/*
  ================================================================
   g-race.js — THE GIANT DINO RACE
  ================================================================
  Ride your giant twice around the track by the sea! Smash the leaf
  piles, grab fruit to go fast, and watch out for slow, sticky mud.
  Change the numbers right below and see what happens.
*/
import * as THREE from "../lib/three.module.js";
import { heightAt, clamp, TRACK_LONG, TRACK_W, GAME_SPOTS, seeded } from "./world.js";
import { Kit } from "./kit.js";
import { boulder } from "./carpenter.js";
import { signBoard } from "./places.js";
import { buildPerson, posePerson } from "./people.js";
import { puff } from "./fx.js";
import { me } from "./player.js";
import { voice, lend } from "./livestock.js";
import { PEOPLE } from "./story.js";
import { G, addGame, buttons, show, shout, countdown, finish, party, shine3, ding } from "./games.js";
import { R, myRide, startRide, endRide, rival, moveRival, goHome, onTrack, trackAt } from "./rails.js";

const LAPS = 2, SPEED = 7.6, ZOOM = 10.6, MUD = 4.2;          // meters a second
const RIVALS = [["Roka", "roka", "parasaurolophus", "RY"], ["Bam", "bam", "pachycephalosaurus", "BB"], ["Nana Yumma", "yumma", "triceratops", "BR"]];      // who, and what they ride (the two letters are its color genes)
const genes = (kind, paint) => genesFor(kind, { paint: [paint[0], paint[1]], pat: BREEDS[kind].genes.pat }, "hen");
const PLACE = ["1st", "2nd", "3rd", "4th"];
let START = 0, things = [], racers = [], fans = [], got = 0, zoom = 0, mud = 0, going = false, done = 0, lap = 1, roarT = 0, meshes = {};

// Everything along the track, all made of one big piece so it's quick to draw
function buildTrack() {
  const s = GAME_SPOTS.race; START = trackAt(s.x, s.z + 4).s; const k = new Kit(), rnd = seeded(77), q = {};
  for (let d = 0, i = 0; d < TRACK_LONG; d += 5.5, i++) for (const g of [-1, 1]) {
    onTrack(d, g * (TRACK_W + 1), q); const y = heightAt(q.x, q.z), nearSign = Math.abs(((d - START + TRACK_LONG * 1.5) % TRACK_LONG) - TRACK_LONG / 2) < 9; if (nearSign) continue;
    if (i % 4 === 0) { k.cyl("wood", 0.07, 0.05, 1.7, q.x, y - 0.2, q.z, { color: "#8a6a4a", sides: 7 }); const c = ["#d8502e", "#f2b632", "#4f8f4a", "#3d74b8"][(i / 4) % 4]; k.add("cloth", new THREE.ConeGeometry(0.28, 0.75, 3).rotateZ(-Math.PI / 2), { color: c, x: q.x + 0.4, y: y + 1.3, z: q.z }); } else boulder(k, q.x, y + 0.1, q.z, 0.26 + rnd() * 0.2, i % 2 ? "#b4aa98" : "#9a948a", i * 2 + (g > 0 ? 1 : 0));
  }
  // the start: two giant tusks with a sign between them
  onTrack(START, 0, q); const y = heightAt(q.x, q.z), rx = -q.dz, rz = q.dx, at = (u, h) => [q.x + rx * u, y + h, q.z + rz * u];
  for (const g of [-1, 1]) { k.tube("plain", [at(g * 7.2, -0.5), at(g * 7.9, 2.6), at(g * 6.6, 5.4), at(g * 3.4, 7)], [0.5, 0.44, 0.3, 0.06], { color: "#f0e6cc", sides: 14 }); const p = at(g * 7.3, 0.2); boulder(k, p[0], p[1], p[2], 0.95, "#9a948a", g > 0 ? 3 : 6); }
  k.tube("wood", [at(-5.6, 5.7), at(0, 5.5), at(5.6, 5.7)], 0.13, { color: "#8a6a4a", sides: 9 });
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { const u = -5.5 + i, a = at(u + 0.5, 0.03 + 0), w = (j - 0.5) * 0.9; k.box("plain", 0.95, 0.03, 0.85, a[0] + q.dx * w, a[1] - 0.005, a[2] + q.dz * w, { color: (i + j) % 2 ? "#f4ead2" : "#5a4636", ry: Math.atan2(-rz, rx) }); }
  const m = k.glue(), sign = signBoard("🦖 DINO RACE 🏁", 5.2, 1); sign.position.set(...at(0, 4.9)); sign.rotation.y = Math.atan2(-q.dx, -q.dz); const back = sign.clone(); back.rotation.y += Math.PI; m.add(sign, back); G.world.scene.add(m);
  // what you find on the track
  const pile = new Kit(); for (let i = 0; i < 34; i++) { const a = i * 2.4, r = Math.sqrt(i / 34) * 1.15, h = (1 - i / 34) * 0.85; pile.ball("plain", 0.34, Math.cos(a) * r, 0.12 + h, Math.sin(a) * r, { color: ["#d8862e", "#c8502e", "#e0b03a", "#7a9a3a"][i % 4], sy: 0.5, sides: 6, rows: 4, rz: a }); } meshes.pile = pile.glue();
  const fruit = new Kit(); fruit.ball("smooth", 0.62, 0, 0, 0, { color: "#e8453a", sy: 0.92 }); fruit.ball("smooth", 0.63, 0, 0.05, 0, { color: "#f5a53a", sy: 0.9, sx: 0.96, sz: 0.96 }); fruit.cyl("wood", 0.05, 0.04, 0.35, 0, 0.5, 0, { color: "#6a4a2c" }); for (const g of [-1, 1]) fruit.ball("plain", 0.3, g * 0.25, 0.72, 0, { color: "#5a9a3a", sy: 0.2, sz: 0.5, rz: g * 0.4 }); meshes.fruit = fruit.glue();
  const mudK = new Kit(); for (let i = 0; i < 7; i++) mudK.cyl("smooth", 0.9, 0.85, 0.05, Math.cos(i * 2.4) * 1.05 * Math.sqrt(i / 7), -0.01 + i * 0.002, Math.sin(i * 2.4) * 1.05 * Math.sqrt(i / 7), { color: i % 2 ? "#5a4030" : "#4e3628", sides: 16 }); meshes.mud = mudK.glue(false);
}
function scatter() {
  const q = {}, rnd = seeded(Math.floor(Math.random() * 1e6)), lanes = [-3.6, 0, 3.6]; for (let d = 26, i = 0; d < TRACK_LONG - 8; d += 9.5, i++) {
    const kind = i % 3 === 1 ? "fruit" : "pile", a = Math.floor(rnd() * 3); const add = (kind2, lane, e = 0) => { const s = START + d + e, u = lanes[lane] + (rnd() - 0.5), m = meshes[kind2].clone(); onTrack(s, u, q); m.position.set(q.x, heightAt(q.x, q.z) + (kind2 === "fruit" ? 1 : 0), q.z); G.world.scene.add(m); things.push({ kind: kind2, s: s % TRACK_LONG, u, m, y: m.position.y, hit: false }); };
    add(kind, a); if (i % 4 === 2) add("mud", (a + 1 + Math.floor(rnd() * 2)) % 3, 2); else if (i % 2) add("pile", (a + 1) % 3, 3);
  }
}
const ahead = (t) => { let d = t.s - (((R.s % TRACK_LONG) + TRACK_LONG) % TRACK_LONG); if (d < -TRACK_LONG / 2) d += TRACK_LONG; else if (d > TRACK_LONG / 2) d -= TRACK_LONG; return d; };
const place = () => 1 + racers.filter((r) => r.s > R.s).length;

addGame({
  id: "race", emoji: "🏁", name: "Dino Race", spot: "race", sign: [-11, -4, 0.1], host: "Roka", who: { ...PEOPLE.roka.look, hat: 2, top: 4 }, win: "WHAT A RACE!",
  hi: "Want to race? Ride a giant! Smash the leaf piles and grab the fruit!", again: "Race again? My giant is ready!", how: "Hold the arrows to steer!", hat: ["crown", "👑", "bone crown"], toy: ["trophy", "🏆", "race trophy"], big: ["slide", "🦕", "long-neck slide"],
  built: buildTrack,
  start() {
    got = zoom = mud = done = roarT = 0; lap = 1; going = false; racers = []; scatter();
    const c = myRide(() => true, () => lend("trex", { breed: "Green", geno: genes("trex", "BY"), name: "Chomper" }, me.x, me.z)); startRide(c, START - 4, 1.4);
    RIVALS.forEach(([name, who, kind, paint], i) => { const r = rival(kind, { breed: PAINTS[paint].name, geno: genes(kind, paint), name }, PEOPLE[who].look, START - 4 - (i === 1 ? 4.5 : 0), [-3.9, -1.2, 4.2][i]); r.name = name; r.k = [0.985, 0.95, 0.9][i]; racers.push(r); });
    fans = ["ugg", "zuzu", "shelly"].map((w, i) => { const P = buildPerson(PEOPLE[w].look), q = onTrack(START + 3 + i * 2, -TRACK_W - 2.2, {}); P.group.position.set(q.x, heightAt(q.x, q.z), q.z); P.group.rotation.y = Math.atan2(-q.dz, q.dx) + Math.PI; G.world.scene.add(P.group); return { P, y: P.group.position.y, t: i }; });
    buttons([["left", "◀", "", "bl"], ["right", "▶", "", "bl2"], ["roar", "🦖", "ROAR!", "br huge"]]); countdown(() => { going = true; R.run = 1; });
  },
  press(k) { if ((k === "roar" || k === "go") && roarT <= 0 && me.horse) { roarT = 2.5; voice(me.horse.c, 1); shout("ROAR!", 700); if (going) zoom = Math.max(zoom, 0.7); for (const r of racers) if (Math.abs(r.s - R.s) < 14) r.slow = 0.7; } },
  tick(dt) {
    zoom = Math.max(0, zoom - dt); mud = Math.max(0, mud - dt); roarT = Math.max(0, roarT - dt); R.want = done ? 3 : zoom > 0 ? ZOOM : mud > 0 ? MUD : SPEED;
    for (const r of racers) { r.slow = Math.max(0, (r.slow || 0) - dt); const gap = r.s - R.s; moveRival(r, going ? (r.slow > 0 ? 5 : SPEED * r.k * (1 - clamp(gap / 50, -0.12, 0.26)) + Math.sin(r.t * 0.7) * 0.5) : 0, dt); if (Math.abs(gap) < 5 && Math.abs(r.u - R.u) < 2.3) r.lane = clamp(R.u + (r.u > R.u ? 2.8 : -2.8), -TRACK_W + 1, TRACK_W - 1); else if (Math.random() < dt * 0.3) r.lane = (Math.random() - 0.5) * 8; }
    for (const f of fans) { f.t += dt; posePerson(f.P, { speed: 0, wave: 1 }, dt); f.P.group.position.y = f.y + Math.abs(Math.sin(f.t * 5)) * 0.22; }
    if (R.v > 5 && Math.random() < dt * 22) puff("dust", me.x - Math.sin(me.face) * 1.5 + (Math.random() - 0.5), me.y + 0.2, me.z - Math.cos(me.face) * 1.5, { life: 0.9, size: 0.5, grow: 0.9, vy: 0.5, a: 0.4, color: zoom > 0 ? "#ffd98a" : "#cdb48c" });
    for (const t of things) {
      const d = ahead(t); if (t.hit) { if (d < -20 || d > 40) { t.hit = false; t.m.visible = true; } continue; } if (t.kind === "fruit") { t.m.rotation.y += dt * 2; t.m.position.y = t.y + Math.sin(G.t * 3 + t.s) * 0.15; }
      if (Math.abs(d) > 1.9 || Math.abs(t.u - R.u) > 2) continue; const p = t.m.position; if (t.kind === "mud") { if (mud <= 0) { Sound.splash(0); shout("Squish!", 700); } mud = 0.5; for (let i = 0; i < 2; i++) puff("dust", p.x, p.y + 0.3, p.z, { life: 0.6, size: 0.3, vy: 2, grav: 5, vx: Math.random() * 3 - 1.5, vz: Math.random() * 3 - 1.5, color: "#5a4030" }); continue; }
      t.hit = true; t.m.visible = false; if (t.kind === "fruit") { zoom = 2; ding(7); Sound.whoosh(); shout("ZOOM!", 800); shine3(p.x, p.y + 0.5, p.z, 12); } else { got++; ding(got % 8); Sound.scatter(0); shout(["CRUNCH!", "SMASH!", "POOF!"][got % 3], 600); for (let i = 0; i < 24; i++) puff("leaf", p.x + Math.random() - 0.5, p.y + 0.5 + Math.random(), p.z + Math.random() - 0.5, { life: 1.6, size: 0.24, vx: (Math.random() - 0.5) * 7, vy: 2 + Math.random() * 3, vz: (Math.random() - 0.5) * 7, grav: 4, vr: 6, color: ["#d8862e", "#c8502e", "#e0b03a", "#7a9a3a"][i % 4] }); }
    }
    const n = place(), at = R.s - START, now = Math.min(LAPS, 1 + Math.floor(Math.max(0, at) / TRACK_LONG)); if (now > lap) { lap = now; shout("LAST LAP!", 1300); G.say("Last lap!"); Sound.chime(); }
    show(`<span>🏁 ${lap}/${LAPS}</span><span>${["🥇", "🥈", "🥉", "🎖️"][n - 1]} ${PLACE[n - 1]}</span><span>🍂 ${got}</span>`);
    if (!done && at >= LAPS * TRACK_LONG) { done = n; shout(n === 1 ? "YOU WIN!" : "FINISH!", 2200); Sound.fanfare(); party(me.x + Math.sin(me.face) * 4, me.y + 3.5, me.z + Math.cos(me.face) * 4, 70, 7); this.t = 2.6; } else if (done && (this.t -= dt) <= 0) { const w = racers.slice().sort((a, b) => b.s - a.s)[0]; finish({ stars: done === 1 ? 3 : 2, score: got, text: done === 1 ? `You came in FIRST! You smashed ${got} leaf piles!` : `${w.name} came first and you came ${PLACE[done - 1]}! You smashed ${got} leaf piles!` }); }
  },
  stop() { for (const r of racers) goHome(r); racers = []; for (const t of things) G.world.scene.remove(t.m); things = []; for (const f of fans) { G.world.scene.remove(f.P.group); } fans = []; endRide(); },
});
