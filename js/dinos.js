/*
  ================================================================
   dinos.js — BUILDING A DINOSAUR
  ================================================================
  Every dinosaur in the game is made right here, out of numbers.

  How one gets made:
    1. SHAPES says how each kind is built: a row of rings from the tip
       of the tail to the neck, a head, legs, and its special parts
       (horns, plates, a sail, a club...)
    2. buildShape() sews the rings together into one smooth skin
    3. hide() is the paint: colors, stripes, spots, scales or feathers
    4. poseDino() bends the bones so it walks, eats, sits and roars

  In SHAPES, z is forward, y is up, and 1 is about as tall as its hips.
  "scale" shrinks it to the size it is in the game. (The real ones were
  MUCH bigger. The facts in the Dino Book tell you how big!)
*/
import * as THREE from "../lib/three.module.js";
import { clamp, lerp, smooth, damp, seeded, TAU } from "./world.js";
import { squeezed } from "./squeeze.js";
import { shared } from "./land.js";

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
// The bones. Each leg has three: hip, knee and ankle.
export const B = { root: 0, chest: 1, n1: 2, n2: 3, head: 4, jaw: 5, t1: 6, t2: 7, t3: 8, HL: 9, HR: 12, FL: 15, FR: 18, lid: 21 };
const PARENT = [-1, 0, 1, 2, 3, 4, 0, 6, 7, 0, 9, 10, 0, 12, 13, 1, 15, 16, 1, 18, 19, 4];
// What each bit of skin is, for the painter
const BODY = 0, LEG = 1, HEAD = 2, SHOW = 3, HORN = 4, EYE = 5, MOUTH = 6, LID = 7, PLUME = 8, TOOTH = 9;

// ================================================================
//  THE SHAPES
// ================================================================
/* spine: [z, y, half width, up, down, bone]   bone: -3 tail tip ... 0 hips, 1 chest, 2-3 neck, 4 head
   head:  at [y, z], pitch (nose down), len; rows of [how far along, half width, height above the mouth, jaw depth]
   hind, front: hip, knee, ankle as [y, z], x (how far apart), r (thickness at hip, knee, ankle, foot), foot: "claw" or "pad"
   neck: how much each neck bone bends to reach the ground */
