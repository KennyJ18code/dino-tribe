/*
  ================================================================
   livestock.js — THE GIANTS
  ================================================================
  Giant dinosaurs live by the big caves, and you can ride every one.

  How do you get one? GROW it! When a dinosaur in your pens is grown up
  and trusts you, it can become a giant. Every snack makes it bigger.
  (It also grows a little all by itself, every day.)

  Their colors mix just like the little ones' do: every giant has two
  copies of each gene, one from Mom and one from Dad.

  Everybody helps in their own way. Long necks reach the best fruit,
  Therizinosaurus has soft fluff to share, and Triceratops digs up
  fossils with its horns.
*/
import * as THREE from "../lib/three.module.js";
import { clamp, damp, lerp, heightAt, waterAt, normalAt, TAU, SPOTS } from "./world.js";
import { GIANT, runSpeed, makeAnimal, poseAnimal, resize } from "./animals.js";
import { setHat } from "./flock.js";
import { bump, floorAt, roofPush, V3 } from "./kit.js";
import { inFarm } from "./farms.js";
import { me, walkTo3 } from "./player.js";
import { puff } from "./fx.js";
import { X, clock, give, have, take } from "./bag.js";

/* Each kind: what it gives (and how many farm days until there's more), how fast it strolls,
   how much room it needs, and its colors.
     colors: { "the letters of its two paints": price in eggs (0 = not for sale, you have to raise one!) } */
const WORDS3 = ["girl", "boy", "baby"];
export const KINDS3 = {
  triceratops: { gives: "fossil", verb: "Dig", every: 0.7, speed: 1.3, room: 2, colors: { BY: 50, RR: 60, BB: 0, YY: 0, KR: 0 },
    facts: ["A real Triceratops weighed more than an elephant, and its head was as long as a grown-up is tall!", "Nobody knows for sure what the frill was for. Maybe it was for showing off!"] },
  parasaurolophus: { gives: "fruit", verb: "Pick", every: 0.5, speed: 1.4, room: 2, colors: { BK: 45, YY: 55, BY: 0, RY: 0, BW: 0 },
    facts: ["The long crest was hollow, like a trumpet. They could toot to each other!", "They walked on four legs and ran on two."] },
  therizinosaurus: { gives: "fluff", verb: "Brush", every: 1.2, speed: 1.1, room: 2, colors: { KY: 45, WW: 55, WY: 0, RW: 0, KW: 0 },
    facts: ["It had the longest claws of any animal ever, and it used them to eat... leaves!", "It was probably covered in soft, fuzzy feathers."] },
  brachiosaurus: { gives: "fruit", verb: "Pick", every: 0.5, amount: 2, speed: 1.2, room: 3, colors: { BY: 90, WW: 110, BB: 0, BW: 0, BR: 0 },
    facts: ["Brachiosaurus could look into a fourth-floor window.", "It had to eat plants almost all day long to fill up such a big tummy."] },
  trex: { gives: null, speed: 1.6, room: 3, colors: { KR: 150, KK: 180, RR: 0, RY: 0, BR: 0 },
    facts: ["T. rex had teeth as long as bananas.", "T. rex had one of the best noses of any dinosaur."] },
  stegosaurus: { gives: null, speed: 1.1, room: 0, wild: true, colors: { KY: 0, RY: 0, KR: 0, RR: 0 },
    facts: ["The plates on its back may have helped it warm up in the sun.", "Stegosaurus was as big as a bus, but its brain was about as big as a lime!"] },
  // These ones aren't for sale. The only way to get a giant one is to grow it from a little one!
  velociraptor: { gives: "fluff", verb: "Brush", every: 1, speed: 1.8, room: 2, colors: {}, facts: [] },
  pachycephalosaurus: { gives: "fossil", verb: "Dig", every: 0.9, speed: 1.4, room: 2, colors: {}, facts: [] },
  spinosaurus: { gives: null, speed: 1.4, room: 3, colors: {}, facts: [] },
  ankylosaurus: { gives: "fossil", verb: "Dig", every: 0.8, speed: 1.1, room: 2, colors: {}, facts: [] },
  gallimimus: { gives: "fluff", verb: "Brush", every: 1, speed: 1.9, room: 2, colors: {}, facts: [] },
  oviraptor: { gives: "fluff", verb: "Brush", every: 1, speed: 1.6, room: 2, colors: {}, facts: [] },
  dilophosaurus: { gives: null, speed: 1.6, room: 2, colors: {}, facts: [] },
};
// How many snacks it takes to grow all the way up, how many days it takes with no snacks at all, and when a baby gets its grown-up shape
export const SNACKS = 6, DAYS = 3, TEEN = 0.3;
for (const kind in KINDS3) {      // fill in the rest from the little dinosaurs' tables in game.js
  const K = KINDS3[kind]; Object.assign(K, { name: SPECIES[kind].name, emoji: SPECIES[kind].icon, words: WORDS3, ride: true, price: Math.max(40, ...Object.values(K.colors)), breeds: {} });
  Object.entries(K.colors).forEach(([p, price], i) => { K.breeds[PAINTS[p].name] = [p, price, K.facts[i] || `${PAINTS[p[0] + p[0]].name}${p[0] === p[1] ? " from Mom and " + PAINTS[p[0] + p[0]].name.toLowerCase() + " from Dad" : " + " + PAINTS[p[1] + p[1]].name.toLowerCase() + " = " + PAINTS[p].name.toLowerCase()}!`]; });
}
const NAMES3 = ["Tank", "Rumble", "Boulder", "Thunder", "Fern", "Mossy", "Chomper", "Stompy", "Pebbles", "Rocky", "Twiggy", "Spike", "Dozer", "Sunny", "Biggie", "Clover", "Lava", "Ziggy", "Tiny", "Bumpy", "Maple", "Comet", "River", "Gus", "Misty", "Sandy", "Blaze", "Honey", "Acorn", "Duke", "Willow", "Moose", "Pickle", "Star", "Ginger", "Roary"];

