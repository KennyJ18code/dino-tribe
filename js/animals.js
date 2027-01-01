/*
  ================================================================
   animals.js — GIANT DINOSAURS, AND LITTLE VISITORS
  ================================================================
  The dinosaurs in your pens are little ones. You can carry them!
  Giants are what they grow up to be: so big you can ride them!

  They all use the same bodies from dinos.js. This file makes them
  the right size and turns "walk, eat, lie down" into the numbers
  that pose() understands.
*/
import * as THREE from "../lib/three.module.js";
import { TAU, clamp, damp } from "./world.js";
import { makeRig, pose, B, seatOf } from "./dinos.js";

// How many times bigger a giant is than the little ones. Change these and see!
export const GIANT = {
  triceratops: 10, trex: 12, velociraptor: 8.5, pachycephalosaurus: 9, parasaurolophus: 11, spinosaurus: 11.5, stegosaurus: 10.5,
  ankylosaurus: 11, gallimimus: 9, oviraptor: 9.5, brachiosaurus: 18, dilophosaurus: 10, therizinosaurus: 10.5,
};

// kind: which dinosaur    look: its colors (see dinoLook in game.js)
// o.k: how big (1 = the size of the ones in your valley)    o.baby: a baby
export function makeAnimal(kind, look, seed = 0.3, o = {}) {
  const rig = makeRig(look, { baby: !!o.baby, ride: !o.baby }), S = rig.kit.S, head = rig.bones[B.head];
  head.userData.at = new THREE.Vector3(...S.joints[B.head]);
  return resize({ kind, rig, group: rig.group, mesh: rig.mesh, J: { head }, S, look, s: { ph: seed, blink: 2 + seed, graze: 0, lie: 0, up: 0, look: 0, call: 0, walk: 0, run: 0 }, dispose: () => rig.dispose() }, o.k === undefined ? GIANT[kind] || 1 : o.k);
}
// Make one bigger or smaller. k: how many times bigger than a little one
export function resize(A, k) {
  const sc = A.rig.scale * k * (A.look.size || 1), S = A.S, seat = seatOf(A.rig); A.group.scale.setScalar(sc);
  return Object.assign(A, { size: sc, height: S.back * sc, top: S.top * sc, seat: seat.y * sc, seatZ: seat.z * sc, wide: S.girth * sc });
}
// P: { speed (m/s), graze (0-1 head down), lie (0-1), sleep, look (left/right), up (head up), wag, call (ROAR!), tilt, hop }
const Q = {};
// How fast a giant runs, in meters a second. Long legs go faster
export const runSpeed = (A) => clamp(4.2 + A.rig.kit.stride * A.group.scale.x * 3.2, 6.2, 9.6);
export function poseAnimal(A, P, dt) {
  const s = A.s, k = A.group.scale.x, sp = P.speed || 0, st = A.rig.kit.stride * k, run = clamp((sp - st * 3.3) / Math.max(1, runSpeed(A) - st * 3.3)), step = ((st * (1 + run * 0.5)) / (0.3 - run * 0.12) / TAU) * (1 + run * 0.35),      // run: 0 is a slow walk, 1 is as fast as it can go. Faster means longer steps, not just quicker ones
     go = (key, v, r) => (s[key] = damp(s[key], v || 0, r, dt));
  s.ph = (s.ph + (sp * dt) / Math.max(0.03, step) / TAU) % 1; go("walk", clamp(sp / (st * 1.1)), 8); go("run", run, 6); go("graze", P.graze, 2.2); go("lie", P.lie, 1.6); go("up", P.up, 4); go("look", P.look, 4); go("call", P.call ? 1 : 0, 7);
  s.blink -= dt; if (s.blink < -0.15) s.blink = 2 + Math.random() * 4;
  Object.assign(Q, { walk: s.walk, run: s.run, phase: s.ph * TAU, down: s.graze, up: s.up, sit: s.lie, sleep: P.sleep ? s.lie : 0, look: s.look, wag: P.wag || 0, call: s.call, tilt: P.tilt || 0, blink: s.blink < 0 ? 1 : 0, air: P.hop || 0 }); pose(A.rig, Q, dt);
}
export { damp };