const SHAPES = {
  triceratops: {
    scale: 0.52, real: "9 meters",
    spine: [[-1.5, 0.5, 0.02, 0.02, 0.02, -3], [-1.25, 0.6, 0.07, 0.08, 0.08, -2.3], [-0.95, 0.74, 0.14, 0.16, 0.16, -1.5], [-0.65, 0.88, 0.24, 0.26, 0.28, -0.7], [-0.35, 0.96, 0.34, 0.31, 0.42, 0], [0.05, 0.98, 0.4, 0.33, 0.5, 0.35], [0.42, 0.93, 0.36, 0.3, 0.46, 0.9], [0.68, 0.86, 0.27, 0.25, 0.34, 1.5], [0.86, 0.83, 0.2, 0.2, 0.24, 2.4], [1.0, 0.82, 0.16, 0.16, 0.17, 3.6], [1.1, 0.82, 0.08, 0.08, 0.08, 4]],
    head: { at: [0.84, 0.98], pitch: 0.42, len: 0.78, rows: [[0, 0.17, 0.2, 0.1], [0.16, 0.21, 0.24, 0.13], [0.36, 0.17, 0.21, 0.12], [0.58, 0.115, 0.16, 0.1], [0.8, 0.075, 0.12, 0.075], [0.94, 0.05, 0.07, 0.04], [1, 0.018, 0.01, 0.01]], beak: 0.78, eye: [0.3, 0.14, 0.036] },
    hind: { x: 0.25, hip: [0.84, -0.32], knee: [0.47, -0.2], ankle: [0.16, -0.32], r: [0.2, 0.125, 0.09, 0.1], foot: "pad" }, front: { x: 0.25, hip: [0.68, 0.46], knee: [0.38, 0.38], ankle: [0.13, 0.44], r: [0.15, 0.1, 0.078, 0.09], foot: "pad" },
    bend: [0.25, 0.3, 0.25], frill: { R: 0.5, up: 0.16, bumps: 15 }, horns: [[0.3, 0.1, 0.24, 0.5, 0.055], [0.72, 0, 0.13, 0.16, 0.05]], tail: 0.8, food: "plants",
  },
  velociraptor: {
    scale: 0.5, real: "2 meters",
    spine: [[-1.95, 1.06, 0.012, 0.012, 0.012, -3], [-1.5, 1.02, 0.035, 0.04, 0.04, -2.5], [-1.0, 0.99, 0.06, 0.065, 0.065, -1.7], [-0.5, 0.97, 0.1, 0.11, 0.115, -0.8], [-0.12, 0.98, 0.145, 0.155, 0.19, 0], [0.2, 1.02, 0.155, 0.165, 0.2, 0.45], [0.46, 1.09, 0.135, 0.14, 0.17, 1], [0.62, 1.2, 0.1, 0.105, 0.115, 1.7], [0.7, 1.36, 0.08, 0.085, 0.085, 2.5], [0.76, 1.5, 0.074, 0.078, 0.078, 3.2], [0.84, 1.58, 0.06, 0.06, 0.06, 4]],
    head: { at: [1.57, 0.76], pitch: 0.1, len: 0.52, rows: [[0, 0.07, 0.09, 0.05], [0.16, 0.092, 0.115, 0.058], [0.34, 0.08, 0.1, 0.05], [0.56, 0.054, 0.07, 0.038], [0.8, 0.042, 0.055, 0.03], [0.95, 0.03, 0.036, 0.022], [1, 0.012, 0.01, 0.01]], eye: [0.27, 0.07, 0.034], teeth: 7 },
    hind: { x: 0.125, hip: [0.94, -0.06], knee: [0.64, 0.17], ankle: [0.3, -0.13], r: [0.13, 0.065, 0.036, 0.034], foot: "claw", toe: 0.17 }, front: { x: 0.12, hip: [0.98, 0.46], knee: [0.76, 0.4], ankle: [0.7, 0.62], r: [0.05, 0.034, 0.024, 0.02], foot: "hand", toe: 0.11 },
    bend: [0.85, 0.45, -0.25], lean: 0.34, plumes: { arm: 1, tail: 1, head: 1 }, fuzz: 1, tail: 1, food: "meat",
  },
  stegosaurus: {
    scale: 0.55, real: "9 meters",
    spine: [[-1.72, 0.66, 0.02, 0.02, 0.02, -3], [-1.4, 0.72, 0.065, 0.075, 0.075, -2.3], [-1.05, 0.84, 0.12, 0.15, 0.15, -1.5], [-0.7, 1.0, 0.2, 0.24, 0.26, -0.7], [-0.32, 1.12, 0.28, 0.32, 0.42, 0], [0.08, 1.06, 0.32, 0.31, 0.47, 0.4], [0.42, 0.86, 0.27, 0.26, 0.36, 0.95], [0.66, 0.7, 0.17, 0.17, 0.2, 1.6], [0.86, 0.62, 0.11, 0.11, 0.12, 2.5], [1.02, 0.6, 0.085, 0.085, 0.09, 3.4], [1.1, 0.6, 0.05, 0.05, 0.05, 4]],
    head: { at: [0.6, 1.03], pitch: 0.18, len: 0.46, rows: [[0, 0.07, 0.085, 0.05], [0.18, 0.095, 0.115, 0.062], [0.4, 0.085, 0.1, 0.055], [0.65, 0.062, 0.075, 0.045], [0.88, 0.048, 0.055, 0.032], [1, 0.016, 0.01, 0.01]], beak: 0.8, eye: [0.3, 0.07, 0.03] },
    hind: { x: 0.21, hip: [0.98, -0.3], knee: [0.55, -0.16], ankle: [0.17, -0.26], r: [0.2, 0.115, 0.08, 0.09], foot: "pad" }, front: { x: 0.2, hip: [0.62, 0.42], knee: [0.36, 0.34], ankle: [0.12, 0.4], r: [0.13, 0.085, 0.066, 0.078], foot: "pad" },
    bend: [0.12, 0.2, 0.3], plates: 8, tailSpikes: 2, tail: 0.9, food: "plants",
  },
  trex: {
    scale: 0.62, real: "12 meters",
    spine: [[-2.05, 1.16, 0.015, 0.015, 0.015, -3], [-1.6, 1.1, 0.06, 0.07, 0.07, -2.4], [-1.05, 1.04, 0.125, 0.15, 0.15, -1.6], [-0.55, 1.01, 0.2, 0.23, 0.25, -0.8], [-0.12, 1.01, 0.265, 0.28, 0.33, 0], [0.22, 1.05, 0.28, 0.29, 0.35, 0.45], [0.52, 1.15, 0.24, 0.25, 0.3, 1], [0.72, 1.32, 0.2, 0.22, 0.25, 1.7], [0.82, 1.5, 0.18, 0.2, 0.2, 2.5], [0.92, 1.62, 0.17, 0.18, 0.18, 3.3], [1.04, 1.68, 0.1, 0.1, 0.1, 4]],
    head: { at: [1.66, 0.94], pitch: 0.08, len: 0.84, rows: [[0, 0.15, 0.22, 0.17], [0.14, 0.215, 0.3, 0.21], [0.3, 0.2, 0.295, 0.185], [0.5, 0.14, 0.24, 0.145], [0.72, 0.12, 0.21, 0.125], [0.9, 0.1, 0.165, 0.095], [1, 0.04, 0.05, 0.035]], eye: [0.3, 0.2, 0.056], brow: 1, teeth: 9 },
    hind: { x: 0.2, hip: [0.96, -0.08], knee: [0.62, 0.17], ankle: [0.27, -0.15], r: [0.25, 0.135, 0.078, 0.072], foot: "claw", toe: 0.27 }, front: { x: 0.19, hip: [0.98, 0.56], knee: [0.84, 0.54], ankle: [0.79, 0.66], r: [0.05, 0.034, 0.026, 0.02], foot: "hand", toe: 0.07, claws: 2 },
    bend: [0.62, 0.3, -0.25], lean: 0.42, tail: 1, food: "meat",
  },
  parasaurolophus: {
    scale: 0.56, real: "9 meters",
    spine: [[-1.9, 0.9, 0.02, 0.02, 0.02, -3], [-1.5, 0.92, 0.05, 0.085, 0.085, -2.4], [-1.02, 0.96, 0.1, 0.16, 0.16, -1.6], [-0.55, 1.01, 0.18, 0.23, 0.24, -0.8], [-0.12, 1.06, 0.25, 0.28, 0.35, 0], [0.24, 1.05, 0.27, 0.28, 0.39, 0.45], [0.54, 1.02, 0.22, 0.24, 0.3, 1], [0.76, 1.1, 0.14, 0.155, 0.17, 1.7], [0.92, 1.27, 0.105, 0.115, 0.115, 2.5], [1.03, 1.44, 0.095, 0.1, 0.1, 3.3], [1.12, 1.5, 0.06, 0.06, 0.06, 4]],
    head: { at: [1.49, 1.05], pitch: 0.34, len: 0.56, rows: [[0, 0.075, 0.1, 0.06], [0.16, 0.1, 0.13, 0.07], [0.36, 0.085, 0.105, 0.058], [0.6, 0.06, 0.07, 0.04], [0.82, 0.075, 0.05, 0.032], [0.95, 0.072, 0.036, 0.024], [1, 0.03, 0.01, 0.01]], beak: 0.82, eye: [0.28, 0.085, 0.033] },
    hind: { x: 0.18, hip: [0.96, -0.08], knee: [0.6, 0.12], ankle: [0.25, -0.13], r: [0.2, 0.1, 0.066, 0.068], foot: "hoof", toe: 0.17 }, front: { x: 0.17, hip: [0.88, 0.54], knee: [0.56, 0.46], ankle: [0.18, 0.56], r: [0.09, 0.056, 0.042, 0.046], foot: "pad" },
    bend: [0.55, 0.35, 0.1], tube: 1, tail: 0.8, food: "plants", swim: 1,
  },
  spinosaurus: {
    scale: 0.58, real: "15 meters",
    spine: [[-2.15, 0.98, 0.012, 0.02, 0.02, -3], [-1.7, 0.96, 0.04, 0.12, 0.1, -2.4], [-1.15, 0.94, 0.08, 0.17, 0.15, -1.6], [-0.6, 0.94, 0.15, 0.2, 0.22, -0.8], [-0.15, 0.95, 0.22, 0.24, 0.3, 0], [0.25, 0.97, 0.24, 0.25, 0.32, 0.45], [0.58, 1.02, 0.2, 0.21, 0.26, 1], [0.78, 1.16, 0.13, 0.14, 0.15, 1.7], [0.9, 1.33, 0.1, 0.11, 0.11, 2.5], [1.0, 1.46, 0.092, 0.1, 0.1, 3.3], [1.1, 1.51, 0.06, 0.06, 0.06, 4]],
    head: { at: [1.5, 1.02], pitch: 0.16, len: 0.86, rows: [[0, 0.075, 0.095, 0.065], [0.12, 0.1, 0.125, 0.075], [0.28, 0.08, 0.1, 0.06], [0.5, 0.052, 0.068, 0.04], [0.75, 0.046, 0.055, 0.034], [0.91, 0.055, 0.056, 0.038], [1, 0.022, 0.015, 0.015]], eye: [0.2, 0.085, 0.032], ridge: 1, teeth: 10 },
    hind: { x: 0.17, hip: [0.88, -0.1], knee: [0.56, 0.12], ankle: [0.23, -0.14], r: [0.17, 0.09, 0.055, 0.055], foot: "claw", toe: 0.22 }, front: { x: 0.17, hip: [0.88, 0.58], knee: [0.66, 0.5], ankle: [0.52, 0.7], r: [0.075, 0.052, 0.036, 0.03], foot: "hand", toe: 0.14 },
    bend: [0.7, 0.35, -0.15], lean: 0.34, sail: 0.62, tail: 1, food: "fish", swim: 1,
  },
  gallimimus: {
    scale: 0.56, real: "6 meters",
    spine: [[-1.6, 1.16, 0.012, 0.012, 0.012, -3], [-1.2, 1.12, 0.035, 0.04, 0.04, -2.4], [-0.78, 1.09, 0.07, 0.08, 0.08, -1.6], [-0.4, 1.08, 0.12, 0.14, 0.145, -0.8], [-0.06, 1.1, 0.165, 0.175, 0.22, 0], [0.24, 1.13, 0.17, 0.175, 0.225, 0.45], [0.48, 1.2, 0.135, 0.14, 0.17, 1], [0.62, 1.36, 0.08, 0.085, 0.09, 1.7], [0.68, 1.6, 0.056, 0.06, 0.06, 2.5], [0.74, 1.84, 0.05, 0.054, 0.054, 3.3], [0.82, 1.94, 0.04, 0.04, 0.04, 4]],
    head: { at: [1.93, 0.76], pitch: 0.16, len: 0.4, rows: [[0, 0.05, 0.062, 0.035], [0.18, 0.066, 0.082, 0.042], [0.38, 0.056, 0.068, 0.034], [0.62, 0.036, 0.042, 0.022], [0.86, 0.027, 0.028, 0.017], [1, 0.01, 0.008, 0.008]], beak: 0.6, eye: [0.27, 0.055, 0.03] },
    hind: { x: 0.12, hip: [1.05, -0.02], knee: [0.72, 0.2], ankle: [0.36, -0.1], r: [0.15, 0.07, 0.036, 0.034], foot: "claw", toe: 0.16 }, front: { x: 0.13, hip: [1.06, 0.46], knee: [0.84, 0.42], ankle: [0.66, 0.54], r: [0.042, 0.03, 0.022, 0.018], foot: "hand", toe: 0.12 },
    bend: [0.8, 0.6, -0.1], plumes: { arm: 0.8, tail: 0.5, head: 0.4 }, fuzz: 1, tail: 1, food: "plants",
  },
  pachycephalosaurus: {
    scale: 0.5, real: "5 meters",
    spine: [[-1.65, 0.98, 0.012, 0.012, 0.012, -3], [-1.25, 0.98, 0.05, 0.055, 0.055, -2.4], [-0.82, 0.98, 0.11, 0.12, 0.12, -1.6], [-0.42, 0.98, 0.18, 0.19, 0.2, -0.8], [-0.06, 1.0, 0.24, 0.23, 0.31, 0], [0.24, 1.03, 0.24, 0.23, 0.31, 0.45], [0.48, 1.09, 0.19, 0.19, 0.23, 1], [0.62, 1.24, 0.125, 0.13, 0.14, 1.7], [0.7, 1.4, 0.1, 0.105, 0.105, 2.5], [0.78, 1.52, 0.092, 0.095, 0.095, 3.3], [0.86, 1.56, 0.06, 0.06, 0.06, 4]],
    head: { at: [1.54, 0.8], pitch: 0.34, len: 0.46, rows: [[0, 0.085, 0.13, 0.055], [0.16, 0.115, 0.2, 0.066], [0.36, 0.108, 0.2, 0.06], [0.58, 0.072, 0.105, 0.046], [0.8, 0.05, 0.066, 0.034], [0.94, 0.034, 0.036, 0.022], [1, 0.012, 0.01, 0.01]], beak: 0.84, eye: [0.38, 0.085, 0.034], dome: 1 },
    hind: { x: 0.15, hip: [0.94, -0.04], knee: [0.6, 0.15], ankle: [0.27, -0.12], r: [0.17, 0.088, 0.05, 0.05], foot: "claw", toe: 0.18 }, front: { x: 0.15, hip: [0.94, 0.46], knee: [0.78, 0.43], ankle: [0.68, 0.53], r: [0.045, 0.032, 0.024, 0.02], foot: "hand", toe: 0.08 },
    bend: [0.6, 0.5, 0.05], tail: 1, food: "plants",
  },
  ankylosaurus: {
    scale: 0.5, real: "8 meters",
    spine: [[-1.5, 0.42, 0.05, 0.05, 0.05, -3], [-1.2, 0.48, 0.06, 0.06, 0.06, -2.4], [-0.9, 0.58, 0.11, 0.1, 0.11, -1.6], [-0.6, 0.68, 0.24, 0.18, 0.22, -0.7], [-0.3, 0.74, 0.42, 0.23, 0.34, 0], [0.05, 0.75, 0.5, 0.24, 0.38, 0.4], [0.38, 0.7, 0.44, 0.22, 0.34, 0.95], [0.62, 0.64, 0.29, 0.18, 0.25, 1.6], [0.78, 0.6, 0.19, 0.14, 0.17, 2.5], [0.9, 0.58, 0.15, 0.12, 0.13, 3.4], [0.98, 0.58, 0.08, 0.08, 0.08, 4]],
    head: { at: [0.58, 0.88], pitch: 0.2, len: 0.46, rows: [[0, 0.14, 0.11, 0.07], [0.18, 0.185, 0.135, 0.08], [0.42, 0.155, 0.12, 0.072], [0.7, 0.105, 0.085, 0.055], [0.9, 0.078, 0.055, 0.036], [1, 0.025, 0.012, 0.012]], beak: 0.84, eye: [0.44, 0.085, 0.03], corner: 1 },
    hind: { x: 0.28, hip: [0.64, -0.3], knee: [0.38, -0.2], ankle: [0.14, -0.28], r: [0.16, 0.1, 0.078, 0.088], foot: "pad" }, front: { x: 0.28, hip: [0.54, 0.38], knee: [0.32, 0.31], ankle: [0.12, 0.36], r: [0.12, 0.085, 0.07, 0.08], foot: "pad" },
    bend: [0.15, 0.25, 0.3], armor: 1, club: 1, tail: 0.9, food: "plants",
  },
  oviraptor: {
    scale: 0.46, real: "2 meters",
    spine: [[-1.35, 1.06, 0.015, 0.015, 0.015, -3], [-1.0, 1.03, 0.045, 0.05, 0.05, -2.4], [-0.66, 1.0, 0.085, 0.095, 0.095, -1.6], [-0.34, 0.99, 0.135, 0.15, 0.155, -0.8], [-0.04, 1.0, 0.175, 0.18, 0.225, 0], [0.24, 1.04, 0.175, 0.175, 0.22, 0.45], [0.46, 1.12, 0.14, 0.14, 0.17, 1], [0.58, 1.28, 0.09, 0.095, 0.1, 1.7], [0.63, 1.48, 0.07, 0.074, 0.074, 2.5], [0.68, 1.66, 0.064, 0.068, 0.068, 3.3], [0.75, 1.73, 0.05, 0.05, 0.05, 4]],
    head: { at: [1.72, 0.69], pitch: 0.24, len: 0.36, rows: [[0, 0.066, 0.1, 0.06], [0.2, 0.086, 0.13, 0.072], [0.42, 0.074, 0.125, 0.068], [0.66, 0.05, 0.1, 0.056], [0.86, 0.034, 0.062, 0.036], [1, 0.012, 0.012, 0.012]], beak: 0.58, eye: [0.32, 0.075, 0.035], comb: 1 },
    hind: { x: 0.125, hip: [0.95, -0.02], knee: [0.64, 0.17], ankle: [0.31, -0.1], r: [0.145, 0.07, 0.036, 0.034], foot: "claw", toe: 0.17 }, front: { x: 0.13, hip: [1.0, 0.44], knee: [0.78, 0.38], ankle: [0.7, 0.58], r: [0.048, 0.034, 0.024, 0.02], foot: "hand", toe: 0.12 },
    bend: [0.75, 0.6, -0.1], plumes: { arm: 1, tail: 1.2, head: 0.6 }, fuzz: 1, tail: 1, food: "plants",
  },
  brachiosaurus: {
    scale: 0.56, real: "22 meters",
    spine: [[-1.5, 0.62, 0.015, 0.015, 0.015, -3], [-1.18, 0.66, 0.05, 0.05, 0.05, -2.4], [-0.85, 0.74, 0.1, 0.11, 0.11, -1.6], [-0.55, 0.86, 0.18, 0.19, 0.2, -0.8], [-0.25, 0.97, 0.27, 0.26, 0.34, 0], [0.08, 1.04, 0.31, 0.28, 0.4, 0.45], [0.38, 1.12, 0.26, 0.24, 0.36, 1], [0.56, 1.32, 0.16, 0.16, 0.18, 1.6], [0.7, 1.66, 0.105, 0.11, 0.11, 2.2], [0.82, 2.06, 0.08, 0.085, 0.085, 2.9], [0.92, 2.36, 0.07, 0.074, 0.074, 3.5], [1.0, 2.46, 0.05, 0.05, 0.05, 4]],
    head: { at: [2.44, 0.93], pitch: 0.22, len: 0.38, rows: [[0, 0.06, 0.07, 0.045], [0.18, 0.085, 0.115, 0.055], [0.38, 0.08, 0.12, 0.052], [0.6, 0.066, 0.07, 0.044], [0.85, 0.06, 0.05, 0.034], [1, 0.02, 0.012, 0.012]], eye: [0.28, 0.066, 0.028] },
    hind: { x: 0.19, hip: [0.84, -0.24], knee: [0.46, -0.16], ankle: [0.15, -0.22], r: [0.17, 0.105, 0.08, 0.09], foot: "pad" }, front: { x: 0.19, hip: [0.94, 0.4], knee: [0.5, 0.35], ankle: [0.15, 0.4], r: [0.14, 0.088, 0.072, 0.08], foot: "pad" },
    bend: [0.95, 0.75, -0.3], tail: 0.9, food: "plants", tall: 1,
  },
  dilophosaurus: {
    scale: 0.54, real: "7 meters",
    spine: [[-1.95, 1.1, 0.012, 0.012, 0.012, -3], [-1.5, 1.05, 0.045, 0.05, 0.05, -2.4], [-1.0, 1.01, 0.085, 0.1, 0.1, -1.6], [-0.5, 0.99, 0.14, 0.155, 0.165, -0.8], [-0.1, 1.0, 0.19, 0.2, 0.25, 0], [0.22, 1.04, 0.2, 0.2, 0.255, 0.45], [0.5, 1.12, 0.165, 0.17, 0.2, 1], [0.66, 1.27, 0.11, 0.115, 0.12, 1.7], [0.75, 1.45, 0.088, 0.094, 0.094, 2.5], [0.82, 1.6, 0.082, 0.086, 0.086, 3.3], [0.9, 1.66, 0.055, 0.055, 0.055, 4]],
    head: { at: [1.65, 0.83], pitch: 0.12, len: 0.58, rows: [[0, 0.07, 0.095, 0.06], [0.16, 0.094, 0.125, 0.07], [0.34, 0.082, 0.115, 0.06], [0.58, 0.058, 0.085, 0.046], [0.82, 0.046, 0.066, 0.038], [0.95, 0.034, 0.042, 0.026], [1, 0.012, 0.01, 0.01]], eye: [0.27, 0.082, 0.032], crests: 1, teeth: 8 },
    hind: { x: 0.15, hip: [0.95, -0.06], knee: [0.62, 0.17], ankle: [0.28, -0.13], r: [0.16, 0.082, 0.046, 0.044], foot: "claw", toe: 0.2 }, front: { x: 0.15, hip: [0.96, 0.5], knee: [0.76, 0.44], ankle: [0.68, 0.62], r: [0.052, 0.036, 0.026, 0.022], foot: "hand", toe: 0.1 },
    bend: [0.75, 0.4, -0.2], lean: 0.34, tail: 1, food: "meat",
  },
  therizinosaurus: {
    scale: 0.6, real: "10 meters",
    spine: [[-1.15, 0.92, 0.02, 0.02, 0.02, -3], [-0.85, 0.94, 0.07, 0.08, 0.08, -2.3], [-0.55, 0.97, 0.15, 0.17, 0.18, -1.3], [-0.22, 1.02, 0.25, 0.26, 0.36, 0], [0.08, 1.12, 0.3, 0.29, 0.44, 0.45], [0.34, 1.28, 0.25, 0.24, 0.34, 1], [0.48, 1.48, 0.15, 0.155, 0.17, 1.6], [0.56, 1.74, 0.09, 0.095, 0.095, 2.3], [0.62, 1.98, 0.072, 0.076, 0.076, 3], [0.69, 2.12, 0.066, 0.07, 0.07, 3.6], [0.76, 2.17, 0.045, 0.045, 0.045, 4]],
    head: { at: [2.15, 0.7], pitch: 0.2, len: 0.4, rows: [[0, 0.055, 0.07, 0.04], [0.18, 0.074, 0.09, 0.048], [0.4, 0.062, 0.076, 0.04], [0.66, 0.042, 0.05, 0.028], [0.88, 0.032, 0.034, 0.02], [1, 0.012, 0.01, 0.01]], beak: 0.72, eye: [0.28, 0.06, 0.028] },
    hind: { x: 0.18, hip: [0.92, -0.14], knee: [0.56, 0.1], ankle: [0.22, -0.12], r: [0.2, 0.1, 0.06, 0.062], foot: "claw", toe: 0.2 }, front: { x: 0.2, hip: [1.16, 0.38], knee: [0.86, 0.34], ankle: [0.72, 0.58], r: [0.075, 0.05, 0.036, 0.03], foot: "hand", toe: 0.34, long: 1 },
    bend: [0.95, 0.7, -0.2], plumes: { arm: 1.1, tail: 0.9, head: 0.5 }, fuzz: 1, shaggy: 1, tail: 0.8, food: "plants",
  },
};
export const DINO_KINDS = Object.keys(SHAPES), shapeOf = (k) => SHAPES[k];