// ---------- The herd: saved in game.x3.herd ----------
export const herd = () => X().herd || (X().herd = []);
export const genesOf = (kind, breed) => { const p = KINDS3[kind].breeds[breed][0]; return genesFor(kind, { paint: [p[0], p[1]], pat: BREEDS[kind].genes.pat }, "hen"); };
export const grown = (c) => clamp((clock() - (c.born === undefined ? -99 : c.born)) / DAYS + (c.fed || 0) / SNACKS);      // 0: just starting, 1: a full giant
export const snacksLeft = (c) => Math.max(1, Math.ceil((1 - grown(c)) * SNACKS - 0.05));
export const babyShape = (c, g = grown(c)) => !c.raised && g < TEEN;      // (raised: it grew up in your pens first, so it isn't a baby any more)
const bigness = (c, g) => lerp(c.raised ? 1 : 0.75, GIANT[c.kind], g) * (babyShape(c, g) ? 2.5 : 1);      // (baby bodies are made small, so they get a boost)
export const isLittle = (c) => grown(c) < 0.99;
export const wordFor = (c) => KINDS3[c.kind].words[isLittle(c) ? 2 : c.sex === "m" ? 1 : 0];
export const coatOf = (c) => dinoLook(c.kind, c.geno, c.sex === "m");
export function addAnimal(kind, breed, sex, o = {}) {
  const used = new Set(herd().map((h) => h.name)), free = NAMES3.filter((n) => !used.has(n)), c = Object.assign({ id: "h" + Math.random().toString(36).slice(2, 9), kind, breed, sex, geno: o.geno || genesOf(kind, breed), name: free[Math.floor(Math.random() * free.length)] || "Buddy", love: 0.25, given: clock() - 0.4, born: -99, seed: Math.random() }, o);
  herd().push(c); const seen = X().seen3 || (X().seen3 = {}); seen[kind + ":" + c.breed] = 1; save(); return c;
}
export const roomLeft = () => homes().reduce((n, h) => n + h.room, 0) - herd().reduce((n, c) => n + KINDS3[c.kind].room, 0);
// Where the animals live. build.js adds more when you build more barns.
export const homeList = []; export const homes = () => homeList.filter((h) => h.ready());
// A baby gets one copy of each gene from Mom and one from Dad. Which one? It's like flipping a coin!
export function makeBaby(mom, dad) {
  const geno = {}, coin = (pair) => pair[Math.random() < 0.5 ? 0 : 1]; for (const l in mom.geno) geno[l] = [coin(mom.geno[l]), coin(dad.geno[l])];
  return addAnimal(mom.kind, colorWords(mom.kind, geno)[0], Math.random() < 0.5 ? "f" : "m", { geno, born: clock(), love: 0.5, mom: mom.id, ped: [dad.name, mom.name] });
}
export const ready3 = (c) => { const K = KINDS3[c.kind]; return K.gives && !isLittle(c) && clock() - (c.given || 0) >= K.every; };