// ================================================================
//  SEWING THE SKIN
// ================================================================
const spl = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const refine = (R, sub, keep = []) => { const out = []; for (let i = 0; i < R.length - 1; i++) for (let s = 0; s < sub; s++) { const t = s / sub, a = R[Math.max(0, i - 1)], b = R[i], c = R[i + 1], d = R[Math.min(R.length - 1, i + 2)]; out.push(b.map((_, k) => (keep.includes(k) ? Math.max(0.003, spl(a[k], b[k], c[k], d[k], t)) : spl(a[k], b[k], c[k], d[k], t)))); } out.push(R[R.length - 1].slice()); return out; };
// The Blender sculptures (see tools/sculpt.py). If one is missing, the tubes below are used instead.
const sculpts = {};
export async function loadSculpts(small) {
  try {
    const [list, buf] = await Promise.all([fetch("tex/dinos.json").then((r) => r.json()), fetch("tex/dinos.bin").then((r) => r.arrayBuffer())]), L = new THREE.TextureLoader();
    await Promise.all(Object.entries(list).map(async ([kind, e]) => { let t; try { t = await squeezed("dino-" + kind, { srgb: false, repeat: false, aniso: 4, skip: small ? 1 : 0 }); } catch (e) { t = await L.loadAsync(`tex/dino-${kind}.webp`); }      // (the squeezed picture, or the normal one)
      if (!t.isCompressedTexture) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; if (small) { const c = document.createElement("canvas"); c.width = c.height = t.image.width / 2; c.getContext("2d").drawImage(t.image, 0, 0, c.width, c.width); t.image = c; } t.needsUpdate = true; } const S = { map: t }; for (const k in e) { const [type, at, n] = e[k], A = { f: Float32Array, h: Int16Array, b: Int8Array, B: Uint8Array, H: Uint16Array }[type]; S[k] = new A(buf, at, n); } sculpts[kind] = S; }));
  } catch (e) { console.warn("no sculptures, so using the simple ones", e); }
}
class Skin {
  constructor() { this.p = []; this.t = []; this.bi = []; this.bw = []; this.ix = []; this.seams = []; }
  get size() { return this.p.length / 3; }
  v(x, y, z, tag, b) { if (this.skip) return; this.p.push(x, y, z); this.t.push(tag[0], tag[1], tag[2], tag[3]); this.bi.push(b[0], b[1], 0, 0); this.bw.push(1 - b[2], b[2], 0, 0); }
  // rings: {c: center, w: half width, u: up, d: down}. tag(ring, angle, 0-1 along) says what the skin is, bone(ring) which bones move it
  loft(rings, sides, tag, bone, o = {}) {
    const st = this.size, n = rings.length, tan = V3(), up = V3(), sq = o.square || 1;
    rings.forEach((r, i) => {
      tan.copy(rings[Math.min(n - 1, i + 1)].c).sub(rings[Math.max(0, i - 1)].c).normalize(); if (o.up) up.copy(o.up).addScaledVector(tan, -o.up.dot(tan)); else up.set(0, tan.z, -tan.y); up.normalize(); const side = o.side;
      for (let s = 0; s <= sides; s++) { const a = (s / sides) * TAU, sn = Math.sin(a), cs = Math.cos(a), X = Math.sign(sn) * Math.abs(sn) ** sq * r.w, Y = Math.sign(cs) * Math.abs(cs) ** sq * (cs > 0 ? r.u : r.d), k = o.bump ? 1 + o.bump(r, a, i / (n - 1)) : 1; this.v(r.c.x + ((side ? side.x : 1) * X + up.x * Y) * k, r.c.y + ((side ? side.y : 0) * X + up.y * Y) * k, r.c.z + ((side ? side.z : 0) * X + up.z * Y) * k, tag(r, a, i / (n - 1)), bone(r)); }
    });
    if (this.skip) return; for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) { const a = st + i * (sides + 1) + s, b = a + sides + 1; this.ix.push(a, b, a + 1, a + 1, b, b + 1); } this.seams.push([st, n, sides]);
    for (const [i, j] of [[n - 1, n - 2], [0, 1]]) { const q = rings[i]; if (q.w < 0.002) continue; const t = q.c.clone().sub(rings[j].c).normalize().multiplyScalar(Math.min(q.w, q.u) * (i ? 0.5 : 0.3)).add(q.c), m = this.size, e = st + i * (sides + 1); this.v(t.x, t.y, t.z, tag(q, 0, i ? 1 : 0), bone(q)); for (let s = 0; s < sides; s++) i ? this.ix.push(e + s, m, e + s + 1) : this.ix.push(e + s + 1, m, e + s); }
  }
  // A horn, plate, feather or toe: a shape that follows some points
  strand(pts, w, d, tag, bone, sides = 6, side = null) {
    const c = new THREE.CatmullRomCurve3(pts), N = Math.max(3, (pts.length - 1) * 2), R = [], at = (L, t) => { const q = t * (L.length - 1), a = Math.floor(q); return lerp(L[a], L[Math.min(L.length - 1, a + 1)], q - a); }; for (let i = 0; i <= N; i++) { const t = i / N; R.push({ c: c.getPoint(t), w: at(w, t), u: at(d, t), d: at(d, t), t }); }
    const T = pts[pts.length - 1].clone().sub(pts[0]).normalize(), S = side || V3(1, 0, 0).addScaledVector(T, -T.x).normalize(), U = V3().crossVectors(T, S).normalize(); this.loft(R, sides, tag, typeof bone === "function" ? bone : () => bone, { side: S, up: U });
  }
  ball(c, rx, ry, rz, tag, bone, sides = 12, rows = 8, half = 1) { const st = this.size; for (let i = 0; i <= rows; i++) for (let s = 0; s <= sides; s++) { const a = (i / rows) * PI * half, b = (s / sides) * TAU, x = Math.sin(a) * Math.cos(b), y = Math.cos(a), z = Math.sin(a) * Math.sin(b); this.v(c.x + x * rx, c.y + y * ry, c.z + z * rz, tag(x, y, z), bone); } if (this.skip) return; for (let i = 0; i < rows; i++) for (let s = 0; s < sides; s++) { const a = st + i * (sides + 1) + s, b = a + sides + 1; this.ix.push(a, a + 1, b, a + 1, b + 1, b); } }
  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("aTag", new THREE.Float32BufferAttribute(this.t, 4)); g.setAttribute("skinIndex", new THREE.Uint8BufferAttribute(this.bi, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(this.bw, 4)); g.setIndex(this.ix); g.computeVertexNormals();
    const N = g.attributes.normal; for (const [st, n, sides] of this.seams) for (let i = 0; i < n; i++) { const a = st + i * (sides + 1), b = a + sides, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
    const n0 = this.size; g.setAttribute("aSkin", new THREE.BufferAttribute(new Float32Array(n0 * 4), 4)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n0 * 2), 2)); if (this.art) this.art(g); return g;
  }
  // Glue the sculpture from Blender onto the eyes, teeth, horns and claws
  addArt(A, far, baby, bulk) {
    this.art = (g) => {
      const q = far ? "f" : "", P = baby ? A[q + "kid"] : A[q + "p"], N = baby ? A[q + "kidn"] : A[q + "n"], ix = A[q + "ix"], n = P.length / 3, m = this.size, G = (name, src, size, scale, out) => { const a = new out((m + n) * size), old = g.attributes[name]; if (old) a.set(old.array); for (let i = 0; i < n * size; i++) a[m * size + i] = src[i] * scale; g.setAttribute(name, new THREE.BufferAttribute(a, size)); return a; }, hs = A[q + "skin"];
      const p = G("position", P, 3, 1 / 8000, Float32Array); for (let i = 0; i < n; i++) p[(m + i) * 3] *= lerp(bulk, 1, hs[i * 4 + 2] / 255); G("normal", N, 3, 1 / 127, Float32Array); G("aTag", A[q + "tag"], 4, 1 / 2000, Float32Array); G("aSkin", hs, 4, 1 / 255, Float32Array); G("uv", far ? new Uint16Array(n * 2) : A.uv, 2, 1 / 65535, Float32Array); G("skinIndex", A[q + "bi"], 4, 1, Uint8Array); G("skinWeight", A[q + "bw"], 4, 1 / 255, Float32Array);
      const I = this.ix.slice(); for (let i = 0; i < ix.length; i++) I.push(ix[i] + m); g.setIndex(I);
    };
  }
}
// Which two bones move the skin at a spot along the back? (-3 is the tip of the tail, 4 is the head)
const SPINE_BONES = [B.t3, B.t2, B.t1, B.root, B.chest, B.n1, B.n2, B.head];
const spineBone = (s) => { const q = clamp(s + 3, 0, 7), i = Math.min(6, Math.floor(q)); return [SPINE_BONES[i], SPINE_BONES[i + 1], q - i]; };

const shapeCache = new Map();
/* L (the look) can change the shape: crest (0.3-1.8: how big its horns, plates, sail or crest are), fluff, bulk
   opt: { baby, far, ride (leave room for a rider) } */
export function buildShape(kind, L, opt = {}) {
  const key = [kind, opt.baby ? 1 : 0, opt.far ? 1 : 0, opt.ride ? 1 : 0, (L.crest || 1).toFixed(1), (L.bulk || 1).toFixed(1), L.fluff ? 1 : 0].join(); if (shapeCache.has(key)) return shapeCache.get(key);
  const S0 = SHAPES[kind], baby = !!opt.baby, far = !!opt.far, k = new Skin(), crest = (L.crest || 1) * (baby ? 0.32 : 1), bulk = (L.bulk || 1) * (baby ? 1.06 : 1), SUB = far ? 1 : 3, SD = far ? 12 : 24, R = seeded(kind.length * 31 + 7);
  // Babies: big heads, big eyes, short tails and short necks
  const hipZ = S0.hind.hip[1], neck0 = S0.spine.find((r) => r[5] >= 1), zB = (z) => hipZ + (z - hipZ) * (baby ? (z < hipZ ? 0.72 : 0.84) : 1), yB = (y) => (baby && y > neck0[1] ? neck0[1] + (y - neck0[1]) * (S0.tall ? 0.5 : 0.72) : y);
  const spine = refine(S0.spine, SUB, [2, 3, 4]).map((r) => ({ c: V3(0, yB(r[1]), zB(r[0])), w: r[2] * bulk, u: r[3], d: r[4], s: r[5] })), N = spine.length;
  const along = (s) => { let i = 1; while (i < N - 1 && spine[i].s < s) i++; const a = spine[i - 1], b = spine[i], t = clamp((s - a.s) / (b.s - a.s || 1)), T = b.c.clone().sub(a.c).normalize(), U = V3(0, T.z, -T.y); return { c: a.c.clone().lerp(b.c, t), w: lerp(a.w, b.w, t), u: lerp(a.u, b.u, t), d: lerp(a.d, b.d, t), T, U }; };
  const zA = spine[0].c.z, zL = spine[N - 1].c.z - zA || 1, dors = (a) => Math.cos(a), art = opt.raw ? null : sculpts[kind]; if (art) { k.addArt(art, far, baby, bulk); k.skip = true; }      // (a sculpture replaces the back, head and legs)
  k.loft(spine, SD, (r, a) => [BODY, (r.c.z - zA) / zL, dors(a), r.s], (r) => spineBone(r.s), { square: 0.96, bump: S0.armor ? (r, a) => 0 : null });
  // ---------- The head: a skull on top, a jaw underneath ----------
  const H = S0.head, hk = baby ? 1.5 : 1, at = V3(0, yB(H.at[0]), zB(H.at[1])), cp = Math.cos(H.pitch), sp = Math.sin(H.pitch), len = H.len * hk * (baby ? 0.82 : 1), hp = (x, y, z) => V3(x, at.y + y * cp - z * sp, at.z + y * sp + z * cp), smile = (t) => 0.05 * (1 - t) * (1 - t) * H.len * hk, rows = refine(H.rows, far ? 1 : 3, [1, 2, 3]);
  const up = V3(0, cp, sp), hb = [B.head, B.head, 0], jb = [B.jaw, B.jaw, 0], isBeak = (t) => H.beak && t > H.beak;
  k.loft(rows.map(([t, w, h]) => ({ c: hp(0, smile(t), t * len), w: w * hk, u: h * hk, d: 0.012 * hk, t })), far ? 10 : 20, (r, a) => [Math.cos(a) < -0.35 ? MOUTH : isBeak(r.t) ? HORN : HEAD, r.t, dors(a), 0.4], () => hb, { up, side: V3(1, 0, 0), square: 0.9 });
  const jr = rows.filter((r) => r[0] < 0.985); k.loft(jr.map(([t, w, , d]) => ({ c: hp(0, smile(t) - 0.008 * hk, t * len * 0.985), w: w * hk * (0.93 - t * 0.05), u: 0.006 * hk, d: d * hk, t })), far ? 8 : 18, (r, a) => [Math.cos(a) > 0.35 ? MOUTH : isBeak(r.t) ? HORN : HEAD, r.t, dors(a) * 0.5 - 0.4, 0.2], () => jb, { up, side: V3(1, 0, 0), square: 0.9 });
  k.skip = false; if (!far) k.strand([hp(0, 0.002, len * 0.12), hp(0, 0.01 * hk, len * 0.4), hp(0, 0.004, len * 0.68)], [0.03 * hk, H.rows[3][1] * 0.6 * hk, 0.016 * hk], [0.006, 0.012, 0.005], () => [MOUTH, 1, 0, 1], jb, 8, V3(1, 0, 0));      // tongue
  const hw = (t) => { let i = 1; while (i < H.rows.length - 1 && H.rows[i][0] < t) i++; const a = H.rows[i - 1], b = H.rows[i], f = clamp((t - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], f) * hk, lerp(a[2], b[2], f) * hk]; };
  // eyes: big, shiny and friendly.  tag: [EYE, side to side, up and down, in or out]
  const [et, eh, er0] = H.eye, er = er0 * hk * (baby ? 1.28 : 1.12), [ew, et2] = hw(et), ex = ew * Math.sqrt(Math.max(0.15, 1 - (eh * hk / (et2 + 0.001)) ** 2)) * 0.9, eye = hp(ex, smile(et) + eh * hk, et * len);
  for (const g of [1, -1]) { const c = V3(g * eye.x, eye.y, eye.z), out = V3(g * 0.9, 0.12, 0.42).normalize(), r1 = V3(0, 1, 0).cross(out).normalize(), u1 = out.clone().cross(r1); k.ball(c, er, er, er, (x, y, z) => { const n = V3(x, y, z); return [EYE, n.dot(r1), n.dot(u1), n.dot(out)]; }, hb, far ? 8 : 16, far ? 6 : 12); if (!far) k.ball(c, er * 1.1, er * 1.1, er * 1.1, (x, y) => [LID, et, y, 0], [B.lid, B.lid, 0], 14, 10); }
  // nostrils
  if (!far) for (const g of [1, -1]) { const t = H.beak ? Math.min(0.86, H.beak + 0.02) : 0.9, [w, h] = hw(t); k.ball(hp(g * w * 0.62, smile(t) + h * 0.66, t * len), 0.011 * hk, 0.008 * hk, 0.013 * hk, () => [MOUTH, 0, 0, -1], hb, 7, 5); }
  if (H.teeth && !far && !baby) for (const g of [1, -1]) for (let i = 0; i < H.teeth; i++) { const t = lerp(0.42, 0.95, i / (H.teeth - 1)), [w] = hw(t), l = 0.032 * H.len / 0.6 * (0.8 + (i % 3) * 0.16); k.strand([hp(g * w * 0.93, smile(t) + 0.004, t * len), hp(g * w * 0.93, smile(t) - l * 0.6, t * len), hp(g * w * 0.9, smile(t) - l, t * len - 0.004)], [0.009, 0.007, 0.002], [0.009, 0.007, 0.002], () => [TOOTH, 0, 0, 0], hb, 5); }
  // ---------- Legs and arms ----------
  k.skip = !!art;
  const J = [], joint = (i, x, y, z) => { J[i] = [x, y, z]; }, chest = along(1).c, n1 = along(1.75).c, n2 = along(2.85).c, legs = {};
  joint(B.root, 0, S0.hind.hip[0], hipZ); joint(B.chest, 0, chest.y - 0.05, along(0.55).c.z); joint(B.n1, 0, n1.y, n1.z); joint(B.n2, 0, n2.y, n2.z); joint(B.head, 0, at.y + 0.04 * hk, at.z + 0.02); { const q = hp(0, smile(0.06) + 0.01, 0.06 * len); joint(B.jaw, 0, q.y, q.z); } for (const [b, s] of [[B.t1, -0.35], [B.t2, -1.5], [B.t3, -2.4]]) { const c = along(s).c; joint(b, 0, c.y, c.z); } joint(B.lid, 0, eye.y, eye.z);
  for (const [G, arm, bl, br] of [[S0.hind, 0, B.HL, B.HR], [S0.front, 1, B.FL, B.FR]]) for (const g of [1, -1]) {
    const b = g > 0 ? bl : br, hand = G.foot === "hand", fx = arm ? zB(G.hip[1]) - G.hip[1] : 0, x = G.x * bulk * g, P = [G.hip, G.knee, G.ankle].map(([y, z]) => [y, z + fx]), [hip, knee, ank] = P, lk = baby && hand ? 0.85 : 1; joint(b, x, ...hip); joint(b + 1, x, ...knee); joint(b + 2, x, ...ank); legs[b] = { hip, knee, ank, hand };
    const [r0, r1, r2, r3] = G.r.map((r) => r * (baby ? 1.15 : 1)), par = arm ? B.chest : B.root, foot = hand ? [ank[0] - 0.01, ank[1] + 0.05] : [Math.max(0.03, r3 * 0.35), ank[1] + (G.foot === "pad" ? 0.02 : 0.07)], mid = (a, c, t) => [lerp(a[0], c[0], t), lerp(a[1], c[1], t)], inn = arm ? 0.72 : 0.62;
    // [y, z, half width, depth, x, which joint (0 hip, 1 knee, 2 ankle, 3 foot)]
    const row = [[hip[0] + r0 * 0.75, hip[1], r0 * 0.3, r0 * 0.35, inn, -0.4], [hip[0] + r0 * 0.3, hip[1], r0 * 0.68, r0 * 0.92, 0.86, -0.1], [...mid(hip, knee, 0.35), r0 * 0.66, r0 * 0.94, 1, 0.35], [...mid(hip, knee, 0.75), lerp(r0, r1, 0.75) * 0.82, lerp(r0, r1, 0.7), 1, 0.75], [...knee, r1 * 0.92, r1 * 1.02, 1, 1], [...mid(knee, ank, 0.4), lerp(r1, r2, 0.35) * 0.95, lerp(r1, r2, 0.25) * 1.06, 1, 1.4], [...ank, r2, r2 * 1.05, 1, 2], [...mid(ank, foot, 0.6), r3 * 0.92, r3 * 0.94, 1, 2.6], [...foot, r3, r3, 1, 3]];
    if (G.foot === "pad") row.push([0.012, foot[1] + 0.005, r3 * 1.06, r3 * 1.1, 1, 3.2], [0, foot[1] + 0.005, r3 * 0.9, r3 * 0.94, 1, 3.3]);
    const rr = refine(row, far ? 1 : 2, [2, 3]).map((q) => ({ c: V3(x * q[4], Math.max(0, q[0]), q[1]), w: q[2], u: q[3], d: q[3], j: q[5] })); k.loft(rr, far ? 8 : 14, (r, a) => [LEG, clamp((r.j + 0.4) / 3.4), Math.cos(a) * 0.4, arm], (r) => (r.j < 0.25 ? [par, b, smooth(-0.35, 0.25, r.j)] : r.j < 1.5 ? [b, b + 1, smooth(0.72, 1.28, r.j)] : [b + 1, b + 2, smooth(1.78, 2.22, r.j)]), { up: V3(0, 0, 1), side: V3(1, 0, 0) });
    // toes, fingers and claws
    const fb = [b + 2, b + 2, 0], claw = (p, dir, l, w, curl = 0.5) => { k.skip = false; k.strand([p, p.clone().addScaledVector(dir, l * 0.5).add(V3(0, l * 0.1, 0)), p.clone().addScaledVector(dir, l).add(V3(0, -l * curl, 0))], [w, w * 0.8, 0.002], [w, w * 0.85, 0.002], () => [HORN, 0, 0, 0], fb, far ? 4 : 6); k.skip = !!art; };
    if (G.foot === "claw" || G.foot === "hoof") for (const q of [-1, 0, 1]) { const a = q * 0.42 + g * 0.06, dir = V3(Math.sin(a), 0, Math.cos(a)), l = G.toe * (q ? 0.84 : 1) * (baby ? 0.95 : 1), p0 = V3(x, r3 * 0.6, foot[1]), w = r3 * (G.foot === "hoof" ? 0.66 : 0.52), tip = V3(x, w * 0.62, foot[1]).addScaledVector(dir, l); k.strand([p0, p0.clone().addScaledVector(dir, l * 0.5).setY(w * 0.95), tip], [w, w * 1.02, w * 0.72], [w * 0.9, w * 0.9, w * 0.6], () => [LEG, 1, 0.2, arm], fb, far ? 5 : 8); k.skip = false; G.foot === "hoof" ? k.ball(tip, w * 0.8, w * 0.62, w * 0.9, () => [HORN, 0, 0, 0], fb, 8, 6) : claw(tip, dir, l * 0.3, w * 0.42); }
    k.skip = false; if (G.foot === "pad" && !far) for (let q = -1; q < 2; q++) { const a = q * 0.62; k.ball(V3(x + Math.sin(a) * r3 * 0.96, 0.02, foot[1] + Math.cos(a) * r3 * 0.98), r3 * 0.24, r3 * 0.26, r3 * 0.2, () => [HORN, 0, 0, 0], fb, 8, 6); } k.skip = !!art;
    if (hand) for (let q = 0; q < (G.claws || 3); q++) { const a = (q - ((G.claws || 3) - 1) / 2) * 0.34, dir = V3(a * 0.6 * g, -0.45, 0.85).normalize(), l = G.toe * (q === 1 ? 1 : 0.84) * lk, p = V3(x + a * 0.035, ank[0], ank[1] + 0.01), w = r3 * 0.6, tip = p.clone().addScaledVector(dir, l * (G.long ? 0.42 : 0.62)); k.strand([p, p.clone().lerp(tip, 0.5), tip], [w, w * 0.9, w * 0.66], [w, w * 0.9, w * 0.66], () => [LEG, 1, 0.2, 1], fb, 5); claw(tip, dir, l * (G.long ? 0.95 : 0.42), w * (G.long ? 0.72 : 0.55), G.long ? 0.24 : 0.5); }
  }
  // ---------- Special parts ----------
  k.skip = false;
  const hornT = (c) => () => [HORN, 0, 0, c || 0], show = (r) => [SHOW, r.t, 0, 0], quad = (P, tag, bone) => { const s = k.size; P.forEach((p, i) => k.v(p.x, p.y, p.z, tag[i], bone[i])); k.ix.push(s, s + 1, s + 2, s, s + 2, s + 3); };
  if (S0.frill) {          // the big bony shield on a Triceratops. It's a bowl with a wavy edge.
    const F = S0.frill, RR = F.R * lerp(0.62, 1, clamp(crest)) * lerp(1, 1.12, clamp(crest - 1)) * (baby ? 0.92 : 1), nA = far ? 12 : 30, nR = far ? 2 : 6, pt = (ia, ir, back) => { const a = lerp(-2.05, 2.05, ia / nA), r = ir / nR, wave = 1 + (ir === nR ? 0.035 * Math.cos(ia * PI) : 0), rad = lerp(0.015, RR, r) * wave * lerp(1, 0.86, Math.abs(a) / 2.05); return hp(Math.sin(a) * rad * 1.02, 0.1 * hk + F.up * 0.3 + Math.cos(a) * rad * 0.9, 0.05 - r * r * 0.17 * RR / 0.5 - back * 0.022 + Math.abs(Math.sin(a)) * r * 0.02); };
    for (const back of [0, 1]) { const st = k.size; for (let ir = 0; ir <= nR; ir++) for (let ia = 0; ia <= nA; ia++) { const p = pt(ia, ir, ir === nR ? 0.5 : back), a = lerp(-2.05, 2.05, ia / nA); k.v(p.x, p.y, p.z, [SHOW, back ? 0.12 : ir / nR, a / 2.05, 1], hb); } for (let ir = 0; ir < nR; ir++) for (let ia = 0; ia < nA; ia++) { const a = st + ir * (nA + 1) + ia, b = a + nA + 1; back ? k.ix.push(a, b, a + 1, a + 1, b, b + 1) : k.ix.push(a, a + 1, b, a + 1, b + 1, b); } }
    if (!far) for (let i = 0; i < F.bumps; i++) { const ia = ((i + 0.5) / F.bumps) * nA, p = pt(ia, nR, 0.5), c = hp(0, 0.12 * hk + F.up * 0.5, -0.1), d = p.clone().sub(c).normalize(); k.strand([p.clone().addScaledVector(d, -0.02), p.clone().addScaledVector(d, 0.02), p.clone().addScaledVector(d, 0.05 * lerp(0.6, 1, crest))], [0.032, 0.026, 0.004], [0.016, 0.014, 0.003], hornT(), hb, 6); }
  }
  for (const [t, x, h, l0, r] of S0.horns || []) for (const g of x ? [1, -1] : [1]) { const l = l0 * crest * (baby ? 1 : 1), rr = r * hk * (baby ? 0.7 : 1), y = smile(t) + h * hk * 0.82, p = hp(g * x * hk, y, t * len); k.strand([p, hp(g * (x * hk + l * 0.14), y + l * 0.42, t * len + l * 0.26), hp(g * (x * hk + l * 0.2), y + l * 0.72, t * len + l * 0.68), hp(g * (x * hk + l * 0.15), y + l * 0.9, t * len + l)], [rr, rr * 0.8, rr * 0.48, 0.003], [rr, rr * 0.8, rr * 0.48, 0.003], (q) => [HORN, 0, 0, q.t], hb, far ? 6 : 10); }
  if (S0.plates) { const n = S0.plates * 2 + 1; for (let i = 0; i < n; i++) { const s = lerp(-2.0, 2.6, i / (n - 1)); if (opt.ride && s > 0.5 && s < 1.5) continue; const q = along(s), big = Math.sin(clamp((s + 2.5) / 5.4) * PI) ** 1.2, h = (0.1 + 0.44 * big) * crest * (baby ? 1.3 : 1), w = h * 0.5, g = i % 2 ? 1 : -1, p = q.c.clone().addScaledVector(q.U, q.u * 0.93).add(V3(g * 0.05, 0, 0)), o = q.U.clone().add(V3(g * 0.26, 0, 0)).normalize(); k.strand([p.clone().addScaledVector(o, -0.03), p.clone().addScaledVector(o, h * 0.28), p.clone().addScaledVector(o, h * 0.55), p.clone().addScaledVector(o, h * 0.8).addScaledVector(q.T, -0.02), p.clone().addScaledVector(o, h).addScaledVector(q.T, -h * 0.1)], [w * 0.5, w * 0.95, w, w * 0.55, 0.006], [0.02, 0.024, 0.02, 0.012, 0.003], show, spineBone(s), far ? 6 : 10, q.T.clone()); } }
  if (S0.tailSpikes) for (let i = 0; i < 2; i++) for (const g of [1, -1]) { const q = along(-2.35 - i * 0.35), l = 0.34 * lerp(0.5, 1, crest), p = q.c; k.strand([p, p.clone().add(V3(g * l * 0.5, l * 0.24, -l * 0.3)), p.clone().add(V3(g * l * 0.92, l * 0.36, -l * 0.62))], [0.034, 0.026, 0.003], [0.034, 0.026, 0.003], (r) => [HORN, 0, 0, r.t], spineBone(-2.35 - i * 0.35), far ? 5 : 8); }
  if (S0.sail) { const n = far ? 10 : 28, a0 = -1.2, a1 = 1.35, pts = []; for (let i = 0; i <= n; i++) { const t = i / n, s = lerp(a0, a1, t), q = along(s), h = S0.sail * crest * (baby ? 1.2 : 1) * Math.sin(Math.pow(t, 0.82) * PI) ** 0.62, b = q.c.clone().addScaledVector(q.U, q.u * 0.9); pts.push({ b, m: b.clone().addScaledVector(q.U, h * 0.55), e: b.clone().addScaledVector(q.U, h * (1 + (far ? 0 : 0.02 * Math.cos(i * PI)))).addScaledVector(q.T, -h * 0.06), s, t }); } for (const g of [1, -1]) { const st = k.size; for (const p of pts) { const bn = spineBone(p.s); k.v(g * 0.035, p.b.y, p.b.z, [SHOW, 0, p.t, 2], bn); k.v(g * 0.02, p.m.y, p.m.z, [SHOW, 0.55, p.t, 2], bn); k.v(g * 0.004, p.e.y, p.e.z, [SHOW, 1, p.t, 2], bn); } for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = st + i * 3 + j, b = a + 3; g > 0 ? k.ix.push(a, a + 1, b, a + 1, b + 1, b) : k.ix.push(a, b, a + 1, a + 1, b, b + 1); } } }
  if (S0.tube) { const l = 0.62 * crest, y = smile(0.3) + 0.11 * hk; k.strand([hp(0, y - 0.03, len * 0.42), hp(0, y + 0.06 * hk, len * 0.12), hp(0, y + 0.1 * hk + l * 0.2, -l * 0.34), hp(0, y + 0.1 * hk + l * 0.24, -l * 0.74), hp(0, y + 0.08 * hk + l * 0.18, -l * 1.02)], [0.035 * hk, 0.045 * hk, 0.045, 0.042, 0.03], [0.04 * hk, 0.055 * hk, 0.05, 0.046, 0.032], show, hb, far ? 7 : 12, V3(1, 0, 0)); }
  if (H.crests) for (const g of [1, -1]) { const n = far ? 6 : 14, st = k.size, hgt = 0.2 * crest * hk; for (let i = 0; i <= n; i++) { const t = i / n, tt = lerp(0.68, 0.06, t), [w, h] = hw(tt), yy = smile(tt) + h * 0.8, e = hgt * Math.sin(Math.pow(t, 1.25) * PI * 0.92) ** 0.7; for (const [sd, hh] of [[0.008, 0], [0.008, 0.6], [0, 1], [-0.008, 0.6], [-0.008, 0]]) { const p = hp(g * (w * 0.42 + hh * 0.035) + sd, yy + e * hh, tt * len - hh * e * 0.25); k.v(p.x, p.y, p.z, [SHOW, hh, t, 3], hb); } } for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = st + i * 5 + j, b = a + 5; k.ix.push(a, a + 1, b, a + 1, b + 1, b); } }
  if (H.comb) { const n = far ? 6 : 12, st = k.size, hgt = 0.15 * crest * hk; for (let i = 0; i <= n; i++) { const t = i / n, tt = lerp(0.78, 0.1, t), [w, h] = hw(tt), yy = smile(tt) + h * 0.86, e = hgt * Math.sin(t * PI * 0.95) ** 0.6; void w; for (const [sd, hh] of [[0.022, 0], [0.018, 0.6], [0, 1], [-0.018, 0.6], [-0.022, 0]]) { const p = hp(sd * hk, yy + e * hh, tt * len); k.v(p.x, p.y, p.z, [SHOW, hh, t, 3], hb); } } for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = st + i * 5 + j, b = a + 5; k.ix.push(a, a + 1, b, a + 1, b + 1, b); } }
  if (H.dome) { const c = hp(0, smile(0.24) + 0.105 * hk, len * 0.24), r = 0.118 * hk * lerp(0.75, 1.12, clamp(crest / 1.6)); k.ball(c, r * 0.98, r * 1.0, r * 1.3, (x, y) => [SHOW, 0.3 + y * 0.6, 0, 4], hb, far ? 10 : 20, far ? 6 : 14); if (!far) for (let i = 0; i < 15; i++) { const a = lerp(-2.5, 2.5, i / 14), p = hp(Math.sin(a) * r * 1.0, smile(0.2) + 0.085 * hk + Math.cos(a) * 0.012, len * 0.2 - Math.cos(a) * r * 1.22); k.ball(p, 0.018 * hk, 0.02 * hk, 0.018 * hk, hornT(), hb, 7, 5); } }
  if (H.corner) for (const g of [1, -1]) for (const [t, h, l] of [[0.08, 0.09, 0.15], [0.16, -0.02, 0.12]]) { const [w] = hw(t), p = hp(g * w * 0.82, smile(t) + h * hk, t * len); k.strand([p, hp(g * (w + l * 0.45 * crest), smile(t) + h * hk + l * 0.14, t * len - l * 0.3), hp(g * (w + l * 0.8 * crest), smile(t) + h * hk + l * 0.1, t * len - l * 0.75)], [0.05 * hk, 0.034 * hk, 0.004], [0.04 * hk, 0.028 * hk, 0.004], (q) => [HORN, 0, 0, q.t], hb, far ? 5 : 8); }
  if (H.brow && !far && !art && !opt.raw) for (const g of [1, -1]) { const [w, h] = hw(et); k.ball(hp(g * w * 0.72, smile(et) + h * 0.93, et * len + 0.01), 0.034 * hk, 0.022 * hk, 0.075 * hk, (x, y) => [HEAD, et, y, 0.8], hb, 10, 7); }
  if (H.ridge && !far) k.strand([hp(0, smile(0.3) + 0.09 * hk, len * 0.34), hp(0, smile(0.2) + 0.14 * hk, len * 0.22), hp(0, smile(0.1) + 0.11 * hk, len * 0.08)], [0.012, 0.014, 0.01], [0.02, 0.04 * crest + 0.01, 0.015], show, hb, 7, V3(1, 0, 0));
  if (S0.armor) { const rowsA = far ? 7 : 11; for (let i = 0; i < rowsA; i++) for (let j = -3; j <= 3; j++) { const s = lerp(-1.4, 1.5, i / (rowsA - 1)), q = along(s), a = j * 0.36 + (i % 2 ? 0.12 : -0.0), edge = Math.abs(j) === 3, r = (edge ? 0.055 : 0.05) * clamp(q.w / 0.4, 0.35, 1.1), p = q.c.clone().add(V3(Math.sin(a) * q.w * 0.98, 0, 0)).addScaledVector(q.U, Math.cos(a) * q.u * 0.97), o = V3(Math.sin(a) * 1.0, 0, 0).addScaledVector(q.U, Math.cos(a)).normalize(), h = r * (edge ? 2.1 : 1.05) * lerp(0.5, 1, crest); k.strand([p.clone().addScaledVector(o, -r * 0.5), p.clone().addScaledVector(o, h * 0.45), p.clone().addScaledVector(o, h).addScaledVector(q.T, -r * 0.3)], [r, r * 0.74, 0.006], [r * 1.25, r * 0.9, 0.006], () => [HORN, 0, 0, 0.35], spineBone(s), far ? 5 : 8); } }
  if (S0.club) { const c = spine[0].c, r = baby ? 0.07 : 0.125; for (const g of [1, -1]) k.ball(V3(g * r * 0.62, c.y, c.z - r * 0.3), r * 0.9, r * 0.66, r * 1.15, () => [HORN, 0, 0, 0.3], [B.t3, B.t3, 0], far ? 8 : 14, far ? 5 : 10); k.ball(V3(0, c.y, c.z - r * 1.1), r * 0.6, r * 0.5, r * 0.6, () => [HORN, 0, 0, 0.3], [B.t3, B.t3, 0], 10, 7); }
  // ---------- Feathers (yes, real ones had them!) ----------
  const PL = S0.plumes; if (PL) {
    const feather = (p, dir, side, l, w, bone, tint) => k.strand([p, p.clone().addScaledVector(dir, l * 0.35), p.clone().addScaledVector(dir, l * 0.75).add(V3(0, -l * 0.03, 0)), p.clone().addScaledVector(dir, l).add(V3(0, -l * 0.07, 0))], [w * 0.35, w, w * 0.9, 0.004], [0.006, 0.005, 0.004, 0.002], (r) => [PLUME, r.t, 0, tint], bone, far ? 4 : 5, side), fl = baby ? 0.4 : 1;
    if (PL.tail) { const n = far ? 5 : 11; for (let i = 0; i < n; i++) { const s = lerp(-2.0, -2.98, i / (n - 1)), q = along(s); for (const g of i === n - 1 ? [0] : [1, -1]) { const a = g * lerp(0.95, 0.32, i / (n - 1)); feather(q.c.clone(), V3(Math.sin(a), 0.03, -Math.cos(a)), V3(Math.cos(a), 0, Math.sin(a)), 0.34 * PL.tail * fl, 0.05 * PL.tail, spineBone(s), 1); } } }
    if (PL.arm) for (const g of [1, -1]) { const b = g > 0 ? B.FL : B.FR, [x, ky, kz] = J[b + 1], [, ay, az] = J[b + 2], n = far ? 4 : 9; for (let i = 0; i < n; i++) { const t = i / (n - 1), p = V3(x, lerp(ky, ay, t), lerp(kz, az, t)), d = V3(g * 0.42, lerp(-0.55, -0.12, t), lerp(-0.72, -0.35, t) + t * 0.3).normalize(); feather(p, d, V3(0.1, -0.5, 0.85), lerp(0.2, 0.34, t) * PL.arm * fl, 0.036 * PL.arm, [b + 1, b + 1, 0], 1); } }
    if (PL.head) { const n = far ? 6 : 20; for (let i = 0; i < n; i++) { const s = lerp(3.95, 2.2, i / (n - 1)), q = along(s), tp = i < 3, p = tp ? hp(0, smile(0.15) + hw(0.15)[1] * 0.9, len * (0.2 - i * 0.09)) : q.c.clone().addScaledVector(q.U, q.u * 0.85), d = (tp ? up : q.U).clone().multiplyScalar(tp ? 0.5 : 0.42).add(tp ? V3(0, 0.1, -0.8) : q.T.clone().multiplyScalar(-0.9)).normalize(); feather(p, d, V3(0.25, d.z, -d.y), (tp ? 0.2 : 0.15) * PL.head * crest ** 0.5 * (baby ? 1.2 : 1), tp ? 0.024 : 0.034, tp ? hb : spineBone(s), 2); } }
    if (S0.shaggy && !far) for (let i = 0; i < 260; i++) { const s = R(-1.6, 1.9), q = along(s), a = R(-2.3, 2.3), p = q.c.clone().add(V3(Math.sin(a) * q.w * 0.97, 0, 0)).addScaledVector(q.U, Math.cos(a) * (Math.cos(a) > 0 ? q.u : q.d) * 0.97), o = V3(Math.sin(a), 0, 0).addScaledVector(q.U, Math.cos(a)), l = R(0.1, 0.17) * (baby ? 0.6 : 1); k.strand([p.clone().addScaledVector(o, -0.02), p.clone().addScaledVector(o, 0.03).addScaledVector(q.T, -l * 0.4), p.clone().addScaledVector(o, 0.028).addScaledVector(q.T, -l).add(V3(0, -l * 0.3, 0))], [0.024, 0.032, 0.004], [0.006, 0.006, 0.002], (r) => [PLUME, r.t * 0.6, Math.cos(a), 0], spineBone(s), 4, V3(Math.cos(a), -Math.sin(a) * 0.9, 0).normalize()); }
  }
  void quad;
  const geo = k.geometry(); geo.computeBoundingBox(); const bb = geo.boundingBox; geo.boundingSphere = new THREE.Sphere(V3(0, bb.max.y * 0.5, 0), Math.max(bb.max.y, -bb.min.z, bb.max.z) * 1.2);
  const S = { kind, spec: { sp: kind, scale: S0.scale * 0.5 * (baby ? 0.52 : 1), head: [smile(0.2) * cp + at.y, at.z + len * 0.2, 0, hw(0.2)[1]] }, joints: J, legs, top: bb.max.y, headTop: at.y + hw(0.2)[1], len: bb.max.z - bb.min.z, S0, geo, eye, lidR: er, tip: hp(0, 0, len), baby, headLen: len, biped: S0.front.foot === "hand", girth: along(0.4).w, back: along(0.4).c.y + along(0.4).u };
  shapeCache.set(key, S); return S;
}