// ================================================================
//  BRINGING THEM TO LIFE
// ================================================================
export const beasts = new Map();      // id -> what each one is doing right now
let root = null; const nrm = V3();
export function startHerd(scene) { root = scene; }
// Animals that are only here for a mini game. They aren't yours, and they're never saved
export const lent = [];
export function lend(kind, look, x, z) { const c = { id: "lent" + Math.random().toString(36).slice(2, 8), kind, love: 1, given: 0, born: -99, seed: Math.random(), sex: "f", at: [x, z], ...look }; lent.push(c); return c; }
export function bodyOf(c) { let b = beasts.get(c.id); if (!b) { b = spawn(c, herd().length + lent.indexOf(c)); b.little = isLittle(c); beasts.set(c.id, b); } return b; }
const goodSpot = (x, z) => waterAt(x, z) < heightAt(x, z) + 0.05 && normalAt(x, z, nrm).y > 0.86 && !FARM_ORDER.some((f) => inFarm(f, x, z, -1)) && floorAt(x, z, heightAt(x, z) + 0.5, 0.3) < heightAt(x, z) + 0.3;
function spotNear(h, far = 1) { for (let i = 0; i < 14; i++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * h.r * far, x = h.px + Math.cos(a) * d, z = h.pz + Math.sin(a) * d; if (goodSpot(x, z)) return [x, z]; } return [h.px, h.pz]; }
// Everybody has one home: the one they were given, or the first one with space
const homeOf = (c) => { const H = homes(); let h = H.find((q) => q.id === c.spot); if (!h) { h = H.find((q) => q.room > herd().filter((o) => o.spot === q.id).reduce((n, o) => n + KINDS3[o.kind].room, 0)) || H[0]; if (h) c.spot = h.id; } return h || null; };
function spawn(c, i, g = grown(c)) {
  const look = coatOf(c), baby = babyShape(c, g);
  const A = makeAnimal(c.kind, look, c.seed || 0.5, { baby, k: bigness(c, g) }), h = homeOf(c) || { px: SPOTS.redbarn.x, pz: SPOTS.redbarn.z + 20, r: 10 }, [x, z] = c.at || spotNear(h); delete c.at; root.add(A.group);
  return { c, A, x, z, y: heightAt(x, z), yaw: Math.random() * TAU, state: "graze", t: Math.random() * 6, goal: null, speed: 0, joy: 0, look: 0, g, baby, little: isLittle(c), h };
}
export function updateHerd(dt, cam, night) {
  const list = lent.length ? [...herd(), ...lent] : herd(); for (const [id, b] of beasts) if (!list.includes(b.c)) { root.remove(b.A.group); b.A.dispose(); beasts.delete(id); }
  list.forEach((c, i) => {
    let b = beasts.get(c.id); if (!b) { b = spawn(c, i); beasts.set(c.id, b); } b.h = homeOf(c) || b.h;
    // Growing! It gets bigger bit by bit, so you can watch it happen
    const g = grown(c); if (g > b.g + 0.001) {
      if (g > b.g + 0.02 && Math.random() < dt * 14) puff("sparkle", b.x + (Math.random() - 0.5) * b.A.wide * 4, b.y + Math.random() * b.A.top, b.z + (Math.random() - 0.5) * b.A.wide * 4, { life: 0.9, size: 0.3, vy: 0.8, color: "#fff2b8", vr: 2 });
      b.g = Math.min(g, b.g + dt * 0.11); if (b.baby && !babyShape(c, b.g)) { const n = spawn(c, i, b.g); for (const q of ["x", "y", "z", "yaw", "state", "t", "joy", "held", "follow", "roar", "little"]) n[q] = b[q]; root.remove(b.A.group); b.A.dispose(); beasts.set(c.id, n); b = n; } else resize(b.A, bigness(c, b.g));
      if (b.little && b.g > 0.995) { b.little = false; b.joy = 4; hearts(b, 12); voice(c, 1); if (Math.hypot(b.x - me.x, b.z - me.z) < 40) { Sound.fanfare(); toast(`🌟 ${c.name} is a GIANT ${KINDS3[c.kind].name}! Climb on!`, 4200); } save(); }
    }
    // No giants inside huts, please! (when you are riding, you move and it follows, so slide you)
    if (b.A.top > 2.2 && b.state !== "sleep") roofPush(b === me.horse ? me : b, b.A.height * 0.5, dt * 10);
    if (c.hat || b.A.rig.hat) setHat(b.A.rig, c.hat); if (b.state !== "ride" && b.state !== "race") think(b, dt, night, list);
    const far = Math.hypot(b.x - cam.position.x, b.z - cam.position.z); b.A.group.visible = far < 190; if (!b.A.group.visible) return; b.skip = (b.skip || 0) + dt; if (far > 60 && b.skip < 0.07) return; move(b, b.skip); b.skip = 0;
  });
  // Personal space: nobody stands inside anybody else, and big animals gently nudge you aside
  const all = [...beasts.values()].filter((b) => b.A.group.visible && b.state !== "sleep"), R = (b) => b.A.height * 0.6;
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01, gap = R(a) + R(b) - d; if (gap <= 0) continue; const k = Math.min(gap, dt * 0.9) / d; if (a.state === "race" || b.state === "race") continue; if (a.state !== "ride") { a.x -= dx * k * 0.5; a.z -= dz * k * 0.5; } if (b.state !== "ride") { b.x += dx * k * 0.5; b.z += dz * k * 0.5; } }
  if (me.mode === "walk") for (const b of all) { const dx = me.x - b.x, dz = me.z - b.z, d = Math.hypot(dx, dz) || 0.01, r = 0.25 + b.A.wide * 1.15; if (d < r && Math.abs(me.y - b.y) < b.A.height) { me.x += (dx / d) * (r - d); me.z += (dz / d) * (r - d); } }
}
function think(b, dt, night, list) {
  const c = b.c, K = KINDS3[c.kind]; b.t -= dt; b.joy = Math.max(0, b.joy - dt); const dMe = Math.hypot(me.x - b.x, me.z - b.z); b.look = 0;
  // Growing right next to you? It steps back, so it doesn't end up standing on your head
  if (b.little && me.mode === "walk") { const room = 1.3 + b.A.height * 1.2; if (dMe < room) { const k = Math.min(room - dMe, dt * 3.5) / (dMe || 1), nx = b.x + (b.x - me.x) * k, nz = b.z + (b.z - me.z) * k; if (b.A.height > 0.8 && waterAt(nx, nz) < heightAt(nx, nz) + 0.3) { b.x = nx; b.z = nz; const y = Math.atan2(me.x - b.x, me.z - b.z); b.yaw += Math.atan2(Math.sin(y - b.yaw), Math.cos(y - b.yaw)) * Math.min(1, dt * 2); } } }
  if (b.follow) { if (dMe > 60) b.follow = false; b.goal = dMe > (b.little ? 1.5 + b.A.height * 1.25 : 2.6 + b.A.height) ? [me.x, me.z, dMe > 9 ? 4.2 : 1.9] : null; b.state = b.goal ? "walk" : "stand"; return; }
  if (b.held > 0) { b.held -= dt; b.goal = null; b.state = "stand"; return; }
  // The big ones don't fit in the cave any more. They sleep outside, under the stars
  if (night > 0.45 && b.h && (b.A.top > TOO_TALL || !b.h.stalls)) { if (b.state === "sleep") return; b.bedT = (b.bedT || 0) + dt; if (!b.camp) b.camp = campSpot(b); const d = Math.hypot(b.camp[0] - b.x, b.camp[1] - b.z); if (d < 1.5 || b.bedT > 30) { b.state = "sleep"; b.goal = null; b.bedT = 0; b.camp = null; } else { b.goal = [b.camp[0], b.camp[1], 2.2]; b.state = "walk"; } return; }
  const bed = night > 0.45 && b.h && b.h.stalls; if (bed) { const st3 = b.h.stalls, i = list.filter((q) => q.spot === c.spot).indexOf(c), n = st3.length, s = st3[i % n], [wx, wz] = s, off = Math.floor(i / n); const tx = wx + (off % 2) * 0.9, tz = wz + off * 0.5, d = Math.hypot(tx - b.x, tz - b.z); if (b.state !== "sleep") { if (d < 0.9 || b.bedT > 40) { if (d > 2) { b.x = tx; b.z = tz; } b.state = "sleep"; b.goal = null; b.bedT = 0; } else { b.bedT = (b.bedT || 0) + dt; const door = b.h.door, inl = b.h.inside(b.x, b.z); b.goal = inl ? [tx, tz, 1.5] : [door[0], door[1], 1.8]; if (!inl && Math.hypot(door[0] - b.x, door[1] - b.z) < 1.6) { b.goal = [tx, tz, 1.5]; b.ghost = 6; } b.state = "walk"; } } return; }
  if (b.state === "sleep") { b.state = "stand"; b.t = Math.random() * 8; } if (b.h && b.h.inside && b.h.inside(b.x, b.z) && !b.goal) { b.goal = [b.h.out[0] + (Math.random() - 0.5) * 2, b.h.out[1] + (Math.random() - 0.5) * 2, K.speed]; b.ghost = 8; b.state = "walk"; return; }
  if (isLittle(c) && c.mom && b.t < 0) { const m = beasts.get(c.mom); if (m && Math.hypot(m.x - b.x, m.z - b.z) > 3.5) { b.goal = [m.x + Math.random() * 2 - 1, m.z + Math.random() * 2 - 1, K.speed * 1.7]; b.state = "walk"; b.t = 6; return; } }
  if (dMe < 5 && c.love > 0.6 && b.state !== "walk" && Math.random() < dt * 0.08) { b.goal = [me.x + (b.x - me.x) * 0.45, me.z + (b.z - me.z) * 0.45, K.speed]; b.state = "walk"; b.t = 5; }
  if (b.t > 0) return; const r = Math.random(); if (b.state !== "walk" && r < 0.4) { const [x, z] = spotNear(b.h); b.goal = [x, z, K.speed * (isLittle(c) && Math.random() < 0.5 ? 2.4 : 1)]; b.state = "walk"; b.t = 20; } else if (r < 0.8) { b.state = "graze"; b.goal = null; b.t = 6 + Math.random() * 14; } else if (r < 0.9) { b.state = "rest"; b.goal = null; b.t = 15 + Math.random() * 20; } else { b.state = "stand"; b.goal = null; b.t = 3 + Math.random() * 6; }
}
const TOO_TALL = 4;      // taller than this (in meters) and you don't fit through the cave door
// A nice place to sleep: close to home, and not on top of anybody else
function campSpot(b) { if (Math.hypot(b.x - b.h.px, b.z - b.h.pz) > b.h.r + 30) return [b.x, b.z]; let best = null, bd = -1; for (let i = 0; i < 9; i++) { const p = spotNear(b.h); let d = 99; for (const o of beasts.values()) if (o !== b) { const q = o.camp || [o.x, o.z]; d = Math.min(d, Math.hypot(q[0] - p[0], q[1] - p[1]) - o.A.height); } if (d > bd) { bd = d; best = p; } } return best; }
const P2 = { x: 0, z: 0 };
const c3 = (b) => b.c.raised;
function move(b, dt) {
  const ride = b.state === "ride" || b.state === "race"; let want = 0;      // (in a race, the game moves it)
  if (b.goal && !ride) { const dx = b.goal[0] - b.x, dz = b.goal[1] - b.z, d = Math.hypot(dx, dz); if (d < 0.5) { b.goal = null; if (b.state === "walk") { b.state = "graze"; b.t = 5 + Math.random() * 10; } } else { want = b.goal[2]; const y = Math.atan2(dx, dz); b.yaw += Math.atan2(Math.sin(y - b.yaw), Math.cos(y - b.yaw)) * Math.min(1, dt * 2.6); if (Math.abs(Math.atan2(Math.sin(y - b.yaw), Math.cos(y - b.yaw))) > 1) want *= 0.35; } }
  if (!ride) { b.speed = damp(b.speed, want, 3, dt); if (b.speed > 0.02) { const ox = b.x, oz = b.z; P2.x = b.x + Math.sin(b.yaw) * b.speed * dt; P2.z = b.z + Math.cos(b.yaw) * b.speed * dt; b.ghost = Math.max(0, (b.ghost || 0) - dt); if (c3(b) && !b.ghost && FARM_ORDER.some((f) => inFarm(f, b.x, b.z, -2))) b.ghost = 0.5;      // (it steps right over the fence)
     if (!b.ghost) bump(P2, 0.38 * b.A.height, b.y, 1.2); if (waterAt(P2.x, P2.z) > heightAt(P2.x, P2.z) + 0.25 + Math.min(0.9, b.A.height * 0.18)) { b.goal = null; b.t = 0; } else { b.x = P2.x; b.z = P2.z; } if (Math.hypot(b.x - ox, b.z - oz) < b.speed * dt * 0.25) { b.stuck = (b.stuck || 0) + dt; if (b.stuck > 1.5) { b.stuck = 0; b.goal = null; b.t = 0; b.ghost = 1.2; } } else b.stuck = 0; } b.y = damp(b.y, floorAt(b.x, b.z, b.y + 0.4, 0.4), 12, dt); }
  const near = Math.hypot(me.x - b.x, me.z - b.z) < 4 && !ride; let look = 0; if (near && b.state !== "graze") { const a = Math.atan2(me.x - b.x, me.z - b.z) - b.yaw; look = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.9, 0.9); }
  const G = b.A.group; G.position.set(b.x, b.y, b.z); const n = normalAt(b.x, b.z, nrm), fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), tip = -Math.atan2(-(n.x * fx + n.z * fz), n.y) * 0.8; G.rotation.set(0, b.yaw, 0); G.rotateX(b.lean ? -b.lean : b.y > heightAt(b.x, b.z) + 0.06 ? 0 : tip);
  const sp = ride ? b.speed : b.speed; poseAnimal(b.A, { speed: sp, graze: b.state === "graze" && b.t > 0.6 ? 1 : 0, lie: b.state === "rest" || b.state === "sleep" ? 1 : 0, sleep: b.state === "sleep", look: ride ? b.steer || 0 : look, up: b.joy > 0 || ride ? 0.4 : 0, wag: b.joy > 0 ? 0.7 : 0, call: (b.roar = Math.max(0, (b.roar || 0) - dt)) > 0, tilt: b.joy > 0 ? 0.5 : 0 }, dt);
}
// ---------- What you can do together ----------
export const loveUp = (c, n) => { c.love = clamp((c.love || 0) + n); };
export function hearts(b, n = 4) { for (let i = 0; i < n; i++) puff("heart", b.x + (Math.random() - 0.5) * 0.7, b.y + b.A.height + 0.1 + Math.random() * 0.3, b.z + (Math.random() - 0.5) * 0.7, { life: 1.3, size: 0.2, vy: 0.5, color: "#ff6a8a" }); }
export function petBeast(b) { b.joy = 2.2; b.held = 2.5; loveUp(b.c, 0.04); hearts(b); voice(b.c, 0.7); me.reach = 1.2; }
export function feedBeast(b) { const k = ["fern", "lettuce", "carrot", "fruit", "corn", "pumpkin"].find((q) => have(q)); if (!k) { toast("Find some ferns first 🌿", 2400); return; } take(k); b.joy = 3; b.held = 3; loveUp(b.c, 0.1); if (isLittle(b.c)) b.c.fed = (b.c.fed || 0) + 1; hearts(b, 7); Sound.munch ? Sound.munch() : Sound.pop(); me.reach = 1; toast(!b.little ? `${b.c.name} loves that!` : isLittle(b.c) ? `${b.c.name} is GROWING! ${snacksLeft(b.c)} more ${snacksLeft(b.c) === 1 ? "snack" : "snacks"}!` : `Here comes a GIANT...`, 2200); if (b.little) { b.roar = 1; stomp(b.A.height, b); } save(); }
export function gather3(b) {
  const c = b.c, K = KINDS3[c.kind]; if (!ready3(c)) { toast(`${c.name} needs a rest. Come back a little later!`, 2200); return; }
  b.held = 3; b.joy = 1.5; me.reach = 1.6; c.given = clock(); loveUp(c, 0.03); const n = (K.amount || 1) + (c.love > 0.7 ? 1 : 0); setTimeout(() => { give(K.gives, n); if (K.gives === "fluff") { for (let i = 0; i < 16; i++) puff("fluff", b.x + (Math.random() - 0.5) * 0.8, b.y + 0.5 + Math.random() * 0.4, b.z + (Math.random() - 0.5) * 0.8, { life: 1.6, size: 0.2, vx: Math.random() - 0.5, vz: Math.random() - 0.5, vy: 0.6, grav: 1, color: "#f4eee0" }); } Sound.pop(); voice(c, 0.5); choreTick("egg"); }, 700); Sound.tick();
}
export function mount(b) { if (isLittle(b.c)) { toast(`${b.c.name} is still growing. ${snacksLeft(b.c)} more snacks!`, 2200); return false; } b.g = 1; b.little = false; resize(b.A, bigness(b.c, 1)); if (b.c.love < 0.35) { toast(`${b.c.name} is a little shy. Pet and feed first! 💛`, 2800); voice(b.c, 0.8); return false; } me.goal = null; me.mode = "ride"; me.horse = b; me.rideRun = runSpeed(b.A); me.trot = 0; me.saddle = b.A.seat - 0.5 * me.person.k; me.seatZ = b.A.seatZ; me.rideTall = b.A.top; me.x = b.x; me.z = b.z; me.y = b.y; me.face = b.yaw; me.yaw = b.yaw + Math.PI; b.state = "ride"; b.goal = null; b.follow = false; voice(b.c, 0.8); return true; }
export function dismount() { const b = me.horse; if (!b) return; me.mode = "walk"; me.horse = null; b.state = "stand"; b.t = 5; b.speed = 0; const off = b.A.wide * 1.2 + 0.7; me.x = b.x + Math.cos(b.yaw) * off; me.z = b.z - Math.sin(b.yaw) * off; me.y = floorAt(me.x, me.z, b.y + 0.6, 0.5); loveUp(b.c, 0.03); }
let hoof = 0; export function rideAlong(dt) { const b = me.horse; if (!b) return; b.x = me.x; b.z = me.z; b.y = me.y; const t = Math.atan2(Math.sin(me.face - b.yaw), Math.cos(me.face - b.yaw)); b.steer = damp(b.steer || 0, clamp(t * 2, -0.5, 0.5), 5, dt); b.yaw = me.face; b.speed = me.real; loveUp(b.c, dt * 0.001 * Math.min(4, me.real)); me.saddleBob = (b.A.rig.s.bodyY || 0) * b.A.size; const foot = Math.floor(b.A.s.ph * 2); if (foot !== hoof && me.real > 0.5) { hoof = foot; stomp(b.A.height); } }