// ================================================================
//  PAINTING THE HIDE
// ================================================================
/* A look is a little list of paint colors:
     base, belly, mark (stripes and spots), show (horns' frill, plates, sail, crest), eye, horn
     stripes, spots, patches, saddle, mask, socks (each 0 to 1: how much of that pattern)
     fuzz (0 scales ... 1 feathers), shine (0-1 rainbow shimmer), size, crest, bulk */
// A little block of "cloudiness" (red) and "lizard scales" (green) that every dinosaur shares
const noiseTex = (() => { let t; return () => {
  if (t) return t; const N = 64, d = new Uint8Array(N * N * N * 2), R = seeded(99), g = new Float32Array(16 ** 3).map(() => R()), at = (x, y, z) => g[(x & 15) + (y & 15) * 16 + (z & 15) * 256], C = 8, pts = new Float32Array(C ** 3 * 3).map(() => 0.16 + R() * 0.68);
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    let s = 0, a = 0.6; for (let o = 0; o < 2; o++) { const f = (o ? 16 : 8) / N, X = x * f, Y = y * f, Z = z * f, xi = Math.floor(X), yi = Math.floor(Y), zi = Math.floor(Z), u = smooth(0, 1, X - xi), v = smooth(0, 1, Y - yi), w = smooth(0, 1, Z - zi), M = o ? 15 : 7, q = (p, r, c) => at(p & M, r & M, c & M); s += a * lerp(lerp(lerp(q(xi, yi, zi), q(xi + 1, yi, zi), u), lerp(q(xi, yi + 1, zi), q(xi + 1, yi + 1, zi), u), v), lerp(lerp(q(xi, yi, zi + 1), q(xi + 1, yi, zi + 1), u), lerp(q(xi, yi + 1, zi + 1), q(xi + 1, yi + 1, zi + 1), u), v), w); a = 0.4; }
    const X = (x / N) * C, Y = (y / N) * C, Z = (z / N) * C, xi = Math.floor(X), yi = Math.floor(Y), zi = Math.floor(Z); let d1 = 9, d2 = 9; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const j = (((xi + e) & 7) + ((yi + b) & 7) * C + ((zi + c) & 7) * C * C) * 3, q = (xi + e + pts[j] - X) ** 2 + (yi + b + pts[j + 1] - Y) ** 2 + (zi + c + pts[j + 2] - Z) ** 2; if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q; }
    d[i * 2] = s * 255; d[i * 2 + 1] = clamp((Math.sqrt(d2) - Math.sqrt(d1)) * 1.5) * 255;
  }
  t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RGFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }; })();
let blank1; const blank = () => { if (!blank1) { blank1 = new THREE.DataTexture(new Uint8Array([128, 128, 220, 255]), 1, 1); blank1.needsUpdate = true; } return blank1; };
export function hide(L, opt = {}) {
  const C = (c) => new THREE.Color(c), S0 = SHAPES[L.kind], baby = opt.baby, b0 = C(L.base || "#6a8a4a"), pale = C("#fff4dc"); if (baby) b0.lerp(pale, 0.16);
  const fuzz = L.fuzz !== undefined ? L.fuzz : S0.fuzz || 0, U = { uSunColor: shared.uSunColor, uSunGlow: shared.uSunGlow, uN: { value: noiseTex() }, uBase: { value: b0 }, uBelly: { value: C(L.belly || "#e8dcb8") }, uMark: { value: C(L.mark || L.base || "#3a4a2a") }, uShow: { value: C(L.show || L.mark || "#c86a3a") }, uHorn: { value: C(L.horn || "#d8cba6") }, uEye: { value: C(L.eye || "#e8a020") }, uP1: { value: new THREE.Vector4(L.stripes || 0, L.spots || 0, L.patches || 0, L.saddle || 0) }, uP2: { value: new THREE.Vector4(L.mask || 0, L.socks || 0, L.shine || 0, fuzz) }, uWet: { value: 0 }, uGlow: { value: L.glow || 0 }, uNight: shared.uNight, uSeed: { value: (L.seed || 0.37) * 7.1 }, uBeak: { value: S0.head.beak || 9 }, uArt: { value: sculpts[L.kind] ? sculpts[L.kind].map : blank() } };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }); m.userData = { uWet: U.uWet }; m.customProgramCacheKey = () => "dino";
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aTag, aSkin; varying vec4 vTag, vS; varying vec2 vArt; flat varying float vPart; varying vec3 vRest, vRN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTag = aTag; vS = aSkin; vArt = uv; vPart = aTag.x; vRest = position; vRN = normal;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", /* glsl */`#include <common>
      varying vec4 vTag, vS; varying vec2 vArt; uniform sampler2D uArt; uniform float uBeak; vec3 gArt; flat varying float vPart; varying vec3 vRest, vRN; uniform vec3 uSunColor; uniform float uSunGlow, uWet, uSeed, uGlow, uNight; uniform mediump sampler3D uN; uniform vec3 uBase, uBelly, uMark, uShow, uHorn, uEye; uniform vec4 uP1, uP2; float gBump, gRough;
      float nz(vec3 p) { return texture(uN, p).r; }`).replace("#include <color_fragment>", /* glsl */`
      float part = floor(vPart + 0.5), beak = 0.0; if (vS.w > 0.5) { if (part > 3.5 && part < 4.5 || part > 5.5 && vTag.y > 0.9) part = 2.0; if (part > 1.5 && part < 2.5) beak = smoothstep(-0.012, 0.012, vTag.y - uBeak + (nz(vRest * 0.8) - 0.5) * 0.04); } vec3 p = vRest, c = uBase; gBump = 0.0; gRough = 0.68;
      float big = nz(p * 0.21 + uSeed), mid = nz(p * 0.8 + uSeed * 1.7), edge = mid - 0.5, upn = normalize(vRN).y, px = fwidth(p.x) + fwidth(p.y) + fwidth(p.z);
      bool skin = part < 2.5 || part > 6.5 && part < 7.5; bool art = vS.w > 0.5, mapped = vS.w > 0.9; gArt = mapped ? texture2D(uArt, vArt).xyz : vec3(0.5, 0.5, 0.86); float legk = art ? vS.y : part > 0.5 && part < 1.5 ? vTag.y : 0.0, legw = art ? smoothstep(0.25, 0.75, vS.x) : part > 0.5 && part < 1.5 ? 1.0 : 0.0, hdw = art ? smoothstep(0.3, 0.8, vS.z) : part > 1.5 ? 1.0 : 0.0;
      if (skin) {
        c *= 0.86 + 0.28 * mid;
        float mk = 0.0, top = smoothstep(-0.35, 0.25, upn + edge * 0.5);
        if (uP1.w > 0.0) mk = max(mk, uP1.w * smoothstep(0.25, 0.62, upn + edge * 0.7) * (1.0 - legw));           // a dark back
        if (uP1.x > 0.0) { float more = edge * 7.0 + abs(p.x) * 3.0, w = mix(sin(p.z * 21.0 + more), sin(p.y * 30.0 + more), legw); mk = max(mk, uP1.x * smoothstep(0.25, 0.5, w + (big - 0.5) * 0.9) * top); }
        if (uP1.y > 0.0) { float s1 = texture(uN, p * 0.62 + uSeed).g, s2 = texture(uN, p * 1.13 + uSeed * 0.3).g; mk = max(mk, uP1.y * max(smoothstep(0.42, 0.56, s1), 0.8 * smoothstep(0.62, 0.74, s2)) * top); }
        if (uP1.z > 0.0) mk = max(mk, smoothstep(0.66 - uP1.z * 0.3, 0.69 - uP1.z * 0.3, big + edge * 0.16));
        if (uP2.x > 0.0 && hdw > 0.5) mk = max(mk, uP2.x * smoothstep(0.52, 0.4, abs(vTag.y - 0.3) * 2.2 + abs(vTag.z + 0.05) * 0.6));     // a mask around the eyes
        if (uP2.y > 0.0 && legk > 0.0) mk = max(mk, uP2.y * smoothstep(0.52, 0.72, legk + edge * 0.3));
        c = mix(c, uMark, mk);
        float low = mix(smoothstep(-0.1, -0.72, upn + edge * 0.35) * (1.0 - legw), smoothstep(-0.25, -0.6, vTag.z + edge * 0.3) * 0.85, hdw); c = mix(c, uBelly * (0.92 + 0.16 * mid), low);
        if (part > 1.5 && part < 2.5 && vTag.w > 0.7 && !art) c *= 0.8; if (beak > 0.0) { c = mix(c, uHorn * (0.74 + 0.3 * mid) * (0.9 + 0.1 * vTag.y), beak); gRough = mix(gRough, 0.42, beak); }
      }
      else if (part < 3.5) {             // the show-off parts: frill, plates, sail, crest, dome
        float t = vTag.y; c = mix(uBase * 0.9, uShow, smoothstep(0.02, 0.5, t + edge * 0.5)); 
        if (vTag.w > 0.5 && vTag.w < 1.5) { float a = abs(vTag.z) * 3.0, sp = length(vec2((a - 1.25) * 0.95, (t - 0.66) * 3.4)); c = mix(c, uMark, smoothstep(0.62, 0.52, sp)); c = mix(c, uShow * 1.35 + 0.04, smoothstep(0.34, 0.26, sp)); c = mix(c, uMark, smoothstep(0.9, 0.97, t) * 0.6); }
        else if (vTag.w > 1.5 && vTag.w < 2.5) { float r = sin(vTag.z * 88.0); c *= 0.86 + 0.16 * r; gBump += r * 0.25; c = mix(c, uMark, smoothstep(0.35, 0.6, sin(vTag.z * 30.0 + edge * 3.0)) * smoothstep(0.25, 0.7, t) * 0.75); }
        else if (vTag.w > 2.5 && vTag.w < 3.5) c = mix(c, uMark, smoothstep(0.55, 0.9, t + edge * 0.3) * 0.5);
        else if (vTag.w < 0.5) c = mix(c, uMark, smoothstep(0.62, 0.98, t + edge * 0.35) * 0.6);
      }
      else if (part < 4.5) { c = uHorn * (0.8 + 0.3 * mid); if (vTag.w > 0.05) c = mix(uHorn * 0.62, uHorn * 1.06, smoothstep(0.0, 0.5, vTag.w)) * (0.93 + 0.07 * sin(vTag.w * 60.0)); if (vTag.w > 0.25 && vTag.w < 0.36) c = mix(uHorn, uBase, 0.45) * (0.75 + 0.4 * mid); gRough = 0.42; }
      else if (part < 5.5) {             // eyes: a dark pupil, a bright iris and a white twinkle
        vec2 q = vTag.yz; float r = length(q), front = step(0.0, vTag.w), a = atan(q.y, q.x); c = uEye * (0.6 + 0.65 * smoothstep(0.35, 0.72, r)) * (0.9 + 0.1 * sin(a * 24.0)); c = mix(c, vec3(0.012), smoothstep(0.47, 0.42, r)); c = mix(c, vec3(0.02, 0.016, 0.014), max(smoothstep(0.76, 0.86, r), 1.0 - front)); gRough = 0.07;
        c = mix(c, vec3(1.0), smoothstep(0.17, 0.13, length(q - vec2(0.24, 0.3))) * front);
      }
      else if (part < 6.5) { c = vTag.w < -0.5 ? vec3(0.03, 0.022, 0.02) : vTag.w > 0.9 ? vec3(0.72, 0.28, 0.27) : mix(vec3(0.5, 0.17, 0.17), vec3(0.2, 0.06, 0.06), smoothstep(0.5, 0.0, vTag.y)); gRough = 0.36; }
      else if (part < 8.5) { float t = vTag.y, bar = smoothstep(0.1, 0.5, sin(t * 21.0)); c = vTag.w < 0.5 ? uBase * (0.78 + 0.4 * mid) * (0.8 + 0.5 * t) : mix(uBase, uShow, smoothstep(0.1, 0.45, t)); if (vTag.w > 0.5 && vTag.w < 1.5) c = mix(c, uMark, bar * 0.75 * step(0.12, t)); if (vTag.w < 0.5) { c = mix(c, uMark, max(uP1.w * smoothstep(0.1, 0.7, vTag.z), uP1.x * smoothstep(0.1, 0.5, sin(p.z * 21.0 + edge * 7.0)))); } gRough = 0.8; }
      else { c = vec3(0.86, 0.82, 0.7); gRough = 0.3; }
      // up close: bumpy lizard scales, or soft down if this one wears feathers
      float scaly = (1.0 - uP2.w) * (skin ? 1.0 : part < 3.5 ? 0.6 : 0.0), downy = uP2.w * (skin && !(part > 0.5 && part < 1.5 && vTag.y > 0.55) ? 1.0 : 0.0); if (part > 0.5 && part < 1.5 && vTag.y > 0.55) scaly = 1.0; if (part > 2.5 && part < 3.5) scaly = 0.12; if (mapped) { downy *= 0.3; scaly *= 0.1; c *= mix(0.3, 1.1, smoothstep(0.1, 0.85, gArt.z)); }
      if (scaly > 0.0) { float fq = part > 1.5 ? 5.6 : mix(3.6, 4.4, legk), sc = texture(uN, p * fq).g, near = 1.0 - smoothstep(0.003, 0.014, px), sc2 = texture(uN, p * fq * 2.2 + 0.3).g, near2 = 1.0 - smoothstep(0.002, 0.01, px), e = smoothstep(0.02, 0.3, sc); c *= mix(1.0, 0.87 + 0.17 * e, near * scaly); c *= mix(1.0, 0.9 + 0.14 * sc2, near2 * scaly); gBump += (e * 0.5 * near + sc2 * 0.3 * near2) * scaly; gRough = mix(gRough, 0.56, scaly * e * 0.6); }
      if (downy > 0.0) { float near = 1.0 - smoothstep(0.003, 0.018, px), h = nz(p * vec3(11.0, 9.0, 2.0)) * 0.6 + nz(p * vec3(26.0, 22.0, 4.4)) * 0.4; c *= mix(1.0, 0.68 + 0.64 * h, downy * near); gBump += h * (mapped ? 0.5 : 1.5) * near * downy; gRough = mix(gRough, 0.9, downy); }
      if (uP2.z > 0.0 && part < 8.5 && part != 5.0 && part != 6.0) { float nv = abs(dot(normalize(vNormal), normalize(vViewPosition))); vec3 ir = 0.5 + 0.5 * cos(6.2832 * (nv * 1.1 + vec3(0.0, 0.33, 0.67) + big)); c = mix(c, c * 0.5 + ir * 0.5 * (0.35 + dot(c, vec3(0.5))), uP2.z * 0.55); gRough *= 1.0 - 0.4 * uP2.z; }
      c *= 1.0 - 0.3 * uWet; gRough *= 1.0 - 0.5 * uWet; diffuseColor.rgb = c;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = gRough;")
      .replace("#include <normal_fragment_maps>", /* glsl */`
      vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 t0 = dFdx(vArt), t1 = dFdy(vArt); if (vS.w > 0.9) { vec2 a = (gArt.xy * 2.0 - 1.0) * vec2(1.25); vec3 c1 = cross(q1, normal), c0 = cross(normal, q0), T = c1 * t0.x + c0 * t1.x, Bi = c1 * t0.y + c0 * t1.y; float dd = max(dot(T, T), dot(Bi, Bi)); if (dd > 0.0) normal = normalize((T * a.x + Bi * a.y) * inversesqrt(dd) + normal * sqrt(max(0.05, 1.0 - dot(a, a)))); }      // muscles and scales, carved in Blender
      { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 gr = sign(dt) * (dFdx(gBump) * r1 + dFdy(gBump) * r2) * 0.0075; normal = normalize(abs(dt) * normal - gr); }`)
      .replace("#include <emissivemap_fragment>", "{ float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0); if (part != 5.0 && part != 6.0) totalEmissiveRadiance += diffuseColor.rgb * uSunColor * rim * (0.2 + 0.2 * uP2.w) * uSunGlow; if (part > 2.5 && part < 3.5) totalEmissiveRadiance += diffuseColor.rgb * uSunColor * 0.05 * uSunGlow; if (uGlow > 0.0 && part < 4.5) { float g = part > 2.5 && part < 3.5 ? 1.0 : smoothstep(0.35, 0.0, abs(texture(uN, vRest * 0.62 + uSeed).g - 0.5)); totalEmissiveRadiance += vec3(0.25, 0.85, 0.8) * uGlow * (0.06 + 0.75 * uNight) * (0.16 + g * 0.6); } }");
  };
  return m;
}