// ---------- Their voices (made out of math, like all the sounds here) ----------
// BOOM... BOOM... Big feet make deep sounds and a puff of dust
function stomp(tall, at = me) { const S = Sound, w = 1 + tall * 0.25; for (let i = 0; i < 4; i++) puff("dust", at.x + (Math.random() - 0.5) * w * 1.4, at.y + 0.1, at.z + (Math.random() - 0.5) * w * 1.4, { life: 0.8, size: 0.3 * w, grow: 0.7, a: 0.3, color: "#c8b48a" }); if (!S.ctx || S.muted) return; S.tone({ f0: Math.max(52, 95 - tall * 8), f1: 34, dur: 0.2, gain: 0.16 }); S.noise({ dur: 0.12, gain: 0.05, type: "lowpass", f: 260 }); }
export function voice(c, vol = 1) {
  const S = Sound, b = beasts.get(c.id); if (b) b.roar = 1.3; if (!S.ctx || S.muted) return; if (isLittle(c)) { S.peep(0, vol, 0.7); return; } S[SPECIES[c.kind].voice](0, vol, 0.62 + Math.random() * 0.08);
}
// ROAR! Everybody close by gets so excited that they roar back. (That's how dinosaurs say hi.)
export function bigRoar() { const b = me.horse; if (!b) return; voice(b.c, 1); hearts(b, 3); for (const o of beasts.values()) { const d = Math.hypot(o.x - b.x, o.z - b.z); if (o !== b && d < 45) setTimeout(() => voice(o.c, clamp(1 - d / 50) * 0.6), 900 + Math.random() * 1400); } }
export { walkTo3, THREE };