// ================================================================
//  PUTTING ONE TOGETHER
// ================================================================
// Turn a point (y, z) around another point. Bones bend exactly like this.
const turn = (p, j, a) => { const dy = p[0] - j[0], dz = p[1] - j[1], c = Math.cos(a), s = Math.sin(a); return [j[0] + dy * c - dz * s, j[1] + dz * c + dy * s]; };
const yz = (j) => [j[1], j[2]];
// How far must everything bend for the mouth to touch the ground (with the body sunk down by "sink")?
function reach(S, sink) { const J = S.joints, [a, b, c] = S.S0.bend, run = (k) => { let t = [S.tip.y, S.tip.z]; t = turn(t, yz(J[B.head]), c * k); t = turn(t, yz(J[B.n2]), b * k); t = turn(t, yz(J[B.n1]), a * k); if (S.biped) t = turn(t, yz(J[B.root]), (S.S0.lean || LEAN) * k); return t[0] - sink; }; let best = 0, low = 9; for (let k = 0; k < 3.4; k += 0.04) { const y = run(k); if (y < 0.03) return k; if (y < low) { low = y; best = k; } } return best; }
const LEAN = 0.24, kits = new Map(), mats = new Map();
export const lookKey = (L, opt) => JSON.stringify([opt.baby ? 1 : 0, opt.male ? 1 : 0, L]);
export { dinoKit as birdKit };
export function dinoKit(L, opt) {
  const key = [L.kind, opt.baby ? 1 : 0, opt.ride ? 1 : 0, (L.crest || 1).toFixed(1), (L.bulk || 1).toFixed(1)].join(); let kit = kits.get(key); if (kit) return kit;
  const S = buildShape(L.kind, L, opt), J = S.joints, H = S.S0.hind, sink = Math.min(J[0][1] - H.ankle[0] - 0.1, along0(S));
  kit = { S, near: S.geo, far: null, peck: reach(S, 0), peckSit: reach(S, sink), sink, stride: J[0][1] * (S.biped ? 0.42 : 0.3) }; kit.makeFar = () => kit.far || (kit.far = buildShape(L.kind, L, { ...opt, far: true }).geo); S.stride = kit.stride;
  // each leg: how long its two halves are and which way they point when standing
  kit.legs = Object.entries(S.legs).map(([b, l]) => { const a = [l.knee[0] - l.hip[0], l.knee[1] - l.hip[1]], c = [l.ank[0] - l.knee[0], l.ank[1] - l.knee[1]], D = [l.ank[0] - l.hip[0], l.ank[1] - l.hip[1]], f = (q) => Math.atan2(q[1], q[0]), w = (q) => Math.atan2(Math.sin(q), Math.cos(q)); return { b: +b, ...l, la: Math.hypot(...a), lb: Math.hypot(...c), fa: f(a), fb: f(c), bend: w(f(a) - f(D)) >= 0 ? 1 : -1, arm: +b >= B.FL }; });
  kits.set(key, kit); return kit;
}
const along0 = (S) => { let low = 9; for (const r of S.S0.spine) if (r[5] >= 0 && r[5] <= 1) low = Math.min(low, r[1] - r[4]); return low - 0.03; };
export function makeRig(L, opt) {
  const kit = dinoKit(L, opt), J = kit.S.joints, bones = [], mk = lookKey(L, { baby: opt.baby }); let M = mats.get(mk); if (!M) { M = { m: hide(L, opt), n: 0 }; mats.set(mk, M); } M.n++;
  for (let i = 0; i < PARENT.length; i++) { const b = new THREE.Bone(), p = PARENT[i]; bones.push(b); if (p < 0) b.position.set(...J[i]); else { b.position.set(J[i][0] - J[p][0], J[i][1] - J[p][1], J[i][2] - J[p][2]); bones[p].add(b); } b.userData.home = b.position.clone(); }
  const group = new THREE.Group(), mesh = new THREE.SkinnedMesh(kit.near, M.m); mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; group.add(mesh);
  return { group, mesh, bones, kit, L, opt, scale: kit.S.spec.scale, show: null, s: { breath: Math.random() * 9, flap: 0, roar: 0 }, dispose() { mesh.skeleton.dispose(); if (--M.n <= 0 && mats.size > 120) { M.m.dispose(); mats.delete(mk); } } };
}

// ================================================================
//  MOVING
// ================================================================
/* P is a list of numbers from 0 to 1: walk, phase (where it is in its stride), down (eating), up (head high), call (ROAR!), sit, sleep,
   look, blink, beak (mouth open), flap (arms up and tail wiggling), wag, preen, roll, pitch, sink, air (jumping), swim, kick */
export function pose(rig, P, dt) {
  const b = rig.bones, s = rig.s, kit = rig.kit, S = kit.S, J = S.joints, T = shared.uTime.value, q0 = P.phase || 0, walk = P.walk || 0, sit = P.sit || 0, sleep = P.sleep || 0, down = P.down || 0, up = P.up || 0, swim = P.swim || 0, flap = (s.flap = damp(s.flap, P.flap || 0, 12, dt)), call = P.call || 0, run = P.run || 0, side = P.preenSide || 1, pre = P.preen || 0;
  s.breath += dt * (1.5 - sleep * 0.8); const br = Math.sin(s.breath * 1.7), big = S.biped ? 1 : 0.55, bodyY = -(kit.sink * sit) - (P.sink || 0) + (Math.abs(Math.sin(q0 - run * 1.13)) * (0.03 + run * 0.02) - 0.012) * walk * lerp(big, 1, run) - run * J[0][1] * 0.07 + br * 0.003 - (P.tuck || 0) * 0.02, kd = lerp(kit.peck, kit.peckSit, sit), [n1, n2, hd] = S.S0.bend;
  const pitch = (S.biped ? kd * (S.S0.lean || LEAN) * down : 0) - call * 0.12 * big - up * 0.05 * big + (P.pitch || 0) + (P.tip || 0) * 0.5 + flap * 0.04, roll = Math.sin(q0) * 0.035 * walk + (P.roll || 0), sway = Math.sin(q0) * 0.06 * walk;
  s.bodyY = bodyY;      // (so a rider bounces along with it)
  b[B.root].position.set(0, J[0][1] + bodyY, J[0][2]); b[B.root].rotation.set(pitch, sway * 0.6, roll); const ch = br * 0.008 - (S.biped ? 0 : down * 0.05) - up * 0.04; b[B.chest].rotation.set(ch, -sway, 0);
  // neck and head: a little bob with every step, like a pigeon
  const bob = Math.sin(q0 * 2) * 0.05 * walk * big, nod = kd * down, look = P.look || 0, zz = sleep * 0.72 * kit.peckSit * (1 - down), lift = up * 0.22 + call * 0.3; let bend = nod + zz;
  b[B.n1].rotation.set(bend * n1 - lift * 0.5 + bob + (P.neck || 0) * 0.2, look * 0.3 + pre * 0.8 * side + sleep * 0.5 * side, 0); b[B.n2].rotation.set(bend * n2 - lift * 0.5 - bob * 0.6, look * 0.32 + pre * 0.8 * side + sleep * 0.5 * side, 0);
  b[B.head].rotation.set(bend * hd + lift * 0.35 - bob * 0.4 - call * 0.35 + pre * 0.25 + flap * Math.sin(T * 9) * 0.08, look * 0.35 + pre * 0.4 * side, (P.tilt || 0) * 0.35 + Math.sin(T * 0.7 + s.breath) * 0.02);
  s.roar = damp(s.roar, Math.max(P.beak || 0, call * 0.9), 16, dt); b[B.jaw].rotation.x = s.roar * 0.55 + (down > 0.7 ? Math.max(0, Math.sin(T * 9 + s.breath)) * 0.16 : 0);
  { const shut = Math.max(P.blink || 0, sleep); b[B.lid].scale.setScalar(shut < 0.06 ? 0.0001 : 1); b[B.lid].scale.y = shut < 0.06 ? 0.0001 : shut; }
  // tail: swings the opposite way from the hips, and wags when it's happy
  const wag = (P.wag || 0) * Math.sin(T * 10) * 0.26 + flap * Math.sin(T * 12) * 0.2, tw = (k) => Math.sin(T * 0.9 + s.breath * 0.2 - k) * 0.07 * (1 - sleep) - Math.sin(q0 - k * 0.8) * 0.1 * walk + Math.sin(T * 4 - k) * 0.24 * swim, lift2 = (P.tailUp || 0) * 0.3 - pitch * 0.55 + call * 0.06;
  b[B.t1].rotation.set(lift2 + sit * 0.12, tw(0) + wag, 0); b[B.t2].rotation.set(lift2 * 0.6 - sit * 0.06, tw(1) + wag + sleep * 0.45 * side, 0); b[B.t3].rotation.set(lift2 * 0.3 - sit * 0.05, tw(2) + wag * 1.2 + sleep * 0.6 * side, 0);
  // legs: we know where each foot should be, so we work out how the hip and knee must bend to put it there
  const cp = J[B.chest], cz = [cp[1] + bodyY, cp[2]], root = [J[0][1] + bodyY, J[0][2]], A = kit.stride * walk * (1 + run * 0.5), wrap = (v) => v - Math.floor(v);
  for (const L of kit.legs) {
    const right = L.b === B.HR || L.b === B.FR;
    if (L.hand) {          // little arms: they just hang, wave and wiggle
      const g = right ? -1 : 1, sw = Math.sin(q0 + (right ? PI : 0)) * 0.14 * walk; b[L.b].rotation.set(-pitch - ch - flap * (1.1 + Math.sin(T * 14 + (right ? 2 : 0)) * 0.35) + sw - call * 0.35 + sit * 0.3, 0, g * (flap * 0.5 + br * 0.015)); b[L.b + 1].rotation.set(flap * 0.5 - sw, 0, 0); b[L.b + 2].rotation.set(Math.sin(T * 1.7 + g) * 0.1 + flap * Math.sin(T * 16 + g) * 0.3, 0, 0); continue;
    }
    const off = S.biped ? (right ? 0.5 : 0) : L.arm ? (right ? 0.78 : 0.28) + run * 0.22 : right ? 0.5 : 0, u = wrap(q0 / TAU + off), ST = 0.6 - run * 0.24;      // ST: how much of each step the foot is on the ground. Running is less than half, so there's a moment when every foot is in the air!
    let z, y = 0, toe = 0;
    if (u < ST) z = A * (1 - (2 * u) / ST); else { const v = (u - ST) / (1 - ST), e = v * v * (3 - 2 * v); z = A * (2 * e - 1); y = Math.sin(v * PI) * kit.stride * (0.42 + run * 0.25) * walk; toe = Math.sin(v * PI) * 0.5 * walk * (1 - v * 0.8); }
    if (swim) { z += Math.sin(T * 4 + off * TAU) * 0.1 * swim; y += (0.06 + Math.cos(T * 4 + off * TAU) * 0.05) * swim; } const air = (P.air || 0) + (P.tuck || 0) * 0.7; y += air * J[0][1] * 0.16; toe += air * 0.5; if (P.kick && L.b === B.HL) { z += P.kick * 0.14; y += Math.abs(P.kick) * 0.06; }
    if (sit) { z += sit * (L.arm ? 0.1 : S.biped ? 0.06 : 0.12) * J[0][1]; if (!S.biped) y -= sit * (L.ank[0] * 0.25); }
    let h = turn([L.hip[0] + bodyY, L.hip[1]], root, pitch), par = pitch; if (L.arm) { const c2 = turn(cz, root, pitch), h2 = [L.hip[0] - cp[1], L.hip[1] - cp[2]], a = pitch + ch; h = [c2[0] + h2[0] * Math.cos(a) - h2[1] * Math.sin(a), c2[1] + h2[1] * Math.cos(a) + h2[0] * Math.sin(a)]; par = a; }
    const lift3 = P.hover ? bodyY : 0, D = [L.ank[0] + y + lift3 - h[0], L.ank[1] + z - h[1]], d = clamp(Math.hypot(D[0], D[1]), Math.abs(L.la - L.lb) + 0.012, L.la + L.lb - 0.003), fD = Math.atan2(D[1], D[0]), al = Math.acos(clamp((L.la * L.la + d * d - L.lb * L.lb) / (2 * L.la * d), -1, 1)), fa = fD + L.bend * al, kx = [Math.cos(fa) * L.la, Math.sin(fa) * L.la], e = [Math.cos(fD) * d - kx[0], Math.sin(fD) * d - kx[1]], fb = Math.atan2(e[1], e[0]), da = fa - L.fa, db = fb - L.fb;
    b[L.b].rotation.set(da - par, 0, -roll); b[L.b + 1].rotation.set(db - da, 0, 0); b[L.b + 2].rotation.set(-db + toe, 0, 0);
  }
}
// Where your seat goes when you ride: on its back, just behind the shoulders
// (or on its neck, like an elephant rider, if there's a sail in the way. Giants with plates have a gap to sit in)
export const seatOf = (rig) => { const S = rig.kit.S; const [up, fwd] = S.S0.sail ? [1.04, 0.19] : S.S0.plates ? [0.87, 0.12] : [1, 0]; return { y: S.back * up, z: S.joints[B.chest][2] - 0.02 + S.back * fwd, w: S.girth }; };
