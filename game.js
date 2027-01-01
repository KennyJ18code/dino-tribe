/*
  ================================================================
   BACKYARD BIRD FARM — game.js
  ================================================================
  Hi! This file is the game's BRAIN and its PAINTBRUSH.

  How it works, in one breath:
    • About 60 times a second, update() moves every bird a tiny bit,
      and render() paints the whole picture again.
    • You own up to FOUR FARMS: the Backyard, the Duck Pond, the
      Wildflower Meadow and the Flamingo Lagoon. Tap the map button
      at the top to travel between them.
    • Birds make their OWN choices: wander, peck, swim, wade, show off
      their fancy tails, lay eggs, and put themselves to bed at sunset.
    • Birds on the farms you're NOT visiting keep living too — they eat,
      grow up and lay eggs while you're away.
    • You play by TOUCHING things:
        tap the grass ........ toss a treat
        tap an egg ........... put it in your basket
        slide across a bird .. pet it
        press & hold a bird .. pick it up
        tap a bird house ..... collect the eggs inside (or go into the coop)

  Want to change the game? Start with SETTINGS, FARMS, SPECIES and
  BREEDS right below. Try a new duck color, or give flamingos a
  different price!

  Map of this file
    1.  Settings
    2.  Farms, species, breeds, coops, decorations, names
    3.  Helper tools (math, colors, shapes)
    4.  Sound (every sound is made from scratch — no sound files!)
    5.  The farms' memory
    6.  Screen size & where things go
    7.  Time of day
    8.  Making birds
    9.  The bird brain
    10. Farms you're not visiting
    11. Everything else that moves (treats, butterflies, sparkles...)
    12. Painting: sky, farms, houses, trees, water
    13. Painting: the birds
    14. Painting: inside the coop, little pictures
    15. Touch controls
    16. Buttons, sheets, the map, hints and messages
    17. Saving & loading
    18. The game loop — the heartbeat
  ================================================================
*/
"use strict";


/* ================================================================
   1. SETTINGS — numbers you can change
   ================================================================ */
const SETTINGS = {
  dayLengthSeconds: 1200,    // one whole day + night while you play, in real seconds (20 minutes)
  awayHoursPerDay: 2,        // when the game is closed, one farm day takes this many real hours
  hungerSeconds: 150,        // a full tummy lasts about this long
  thirstSeconds: 120,        // a full drink lasts about this long
  feederMeals: 20,           // full meals in the smallest feeder
  watererDrinks: 18,         // full drinks in the smallest waterer
  eggEverySeconds: 70,       // a happy bird lays about this often
  goldenEggChance: 1 / 30,   // about 1 egg in 30 is GOLDEN...
  goldenEggValue: 10,        // ...and it's worth this many eggs
  growUpSeconds: 210,        // how long a baby takes to grow up
  henSpeed: 34,              // walking speed
  runSpeed: 115,             // running-to-treats speed
  chickSpeed: 46,
  treatBites: 8,             // pecks in one handful of scratch
  maxTreatPiles: 3,          // handfuls on the ground at once
  nestBoxHolds: 3,           // eggs that fit in one nest box
  maxDecor: 40,              // decorations allowed in the coop
  maxYardEggs: 14,           // hidden eggs allowed on one farm's ground
  secondsPerIncubationDay: 7, // how long one "day" in the incubator takes
};


/* ================================================================
   2. FARMS, SPECIES, BREEDS
   ================================================================ */

// The places you can own. "price" is how many eggs it costs to unlock.
// "starter" are the grown-up birds you get as a welcome present.
const FARMS = {
  backyard: {
    name: "Fern Valley", emoji: "🌿", price: 0, house: "hut",
    water: "waterer", trough: 1, blurb: "Where it all began",
    mascots: ["triceratops", "trex"], starter: [],
  },
  pond: {
    name: "Misty Swamp", emoji: "💧", price: 30, house: "cave",
    water: "pond", trough: 3, capacity: 12, nests: 4, blurb: "Dinosaurs that love to splash",
    mascots: ["parasaurolophus", "spinosaurus"], starter: ["parasaurolophus", "parasaurolophus"],
    welcome: "Welcome to the Misty Swamp! These dinosaurs love to splash 💦",
  },
  meadow: {
    name: "Sunny Plains", emoji: "🌼", price: 80, house: "cave",
    water: "waterer", trough: 4, capacity: 14, nests: 4, blurb: "Plates, clubs and super runners",
    mascots: ["stegosaurus", "ankylosaurus"], starter: ["stegosaurus", "stegosaurus"],
    welcome: "Welcome to the Sunny Plains! 🌼 Look at those back plates!",
  },
  lagoon: {
    name: "Volcano Bay", emoji: "🌋", price: 160, house: "cave",
    water: "lagoon", trough: 3, capacity: 12, nests: 4, blurb: "Home of the long-necks",
    mascots: ["brachiosaurus", "dilophosaurus"], starter: ["brachiosaurus", "brachiosaurus"],
    welcome: "Welcome to Volcano Bay! 🌋 The long-necks are saying hi",
  },
};
const FARM_ORDER = ["backyard", "pond", "meadow", "lagoon"];

// Each KIND of dinosaur. (Their bodies are built in js/dinos.js.)
// "acts" are how often each one likes to do each thing.
// "eggValue" is how many eggs one of its eggs is worth in your basket.
const ACTS = { peck: 26, idle: 24, wander: 38, preen: 6 };
const SPECIES = {
  // ---------- Fern Valley ----------
  triceratops:        { farm: "backyard", name: "Triceratops", icon: "🦕", size: 1, height: 42, body: 26, hitR: 40, eggValue: 1, egg: [11, 13], voice: "grunt", acts: ACTS },
  trex:               { farm: "backyard", name: "T. rex", icon: "🦖", size: 1, height: 58, body: 30, hitR: 40, eggValue: 2, egg: [11, 15], voice: "roar", acts: ACTS },
  velociraptor:       { farm: "backyard", name: "Velociraptor", icon: "🦖", size: 1, height: 44, body: 24, hitR: 36, eggValue: 1, egg: [8, 12], voice: "chirp", speedK: 1.25, acts: { ...ACTS, scratch: 12 } },
  pachycephalosaurus: { farm: "backyard", name: "Pachycephalosaurus", icon: "🦖", size: 1, height: 44, body: 24, hitR: 36, eggValue: 2, egg: [10, 12], voice: "grunt", acts: ACTS },
  // ---------- Misty Swamp ----------
  parasaurolophus:    { farm: "pond", name: "Parasaurolophus", icon: "🦕", size: 1, height: 56, body: 30, hitR: 40, eggValue: 2, egg: [12, 13], voice: "trumpet", swim: true, sink: 12, acts: { ...ACTS, swim: 26 } },
  spinosaurus:        { farm: "pond", name: "Spinosaurus", icon: "🦖", size: 1, height: 52, body: 30, hitR: 42, eggValue: 4, egg: [12, 15], voice: "roar", swim: true, sink: 12, acts: { ...ACTS, swim: 40 } },
  // ---------- Sunny Plains ----------
  stegosaurus:        { farm: "meadow", name: "Stegosaurus", icon: "🦕", size: 1, height: 52, body: 30, hitR: 42, eggValue: 2, egg: [11, 13], voice: "grunt", acts: ACTS },
  ankylosaurus:       { farm: "meadow", name: "Ankylosaurus", icon: "🦕", size: 1, height: 28, body: 22, hitR: 40, eggValue: 3, egg: [12, 12], voice: "rumble", acts: ACTS },
  gallimimus:         { farm: "meadow", name: "Gallimimus", icon: "🦖", size: 1, height: 56, body: 30, hitR: 36, eggValue: 2, egg: [9, 14], voice: "chirp", speedK: 1.5, acts: { ...ACTS, wander: 54 } },
  oviraptor:          { farm: "meadow", name: "Oviraptor", icon: "🦖", size: 1, height: 44, body: 24, hitR: 34, eggValue: 3, egg: [8, 14], voice: "chirp", speedK: 1.15, acts: { ...ACTS, scratch: 12 } },
  // ---------- Volcano Bay ----------
  brachiosaurus:      { farm: "lagoon", name: "Brachiosaurus", icon: "🦕", size: 1, height: 70, body: 34, hitR: 44, eggValue: 5, egg: [13, 14], voice: "rumble", wade: true, sink: 10, acts: { ...ACTS, wade: 20 } },
  dilophosaurus:      { farm: "lagoon", name: "Dilophosaurus", icon: "🦖", size: 1, height: 52, body: 28, hitR: 36, eggValue: 4, egg: [10, 13], voice: "chirp", acts: ACTS },
  therizinosaurus:    { farm: "lagoon", name: "Therizinosaurus", icon: "🦖", size: 1, height: 68, body: 34, hitR: 40, eggValue: 6, egg: [12, 14], voice: "rumble", acts: ACTS },
};
for (const k in SPECIES) Object.assign(SPECIES[k], { adult: SPECIES[k].name, baby: "baby " + SPECIES[k].name, chase: k === "trex" || k === "velociraptor", portrait: { w: 100, h: 90, x: 2 } });

// ---------- MIXING PAINT: how dinosaur colors work ----------
// Every dinosaur has TWO paint colors inside: one from Mom and one from Dad.
// They mix together, just like paint! Red + yellow = orange.
// The letters: R red, Y yellow, B blue, W white, K black.
//   base: its skin   belly: its tummy   mark: stripes and spots   show: horns, frill, plates and crests
const PAINTS = {
  RR: { name: "Red",    base: "#a8452e", belly: "#ecc9a0", mark: "#4a1c18", show: "#e8a02e" },
  YY: { name: "Yellow", base: "#d0a23a", belly: "#f6ebc4", mark: "#6a4520", show: "#c8502e" },
  BB: { name: "Blue",   base: "#3f6f9a", belly: "#d8e0d8", mark: "#1c3350", show: "#e0803a" },
  WW: { name: "White",  base: "#e6e0d2", belly: "#f8f4ea", mark: "#a8a89c", show: "#d88a8a" },
  KK: { name: "Black",  base: "#34343a", belly: "#8a857c", mark: "#15151a", show: "#c23a2e" },
  RY: { name: "Orange", base: "#cf7434", belly: "#f4dcae", mark: "#5e2c18", show: "#3a86a0" },
  BY: { name: "Green",  base: "#5f8a48", belly: "#e2d9a4", mark: "#2f4a2c", show: "#d0642e" },
  BR: { name: "Purple", base: "#74507f", belly: "#dcc8d2", mark: "#38243f", show: "#e0a63a" },
  RW: { name: "Pink",   base: "#dc9690", belly: "#f8e8de", mark: "#a4565c", show: "#b04a6a" },
  BW: { name: "Sky Blue", base: "#86b0c8", belly: "#eef0e8", mark: "#4a7390", show: "#e89a5a" },
  WY: { name: "Cream",  base: "#e6d39a", belly: "#faf4dc", mark: "#ac8646", show: "#d07a3a" },
  KW: { name: "Gray",   base: "#84868a", belly: "#d8d6ce", mark: "#45484e", show: "#c8563a" },
  KR: { name: "Brown",  base: "#6e4630", belly: "#cfb08a", mark: "#33201a", show: "#c8752e" },
  KY: { name: "Olive",  base: "#75703a", belly: "#d6cb96", mark: "#3a371e", show: "#b8502e" },
  BK: { name: "Teal",   base: "#2e5f66", belly: "#b8ccc0", mark: "#14282f", show: "#e07a30" },
};
const paintKey = (pair) => [pair[0], pair[1] === undefined ? pair[0] : pair[1]].sort().join("");

// Every breed you can raise, written as its GENES: [paint, paint].
// The first one of each kind is its everyday color. The ones with a price
// are at the Market. All the others have to be HATCHED by mixing colors!
//   kind: { price, tier, pat (St stripes, Sp spots, Pa patches, n plain), colors: { breed's color: price or 0 } }
const DINO_COLORS = {
  triceratops:        { price: 6,  tier: 1, pat: "St", first: "BY", colors: { RR: 8, BB: 0, YY: 0, BR: 0 } },
  trex:               { price: 12, tier: 1, pat: "St", first: "KR", colors: { YY: 15, RR: 0, KK: 0, RY: 0 } },
  velociraptor:       { price: 8,  tier: 1, pat: "St", first: "RY", colors: { BB: 10, BR: 0, BY: 0, RR: 0 } },
  pachycephalosaurus: { price: 15, tier: 2, pat: "Pa", first: "KY", colors: { WW: 18, WY: 0, KW: 0, YY: 0 } },
  parasaurolophus:    { price: 12, tier: 1, pat: "n",  first: "BK", colors: { YY: 15, BY: 0, BB: 0, KY: 0 } },
  spinosaurus:        { price: 25, tier: 1, pat: "St", first: "KW", colors: { RR: 28, RW: 0, KR: 0, WW: 0 } },
  stegosaurus:        { price: 14, tier: 1, pat: "Sp", first: "KY", colors: { RR: 16, KR: 0, RY: 0, YY: 0 } },
  ankylosaurus:       { price: 18, tier: 1, pat: "Pa", first: "KR", colors: { WW: 20, KW: 0, RW: 0, KK: 0 } },
  gallimimus:         { price: 16, tier: 1, pat: "n",  first: "WY", colors: { BB: 18, BY: 0, BW: 0, YY: 0 } },
  oviraptor:          { price: 20, tier: 1, pat: "n",  first: "BK", colors: { RR: 22, BR: 0, KR: 0, BB: 0 } },
  brachiosaurus:      { price: 30, tier: 1, pat: "Pa", first: "BY", colors: { WW: 34, BW: 0, WY: 0, BB: 0 } },
  dilophosaurus:      { price: 28, tier: 1, pat: "Sp", first: "BY", colors: { RR: 32, RY: 0, BR: 0, YY: 0 } },
  therizinosaurus:    { price: 40, tier: 1, pat: "n",  first: "KY", colors: { WW: 44, WY: 0, KW: 0, YY: 0 } },
};
const BREEDS = {};
for (const kind in DINO_COLORS) {
  const D = DINO_COLORS[kind], N = SPECIES[kind].name, genes = (p, more) => Object.assign({ paint: [p[0], p[1]], pat: D.pat }, more);
  BREEDS[kind] = { species: kind, name: N, price: D.price, tier: D.tier, paint: D.first, genes: genes(D.first) };
  for (const p in D.colors) BREEDS[kind + p] = { species: kind, name: `${PAINTS[p].name} ${N}`, price: D.colors[p] || D.price * 2, tier: D.tier, paint: p, genes: genes(p), bred: !D.colors[p] };
  BREEDS[kind + "Shine"] = { species: kind, name: `Rainbow ${N}`, price: D.price * 4, tier: D.tier, genes: genes(D.first, { shine: "sh" }), bred: true, secret: "shine" };
  BREEDS[kind + "Glow"] = { species: kind, name: `Moonglow ${N}`, price: D.price * 4, tier: D.tier, genes: genes(D.first, { glow: "gl" }), bred: true, secret: "glow" };
  BREEDS[kind + "Mix"] = { species: kind, name: `Mixed ${N}`, price: 0, cross: true, genes: genes(D.first) };
}
const farmOfBreed = (key) => SPECIES[BREEDS[key].species].farm;

// Homes you can build in Fern Valley. Bigger ones hold more dinosaurs.
const COOP_TIERS = [
  null,
  { name: "Leaf Hut",   price: 0,  capacity: 8, nestBoxes: 3, troughSize: 1.5 },
  { name: "Stone Hut",  price: 20, capacity: 12, nestBoxes: 4, troughSize: 3 },
  { name: "Great Cave", price: 70, capacity: 18, nestBoxes: 6, troughSize: 7 },
];

// Decorations for inside the Backyard coop. "tier" is the coop you need first.
// "toy" decorations do something when you tap them!
const DECOR = [
  { id: "plant",    emoji: "🪴", name: "Leafy Pot",   price: 3,  tier: 1 },
  { id: "sunflower",emoji: "🌻", name: "Sunflower",      price: 4,  tier: 1 },
  { id: "basket",   emoji: "🧺", name: "Straw Basket",   price: 4,  tier: 1 },
  { id: "balloon",  emoji: "🪶", name: "Bright Feathers",        price: 5,  tier: 1, wall: true },
  { id: "lantern",  emoji: "🏮", name: "Glow Gourd",  price: 6,  tier: 1, wall: true, glow: true },
  { id: "picture",  emoji: "🎨", name: "Cave Painting",       price: 6,  tier: 1, wall: true },
  { id: "teddy",    emoji: "🦕", name: "Cuddly Dino",     price: 9,  tier: 1 },
  { id: "clock",    emoji: "☀️", name: "Sun Stone",   price: 12, tier: 2 },
  { id: "chime",    emoji: "🐚", name: "Bone Chimes",     price: 12, tier: 2, wall: true, toy: "chime" },
  { id: "radio",    emoji: "🥁", name: "Jungle Drums",  price: 14, tier: 2, toy: "radio" },
  { id: "rainbow",  emoji: "🌈", name: "Pebble Rainbow",        price: 16, tier: 2, wall: true },
  { id: "couch",    emoji: "🪵", name: "Log Couch",    price: 18, tier: 2, big: 1.2 },
  { id: "fountain", emoji: "⛲", name: "Rock Fountain",       price: 30, tier: 3, big: 1.25, sparkle: true },
  { id: "trophy",   emoji: "🥚", name: "Golden Egg",  price: 35, tier: 3, sparkle: true },
  { id: "crown",    emoji: "👑", name: "Chief's Crown",    price: 40, tier: 3, sparkle: true },
  { id: "disco",    emoji: "🔮", name: "Crystal Ball",     price: 45, tier: 3, wall: true, toy: "disco" },
  { id: "diamond",  emoji: "💎", name: "Giant Crystal",  price: 50, tier: 3, sparkle: true },
  { id: "unicorn",  emoji: "🦏", name: "Rocking Dino",        price: 60, tier: 3, big: 1.2 },
  { id: "carousel", emoji: "🎠", name: "Dino-Go-Round",       price: 80, tier: 3, big: 1.45 },
];
const DECOR_BY_ID = Object.fromEntries(DECOR.map((d) => [d.id, d]));

const NAMES = [
  "Nugget", "Waffle", "Pumpkin", "Daisy", "Marshmallow", "Pepper", "Biscuit",
  "Clementine", "Sunny", "Poppy", "Butter", "Cinnamon", "Peaches", "Coco",
  "Noodle", "Olive", "Ginger", "Dot", "Hazel", "Maple", "Pancake", "Tater",
  "Buttercup", "Pickles", "Jellybean", "Mabel", "Henrietta", "Rosie",
  "Sprinkles", "Toffee", "Muffin", "Bean", "Puddles", "Waddles", "Bubbles",
  "Pippin", "Rosebud", "Twinkle", "Flora", "Mango", "Kiwi", "Sapphire",
  "Duchess", "Captain", "Sprout", "Juniper", "Lulu", "Zinnia", "Taffy", "Fig",
];

const CANVAS_FONT = 'ui-rounded, "SF Pro Rounded", Nunito, system-ui, -apple-system, sans-serif';
const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const SILKIE_PUFFS = [[-18, -4, 13], [-6, -12, 15], [8, -8, 14], [-10, 6, 13], [6, 6, 13], [16, 0, 11], [-22, 6, 10]];


/* ================================================================
   3. HELPER TOOLS
   ================================================================ */
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const bez = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;

// A random-number maker that gives the SAME numbers every time for the
// same seed — so the grass and hills look identical each time we repaint.
function seeded(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Colors: "#RRGGBB" -> [r, g, b], and blending two colors together.
const _rgbCache = {};
function rgb(hex) {
  let c = _rgbCache[hex];
  if (c) return c;
  const n = parseInt(hex.slice(1), 16);
  c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  _rgbCache[hex] = c;
  return c;
}
function mix(a, b, t) {
  const A = rgb(a), B = rgb(b);
  return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`;
}
function rgba(hex, a) { const c = rgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

// Shape helpers (they refuse to draw negative sizes, which would crash).
function circle(g, x, y, r) { g.beginPath(); g.arc(x, y, Math.max(0.01, r), 0, TAU); }
function ellipse(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); }
function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  if (w <= 0 || h <= 0) return;
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function drawStar(g, x, y, r) {
  r = Math.max(0.01, r);
  g.beginPath();
  g.moveTo(x, y - r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y);
  g.quadraticCurveTo(x, y, x, y - r);
  g.fill();
}
function drawHeart(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y + s);
  g.bezierCurveTo(x - s * 1.4, y + s * 0.1, x - s * 0.9, y - s * 0.95, x, y - s * 0.3);
  g.bezierCurveTo(x + s * 0.9, y - s * 0.95, x + s * 1.4, y + s * 0.1, x, y + s);
  g.fill();
}
function glow(g, x, y, r, color) {
  const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
  gr.addColorStop(0, color);
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  circle(g, x, y, r);
  g.fill();
}
function inRect(p, r) { return !!r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }


/* ================================================================
   4. SOUND — every sound is built from simple waves, like a synthesizer
   ================================================================
   Browsers only allow sound after the first tap, so unlock() runs then.
*/
const Sound = {
  ctx: null, master: null, noiseBuf: null, muted: false, primed: false,

  unlock() {
    try {
      // iPhones mute web pages when the silent switch is on. Asking for
      // "playback" sound (like a music app) lets the game be heard anyway.
      // The game's own sound button still mutes it.
      if (navigator.audioSession && navigator.audioSession.type !== "playback") navigator.audioSession.type = "playback";
    } catch (e) { /* older devices don't have this — that's okay */ }
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.85;
        this.master.connect(this.ctx.destination);
        // One second of "shhhh" noise, reused for scratchy sounds
        const len = this.ctx.sampleRate;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state !== "running") {
        const p = this.ctx.resume();
        if (p && p.catch) p.catch(() => {});
      }
      // Playing one silent blip during a tap fully wakes up sound on iPhones
      if (!this.primed) {
        const blip = this.ctx.createBufferSource();
        blip.buffer = this.ctx.createBuffer(1, 1, 22050);
        blip.connect(this.ctx.destination);
        blip.start(0);
        this.primed = true;
      }
    } catch (e) { /* no sound on this device — the game still works */ }
  },
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.04);
  },
  get ready() { return !!this.ctx && this.ctx.state === "running" && !this.muted; },

  out(node, pan) {
    if (pan && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      node.connect(p);
      p.connect(this.master);
    } else node.connect(this.master);
  },
  // A single musical beep that can slide from one pitch to another
  tone(o) {
    if (!this.ready) return;
    const c = this.ctx, t0 = c.currentTime + (o.t || 0), dur = Math.max(0.02, o.dur || 0.1);
    const osc = c.createOscillator();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(o.f0, t0);
    if (o.f1 && o.f1 !== o.f0) osc.frequency.exponentialRampToValueAtTime(o.f1, t0 + dur);
    const g = c.createGain();
    const atk = Math.min(o.attack || 0.006, dur * 0.5);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.gain == null ? 0.2 : o.gain), t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = osc;
    if (o.filter) {
      const f = c.createBiquadFilter();
      f.type = o.filter; f.frequency.value = o.ff || 1200; f.Q.value = o.q || 1;
      osc.connect(f); node = f;
    }
    node.connect(g);
    this.out(g, o.pan);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  },
  // A burst of filtered noise (grain, water, rustling)
  noise(o) {
    if (!this.ready) return;
    const c = this.ctx, t0 = c.currentTime + (o.t || 0), dur = Math.max(0.02, o.dur || 0.1);
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = o.type || "bandpass";
    f.frequency.setValueAtTime(o.f || 1000, t0);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t0 + dur);
    f.Q.value = o.q || 1;
    const g = c.createGain();
    const atk = Math.min(o.attack || 0.005, dur * 0.5);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.gain || 0.2), t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g);
    this.out(g, o.pan);
    src.start(t0, Math.random() * 0.5);
    src.stop(t0 + dur + 0.05);
  },

  // ----- bird voices -----
  bawk(t, f, dur, gain, pan) {
    this.tone({ type: "sawtooth", t, f0: f, f1: f * 0.72, dur, gain, filter: "bandpass", ff: 1500, q: 2.2, pan });
    this.noise({ t, dur: dur * 0.7, gain: gain * 0.3, type: "bandpass", f: 2300, q: 1.5, pan });
  },
  cluck(pitch = 1, pan = 0, v = 1) {
    this.bawk(0, 380 * pitch, 0.09, 0.2 * v, pan);
    this.bawk(0.11, 330 * pitch, 0.12, 0.18 * v, pan);
  },
  peep(pan = 0, v = 1, pitch = 1) {
    this.tone({ f0: 2600 * pitch, f1: 3500 * pitch, dur: 0.07, gain: 0.11 * v, pan });
    this.tone({ t: 0.1, f0: 2750 * pitch, f1: 3700 * pitch, dur: 0.07, gain: 0.09 * v, pan });
  },
  // ---------- Dinosaur voices (nobody knows what they really sounded like, so these are friendly guesses!) ----------
  // A friendly roar: low and growly, with a little wobble
  roar(pan = 0, v = 1, p = 1) {
    for (const [k, g] of [[1, 0.2], [1.51, 0.12], [2.02, 0.07]]) {
      this.tone({ type: "sawtooth", f0: 105 * k * p, f1: 190 * k * p, dur: 0.28, gain: g * v, filter: "lowpass", ff: 900 * p, pan });
      this.tone({ type: "sawtooth", t: 0.22, f0: 190 * k * p, f1: 84 * k * p, dur: 0.85, gain: g * v, filter: "lowpass", ff: 760 * p, pan });
    }
    this.noise({ dur: 1, gain: 0.1 * v, type: "bandpass", f: 520 * p, f1: 260 * p, q: 0.8, pan });
    for (let i = 0; i < 7; i++) this.noise({ t: 0.1 + i * 0.11, dur: 0.07, gain: 0.07 * v, type: "lowpass", f: 700, pan });
  },
  grunt(pan = 0, v = 1, p = 1) {        // "mmrrph!"
    this.tone({ type: "sawtooth", f0: 150 * p, f1: 120 * p, dur: 0.16, gain: 0.15 * v, filter: "lowpass", ff: 620, pan });
    this.tone({ type: "sawtooth", t: 0.17, f0: 135 * p, f1: 190 * p, dur: 0.24, gain: 0.15 * v, filter: "lowpass", ff: 700, pan });
    this.noise({ dur: 0.3, gain: 0.03 * v, type: "bandpass", f: 400, q: 1, pan });
  },
  rumble(pan = 0, v = 1, p = 1) {       // a long, low hum, like a friendly whale
    this.tone({ type: "triangle", f0: 130 * p, f1: 175 * p, dur: 0.7, gain: 0.2 * v, pan }); this.tone({ type: "sine", t: 0.1, f0: 260 * p, f1: 350 * p, dur: 0.6, gain: 0.07 * v, pan });
    this.tone({ type: "triangle", t: 0.6, f0: 175 * p, f1: 105 * p, dur: 0.9, gain: 0.19 * v, pan });
  },
  trumpet(pan = 0, v = 1, p = 1) {      // Parasaurolophus tooting its crest
    for (const k of [1, 2, 3]) { this.tone({ type: "triangle", f0: 205 * k * p, f1: 232 * k * p, dur: 0.24, gain: (0.17 / k) * v, pan }); this.tone({ type: "triangle", t: 0.26, f0: 310 * k * p, f1: 275 * k * p, dur: 0.6, gain: (0.18 / k) * v, pan }); }
  },
  chirp(pan = 0, v = 1, p = 1) {        // "kip-kip-krrr!"
    for (let i = 0; i < 2; i++) this.tone({ type: "square", t: i * 0.13, f0: 720 * p, f1: 980 * p, dur: 0.07, gain: 0.07 * v, filter: "bandpass", ff: 1300, q: 2, pan });
    for (let i = 0; i < 5; i++) this.tone({ type: "sawtooth", t: 0.28 + i * 0.032, f0: 560 * p, f1: 470 * p, dur: 0.03, gain: 0.07 * v, filter: "bandpass", ff: 1100, q: 2, pan });
  },
  rattle(pan = 0, t0 = 0) {             // plates and feathers, all a-rattle
    for (let i = 0; i < 9; i++) this.noise({ t: t0 + i * 0.055, dur: 0.035, gain: 0.05, type: "highpass", f: 3200, pan });
  },
  // Every dinosaur's own voice. Babies squeak! Little ones are higher, big ones are lower.
  call(c, pan = 0, v = 1) {
    const S = SP(c);
    if (isBaby(c)) { this.peep(pan, v, 0.8); return; }
    const p = (isRooster(c) ? 0.92 : 1.08) / Math.sqrt(lookOf(c).size || 1);
    this[S.voice](pan, v, p);
  },
  eggSong(pan = 0, v = 1) {
    [0, 0.17, 0.34, 0.51].forEach((t, i) => this.bawk(t, 360 + i * 10, 0.08, 0.16 * v, pan));
    this.tone({ type: "sawtooth", t: 0.72, f0: 470, f1: 700, dur: 0.16, gain: 0.2 * v, filter: "bandpass", ff: 1600, q: 2, pan });
    this.tone({ type: "sawtooth", t: 0.88, f0: 690, f1: 430, dur: 0.3, gain: 0.18 * v, filter: "bandpass", ff: 1500, q: 2, pan });
  },
  squawk(pan = 0) {
    this.tone({ type: "sawtooth", f0: 700, f1: 1050, dur: 0.12, gain: 0.2, filter: "bandpass", ff: 1800, q: 1.6, pan });
    this.tone({ type: "sawtooth", t: 0.12, f0: 980, f1: 520, dur: 0.22, gain: 0.18, filter: "bandpass", ff: 1600, q: 1.6, pan });
  },
  purr(pan = 0) {
    for (let i = 0; i < 5; i++) this.tone({ type: "triangle", t: i * 0.05, f0: 230, f1: 200, dur: 0.045, gain: 0.07, pan });
  },
  sleepy(pan = 0) { this.tone({ type: "triangle", f0: 280, f1: 200, dur: 0.4, gain: 0.07, pan }); },

  // ----- everything else -----
  pop(t = 0) { this.tone({ t, f0: 620, f1: 1300, dur: 0.07, gain: 0.15 }); },
  chime() {
    this.tone({ type: "triangle", f0: 1046.5, dur: 0.3, gain: 0.1 });
    this.tone({ type: "triangle", t: 0.07, f0: 1568, dur: 0.36, gain: 0.08 });
  },
  golden() { [1046.5, 1318.5, 1568, 2093].forEach((f, i) => this.tone({ type: "triangle", t: i * 0.08, f0: f, dur: 0.5, gain: 0.09 })); },
  sparkle() { [1568, 2093, 2637, 3136].forEach((f, i) => this.tone({ t: i * 0.06, f0: f, dur: 0.3, gain: 0.055 })); },
  fanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone({ type: "triangle", t: i * 0.11, f0: f, dur: 0.4, gain: 0.1 }));
    this.tone({ type: "triangle", t: 0.46, f0: 1318.5, dur: 0.9, gain: 0.1 });
  },
  windChime() { [1760, 2217, 2637, 1975, 2349].forEach((f, i) => this.tone({ t: i * 0.13 + Math.random() * 0.04, f0: f, dur: 1.3, gain: 0.05 })); },
  scatter(pan = 0) {
    for (let i = 0; i < 10; i++) this.noise({ t: Math.random() * 0.25, dur: 0.03, gain: 0.11, type: "highpass", f: 3600, q: 0.7, pan });
  },
  pour(pan = 0, water = false) {
    this.noise({ dur: 0.7, gain: 0.13, type: water ? "bandpass" : "lowpass", f: water ? 700 : 600, f1: water ? 2400 : 1800, q: 1.2, pan });
    if (water) for (let i = 0; i < 6; i++) this.tone({ t: rand(0.05, 0.6), f0: rand(500, 900), f1: rand(1000, 1500), dur: 0.05, gain: 0.05, pan });
  },
  splash(pan = 0) {
    this.noise({ dur: 0.35, gain: 0.18, type: "bandpass", f: 900, f1: 300, q: 0.8, pan });
    for (let i = 0; i < 5; i++) this.tone({ t: rand(0, 0.25), f0: rand(600, 1000), f1: rand(1200, 1800), dur: 0.05, gain: 0.05, pan });
  },
  whoosh() { this.noise({ dur: 0.6, gain: 0.09, type: "lowpass", f: 300, f1: 1800, q: 0.8 }); },
  tick() { this.tone({ f0: 1500, f1: 1150, dur: 0.035, gain: 0.05 }); },
  door() { this.tone({ type: "sawtooth", f0: 140, f1: 230, dur: 0.35, gain: 0.035, filter: "lowpass", ff: 900 }); },
  thunk() {
    this.noise({ dur: 0.18, gain: 0.28, type: "lowpass", f: 380 });
    this.tone({ f0: 120, f1: 60, dur: 0.22, gain: 0.22 });
  },
  tweet() {
    const pan = rand(-0.8, 0.8), base = rand(2800, 4200), n = randInt(2, 5);
    for (let i = 0; i < n; i++) this.tone({ t: i * 0.09, f0: base * rand(0.9, 1.1), f1: base * rand(1.1, 1.4), dur: 0.06, gain: 0.03, pan });
  },
  cricket() {
    const pan = rand(-0.9, 0.9);
    for (let i = 0; i < 3; i++) this.tone({ t: i * 0.035, f0: 4300, dur: 0.022, gain: 0.02, pan, attack: 0.003 });
  },
};

// Little songs for the Jungle Drums and the Crystal Ball
const Music = {
  radioOn: false, discoOn: false, next: 0, step: 0,
  melody: [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1046, 988, 784, 659, 587],
  bass: [131, 110, 98, 123],
  update() {
    if (!Sound.ready || (!this.radioOn && !this.discoOn)) { this.next = 0; return; }
    const c = Sound.ctx;
    if (this.next < c.currentTime) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.15) {
      const t = this.next - c.currentTime, i = this.step % 16;
      if (this.radioOn) Sound.tone({ type: "square", t, f0: this.melody[i], dur: 0.19, gain: 0.045, filter: "lowpass", ff: 1800 });
      if (this.discoOn) {
        if (i % 2 === 0) Sound.tone({ t, f0: 140, f1: 48, dur: 0.18, gain: 0.32 });
        else Sound.noise({ t, dur: 0.04, gain: 0.07, type: "highpass", f: 7000 });
        if (i % 4 === 2) Sound.tone({ type: "sawtooth", t, f0: this.bass[(this.step >> 2) % 4], dur: 0.2, gain: 0.07, filter: "lowpass", ff: 600 });
      }
      this.step++;
      this.next += 60 / 112 / 2;
    }
  },
};


/* ================================================================
   5. THE FARMS' MEMORY — everything we save between visits
   ================================================================ */
const game = {
  eggs: 0,              // eggs in your basket (your money!)
  farm: "backyard",     // which farm you're visiting right now
  time: 0.1,            // time of day: 0 = midnight-ish, 0.1 = morning, 0.75 = sunset
  day: 1,
  totalEggs: 0,         // every egg ever laid on your farms
  hints: {},            // which tips you've already seen
  muted: false,
  stickers: {},         // sticker book: which birds you've raised
  special: {},          // sticker book: special stickers
  stats: freshStats(),  // things we count for the special stickers
  bookNew: false,       // a new sticker you haven't looked at yet
};
function freshStats() {
  return { collected: 0, hatched: 0, golden: 0, dressed: 0, rainbows: 0, visitors: 0, seasons: {} };
}

// Each farm remembers its own birds, eggs, feeder and waterer.
function newFarmState(id) {
  return {
    unlocked: id === "backyard",
    tier: 1,              // only the Backyard coop can be upgraded
    feeder: 1,            // how full the feeder is (0 to 1)
    water: 1,             // how full the waterer is (0 to 1)
    doorClosed: false,    // did you tuck the chickens in tonight?
    decor: [],            // decorations inside the house: { uid, id, x, y }
    yard: [],             // toys out in the yard: { uid, id, x, g }
    birds: [],
    yardEggs: [],         // eggs hidden in the grass { id, x, y, breed, golden, glint }
    nestEggs: [],         // eggs in the nest boxes { id, box, breed, golden }
    incubator: [],        // eggs keeping warm until they hatch { breed, startedAt, crack }
  };
}
const farms = {};
for (const id of FARM_ORDER) farms[id] = newFarmState(id);
let F = farms.backyard;   // "F" is always the farm you're looking at
let nextId = 1;

// Things that only matter while the game is open (never saved)
const fx = {
  particles: [], grains: [], butterflies: [], fireflies: [], clouds: [],
  stars: [], flyers: [], crates: [], blades: [], cloudSprites: [], weather: [],
};
const shown = { feeder: 1, water: 1 };   // what the troughs LOOK like (they fill up smoothly)
let scene = "yard";     // "yard" (outside on a farm) or "coop" (inside the Backyard coop)
let clock = 0;          // seconds since the page opened (for animations)
let started = false;    // true after the first tap
let welcomeMsg = "";


/* ================================================================
   6. SCREEN SIZE & WHERE THINGS GO
   ================================================================
   The game uses its own measuring units: the screen is always about
   768 units tall. That way it looks the same on every iPad.
*/
const $ = (id) => document.getElementById(id);
const skyCanvas = $("sky");
const worldCanvas = $("world");
const skyCtx = skyCanvas.getContext("2d");
const ctx = worldCanvas.getContext("2d");
const bgCanvas = document.createElement("canvas");    // the farm's grass & hills, painted once
const bgCtx = bgCanvas.getContext("2d");
const roomCanvas = document.createElement("canvas");  // the coop's walls & floor, painted once
const roomCtx = roomCanvas.getContext("2d");
const reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

// The 3D version of the game (in the 3d folder) uses this same file for all the
// farm rules, but draws everything itself. IS3D is true when it is in charge.
const IS3D = !!window.BIRD3D;
const view = { w: 0, h: 0, dpr: 1, s: 1, W: 1024, H: 768, horizon: 290 };
let places = {};
const placesCache = {};
const room = { floorY: 0, window: {}, door: {}, boxes: [], bars: [], slots: [], lantern: {} };

// How each bird house is shaped (in its own little measuring units)
const COOP_GEO = [
  null,
  { halfW: 106, floorH: 38, doorX: 24, rampLen: 28, roofTop: -182, glows: [[-35, -92, 34], [24, -62, 30]] },
  { halfW: 138, floorH: 46, doorX: 46, rampLen: 32, roofTop: -286, glows: [[-73, -111, 38], [-19, -111, 38], [46, -83, 36]] },
  { halfW: 186, floorH: 44, doorX: 0,  rampLen: 42, roofTop: -338, glows: [[-81, -118, 40], [81, -118, 40], [-44, -212, 36], [44, -212, 36], [0, -83, 40]] },
];
const HOUSE_GEO = {
  pond:   { halfW: 74,  floorH: 20, doorX: 0,  rampLen: 22, roofTop: -122, glows: [[0, -66, 18], [0, -38, 24]] },
  meadow: { halfW: 126, floorH: 24, doorX: 62, rampLen: 22, roofTop: -128, glows: [[-40, -62, 40], [62, -48, 24]] },
  lagoon: { halfW: 110, floorH: 26, doorX: 0,  rampLen: 20, roofTop: -214, glows: [[0, -84, 40], [-64, -128, 14], [64, -128, 14]] },
};
const houseGeo = (id = game.farm) => (id === "backyard" ? COOP_GEO[farms.backyard.tier] : scaledGeo(id, farms[id].tier || 1));

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  const before = { W: view.W, H: view.H, hz: view.horizon, ready: view.w > 0 };
  view.w = w; view.h = h; view.dpr = dpr;
  view.s = Math.min(h / 768, w / 1000);
  view.W = w / view.s;
  view.H = h / view.s;
  view.horizon = view.H * 0.38;
  if (before.ready && (before.W !== view.W || before.H !== view.H)) remapWorld(before);
  for (const cv of [skyCanvas, worldCanvas]) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  spriteCache.clear();
  for (const k in placesCache) delete placesCache[k];
  places = computePlaces(game.farm);
  layoutInterior();
  buildStars();
  buildBlades();
  buildClouds();
  buildBackground();
  buildRoomBg();
  for (const c of F.birds) if (c.loc === "yard") { c.x = clampX(c.x); c.y = clampY(c.y); }
  for (const e of F.yardEggs) { e.x = clampX(e.x); e.y = clampY(e.y); }
}

// When the screen turns (portrait <-> landscape) the farm changes shape.
// Move every bird, egg and treat to the SAME spot relative to the ground,
// so nothing ends up floating in the sky or lost below the screen.
function remapWorld() {}

// Where everything sits on each farm
function computePlaces(id) {
  const W = view.W, H = view.H, hz = view.horizon, g = H - hz, P = {};
  if (id === "backyard") {
    P.coop = { x: W * 0.2, y: hz + g * 0.36 };
    P.feeder = { x: W * 0.57, y: hz + g * 0.74 };
    P.waterer = { x: W * 0.79, y: hz + g * 0.64 };
    P.tree = { x: W * 0.9, y: hz + g * 0.16, kind: "oak" };
    P.dust = { x: W * 0.8, y: hz + g * 0.26 };
    P.fountain = { x: W * 0.43, y: hz + g * 0.22 };
    P.incubator = { x: W * 0.36, y: hz + g * 0.54 };
  } else if (id === "pond") {
    P.coop = { x: W * 0.17, y: hz + g * 0.32 };
    P.feeder = { x: W * 0.2, y: hz + g * 0.8 };
    P.water = { x: W * 0.6, y: hz + g * 0.56, rx: W * 0.27, ry: g * 0.24 };
    P.tree = { x: W * 0.93, y: hz + g * 0.12, kind: "willow" };
    P.incubator = { x: W * 0.08, y: hz + g * 0.58 };
  } else if (id === "meadow") {
    P.coop = { x: W * 0.2, y: hz + g * 0.34 };
    P.feeder = { x: W * 0.55, y: hz + g * 0.76 };
    P.waterer = { x: W * 0.77, y: hz + g * 0.66 };
    P.tree = { x: W * 0.9, y: hz + g * 0.15, kind: "apple" };
    P.dust = { x: W * 0.6, y: hz + g * 0.3 };
    P.windmill = { x: W * 0.7, y: hz - 30 };
    P.incubator = { x: W * 0.37, y: hz + g * 0.56 };
  } else {
    P.coop = { x: W * 0.19, y: hz + g * 0.3 };
    P.feeder = { x: W * 0.22, y: hz + g * 0.8 };
    P.water = { x: W * 0.62, y: hz + g * 0.55, rx: W * 0.28, ry: g * 0.22 };
    P.tree = { x: W * 0.93, y: hz + g * 0.22, kind: "palm" };
    P.tree2 = { x: W * 0.36, y: hz + g * 0.1, kind: "palm" };
    P.incubator = { x: W * 0.08, y: hz + g * 0.6 };
  }
  return P;
}
function placesFor(id) {
  if (id === game.farm) return places;
  return placesCache[id] || (placesCache[id] = computePlaces(id));
}

function layoutInterior() {
  const W = view.W, H = view.H, fy = H * 0.62, tier = roomTier();
  room.floorY = fy;
  room.window = { x: W * 0.5 - 100, y: H * 0.12, w: 200, h: 136 };
  room.door = { x: W * 0.03, y: fy - 150, w: 108, h: 190 };
  const n = nestCount();
  const startX = room.door.x + room.door.w + 34, gap = n > 4 ? 12 : 16, bw = Math.min(100, (W * 0.64 - startX) / n - gap), bh = 84;
  room.boxes = [];
  for (let i = 0; i < n; i++) room.boxes.push({ x: startX + i * (bw + gap), y: fy - 40 - bh, w: bw, h: bh });
  const x1 = Math.max(startX + n * (bw + gap) + 30, W * 0.6), x2 = W - 30;
  room.bars = [];
  room.slots = [];
  for (let i = 0; i < (game.farm === "backyard" ? tier : 0); i++) room.bars.push({ x1: x1 + i * 18, x2: x2 - i * 10, y: fy - 20 - i * 92 });
  for (const b of room.bars) {
    const count = Math.max(1, Math.floor((b.x2 - b.x1 - 40) / 64) + 1);
    for (let j = 0; j < count; j++) {
      room.slots.push({ x: b.x1 + 30 + (count > 1 ? j * ((b.x2 - b.x1 - 60) / (count - 1)) : (b.x2 - b.x1 - 60) / 2), y: b.y });
    }
  }
  // Not enough room on the roosts? The rest snuggle down on the straw,
  // spread out in rows across the floor.
  const R = seeded(99), need = capacity() + 2 - room.slots.length;
  if (need > 0) {
    const cols = Math.ceil(Math.sqrt(need * 2.4)), rows = Math.ceil(need / cols);
    for (let i = 0; i < need; i++) {
      const cx = (i % cols + 0.5) / cols, cy = rows > 1 ? Math.floor(i / cols) / (rows - 1) : 0.5;
      room.slots.push({ x: lerp(W * 0.3, W * 0.95, cx) + (R() - 0.5) * 20, y: lerp(fy + 60, H - 34, cy) + (R() - 0.5) * 12 });
    }
  }
  room.lantern = { x: W * 0.36, y: H * 0.26 };
  room.incubator = { x: W * 0.14, y: H - 22 };   // on a little table by the door
}

const groundTop = () => view.horizon + 36;
const groundBottom = () => view.H - 26;
const depth = (y) => IS3D ? 0.8 : clamp((y - view.horizon) / (view.H - view.horizon));
const scaleAt = (y) => lerp(0.52, 1.12, depth(y));   // far away = small, close = big
const clampX = (x) => clamp(x, 30, view.W - 30);
const clampY = (y) => clamp(y, groundTop(), groundBottom());
const capacityOf = (id) => tierInfo(id).capacity;
const capacity = () => capacityOf(game.farm);
const nestCount = (id = game.farm) => tierInfo(id).nestBoxes;
const troughSize = (id) => tierInfo(id).troughSize;
const feederUse = (id = game.farm) => 1 / (SETTINGS.feederMeals * troughSize(id));
const watererUse = (id = game.farm) => 1 / (SETTINGS.watererDrinks * troughSize(id));
const naturalWater = (id = game.farm) => FARMS[id].water !== "waterer";
const houseName = (id = game.farm) => FARMS[id].house;
const w2s = (x, y) => IS3D ? window.BIRD3D.w2s(x, y) : ({ x: x * view.s, y: y * view.s });                     // game units -> screen
const panX = (x) => IS3D ? window.BIRD3D.pan(x) : clamp((x / view.W) * 2 - 1, -1, 1) * 0.7;                // left/right speaker

// Where birds stand to walk up the ramp, and the house door itself
function rampFoot() {
  const c = places.coop, sc = scaleAt(c.y), geo = houseGeo();
  return { x: c.x + geo.doorX * sc, y: c.y + (geo.rampLen + 4) * sc };
}
function coopDoorPt() {
  const c = places.coop, sc = scaleAt(c.y), geo = houseGeo();
  return { x: c.x + geo.doorX * sc, y: c.y + 2 * sc };
}
function badgePos() {
  const c = places.coop, sc = scaleAt(c.y);
  return { x: c.x, y: c.y + houseGeo().roofTop * sc - 22 + Math.sin(clock * 2.4) * 3 };
}

// ---------- Ponds & lagoons ----------
function inWaterPt(x, y, k = 1, P = places) {
  const w = P.water;
  if (!w) return false;
  const dx = (x - w.x) / w.rx, dy = (y - w.y) / w.ry;
  return dx * dx + dy * dy < k * k;
}
function waterSpot() {
  const w = places.water, a = rand(TAU), r = Math.sqrt(Math.random()) * 0.75;
  return { x: w.x + Math.cos(a) * r * w.rx, y: w.y + Math.sin(a) * r * w.ry };
}
function shorePoint(x, y, P = places) {
  const w = P.water;
  let dx = (x - w.x) / w.rx, dy = (y - w.y) / w.ry;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len; dy /= len;
  return { x: w.x + dx * w.rx * 1.18, y: w.y + dy * w.ry * 1.18 };
}

// Keep walking targets out from under houses, troughs and (for most birds) water
function avoidSpots(x, y, allowWater = false) {
  const c = places.coop, sc = scaleAt(c.y), geo = houseGeo();
  if (Math.abs(x - c.x) < geo.halfW * sc + 12 && y > c.y - 30 * sc && y < c.y + (geo.rampLen + 12) * sc) {
    y = c.y + (geo.rampLen + 16) * sc;
  }
  for (const p of [places.feeder, places.waterer]) {
    if (!p) continue;
    const s = scaleAt(p.y);
    if (Math.abs(x - p.x) < 44 * s && Math.abs(y - p.y) < 14 * s) y = p.y + 20 * s;
  }
  if (places.incubator) {
    const p = places.incubator, s = scaleAt(p.y);
    if (Math.abs(x - p.x) < 40 * s && Math.abs(y - p.y) < 16 * s) y = p.y + 22 * s;
  }
  if (!allowWater && inWaterPt(x, y, 1.12)) { const s = shorePoint(x, y); x = s.x; y = s.y; }
  return [clampX(x), clampY(y)];
}


/* ================================================================
   7. TIME OF DAY
   ================================================================ */
// Sky colors through the day: [time, color at the top, color near the ground]
const SKY_KEYS = [
  [0.00, "#1B2448", "#3E4A7A"],
  [0.035, "#56679F", "#E8A58A"],
  [0.08, "#7EC3EE", "#FDE9C9"],
  [0.2, "#62BDF0", "#DDF2FB"],
  [0.62, "#62BDF0", "#DDF2FB"],
  [0.71, "#7C8CCB", "#FFC08A"],
  [0.77, "#3B3F7A", "#E08A78"],
  [0.84, "#141A3A", "#2E3766"],
  [1.00, "#1B2448", "#3E4A7A"],
];
function skyAt(t) {
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    const a = SKY_KEYS[i], b = SKY_KEYS[i + 1];
    if (t >= a[0] && t <= b[0]) {
      const u = (t - a[0]) / (b[0] - a[0]);
      return [mix(a[1], b[1], u), mix(a[2], b[2], u)];
    }
  }
  return [SKY_KEYS[0][1], SKY_KEYS[0][2]];
}
// How fast the clock moves. The 3D farm uses the same day as Minecraft:
// 10 minutes of day, a minute and a half of sunset, 7 minutes of night, and
// a minute and a half of sunrise. That's 20 minutes in all.
//                  until this time, real seconds
const DAY_PARTS = [[0.06, 90], [0.7, 600], [0.8, 90], [1, 420]];
function dayStep(dt, t = game.time) {
  if (!IS3D) return dt / SETTINGS.dayLengthSeconds;
  let from = 0;
  for (const [to, secs] of DAY_PARTS) { if (t < to) return (dt * (to - from)) / secs * (1200 / SETTINGS.dayLengthSeconds); from = to; }
  return dt / SETTINGS.dayLengthSeconds;
}
// 0 = bright day, 1 = dark night
function darkness(t = game.time) {
  if (t < 0.07) return 1 - smooth(0, 0.07, t);
  if (t < 0.7) return 0;
  if (t < 0.8) return smooth(0.7, 0.8, t);
  return 1;
}
// Birds go in when the sun starts to set, and come out after sunrise
const isBedtime = (t = game.time) => t >= 0.72 || t < 0.015;


/* ================================================================
   8. MAKING BIRDS
   ================================================================ */
const SP = (c) => SPECIES[BREEDS[c.breed].species];       // what kind of bird is this?

function freshName() {
  const used = new Set();
  for (const id of FARM_ORDER) for (const c of farms[id].birds) used.add(c.name);
  const free = NAMES.filter((n) => !used.has(n));
  return free.length ? pick(free) : pick(NAMES) + " " + randInt(2, 99);
}

// Every bird has its own number. A bird from a saved game gets its old number
// back, because babies, pedigrees and broody hens remember each other by it.
const savedIds = new Set();
function claimId(id) {
  if (savedIds.has(id)) { savedIds.delete(id); return id; }   // each number is only given out once
  return nextId++;
}
// Before loading: note every bird's old number, and start new numbers after them all
function reserveIds(farmsData) {
  savedIds.clear();
  for (const id of FARM_ORDER) for (const b of arr(farmsData[id] && farmsData[id].birds)) {
    if (b && Number.isSafeInteger(b.id) && b.id > 0) { savedIds.add(b.id); nextId = Math.max(nextId, b.id + 1); }
  }
}
function makeBird(o = {}) {
  return {
    id: claimId(o.id),
    breed: BREEDS[o.breed] ? o.breed : "triceratops",
    name: o.name || (o.sex === "rooster" ? roosterName() : freshName()),
    x: o.x == null ? view.W * 0.5 : o.x,
    y: o.y == null ? view.horizon + (view.H - view.horizon) * 0.6 : o.y,
    z: 0, vz: 0,                       // height above the ground, and up/down speed
    growth: o.growth == null ? 1 : o.growth,   // 1 = grown up
    food: o.food == null ? rand(0.7, 1) : o.food,
    water: o.water == null ? rand(0.7, 1) : o.water,
    joy: o.joy == null ? 0.5 : o.joy,  // goes up with treats and petting
    laid: o.laid || 0,
    eggClock: o.eggClock == null ? rand(15, SETTINGS.eggEverySeconds) : o.eggClock,
    loc: "yard",                       // "yard", "coop" (sleeping inside) or "nest" (laying inside)
    nestBox: -1, nestClaim: -1, roostSlot: -1, wakeAt: 0.03,
    state: "idle", goal: null, t: rand(0.3, 1.5),
    tx: 0, ty: 0, speed: SETTINGS.henSpeed, moving: false,
    dir: Math.random() < 0.5 ? -1 : 1, // 1 = facing right, -1 = facing left
    walkPhase: rand(TAU), peckT: 0, biteT: 0, kicked: false,
    headDown: 0, headUp: 0, legKick: 0, beakOpen: 0, beakOpenT: 0,
    look: 0, lookT: rand(1, 3), blink: 0, blinkT: rand(1, 5),
    flapT: 0, tagT: 0, petGlow: 0, petAcc: 0, lastPurr: 0,
    sit: 0, sleep: 0, dance: false, popIn: 0, alpha: 1,
    wet: 0, tip: 0, preen: 0, fan: 0, oneLeg: 0,   // swimming, bottoms-up, preening, tail fan, one leg
    enterT: 0, ex0: 0, ey0: 0, pendingYardLay: false, needsSpot: false,
    pile: null, bfly: null, tagRect: null,
    hat: o.hat || null,               // dress-up: "bow", "tophat", "crown"...
    sex: o.sex === "rooster" ? "rooster" : "hen",   // only hens lay eggs
    sexKnown: o.sexKnown !== false,   // hatched chicks keep it a surprise until they grow up
    geno: o.geno || null,             // its genes (see BOYS, GIRLS & GENES)
    cross: o.cross || null,           // a name for a hatched cross or mix, like "Black Star"
    mom: o.mom || null, dad: o.dad || null,   // the breeds of its parents, if it hatched here
    kids: o.kids || 0,                // how many chicks this bird is the mom or dad of
    ped: o.ped || null,               // its family tree: parents and grandparents
    momId: -1,                        // babies follow their mama around
    molt: 0, moltYear: -1,            // molting: growing new feathers in the fall
    shownDay: -1, ribbons: 0,         // the County Fair
    broody: false,                    // sitting on eggs to hatch them herself
    crowT: rand(20, 70), crowed: false, rival: null,
  };
}

const isBaby = (c) => c.growth < 0.55;
const growK = (c) => (isBaby(c) ? 0.6 : lerp(0.66, 1, (c.growth - 0.55) / 0.45));
const smallK = (c) => (lookOf(c).size || 1) * maleK(c) * (1 + 0.1 * roosterLook(c));   // size genes; boys are a bit bigger
const bodyH = (c) => (isBaby(c) ? 16 : SP(c).body * growK(c)) * SP(c).size * smallK(c);
const headH = (c) => (isBaby(c) ? 38 : SP(c).height * growK(c)) * SP(c).size * smallK(c);
const sinkOf = (c) => (SP(c).sink || 10) * c.wet * SP(c).size * (isBaby(c) ? 0.5 : 1);
const canWater = (c) => !!(SP(c).swim || SP(c).wade);
const speedOf = (c) => (isBaby(c) ? SETTINGS.chickSpeed : SETTINGS.henSpeed) * (SP(c).speedK || 1);
const rollGolden = () => Math.random() < SETTINGS.goldenEggChance;
const eggInterval = () => SETTINGS.eggEverySeconds * rand(0.8, 1.25);
const eggValueOf = (breed, golden) => (golden ? SETTINGS.goldenEggValue : SPECIES[BREEDS[breed].species].eggValue);
const babyWord = (key) => BREEDS[key].baby || SPECIES[BREEDS[key].species].baby;
const layBoostOf = (c) => (lookOf(c).layBoost || 1) * (SP(c).layBoost || 1) * flockBoostOf(c);

// How a bird feels, from 0 (grumpy) to 1 (very happy)
function mood(c) {
  const need = Math.min(c.food, c.water);
  return clamp(0.72 * smooth(0.12, 0.55, need) + 0.28 * c.joy + 0.05);
}
function moodText(c) {
  if (c.broody) return ["Keeping her eggs warm", "🥚"];
  if (c.loc !== "yard" && isBedtime()) return ["Fast asleep", "💤"];
  if (c.molt) return ["Shedding her old skin", "🍂"];
  if (c.water < 0.2) return ["Thirsty", "💧"];
  if (c.food < 0.2) return ["Hungry", "🌽"];
  const m = mood(c);
  if (m > 0.72) return ["Happy", "😊"];
  if (m > 0.45) return ["Doing fine", "🙂"];
  return ["A bit grumpy", "😕"];
}


/* ================================================================
   9. THE BIRD BRAIN
   ================================================================
   Every bird has a "state" (what it's doing right now) and a "goal"
   (where it's headed). When it finishes something, think() picks
   what to do next — using that species' favorite activities ("acts").
*/
const INTERRUPTIBLE = new Set(["idle", "walk", "peck", "scratch", "dust", "treatPeck", "chase", "eat", "drink", "preen", "dabble", "display"]);
const TREAT_BUSY = new Set(["carried", "fall", "enter", "exit", "layYard", "song", "petted"]);

function updateNeeds(c, dt) {
  const rate = c.loc === "yard" ? 1 : 0.35;          // sleeping birds need less
  c.food = clamp(c.food - (dt / SETTINGS.hungerSeconds) * rate);
  if (naturalWater()) c.water = 1;                     // ponds and lagoons never run dry
  else c.water = clamp(c.water - (dt / SETTINGS.thirstSeconds) * rate);
  c.joy = clamp(c.joy - dt / 300);
  if (SP(c).swim && isRaining()) c.joy = clamp(c.joy + dt * 0.02);   // ducks LOVE rain
  if (c.growth < 1 && c.food > 0.15 && c.water > 0.15) {
    c.growth = Math.min(1, c.growth + dt / SETTINGS.growUpSeconds);
    if (c.growth >= 1) grewUp(c);
  }
}

function grewUp(c) {
  let msg = `${c.name} is all grown up! ${SP(c).icon}`;
  // Nobody can tell a chick's a boy or a girl until it grows up. Surprise!
  if (!c.sexKnown && !KINDS[kindOf(c)].sterile) {
    const icon = SP(c).icon;
    msg = isRooster(c) ? `${c.name} grew up, and he's a ${sexWord(c)}! ${icon}` : `${c.name} grew up, and she's a ${sexWord(c)}! ${icon}`;
  }
  c.sexKnown = true;
  toast(msg, 3000);
  const sc = scaleAt(c.y);
  if (c.loc === "yard") sparkles(c.x, c.y, 50 * sc, 10, sc);
  Sound.sparkle();
}

// Pick an activity, using the species' favorite "acts" like a weighted spinner
function pickAct(c) {
  const acts = SP(c).acts, ok = [];
  let total = 0;
  for (const k in acts) {
    if (isBaby(c) && (k === "dust" || k === "display" || k === "preen")) continue;
    if ((k === "swim" || k === "wade") && !places.water) continue;
    if (k === "dust" && !places.dust && !F.yard.some((it) => YARD_BY_ID[it.id].dust)) continue;
    if (k === "display" && !isRooster(c)) continue;   // only the boys show off their tails
    ok.push(k);
    total += acts[k];
  }
  let r = Math.random() * total;
  for (const k of ok) { r -= acts[k]; if (r <= 0) return k; }
  return "idle";
}

function think(c) {
  c.pile = null;
  c.perch = null;
  c.bfly = null;
  const S = SP(c);
  // Chickens, quail and friends don't like getting wet — back to shore!
  if (!canWater(c) && inWaterPt(c.x, c.y)) {
    const s = shorePoint(c.x, c.y);
    c.goal = "shore"; c.flapT = 0.6;
    walkTo(c, s.x, s.y, speedOf(c) * 1.3);
    return;
  }
  if (isBedtime()) {
    c.goal = "bed";
    const f = rampFoot();
    walkTo(c, f.x + rand(-8, 8), f.y + rand(0, 10), speedOf(c) * 1.3);
    return;
  }
  if (c.growth >= 1 && c.eggClock <= 0 && canLay(c)) { startLaying(c); return; }
  // Most birds don't like rain, so they go stand under the house or the tree
  if (isRaining() && dislikesRain(c) && Math.random() < 0.75) {
    const s = shelterSpot(c);
    c.goal = "shelter";
    walkTo(c, s.x, s.y, speedOf(c) * 1.2, false);
    return;
  }
  if (!naturalWater() && places.waterer && c.water < 0.45 && F.water > 0.02) { goToTrough(c, "drink"); return; }
  if (c.food < 0.45 && F.feeder > 0.02) { goToTrough(c, "eat"); return; }
  if (isBaby(c) && Math.random() < 0.55) {      // babies love to follow a grown-up around
    const mom = nearestAdult(c);
    if (mom) {
      c.goal = "follow";
      walkTo(c, mom.x - mom.dir * rand(18, 40) * scaleAt(mom.y), mom.y + rand(-10, 14), speedOf(c));
      return;
    }
  }
  if (S.chase) {
    const b = nearestButterfly(c, 260);
    if (b && Math.random() < 0.2) { c.goal = "chase"; c.bfly = b; c.state = "chase"; c.t = rand(2, 3.5); return; }
  }
  if (!isBaby(c) && Math.random() < 0.14) {        // hop up on a perch or the jungle gym!
    const spot = freePerch(c);
    if (spot) { goPerch(c, spot); return; }
  }
  const act = pickAct(c);
  c.goal = null;
  switch (act) {
    case "wander": c.goal = "wander"; wanderNear(c); break;
    case "swim":
    case "wade": { c.goal = "swim"; const p = waterSpot(); walkTo(c, p.x, p.y, speedOf(c)); break; }
    case "peck":
      if (isRooster(c) && c.growth >= 1 && Math.random() < 0.2) { startTidbit(c, true); break; }   // "Ladies! A snack!"
      if (S.swim && c.wet > 0.5) { c.state = "dabble"; c.t = rand(1.5, 3); }   // bottoms up!
      else { c.state = "peck"; c.t = rand(1.2, 3); c.peckT = 0; }
      break;
    case "scratch": c.state = "scratch"; c.t = rand(1, 2.2); c.peckT = 0; break;
    case "dust": {
      c.goal = "dust";
      const s = yardDust() || places.dust, ss = scaleAt(s.y);
      walkTo(c, s.x + rand(-40, 40) * ss, s.y + rand(-8, 10), speedOf(c));
      break;
    }
    case "preen": c.state = "preen"; c.t = rand(1.5, 3.5); break;
    case "display": startDisplay(c); break;
    default: c.state = "idle"; c.t = rand(1, 2.6);
  }
}

// Turkeys and peacocks show off their tail fans
function startDisplay(c) {
  c.state = "display"; c.t = rand(3.5, 6); c.goal = null;
  const pan = panX(c.x);
  Sound.call(c, pan, 0.8);
  if (SP(c).voice === "peacock") Sound.rattle(pan, 0.9);
}

function walkTo(c, x, y, speed, allowWater = canWater(c)) {
  const [tx, ty] = avoidSpots(x, y, allowWater);
  c.tx = tx; c.ty = ty; c.speed = speed || speedOf(c);
  c.state = "walk";
}
function wanderNear(c) {
  const sc = scaleAt(c.y);
  let x = c.x, y = c.y;
  for (let i = 0; i < 6; i++) {
    x = c.x + rand(-200, 200) * sc;
    y = c.y + rand(-90, 90);
    // birds that don't swim pick walks that don't cut across the water
    if (canWater(c) || !places.water || !inWaterPt((x + c.x) / 2, (y + c.y) / 2, 1.05)) break;
  }
  walkTo(c, x, y, speedOf(c));
}
function goToTrough(c, kind) {
  const P = kind === "eat" ? places.feeder : places.waterer, sc = scaleAt(P.y);
  c.goal = kind;
  c.tx = clampX(P.x + rand(-1, 1) * 46 * sc);
  c.ty = clampY(P.y + rand(8, 22) * sc);
  c.speed = speedOf(c) * 1.15;
  c.state = "walk";
}
function nearestAdult(c) {
  const mama = c.momId > 0 && F.birds.find((o) => o.id === c.momId && o.loc === "yard" && !isBaby(o));
  if (mama && Math.random() < 0.8) return mama;     // babies follow their own mama most of all
  let best = null, bd = 1e9;
  const sp = BREEDS[c.breed].species;
  for (const o of F.birds) {
    if (o === c || o.loc !== "yard" || isBaby(o) || BREEDS[o.breed].species !== sp) continue;
    if (o.state === "enter" || o.state === "exit" || o.state === "carried") continue;
    const d = Math.hypot(o.x - c.x, o.y - c.y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
function nearestButterfly(c, range) {
  let best = null, bd = range;
  for (const b of fx.butterflies) {
    const d = Math.hypot(b.x - c.x, b.y - c.y);
    if (d < bd && b.flee <= 0) { bd = d; best = b; }
  }
  return best;
}

// Step toward the target. Returns true when we've arrived.
function moveToward(c, dt) {
  const dx = c.tx - c.x, dy = c.ty - c.y;
  const d = Math.hypot(dx, dy);
  if (d < 3) return true;
  const persp = lerp(0.62, 1.08, depth(c.y));   // far away things move slower on screen
  const swimK = c.wet > 0.5 ? 0.8 : 1;
  const step = Math.min(d, c.speed * persp * swimK * dt);
  c.x += (dx / d) * step;
  c.y += (dy / d) * step;
  c.walkPhase += (step * (isBaby(c) ? 0.45 : 0.3)) / persp;
  if (Math.abs(dx) > 0.6) c.dir = dx > 0 ? 1 : -1;
  c.moving = true;
  return false;
}

function arrive(c) {
  switch (c.goal) {
    case "eat":
    case "drink": {
      const P = c.goal === "eat" ? places.feeder : places.waterer;
      c.state = c.goal; c.peckT = 0; c.t = 0;
      c.dir = P.x >= c.x ? 1 : -1;
      return;
    }
    case "treat":
      if (c.pile && c.pile.bites > 0) {
        c.state = "treatPeck"; c.peckT = 0; c.biteT = rand(0, 0.3); c.dir = c.pile.x >= c.x ? 1 : -1;
        if (isRooster(c) && c.growth >= 1 && Math.random() < 0.7) startTidbit(c, false);   // he calls the hens first
      } else think(c);
      return;
    case "squabble": {
      const r = c.rival;
      c.rival = null;
      if (r && r.loc === "yard" && Math.hypot(r.x - c.x, r.y - c.y) < 90 * scaleAt(c.y) && (r.state === "idle" || canShow(r))) {
        puffUp(c, r); puffUp(r, c);
        Sound.squawk(panX(c.x));
      } else think(c);
      return;
    }
    case "lay":
      if (!F.doorClosed) startEnter(c);
      else { c.goal = "layYard"; c.state = "layYard"; c.t = rand(4, 6); }
      return;
    case "bed": startEnter(c); return;
    case "layYard": c.state = "layYard"; c.t = rand(4, 6); return;
    case "dust": c.state = "dust"; c.t = rand(4, 7); return;
    case "perch": landOnPerch(c); return;
    case "hide":
    case "shelter": c.goal = null; c.state = "idle"; c.t = rand(3, 6); c.flapT = 0.3; return;
    default: {
      const r = Math.random();
      c.goal = null;
      if (SP(c).swim && inWaterPt(c.x, c.y)) {        // floating on the pond
        if (r < 0.4) { c.state = "dabble"; c.t = rand(1.5, 3); }
        else { c.state = "idle"; c.t = rand(1.5, 3.5); }
      } else if (r < 0.5) { c.state = "peck"; c.t = rand(1, 2.5); c.peckT = 0; }
      else if (r < 0.7 && SP(c).acts.scratch) { c.state = "scratch"; c.t = rand(1, 2); c.peckT = 0; }
      else { c.state = "idle"; c.t = rand(0.8, 2.2); }
    }
  }
}

// ---------- Laying eggs ----------
function nestBusy(b, self) {
  return F.birds.some((o) => o !== self && ((o.loc === "nest" && o.nestBox === b) || (o.goal === "lay" && o.nestClaim === b)))
    || F.nestEggs.filter((e) => e.box === b).length >= SETTINGS.nestBoxHolds;
}
function freeNestBox(self) {
  for (let b = 0; b < nestCount(); b++) if (!nestBusy(b, self)) return b;
  return -1;
}
function startLaying(c) {
  const b = F.doorClosed ? -1 : freeNestBox(c);
  if (b >= 0 && Math.random() < 0.88) {
    c.goal = "lay"; c.nestClaim = b;
    const f = rampFoot();
    walkTo(c, f.x + rand(-6, 6), f.y + rand(0, 8), speedOf(c) * 1.1);
  } else {
    // Sometimes a bird picks a secret spot in the grass instead. Egg hunt!
    c.goal = "layYard";
    const sc = scaleAt(c.y);
    walkTo(c, c.x + rand(-140, 140) * sc, c.y + rand(-50, 50), speedOf(c), false);
  }
}
function finishLaying(c) {
  c.laid++;
  game.totalEggs++;
  c.eggClock = eggInterval();
  c.goal = null;
  c.nestClaim = -1;
}
function layerSong(c, pan, v) {
  if (SP(c).voice === "cluck") Sound.eggSong(pan, v); else Sound.call(c, pan, v);
}
function layEggInYard(c) {
  const sc = scaleAt(c.y);
  if (F.yardEggs.length < SETTINGS.maxYardEggs) {
    const [x, y] = avoidSpots(c.x - c.dir * 16 * sc, c.y + 2, false);
    F.yardEggs.push({ id: nextId++, x, y, breed: c.breed, egg: eggLookOf(c), golden: rollGolden(), glint: rand(0, 3) });
  }
  finishLaying(c);
  c.state = "song"; c.t = 1.6;
  layerSong(c, panX(c.x), 0.85);
  notes(c.x, c.y, headH(c) * sc, 4, sc);
}
function layEggInNest(c) {
  F.nestEggs.push({ id: nextId++, box: c.nestBox, breed: c.breed, egg: eggLookOf(c), golden: rollGolden(), mom: c.id });
  finishLaying(c);
  c.state = "nestSong"; c.t = 1.6;
  maybeGoBroody(c);
  if (scene === "coop") {
    const box = room.boxes[c.nestBox] || room.boxes[0];
    layerSong(c, panX(box.x), 1);
    notes(box.x + box.w / 2, box.y + 10, 40, 4, 1);
  } else {
    layerSong(c, panX(places.coop.x), 0.7);
    const sc = scaleAt(places.coop.y);
    notes(places.coop.x, places.coop.y, -houseGeo().roofTop * sc * 0.8, 4, sc);
  }
}

// ---------- Going in and out of the bird house ----------
function startEnter(c) {
  c.state = "enter"; c.enterT = 0; c.ex0 = c.x; c.ey0 = c.y;
}
function updateEnter(c, dt) {
  c.enterT = Math.min(1, c.enterT + dt / 0.9);
  const e = easeInOut(c.enterT), d = coopDoorPt(), sc = scaleAt(places.coop.y);
  c.x = lerp(c.ex0, d.x, e);
  c.y = lerp(c.ey0, d.y, e);
  c.z = e * houseGeo().floorH * sc;
  c.walkPhase += dt * 9;
  c.moving = true;
  c.alpha = 1 - smooth(0.55, 1, c.enterT);
  if (c.enterT >= 1) {
    c.alpha = 1; c.z = 0; c.moving = false;
    if (c.goal === "lay" && !isBedtime()) goNest(c);
    else goRoost(c);
  }
}
function goNest(c) {
  let b = c.nestClaim;
  if (b < 0 || nestBusy(b, c)) b = freeNestBox(c);
  c.nestClaim = -1;
  if (b < 0) { c.pendingYardLay = true; exitCoop(c); return; }
  c.loc = "nest"; c.nestBox = b;
  c.state = "nesting"; c.t = rand(6, 9);
  c.popIn = 1; c.sit = 1;
}
function goRoost(c) {
  c.loc = "coop"; c.nestBox = -1;
  c.roostSlot = freeRoostSlot(c);
  c.state = "roost"; c.goal = null;
  c.wakeAt = rand(0.018, 0.09);
  c.popIn = 1; c.sit = 1; c.wet = 0;
}
function freeRoostSlot(c) {
  const used = new Set(F.birds.filter((o) => o !== c && o.loc === "coop").map((o) => o.roostSlot));
  const n = room.slots.length;
  for (let i = 0; i < n; i++) if (!used.has(i)) return i;
  return 0;
}
function exitCoop(c) {
  const d = coopDoorPt(), f = rampFoot();
  c.loc = "yard"; c.nestBox = -1; c.roostSlot = -1;
  c.state = "exit"; c.enterT = 1;
  c.ex0 = f.x + rand(-8, 8); c.ey0 = f.y + rand(0, 10);
  c.x = d.x; c.y = d.y; c.alpha = 0;
  c.sit = 0; c.sleep = 0; c.dance = false;
  if (!c.pendingYardLay) c.goal = null;
}
function updateExit(c, dt) {
  c.enterT = Math.max(0, c.enterT - dt / 0.9);
  const e = easeInOut(c.enterT), d = coopDoorPt(), sc = scaleAt(places.coop.y);
  c.x = lerp(c.ex0, d.x, e);
  c.y = lerp(c.ey0, d.y, e);
  c.z = e * houseGeo().floorH * sc;
  c.walkPhase += dt * 9;
  c.moving = true;
  c.dir = c.ex0 >= d.x ? 1 : -1;
  c.alpha = 1 - smooth(0.55, 1, c.enterT);
  if (c.enterT <= 0) {
    c.alpha = 1; c.z = 0;
    if (c.pendingYardLay) {
      c.pendingYardLay = false;
      c.goal = "layYard";
      walkTo(c, c.x + rand(40, 200) * sc, c.y + rand(20, 90), speedOf(c), false);
    } else {
      c.goal = "wander";
      walkTo(c, c.x + rand(60, 220) * sc, c.y + rand(20, 90) * sc, speedOf(c));
    }
  }
}

// ---------- One bird, out on the farm ----------
function updateYardBird(c, dt) {
  c.moving = false;
  if (c.molt && Math.random() < dt * 0.2) feathers(c, 1);   // molting: old feathers falling out
  const bedtime = isBedtime();

  // Is it standing in the water?
  const inW = !!places.water && inWaterPt(c.x, c.y);
  const wantWet = inW && c.z < 1 && c.state !== "carried" && c.state !== "enter" && c.state !== "exit" ? 1 : 0;
  c.wet += (wantWet - c.wet) * Math.min(1, dt * 5);
  if (inW && !canWater(c) && INTERRUPTIBLE.has(c.state) && c.goal !== "shore") think(c);

  // The egg clock: happy grown-ups get ready to lay
  if (c.growth >= 1 && canLay(c) && !c.molt && !bedtime && c.goal !== "lay" && c.goal !== "layYard" && c.state !== "carried") {
    const m = mood(c);
    if (m > 0.35) c.eggClock -= dt * (0.6 + 0.8 * m) * layBoostOf(c);
    if (c.eggClock <= 0 && INTERRUPTIBLE.has(c.state) && c.goal !== "bed" && c.goal !== "shore") startLaying(c);
  }
  // Sunset: time to head for the house
  if (bedtime && c.goal !== "bed" && c.goal !== "shore" && INTERRUPTIBLE.has(c.state)) think(c);

  if (!updateRoosterState(c, dt)) switch (c.state) {
    case "idle":
      c.t -= dt;
      c.lookT -= dt;
      if (c.lookT <= 0) { c.lookT = rand(0.8, 2.4); if (Math.random() < 0.35) c.dir *= -1; c.look = rand(-1, 1); }
      if (Math.random() < dt * 0.025) c.flapT = 0.5;
      if (c.t <= 0) think(c);
      break;
    case "walk":
      if (moveToward(c, dt)) arrive(c);
      break;
    case "peck":
      c.peckT += dt; c.t -= dt;
      if (c.t <= 0) think(c);
      break;
    case "scratch":
      c.peckT += dt; c.t -= dt;
      if (c.legKick > 0.85 && !c.kicked) { c.kicked = true; const sc = scaleAt(c.y); puffDust(c.x - c.dir * 18 * sc, c.y, sc, 2); }
      if (c.legKick < 0.2) c.kicked = false;
      if (c.t <= 0) { c.state = "peck"; c.t = rand(0.8, 1.6); c.peckT = 0; }
      break;
    case "dust":
      c.t -= dt;
      c.joy = clamp(c.joy + dt * 0.01);
      if (Math.random() < dt * 5) { const sc = scaleAt(c.y); puffDust(c.x + rand(-14, 14) * sc, c.y, sc, 1); }
      if (c.t <= 0) { c.flapT = 0.7; puffDust(c.x, c.y, scaleAt(c.y), 6); c.goal = null; think(c); }
      break;
    case "preen":
      c.t -= dt;
      if (c.t <= 0) think(c);
      break;
    case "dabble":
      c.t -= dt;
      c.food = clamp(c.food + dt * 0.01);
      if (Math.random() < dt * 2) { const sc = scaleAt(c.y); emit("drop", c.x + c.dir * 10 * sc, c.y, 4 * sc, { vz: rand(40, 80) * sc, vx: rand(-20, 20) * sc, life: 0.6, size: sc * 0.8 }); }
      if (c.t <= 0) think(c);
      break;
    case "display":
      c.t -= dt;
      if (c.t <= 0) think(c);
      break;
    case "eat":
      c.peckT += dt;
      if (F.feeder > 0.001) {
        const amt = Math.min(0.26 * dt, 1 - c.food);
        c.food += amt;
        F.feeder = Math.max(0, F.feeder - amt * feederUse());
        if (c.food >= 0.97) { c.goal = null; think(c); }
      } else {
        c.t += dt;
        if (c.t > 1.2) { c.goal = null; c.state = "idle"; c.t = rand(1, 2); }
      }
      break;
    case "drink":
      c.peckT += dt;
      if (F.water > 0.001) {
        const amt = Math.min(0.3 * dt, 1 - c.water);
        c.water += amt;
        F.water = Math.max(0, F.water - amt * watererUse());
        if (c.water >= 0.97) { c.goal = null; think(c); }
      } else {
        c.t += dt;
        if (c.t > 1.2) { c.goal = null; c.state = "idle"; c.t = rand(1, 2); }
      }
      break;
    case "treatPeck": {
      const pile = c.pile;
      c.peckT += dt;
      if (!pile || pile.bites <= 0) { c.pile = null; c.goal = null; c.state = "idle"; c.t = rand(0.3, 0.9); break; }
      c.biteT += dt;
      if (c.biteT > 0.55) { c.biteT = 0; pile.bites--; c.food = clamp(c.food + 0.04); c.joy = clamp(c.joy + 0.07); }
      break;
    }
    case "chase": {
      const b = c.bfly;
      c.t -= dt;
      if (!b || fx.butterflies.indexOf(b) < 0 || c.t <= 0) { c.bfly = null; c.goal = null; c.state = "idle"; c.t = rand(0.4, 1); break; }
      [c.tx, c.ty] = avoidSpots(b.x, b.y, canWater(c));
      c.speed = SETTINGS.runSpeed * 0.85;
      if (Math.hypot(c.tx - c.x, c.ty - c.y) > 18) moveToward(c, dt);
      else if (c.z <= 0 && b.z < 120 && b.flee <= 0) {
        const sc = scaleAt(c.y);
        c.vz = 250 * sc; c.flapT = 0.5;
        b.flee = 1.4; b.vx = (Math.random() < 0.5 ? -1 : 1) * 80;
        c.t = Math.min(c.t, 0.7);
        if (Math.random() < 0.5) Sound.call(c, panX(c.x), 0.5);
      }
      break;
    }
    case "layYard":
      c.t -= dt;
      if (c.t <= 0) layEggInYard(c);
      break;
    case "song":
      c.t -= dt;
      if (c.t <= 0) { c.goal = null; think(c); }
      break;
    case "petted":
      c.t -= dt;
      if (c.t <= 0) { c.state = "idle"; c.t = rand(0.4, 1.2); }
      break;
    case "perched": updatePerched(c, dt); break;
    case "enter": updateEnter(c, dt); break;
    case "exit": updateExit(c, dt); break;
    // "carried" follows your finger, and "fall" is handled just below
  }

  // Hopping & fluttering down (z = height above the grass)
  if (c.state !== "carried" && c.state !== "enter" && c.state !== "exit" && c.state !== "perched" && (c.z > 0 || c.vz > 0)) {
    const falling = c.state === "fall";
    c.vz -= (falling ? 320 : 1000) * dt;
    if (falling) c.vz = Math.max(c.vz, -170);
    c.z += c.vz * dt;
    if (c.z <= 0) { c.z = 0; c.vz = 0; if (falling) landed(c); }
  }
}

// ---------- One bird, inside its house ----------
function updateInsideBird(c, dt) {
  c.moving = false;
  c.z = 0;
  c.wet = 0;
  c.dance = Music.discoOn && scene === "coop";
  if (c.broody) {                  // a broody hen stays on her eggs, day and night
    c.state = "broody"; c.loc = "nest";
    c.lookT -= dt;
    if (c.lookT <= 0) { c.lookT = rand(1, 3); c.look = rand(-1, 1); }
    return;
  }
  if (c.state === "nesting") {
    c.t -= dt;
    c.lookT -= dt;
    if (c.lookT <= 0) { c.lookT = rand(1, 3); c.look = rand(-1, 1); }
    if (c.t <= 0) layEggInNest(c);
  } else if (c.state === "nestSong") {
    c.t -= dt;
    if (c.t <= 0) { if (isBedtime()) goRoost(c); else exitCoop(c); }
  } else if (c.state === "roost") {
    if (!isBedtime() && game.time >= c.wakeAt && !F.doorClosed) exitCoop(c);
  } else {
    goRoost(c);
  }
}

// ---------- Poses: where the head, legs and tail are right now ----------
function peckCurve(t) {
  const x = t % 0.6;
  return x < 0.15 ? x / 0.15 : x < 0.25 ? 1 : x < 0.45 ? 1 - (x - 0.25) / 0.2 : 0;
}
function updatePose(c, dt) {
  let hd = 0, hu = 0, kick = 0;
  const s = c.state;
  if (s === "peck" || s === "treatPeck" || s === "eat") hd = peckCurve(c.peckT);
  else if (s === "drink") {
    // Dip the beak, then tip the head back to swallow — just like real chickens!
    const x = c.peckT % 1.4;
    hd = x < 0.3 ? x / 0.3 : x < 0.55 ? 1 : x < 0.7 ? 1 - (x - 0.55) / 0.15 : 0;
    hu = x > 0.62 && x < 1.1 ? Math.sin(((x - 0.62) / 0.48) * Math.PI) : 0;
  } else if (s === "scratch") {
    const x = c.peckT % 0.9;
    kick = x < 0.18 ? x / 0.18 : x < 0.34 ? 1 - (x - 0.18) / 0.16 : 0;
    hd = x > 0.45 && x < 0.8 ? 0.6 : 0;
  } else if (s === "song" || s === "nestSong") hu = 0.8;
  else if (s === "crow") hu = c.peckT < 0.45 ? 0.3 : 1;
  else if (s === "guard") hu = 0.9;
  else if (s === "tidbit") hd = 0.45 + 0.45 * Math.sin(c.peckT * 15);
  else if (s === "puff") hd = 0.4;
  else if (s === "chase") hu = 0.35;
  // Flamingos feed with their heads upside-down in the water — slowly
  if (SP(c).wade && s === "peck") hd = 0.85 + Math.sin(c.peckT * 3) * 0.15;

  const k = Math.min(1, dt * 16);
  c.headDown += (hd - c.headDown) * k;
  c.headUp += (hu - c.headUp) * k;
  c.legKick += (kick - c.legKick) * Math.min(1, dt * 22);
  c.tip += ((s === "dabble" ? 1 : 0) - c.tip) * Math.min(1, dt * 5);
  c.preen += ((s === "preen" ? 1 : 0) - c.preen) * Math.min(1, dt * 5);
  c.fan += ((s === "display" ? 1 : 0) - c.fan) * Math.min(1, dt * (s === "display" ? 3 : 2));
  const restLeg = SP(c).wade && !isBaby(c) && (s === "idle" || s === "roost" || s === "nesting");
  c.oneLeg += ((restLeg ? 1 : 0) - c.oneLeg) * Math.min(1, dt * 3);

  if (c.beakOpenT > 0) c.beakOpenT -= dt;
  c.beakOpen = s === "song" || s === "nestSong" ? 0.5 + 0.5 * Math.sin(clock * 18)
    : s === "crow" && c.peckT > 0.45 && c.peckT < 1.9 ? 0.85 : c.beakOpenT > 0 ? 0.8 : 0;

  const wantSit = s === "nesting" || s === "nestSong" || s === "dust" || s === "roost" || s === "layYard" || s === "perched" || s === "broody" ? 1 : 0;
  c.sit += (wantSit - c.sit) * Math.min(1, dt * 5);
  c.sleep += ((s === "roost" && darkness() > 0.35 ? 1 : 0) - c.sleep) * Math.min(1, dt * 3);

  if (c.flapT > 0) c.flapT -= dt;
  if (c.tagT > 0) c.tagT -= dt;
  c.petGlow = Math.max(0, c.petGlow - dt * 0.7);
  c.blinkT -= dt;
  if (c.blinkT <= 0) { c.blink = 0.13; c.blinkT = rand(2, 6); }
  if (c.blink > 0) c.blink -= dt;
  if (c.popIn > 0) c.popIn = Math.max(0, c.popIn - dt * 3);
}

// Gently push birds apart so they don't stand inside each other
function separate(dt) {
  const list = F.birds.filter((c) => c.loc === "yard" && c.sit < 0.5 && c.state !== "carried" && c.state !== "enter" && c.state !== "exit" && c.state !== "fall");
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      const dx = b.x - a.x, dy = (b.y - a.y) * 1.8;
      const d = Math.hypot(dx, dy) || 0.01;
      const min = 24 * scaleAt((a.y + b.y) / 2) * Math.max(SP(a).size, SP(b).size);
      if (d < min) {
        const push = (min - d) * 0.5 * Math.min(1, dt * 8);
        const ux = dx / d, uy = dy / d / 1.8;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
      }
    }
  }
}

function landed(c) {
  c.state = "idle"; c.t = rand(0.6, 1.4);
  c.flapT = 0.4;
  const sc = scaleAt(c.y);
  if (inWaterPt(c.x, c.y)) {
    Sound.splash(panX(c.x));
    for (let i = 0; i < 10; i++) emit("drop", c.x + rand(-10, 10) * sc, c.y, 6 * sc, { vz: rand(80, 160) * sc, vx: rand(-50, 50) * sc, life: 0.8, size: sc });
  } else {
    feathers(c, 2);
    puffDust(c.x, c.y, sc, 4);
  }
  Sound.call(c, panX(c.x), 0.6);
}


/* ================================================================
   10. FARMS YOU'RE NOT VISITING
   ================================================================
   Birds on other farms keep living: they eat from their feeder,
   grow up, and lay eggs into their house. We don't need to draw
   them, so this is much simpler than the full brain above.
*/
function simulateFarm(id, dt) {
  const st = farms[id], natural = naturalWater(id), bed = isBedtime();
  flockCache = {};
  for (const c of st.birds) {
    c.food = clamp(c.food - (dt / SETTINGS.hungerSeconds) * 0.6);
    if (c.food < 0.5 && st.feeder > 0) {
      const amt = Math.min(1 - c.food, st.feeder / feederUse(id));
      c.food += amt;
      st.feeder = Math.max(0, st.feeder - amt * feederUse(id));
    }
    if (natural) c.water = 1;
    else {
      c.water = clamp(c.water - (dt / SETTINGS.thirstSeconds) * 0.6);
      if (c.water < 0.5 && st.water > 0) {
        const amt = Math.min(1 - c.water, st.water / watererUse(id));
        c.water += amt;
        st.water = Math.max(0, st.water - amt * watererUse(id));
      }
    }
    if (c.growth < 1 && c.food > 0.15 && c.water > 0.15) c.growth = Math.min(1, c.growth + dt / SETTINGS.growUpSeconds);
    if (!c.broody) c.loc = bed ? "coop" : "yard";
    if (c.growth >= 1 && !bed && canLay(c) && !c.broody && !c.molt) {
      const m = mood(c);
      if (m > 0.35) c.eggClock -= dt * (0.6 + 0.8 * m) * layBoostOf(c);
      if (c.eggClock <= 0) {
        c.eggClock = eggInterval();
        c.laid++;
        game.totalEggs++;
        const egg = eggLookOf(c);
        if (!addNestEggTo(id, c.breed, rollGolden(), egg, c.id)) addYardEggTo(id, c.breed, rollGolden(), egg);
      }
    }
  }
}
function addNestEggTo(id, breed, golden, egg, mom) {
  const st = farms[id];
  for (let b = 0; b < nestCount(id); b++) {
    if (st.nestEggs.filter((e) => e.box === b).length < SETTINGS.nestBoxHolds) {
      st.nestEggs.push({ id: nextId++, box: b, breed, egg, golden, mom });
      return true;
    }
  }
  return false;
}
function addYardEggTo(id, breed, golden, egg) {
  const st = farms[id], P = placesFor(id);
  if (st.yardEggs.length >= SETTINGS.maxYardEggs) return false;
  let x = 0, y = 0;
  for (let i = 0; i < 8; i++) {
    x = rand(80, view.W - 80);
    y = rand(groundTop() + 30, groundBottom() - 20);
    if (!inWaterPt(x, y, 1.15, P)) break;
  }
  st.yardEggs.push({ id: nextId++, x, y, breed, egg, golden, glint: rand(0, 3) });
  return true;
}
// Put a new bird on any farm (a chick you bought, or a welcome present)
function addBirdToFarm(id, breed, growth, sex) {
  const st = farms[id], P = placesFor(id), sc = scaleAt(P.coop.y), geo = houseGeo(id);
  const c = makeBird({
    breed, growth, sex, food: 0.9, water: 0.9, joy: 0.8,
    x: clampX(P.coop.x + (geo.halfW + rand(20, 120)) * sc), y: clampY(P.coop.y + rand(40, 100) * sc),
  });
  c.loc = isBedtime() ? "coop" : "yard";
  st.birds.push(c);
  return c;
}


/* ================================================================
   11. EVERYTHING ELSE THAT MOVES
   ================================================================ */
// ---------- Particles: hearts, feathers, dust, sparkles, music notes ----------
function emit(kind, x, y, z, o = {}) {
  if (fx.particles.length > (reduceMotion ? 80 : 260)) return null;
  const p = Object.assign({ kind, x, y, z, vx: 0, vy: 0, vz: 0, life: 1, size: 1, rot: 0, vr: 0, color: null, scene }, o);
  p.max = p.life;
  fx.particles.push(p);
  return p;
}
function puffDust(x, y, sc, n) {
  for (let i = 0; i < n; i++) emit("dust", x + rand(-8, 8) * sc, y + rand(-3, 3) * sc, rand(0, 6) * sc, { vz: rand(10, 30) * sc, vx: rand(-20, 20) * sc, life: rand(0.5, 0.9), size: rand(4, 8) * sc });
}
function hearts(x, y, z, sc) {
  emit("heart", x + rand(-10, 10) * sc, y, z, { vz: 45 * sc, vx: rand(-15, 15) * sc, life: 1.1, size: rand(7, 10) * sc });
}
function feathers(c, n) {
  const sc = c.loc === "yard" ? scaleAt(c.y) : 1;
  const col = isBaby(c) ? lookOf(c).chick : lookOf(c).body;
  for (let i = 0; i < n; i++) emit("feather", c.x + rand(-10, 10) * sc, c.y, c.z + 30 * sc, { vz: rand(20, 60) * sc, vx: rand(-40, 40) * sc, life: 1.6, rot: rand(TAU), vr: rand(-4, 4), size: 6 * sc, color: col });
}
function sparkles(x, y, z, n, sc, color) {
  for (let i = 0; i < n; i++) emit("sparkle", x + rand(-30, 30) * sc, y, z + rand(-20, 30) * sc, { vz: rand(-10, 30) * sc, vx: rand(-30, 30) * sc, life: rand(0.5, 1), size: rand(4, 8) * sc, color: color || "#FFF6C8" });
}
function notes(x, y, z, n, sc) {
  for (let i = 0; i < n; i++) emit("note", x + rand(-18, 18) * sc, y, z + i * 6 * sc, { vz: rand(30, 50) * sc, vx: rand(-15, 15) * sc, life: 1.3 + i * 0.1, size: sc, text: pick(["♪", "♫"]) });
}
function confetti(x, y, z, n, sc) {
  const cols = ["#F2C14E", "#C8452D", "#7FB54A", "#8FD3F4", "#F5BFCB", "#FFFFFF"];
  for (let i = 0; i < n; i++) emit("confetti", x, y, z, { vz: rand(120, 260) * sc, vx: rand(-90, 90) * sc, vy: rand(-12, 12) * sc, life: rand(1.2, 1.8), rot: rand(TAU), vr: rand(-8, 8), size: rand(3, 5) * sc, color: pick(cols) });
}
function plusText(x, y, z, text, sc) {
  emit("plus", x, y, z, { vz: 55 * sc, life: 1.2, size: sc, text });
}

function updateParticles(dt) {
  for (const p of fx.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.rot += p.vr * dt;
    switch (p.kind) {
      case "heart": p.vx *= 0.98; break;
      case "note": p.vx = Math.sin(p.life * 6) * 12 * p.size; break;
      case "zzz": p.vx = Math.sin(p.life * 3) * 8; break;
      case "plus": p.vz *= 0.97; break;
      case "feather":
        p.vz = Math.max(-18, p.vz - 120 * dt); p.vx *= 0.97;
        if (p.z < 0) { p.z = 0; p.vz = 0; p.vx = 0; p.vr = 0; }
        break;
      case "dust": p.size += dt * 8; p.vz *= 0.95; break;
      case "grain": case "drop": case "confetti":
        p.vz -= 500 * dt;
        if (p.z < 0) { p.z = 0; p.vz *= -0.25; p.vx *= 0.5; p.vy *= 0.5; }
        break;
    }
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
}

// ---------- Treats (scratch grains) ----------
function updateGrains(dt) {
  for (const p of fx.grains) p.t += dt;
  fx.grains = fx.grains.filter((p) => p.bites > 0 && p.t < 60);
}

// ---------- Butterflies (day) ----------
function newButterfly() {
  const left = Math.random() < 0.5;
  return {
    x: left ? -30 : view.W + 30, y: rand(groundTop() + 40, groundBottom() - 60),
    z: rand(40, 90), alt: rand(40, 90), speed: rand(40, 70), turn: left ? 0 : Math.PI,
    vx: 0, vy: 0, dir: left ? 1 : -1, t: rand(10), ph: rand(TAU), flapSpeed: rand(14, 20),
    rest: 0, flee: 0, color: pick(["#FFB84C", "#FF7EB6", "#7FB8FF", "#FFFFFF", "#FFE066"]),
  };
}
function updateButterflies(dt) {
  const day = darkness() < 0.3;
  if (day && scene === "yard" && fx.butterflies.length < 2 && Math.random() < dt * 0.3) fx.butterflies.push(newButterfly());
  for (const b of fx.butterflies) {
    b.t += dt;
    if (b.flee > 0) {
      b.flee -= dt;
      b.z += 90 * dt;
      b.x += b.vx * 2 * dt;
    } else if (b.rest > 0) {
      b.rest -= dt;
      b.z = Math.max(0, b.z - 45 * dt);
    } else {
      b.turn += rand(-1, 1) * dt * 2.2;
      if (b.y < groundTop() + 20) b.turn = Math.PI / 2 + rand(-0.5, 0.5);
      if (b.y > groundBottom() - 30) b.turn = -Math.PI / 2 + rand(-0.5, 0.5);
      if (!day) b.turn = b.x < view.W / 2 ? Math.PI : 0;      // head home at night
      b.vx = Math.cos(b.turn) * b.speed;
      b.vy = Math.sin(b.turn) * b.speed * 0.35;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z = lerp(b.z, b.alt + Math.sin(b.t * 2.2) * 10, Math.min(1, dt * 2));
      if (day && Math.random() < dt * 0.04 && !inWaterPt(b.x, b.y)) b.rest = rand(2, 4);
    }
    if (Math.abs(b.vx) > 1) b.dir = b.vx > 0 ? 1 : -1;
  }
  fx.butterflies = fx.butterflies.filter((b) => b.x > -60 && b.x < view.W + 60 && b.z < 360);
}

// ---------- Fireflies (night) ----------
function updateFireflies(dt) {
  const want = darkness() > 0.55 && scene === "yard" ? 16 : 0;
  if (fx.fireflies.length < want && Math.random() < dt * 4) {
    fx.fireflies.push({ x: rand(view.W), y: rand(groundTop(), view.H - 20), z: rand(20, 90), ph: rand(TAU), vx: rand(-12, 12), vy: rand(-6, 6), life: 1, boost: 0 });
  }
  for (const f of fx.fireflies) {
    f.ph += dt;
    f.vx = clamp(f.vx + rand(-20, 20) * dt, -20, 20);
    f.vy = clamp(f.vy + rand(-10, 10) * dt, -8, 8);
    f.x += f.vx * dt;
    f.y = clamp(f.y + f.vy * dt, groundTop() - 40, view.H - 10);
    f.z = clamp(f.z + Math.sin(f.ph * 1.3) * 8 * dt, 10, 120);
    if (f.boost > 0) f.boost -= dt;
    if (want === 0) f.life -= dt * 0.5;
  }
  fx.fireflies = fx.fireflies.filter((f) => f.life > 0 && f.x > -40 && f.x < view.W + 40);
}

function updateClouds() {}

// ---------- New babies arrive in a little crate ----------
function updateCrates(dt) {
  for (const cr of fx.crates) {
    cr.t += dt;
    if (!cr.opened && cr.t >= 1.1) {
      cr.opened = true;
      const sc = scaleAt(cr.y);
      const c = makeBird({ breed: cr.breed, sex: cr.sex, geno: marketGeno(cr.breed, cr.sex || "hen"), x: cr.x + 18 * sc, y: cr.y + 6, growth: 0.12, food: 0.9, water: 0.9, joy: 0.8 });
      c.vz = 190 * sc; c.tagT = 3.5; c.state = "idle"; c.t = 1;
      F.birds.push(c);
      Sound.call(c, panX(cr.x));
      confetti(cr.x, cr.y, 40 * sc, 16, sc);
      save();
    }
  }
  fx.crates = fx.crates.filter((cr) => cr.t < 3.4);
}

// ---------- Eggs flying into your basket ----------
function updateFlyers(dt) {
  for (const f of fx.flyers) {
    f.t += dt;
    if (f.t >= f.dur && !f.done) {
      f.done = true;
      Sound.chime();
      if (f.golden) Sound.golden();
    }
  }
  if (fx.flyers.some((f) => f.done)) {
    fx.flyers = fx.flyers.filter((f) => !f.done);
    updateHud();
    bumpBasket();
  }
}

// ---------- Sparkly decorations, music notes, sleepy Zzz's ----------
function updateSceneFx(dt) {
  if (scene === "coop") {
    for (const d of F.decor) {
      if (d.bounce > 0) d.bounce = Math.max(0, d.bounce - dt);
      const def = DECOR_BY_ID[d.id], r = decorRect(d);
      if (def.sparkle && Math.random() < dt * 0.9) emit("sparkle", r.cx + rand(-0.4, 0.4) * r.size, r.cy + rand(-0.4, 0.4) * r.size, 0, { life: 0.8, size: rand(4, 7), color: "#FFF4C2" });
      if (def.toy === "radio" && Music.radioOn && Math.random() < dt * 2) emit("note", r.cx + rand(-10, 10), r.cy, r.size * 0.4, { vz: 40, life: 1.4, size: 1.1, text: pick(["♪", "♫"]) });
    }
    for (const e of F.nestEggs) if (e.golden && Math.random() < dt * 1.5) { const p = nestEggPos(e); emit("sparkle", p.x + rand(-12, 12), p.y, rand(8, 30), { life: 0.7, size: rand(3, 6), color: "#FFF1A8" }); }
    for (const c of F.birds) {
      if (c.loc === "coop" && c.sleep > 0.8 && Math.random() < dt * 0.6) { const p = insidePos(c); emit("zzz", p.x + 8, p.y, 44, { vz: 22, life: 2.2, size: 1 }); }
    }
  } else if (darkness() > 0.5 && F.birds.some((c) => c.loc === "coop") && Math.random() < dt * 0.7) {
    const sc = scaleAt(places.coop.y), g0 = houseGeo().glows[0];
    emit("zzz", places.coop.x + g0[0] * sc, places.coop.y, -g0[1] * sc + 10, { vz: 18 * sc, life: 2.4, size: sc });
  }
}

// ---------- Background sounds: birds by day, crickets by night ----------
let ambientT = 2, callT = 5;
function updateAmbient(dt) {
  if (!Sound.ready) return;
  ambientT -= dt;
  if (ambientT <= 0) {
    const d = darkness();
    if (scene === "yard" && d < 0.5) { Sound.tweet(); ambientT = rand(2.5, 7); }
    else if (d > 0.6) { Sound.cricket(); ambientT = rand(0.35, 1.1); }
    else ambientT = 1;
  }
  callT -= dt;
  if (callT <= 0) {
    callT = rand(3.5, 9);
    const awake = F.birds.filter((c) => c.loc === "yard" && c.state !== "enter" && c.state !== "exit");
    if (scene === "yard" && awake.length) {
      const c = pick(awake);
      Sound.call(c, panX(c.x), 0.45);
      c.beakOpenT = 0.25;
    }
  }
}

// ---------- Big moments in the day ----------
function timeEvents(prev, t) {
  const B = farms.backyard;
  if (B.doorClosed && !isBedtime(t)) {
    B.doorClosed = false;
    if (game.farm === "backyard") Sound.thunk();
    const hens = B.birds.filter((c) => c.growth >= 1 && canLay(c));
    const hen = hens.length ? pick(hens) : null;
    if (game.farm === "backyard") dawnChorus();
    if (hen && addNestEggTo("backyard", hen.breed, false, eggLookOf(hen), hen.id)) {
      if (started) toast("Good morning! 🌅 A thank-you egg is waiting for you.", 3200);
    } else if (started) toast("Good morning! 🌅");
  } else if (prev < 0.03 && t >= 0.03 && started) {
    toast("Good morning! 🌅");
    dawnChorus();
  }
  if (prev < 0.7 && t >= 0.7 && started) toast("🌇 The sun is setting. The dinosaurs will head to bed soon.", 3200);
}


/* ================================================================
   12. PAINTING: SKY, FARMS, HOUSES, TREES, WATER
   ================================================================ */

// Each farm's colors and scenery
const SCENERY = {
  backyard: {
    hill1: "#B6D99C", hill2: "#9FCB7C", trees: "#79AE59", treeHi: "#93C46E",
    g: ["#AAD56F", "#8DC455", "#6BAA3B"], tuft: ["#6FA84A", "#7DB957", "#5E9A3C", "#8BC663"],
    flowers: ["#FFFFFF", "#FFF3A6", "#FFD1E3"], flowerCount: 70, tufts: 900,
    dirt: "#C9A36B", fence: "wood", far: "barn",
  },
  pond: {
    hill1: "#B3D6A6", hill2: "#96C68A", trees: "#6FA768", treeHi: "#8CBF7E",
    g: ["#A5D47A", "#86C05A", "#64A63E"], tuft: ["#5E9E40", "#71B04E", "#4E8E36", "#85C35E"],
    flowers: ["#FFFFFF", "#FFE680"], flowerCount: 50, tufts: 800,
    dirt: "#B8A06E", fence: null, far: "birches",
    water: { deep: "#3D8FC0", shallow: "#7CC7E6", rim: "#B99C6A", rimW: 0.08 },
  },
  meadow: {
    hill1: "#C9DE9A", hill2: "#AFD07A", trees: "#86B45A", treeHi: "#A2C972",
    g: ["#C8DC7C", "#A9CD5E", "#84B443"], tuft: ["#8DB64E", "#A2C55C", "#7AA543", "#C2C86A"],
    flowers: ["#FFFFFF", "#FFD84C", "#F28AB0", "#A98CF2", "#FF8A5C", "#7FB8FF"], flowerCount: 320, tufts: 1200,
    dirt: "#C9A36B", fence: "rail", far: "bales",
  },
  lagoon: {
    hill1: "#9FD6C0", hill2: "#7CC4A6", trees: "#4FA67A", treeHi: "#6DBE92",
    g: ["#A9DB84", "#86C766", "#5DAE4A"], tuft: ["#5FA848", "#7BC158", "#4E9A3C", "#8FD06A"],
    flowers: ["#FF5A6E", "#FF8FB1", "#FFD166"], flowerCount: 60, tufts: 700,
    dirt: "#E6D2A0", fence: null, far: "mountains",
    water: { deep: "#1FB5B8", shallow: "#A6EDE3", rim: "#EBD8A4", rimW: 0.16 },
  },
};

// ---------- Things we paint once and reuse ----------
function buildStars() {}
function buildBlades() {}
function buildClouds() {}


// The farm's ground, hills, fence and grass — painted once into bgCanvas
function buildBackground() {}

// ---------- The sky (its own canvas, behind the farm) ----------
function drawSky() {}


// ---------- The farm you're visiting ----------


// ---------- Bird houses ----------
function drawHouse(g, id, tier, d, closed) {
  if (id !== "backyard") {        // other farms' houses grow bigger (and fancier) when you upgrade them
    const k = houseScale(tier || 1);
    g.save(); g.scale(k, k);
    if (id === "pond") duckHouse(g, d); else if (id === "meadow") hutch(g, d); else pavilion(g, d);
    g.restore();
    houseExtras(g, id, tier || 1);
  } else if (tier === 1) coopT1(g, d, closed);
  else if (tier === 2) coopT2(g, d, closed);
  else coopT3(g, d, closed);
}
function drawCoopWindow(g, x, y, w, h, d, frame) {
  const lit = d > 0.3;
  g.fillStyle = lit ? mix("#BFE3F2", "#FFD27A", clamp((d - 0.3) / 0.4)) : "#BFE3F2";
  roundRect(g, x, y, w, h, 3); g.fill();
  if (!lit) {
    g.fillStyle = "rgba(255,255,255,.55)";
    g.beginPath(); g.moveTo(x + 3, y + h - 3); g.lineTo(x + w * 0.55, y + 3); g.lineTo(x + w * 0.8, y + 3); g.lineTo(x + w * 0.25, y + h - 3); g.closePath(); g.fill();
  }
  g.strokeStyle = frame || "#F4EADB";
  g.lineWidth = 3.5;
  roundRect(g, x, y, w, h, 3); g.stroke();
  g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke();
}
function archWindow(g, cx, top, w, h, d) {
  const x = cx - w / 2;
  const path = () => { g.beginPath(); g.moveTo(x, top + h); g.lineTo(x, top + w / 2); g.arc(cx, top + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, top + h); g.closePath(); };
  path();
  g.fillStyle = d > 0.3 ? mix("#CFE9F7", "#FFD98A", clamp((d - 0.3) / 0.4)) : "#CFE9F7";
  g.fill();
  g.strokeStyle = "#E6B23A"; g.lineWidth = 3.5; path(); g.stroke();
  g.lineWidth = 2; g.beginPath(); g.moveTo(cx, top + 2); g.lineTo(cx, top + h); g.stroke();
}
function drawCoopDoor(g, cx, bottom, w, h, d, closed, arch, frame) {
  const x = cx - w / 2, y = bottom - h;
  const path = () => {
    if (arch) { g.beginPath(); g.moveTo(x, bottom); g.lineTo(x, y + w / 2); g.arc(cx, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, bottom); g.closePath(); }
    else roundRect(g, x, y, w, h, 5);
  };
  path();
  if (closed) {
    g.fillStyle = "#8A5A36"; g.fill();
    g.save(); path(); g.clip();
    g.strokeStyle = "rgba(60,35,15,.4)"; g.lineWidth = 1.5;
    for (let k = x + 8; k < x + w; k += 8) { g.beginPath(); g.moveTo(k, y); g.lineTo(k, bottom); g.stroke(); }
    g.strokeStyle = "#F4EADB"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x + 3, y + 8); g.lineTo(x + w - 3, bottom - 4); g.moveTo(x + w - 3, y + 8); g.lineTo(x + 3, bottom - 4); g.stroke();
    g.restore();
  } else {
    const gr = g.createLinearGradient(0, y, 0, bottom);
    gr.addColorStop(0, "#23150C");
    gr.addColorStop(1, "#4A2E1A");
    g.fillStyle = gr; g.fill();
    if (d > 0.3) { g.fillStyle = `rgba(255,170,80,${0.4 * d})`; path(); g.fill(); }
  }
  g.strokeStyle = frame || "#F4EADB"; g.lineWidth = 3; path(); g.stroke();
}
function drawRamp(g, cx, top, len, fancy) {
  g.fillStyle = fancy ? "#D8354A" : "#B98555";
  g.beginPath(); g.moveTo(cx - 12, top); g.lineTo(cx + 12, top); g.lineTo(cx + 19, len); g.lineTo(cx - 19, len); g.closePath(); g.fill();
  if (fancy) {
    g.strokeStyle = "#E6B23A"; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(cx - 12, top); g.lineTo(cx - 19, len); g.moveTo(cx + 12, top); g.lineTo(cx + 19, len); g.stroke();
  } else {
    g.strokeStyle = "rgba(90,55,30,.55)"; g.lineWidth = 2;
    for (let k = 1; k < 6; k++) { const y = lerp(top, len, k / 6), hw = lerp(12, 19, k / 6); g.beginPath(); g.moveTo(cx - hw, y); g.lineTo(cx + hw, y); g.stroke(); }
  }
}
function flowerBox(g, x, y, w) {
  g.fillStyle = "#3E7A2E";
  for (let k = 0; k < w; k += 7) { circle(g, x + 4 + k, y - 2, 3.2); g.fill(); }
  const cols = ["#F2C14E", "#F28AB0", "#FFFFFF"];
  for (let k = 0; k < w - 4; k += 8) { g.fillStyle = cols[(k / 8) % 3]; circle(g, x + 6 + k, y - 5, 2.6); g.fill(); }
  g.fillStyle = "#7A5134"; g.fillRect(x, y, w, 9);
}
function gableLines(g, x0, x1, bottom, topAt, color) {
  g.strokeStyle = color; g.lineWidth = 1.5;
  for (let x = x0; x < x1; x += 14) { g.beginPath(); g.moveTo(x, bottom); g.lineTo(x, topAt(x)); g.stroke(); }
}

function coopT1(g, d, closed) {
  const wall = "#D9A066", wallDark = "#B97F48";
  g.fillStyle = "#5E4029"; g.fillRect(-64, -38, 8, 38); g.fillRect(56, -38, 8, 38);
  g.fillStyle = "#7A5134"; g.fillRect(-80, -42, 160, 9);
  const wg = g.createLinearGradient(-76, 0, 76, 0);
  wg.addColorStop(0, wallDark); wg.addColorStop(0.5, wall); wg.addColorStop(1, "#E6B47C");
  g.fillStyle = wg;
  g.fillRect(-76, -124, 152, 84);
  g.beginPath(); g.moveTo(-76, -123); g.lineTo(0, -168); g.lineTo(76, -123); g.closePath(); g.fill();
  gableLines(g, -62, 76, -40, (x) => -123 - 45 * (1 - Math.abs(x) / 76), "rgba(110,70,35,.28)");
  g.fillStyle = "#F4EADB"; g.fillRect(-79, -126, 6, 88); g.fillRect(73, -126, 6, 88); g.fillRect(-79, -44, 158, 5);
  g.lineJoin = "round"; g.lineCap = "round";
  g.strokeStyle = "#7E2A1C"; g.lineWidth = 18;
  g.beginPath(); g.moveTo(-92, -113); g.lineTo(0, -176); g.lineTo(92, -113); g.stroke();
  g.strokeStyle = "#C24A33"; g.lineWidth = 13;
  g.beginPath(); g.moveTo(-92, -116); g.lineTo(0, -179); g.lineTo(92, -116); g.stroke();
  g.fillStyle = "#5B3A24"; circle(g, 0, -142, 8); g.fill();
  g.strokeStyle = "#F4EADB"; g.lineWidth = 2.5; g.stroke();
  drawCoopWindow(g, -50, -106, 30, 28, d);
  // the little nest box sticking out the side (real coops have these!)
  g.fillStyle = wallDark; g.fillRect(76, -106, 28, 46);
  g.fillStyle = "#C24A33";
  g.beginPath(); g.moveTo(74, -104); g.lineTo(108, -114); g.lineTo(108, -104); g.closePath(); g.fill();
  drawCoopDoor(g, 24, -42, 32, 50, d, closed);
  drawRamp(g, 24, -42, 28, false);
}

function coopT2(g, d, closed) {
  g.fillStyle = "#5E4029"; g.fillRect(-104, -46, 9, 46); g.fillRect(96, -46, 9, 46);
  g.fillStyle = "#6E4A2E"; g.fillRect(-126, -50, 252, 10);
  const wg = g.createLinearGradient(-120, 0, 120, 0);
  wg.addColorStop(0, "#9C2F22"); wg.addColorStop(0.55, "#B83B2C"); wg.addColorStop(1, "#C94B3A");
  g.fillStyle = wg;
  g.fillRect(-120, -164, 240, 118);
  g.beginPath(); g.moveTo(-120, -163); g.lineTo(-96, -207); g.lineTo(0, -232); g.lineTo(96, -207); g.lineTo(120, -163); g.closePath(); g.fill();
  gableLines(g, -108, 120, -48, (x) => {
    const ax = Math.abs(x);
    return ax > 96 ? -163 - (120 - ax) / 24 * 44 : -207 - (96 - ax) / 96 * 25;
  }, "rgba(60,15,10,.22)");
  g.strokeStyle = "#F4EFE6"; g.lineWidth = 6; g.strokeRect(-120, -164, 240, 116);
  g.lineJoin = "round"; g.lineCap = "round";
  const roof = (off) => { g.beginPath(); g.moveTo(-136, -154 + off); g.lineTo(-102, -212 + off); g.lineTo(0, -240 + off); g.lineTo(102, -212 + off); g.lineTo(136, -154 + off); g.stroke(); };
  g.strokeStyle = "#3F3B3A"; g.lineWidth = 20; roof(3);
  g.strokeStyle = "#5E5856"; g.lineWidth = 14; roof(0);
  g.fillStyle = "#8E2A1F"; g.fillRect(-24, -208, 48, 38);
  g.strokeStyle = "#F4EFE6"; g.lineWidth = 3;
  g.strokeRect(-24, -208, 48, 38);
  g.beginPath(); g.moveTo(-24, -208); g.lineTo(24, -170); g.moveTo(24, -208); g.lineTo(-24, -170); g.stroke();
  g.strokeStyle = "#F2CD6B"; g.lineWidth = 2;
  g.beginPath(); for (let k = -18; k <= 18; k += 5) { g.moveTo(k, -170); g.lineTo(k + 3, -163); } g.stroke();
  drawCoopWindow(g, -92, -130, 38, 34, d);
  drawCoopWindow(g, -38, -130, 38, 34, d);
  flowerBox(g, -95, -94, 44);
  flowerBox(g, -41, -94, 44);
  drawCoopDoor(g, 46, -50, 46, 74, d, closed);
  drawRamp(g, 46, -50, 32, false);
  g.strokeStyle = "#2F2A24"; g.fillStyle = "#2F2A24"; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(0, -240); g.lineTo(0, -268); g.moveTo(-14, -258); g.lineTo(14, -258); g.stroke();
  ellipse(g, 0, -274, 9, 6); g.fill();
  circle(g, 8, -281, 3.6); g.fill();
  g.beginPath(); g.moveTo(-8, -276); g.lineTo(-16, -286); g.lineTo(-5, -280); g.closePath(); g.fill();
}

function coopT3(g, d, closed) {
  const gold = "#E6B23A", blue = "#7C9BE6";
  g.fillStyle = "#C9971F"; g.fillRect(-132, -44, 9, 44); g.fillRect(124, -44, 9, 44);
  g.fillStyle = gold; g.fillRect(-156, -48, 312, 9);
  turret(g, -158, d); turret(g, 158, d);
  const wg = g.createLinearGradient(0, -160, 0, -44);
  wg.addColorStop(0, "#FFF8EA"); wg.addColorStop(1, "#F7E6C8");
  g.fillStyle = wg; g.fillRect(-130, -164, 260, 118);
  g.fillStyle = "#F5BFCB"; g.fillRect(-130, -86, 260, 40);
  g.fillStyle = gold; g.fillRect(-130, -88, 260, 4); g.fillRect(-134, -168, 268, 7);
  archWindow(g, -81, -142, 30, 46, d);
  archWindow(g, 81, -142, 30, 46, d);
  drawCoopDoor(g, 0, -48, 48, 80, d, closed, true, gold);
  g.fillStyle = wg; g.fillRect(-88, -250, 176, 84);
  archWindow(g, -44, -238, 28, 42, d);
  archWindow(g, 44, -238, 28, 42, d);
  g.fillStyle = "#F28AB0"; drawHeart(g, 0, -222, 9);
  g.strokeStyle = gold; g.lineWidth = 3;
  g.beginPath(); g.moveTo(-104, -168); g.lineTo(104, -168); g.moveTo(-104, -184); g.lineTo(104, -184);
  for (let x = -100; x <= 100; x += 12) { g.moveTo(x, -168); g.lineTo(x, -184); }
  g.stroke();
  g.fillStyle = blue; g.beginPath(); g.ellipse(0, -250, 96, 54, 0, Math.PI, 0); g.fill();
  g.fillStyle = "rgba(255,255,255,.25)"; ellipse(g, -32, -276, 26, 13, -0.4); g.fill();
  g.strokeStyle = gold; g.lineWidth = 5; g.beginPath(); g.moveTo(-98, -250); g.lineTo(98, -250); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.moveTo(0, -304); g.lineTo(0, -336); g.stroke();
  g.fillStyle = gold; circle(g, 0, -304, 5); g.fill();
  flag(g, 0, -336, "#E8445A");
  drawRamp(g, 0, -48, 42, true);
}
function turret(g, x, d) {
  const gold = "#E6B23A";
  g.fillStyle = "#FFF3DC"; g.fillRect(x - 23, -224, 46, 176);
  g.fillStyle = gold;
  for (const y of [-224, -152, -88]) g.fillRect(x - 25, y, 50, 5);
  archWindow(g, x, -200, 16, 30, d);
  g.fillStyle = "#7C9BE6";
  g.beginPath(); g.moveTo(x - 31, -220); g.lineTo(x, -288); g.lineTo(x + 31, -220); g.closePath(); g.fill();
  g.strokeStyle = gold; g.lineWidth = 3;
  g.beginPath(); g.moveTo(x - 31, -220); g.lineTo(x + 31, -220); g.moveTo(x, -288); g.lineTo(x, -308); g.stroke();
  flag(g, x, -308, x < 0 ? "#F2C14E" : "#7FB54A");
}
function flag(g, x, y, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 0; i <= 6; i++) { const t = i / 6; g.lineTo(x + t * 26, y + Math.sin(clock * 5 - t * 4) * 3 * t); }
  for (let i = 6; i >= 0; i--) { const t = i / 6; g.lineTo(x + t * 26, y + 12 + Math.sin(clock * 5 - t * 4) * 3 * t); }
  g.closePath();
  g.fill();
}

// A little blue A-frame duck house by the pond
function duckHouse(g, d) {
  g.fillStyle = "#5E4029"; g.fillRect(-52, -20, 7, 20); g.fillRect(45, -20, 7, 20);
  g.fillStyle = "#7A5134"; g.fillRect(-64, -24, 128, 7);
  const wg = g.createLinearGradient(-60, 0, 60, 0);
  wg.addColorStop(0, "#6FA8CC"); wg.addColorStop(1, "#A9D6EC");
  g.fillStyle = wg;
  g.beginPath(); g.moveTo(-60, -22); g.lineTo(0, -110); g.lineTo(60, -22); g.closePath(); g.fill();
  g.strokeStyle = "rgba(40,80,110,.25)"; g.lineWidth = 1.4;
  for (let y = -34; y > -104; y -= 10) { const hw = 60 * (1 - (-22 - y) / 88); g.beginPath(); g.moveTo(-hw, y); g.lineTo(hw, y); g.stroke(); }
  g.lineJoin = "round"; g.lineCap = "round";
  g.strokeStyle = "#35607E"; g.lineWidth = 13;
  g.beginPath(); g.moveTo(-72, -16); g.lineTo(0, -120); g.lineTo(72, -16); g.stroke();
  g.strokeStyle = "#F4EFE6"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(-66, -18); g.lineTo(0, -112); g.lineTo(66, -18); g.stroke();
  // round window like a boat porthole
  g.fillStyle = d > 0.3 ? mix("#CFE9F7", "#FFD98A", clamp((d - 0.3) / 0.4)) : "#CFE9F7";
  circle(g, 0, -70, 9); g.fill();
  g.strokeStyle = "#F4EFE6"; g.lineWidth = 3; circle(g, 0, -70, 9); g.stroke();
  drawCoopDoor(g, 0, -24, 30, 34, d, false, true);
  drawRamp(g, 0, -24, 22, false);
}

// A long wooden hutch with a wire-mesh front, for the meadow birds
function hutch(g, d) {
  g.fillStyle = "#5E4029"; for (const x of [-108, -2, 100]) g.fillRect(x, -26, 8, 26);
  g.fillStyle = "#7A5134"; g.fillRect(-116, -30, 232, 8);
  const wg = g.createLinearGradient(0, -104, 0, -30);
  wg.addColorStop(0, "#D6A970"); wg.addColorStop(1, "#B98755");
  g.fillStyle = wg; g.fillRect(-110, -104, 220, 76);
  g.strokeStyle = "rgba(100,60,30,.3)"; g.lineWidth = 1.5;
  for (let y = -94; y < -30; y += 11) { g.beginPath(); g.moveTo(-110, y); g.lineTo(110, y); g.stroke(); }
  // the wire-mesh run
  g.fillStyle = d > 0.3 ? `rgba(90,60,30,${0.5 + 0.3 * d})` : "rgba(60,45,30,.55)";
  g.fillRect(-100, -94, 124, 56);
  g.strokeStyle = "rgba(220,225,230,.55)"; g.lineWidth = 1;
  for (let x = -100; x <= 24; x += 8) { g.beginPath(); g.moveTo(x, -94); g.lineTo(x, -38); g.stroke(); }
  for (let y = -94; y <= -38; y += 8) { g.beginPath(); g.moveTo(-100, y); g.lineTo(24, y); g.stroke(); }
  g.strokeStyle = "#8A6038"; g.lineWidth = 4; g.strokeRect(-100, -94, 124, 56);
  g.strokeStyle = "#F2CD6B"; g.lineWidth = 2;
  g.beginPath(); for (let x = -96; x < 22; x += 6) { g.moveTo(x, -38); g.lineTo(x + 3, -44); } g.stroke();
  // green metal roof
  g.fillStyle = "#4F8A5B";
  g.beginPath(); g.moveTo(-124, -100); g.lineTo(124, -100); g.lineTo(112, -128); g.lineTo(-112, -128); g.closePath(); g.fill();
  g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = 2;
  for (let x = -110; x < 120; x += 14) { g.beginPath(); g.moveTo(x, -100); g.lineTo(x * 0.93, -128); g.stroke(); }
  drawCoopDoor(g, 62, -30, 30, 44, d, false);
  drawRamp(g, 62, -30, 22, false);
}

// A white garden pavilion with a pink striped roof, for the lagoon
function pavilion(g, d) {
  g.fillStyle = "#E2D9C6"; g.fillRect(-100, -14, 200, 14);
  g.fillStyle = "#EFE8DA"; g.fillRect(-90, -26, 180, 12);
  // the shady back wall (so birds can go "inside")
  g.fillStyle = d > 0.3 ? `rgba(120,70,40,${0.5 + 0.3 * d})` : "rgba(90,70,60,.35)";
  g.fillRect(-78, -150, 156, 124);
  g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1.2;
  for (let x = -70; x < 78; x += 12) { g.beginPath(); g.moveTo(x, -150); g.lineTo(x + 30, -30); g.moveTo(x + 30, -150); g.lineTo(x, -30); g.stroke(); }
  // white columns
  for (const x of [-82, -28, 28, 82]) {
    g.fillStyle = "#FBF8F1"; g.fillRect(x - 6, -152, 12, 126);
    g.fillStyle = "rgba(0,0,0,.08)"; g.fillRect(x + 2, -152, 4, 126);
    g.fillStyle = "#EFE8DA"; g.fillRect(x - 9, -30, 18, 5); g.fillRect(x - 9, -156, 18, 6);
  }
  // pink and white striped dome with a scalloped edge
  g.save();
  g.beginPath(); g.ellipse(0, -154, 104, 56, 0, Math.PI, 0); g.closePath(); g.clip();
  for (let i = -6; i < 6; i++) { g.fillStyle = i % 2 ? "#FFFFFF" : "#F58AA8"; g.beginPath(); g.moveTo(0, -214); g.lineTo(i * 20, -150); g.lineTo(i * 20 + 20, -150); g.closePath(); g.fill(); }
  g.restore();
  for (let x = -96; x <= 96; x += 16) { g.fillStyle = (x / 16) % 2 ? "#FFFFFF" : "#F58AA8"; g.beginPath(); g.arc(x, -154, 8, 0, Math.PI); g.fill(); }
  g.fillStyle = "#E6B23A"; circle(g, 0, -212, 6); g.fill();
  g.strokeStyle = "#E6B23A"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -212); g.lineTo(0, -232); g.stroke();
  flag(g, 0, -232, "#F58AA8");
  // two hanging lanterns
  for (const x of [-60, 60]) {
    g.strokeStyle = "#8E7A5E"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, -146); g.lineTo(x, -134); g.stroke();
    g.fillStyle = d > 0.3 ? "#FFD27A" : "#F7C6A0"; ellipse(g, x, -127, 6, 8); g.fill();
  }
  drawCoopDoor(g, 0, -26, 34, 50, d, false, true, "#FBF8F1");
  // wide shallow steps down to the sand
  g.fillStyle = "#EFE8DA";
  g.beginPath(); g.moveTo(-18, -26); g.lineTo(18, -26); g.lineTo(26, 20); g.lineTo(-26, 20); g.closePath(); g.fill();
  g.strokeStyle = "rgba(0,0,0,.08)"; g.lineWidth = 2;
  for (const y of [-10, 6]) { g.beginPath(); g.moveTo(-24, y); g.lineTo(24, y); g.stroke(); }
}

// ---------- Feeder & waterer (the classic red ones from the farm store) ----------

// ---------- Trees ----------

// ---------- Treats & eggs ----------
function eggPath(g, rx, ry) {
  g.beginPath();
  g.ellipse(0, -ry * 0.9, rx, ry * 1.1, 0, Math.PI, 0);
  g.ellipse(0, -ry * 0.9, rx, ry * 0.9, 0, 0, Math.PI);
  g.closePath();
}
// Every species lays its own size of egg. k makes it bigger or smaller.
function drawEgg(g, breed, golden, k = 1, look) {
  const E = look || BREEDS[breed].egg, sz = SPECIES[BREEDS[breed].species].egg;
  const rx = sz[0] * k, ry = sz[1] * k;
  const col = golden ? "#F4C542" : E.color;
  const gr = g.createRadialGradient(-rx * 0.35, -ry * 1.35, 1, 0, -ry * 0.9, ry * 1.3);
  gr.addColorStop(0, golden ? "#FFF6C2" : "#FFFFFF");
  gr.addColorStop(0.35, col);
  gr.addColorStop(1, golden ? "#C9931A" : mix(col, "#5A3A1A", 0.22));
  eggPath(g, rx, ry);
  g.fillStyle = gr; g.fill();
  g.lineWidth = 0.8; g.strokeStyle = "rgba(90,60,30,.25)"; g.stroke();
  if (golden) return;
  if (E.speckle) {
    g.fillStyle = "rgba(110,70,40,.35)";
    for (const [x, y] of [[-3, -14], [3, -9], [-4, -6], [2, -17], [4, -4]]) { circle(g, (x * rx) / 9, (y * ry) / 11, 0.8 * k); g.fill(); }
  }
  if (E.blotch) {       // quail eggs are covered in dark blotches
    g.fillStyle = "rgba(70,50,35,.75)";
    for (const [x, y, r] of [[-3, -12, 1.6], [2, -8, 2], [-2, -4, 1.3], [3, -13, 1.1], [0, -10, 0.9], [-4, -8, 1], [1, -3, 1.2]]) { circle(g, (x * rx) / 6, (y * ry) / 7.5 * 0.75, r * k); g.fill(); }
  }
}


/* ================================================================
   13. PAINTING: THE BIRDS
   ================================================================
   Every bird is drawn facing RIGHT with its feet at (0, 0).
   Then we flip it (dir = -1) to face left.
*/
function drawBird(g, c, now) {
  // Size genes (and bigger boys): a Serama is tiny, a Jersey Giant is huge
  let z = (lookOf(c).size || 1) * maleK(c);
  if (c.portrait) z = clamp(z, 0.8, 1);
  const S = SP(c);
  g.save();
  g.scale(z, z);
  if (isBaby(c)) drawBaby(g, c, now);
  else if (S.draw === drawHen) drawHen(g, c, now);
  else { const k = growK(c); g.scale(k, k); S.draw(g, c, lookOf(c), now); }
  g.restore();
}
const isFlapping = (c) => c.flapT > 0 || c.state === "carried" || c.state === "fall";


// ---------- Chickens ----------
function drawHen(g, c, now) {
  const B = lookOf(c);
  const grow = clamp((c.growth - 0.55) / 0.45);
  const R = roosterLook(c);                 // 0 for hens, up to 1 for a grown-up rooster
  const k = lerp(0.66, 1, grow) * (1 + 0.1 * R), combK = lerp(0.2, 1, grow) * (1 + 0.45 * R);
  g.save();
  g.scale(c.dir * k, k);
  const sy = c.sit * 15;
  const bob = c.moving ? Math.sin(c.walkPhase * 2) * 1.6 : Math.sin(now * 2.1 + c.id) * 0.5;
  const dance = c.dance ? Math.sin(now * 11.7 + c.id) * 3 : 0;
  const by = -34 + sy + bob + dance;       // the middle of her body
  const fluff = B.fluffy || 0;

  if (c.sit < 0.6) drawLegs(g, c, B, by, now);

  // tail feathers
  g.save();
  g.translate(-21 - fluff * 6, by - 6);
  g.rotate(Math.sin(now * 1.6 + c.id) * 0.05 + (c.moving ? Math.sin(c.walkPhase * 2) * 0.07 : 0) - c.headDown * 0.12 + (c.dance ? Math.sin(now * 11.7) * 0.15 : 0));
  if (!B.rumpless) {                       // rumpless chickens have no tail at all!
    drawTail(g, B);
    if (R > 0.05 && !B.silkie && !B.henny) drawSickles(g, B, R, now, c);   // a rooster's long, curvy tail
  }
  g.restore();

  // body (a rooster puffs out his chest)
  const rx = 27 + fluff * 16 + 2 * R, ry = 20.5 + fluff * 8 + R;
  const bodyGrad = g.createRadialGradient(6, by - 12, 3, -2, by, rx + 8);
  bodyGrad.addColorStop(0, B.light);
  bodyGrad.addColorStop(0.55, B.body);
  bodyGrad.addColorStop(1, B.shade);
  g.fillStyle = bodyGrad;
  if (B.silkie) {
    for (const [px, py, r] of SILKIE_PUFFS) { circle(g, px, by + py, r); g.fill(); }
  } else {
    ellipse(g, -2, by, rx, ry, -0.1); g.fill();
    if (B.pattern) { g.save(); ellipse(g, -2, by, rx, ry, -0.1); g.clip(); drawPattern(g, B, by, c.id); g.restore(); }
    ellipse(g, -2, by, rx, ry, -0.1);
    g.lineWidth = 1.2; g.strokeStyle = "rgba(70,40,20,.2)"; g.stroke();
  }
  if (B.frizzle) drawFrizzle(g, B, rx, ry, by, B.frizzle, c.id);
  if (c.molt) drawMolt(g, B, rx, ry, by, c.id);

  // wing (it flaps when she's excited, carried, or falling)
  const flap = isFlapping(c) ? (Math.sin(now * 38) * 0.5 + 0.5) * 1.1 : 0;
  g.save();
  g.translate(4, by - 8);
  g.rotate(-0.12 - flap);
  g.fillStyle = B.wing || B.shade;
  ellipse(g, -10, 3, 15, 9.5, -0.08); g.fill();
  if (B.pattern === "barred" || B.pattern === "laced") {
    g.save(); ellipse(g, -10, 3, 15, 9.5, -0.08); g.clip();
    g.fillStyle = rgba(B.mark || "#26262C", 0.6);
    for (let x = -26; x < 6; x += 5.5) g.fillRect(x, -8, 2.4, 22);
    g.restore();
  }
  g.strokeStyle = rgba(B.light, 0.55); g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(-22, 5); g.quadraticCurveTo(-12, 10, -1, 6); g.moveTo(-19, 9); g.quadraticCurveTo(-11, 13, -3, 10); g.stroke();
  g.restore();

  // neck and head (the head moves: pecking, drinking, singing, sleeping)
  const thrust = c.moving ? Math.sin(c.walkPhase * 2 + 1) * 2.6 : 0;
  let hx = 17 + thrust + (c.look || 0) * 1.5, hy = by - 21 - 5 * R;   // roosters stand tall
  if (c.sleep > 0.01) { hx = lerp(hx, 11, c.sleep); hy = lerp(hy, by - 13, c.sleep); }
  hx = lerp(hx, 29, c.headDown);
  hy = lerp(hy, -9 + sy * 0.4, c.headDown);
  hx -= c.headUp * 3;
  hy -= c.headUp * 7;
  const skin = "#F28E80";
  g.strokeStyle = B.naked === 2 ? skin : B.neck || B.body; g.lineCap = "round"; g.lineWidth = B.naked === 2 ? 10 : 15;
  g.beginPath(); g.moveTo(7, by - 8); g.lineTo(hx - 3, hy + 4); g.stroke();
  if (B.naked === 1) {         // one naked-neck gene: a bare patch on the front of the neck
    g.strokeStyle = skin; g.lineWidth = 6;
    g.beginPath(); g.moveTo(lerp(7, hx - 3, 0.35) + 3, lerp(by - 8, hy + 4, 0.35) + 2); g.lineTo(lerp(7, hx - 3, 0.75) + 3, lerp(by - 8, hy + 4, 0.75) + 2); g.stroke();
  } else if (B.naked === 2) {  // two: a bare neck with a little "bow tie" of feathers
    const bx = lerp(7, hx - 3, 0.45), bny = lerp(by - 8, hy + 4, 0.45);
    g.fillStyle = B.neck || B.body;
    ellipse(g, bx + 3, bny + 2, 5, 4); g.fill(); ellipse(g, bx - 2, bny + 1, 4, 3.4); g.fill();
  }
  if (B.silkie) { g.fillStyle = B.body; circle(g, (7 + hx) / 2, (by - 8 + hy) / 2, 10); g.fill(); }
  if (R > 0.05 && !B.silkie && !B.henny && B.naked !== 2) drawHackles(g, B, R, hx, hy, by, c.state === "puff" ? 1 : 0);

  g.save();
  g.translate(hx, hy);
  g.rotate(c.headDown * 0.85 - c.headUp * 0.5 + (c.look || 0) * 0.12 + c.sleep * 0.35);
  drawComb(g, B, combK);
  const hg = g.createRadialGradient(3, -5, 1, 0, 0, 13);
  hg.addColorStop(0, B.light);
  hg.addColorStop(1, B.neck || B.body);
  g.fillStyle = hg; circle(g, 0, 0, 11.5); g.fill();
  if (B.face) { g.fillStyle = B.face; ellipse(g, 5, 1, 6.5, 5.5); g.fill(); }     // dark faces (Silkies, Ayam Cemanis)
  const open = c.beakOpen || 0;
  g.fillStyle = B.beak;
  g.beginPath(); g.moveTo(8, -3.5); g.lineTo(19, 0.5 - open * 2); g.lineTo(8, 1.8); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(8, 2); g.lineTo(15.5, 2.6 + open * 5); g.lineTo(8, 4.6); g.closePath(); g.fill();
  if (B.muffs) {           // Easter & Olive Eggers have fluffy cheeks and a beard!
    g.fillStyle = B.muffs;
    circle(g, -1, 6, 5.2); g.fill(); circle(g, 5, 8.5, 5.4); g.fill(); circle(g, 10, 7, 4); g.fill();
  } else if (!B.silkie) {  // wattles
    g.fillStyle = B.comb;
    ellipse(g, 9.5, 8, 2.6 * combK + 1, 4.6 * combK + 1.2, 0.15); g.fill();
    ellipse(g, 6, 8.5, 2.2 * combK + 1, 4 * combK + 1); g.fill();
  }
  g.fillStyle = B.earlobe || B.comb; ellipse(g, -3.5, 3, 2.3, 2.9); g.fill();
  if (B.tufts) {           // Araucana ear tufts
    g.fillStyle = B.tufts;
    g.beginPath(); g.moveTo(-5, 4); g.quadraticCurveTo(-14, 2, -17, 9); g.quadraticCurveTo(-10, 8, -4, 7); g.closePath(); g.fill();
  }
  drawEye(g, c, 4.6, -3, 1);
  if (B.silkie && B.crest) {   // the silkie's pom-pom hairdo
    g.fillStyle = B.body;
    circle(g, -4, -11, 7); g.fill(); circle(g, 2, -13, 7); g.fill(); circle(g, -10, -6, 6); g.fill(); circle(g, 7, -11, 4.5); g.fill();
    g.fillStyle = "rgba(255,255,255,.55)"; circle(g, -1, -15, 3.5); g.fill();
  }
  if (B.crest && !B.silkie) {  // a crest: one gene makes a little one, two make a giant wobbly pom-pom!
    const w = c.moving ? Math.sin(c.walkPhase * 2) * 1.2 : Math.sin(now * 2) * 0.4;
    const ck = combK * (B.crest === 2 ? 1.3 : 0.66);
    g.fillStyle = B.crestColor;
    for (const [x, y, r] of [[-6, -12, 8], [1, -15, 8.5], [7, -12, 6], [-11, -6, 6], [-2, -8, 6.5]]) { circle(g, x + w, y * (B.crest === 2 ? 1 : 0.85), r * ck); g.fill(); }
    g.fillStyle = "rgba(0,0,0,.06)"; circle(g, -2 + w, -9, 5 * ck); g.fill();
  }
  drawAccessory(g, c, 11.5, 4.6, -3);
  g.restore();
  g.restore();
}
function drawTail(g, B) {
  if (B.silkie) { g.fillStyle = B.body; circle(g, 2, -10, 11); g.fill(); circle(g, -5, -16, 9); g.fill(); return; }
  const L = B.tailK || 1;
  const f = (ang, len, w, col) => { g.save(); g.rotate(ang); g.fillStyle = col; ellipse(g, -len * 0.5, 0, len * 0.55, w); g.fill(); g.restore(); };
  f(0.55, 28 * L, 7.5, B.tail2 || B.tail);
  f(0.9, 32 * L, 7, B.tail);
  f(1.25, 28 * L, 6.5, B.tail2 || B.tail);
}
function drawPattern(g, B, by, seed) {
  const mark = B.mark || "#26262C", a = B.markA || 0.78, R = seeded(seed * 97 + 3);
  const spot = (fn, n) => { for (let i = 0; i < n; i++) { const ang = R() * TAU, d = Math.sqrt(R()); fn(-2 + Math.cos(ang) * d * 25, by + Math.sin(ang) * d * 18); } };
  switch (B.pattern) {
    case "barred": case "cuckoo":   // black and white stripes
      g.save(); g.translate(-2, by); g.rotate(-0.35);
      g.fillStyle = rgba(mark, a);
      for (let y = -34; y < 34; y += 6.2) g.fillRect(-44, y, 88, 2.8);
      g.restore();
      break;
    case "speckle":
      spot((x, y) => { g.fillStyle = R() < 0.5 ? rgba(B.shade, 0.8) : rgba(B.light, 0.8); circle(g, x, y, 1.3 + R() * 1.2); g.fill(); }, 26);
      break;
    case "laced": case "dlaced":    // every feather outlined (twice, for double-laced!)
      g.strokeStyle = rgba(mark, a); g.lineWidth = 1.5;
      for (let row = 0; row < 7; row++) {
        const y = by - 20 + row * 6.5;
        for (let x = -30 + (row % 2) * 4; x < 28; x += 8) {
          g.beginPath(); g.arc(x, y, 4.2, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
          if (B.pattern === "dlaced") { g.beginPath(); g.arc(x, y - 1, 2, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
        }
      }
      break;
    case "spangled":                // a round black spot at the tip of each feather
      g.fillStyle = rgba(mark, 0.85);
      for (let row = 0; row < 6; row++) for (let x = -28 + (row % 2) * 4; x < 26; x += 8) { ellipse(g, x, by - 17 + row * 7, 2.6, 2); g.fill(); }
      break;
    case "dots":                    // speckled: dark bar + white dot on every feather
      spot((x, y) => { g.fillStyle = rgba(mark, 0.55); g.fillRect(x - 2, y - 0.6, 4, 1.3); g.fillStyle = "#FFF8EC"; circle(g, x + 1.5, y + 1.4, 1.3); g.fill(); }, 34);
      break;
    case "mottled":                 // white tips on dark feathers
      spot((x, y) => { g.fillStyle = "rgba(255,255,255,.9)"; circle(g, x, y, 1.2 + R() * 0.7); g.fill(); }, 30);
      break;
    case "pencil":                  // fine wavy lines, like wild hens
      g.strokeStyle = rgba(mark, a); g.lineWidth = 0.9;
      for (let row = 0; row < 8; row++) {
        const y = by - 18 + row * 5;
        g.beginPath();
        for (let x = -30; x <= 26; x += 4) g.lineTo(x, y + Math.sin(x * 0.6 + row) * 1.2);
        g.stroke();
      }
      break;
    case "flecks":                  // one dominant-white gene: little specks
      g.fillStyle = rgba(mark, a);
      spot((x, y) => { ellipse(g, x, y, 2.2, 1.1, -0.3); g.fill(); }, 14);
      break;
    case "splash":                  // splash: blue blotches on white
      g.fillStyle = rgba(mark, 0.55);
      spot((x, y) => { circle(g, x, y, 2 + R() * 2.5); g.fill(); }, 16);
      break;
  }
}
function drawLegs(g, c, B, by, now) {
  const hipY = by + 14;
  g.strokeStyle = B.legs; g.lineCap = "round"; g.lineJoin = "round";
  for (const [hx, ph] of [[-5, 0], [6, Math.PI]]) {
    let fx = hx, fy = 0;
    if (c.state === "carried" || c.state === "fall") { fx = hx + Math.sin(now * 7 + ph) * 2.5; fy = hipY + 17; }
    else if (c.moving) { fx = hx + Math.sin(c.walkPhase + ph) * 7; fy = -Math.max(0, Math.cos(c.walkPhase + ph)) * 4.5; }
    if (ph === 0 && c.legKick > 0.01) { fx -= c.legKick * 14; fy -= c.legKick * 5; }
    g.lineWidth = 3.4; g.beginPath(); g.moveTo(hx, hipY); g.lineTo(fx, fy); g.stroke();
    g.lineWidth = 2.3; g.beginPath(); g.moveTo(fx - 3.5, fy); g.lineTo(fx + 7, fy + 0.4); g.stroke();
    if (B.toes5) { g.lineWidth = 1.8; g.beginPath(); g.moveTo(fx - 3, fy - 0.6); g.lineTo(fx - 7, fy - 3); g.stroke(); }   // a fifth toe!
    if (roosterLook(c) > 0.6) {        // a rooster's spur, on the back of each leg
      const sx = lerp(fx, hx, 0.3), sy = lerp(fy, hipY, 0.3);
      g.lineWidth = 2; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - 5, sy - 1.5); g.stroke();
    }
    if (B.silkie || B.featherFeet) {   // fluffy feathered feet
      g.fillStyle = B.silkie ? B.body : B.shade;
      circle(g, hx + (fx - hx) * 0.6, hipY + (fy - hipY) * 0.6, 3.2); g.fill();
      circle(g, fx + 2, fy - 2, 3); g.fill();
    }
  }
}
function drawComb(g, B, k) {
  if (B.silkie) return;
  g.fillStyle = B.comb;
  const t = B.combType;
  if (t === "pea") {
    for (const [x, y, r] of [[-3, -10.5, 2.6], [1, -11.5, 3], [5, -10.5, 2.6]]) { circle(g, x * (0.6 + 0.4 * k), -8 + (y + 8) * k, r * (0.5 + 0.5 * k)); g.fill(); }
    return;
  }
  if (t === "rose") { ellipse(g, 1, -10.5, 7 * k + 1, 3 * k + 0.8); g.fill(); circle(g, -6 * k, -11 * k - 1, 1.8 * k); g.fill(); return; }
  if (t === "walnut") {     // rose + pea together: a lumpy little walnut
    ellipse(g, 1.5, -10, 5.2 * k + 1, 3.6 * k + 0.8); g.fill();
    g.fillStyle = "rgba(0,0,0,.14)"; circle(g, 0, -10.5, 1.1 * k); g.fill(); circle(g, 3.2, -9.6, 1 * k); g.fill();
    return;
  }
  if (t === "v") {          // V comb: two little horns
    g.beginPath(); g.moveTo(-1, -8); g.quadraticCurveTo(-6, -11 * k - 2, -3, -14 * k - 2); g.quadraticCurveTo(0, -11 * k, 1.5, -8); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(2, -8); g.quadraticCurveTo(3, -12 * k - 2, 7, -13 * k - 2); g.quadraticCurveTo(5, -10 * k, 4.5, -7.5); g.closePath(); g.fill();
    return;
  }
  const size = B.combSize || 1, s = k * size;
  g.save();
  if (size > 1.25) g.rotate(-0.1);    // big combs flop over a little
  for (const [x, y, r] of [[-7, -9, 4], [-2, -12, 5], [4, -11.5, 4.6], [9, -8, 3.6]]) { circle(g, x * (0.7 + 0.3 * s), -6 + (y + 6) * s, r * s); g.fill(); }
  g.restore();
}
function drawEye(g, c, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.strokeStyle = "#2A1D16"; g.lineWidth = 1.7; g.lineCap = "round";
  if (c.sleep > 0.5) { g.beginPath(); g.arc(0, -0.8, 2.6, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }          // asleep
  else if (c.petGlow > 0.25) { g.beginPath(); g.arc(0, 1.6, 2.8, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); } // happy ^^
  else {
    g.scale(1, c.blink > 0 ? 0.15 : 1);
    g.fillStyle = "#2A1D16"; circle(g, 0, 0, 2.8); g.fill();
    g.fillStyle = "#FFFFFF"; circle(g, 0.9, -1, 0.95); g.fill();
  }
  g.restore();
}

// ---------- Babies: chicks, ducklings, keets, poults, peachicks... ----------
function drawBaby(g, c, now) {
  const B = lookOf(c), S = SP(c), flat = S.bill === "flat";
  const k = lerp(0.8, 1.15, clamp(c.growth / 0.55));
  g.save();
  g.scale(c.dir * k, k);
  const bob = c.moving ? -Math.abs(Math.sin(c.walkPhase * 2.4)) * 2.2 : Math.sin(now * 3 + c.id) * 0.6;
  const by = -14 + bob + c.sit * 5 + (c.dance ? Math.sin(now * 11.7 + c.id) * 2 : 0);
  const legCol = flat ? "#F2A23B" : S.wade ? "#8E8E96" : "#E9A640";
  if (c.sit < 0.6 && c.wet < 0.5) {
    g.strokeStyle = legCol; g.fillStyle = legCol; g.lineWidth = 2.2; g.lineCap = "round";
    for (const [x, ph] of [[-3, 0], [4, Math.PI]]) {
      let fx = x + (c.moving ? Math.sin(c.walkPhase * 1.3 + ph) * 4 : 0), fy = 0;
      if (c.state === "carried" || c.state === "fall") { fx = x; fy = by + 17; }
      g.beginPath(); g.moveTo(x, by + 9); g.lineTo(fx, fy); g.stroke();
      if (flat) { g.beginPath(); g.moveTo(fx - 2, fy); g.lineTo(fx + 6, fy + 0.5); g.lineTo(fx + 1, fy - 2); g.closePath(); g.fill(); }
      else { g.beginPath(); g.moveTo(fx - 2, fy); g.lineTo(fx + 4, fy); g.stroke(); }
    }
  }
  const col = B.chick;
  g.fillStyle = col; ellipse(g, -1, by, 13, 11.5); g.fill();
  if (B.chickStripe) { g.strokeStyle = B.chickStripe; g.lineWidth = 2.4; g.beginPath(); g.ellipse(-3, by - 2, 9, 6, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  if (B.silkie) { g.fillStyle = col; circle(g, -9, by - 4, 6); g.fill(); circle(g, 5, by + 4, 6); g.fill(); }
  g.fillStyle = "rgba(0,0,0,.09)";
  ellipse(g, -4, by + 1, 6.5, 4.2, -0.3 - (isFlapping(c) ? Math.abs(Math.sin(now * 30)) * 0.8 : 0)); g.fill();
  const hx = 8 + c.headDown * 5, hy = by - 10 + c.headDown * 9 - c.headUp * 3;
  g.fillStyle = col; circle(g, hx, hy, 8.2); g.fill();
  if (B.chickSpot) { g.fillStyle = B.chickSpot; circle(g, hx - 1, hy - 4, B.chickSpotBig ? 4.2 : 3); g.fill(); }
  g.fillStyle = "rgba(255,255,255,.28)"; ellipse(g, hx + 1, hy - 3, 4, 2.5); g.fill();
  g.strokeStyle = col; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(hx - 2, hy - 7.5); g.quadraticCurveTo(hx - 1, hy - 12, hx + 1, hy - 10); g.stroke();
  if (flat) {        // a little flat duckling bill
    g.fillStyle = "#F2A23B";
    g.beginPath(); g.moveTo(hx + 5, hy - 2); g.quadraticCurveTo(hx + 13, hy - 2, hx + 13, hy + 0.8); g.quadraticCurveTo(hx + 12, hy + 3, hx + 5, hy + 2.5); g.closePath(); g.fill();
  } else {
    g.fillStyle = S.wade ? "#3A3A40" : "#F2B24A";
    g.beginPath(); g.moveTo(hx + 6, hy - 1.5); g.lineTo(hx + 11.5, hy + 0.5 - (c.beakOpen || 0)); g.lineTo(hx + 6, hy + 2.5); g.closePath(); g.fill();
  }
  drawEye(g, c, hx + 3.5, hy - 2, 0.8);
  g.save(); g.translate(hx, hy); drawAccessory(g, c, 8.2, 3.5, -2); g.restore();
  g.restore();
}

// ---------- Ducks (Pekin, Mallard, Runner, Swedish Blue, Call duck) ----------

// ---------- Geese & swans (long necks!) ----------


// ---------- Quail (tiny and round) ----------

// ---------- Guinea fowl (polka dots and a funny helmet) ----------

// ---------- Pheasants (super long tails) ----------

// ---------- Turkeys (tap one to see its fan!) ----------

// ---------- Flamingos (long legs, S-shaped neck, upside-down feeding) ----------

// ---------- Peacocks (the famous fan!) ----------

// ---------- Butterflies ----------

// ---------- Particles ----------


// Name tags, the egg badge on the house, and "fill me!" bubbles
let badgeRect = null;
function bubble(g, place, up, level, emoji) {
  if (level >= 0.25) return;
  const sc = scaleAt(place.y), x = place.x, y = place.y - up * sc - 16 + Math.sin(clock * 3) * 3;
  const pulse = 1 + Math.sin(clock * 4) * 0.06;
  g.save();
  g.translate(x, y); g.scale(pulse, pulse);
  g.fillStyle = "rgba(255,251,242,.95)"; circle(g, 0, 0, 21); g.fill();
  g.beginPath(); g.moveTo(-6, 18); g.lineTo(0, 27); g.lineTo(6, 18); g.fill();
  g.drawImage(emojiSprite(emoji, 24), -15, -15, 30, 30);
  g.restore();
}

// Emoji drawn once into a tiny canvas, then reused (much faster)
const spriteCache = new Map();
function emojiSprite(emoji, size) {
  const q = Math.max(8, Math.round(size / 4) * 4), key = emoji + "@" + q;
  let cv = spriteCache.get(key);
  if (cv) return cv;
  const px = Math.max(8, Math.ceil(q * view.s * view.dpr * 1.25));
  cv = document.createElement("canvas");
  cv.width = cv.height = px;
  const g = cv.getContext("2d");
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `${Math.round(px * 0.78)}px ${EMOJI_FONT}`;
  g.fillText(emoji, px / 2, px / 2 + px * 0.04);
  spriteCache.set(key, cv);
  return cv;
}


/* ================================================================
   14. PAINTING: INSIDE THE COOP, LITTLE PICTURES
   ================================================================ */
function buildRoomBg() {}

function insidePos(c) {
  if (c.loc === "nest") { const b = room.boxes[c.nestBox] || room.boxes[0]; return { x: b.x + b.w / 2, y: b.y + b.h - 12 }; }
  const s = room.slots[c.roostSlot] || room.slots[0];
  return { x: s.x, y: s.y + 1 };
}
function nestEggPos(e) {
  const box = room.boxes[e.box] || room.boxes[0];
  const idx = F.nestEggs.filter((x) => x.box === e.box).indexOf(e);
  return { x: box.x + box.w / 2 + (idx - 1) * 26, y: box.y + box.h - 16 };
}
function decorRect(d) {
  const def = DECOR_BY_ID[d.id], x = d.x * view.W, y = d.y * view.H;
  const floorN = room.floorY / view.H;
  let size = y > room.floorY ? lerp(58, 88, clamp((d.y - floorN) / (1 - floorN))) : 60;
  size *= def.big || 1;
  const bounce = d.bounce > 0 ? 1 + Math.sin((d.bounce / 0.5) * Math.PI) * 0.15 : 1;
  return { cx: x, cy: y - size * 0.5, by: y, size, draw: size * bounce };
}


// ---------- Eggs flying to your basket (drawn in screen pixels) ----------
function drawFlyers(g) {
  if (!fx.flyers.length) return;
  g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  for (const f of fx.flyers) {
    if (f.t < 0) continue;
    const t = easeInOut(clamp(f.t / f.dur));
    const cx = (f.sx + f.ex) / 2, cy = Math.min(f.sy, f.ey) - 120;
    const x = bez(f.sx, cx, f.ex, t), y = bez(f.sy, cy, f.ey, t), s = lerp(1.7, 0.9, t);
    g.save();
    g.translate(x, y + 11 * s);
    g.scale(s, s);
    g.rotate(t * 6);
    drawEgg(g, f.breed, f.golden, 11 / SPECIES[BREEDS[f.breed].species].egg[1], f.egg);
    g.restore();
  }
}

// ---------- Little pictures in the Market, the Map, and the name card ----------
function portraitBird(breed, sex) {
  const c = makeBird({ breed, growth: 1, sex: sex || (SHOW_MALES.has(kindOfBreed(breed)) ? "rooster" : "hen"), name: "Portrait" });
  c.portrait = true;
  nextId--;
  c.id = 3; c.dir = 1; c.state = "idle";
  if (SPECIES[BREEDS[breed].species].acts.display && isRooster(c)) c.fan = 1;   // show off that tail!
  return c;
}
function prepCanvas(cv, cssW, cssH) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.round(cssW * dpr), H = Math.round(cssH * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext("2d");
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, H);
  return { g, dpr };
}
function drawPortrait() {}
function drawCoopMini(cv, tier, cssW, cssH) {
  const { g, dpr } = prepCanvas(cv, cssW, cssH);
  const geo = COOP_GEO[tier];
  const s = Math.min(cssW / (geo.halfW * 2 + 40), cssH / (-geo.roofTop + 60)) * dpr;
  g.setTransform(s, 0, 0, s, cv.width / 2, cv.height - (geo.rampLen + 12) * s);
  g.fillStyle = "#9CCB63"; ellipse(g, 0, geo.rampLen - 4, geo.halfW + 20, 18); g.fill();
  drawHouse(g, "backyard", tier, 0, false);
}
// A tiny postcard of a farm, for the map
function drawFarmMini(cv, id) {
  const { g, dpr } = prepCanvas(cv, 260, 130);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const SC = SCENERY[id];
  const [top, bot] = skyAt(0.3);
  let gr = g.createLinearGradient(0, 0, 0, 56);
  gr.addColorStop(0, top); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, 260, 60);
  g.fillStyle = SC.hill1;
  g.beginPath(); g.moveTo(0, 60); for (let x = 0; x <= 260; x += 10) g.lineTo(x, 46 - Math.sin(x * 0.03 + id.length) * 8); g.lineTo(260, 60); g.closePath(); g.fill();
  gr = g.createLinearGradient(0, 52, 0, 130);
  gr.addColorStop(0, SC.g[0]); gr.addColorStop(1, SC.g[2]);
  g.fillStyle = gr; g.fillRect(0, 52, 260, 78);
  if (SC.water) {
    if (id === "lagoon") { g.fillStyle = "#EFDDAA"; ellipse(g, 170, 92, 84, 28); g.fill(); }
    const wg = g.createRadialGradient(165, 88, 6, 170, 92, 72);
    wg.addColorStop(0, SC.water.deep); wg.addColorStop(1, SC.water.shallow);
    g.fillStyle = wg; ellipse(g, 170, 92, 70, 21); g.fill();
  }
  const tier = farms[id].tier || 1, geo = houseGeo(id);
  const hs = Math.min(0.42, 88 / -geo.roofTop);
  g.save(); g.translate(58, 104); g.scale(hs, hs); drawHouse(g, id, tier, 0, false); g.restore();
  FARMS[id].mascots.forEach((breed, i) => {
    const c = portraitBird(breed), S = SP(c);
    const k = Math.min(0.42, 62 / (S.height * S.size));
    g.save(); g.translate(i ? 214 : 162, i ? 118 : 110); g.scale(k * S.size, k * S.size); drawBird(g, c, clock); g.restore();
  });
}


/* ================================================================
   15. TOUCH CONTROLS
   ================================================================
   One finger can do four things:
     TAP ............ a quick touch
     SLIDE .......... move your finger (pets a bird)
     PRESS & HOLD ... keep your finger still (picks up a bird)
     DRAG ........... move a decoration inside the coop
*/
const gestures = new Map();

function toWorld(e) {
  const r = worldCanvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / view.s, y: (e.clientY - r.top) / view.s };
}

worldCanvas.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  Sound.unlock();
  if (!started) { begin(); return; }
  if (trans.on || openSheet) return;
  const p = toWorld(e);
  const hit = scene === "yard" ? hitYard(p) : hitRoom(p);
  const gst = { start: p, last: p, hit, mode: null, holdTimer: 0 };
  gestures.set(e.pointerId, gst);
  try { worldCanvas.setPointerCapture(e.pointerId); } catch (_) { /* fine */ }
  if (hit.kind === "bird" && scene === "yard" && canPickUp(hit.c)) {
    gst.holdTimer = setTimeout(() => { if (gst.mode === null) { gst.mode = "carry"; pickUp(hit.c, gst.last); } }, 360);
  }
});
window.addEventListener("pointermove", (e) => {
  const gst = gestures.get(e.pointerId);
  if (!gst) return;
  e.preventDefault();
  const p = toWorld(e), prev = gst.last;
  gst.last = p;
  const moved = Math.hypot(p.x - gst.start.x, p.y - gst.start.y) * view.s;   // in screen pixels
  if (gst.mode === null && moved > 10) {
    clearTimeout(gst.holdTimer);
    if (gst.hit.kind === "bird") gst.mode = "pet";
    else if (gst.hit.kind === "decor" || gst.hit.kind === "yardDecor") { gst.mode = "drag"; dismissCoach("decorate"); }
    else gst.mode = "swipe";
  }
  if (gst.mode === "carry") carryTo(gst.hit.c, p);
  else if (gst.mode === "drag") { if (gst.hit.kind === "yardDecor") dragYardDecor(gst.hit.d, p); else dragDecor(gst.hit.d, p); }
  else if (gst.mode === "pet") {
    const h = scene === "yard" ? hitYard(p) : hitRoom(p);
    if (h.kind === "bird") petBird(h.c, Math.hypot(p.x - prev.x, p.y - prev.y));
  }
}, { passive: false });
function endGesture(e) {
  const gst = gestures.get(e.pointerId);
  if (!gst) return;
  gestures.delete(e.pointerId);
  clearTimeout(gst.holdTimer);
  if (gst.mode === "carry") dropBird(gst.hit.c);
  else if (gst.mode === "drag") { Sound.tick(); save(); }
  else if (gst.mode === null && e.type === "pointerup" && !trans.on) {
    if (scene === "yard") tapYard(gst.hit, gst.start); else tapRoom(gst.hit);
  }
}
window.addEventListener("pointerup", endGesture);
window.addEventListener("pointercancel", endGesture);

// ---------- What did your finger touch? ----------
function hitYard(p) {
  for (const c of F.birds) if (c.loc === "yard" && c.tagT > 0 && inRect(p, c.tagRect)) return { kind: "tag", c };
  let best = null, bd = 1e9;
  for (const e of F.yardEggs) {
    const sc = scaleAt(e.y), d = Math.hypot(p.x - e.x, p.y - (e.y - 12 * sc));
    if (d < Math.max(28, 30 * sc) && d < bd) { bd = d; best = e; }
  }
  if (best) return { kind: "egg", e: best };
  const list = F.birds.filter((c) => c.loc === "yard" && c.state !== "enter" && c.state !== "exit" && !c.leaving).sort((a, b) => b.y - a.y);
  for (const c of list) {
    const S = SP(c), sc = scaleAt(c.y), k = S.size * smallK(c);
    let r = Math.max(26, (isBaby(c) ? 24 : S.hitR * growK(c)) * k * sc);
    if (c.fan > 0.5) r *= 1.8;
    const cy = c.y - c.z - (bodyH(c) - sinkOf(c)) * sc;
    if (Math.hypot(p.x - c.x, (p.y - cy) * 1.1) < r) return { kind: "bird", c };
  }
  const toy = yardDecorHit(p);
  if (toy) return { kind: "yardDecor", d: toy };
  for (const b of fx.butterflies) { const sc = scaleAt(b.y); if (Math.hypot(p.x - b.x, p.y - (b.y - b.z * sc)) < 28) return { kind: "butterfly", b }; }
  const inBox = (place, halfW, up, extraUp) => {
    const sc = scaleAt(place.y);
    return Math.abs(p.x - place.x) < halfW * sc && p.y < place.y + 12 * sc && p.y > place.y - (up + extraUp) * sc;
  };
  if (visitorHit(p)) return { kind: "visitor" };
  if (inBox(places.feeder, 44, 92, F.feeder < 0.25 ? 50 : 0)) return { kind: "feeder" };
  if (places.waterer && inBox(places.waterer, 40, 92, F.water < 0.25 ? 50 : 0)) return { kind: "waterer" };
  const geo = houseGeo(), f = rampFoot();
  if (inRect(p, badgeRect) || inBox(places.coop, geo.halfW, -geo.roofTop, 0) || (Math.abs(p.x - f.x) < 30 && Math.abs(p.y - f.y) < 30)) return { kind: "house" };
  return { kind: "ground" };
}
function hitRoom(p) {
  for (const c of F.birds) if (c.loc !== "yard" && c.tagT > 0 && inRect(p, c.tagRect)) return { kind: "tag", c };
  for (const e of F.nestEggs) { const q = nestEggPos(e); if (Math.hypot(p.x - q.x, p.y - (q.y - 14)) < 28) return { kind: "nestEgg", e }; }
  for (const c of F.birds) { if (c.loc === "yard") continue; const q = insidePos(c); if (Math.hypot(p.x - q.x, p.y - (q.y - 26)) < 32) return { kind: "bird", c }; }
  { const q = room.incubator; if (Math.abs(p.x - q.x) < 90 && p.y < q.y + 8 && p.y > q.y - 160) return { kind: "incubator" }; }
  const ds = [...F.decor].sort((a, b) => b.y - a.y);
  for (const d of ds) { const r = decorRect(d); if (Math.hypot(p.x - r.cx, p.y - r.cy) < r.size * 0.55) return { kind: "decor", d }; }
  if (inRect(p, { x: room.door.x - 10, y: room.door.y - 40, w: room.door.w + 20, h: room.door.h + 50 })) return { kind: "door" };
  return { kind: "floor" };
}

// ---------- Taps ----------
function tapYard(hit, p) {
  switch (hit.kind) {
    case "tag": openCard(hit.c); break;
    case "egg": collectYardEgg(hit.e); break;
    case "bird": pokeBird(hit.c); break;
    case "butterfly": shooButterfly(hit.b); break;
    case "feeder": fillFeeder(); break;
    case "waterer": fillWaterer(); break;
    case "house": tapHouse(); break;
    case "incubator": openIncubator(); break;
    case "visitor": tapVisitor(visitor); break;
    case "yardDecor": tapYardDecor(hit.d); break;
    default: tapGround(p);
  }
}
function tapRoom(hit) {
  switch (hit.kind) {
    case "tag": openCard(hit.c); break;
    case "nestEgg": collectNestEgg(hit.e); break;
    case "bird": {
      const c = hit.c, pan = panX(insidePos(c).x);
      if (c.broody) {
        const r = broodyFor(c), m = r ? Math.max(1, Math.round(broodyLeft(r) / 60)) : 1;
        toast(`${c.name} is a mom! She's keeping ${r ? r.eggs.length : "some"} eggs warm. They'll hatch in about ${m} ${m === 1 ? "minute" : "minutes"}.`, 3400);
        Sound.cluck(0.8, pan, 0.6); c.tagT = 3.2;
        break;
      }
      c.tagT = 3.2;
      c.petGlow = 0.6;
      if (c.sleep > 0.5) Sound.sleepy(pan);
      else { Sound.call(c, pan, 0.7); c.beakOpenT = 0.3; }
      break;
    }
    case "incubator": openIncubator(); break;
    case "decor": tapDecor(hit.d); break;
    case "door": goToScene("yard"); break;
  }
}
function pokeBird(c) {
  const sc = scaleAt(c.y);
  c.tagT = 3.2;
  c.joy = clamp(c.joy + 0.02);
  c.beakOpenT = 0.3;
  // Turkeys and peacocks show off their fans when you tap them!
  if (SP(c).acts.display && isRooster(c) && !isBaby(c) && INTERRUPTIBLE.has(c.state) && c.goal !== "lay" && c.goal !== "bed" && c.state !== "display") {
    c.goal = null; startDisplay(c);
    return;
  }
  if (c.z <= 0 && c.state !== "carried" && c.wet < 0.5) c.vz = 170 * sc;
  c.flapT = Math.max(c.flapT, 0.35);
  Sound.call(c, panX(c.x));
}
function petBird(c, dist) {
  if (c.loc === "yard" && INTERRUPTIBLE.has(c.state) && c.state !== "display" && c.goal !== "lay" && c.goal !== "bed" && c.goal !== "layYard") {
    c.state = "petted"; c.goal = null; c.pile = null;
  }
  if (c.state === "petted") c.t = 0.8;
  c.petGlow = Math.min(1, c.petGlow + dist * 0.02);
  c.joy = clamp(c.joy + dist * 0.0009);
  c.petAcc += dist;
  if (c.petAcc > 26) {
    c.petAcc = 0;
    if (c.loc === "yard") { const sc = scaleAt(c.y); hearts(c.x, c.y, c.z + (bodyH(c) + 26) * sc, sc); }
    else { const q = insidePos(c); hearts(q.x, q.y, 56, 1); }
    dismissCoach("pet");
    choreTick("pet");
  }
  if (clock - c.lastPurr > 1.1) { c.lastPurr = clock; Sound.purr(panX(c.loc === "yard" ? c.x : insidePos(c).x)); }
}
function canPickUp(c) {
  return c.loc === "yard" && (INTERRUPTIBLE.has(c.state) || c.state === "petted" || c.state === "song");
}
function pickUp(c, p) {
  c.state = "carried"; c.goal = null; c.pile = null; c.bfly = null; c.nestClaim = -1; c.tagT = 0;
  Sound.squawk(panX(c.x));
  feathers(c, 3);
  dismissCoach("hold");
  carryTo(c, p);
}
function carryTo(c, p) {
  const land = clamp(p.y + 55, groundTop(), groundBottom()), sc = scaleAt(land);
  const nx = clampX(p.x);
  if (nx - c.x > 1) c.dir = 1; else if (nx - c.x < -1) c.dir = -1;
  c.x = nx;
  c.y = land;
  c.z = Math.max(0, land - (p.y + bodyH(c) * sc));
  c.vz = 0;
}
function dropBird(c) {
  if (c.state !== "carried") return;
  c.state = "fall"; c.vz = 30; c.flapT = 0.8;
  if (c.z <= 0) { c.z = 0; c.vz = 0; landed(c); }
}
function dragDecor(d, p) {
  d.x = clamp(p.x / view.W, 0.05, 0.95);
  d.y = clamp((p.y + decorRect(d).size * 0.5) / view.H, 0.14, 0.98);
}
function tapDecor(d) {
  const def = DECOR_BY_ID[d.id];
  d.bounce = 0.5;
  if (def.toy === "radio") { Music.radioOn = !Music.radioOn; toast(Music.radioOn ? "🎵 The music rock is on" : "🎵 Quiet now", 1600); }
  else if (def.toy === "disco") { Music.discoOn = !Music.discoOn; toast(Music.discoOn ? "🔮 Dance party!" : "🔮 Party's over", 1600); }
  else if (def.toy === "chime") Sound.windChime();
  else { Sound.tick(); const r = decorRect(d); sparkles(r.cx, r.by, r.size * 0.6, 5, 1); }
}
function tapGround(p) {
  if (p.y < view.horizon + 10) return;
  if (darkness() > 0.5) { spawnFireflies(p); return; }
  if (inWaterPt(p.x, p.y)) {       // a little splash
    const sc = scaleAt(p.y);
    for (let i = 0; i < 8; i++) emit("drop", p.x, p.y, 4 * sc, { vz: rand(80, 140) * sc, vx: rand(-40, 40) * sc, life: 0.7, size: sc });
    Sound.splash(panX(p.x));
    return;
  }
  scatter(p);
}
function scatter(p) {
  if (fx.grains.length >= SETTINGS.maxTreatPiles) fx.grains.shift();
  const y = clampY(p.y), sc = scaleAt(y);
  const pile = { x: clampX(p.x), y, bites: SETTINGS.treatBites, t: 0, dots: [] };
  for (let i = 0; i < 24; i++) { const a = rand(TAU), r = Math.sqrt(Math.random()); pile.dots.push({ x: Math.cos(a) * r * 22, y: Math.sin(a) * r * 8 }); }
  fx.grains.push(pile);
  for (let i = 0; i < 14; i++) emit("grain", pile.x, pile.y, 20 * sc, { vz: rand(80, 150) * sc, vx: rand(-60, 60) * sc, vy: rand(-18, 18) * sc, life: 0.7, size: sc });
  Sound.scatter(panX(pile.x));
  dismissCoach("treat");
  choreTick("treat");
  let called = 0;
  for (const c of F.birds) {
    if (c.loc !== "yard" || TREAT_BUSY.has(c.state) || c.goal === "lay" || c.goal === "bed" || c.goal === "layYard") continue;
    if (Math.hypot(c.x - pile.x, (c.y - pile.y) * 1.4) > 460) continue;
    const a = rand(TAU), r = rand(16, 28) * sc;
    c.goal = "treat"; c.pile = pile;
    walkTo(c, pile.x + Math.cos(a) * r * 1.2, pile.y + Math.sin(a) * r * 0.5, isBaby(c) ? SETTINGS.chickSpeed * 1.7 : SETTINGS.runSpeed, false);
    c.flapT = 0.3;
    if (called++ === 0) Sound.call(c, panX(c.x), 0.8);
  }
}
function spawnFireflies(p) {
  for (let i = 0; i < 3; i++) fx.fireflies.push({ x: p.x + rand(-20, 20), y: clampY(p.y + 40), z: rand(30, 70), ph: rand(TAU), vx: rand(-12, 12), vy: rand(-6, 6), life: 1, boost: 1.2 });
  Sound.tone({ f0: 1800, f1: 2400, dur: 0.12, gain: 0.04 });
}
function shooButterfly(b) {
  b.flee = 1.6;
  b.vx = (b.x < view.W / 2 ? -1 : 1) * 70;
  const sc = scaleAt(b.y);
  sparkles(b.x, b.y, b.z * sc, 4, sc);
  Sound.sparkle();
}
function fillFeeder() {
  choreTick("feed");
  if (F.feeder > 0.96) { toast("The feeder is already full", 1500); Sound.tick(); return; }
  F.feeder = 1;
  const f = places.feeder, sc = scaleAt(f.y);
  for (let i = 0; i < 16; i++) emit("grain", f.x + rand(-10, 10) * sc, f.y, (100 + rand(0, 40)) * sc, { vz: -rand(0, 40), vx: rand(-10, 10), life: 0.9, size: sc });
  Sound.pour(panX(f.x), false);
  dismissCoach("feeder");
  save();
}
function fillWaterer() {
  choreTick("water");
  if (F.water > 0.96) { toast("The waterer is already full", 1500); Sound.tick(); return; }
  F.water = 1;
  const f = places.waterer, sc = scaleAt(f.y);
  for (let i = 0; i < 16; i++) emit("drop", f.x + rand(-10, 10) * sc, f.y, (100 + rand(0, 40)) * sc, { vz: -rand(0, 40), vx: rand(-10, 10), life: 0.9, size: sc });
  Sound.pour(panX(f.x), true);
  dismissCoach("water");
  save();
}
function allInside() {
  return F.birds.length > 0 && fx.crates.length === 0 && F.birds.every((c) => c.loc !== "yard");
}
function tapHouse() {
  if (game.farm === "backyard" && isBedtime() && !F.doorClosed && allInside()) {
    F.doorClosed = true;
    Sound.thunk();
    toast("Goodnight, dinosaurs! 💤");
    choreTick("door");
    dismissCoach("door");
    save();
    return;
  }
  goToScene("coop");
}
function collectYardEgg(e) {
  F.yardEggs = F.yardEggs.filter((x) => x !== e);
  const sc = scaleAt(e.y);
  sparkles(e.x, e.y, 14 * sc, 6, sc, e.golden ? "#FFE58A" : "#FFFFFF");
  sendEggToBasket(w2s(e.x, e.y - 12 * sc), e.breed, e.golden, 0, e.x, e.y, e.egg);
}
function collectNestEgg(e) {
  const p = nestEggPos(e);
  F.nestEggs = F.nestEggs.filter((x) => x !== e);
  sparkles(p.x, p.y, 14, 6, 1, e.golden ? "#FFE58A" : "#FFFFFF");
  sendEggToBasket(w2s(p.x, p.y - 14), e.breed, e.golden, 0, p.x, p.y, e.egg);
  dismissCoach("collect");
}
function sendEggToBasket(from, breed, golden, delay = 0, wx, wy, egg) {
  const r = basketEgg.getBoundingClientRect();
  const value = eggValueOf(breed, golden);
  game.eggs += value;
  game.stats.collected++;
  choreTick("collect");
  if (golden) game.stats.golden++;
  fx.flyers.push({ sx: from.x, sy: from.y, ex: r.left + r.width / 2, ey: r.top + r.height / 2, t: delay, dur: 0.72, breed, egg, golden, value, done: false });
  Sound.pop(-delay);
  if (value > 1 && wx != null) {
    const sc = scene === "yard" ? scaleAt(wy) : 1;
    plusText(wx + rand(-6, 6), wy, 30 * sc - delay * 60, `+${value}`, sc);
  }
  if (golden) toast(`A GOLDEN egg! It's worth ${SETTINGS.goldenEggValue} eggs ✨`, 3000);
  save();
}


/* ================================================================
   16. BUTTONS, SHEETS, THE MAP, HINTS AND MESSAGES
   ================================================================ */
const titleEl = $("title");
const basketEl = $("basket");
const basketEgg = $("basketEgg");
const eggCountEl = $("eggCount");
const backBtn = $("backBtn");
const farmBtn = $("farmBtn");
const farmNameEl = $("farmName");
const marketBtn = $("marketBtn");
const soundBtn = $("soundBtn");
const toastEl = $("toast");
const coachEl = $("coach");
const coachText = $("coachText");
const scrim = $("scrim");
const marketSheet = $("market");
const marketGrid = $("marketGrid");
const marketNote = $("marketNote");
const tabBirds = $("tabChickens");
const tabCoop = $("tabCoop");
const tabYard = $("tabYard");
const mapSheet = $("map");
const mapGrid = $("mapGrid");
const cardSheet = $("card");
const portraitEl = $("portrait");
const nameInput = $("nameInput");
const cardBreed = $("cardBreed");
const cardMood = $("cardMood");
const cardStats = $("cardStats");
const growBar = $("growBar");
const growFill = $("growFill");

function updateHud() {
  let flying = 0;
  for (const f of fx.flyers) if (!f.done) flying += f.value;
  eggCountEl.textContent = String(Math.max(0, game.eggs - flying));
}
function updateFarmBtn() {
  farmNameEl.textContent = FARMS[game.farm].name;
  const waiting = FARM_ORDER.some((id) => id !== game.farm && farms[id].unlocked &&
    (farms[id].nestEggs.length + farms[id].yardEggs.length > 0 || farms[id].incubator.some(eggReady)));
  farmBtn.classList.toggle("has-eggs", waiting);
}
function bumpBasket() {
  basketEl.classList.remove("bump");
  void basketEl.offsetWidth;   // restart the animation
  basketEl.classList.add("bump");
}

let toastTimer = 0;
function toast(msg, ms = 2600) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  toastEl.classList.remove("show");
  void toastEl.offsetWidth;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove("show");
    setTimeout(() => { if (!toastEl.classList.contains("show")) toastEl.hidden = true; }, 400);
  }, ms);
}

// ---------- Sheets that slide up from the bottom ----------
let openSheet = null;
function showSheet(el) {
  if (openSheet && openSheet !== el) hideSheet(openSheet, true);
  openSheet = el;
  scrim.hidden = false;
  el.hidden = false;
  el.style.transform = "";
  void el.offsetWidth;
  scrim.classList.add("show");
  el.classList.add("open");
  hideCoachNow();
}
function hideSheet(el = openSheet, instant = false) {
  if (!el) return;
  el.classList.remove("open");
  el.style.transform = "";
  if (openSheet === el) openSheet = null;
  if (el === cardSheet) { if (document.activeElement === nameInput) nameInput.blur(); cardBird = null; }
  if (!openSheet) scrim.classList.remove("show");
  const done = () => {
    if (!el.classList.contains("open")) el.hidden = true;
    if (!openSheet) scrim.hidden = true;
  };
  if (instant) done(); else setTimeout(done, 450);
}
scrim.addEventListener("click", () => hideSheet());
for (const b of document.querySelectorAll("[data-close]")) b.addEventListener("click", () => hideSheet());
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && openSheet) hideSheet();
  if (!started && (e.key === "Enter" || e.key === " ")) begin();
});
// Pull a sheet down to close it, like on an iPhone
for (const sheet of document.querySelectorAll(".sheet")) {
  let startY = null, dy = 0;
  const grab = (e) => {
    if (e.target.closest("button, input")) return;
    startY = e.clientY; dy = 0;
    sheet.style.transition = "none";
    try { sheet.setPointerCapture(e.pointerId); } catch (_) { /* fine */ }
  };
  for (const h of sheet.querySelectorAll(".grabber, .sheet-head")) h.addEventListener("pointerdown", grab);
  sheet.addEventListener("pointermove", (e) => {
    if (startY === null) return;
    dy = Math.max(0, e.clientY - startY);
    sheet.style.transform = `translate(-50%, ${dy}px)`;
  });
  const release = () => {
    if (startY === null) return;
    startY = null;
    sheet.style.transition = "";
    if (dy > 110) hideSheet(sheet); else sheet.style.transform = "";
  };
  sheet.addEventListener("pointerup", release);
  sheet.addEventListener("pointercancel", release);
}

// ---------- The Market ----------
let marketTab = "birds";
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function priceButton(price, label, enabled, onClick) {
  const b = el("button", "buy");
  b.type = "button";
  b.append(el("i", "egg-dot"), document.createTextNode(String(price)));
  b.setAttribute("aria-label", label);
  b.disabled = !enabled;
  b.addEventListener("click", () => { if (!b.disabled) onClick(); });
  return b;
}
function openMarket() {
  marketPick = null;
  renderMarket();
  showSheet(marketSheet);
  marketGrid.scrollTop = 0;
  dismissCoach("market");
  Sound.tick();
}
const birdCount = (id) => farms[id].birds.length + (id === game.farm ? fx.crates.length : 0);
tabBirds.addEventListener("click", () => { marketTab = "birds"; renderMarket(); marketGrid.scrollTop = 0; Sound.tick(); });
tabYard.addEventListener("click", () => { marketTab = "yard"; renderMarket(); marketGrid.scrollTop = 0; Sound.tick(); });
tabCoop.addEventListener("click", () => { marketTab = "house"; renderMarket(); marketGrid.scrollTop = 0; Sound.tick(); });

function spend(n) { game.eggs -= n; updateHud(); }
function buyBird(key, sex = "hen") {
  const B = BREEDS[key], id = farmOfBreed(key), st = farms[id];
  if (!st.unlocked || game.eggs < B.price || birdCount(id) >= capacityOf(id)) return;
  if (id === "backyard" && (B.tier || 1) > farms.backyard.tier) return;
  spend(B.price);
  Sound.sparkle();
  const word = sex === "rooster" ? `boy ${babyWord(key)}` : babyWord(key);
  if (id === game.farm) {
    const c = places.coop, sc = scaleAt(c.y), geo = houseGeo();
    fx.crates.push({ x: clampX(c.x + (geo.halfW + 40 + rand(0, 50)) * sc), y: clampY(c.y + rand(46, 90) * sc), t: 0, breed: key, sex, opened: false });
    hideSheet();
    toast(scene === "yard" ? `A ${B.name} ${word} is here! ${SPECIES[B.species].icon}` : `A ${B.name} ${word} is waiting in the yard!`);
  } else {
    const c = addBirdToFarm(id, key, 0.12, sex);
    c.needsSpot = true;
    c.geno = marketGeno(key, sex);
    renderMarket();
    toast(`A ${B.name} ${word} is waiting at the ${FARMS[id].name}! Tap the map to visit`, 3200);
  }
  save();
}
// ---------- The Map: travel between your farms ----------
function openMap() {
  renderMap();
  showSheet(mapSheet);
  mapGrid.scrollTop = 0;
  dismissCoach("map");
  Sound.tick();
}
function renderMap() {
  mapGrid.textContent = "";
  for (const id of FARM_ORDER) {
    const Fm = FARMS[id], st = farms[id], here = id === game.farm;
    const card = el("div", "farm-card" + (st.unlocked ? "" : " locked") + (here ? " here" : ""));
    const cv = el("canvas", "farm-mini");
    drawFarmMini(cv, id);
    const waiting = st.nestEggs.length + st.yardEggs.length;
    const n = birdCount(id);
    const sub = st.unlocked
      ? `${n} ${n === 1 ? "bird" : "birds"}${waiting ? ` · ${waiting} ${waiting === 1 ? "egg" : "eggs"} waiting` : ""}`
      : Fm.blurb;
    card.append(cv, el("div", "farm-name", `${Fm.emoji} ${Fm.name}`), el("div", "farm-sub", sub));
    let b;
    if (here) { b = el("button", "buy here-btn", "You're here"); b.type = "button"; b.disabled = true; }
    else if (st.unlocked) { b = el("button", "buy visit", "Visit"); b.type = "button"; b.addEventListener("click", () => travelTo(id)); }
    else {
      b = el("button", "buy");
      b.type = "button";
      b.append(document.createTextNode("Unlock · "), el("i", "egg-dot"), document.createTextNode(String(Fm.price)));
      b.setAttribute("aria-label", `Unlock the ${Fm.name} for ${Fm.price} eggs`);
      b.disabled = game.eggs < Fm.price;
      b.addEventListener("click", () => { if (!b.disabled) unlockFarm(id); });
    }
    card.append(b);
    mapGrid.append(card);
  }
  const fair = el("div", "farm-card fair-card");
  const fb = el("button", "buy visit", "Go to the Show");
  fb.type = "button";
  fb.addEventListener("click", () => { hideSheet(undefined, true); openFair(); });
  fair.append(el("div", "fair-emoji", "🦖"), el("div", "farm-name", "Dino Show"), el("div", "farm-sub", "Show your dinosaurs and win ribbons!"), fb);
  mapGrid.append(fair);
}
function unlockFarm(id) {
  const Fm = FARMS[id], st = farms[id];
  if (st.unlocked || game.eggs < Fm.price) return;
  spend(Fm.price);
  st.unlocked = true;
  Fm.starter.forEach((key, i) => {   // a boy and some girls, so they can have babies
    const c = addBirdToFarm(id, key, 1, i === 0 && Fm.starter.length > 1 ? "rooster" : "hen");
    c.eggClock = rand(10, 30); c.needsSpot = true;
    game.maleGift[kindOfBreed(key)] = true;
  });
  Sound.fanfare();
  save();
  travelTo(id, true);
}
function travelTo(id, firstVisit) {
  if (trans.on || id === game.farm || !farms[id].unlocked) return;
  hideSheet();
  const mid = { x: view.W / 2, y: view.H * 0.55 };
  Object.assign(trans, { on: true, t: 0, to: "yard", kind: "travel", farmTo: id, firstVisit: !!firstVisit, switched: false, f1: mid, f2: mid });
  hideCoachNow();
  for (const c of F.birds) c.tagT = 0;
  Sound.whoosh();
}
// Tidy up the birds on the farm we're leaving, so they keep living on their own
function leaveFarm() {
  for (const c of F.birds) {
    if (c.broody) continue;
    c.goal = null; c.nestClaim = -1; c.pile = null; c.bfly = null;
    c.z = 0; c.vz = 0; c.alpha = 1; c.enterT = 0; c.pendingYardLay = false;
    c.wet = 0; c.tip = 0; c.fan = 0; c.nestBox = -1;
    c.loc = isBedtime() ? "coop" : "yard";
    c.state = "idle"; c.t = rand(0.3, 1.5);
  }
  for (const cr of fx.crates) if (!cr.opened) { const nb = addBirdToFarm(game.farm, cr.breed, 0.12, cr.sex); nb.needsSpot = true; nb.geno = marketGeno(cr.breed, cr.sex || "hen"); }
  fx.crates = []; fx.grains = []; fx.butterflies = []; fx.fireflies = []; fx.particles = []; fx.weather = [];
  visitor = null; hawk = null; fox = null; fx.flyers.forEach((f) => { f.t = f.dur; });
  Music.radioOn = false; Music.discoOn = false;
}
// Wake up the birds on the farm we've arrived at
function arriveFarm() {
  const P = places;
  for (const c of F.birds) {
    if (c.broody) {
      const r = broodyFor(c);
      if (r) { c.loc = "nest"; c.nestBox = r.box; c.state = "broody"; c.sit = 1; continue; }
      c.broody = false;
    }
    c.goal = null; c.nestClaim = -1; c.z = 0; c.vz = 0; c.alpha = 1; c.wet = 0;
    if (c.needsSpot) {
      const sc = scaleAt(P.coop.y);
      c.x = P.coop.x + (houseGeo().halfW + rand(20, 160)) * sc;
      c.y = P.coop.y + rand(40, 110) * sc;
      c.needsSpot = false;
    }
    c.x = clampX(c.x); c.y = clampY(c.y);
    if (isBedtime()) { goRoost(c); c.popIn = 0; }
    else { c.loc = "yard"; c.state = "idle"; c.t = rand(0.2, 1.5); c.sit = 0; c.sleep = 0; }
  }
  shown.feeder = F.feeder; shown.water = F.water;
}

// ---------- A bird's name card ----------
let cardBird = null, cardTimer = 0;
function openCard(c) {
  cardBird = c;
  nameInput.value = c.name;
  renderDress();
  renderGenes();
  resetRehome();
  pedView.hidden = true; pedBtn.classList.remove("on");
  nameClear.hidden = true;
  nameDone.hidden = true;
  updateCardText();
  showSheet(cardSheet);
  Sound.tick();
}
function updateCardText() {
  const c = cardBird;
  if (!c) return;
  const B = lookOf(c), S = SP(c), grown = c.growth >= 1, W = KINDS[kindOf(c)];
  const who = grown || (c.sexKnown && isRooster(c)) ? sexWord(c) : babyWord(c.breed);
  if (W.sterile) cardBreed.textContent = `${B.name} · a mule duck`;
  else if (isRooster(c) && (grown || c.sexKnown)) cardBreed.textContent = `${B.name} ${who}${grown ? " · a dad" : ""}`;
  else cardBreed.textContent = `${B.name} ${who} · lays ${B.egg.name.toLowerCase()} eggs`;
  const [mt, me] = moodText(c);
  cardMood.textContent = `${me} ${mt}`;
  if (c.growth < 1) {
    cardStats.textContent = `A baby ${babyWord(c.breed)}, growing up. ${Math.round(c.growth * 100)}% of the way to a grown-up ${S.adult}!`;
    growBar.hidden = false;
    growFill.style.width = `${Math.round(c.growth * 100)}%`;
  } else {
    if (W.sterile) cardStats.textContent = "Mule ducks are big and friendly, but they can't lay eggs or have babies";
    else if (isRooster(c)) {
      const s = flockStats(farmOfBreed(c.breed))[kindOf(c)], per = s && s.males ? Math.round(s.females / s.males) : 0;
      cardStats.textContent = W.pairs ? "Looks after his partner" : `Keeps watch over ${per} ${per === 1 ? W.female : plural(W.female)}`;
    } else cardStats.textContent = c.laid ? `Has laid ${c.laid} ${c.laid === 1 ? "egg" : "eggs"} in your valley` : "Hasn't laid an egg here yet";
    if (c.ribbons) cardStats.textContent += `. 🏅 ${c.ribbons} fair ${c.ribbons === 1 ? "ribbon" : "ribbons"}`;
    if (c.kids) cardStats.textContent += `. ${isRooster(c) ? "Dad" : "Mom"} of ${c.kids} ${c.kids === 1 ? "baby" : "babies"}!`;
    growBar.hidden = true;
  }
  if (c.mom && c.dad) cardStats.textContent += ` (Mom: ${c.mom} · Dad: ${c.dad})`;
}
// The genes this bird shows, and the ones it's secretly carrying
function renderGenes() {
  const box = $("cardGenes");
  box.textContent = "";
  if (!cardBird) return;
  const chips = geneChips(cardBird);
  if (!chips.length) { box.append(el("span", "gene-chip plain", "Plain wild genes")); return; }
  for (const ch of chips) box.append(el("span", "gene-chip" + (ch.shows ? "" : " carried"), ch.text));
}
// Renaming a bird. Tapping the name highlights it, so you can just type a
// new one. The × clears it. If you leave it empty, the old name comes back.
const nameClear = $("nameClear");
const nameDone = $("nameDone");
let nameBefore = "";
const cleanName = (v) => v.replace(/\s+/g, " ").trim().slice(0, 16);
nameInput.addEventListener("focus", () => {
  nameBefore = cardBird ? cardBird.name : "";
  cardSheet.classList.add("editing");
  nameClear.hidden = !nameInput.value;
  nameDone.hidden = false;
  setTimeout(() => { try { nameInput.setSelectionRange(0, nameInput.value.length); } catch (e) { /* fine */ } }, 30);
  followKeyboard();
});
nameInput.addEventListener("input", () => {
  nameClear.hidden = !nameInput.value;
  const v = cleanName(nameInput.value);
  if (cardBird && v) cardBird.name = v;
});
nameInput.addEventListener("keydown", (e) => { if (e.key === "Enter") nameInput.blur(); });
nameInput.addEventListener("blur", () => {
  if (cardBird) {
    cardBird.name = cleanName(nameInput.value) || nameBefore || cardBird.name;
    nameInput.value = cardBird.name;
    save();
  }
  cardSheet.classList.remove("editing");
  cardSheet.style.bottom = "";
  cardSheet.style.maxHeight = "";
  nameClear.hidden = true;
  nameDone.hidden = true;
  window.scrollTo(0, 0);
  if (resizePending) { resizePending = false; queueResize(); }
});
// pressing × shouldn't close the keyboard, so we stop the tap from stealing focus
nameClear.addEventListener("pointerdown", (e) => e.preventDefault());
nameClear.addEventListener("click", () => { nameInput.value = ""; nameClear.hidden = true; nameInput.focus(); });
nameDone.addEventListener("pointerdown", (e) => e.preventDefault());
nameDone.addEventListener("click", () => nameInput.blur());

// Keep the name card sitting right on top of the on-screen keyboard
function followKeyboard() {
  const vv = window.visualViewport;
  if (!vv || !cardSheet.classList.contains("editing")) return;
  const covered = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
  cardSheet.style.bottom = `${covered}px`;
  cardSheet.style.maxHeight = `${Math.max(150, vv.height - 12)}px`;
}
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", followKeyboard);
  window.visualViewport.addEventListener("scroll", followKeyboard);
}

// ---------- Hints (coach marks) ----------
let coach = null, coachTimer = 0;
function showCoach(key, text, anchor, below, valid) {
  if (game.hints[key]) return;
  coach = { key, anchor, below: !!below, valid };
  coachText.textContent = text;
  coachEl.classList.toggle("below", !!below);
  coachEl.hidden = false;
  positionCoach();
}
function dismissCoach(key) {
  game.hints[key] = true;
  if (coach && coach.key === key) { coach = null; coachEl.hidden = true; }
}
function hideCoachNow() { coach = null; coachEl.hidden = true; }
function positionCoach() {
  if (!coach) return;
  const a = coach.anchor();
  if (!a) { hideCoachNow(); return; }
  coachEl.style.left = `${clamp(a.x, 150, view.w - 150)}px`;
  coachEl.style.top = `${clamp(a.y, 70, view.h - 20)}px`;
}
function pickCoach() {
  if (!started || trans.on || openSheet) { if (coach) hideCoachNow(); return; }
  if (coach) { if (coach.valid && !coach.valid()) hideCoachNow(); return; }
  const H = game.hints;
  const at = (x, y) => () => w2s(x, y);
  const below = (btn, dx = 0) => () => { const r = btn.getBoundingClientRect(); return { x: r.left + r.width / 2 + dx, y: r.bottom }; };
  if (scene === "yard") {
    const ground = view.horizon + (view.H - view.horizon) * 0.5;
    if (!H.treat && !isBedtime()) return showCoach("treat", "Tap the grass to toss the dinosaurs a treat", at(view.W * 0.44, ground), false, () => !isBedtime());
    if (!H.coopEggs && F.nestEggs.length) return showCoach("coopEggs", `Eggs in the ${houseName()}! Tap it to go inside`, () => { const p = badgePos(); return w2s(p.x, p.y - 44); }, false, () => F.nestEggs.length > 0);
    if (!H.feeder && F.feeder < 0.25) return showCoach("feeder", "The feeder is almost empty. Tap it to fill it up", at(places.feeder.x, places.feeder.y - 150 * scaleAt(places.feeder.y)), false, () => F.feeder < 0.25);
    if (!H.water && places.waterer && F.water < 0.25) return showCoach("water", "The waterer is almost empty. Tap it to fill it up", at(places.waterer.x, places.waterer.y - 150 * scaleAt(places.waterer.y)), false, () => F.water < 0.25);
    if (!H.map && !farms.pond.unlocked && game.eggs >= FARMS.pond.price) return showCoach("map", "You can unlock the Duck Pond! Tap here", below(farmBtn), true, () => !farms.pond.unlocked);
    if (!H.incubator && H.treat && game.totalEggs >= 3 && F.birds.some((c) => c.growth >= 1) && game.eggs >= 1 && !isBedtime())
      return showCoach("incubator", "Try hatching an egg! The warm nest is inside", at(rampFoot().x, rampFoot().y - 60));
    if (!H.market && game.eggs >= 8 && F.birds.length < capacity()) return showCoach("market", "You have enough eggs for a new baby dinosaur!", below(marketBtn, -110), true);
    if (!H.door && game.farm === "backyard" && isBedtime() && allInside() && !F.doorClosed) return showCoach("door", "Everyone's inside. Tap the door to close it", () => { const p = badgePos(); return w2s(p.x, p.y - (F.nestEggs.length ? 44 : 0)); }, false, () => isBedtime() && !F.doorClosed);
    const someone = F.birds.find((o) => o.loc === "yard" && !isBaby(o) && o.state !== "enter" && o.state !== "exit");
    const over = (c) => () => (c.loc === "yard" ? w2s(c.x, c.y - c.z - (headH(c) + 14) * scaleAt(c.y)) : null);
    if (!H.pet && H.treat && game.totalEggs >= 2 && !isBedtime() && someone) return showCoach("pet", "Slide your finger across a dinosaur to pet it", over(someone), false, () => someone.loc === "yard");
    if (!H.hold && H.pet && !isBedtime() && someone) return showCoach("hold", "Press and hold a dinosaur to pick it up", over(someone), false, () => someone.loc === "yard");
  } else {
    if (!H.collect && F.nestEggs.length) return showCoach("collect", "Tap each egg to put it in your basket", () => { const p = nestEggPos(F.nestEggs[0]); return w2s(p.x, p.y - 40); }, false, () => F.nestEggs.length > 0);
    if (!H.decorate && F.decor.length) return showCoach("decorate", "Drag decorations to move them around", () => { const r = decorRect(F.decor[F.decor.length - 1]); return w2s(r.cx, r.cy - r.size * 0.6); });
  }
}

// ---------- HUD buttons ----------
marketBtn.addEventListener("click", () => { Sound.unlock(); if (!started) begin(); openMarket(); });
farmBtn.addEventListener("click", () => { Sound.unlock(); if (!started) begin(); openMap(); });
backBtn.addEventListener("click", () => goToScene("yard"));
soundBtn.addEventListener("click", () => {
  Sound.unlock();
  if (!started) begin();
  game.muted = !game.muted;
  Sound.setMuted(game.muted);
  setMuteUI();
  save();
});
function setMuteUI() {
  $("soundOn").hidden = game.muted;
  $("soundOff").hidden = !game.muted;
  soundBtn.setAttribute("aria-label", game.muted ? "Turn sound on" : "Turn sound off");
  soundBtn.setAttribute("aria-pressed", String(!game.muted));
}

// ---------- Moving between the yard, the coop, and other farms ----------
const trans = { on: false, t: 0, dur: 0.8, to: "yard", kind: "scene", farmTo: null, firstVisit: false, f1: { x: 0, y: 0 }, f2: { x: 0, y: 0 }, switched: false };
function goToScene(to) {
  if (trans.on || scene === to) return;
  const toCoop = to === "coop";
  const door = coopDoorPt(), sc = scaleAt(places.coop.y);
  const coopFocus = { x: door.x, y: places.coop.y - (houseGeo().floorH + 30) * sc };
  const roomFocus = { x: room.door.x + room.door.w / 2, y: room.door.y + room.door.h * 0.45 };
  Object.assign(trans, { on: true, t: 0, to, kind: "scene", switched: false, f1: toCoop ? coopFocus : roomFocus, f2: toCoop ? roomFocus : coopFocus });
  hideCoachNow();
  for (const c of F.birds) c.tagT = 0;
  Sound.door();
}
function updateTransition(dt) {
  if (!trans.on) return;
  trans.t += dt;
  if (!trans.switched && trans.t >= trans.dur * 0.5) {
    trans.switched = true;
    if (trans.kind === "travel") {
      leaveFarm();
      game.farm = trans.farmTo;
      F = farms[game.farm];
      places = computePlaces(game.farm);
      buildBlades();
      buildBackground();
      layoutInterior();
      buildRoomBg();
      scene = "yard";
      onSceneChanged();
      arriveFarm();
      updateFarmBtn();
      const Fm = FARMS[game.farm];
      choreTick("visit");
      toast(trans.firstVisit && Fm.welcome ? Fm.welcome : `${Fm.emoji} ${Fm.name}`, trans.firstVisit ? 3400 : 1800);
      save();
    } else {
      scene = trans.to;
      onSceneChanged();
    }
  }
  if (trans.t >= trans.dur) trans.on = false;
}
function onSceneChanged() {
  const inCoop = scene === "coop";
  document.body.classList.toggle("in-coop", inCoop);
  backBtn.hidden = !inCoop;
  fx.particles.length = 0;
  if (inCoop) { dismissCoach("coopEggs"); for (const c of F.birds) if (c.loc !== "yard") c.popIn = 0; }
  else { Music.radioOn = false; Music.discoOn = false; }
}

// ---------- Start ----------
let wakeLock = null;
async function keepAwake() {
  try {
    if ("wakeLock" in navigator && document.visibilityState === "visible" && !wakeLock) {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    }
  } catch (e) { /* the screen may dim; that's okay */ }
}
// On the website, explain how to keep the game for offline play.
// (Hidden when it's already installed, or when it's the downloaded file.)
function setupOfflineHint() {
  const hint = $("offlineHint");
  const installed = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  if (!hint || installed || location.protocol !== "https:") return;
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (IS3D && !apple) return;            // (the one-file download is only for the flat game)
  const shareIcon = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 10H5.5v10h13V10H17" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  hint.innerHTML = apple
    ? `To play without internet, tap <b>Share</b> ${shareIcon} then <b>Add to Home Screen</b>`
    : `<a href="download/BackyardBirdFarm.html" download="BackyardBirdFarm.html">⬇ Download to play offline</a>`;
  hint.hidden = false;
}

function begin() {
  if (started) return;
  started = true;
  Sound.unlock();
  titleEl.classList.add("gone");
  setTimeout(() => { titleEl.hidden = true; }, 950);
  keepAwake();
  if (welcomeMsg) setTimeout(() => toast(welcomeMsg, 3600), 400);
}
for (const type of ["pointerup", "touchend", "click", "keydown"]) {
  window.addEventListener(type, () => { if (!Sound.ctx || Sound.ctx.state !== "running") Sound.unlock(); }, { capture: true, passive: true });
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    if (started) { keepAwake(); Sound.unlock(); }
    lastFrame = performance.now();
    catchUpAfterBackground();
  } else {
    hiddenAt = Date.now();
    save();
  }
});
window.addEventListener("pagehide", () => save());


// How many days each kind of egg really takes to hatch
for (const k in SPECIES) SPECIES[k].incubate = 14;

window.addEventListener("keydown", (e) => { if (e.key === "Escape" && candleEgg) closeCandle(); });
let stickerT = 1;

/* ================================================================
   19. HATCHING EGGS (the incubator)
   ================================================================
   Every house has an incubator inside: a warm box that keeps eggs cozy
   until they hatch. Pick a mom and a dad, then take care of the eggs
   like a real farmer: keep them at 99.5°F, keep the air damp, and turn
   them. Candle them to see which ones are growing. For the last three
   days ("lockdown") stop turning and make it extra damp. Then watch
   the babies pip, zip, and pop out! (Each kind of egg takes its real
   number of days: 21 for chickens, 28 for ducks...)
*/
// A bigger house has room for a bigger incubator (and it turns the eggs for you)
const incSlots = (st = F) => [0, 3, 6, 8][st.tier] || 3;
const hatchSheet = $("hatch");
const hatchSlotsEl = $("hatchSlots");
const hatchPickEl = $("hatchPick");
const hatchNote = $("hatchNote");
const hatchMachine = $("hatchMachine");
const hatchControls = $("hatchControls");
const candleEl = $("candle");
const candleCanvas = $("candleCanvas");
const candleText = $("candleText");

const incubateDays = (breed) => BREEDS[breed].incubate || SPECIES[BREEDS[breed].species].incubate || 21;
const incubateSeconds = (breed) => incubateDays(breed) * SETTINGS.secondsPerIncubationDay;
// "delay" is time lost when the eggs were too cold, too dry, or not turned
const eggProgress = (e) => clamp(((Date.now() - e.startedAt) / 1000 - (e.delay || 0)) / incubateSeconds(e.breed));
const eggDay = (e) => Math.min(incubateDays(e.breed), Math.floor(eggProgress(e) * incubateDays(e.breed)) + 1);
const eggReady = (e) => e.fertile !== false && eggProgress(e) >= 1;
const inLockdown = (e) => eggProgress(e) >= (incubateDays(e.breed) - 3) / incubateDays(e.breed);
const canSeeInside = (e) => eggDay(e) >= 7;          // candling shows if an egg is growing after about a week
const roomToHatch = () => capacity() - birdCount(game.farm) - F.incubator.filter((e) => !e.baby && e.fertile !== false).length;

// ---------- Keeping the eggs just right ----------
// Real incubators stay at 99.5°F. Eggs get turned a few times a day, and
// the air needs to be damp (45-55%). For the last 3 days ("lockdown")
// you stop turning and make it extra damp (65-75%) so the chick's shell
// membrane stays soft enough to break through.
const incState = (st = F) => st.inc || (st.inc = { temp: 99.5, hum: 52, turn: 1, nextBump: rand(25, 45), tilt: 0 });
const tempOK = (s) => s.temp >= 99 && s.temp <= 100;
const humOK = (s, lock) => (lock ? s.hum >= 65 && s.hum <= 80 : s.hum >= 45 && s.hum <= 62);
const autoTurn = (st = F) => st.tier >= 2;
function updateIncubators(dt) {
  const s = incState(), eggs = F.incubator.filter((e) => !e.baby);
  for (const e of F.incubator) if (e.wobble > 0) e.wobble = Math.max(0, e.wobble - dt * 1.5);
  s.tilt += ((s.turn > 0.5 ? 0.22 : -0.22) * (autoTurn() ? Math.sin(clock * 0.3) : 1) - s.tilt) * Math.min(1, dt * 2);
  if (!eggs.length) return;
  // Things slowly drift: the room gets chilly or warm, and the water dries up
  s.nextBump -= dt;
  if (s.nextBump <= 0) { s.nextBump = rand(30, 55); s.temp += pick([-1, 1]) * rand(0.8, 1.4); }
  s.hum = Math.max(20, s.hum - dt * 0.28);
  if (autoTurn()) s.turn = 1; else s.turn = Math.max(0, s.turn - dt / 50);
  const lock = eggs.some(inLockdown);
  for (const e of eggs) {
    if (e.fertile === false || eggReady(e)) continue;
    let rate = 1;
    if (!tempOK(s)) rate *= 0.5;
    if (!humOK(s, inLockdown(e))) rate *= 0.75;
    if (!inLockdown(e) && s.turn < 0.25) rate *= 0.75;
    e.delay = (e.delay || 0) + dt * (1 - rate);
  }
  // Ready eggs hatch all by themselves: first a tiny hole ("pipping"), then a crack all around ("zipping")
  for (const e of eggs) {
    if (!eggReady(e)) continue;
    if (IS3D && window.BIRD3D.holdHatch && window.BIRD3D.holdHatch(e, dt)) continue;   // the 3D game lets you hold it while it hatches
    const before = Math.floor(e.crack || 0);
    e.crack = (e.crack || 0) + dt / 3.5;
    if (Math.floor(e.crack) > before && e.crack < 3 && openSheet === hatchSheet) { Sound.crack(Math.floor(e.crack)); e.wobble = 1; }
    if (e.crack >= 3) hatchBaby(e);
  }
  if (lock && !s.lockSaid && openSheet === hatchSheet) { s.lockSaid = true; }
}
function nudgeTemp(d) { const s = incState(); s.temp = Math.round((s.temp + d) * 10) / 10; Sound.tick(); choreTick("tend"); updateSlotText(); }
function addWater() { const s = incState(); s.hum = Math.min(82, s.hum + 10); Sound.pour(0, true); choreTick("tend"); updateSlotText(); }
function turnEggs() {
  const s = incState();
  if (autoTurn() || F.incubator.every((e) => e.baby || inLockdown(e))) return;
  s.turn = 1; s.tilt = -s.tilt; Sound.whoosh(); choreTick("turn");
  for (const e of F.incubator) e.wobble = 0.8;
  updateSlotText();
}

function openIncubator() {
  renderHatch();
  showSheet(hatchSheet);
  dismissCoach("incubator");
  Sound.tick();
}
let slotViews = [];    // the picture + words for each incubator slot
let candleEgg = null;  // the egg you're peeking into
let ctl = {};          // the incubator's buttons and readouts
function renderHatch() {
  const kinds = [...new Set(F.birds.filter((c) => c.growth >= 1 && canLay(c)).map((c) => c.breed))];
  const seen = new Set(), parts = [];
  for (const k of kinds) { const w = `${babyWord(k)}s take ${incubateDays(k)} days`; if (!seen.has(w)) { seen.add(w); parts.push(w); } }
  const list = parts.slice(0, 3), said = list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}` : list[0] || "";
  hatchNote.textContent = `${said ? cap1(said) + ". " : ""}Keep it at 99.5°F, keep the air damp, and turn the eggs. For the last 3 days ("lockdown") stop turning and make it extra damp!`;
  // the controls
  hatchControls.textContent = "";
  const mk = (cls, text, fn, label) => { const b = el("button", "inc-btn " + cls, text); b.type = "button"; if (label) b.setAttribute("aria-label", label); b.addEventListener("click", fn); return b; };
  const temp = el("div", "inc-group");
  ctl.tempVal = el("span", "inc-val");
  temp.append(el("span", "inc-label", "🌡 Heat"), mk("round", "−", () => nudgeTemp(-0.5), "Cooler"), ctl.tempVal, mk("round", "+", () => nudgeTemp(0.5), "Warmer"));
  const hum = el("div", "inc-group");
  ctl.humVal = el("span", "inc-val");
  hum.append(el("span", "inc-label", "💧 Damp"), ctl.humVal, mk("", "Add water", addWater));
  const turn = el("div", "inc-group");
  ctl.turnBtn = mk("", "🔄 Turn eggs", turnEggs);
  ctl.turnVal = el("span", "inc-val small");
  turn.append(ctl.turnBtn, ctl.turnVal);
  ctl.status = el("p", "inc-status");
  hatchControls.append(temp, hum, turn, ctl.status);
  // the egg spots
  hatchSlotsEl.textContent = "";
  slotViews = [];
  for (let i = 0; i < incSlots(); i++) {
    const e = F.incubator[i];
    const card = el("div", "slot" + (e ? "" : " empty"));
    const cv = el("canvas", "slot-egg"), label = el("div", "slot-label"), bar = el("div", "slot-bar"), fill = el("span"), row = el("div", "slot-actions");
    bar.append(fill);
    card.append(cv, label, bar, row);
    if (e) {
      cv.addEventListener("click", () => tapSlotEgg(e));
      const look = el("button", "slot-btn", "🔦 Candle");
      look.type = "button";
      look.addEventListener("click", () => openCandle(e));
      const out = el("button", "slot-btn light", "Take it out");
      out.type = "button";
      out.addEventListener("click", () => removeClearEgg(e));
      row.append(look, out);
      Object.assign(card.dataset, { idx: i });
      slotViews.push({ e, cv, card, label, fill, row, look, out, idx: i });
    } else slotViews.push({ e: null, cv, card, label, fill, row, idx: i });
    hatchSlotsEl.append(card);
  }
  renderPick();
  updateSlotText();
}
function updateSlotText() {
  const s = incState(), eggs = F.incubator.filter((e) => !e.baby), lock = eggs.some(inLockdown);
  if (ctl.tempVal) {
    ctl.tempVal.textContent = `${s.temp.toFixed(1)}°F`;
    ctl.tempVal.classList.toggle("bad", !tempOK(s));
    ctl.humVal.textContent = `${Math.round(s.hum)}%`;
    ctl.humVal.classList.toggle("bad", !humOK(s, lock));
    const auto = autoTurn();
    ctl.turnBtn.disabled = auto || !eggs.length || eggs.every(inLockdown);
    ctl.turnVal.textContent = auto ? "Automatic turner" : lock && eggs.every(inLockdown) ? "No turning in lockdown" : s.turn < 0.25 ? "Needs turning!" : "Turned";
    ctl.turnVal.classList.toggle("bad", !auto && s.turn < 0.25 && !eggs.every(inLockdown));
    let msg;
    if (!eggs.length) msg = "Put an egg in to start. Babies get one copy of every gene from Mom and one from Dad!";
    else if (s.temp < 99) msg = "Brr! The eggs are getting chilly. Turn up the heat.";
    else if (s.temp > 100) msg = "Too hot! Turn the heat down a little.";
    else if (!humOK(s, lock) && s.hum < (lock ? 65 : 45)) msg = lock ? "🔒 Lockdown! Make it extra damp (65-75%) so the babies can hatch." : "The air is getting dry. Add some water!";
    else if (!humOK(s, lock)) msg = "A little too damp. It will dry out soon.";
    else if (!autoTurn() && s.turn < 0.25 && !eggs.every(inLockdown)) msg = "Time to turn the eggs! Dinosaur moms and dads took good care of their eggs, too.";
    else msg = lock ? "🔒 Lockdown: no turning, and nice and damp. Almost hatching time!" : "Everything is just right! 🥰";
    ctl.status.textContent = msg;
  }
  for (const v of slotViews) {
    const e = v.e;
    if (!e) { v.label.textContent = "Empty"; continue; }
    const ready = eggReady(e) || e.baby, clear = e.fertile === false && canSeeInside(e);
    v.card.classList.toggle("ready", !!ready);
    v.card.classList.toggle("clear", clear);
    v.fill.style.width = `${Math.round(eggProgress(e) * 100)}%`;
    if (e.baby) v.label.textContent = `Welcome, ${e.baby.name}! 🐣`;
    else if (clear && eggProgress(e) >= 1) v.label.textContent = "This egg didn't hatch";
    else if (ready) v.label.textContent = e.crack >= 2 ? "Zipping! Almost out!" : e.crack >= 1 ? "Pipping! A tiny hole!" : "Hatching! Tap to cheer";
    else v.label.textContent = `Day ${eggDay(e)} of ${incubateDays(e.breed)}${inLockdown(e) ? " · 🔒" : ""}`;
    v.look.hidden = !!ready;
    v.out.hidden = !(e.fertile === false && (e.candled || eggProgress(e) >= 1)) || !!e.baby;
  }
}
// An egg that isn't growing (it was never fertile) can come out; you get it back
function removeClearEgg(e) {
  F.incubator = F.incubator.filter((x) => x !== e);
  const v = eggValueOf(e.breed, false);
  game.eggs += v; updateHud();
  toast(`You took out the clear egg. Not every egg has a baby in it. (+${v} ${v === 1 ? "egg" : "eggs"} back)`, 3400);
  Sound.pop();
  renderHatch();
  save();
}
// Pick a mom and a dad, see what the babies might look like, then keep the egg warm
let hatchMom = null, hatchDad = null;
function chipRow(label, birds, chosen, onPick) {
  const row = el("div", "dad-row");
  row.append(el("span", "dad-label", label));
  const list = el("div", "chip-list");
  for (const b of birds) {
    const chip = el("button", "dad-chip" + (b === chosen ? " on" : ""));
    chip.type = "button";
    const dot = el("i", "egg-dot");
    dot.style.background = lookOf(b).body;
    chip.append(dot, document.createTextNode(b.name));
    chip.title = `${lookOf(b).name} ${sexWord(b)}`;
    chip.setAttribute("aria-pressed", String(b === chosen));
    chip.setAttribute("aria-label", `${b.name} the ${lookOf(b).name} ${sexWord(b)}`);
    chip.addEventListener("click", () => { onPick(b); Sound.tick(); renderPick(); });
    list.append(chip);
  }
  row.append(list);
  return row;
}
function renderPick() {
  hatchPickEl.textContent = "";
  const free = F.incubator.length < incSlots(), room = roomToHatch();
  const moms = F.birds.filter((c) => c.growth >= 1 && canLay(c) && !c.broody);
  hatchPickEl.append(el("div", "pick-head", free ? "Pick a mom and a dad" : "Every spot is full"));
  if (!moms.length) { hatchPickEl.append(el("p", "pick-empty", "When your girls grow up, you can hatch their eggs here.")); return; }
  if (!moms.includes(hatchMom)) hatchMom = moms[0];
  hatchPickEl.append(chipRow("Mom", moms, hatchMom, (b) => { hatchMom = b; }));
  const mk = kindOf(hatchMom), W = KINDS[mk];
  const dads = F.birds.filter((c) => c.growth >= 1 && isRooster(c) && canMate(mk, kindOf(c)) !== "no");
  if (!dads.length) {
    hatchPickEl.append(el("p", "pick-empty", `${cap1(W.female)} eggs need a ${W.male} dad to hatch. You can trade eggs for one at the Trading Stones!`));
    return;
  }
  if (!dads.includes(hatchDad)) hatchDad = dads.find((d) => kindOf(d) === mk) || dads[0];
  hatchPickEl.append(chipRow("Dad", dads, hatchDad, (b) => { hatchDad = b; }));
  const odds = hatchOdds(hatchMom, hatchDad), box = el("div", "odds");
  box.append(el("div", "odds-head", "What might hatch?"));
  if (odds.names.length) box.append(el("p", "odds-name", `${odds.names.length > 1 ? "Names" : "Name"}: ${odds.names.join(" · ")}`));
  for (const o of odds.list) {
    const r = el("div", "odds-row"), bar = el("span", "odds-bar"), fill = el("i");
    fill.style.width = `${o.pct}%`;
    bar.append(fill);
    r.append(el("span", "odds-pct", `${o.pct}%`), bar, el("span", "odds-label", o.label));
    box.append(r);
  }
  if (canMate(mk, kindOf(hatchDad)) === "mule") box.append(el("p", "odds-note", ""));
  if (odds.autosex) box.append(el("p", "odds-note", "🎀 You'll be able to tell the boys from the girls the day they hatch!"));
  hatchPickEl.append(box);
  if (room <= 0) hatchPickEl.append(el("p", "pick-empty", `There's no room in the ${houseName()} for another baby right now.`));
  const cost = eggValueOf(hatchMom.breed, false);
  const go = el("button", "pick-egg go");
  go.type = "button";
  const dot = el("i", "egg-dot");
  dot.style.background = eggLookOf(hatchMom).color;
  const price = el("span", "pick-cost");
  price.append(el("i", "egg-dot"), document.createTextNode(String(cost)));
  go.append(dot, el("span", "pick-name", `Set ${hatchMom.name}'s egg`), price);
  go.setAttribute("aria-label", `Put ${hatchMom.name}'s egg in the warm nest for ${cost} ${cost === 1 ? "egg" : "eggs"}`);
  go.disabled = !free || room <= 0 || game.eggs < cost;
  go.addEventListener("click", addToIncubator);
  hatchPickEl.append(go);
}
function addToIncubator() {
  const mom = hatchMom, dad = hatchDad;
  if (!mom || !dad || !F.birds.includes(mom) || !F.birds.includes(dad)) return;
  const cost = eggValueOf(mom.breed, false);
  if (F.incubator.length >= incSlots() || roomToHatch() <= 0 || game.eggs < cost) return;
  spend(cost);
  // Not every egg is fertile. (Candling after a week shows which ones are growing.)
  F.incubator.push({ breed: mom.breed, mom: parentRec(mom), dad: parentRec(dad), egg: eggLookOf(mom), startedAt: Date.now(), delay: 0, fertile: game.stats.hatched === 0 || Math.random() < 0.9, crack: 0, wobble: 0.8 });   // your very first egg always works
  Sound.chime();
  choreTick("set");
  renderHatch();
  save();
}
// Tapping an egg: a gentle wiggle, or (when it's hatching) cheering the chick on!
function tapSlotEgg(e) {
  if (e.baby) return;
  if (!eggReady(e)) { e.wobble = 0.7; Sound.tick(); return; }
  e.crack = (e.crack || 0) + 0.6;
  e.wobble = 1;
  Sound.crack(Math.min(3, Math.ceil(e.crack)));
  if (e.crack >= 3) hatchBaby(e);
  updateSlotText();
}
// Make a new baby from a mom and dad (used by the incubator and by broody hens)
function makeChick(kind, mom, dad, where) {
  const sex = Math.random() < 0.5 ? "rooster" : "hen";
  let breed = mom.breed, cross = null, geno = null, sexKnown = false, hidden = false, mule = false, mutation = null;
  if (mom && dad && canMate(kindOfBreed(mom.breed), kindOfBreed(dad.breed)) === "mule") {
    mule = true; breed = "mulard";
    game.crossesSeen.Mulard = true;
  } else if (mom && dad) {
    const momG = genoOfRec(mom), dadG = genoOfRec(dad);   // Mom and Dad each pass on one copy of every gene
    geno = inheritGenes(kind, momG, dadG, sex);
    mutation = maybeMutate(kind, geno);                   // once in a while: a brand-new gene!
    if (mutation) game.stats.mutations = (game.stats.mutations || 0) + 1;
    const L = LOOKS[kind](geno, isMaleSex(sex));
    ({ breed, cross } = nameChick(kind, mom, dad, geno, sex, L));
    if (cross && NAMED_CROSSES.some((x) => x.name === cross)) game.crossesSeen[cross] = true;
    sexKnown = isAutosexing(kind, momG, dadG);
    hidden = showedHiddenGene(kind, momG, dadG, geno);
    if (sexKnown) game.stats.autosex = (game.stats.autosex || 0) + 1;
    if (hidden) game.stats.hidden = (game.stats.hidden || 0) + 1;
  }
  const c = makeBird({
    breed, geno, cross, sex, sexKnown, ped: pedOf(mom, dad),
    mom: mom && dad ? recName(mom) : null, dad: mom && dad ? recName(dad) : null,
    growth: 0.12, food: 0.95, water: 0.95, joy: 0.95, x: where.x, y: where.y,
  });
  c.momId = mom ? mom.id : -1;
  for (const par of [mom, dad]) { const b = par && FARM_ORDER.flatMap((id) => farms[id].birds).find((x) => x.id === par.id); if (b) b.kids++; }
  game.stats.hatched++;
  let msg = `Welcome, ${c.name}! A brand-new ${lookOf(c).name} ${babyWord(breed)} 🐣`;
  if (mule) msg = `Welcome, ${c.name}! A Mulard duckling 🐣 Mule ducks can't have babies of their own.`;
  else if (cross && NAMED_CROSSES.some((x) => x.name === cross)) msg = `Welcome, ${c.name}! It's ${/^[AEIOU]/.test(cross) ? "an" : "a"} ${cross}! 🐣`;
  if (!mule && !BREEDS[breed].shop && !BREEDS[breed].cross && !game.stickers[breed]) {   // you bred a breed yourself!
    game.stats.bred = (game.stats.bred || 0) + 1;
    msg = `🎉 You bred a true ${BREEDS[breed].name}! Welcome, ${c.name}. A new breed for your Family Tree!`;
  }
  if (mutation) msg += ` 🧪 A mutation! ${c.name} has a brand-new gene: ${mutation}.`;
  else if (sexKnown) msg += ` It's a ${isRooster(c) ? "boy" : "girl"}. You can tell by the fuzz!`;
  else if (hidden) msg += " It's showing a hidden gene! 🎁";
  return { c, msg };
}
function hatchBaby(e) {
  if (e.baby) return;
  const f = rampFoot(), sc = scaleAt(f.y), kind = kindOfBreed(e.breed);
  const mom = e.mom || { breed: e.breed, sex: "hen", name: "", id: -1 }, dad = e.dad;
  const { c, msg } = makeChick(kind, mom, dad, { x: clampX(f.x + rand(-40, 40) * sc), y: clampY(f.y + rand(14, 50) * sc) });
  const perfect = (e.delay || 0) < incubateSeconds(e.breed) * 0.05;   // cared for just right the whole time
  if (perfect) { c.joy = 1; game.stats.perfect = (game.stats.perfect || 0) + 1; }
  c.tagT = 5; c.vz = 170 * sc; c.state = "idle"; c.t = 1.5;
  F.birds.push(c);
  e.baby = c;
  e.popAt = clock;
  choreTick("hatch");
  Sound.call(c, panX(f.x));
  Sound.fanfare();
  if (scene === "coop") confetti(room.incubator.x, room.incubator.y - 60, 30, 24, 1);
  else confetti(f.x, f.y, 50 * sc, 24, sc);
  toast(msg + (perfect ? " Perfect incubating! 🌟" : ""), 4400);
  save();
  const farm = F;   // remember which farm, in case you travel in the next second
  setTimeout(() => {
    farm.incubator = farm.incubator.filter((x) => x !== e);
    if (openSheet === hatchSheet && farm === F) renderHatch();
    save();
  }, 1800);
}

// ---------- Drawing ----------
function drawHatchSlots() {
  for (const v of slotViews) drawSlotEgg(v);
  if (hatchMachine) { const { g, dpr } = prepCanvas(hatchMachine, 320, 150); g.setTransform(dpr, 0, 0, dpr, 0, 0); drawIncubatorMachine(g, 160, 146, 1); }
}
function drawSlotEgg(v) {
  const { g, dpr } = prepCanvas(v.cv, 150, 120);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const e = v.e;
  if (e && e.fertile !== false) glow(g, 75, 78, 80, "rgba(255,180,90,.5)");
  g.fillStyle = "#E9C872"; ellipse(g, 75, 106, 50, 11); g.fill();
  g.strokeStyle = "#D4AC4E"; g.lineWidth = 1.6; g.lineCap = "round";
  for (let i = 0; i < 12; i++) { const x = 32 + i * 7.5; g.beginPath(); g.moveTo(x, 106); g.lineTo(x + (i % 2 ? 6 : -6), 99 - (i % 3) * 2); g.stroke(); }
  if (!e) {
    g.save(); g.translate(75, 104); g.setLineDash([5, 5]); eggPath(g, 22, 30);
    g.strokeStyle = "rgba(120,100,70,.4)"; g.lineWidth = 2; g.stroke(); g.restore();
    return;
  }
  const sz = SPECIES[BREEDS[e.breed].species].egg, k = 30 / sz[1];
  if (e.baby) {   // POP! The shell falls apart and the baby appears
    const t = clock - e.popAt;
    g.save(); g.translate(75, 104);
    for (const side of [-1, 1]) {
      g.save(); g.translate(side * (8 + t * 60), -30 + t * t * 140); g.rotate(side * t * 3);
      g.fillStyle = (e.egg || BREEDS[e.breed].egg).color;
      g.beginPath(); g.moveTo(-sz[0] * k * 0.5 * side, 0); g.lineTo(sz[0] * k * side * 0.5, -6); g.lineTo(sz[0] * k * side * 0.5, 8); g.closePath(); g.fill();
      g.restore();
    }
    const pop = easeOut(clamp(t / 0.4));
    g.scale(2.2 * pop, 2.2 * pop);
    drawBaby(g, Object.assign({}, e.baby, { dir: 1, z: 0, moving: false, headUp: 0.4 }), clock);
    g.restore();
    return;
  }
  const ready = eggReady(e), s = incState();
  const rock = ready ? Math.sin(clock * 9) * 0.1 * (Math.sin(clock * 1.7) > 0.2 ? 1 : 0) : s.tilt * 0.5 + Math.sin(clock * 0.8 + v.idx) * 0.03;
  const wob = e.wobble > 0 ? Math.sin(clock * 34) * 0.16 * e.wobble : 0;
  g.save();
  g.translate(75, 104);
  g.rotate(rock + wob);
  drawEgg(g, e.breed, false, k, e.egg);
  const rx = sz[0] * k, ry = sz[1] * k, cr = e.crack || 0;
  g.strokeStyle = "rgba(60,40,20,.8)"; g.lineWidth = 1.6; g.lineJoin = "round";
  if (cr >= 1) {        // pipping: a tiny hole and a little beak
    g.fillStyle = "#2A1D16"; ellipse(g, rx * 0.1, -ry * 1.3, rx * 0.22, ry * 0.12); g.fill();
    g.fillStyle = "#F2B24A"; g.beginPath(); g.moveTo(rx * 0.02, -ry * 1.34); g.lineTo(rx * 0.28, -ry * 1.3); g.lineTo(rx * 0.04, -ry * 1.24); g.closePath(); g.fill();
  }
  if (cr >= 1.5) {      // zipping: a crack going all the way around
    const z = clamp((cr - 1.5) / 1.5);
    g.beginPath(); g.moveTo(-rx * 0.9, -ry * 1.12);
    for (let i = 0; i <= 8 * z; i++) { const x = -rx * 0.9 + (i / 8) * rx * 1.8; g.lineTo(x, -ry * (1.12 + (i % 2 ? 0.1 : 0))); }
    g.stroke();
  }
  g.restore();
  if (e.fertile === false && canSeeInside(e) && e.candled) { g.fillStyle = "rgba(120,100,80,.8)"; g.font = `800 12px ${CANVAS_FONT}`; g.textAlign = "center"; g.fillText("clear", 75, 30); }
  if (ready && cr < 1) { g.fillStyle = `rgba(255,236,160,${0.6 + 0.4 * Math.sin(clock * 5)})`; drawStar(g, 108, 36, 8); drawStar(g, 44, 50, 5); }
}
// The incubator machine: a warm box with a window, a turning rack and a little display
function drawIncubatorMachine(g, x, y, k) {
  const s = incState(), eggs = F.incubator.filter((e) => !e.baby), warm = eggs.length > 0;
  g.save(); g.translate(x, y); g.scale(k, k);
  g.fillStyle = "rgba(60,40,20,.18)"; ellipse(g, 0, 0, 120, 10); g.fill();
  g.fillStyle = "#F6F0E2"; roundRect(g, -110, -132, 220, 128, 18); g.fill();            // the body
  g.strokeStyle = "#D8CDB6"; g.lineWidth = 3; g.stroke();
  g.fillStyle = "#E4D9C2"; roundRect(g, -110, -18, 220, 14, 7); g.fill();
  g.save(); roundRect(g, -94, -116, 128, 90, 12); g.clip();                               // the window
  g.fillStyle = warm ? "#FFD9A0" : "#DDEAF0"; g.fillRect(-94, -116, 128, 90);
  if (warm) glow(g, -30, -70, 90, "rgba(255,170,80,.55)");
  g.save(); g.translate(-30, -46); g.rotate(s.tilt);                                        // the turning rack
  g.fillStyle = "#B8A27A"; g.fillRect(-58, -2, 116, 5);
  eggs.slice(0, 8).forEach((e, i) => {
    const n = Math.min(8, eggs.length), sz = SPECIES[BREEDS[e.breed].species].egg[1];
    g.save(); g.translate((i - (n - 1) / 2) * 14, -2);
    if (eggReady(e)) g.rotate(Math.sin(clock * 9 + i) * 0.15);
    drawEgg(g, e.breed, false, 11 / sz, e.egg); g.restore();
  });
  g.restore();
  g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-90, -112, 22, 80);
  g.restore();
  g.strokeStyle = "#C9BEA6"; g.lineWidth = 4; roundRect(g, -94, -116, 128, 90, 12); g.stroke();
  g.fillStyle = "#2A2A2E"; roundRect(g, 46, -112, 54, 30, 6); g.fill();                   // the display
  g.fillStyle = tempOK(s) ? "#6CFF8A" : "#FF6A5A"; g.font = `800 15px ${CANVAS_FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(`${s.temp.toFixed(1)}°`, 73, -97);
  g.fillStyle = humOK(s, eggs.some(inLockdown)) ? "#8AD8FF" : "#FFB45A"; g.font = `800 12px ${CANVAS_FONT}`;
  g.fillText(`${Math.round(s.hum)}%`, 73, -70);
  g.fillStyle = "#6CB6D8"; roundRect(g, 52, -58, 42, 12, 4); g.fill();                    // water tray
  g.fillStyle = warm ? "#FF8A3A" : "#B9B2AA"; circle(g, 73, -34, 6); g.fill();              // the "on" light
  if (warm) { g.save(); g.globalCompositeOperation = "lighter"; glow(g, 73, -34, 16, "rgba(255,150,70,.6)"); g.restore(); }
  g.restore();
}

// ---------- Candling: shine a light through the egg to see inside ----------
const CANDLE_WORDS = [
  "Tiny red veins are spreading out. The heart is already beating!",
  "See the dark spot? That's the baby, and its little eye!",
  "The baby fills most of the egg now. Watch it wiggle!",
  "Almost ready! The baby is getting set to peck its way out.",
];
function candleStage(p) { return p < 0.25 ? 0 : p < 0.55 ? 1 : p < 0.85 ? 2 : 3; }
function openCandle(e) {
  candleEgg = e;
  if (canSeeInside(e)) e.candled = true;
  candleEl.hidden = false;
  updateCandleText();
  choreTick("candle");
  Sound.tick();
}
function closeCandle() { candleEgg = null; candleEl.hidden = true; if (openSheet === hatchSheet) updateSlotText(); }
function updateCandleText() {
  if (!candleEgg) return;
  const e = candleEgg, day = `Day ${eggDay(e)} of ${incubateDays(e.breed)}.`;
  if (e.fertile === false) candleText.textContent = canSeeInside(e)
    ? `${day} This egg is "clear": the light shines right through and nothing is growing. There is no baby in this one. You can take it out.`
    : `${day} It's too early to tell. Look again in a little while!`;
  else candleText.textContent = `${day} ${CANDLE_WORDS[candleStage(eggProgress(e))]}`;
}
$("candleDone").addEventListener("click", closeCandle);
candleEl.addEventListener("click", (ev) => { if (ev.target === candleEl) closeCandle(); });
function drawCandle() {
  if (!candleEgg) return;
  const { g, dpr } = prepCanvas(candleCanvas, 240, 280);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const e = candleEgg, p = eggProgress(e), st = candleStage(p), grows = e.fertile !== false;
  const sz = SPECIES[BREEDS[e.breed].species].egg, k = 108 / sz[1], rx = sz[0] * k, ry = sz[1] * k;
  const beat = 1 + 0.18 * Math.max(0, Math.sin(clock * 8));
  glow(g, 120, 262, 170, "rgba(255,170,70,.4)");
  g.save();
  g.translate(120, 262);
  eggPath(g, rx, ry);
  g.save();
  g.clip();
  const gr = g.createRadialGradient(0, -ry * 0.7, 6, 0, -ry * 0.9, ry * 1.3);
  gr.addColorStop(0, "#FFE9B8"); gr.addColorStop(0.55, "#F7A94A"); gr.addColorStop(1, "#B8581C");
  g.fillStyle = gr; g.fillRect(-rx - 4, -ry * 2 - 4, rx * 2 + 8, ry * 2 + 8);
  g.fillStyle = "rgba(255,248,225,.55)";                     // the air pocket at the top
  ellipse(g, 0, -ry * 1.86, rx * 0.72, ry * 0.2); g.fill();
  const cx = 0, cy = -ry * 0.95;
  if (!grows) {                                              // a "clear" egg: just a shadowy yolk
    g.fillStyle = "rgba(200,110,40,.35)"; circle(g, cx, cy, rx * 0.45); g.fill();
  } else {
    g.strokeStyle = `rgba(170,30,25,${st === 3 ? 0.25 : 0.55})`; g.lineWidth = 2; g.lineCap = "round";
    const R = seeded(7);
    for (let i = 0; i < 10; i++) {                           // veins
      const a = (i / 10) * TAU + R() * 0.3, len = ry * (0.5 + R() * 0.35) * clamp(0.4 + p * 2);
      g.beginPath(); g.moveTo(cx, cy);
      g.quadraticCurveTo(cx + Math.cos(a + 0.5) * len * 0.5, cy + Math.sin(a + 0.5) * len * 0.5, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      g.stroke();
    }
    g.fillStyle = "rgba(60,25,10,.85)";                      // the baby
    if (st === 0) { g.fillStyle = "#C8261E"; circle(g, cx, cy, 5 * beat); g.fill(); }
    else if (st === 1) { circle(g, cx, cy, 18); g.fill(); g.fillStyle = "rgba(20,8,4,.9)"; circle(g, cx + 6, cy - 4, 4); g.fill(); }
    else if (st === 2) { ellipse(g, cx, cy, rx * 0.5, ry * 0.5, 0.4); g.fill(); g.fillStyle = "rgba(20,8,4,.9)"; circle(g, cx + rx * 0.2, cy - ry * 0.2, 6); g.fill(); }
    else {
      ellipse(g, cx, cy + ry * 0.05, rx * 0.8, ry * 0.78, 0.3); g.fill();
      g.fillStyle = "rgba(20,8,4,.9)"; circle(g, cx + rx * 0.25, cy - ry * 0.35, 7); g.fill();
      g.beginPath(); g.moveTo(cx + rx * 0.45, cy - ry * 0.4); g.lineTo(cx + rx * 0.62, cy - ry * 0.34); g.lineTo(cx + rx * 0.45, cy - ry * 0.28); g.closePath(); g.fill();
    }
    if (st >= 1) { g.fillStyle = `rgba(200,30,25,${0.7 * (beat - 1) / 0.18})`; circle(g, cx - 4, cy + 10, 4); g.fill(); }
  }
  g.restore();
  g.lineWidth = 3; g.strokeStyle = "rgba(255,236,190,.7)"; eggPath(g, rx, ry); g.stroke();
  g.restore();
}


/* ================================================================
   20. THE STICKER BOOK
   ================================================================
   Every kind of bird you raise earns a sticker with a true fact about
   it. There are special stickers too, for things like your first
   hatch or spotting a rainbow.
*/
const FACTS = {
  triceratops: "Triceratops means \"three-horned face.\" Count the horns: one, two, three!",
  trex: "A real T. rex had teeth as long as bananas!",
  velociraptor: "Real Velociraptors were only as big as a turkey, and they had feathers.",
  pachycephalosaurus: "Its name means \"thick-headed lizard.\" The top of its skull was thicker than a big book!",
  parasaurolophus: "Its crest was hollow inside, like a trumpet. Toooot!",
  spinosaurus: "Spinosaurus loved to fish. It was even longer than a T. rex!",
  stegosaurus: "Stegosaurus was as big as a bus, but its brain was only as big as a lime.",
  ankylosaurus: "It was covered in bony armor, with a big club on the end of its tail.",
  gallimimus: "One of the fastest dinosaurs. It could run about as fast as a horse!",
  oviraptor: "People thought it stole eggs. Really, it was sitting on its own eggs to keep them warm!",
  brachiosaurus: "Brachiosaurus could reach leaves as high as a four-story building.",
  dilophosaurus: "Its name means \"two-crested lizard.\" Can you see both crests?",
  therizinosaurus: "It had the longest claws of any animal ever, and it mostly ate plants!",
};
const MIX_FACT = { RY: "Red and yellow make orange!", BY: "Blue and yellow make green!", BR: "Red and blue make purple!", RW: "Red and white make pink!", BW: "Blue and white make sky blue!", WY: "Yellow and white make cream!", KW: "Black and white make gray!", KR: "Red and black make brown!", KY: "Yellow and black make olive!", BK: "Blue and black make teal!" };
for (const k in BREEDS) {
  const B = BREEDS[k]; if (FACTS[k] || B.cross) continue;
  FACTS[k] = B.secret === "shine" ? "It shimmers with every color! Both parents have to carry the rainbow gene." : B.secret === "glow" ? "It glows softly in the dark, like a night light." : MIX_FACT[B.paint] || `Pure ${PAINTS[B.paint].name.toLowerCase()}! Two ${PAINTS[B.paint].name.toLowerCase()} paints make ${PAINTS[B.paint].name.toLowerCase()} babies.`;
}

const SPECIAL_STICKERS = [
  { id: "firstEgg", emoji: "🥚", name: "First Egg", how: "Collect your very first egg", done: () => game.stats.collected >= 1 },
  { id: "hatch", emoji: "🐣", name: "First Hatch", how: "Hatch an egg in the warm nest", done: () => game.stats.hatched >= 1 },
  { id: "golden", emoji: "✨", name: "Golden Egg", how: "Find a golden egg", done: () => game.stats.golden >= 1 },
  { id: "fashion", emoji: "🎀", name: "Fashion Show", how: "Dress up one of your dinosaurs", done: () => game.stats.dressed >= 1 },
  { id: "rainbow", emoji: "🌈", name: "Rainbow Chaser", how: "See a rainbow after the rain", done: () => game.stats.rainbows >= 1 },
  { id: "friend", emoji: "🦎", name: "Valley Friend", how: "Say hi to a visiting animal", done: () => game.stats.visitors >= 1 },
  { id: "eggs100", emoji: "💯", name: "Egg Champion", how: "Collect 100 eggs", done: () => game.stats.collected >= 100 },
  { id: "seasons", emoji: "❄️", name: "All Year Round", how: "Play through all four seasons", done: () => Object.keys(game.stats.seasons).length >= 4 },
  { id: "explorer", emoji: "🗺️", name: "Explorer", how: "Unlock all four valleys", done: () => FARM_ORDER.every((id) => farms[id].unlocked) },
  { id: "palace", emoji: "👑", name: "Palace Builder", how: "Build the Great Cave", done: () => farms.backyard.tier >= 3 },
];

const bookSheet = $("book");
const bookGrid = $("bookGrid");
const bookCount = $("bookCount");
const bookBtn = $("bookBtn");

// Award any stickers you've earned. The first time the game loads, it
// quietly gives you stickers for the birds you already have.
function checkStickers(quiet) {
  let fresh = null;
  for (const id of FARM_ORDER) for (const c of farms[id].birds) {
    if (!BREEDS[c.breed].cross && !game.stickers[c.breed]) { game.stickers[c.breed] = true; fresh = fresh || BREEDS[c.breed].name; }
  }
  for (const s of SPECIAL_STICKERS) {
    if (!game.special[s.id] && s.done()) { game.special[s.id] = true; fresh = fresh || s.name; }
  }
  if (fresh && !quiet) {
    game.bookNew = true;
    bookBtn.classList.add("new");
    bookBtn.classList.remove("wiggle"); void bookBtn.offsetWidth; bookBtn.classList.add("wiggle");
    Sound.sparkle();
    toast(`🌟 New sticker: ${fresh}! Look in your Cave Art`, 2800);
    save();
  }
}
function openBook() {
  setBookTab(bookTab);
  showSheet(bookSheet);
  bookGrid.scrollTop = 0;
  game.bookNew = false;
  bookBtn.classList.remove("new");
  Sound.tick();
}
function renderBook() {
  bookGrid.textContent = "";
  const keys = Object.keys(BREEDS).filter((k) => !BREEDS[k].cross);
  const specials = SPECIAL_STICKERS.filter((s) => !s.id.startsWith("g_") && !s.id.startsWith("x_"));
  const genes = SPECIAL_STICKERS.filter((s) => s.id.startsWith("g_"));
  const crosses = SPECIAL_STICKERS.filter((s) => s.id.startsWith("x_"));
  const got = keys.filter((k) => game.stickers[k]).length + SPECIAL_STICKERS.filter((s) => game.special[s.id]).length;
  bookCount.textContent = `${got} of ${keys.length + SPECIAL_STICKERS.length}`;
  const head = (text, list, have) => {
    const h = el("div", "grid-head", text);
    h.append(el("span", null, `${list.filter(have).length} of ${list.length}`));
    bookGrid.append(h);
  };
  const emojiSticker = (s) => {
    const have = !!game.special[s.id];
    const t = el("div", "sticker" + (have ? "" : " missing"));
    t.append(el("div", "sticker-emoji", s.emoji), el("div", "sticker-name", s.name), el("div", "sticker-fact", have && s.fact ? s.fact : s.how));
    bookGrid.append(t);
  };
  head("Special stickers", specials, (s) => game.special[s.id]);
  specials.forEach(emojiSticker);
  for (const id of FARM_ORDER) {
    const breeds = keys.filter((k) => farmOfBreed(k) === id);
    head(`${FARMS[id].emoji} ${FARMS[id].name}`, breeds, (k) => game.stickers[k]);
    for (const k of breeds) {
      const have = !!game.stickers[k];
      const t = el("div", "sticker" + (have ? "" : " missing"));
      const cv = el("canvas", "portrait-sm");
      drawPortrait(cv, portraitBird(k), 120, 96);
      t.append(cv, el("div", "sticker-name", BREEDS[k].name), el("div", "sticker-fact", have ? FACTS[k] || "" : "Raise one to earn this sticker"));
      bookGrid.append(t);
    }
  }
  head("🧬 Genes", genes, (s) => game.special[s.id]);
  genes.forEach(emojiSticker);
  head("🥚 Famous crosses", crosses, (s) => game.special[s.id]);
  crosses.forEach(emojiSticker);
}
bookBtn.addEventListener("click", () => { Sound.unlock(); if (!started) begin(); openBook(); });


/* ================================================================
   21. DRESS-UP
   ================================================================
   Hats, bows and sunglasses! Each bird's drawing calls drawAccessory
   while it's drawing the head, so the hat moves along when the bird
   pecks, sings or looks around.
*/
const HATS = [
  { id: null, label: "No hat", text: "None" },
  { id: "bow", label: "Bow", emoji: "🎀" },
  { id: "tophat", label: "Top hat", emoji: "🎩" },
  { id: "crown", label: "Crown", emoji: "👑" },
  { id: "flower", label: "Flower", emoji: "🌸" },
  { id: "party", label: "Party hat", emoji: "🎉" },
  { id: "shades", label: "Sunglasses", emoji: "🕶️" },
];
const dressRow = $("dressRow");

// r = the head's size; (ex, ey) = where the eye is, in the head's own measurements
function drawAccessory(g, c, r, ex, ey) {
  const h = c.hat;
  if (!h) return;
  const put = (emoji, x, y, size, rot) => {
    const s = emojiSprite(emoji, size * 3);
    g.save(); g.translate(x, y); if (rot) g.rotate(rot);
    g.drawImage(s, -size * 0.625, -size * 0.625, size * 1.25, size * 1.25);
    g.restore();
  };
  switch (h) {
    case "tophat": put("🎩", 0, -r * 1.3, r * 2.1, -0.08); break;
    case "crown": put("👑", 0, -r * 1.2, r * 1.8, 0); break;
    case "bow": put("🎀", -r * 0.55, -r * 0.8, r * 1.4, -0.3); break;
    case "flower": put("🌸", -r * 0.45, -r * 0.9, r * 1.25, 0); break;
    case "shades": put("🕶️", ex + r * 0.12, ey + r * 0.05, r * 1.35, 0); break;
    case "party": {       // a striped paper party hat with a pom-pom
      g.save(); g.translate(0, -r * 0.85); g.rotate(-0.15);
      g.beginPath(); g.moveTo(-r * 0.62, 0); g.lineTo(0, -r * 1.9); g.lineTo(r * 0.62, 0); g.closePath();
      g.fillStyle = "#7FB8FF"; g.fill();
      g.save(); g.clip();
      g.fillStyle = "#FF7EB6";
      for (let y = -r * 0.35; y > -r * 1.9; y -= r * 0.55) g.fillRect(-r, y, r * 2, r * 0.22);
      g.restore();
      g.fillStyle = "#F2C14E"; circle(g, 0, -r * 1.9, r * 0.3); g.fill();
      g.restore();
      break;
    }
  }
}
function renderDress() {
  dressRow.textContent = "";
  if (!cardBird) return;
  for (const h of HATS) {
    const b = el("button", "dress-btn" + (h.id ? "" : " none") + (cardBird.hat === h.id || (!cardBird.hat && !h.id) ? " on" : ""), h.emoji || h.text);
    b.type = "button";
    b.setAttribute("aria-label", h.label);
    b.setAttribute("aria-pressed", String(cardBird.hat === h.id));
    b.addEventListener("click", () => {
      const c = cardBird;
      if (!c) return;
      c.hat = h.id;
      if (h.id) {
        game.stats.dressed++;
        choreTick("dress");
        Sound.sparkle();
        if (c.loc === "yard" && scene === "yard") { const sc = scaleAt(c.y); sparkles(c.x, c.y, headH(c) * sc, 6, sc); }
      } else Sound.tick();
      renderDress();
      save();
    });
    dressRow.append(b);
  }
}


/* ================================================================
   22. SEASONS & WEATHER
   ================================================================
   Every few game days the season changes: spring blossoms, summer,
   fall leaves, and winter snow. (It's always summer at the lagoon!)
   Sometimes it rains: chickens run for cover, ducks love it, and when
   the rain stops there might be a rainbow.
*/
const SEASONS = [
  { id: "spring", name: "Spring", msg: "🌸 Spring is here! Everything is blooming" },
  { id: "summer", name: "Summer", msg: "☀️ Summer is here! Long sunny days" },
  { id: "fall",   name: "Fall",   msg: "🍂 Fall is here! The leaves are changing" },
  { id: "winter", name: "Winter", msg: "❄️ Winter is here! Brrr!" },
];
const DAYS_PER_SEASON = 3;
const seasonIndex = (day = game.day) => Math.floor((day - 1) / DAYS_PER_SEASON) % 4;
const seasonOf = (id = game.farm) => (id === "lagoon" ? "summer" : SEASONS[seasonIndex()].id);

function mixHex(a, b, t) {
  const A = rgb(a), B = rgb(b), h = (v) => Math.round(v).toString(16).padStart(2, "0");
  return "#" + h(lerp(A[0], B[0], t)) + h(lerp(A[1], B[1], t)) + h(lerp(A[2], B[2], t));
}

// ---------- Weather ----------
// The 3D farm's weather works like Minecraft's: it's clear for half a day to
// seven and a half days, then it rains for half a day to a whole day. Thunder
// comes and goes on its own timer, and you hear it when it's raining too.
// (20 minutes of playing = one day. All of these are in seconds.)
const SKY3 = { clear: [600, 9000], rain: [600, 1200], quiet: [600, 9000], thunder: [180, 780] };
const weather = { kind: "clear", left: 0, next: IS3D ? rand(600, 1800) : rand(80, 160), amount: 0, rainbow: 0, storm: 0, nextStorm: IS3D ? rand(600, 5400) : 1e9 };
const isStorming = () => weather.storm > 0 && weatherNow() === "rain" && weather.amount > 0.4;
const weatherNow = () => {
  if (weather.left <= 0) return "clear";
  if (weather.kind === "snow" && seasonOf() !== "winter") return "rain";   // no snow at the lagoon
  return weather.kind;
};
const isRaining = () => weatherNow() === "rain" && weather.amount > 0.4;
function updateWeather(dt) {
  const w = weather;
  if (IS3D) { if (w.storm > 0) { w.storm -= dt; if (w.storm <= 0) w.nextStorm = rand(...SKY3.quiet); } else if ((w.nextStorm -= dt) <= 0) w.storm = rand(...SKY3.thunder); }
  if (w.left > 0) {
    w.left -= dt;
    if (w.left <= 0 && w.kind === "rain" && darkness() < 0.3 && scene === "yard") {
      w.rainbow = 45;
      game.stats.rainbows++;
      if (started) toast("🌈 Look, a rainbow!", 2600);
    }
  } else {
    w.next -= dt;
    if (w.next <= 0) {
      w.next = IS3D ? rand(...SKY3.clear) : rand(110, 240);
      if (IS3D || Math.random() < 0.35) {
        w.kind = seasonIndex() === 3 ? "snow" : "rain";
        w.left = IS3D ? rand(...SKY3.rain) : rand(45, 100);
        if (started) toast(w.kind === "snow" ? "❄️ It's snowing!" : "🌧️ Here comes the rain!", 2200);
      }
    }
  }
  const now = weatherNow();
  w.amount += ((now === "clear" ? 0 : 1) - w.amount) * Math.min(1, dt * 0.5);
  if (w.rainbow > 0) w.rainbow -= dt;
  Sound.setRain(now === "rain" && scene === "yard" ? w.amount : scene === "coop" && now === "rain" ? w.amount * 0.4 : 0);
  if (scene !== "yard" || reduceMotion) return;
  spawnWeather(now, dt);
  for (const p of fx.weather) {
    p.life -= dt;
    if (p.landed) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === "leaf" || p.kind === "petal" || p.kind === "snow") { p.vx += Math.sin(clock * 2 + p.ph) * 12 * dt; p.rot += p.vr * dt; }
    if (p.y >= p.ground) {
      p.y = p.ground;
      if (p.kind === "rain") { p.life = 0; if (inWaterPt(p.x, p.y)) fx.weather.push({ kind: "ripple", x: p.x, y: p.y, life: 0.8, max: 0.8 }); }
      else { p.landed = true; p.life = Math.min(p.life, p.kind === "snow" ? 2.5 : 4); }
    }
  }
  fx.weather = fx.weather.filter((p) => p.life > 0);
}
function spawnWeather() {}
// Birds that don't like getting wet head for the house or the tree
function shelterSpot(c) {
  const opts = [];
  const h = places.coop, hs = scaleAt(h.y), geo = houseGeo();
  opts.push({ x: h.x + rand(-geo.halfW, geo.halfW) * hs * 0.8, y: h.y + (geo.rampLen + rand(8, 26)) * hs });
  if (places.tree && places.tree.kind !== "palm") { const t = places.tree, ts = scaleAt(t.y); opts.push({ x: t.x + rand(-90, 90) * ts, y: t.y + rand(4, 26) * ts }); }
  let best = opts[0], bd = 1e9;
  for (const o of opts) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; best = o; } }
  return best;
}
const dislikesRain = (c) => !SP(c).swim && !SP(c).wade;


/* ================================================================
   23. VISITORS
   ================================================================
   Now and then a friendly animal drops by: a tiny dinosaur, somebody's
   lost baby, a frog in the swamp, or a crab at the bay. Tap them to
   say hi! And sometimes a Pteranodon glides over, and everybody
   looks up at its big shadow. It never hurts anyone.
*/
const VISITORS = { backyard: ["compy", "baby"], pond: ["frog"], meadow: ["hopper"], lagoon: ["crab"] };
const VISITOR_SPEED = { compy: 80, baby: 42, frog: 44, hopper: 62, crab: 42 };
const EDGE_OUT = IS3D ? 410 : 50;          // how far outside the yard visitors start walking
let visitor = null, visitorT = rand(30, 60), hawk = null, hawkT = rand(160, 280);

// Extra sounds for the visitors (added onto the Sound toolbox)
Object.assign(Sound, {
  meow(pan = 0) { this.tone({ type: "triangle", f0: 620, f1: 820, dur: 0.18, gain: 0.08, pan }); this.tone({ type: "triangle", t: 0.18, f0: 820, f1: 480, dur: 0.3, gain: 0.08, pan }); },
  woof(pan = 0) { [0, 0.22].forEach((t) => { this.tone({ type: "sawtooth", t, f0: 330, f1: 180, dur: 0.14, gain: 0.14, filter: "lowpass", ff: 900, pan }); this.noise({ t, dur: 0.08, gain: 0.08, type: "bandpass", f: 700, pan }); }); },
  ribbit(pan = 0) { for (let i = 0; i < 4; i++) this.tone({ type: "square", t: i * 0.035, f0: 220, f1: 170, dur: 0.03, gain: 0.07, filter: "lowpass", ff: 800, pan }); this.tone({ type: "square", t: 0.2, f0: 260, f1: 190, dur: 0.12, gain: 0.07, filter: "lowpass", ff: 800, pan }); },
  thump(pan = 0) { this.tone({ f0: 140, f1: 70, dur: 0.12, gain: 0.14, pan }); },
  click(pan = 0) { for (let i = 0; i < 3; i++) this.noise({ t: i * 0.09, dur: 0.02, gain: 0.1, type: "highpass", f: 3000, pan }); },
  hawk() { this.tone({ f0: 2300, f1: 1500, dur: 0.9, gain: 0.07, filter: "bandpass", ff: 2000, q: 2 }); this.tone({ type: "triangle", f0: 2350, f1: 1550, dur: 0.9, gain: 0.03 }); },
  crack(n) { this.noise({ dur: 0.07, gain: 0.16 + n * 0.04, type: "highpass", f: 2500 - n * 400 }); this.tone({ f0: 900 + n * 120, f1: 500, dur: 0.05, gain: 0.05 }); },
  // Soft, steady rain. Turned up and down as the rain comes and goes.
  setRain(v) {
    if (!this.ctx || !this.noiseBuf) return;
    if (!this.rainGain) {
      if (v < 0.01 || this.ctx.state !== "running") return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf; src.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1400; f.Q.value = 0.6;
      this.rainGain = this.ctx.createGain(); this.rainGain.gain.value = 0;
      src.connect(f); f.connect(this.rainGain); this.rainGain.connect(this.master);
      src.start();
    }
    this.rainGain.gain.setTargetAtTime(v * 0.1, this.ctx.currentTime, 0.4);
  },
});

function updateVisitors(dt) {
  if (scene !== "yard") return;
  const nice = darkness() < 0.3 && !isRaining();
  if (!visitor) {
    visitorT -= dt;
    if (visitorT <= 0 && nice && started) { visitorT = rand(70, 140); spawnVisitor(pick(VISITORS[game.farm])); }
  } else updateVisitor(visitor, dt);
  if (!hawk) {
    hawkT -= dt;
    if (hawkT <= 0 && nice && started && game.farm !== "lagoon") { hawkT = rand(220, 380); startHawk(); }
  } else {
    hawk.t += dt;
    if (hawk.t >= hawk.dur) hawk = null;
  }
}
// Pick a nice spot for a visitor to sit (on land, away from the house)
function visitorSpot(kind) {
  if (kind === "frog" && places.water) { const w = places.water, a = rand(0.2, 0.8) * Math.PI; return { x: w.x + Math.cos(a) * w.rx * 1.02, y: w.y + Math.sin(a) * w.ry * 1.02 }; }
  if (kind === "crab" && places.water) { const w = places.water, a = rand(0.15, 0.85) * Math.PI; return { x: w.x + Math.cos(a) * w.rx * 1.2, y: w.y + Math.sin(a) * w.ry * 1.2 }; }
  for (let i = 0; i < 10; i++) {
    const [x, y] = avoidSpots(rand(view.W * 0.3, view.W * 0.9), rand(groundTop() + 40, groundBottom() - 30), false);
    if (Math.hypot(x - places.coop.x, y - places.coop.y) > 160) return { x, y };
  }
  return { x: view.W * 0.6, y: groundTop() + (groundBottom() - groundTop()) * 0.6 };
}
function spawnVisitor(kind) {
  const spot = visitorSpot(kind), fromLeft = spot.x > view.W / 2 ? Math.random() < 0.3 : Math.random() < 0.7;
  visitor = {
    kind, x: fromLeft ? -EDGE_OUT : view.W + EDGE_OUT, y: spot.y, tx: spot.x, ty: spot.y, z: 0, vz: 0,
    state: "in", t: 0, dir: fromLeft ? 1 : -1, phase: 0, wag: 0, tapT: 0, id: nextId++,
  };
}
function updateVisitor(v, dt) {
  v.t += dt;
  if (v.tapT > 0) v.tapT -= dt;
  if (v.z > 0 || v.vz > 0) { v.vz -= 700 * dt; v.z = Math.max(0, v.z + v.vz * dt); if (v.z === 0) v.vz = 0; }
  const speed = VISITOR_SPEED[v.kind] * lerp(0.62, 1.08, depth(v.y));
  const walkTo = (tx, ty) => {
    const dx = tx - v.x, dy = ty - v.y, d = Math.hypot(dx, dy);
    if (d < 4) return true;
    const step = Math.min(d, speed * dt);
    v.x += (dx / d) * step; v.y += (dy / d) * step;
    if (v.kind !== "crab" && Math.abs(dx) > 1) v.dir = dx > 0 ? 1 : -1;
    v.phase += step * 0.25;
    if ((v.kind === "hopper" || v.kind === "frog") && v.z <= 0) v.vz = v.kind === "hopper" ? 110 : 120;   // hop, hop!
    return false;
  };
  if (v.kind === "baby" && v.t > 8 && v.state === "rest" && v.tapT <= 0 && Math.random() < dt * 0.5) {   // a sleepy baby snores
    const sc = scaleAt(v.y); emit("zzz", v.x + 12 * sc * v.dir, v.y, 26 * sc, { vz: 16 * sc, life: 2, size: 0.8 * sc });
  }
  if (v.state === "in") { if (walkTo(v.tx, v.ty)) { v.state = "rest"; v.t = 0; v.rest = rand(22, 38); } }
  else if (v.state === "rest") { if (v.t > v.rest) { v.state = "out"; v.tx = v.x < view.W / 2 ? -EDGE_OUT - 10 : view.W + EDGE_OUT + 10; } }
  else if (walkTo(v.tx, v.ty)) visitor = null;
}
function tapVisitor(v) {
  const sc = scaleAt(v.y), pan = panX(v.x);
  v.tapT = 1.2;
  hearts(v.x, v.y, 30 * sc, sc);
  game.stats.visitors++;
  switch (v.kind) {
    case "baby": Sound.trumpet(pan, 0.5, 1.9); break;
    case "compy": Sound.chirp(pan, 0.8, 1.5); v.vz = 120; break;
    case "frog": Sound.ribbit(pan); v.vz = 220; if (v.state === "rest" && v.t > 3) { v.state = "out"; v.tx = v.x < view.W / 2 ? -EDGE_OUT - 10 : view.W + EDGE_OUT + 10; } break;
    case "hopper": Sound.chirp(pan, 0.8, 1.2); v.vz = 170; break;
    case "crab": Sound.click(pan); break;
  }
}
function visitorHit(p) {
  const v = visitor;
  if (!v) return false;
  const sc = scaleAt(v.y);
  return Math.hypot(p.x - v.x, p.y - (v.y - v.z - 14 * sc)) < Math.max(30, 34 * sc);
}

// ---------- The hawk's shadow ----------
function startHawk() {
  const y0 = groundTop() + rand(30, 120), y1 = groundBottom() - rand(40, 160);
  hawk = { t: 0, dur: 4.6, x0: -220, y0, x1: view.W + 220, y1 };
  Sound.hawk();
  let called = false;
  for (const c of F.birds) {
    if (c.loc !== "yard" || !INTERRUPTIBLE.has(c.state) || c.goal === "lay" || c.goal === "bed") continue;
    if (isRooster(c) && c.growth >= 1 && GUARD_KINDS.has(kindOf(c))) {   // roosters, ganders, toms and guineas keep watch!
      c.state = "guard"; c.goal = null; c.t = hawk.dur + 0.6; c.lookT = 0.5; c.flapT = 0.5;
      Sound.alarm(panX(c.x));
      continue;
    }
    const S = SP(c);
    if (S.swim || S.wade) { c.flapT = 0.6; continue; }   // ducks and flamingos just flap
    const s = shelterSpot(c);
    c.goal = "hide"; c.flapT = 0.8;
    walkTo(c, s.x, s.y, SETTINGS.runSpeed * 1.2, false);
    if (!called) { called = true; Sound.cluck(1.3, panX(c.x), 0.8); }
  }
}

// ---------- Drawing the visitors (facing right, feet at 0,0) ----------

// A new day! Maybe a new season, too.
function onNewDay() {
  dailyTick();
  if (seasonIndex(game.day) === seasonIndex(game.day - 1)) return;
  const sn = SEASONS[seasonIndex()];
  game.stats.seasons[sn.id] = true;
  if (game.farm !== "lagoon") { buildBackground(); buildBlades(); }
  if (started) toast(sn.msg, 3200);
}

/* ================================================================
   24. TIME KEEPS GOING WHILE YOU'RE AWAY
   ================================================================
   When you close the game (or switch to another app), the farms don't
   stop. They just go slower: one farm day takes 2 real hours (see
   awayHoursPerDay in SETTINGS). When you come back, we replay the time
   you were gone, a few seconds at a time: the sun goes around, seasons change, birds eat
   from the feeders, grow up, and lay eggs in their nests. Incubator
   eggs use the real clock, so they keep warming too.

   Just like a real farm, if you're gone a long time the feeders run
   empty and the nests fill up. Nothing bad happens to the birds; they
   just stop laying until you fill the feeders again.
*/
const MAX_REPLAY_DAYS = 10;   // replay up to 10 farm days; any more just moves the clock

function catchUpWhileAway(awaySeconds) {
  const daysBefore = game.day, eggsBefore = game.totalEggs;
  const babies = [];
  for (const id of FARM_ORDER) for (const c of farms[id].birds) if (c.growth < 1) babies.push(c);
  // While you're away, time runs slower: one farm day takes awayHoursPerDay
  // real hours instead of 20 minutes. So we squeeze the time you were gone
  // into the same amount of farm time (2 hours away = 1 farm day).
  const farmSeconds = awaySeconds * SETTINGS.dayLengthSeconds / (SETTINGS.awayHoursPerDay * 3600);
  const replay = Math.min(farmSeconds, MAX_REPLAY_DAYS * SETTINGS.dayLengthSeconds);
  const tick = (dt) => {
    game.time += dt > 60 ? dt / SETTINGS.dayLengthSeconds : dayStep(dt);      // (big jumps are counted in whole days)
    while (game.time >= 1) {
      game.time -= 1;
      game.day++;
      game.stats.seasons[SEASONS[seasonIndex()].id] = true;
    }
  };
  for (let t = 0; t < replay; t += 5) {
    const dt = Math.min(5, replay - t);
    tick(dt);
    for (const id of FARM_ORDER) if (farms[id].unlocked) simulateFarm(id, dt);
  }
  if (farmSeconds > replay) tick(farmSeconds - replay);
  if (awaySeconds > 120) { weather.kind = "clear"; weather.left = 0; weather.amount = 0; weather.rainbow = 0; }
  if (seasonIndex(daysBefore) !== seasonIndex()) { buildBackground(); buildBlades(); }

  // Tell the player what happened
  if (awaySeconds < 60) return "";
  const days = game.day - daysBefore, laid = game.totalEggs - eggsBefore;
  const grown = babies.filter((c) => c.growth >= 1).map((c) => c.name);
  const bits = [];
  if (days > 0) bits.push(`${days} ${days === 1 ? "day" : "days"} went by`);
  if (laid > 0) bits.push(`your dinosaurs laid ${laid} ${laid === 1 ? "egg" : "eggs"} 🥚`);
  if (grown.length) bits.push(grown.length === 1 ? `${grown[0]} grew up` : `${grown.length} babies grew up`);
  const hungry = FARM_ORDER.some((id) => farms[id].unlocked && farms[id].birds.length && farms[id].feeder < 0.05);
  // "a, b and c"
  const list = bits.length > 1 ? `${bits.slice(0, -1).join(", ")} and ${bits[bits.length - 1]}` : bits[0];
  let msg = bits.length ? `While you were away, ${list}!` : "Welcome back! Your dinosaurs missed you 🦕";
  if (seasonIndex(daysBefore) !== seasonIndex()) msg += ` It's ${SEASONS[seasonIndex()].name.toLowerCase()} now!`;
  if (hungry) msg += " The feeders are empty, time to fill them!";
  return msg;
}

// Switching to another app and back: catch up on the time you missed
let hiddenAt = 0;
function catchUpAfterBackground() {
  if (!hiddenAt) return;
  const away = (Date.now() - hiddenAt) / 1000;
  hiddenAt = 0;
  if (away < 3) return;
  const msg = catchUpWhileAway(away);
  arriveFarm();
  shown.feeder = F.feeder; shown.water = F.water;
  updateHud();
  if (msg && started) toast(msg, 4200);
  save();
}

/* ================================================================
   25. BOYS, GIRLS & GENES
   ================================================================
   Every bird is a boy or a girl, and every bird carries GENES: tiny
   instructions that say what it looks like. A bird has TWO copies of
   each gene, one from Mom and one from Dad. When it has babies, it
   passes on ONE of its two copies, picked at random, like a coin flip.

   Some genes are "dominant": one copy is enough to show (like the
   blue-egg gene). Some are "recessive": they only show with two
   copies, so a bird can secretly CARRY a gene without showing it
   (like white feathers). And some are "in-between": one copy shows a
   little, two copies show a lot (one blue gene makes a blue chicken,
   two make a "splash" chicken!).

   A few genes ride on the "Z" chromosome, which decides boy or girl.
   Boy birds have two Z's, girl birds have only one. That's why some
   crosses make boy chicks and girl chicks that look different on the
   very day they hatch ("sex-links").

   Every breed below (in BREEDS, near the top of this file) is just a
   list of genes. Change a breed's genes and it changes how it looks!
*/

// ---------- Kinds of birds that can have babies together ----------
// "ratio" is how many girls per boy makes the happiest flock.
const KINDS = {};
for (const k in SPECIES) KINDS[k] = { species: k, male: "boy", female: "girl", ratio: [1, 5], ideal: "about 1 boy for every 3 girls", mix: k + "Mix", maleSize: 1.06, varieties: true };
const kindOfBreed = (key) => BREEDS[key].kind || BREEDS[key].species;
const kindOf = (c) => kindOfBreed(c.breed);
// Can these two have babies together? Only if they're the same kind of dinosaur.
function canMate(momKind, dadKind) { return momKind === dadKind ? "yes" : "no"; }

// ---------- Every gene a dinosaur has ----------
// type "blend": the two copies mix together (like paint)
// type "dom": the first one in the list wins over the ones after it, so the last one can HIDE
// type "inc": in-between; one copy shows a little, two copies show a lot
// type "num": a number; the baby gets the average of its two copies
const DINO_GENES = [
  { id: "paint", name: "Paint colors", type: "blend", alleles: ["R", "Y", "B", "W", "K"], wild: "Y", say: { R: "Red paint", Y: "Yellow paint", B: "Blue paint", W: "White paint", K: "Black paint" }, always: true },
  { id: "pat", name: "Pattern", type: "blend", alleles: ["n", "St", "Sp", "Pa"], wild: "n", say: { n: "Plain", St: "Stripes", Sp: "Spots", Pa: "Patches" } },
  { id: "crest", name: "Big crest", type: "inc", alleles: ["Bc", "bc"], wild: "bc", say: { 1: "Big horns and crest", 2: "GIANT horns and crest" } },
  { id: "shine", name: "Rainbow shine", type: "dom", alleles: ["n", "sh"], wild: "n", say: { sh: "Rainbow shine" } },
  { id: "glow", name: "Moon glow", type: "dom", alleles: ["n", "gl"], wild: "n", say: { gl: "Glows at night" } },
  { id: "size", name: "Size", type: "num", wild: 1 },
];
const LOCI = {};
for (const k in SPECIES) LOCI[k] = DINO_GENES;

// ---------- Making and mixing genes ----------
const lociOf = (kind) => LOCI[kind] || [];
const isMaleSex = (sex) => sex === "rooster";   // (every boy bird is stored as "rooster"; see KINDS for its real name)

// Genes for a bird of a breed. "spec" lists the breed's genes; any gene
// not listed is the ordinary "wild" kind.
function genesFor(kind, spec, sex) {
  const G = {};
  for (const L of lociOf(kind)) {
    let v = spec && spec[L.id];
    if (v == null) v = L.wild;
    let pair = Array.isArray(v) ? v.slice(0, 2) : [v, v];
    if (L.type === "num") pair = pair.map((x) => (typeof x === "number" ? x : L.wild));
    if (L.z && !isMaleSex(sex)) pair = [pick(pair)];   // girls have one Z
    G[L.id] = pair;
  }
  return G;
}
// Mom + Dad = baby! One copy of each gene from each parent.
function inheritGenes(kind, momG, dadG, sex) {
  const G = {};
  for (const L of lociOf(kind)) {
    const m = (momG && momG[L.id]) || [L.wild], d = (dadG && dadG[L.id]) || [L.wild, L.wild];
    const fromDad = pick(d);
    if (L.z) G[L.id] = isMaleSex(sex) ? [fromDad, m[0]] : [fromDad];   // Mom gives her Z to sons only
    else G[L.id] = [pick(m), fromDad];
    if (L.type === "num") G[L.id] = G[L.id].map((x) => x * rand(0.98, 1.02));   // tiny natural differences
  }
  return G;
}
// Check genes from a save: fill in anything missing, drop anything odd
function cleanGeno(kind, G, sex) {
  const out = {}, wildG = genesFor(kind, null, sex);
  for (const L of lociOf(kind)) {
    let v = G && G[L.id];
    const need = L.z && !isMaleSex(sex) ? 1 : 2;
    const ok = Array.isArray(v) && v.length >= 1 && v.length <= 2 &&
      v.every((a) => (L.type === "num" ? typeof a === "number" && isFinite(a) : L.alleles.includes(a)));
    if (ok && v.length !== need) v = need === 1 ? [v[0]] : [v[0], v[0]];
    out[L.id] = ok ? (L.type === "num" ? v.map((a) => clamp(a, 0, 5)) : v.slice()) : wildG[L.id];
  }
  return out;
}

// Reading genes
const locusOf = (kind, id) => lociOf(kind).find((L) => L.id === id);
function gDom(kind, G, id) {             // the allele that shows
  const L = locusOf(kind, id), v = G[id];
  for (const a of L.alleles) if (v.includes(a)) return a;
  return L.wild;
}
const gCount = (kind, G, id) => G[id].filter((a) => a !== locusOf(kind, id).wild).length;   // copies of the special one
const gNum = (G, id) => G[id].reduce((s, x) => s + x, 0) / G[id].length;
const gAll = (G, id, a) => G[id].every((x) => x === a);

// Kid-friendly list of a bird's special genes: what shows, and what it secretly carries
function geneChips(c) {
  const kind = kindOf(c), G = genoOf(c), out = [];
  // e.g. "Blue · Bl/bl⁺" (a girl's Z-chromosome genes show as "S/–")
  const code = (L, v) => (L.sym && v.every((a) => L.sym[a]) ? ` · ${v.map((a) => L.sym[a]).join("/")}${v.length === 1 ? "/–" : ""}` : "");
  for (const L of lociOf(kind)) {
    if (L.type === "num" || L.type === "blend") continue;
    const v = G[L.id];
    if (L.type === "inc") {
      const n = gCount(kind, G, L.id);
      if (n) out.push({ text: L.say[n] + code(L, v), shows: true });
      continue;
    }
    const shown = gDom(kind, G, L.id);
    if ((shown !== L.wild || L.always) && L.say[shown]) out.push({ text: L.say[shown] + code(L, v), shows: true });
    for (const a of new Set(v)) {
      if (a === shown || !L.say[a] || (a === L.wild && !L.always)) continue;
      out.push({ text: `carries ${L.say[a]}${L.sym && L.sym[a] ? ` · ${L.sym[a]}` : ""}`, shows: false });
    }
  }
  const size = gNum(G, "size");
  if (size < 0.7) out.push({ text: "Bantam (tiny)", shows: true });
  else if (size > 1.18) out.push({ text: "Extra big", shows: true });
  if (G.lay && gNum(G, "lay") > 1.18) out.push({ text: "Super layer", shows: true });
  if (G.upright && gNum(G, "upright") > 0.6) out.push({ text: "Stands tall", shows: true });
  return out;
}

// ---------- From genes to looks ----------
// Each kind of bird has a "look" function: give it genes, and it says
// what colors and features the bird has. The painting code (section 13)
// then draws exactly that.
const dk = (c, t = 0.3) => mixHex(c, "#000000", t);   // a darker version of a color


// What does a dinosaur with these genes look like? (js/dinos.js paints it)
const EGG_TINT = { R: "#e0a890", Y: "#ead9a0", B: "#a8c4cc", W: "#f2ecde", K: "#a8a294" };
function dinoLook(kind, G, male) {
  const key = paintKey(G.paint), P = PAINTS[key], has = (p) => G.pat.includes(p), big = gCount(kind, G, "crest"), plain = !has("St") && !has("Sp") && !has("Pa");
  const L = {
    kind, species: kind, color: P.name, base: P.base, belly: P.belly, mark: P.mark, show: P.show,
    stripes: has("St") ? 0.8 : 0, spots: has("Sp") ? 0.85 : 0, patches: has("Pa") ? 0.55 : 0, saddle: plain ? 0.75 : 0.18,
    crest: (male ? 1.08 : 0.84) + big * 0.28, size: clamp(gNum(G, "size"), 0.75, 1.3),
    eye: P.base === PAINTS.YY.base || key === "RY" ? "#c8541e" : key === "KK" ? "#e04a2a" : "#f0ae28",
  };
  if (gAll(G, "shine", "sh")) L.shine = 1;
  if (gAll(G, "glow", "gl")) L.glow = 1;
  // (the menus and the confetti of feathers want these names)
  L.body = P.base; L.light = P.belly; L.shade = P.mark; L.tail = P.show; L.chick = mix(P.base, "#fff4dc", 0.2);
  L.egg = { name: L.shine ? "Rainbow" : L.glow ? "Moonlight" : P.name, color: mix(EGG_TINT[key[0]], EGG_TINT[key[1]], 0.5), speckle: has("Sp") || has("St"), blotch: has("Pa") };
  return L;
}
const LOOKS = {};
for (const k in SPECIES) LOOKS[k] = (G, male) => dinoLook(k, G, male);

// A bird's genes (made from its breed the first time we need them)
function genoOf(c) {
  if (!c.geno) c.geno = genesFor(kindOf(c), BREEDS[c.breed].genes, c.sex);
  return c.geno;
}
// What a bird looks like (worked out once, then remembered)
function lookOf(c) {
  if (c._look) return c._look;
  const L = LOOKS[kindOf(c)](genoOf(c), isMaleSex(c.sex));
  L.name = c.cross || BREEDS[c.breed].name;
  c._look = L;
  return L;
}
const eggLookOf = (c) => lookOf(c).egg;

// Every breed's usual egg (for the Market and the incubator)
for (const k in BREEDS) {
  const kind = kindOfBreed(k);
  BREEDS[k].egg = LOOKS[kind](genesFor(kind, BREEDS[k].genes, "hen"), false).egg;
}

// ---------- Naming a new baby ----------
// Two blue dinosaurs hatch blue babies. Mix two colors and you get a new one!
const KIND_NOUN = {}, KIND_TITLE = {};
for (const k in SPECIES) { KIND_NOUN[k] = SPECIES[k].name; KIND_TITLE[k] = SPECIES[k].name; }
const NAMED_CROSSES = [];
const genoOfRec = (p) => p.geno || genesFor(kindOfBreed(p.breed), BREEDS[p.breed].genes, p.sex);

// A word for a dinosaur's color, and one for its pattern
function colorWords(kind, G) {
  const has = (p) => G.pat.includes(p), pat = [has("St") && "Striped", has("Sp") && "Spotted", has("Pa") && "Patchy"].filter(Boolean).join(" ");
  const color = [gAll(G, "glow", "gl") && "Moonglow", gAll(G, "shine", "sh") && "Rainbow", PAINTS[paintKey(G.paint)].name].filter(Boolean).join(" ");
  return [color, pat || null];
}
// What to call a new baby, and which breed it counts as
function nameChick(kind, mom, dad, G, sex, L) {
  const std = trueToType(kind, G, sex);
  if (std) return { breed: std, cross: null };
  return { breed: KINDS[kind].mix, cross: `${PAINTS[paintKey(G.paint)].name} ${SPECIES[kind].name}` };
}
const isAutosexing = () => false;

// The chances of what the babies will look like (we "pretend-hatch" lots of eggs!)
function hatchOdds(mom, dad) {
  const kind = kindOf(mom);
  if (canMate(kind, kindOf(dad)) !== "yes") return { list: [], autosex: false, names: [] };
  const tally = new Map(), names = new Map(), N = 400, momG = genoOf(mom), dadG = genoOf(dad);
  for (let i = 0; i < N; i++) {
    const G = inheritGenes(kind, momG, dadG, "hen"), label = colorWords(kind, G)[0];
    tally.set(label, (tally.get(label) || 0) + 1);
    const nm = nameChick(kind, mom, dad, G, "hen"), n = nm.cross || BREEDS[nm.breed].name; names.set(n, (names.get(n) || 0) + 1);
  }
  const list = [...tally].map(([label, n]) => ({ label, pct: Math.max(1, Math.round((n / N) * 100)) })).sort((a, b) => b.pct - a.pct).slice(0, 5);
  return { list, autosex: false, names: [...names].sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0]) };
}

// Did a baby show a gene that neither parent showed? (It was hiding!)
function showedHiddenGene(kind, momG, dadG, G) {
  for (const L of lociOf(kind)) {
    if (L.type !== "dom") continue;
    const kid = gDom(kind, G, L.id);
    if (kid !== gDom(kind, momG, L.id) && kid !== gDom(kind, dadG, L.id)) return true;
  }
  return false;
}

// ---------- Gene stickers ----------
const anyBird = (test) => FARM_ORDER.some((id) => farms[id].birds.some((c) => c.growth >= 0.05 && test(c, lookOf(c), kindOf(c))));
const mixSticker = (key, a, b) => ({ id: "g_" + key, emoji: "🎨", name: `${PAINTS[key].name}!`, how: `${a} + ${b} = ${PAINTS[key].name.toLowerCase()}`, done: () => anyBird((c, L) => (c.mom || c.momId > 0) && L.color === PAINTS[key].name) });
const GENE_STICKERS = [
  mixSticker("RY", "Red", "yellow"), mixSticker("BY", "Blue", "yellow"), mixSticker("BR", "Red", "blue"), mixSticker("RW", "Red", "white"), mixSticker("BW", "Blue", "white"), mixSticker("KW", "Black", "white"),
  { id: "g_hidden", emoji: "🎁", name: "Surprise Inside", how: "Hatch a baby with a gene that was hiding", done: () => game.stats.hidden >= 1 },
  { id: "g_shine", emoji: "🌈", name: "Rainbow Dino", how: "Hatch a shiny rainbow dinosaur", done: () => anyBird((c, L) => !!L.shine) },
  { id: "g_glow", emoji: "🌙", name: "Moonglow Dino", how: "Hatch a dinosaur that glows at night", done: () => anyBird((c, L) => !!L.glow) },
  { id: "g_crest", emoji: "👑", name: "Giant Crest", how: "Hatch one with GIANT horns or a giant crest", done: () => anyBird((c, L, k) => gCount(k, genoOf(c), "crest") === 2) },
  { id: "g_combo", emoji: "🦓", name: "Stripes AND Spots", how: "Mix a striped one and a spotted one", done: () => anyBird((c, L) => L.stripes > 0 && L.spots > 0) },
];

// ---------- Boys and girls ----------
// Every boy bird is stored with sex "rooster" and every girl with "hen";
// KINDS has the real words (drake, gander, tom, peacock...).
const isRooster = (c) => isMaleSex(c.sex);           // true for every boy bird
const sexWord = (c) => KINDS[kindOf(c)][isRooster(c) ? "male" : "female"];
const canLay = (c) => !isRooster(c) && !KINDS[kindOf(c)].sterile;
const plural = (w) => ({ goose: "geese" }[w] || w + "s");
const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// How much a young rooster looks like a grown-up rooster yet (0 to 1)
const roosterLook = (c) => (isRooster(c) && !isBaby(c) ? clamp((c.growth - 0.55) / 0.45) : 0);
// Boys of most kinds grow a bit bigger than girls (but girl quail are bigger!)
const maleK = (c) => (isRooster(c) && !isBaby(c) ? lerp(1, KINDS[kindOf(c)].maleSize || 1, clamp((c.growth - 0.55) / 0.45)) : 1);
// Birds that show off with their tails: only the boys!
const SHOW_MALES = new Set();

const ROOSTER_NAMES = [
  "Rocky", "Duke", "Captain", "Elvis", "Hank", "Rex", "Big Red", "Tex", "Gus", "Bruno",
  "Kevin", "Admiral", "Sir Cluck", "Chief", "Ziggy", "Maverick", "Buster", "Cosmo", "Rusty", "Colonel",
  "Mr. Waddles", "Sergeant", "Bingo", "Fred", "Moose", "Oscar", "Rolo", "Taco", "Sparky", "Jasper",
];
function roosterName() {
  const used = new Set();
  for (const id of FARM_ORDER) for (const c of farms[id].birds) used.add(c.name);
  const free = ROOSTER_NAMES.filter((n) => !used.has(n));
  return free.length ? pick(free) : freshName();
}

// ---------- The flock gauge: boys vs. girls ----------
const FLOCK_COLORS = { none: "#A9A39A", crowded: "#E0533D", fewHens: "#F2A33A", good: "#43A849", fewRoos: "#F2A33A" };
const FLOCK_BOOST = { none: 1, crowded: 0.85, fewHens: 1.1, good: 1.25, fewRoos: 1.1 };
let flockCache = {};
function flockStats(farmId) {
  if (flockCache[farmId]) return flockCache[farmId];
  const out = {};
  for (const c of farms[farmId].birds) {
    const k = kindOf(c);
    if (KINDS[k].sterile) continue;
    const s = out[k] || (out[k] = { kind: k, males: 0, females: 0, young: 0 });
    if (c.growth < 1) s.young++; else if (isRooster(c)) s.males++; else s.females++;
  }
  for (const k in out) {
    const s = out[k], W = KINDS[k], [lo, hi] = W.ratio, r = s.males ? s.females / s.males : 0, M = W.male, Fm = W.female;
    s.ratio = r;
    s.key = !s.males ? "none"
      : W.pairs ? (r > 1.25 ? "fewRoos" : r < 0.5 ? "crowded" : r < 0.8 ? "fewHens" : "good")
      : r < lo * 0.5 ? "crowded" : r < lo ? "fewHens" : r <= hi ? "good" : "fewRoos";
    s.color = FLOCK_COLORS[s.key];
    s.boost = FLOCK_BOOST[s.key];
    s.label = W.pairs
      ? { none: `No ${M} yet`, crowded: `Too many ${plural(M)}!`, fewHens: `A ${M} needs a partner`, good: "Everyone has a partner!", fewRoos: `A ${Fm} needs a partner` }[s.key]
      : { none: `No ${M} yet`, crowded: `Too many ${plural(M)}!`, fewHens: `Needs more ${plural(Fm)}`, good: "Just right!", fewRoos: `Needs another ${M}` }[s.key];
    s.say = {
      none: `A ${M} is the dad of every baby. Eggs need one to hatch!`,
      crowded: `The ${plural(M)} keep squabbling and the ${plural(Fm)} are stressed, so they lay a little slower.`,
      fewHens: W.pairs ? `Add a ${Fm} so every ${M} has a partner.` : `Each ${M} wants a bigger family. Add a few more ${plural(Fm)}.`,
      good: `Your ${plural(Fm)} feel safe and happy, so they lay eggs 25% faster!`,
      fewRoos: W.pairs ? `Add a ${M} so every ${Fm} has a partner.` : `That's a lot of ${plural(Fm)} for one ${M}. Another ${M} would help.`,
    }[s.key];
  }
  flockCache[farmId] = out;
  return out;
}
const flockBoostOf = (c) => { const s = flockStats(farmOfBreed(c.breed))[kindOf(c)]; return s ? s.boost : 1; };

const flockBtn = $("flockBtn");
const flockText = $("flockText");
const flockDot = $("flockDot");
const flockSheet = $("flock");
function mainFlock(farmId) {
  const list = Object.values(flockStats(farmId));
  return list.sort((a, b) => b.males + b.females + b.young - (a.males + a.females + a.young))[0] || null;
}
function updateFlockBtn() {
  flockCache = {};
  const f = mainFlock(game.farm);
  flockBtn.hidden = !f;
  if (!f) return;
  const icons = game.farm === "backyard" ? ["🐓", "🐔"] : ["♂", "♀"];
  flockText.textContent = `${icons[0]} ${f.males} : ${f.females} ${icons[1]}`;
  flockDot.style.background = f.color;
  const W = KINDS[f.kind];
  flockBtn.setAttribute("aria-label", `Your family: ${f.males} ${f.males === 1 ? W.male : plural(W.male)} and ${f.females} ${f.females === 1 ? W.female : plural(W.female)}. ${f.label}`);
}
function openFlock() {
  renderFlock();
  showSheet(flockSheet);
  Sound.tick();
}
function renderFlock() {
  flockCache = {};
  const rows = $("flockRows");
  rows.textContent = "";
  const stats = Object.values(flockStats(game.farm)).sort((a, b) => b.males + b.females - (a.males + a.females));
  if (!stats.length) rows.append(el("p", "flock-say", "No dinosaurs here yet!"));
  for (const s of stats) {
    const W = KINDS[s.kind], row = el("div", "flock-row");
    const head = el("div", "flock-row-head");
    const status = el("span", "flock-status", s.label);
    status.style.color = s.color;
    head.append(el("b", "flock-kind", KIND_TITLE[s.kind]), status);
    const counts = el("div", "flock-counts");
    const count = (emoji, n, word) => { const d = el("div", "flock-count"); d.append(el("span", "flock-emoji", emoji), el("b", null, String(n)), el("span", null, n === 1 ? word : plural(word))); counts.append(d); };
    count("♂", s.males, W.male);
    count("♀", s.females, W.female);
    if (s.young) count("🐣", s.young, "baby");
    // the gauge: how many girls there are for every boy
    const [lo, hi] = W.pairs ? [0.8, 1.25] : W.ratio, max = W.pairs ? 2 : Math.max(3, hi * 1.5), red = W.pairs ? 0.5 : lo * 0.5;
    const gauge = el("div", "gauge"), bar = el("div", "gauge-bar");
    for (const [cls, a, b] of [["red", 0, red], ["amber", red, lo], ["green", lo, hi], ["amber", hi, max]]) {
      const z = el("span", "zone " + cls);
      z.style.flex = String(Math.max(0.01, b - a));
      bar.append(z);
    }
    const marker = el("i", "gauge-marker");
    marker.hidden = !s.males;
    marker.style.left = `${(Math.min(s.ratio, max) / max) * 100}%`;
    gauge.append(bar, marker);
    row.append(head, counts, gauge, el("p", "flock-say", s.say), el("p", "flock-ideal", `Best: ${W.ideal}.`));
    const extraBoys = (s.key === "crowded" || s.key === "fewHens") && s.males > 1, extraGirls = s.key === "fewRoos" && W.pairs;
    if (extraBoys || extraGirls) {
      const word = extraBoys ? W.male : W.female, b = el("button", "rehome-btn small", `🏡 Find a home for one ${word}`);
      b.type = "button";
      b.addEventListener("click", () => {
        const pickOne = F.birds.filter((c) => kindOf(c) === s.kind && c.growth >= 1 && isRooster(c) === extraBoys && !c.leaving);
        if (pickOne.length) { rehomeBird(pickOne[pickOne.length - 1]); flockCache = {}; renderFlock(); }
      });
      row.append(b);
    }
    rows.append(row);
  }
}
flockBtn.addEventListener("click", () => { Sound.unlock(); if (!started) begin(); openFlock(); });
$("flockShop").addEventListener("click", () => { marketTab = "birds"; openMarket(); });

// ---------- A parent, remembered on its egg ----------
function parentRec(c) {
  return { breed: c.breed, geno: JSON.parse(JSON.stringify(genoOf(c))), sex: c.sex, name: c.name, id: c.id, cross: c.cross || null, col: lookOf(c).body, ped: c.ped || null };
}
const recName = (p) => p.cross || BREEDS[p.breed].name;
function cleanRec(p) {
  if (!p || typeof p !== "object" || !BREEDS[p.breed]) return null;
  const sex = p.sex === "rooster" ? "rooster" : "hen";
  return {
    breed: p.breed, sex, geno: p.geno ? cleanGeno(kindOfBreed(p.breed), p.geno, sex) : null,
    name: typeof p.name === "string" ? p.name.slice(0, 16) : "", id: num(p.id, -1),
    cross: typeof p.cross === "string" ? p.cross.slice(0, 40) : null,
    col: typeof p.col === "string" && /^#[0-9a-fA-F]{6}$/.test(p.col) ? p.col : null, ped: cleanPed(p.ped),
  };
}
const HEX6 = /^#[0-9a-fA-F]{6}$/;
function cleanEgg(e) {
  if (!e || typeof e !== "object" || typeof e.color !== "string" || !HEX6.test(e.color)) return null;
  return { name: typeof e.name === "string" ? e.name.slice(0, 20) : "Brown", color: e.color, speckle: e.speckle === true, blotch: e.blotch === true };
}

// ---------- More sounds ----------
Object.assign(Sound, {
  crow(pitch = 1, pan = 0, v = 1) { this.roar(pan, v, pitch); },          // ROAR! Good morning!
  tidbit(pan = 0, v = 1) { for (let i = 0; i < 3; i++) this.tone({ type: "sawtooth", t: i * 0.16, f0: 190 + (i % 2) * 20, f1: 160, dur: 0.09, gain: 0.1 * v, filter: "lowpass", ff: 800, pan }); },
  alarm(pan = 0) { this.chirp(pan, 1, 0.9); },
});

const crowPitch = (c) => (lookOf(c).pitch || 1) * 0.9;

// ---------- Boy personalities ----------
const SHOW_OK = new Set(["idle", "walk", "peck", "scratch", "preen"]);
const canShow = (c) => c.loc === "yard" && SHOW_OK.has(c.state) && (!c.goal || c.goal === "wander");
const GUARD_KINDS = new Set(Object.keys(SPECIES));
let crowQuiet = 0, squabbleT = rand(25, 45);

function updateRoosters(dt) {
  crowQuiet -= dt;
  const bed = isBedtime();
  const males = F.birds.filter((c) => isRooster(c) && c.growth >= 1 && c.loc === "yard" && !KINDS[kindOf(c)].sterile);
  if (!males.length) return;
  for (const c of males) {
    c.crowT -= dt;
    if (c.crowT > 0 || bed) continue;
    if (crowQuiet <= 0 && canShow(c)) startCrow(c);
    else c.crowT = rand(2, 6);   // someone else is calling; wait a moment
  }
  // Too many boys? Now and then two of them puff up at each other
  if (!bed) {
    squabbleT -= dt;
    if (squabbleT <= 0) {
      squabbleT = rand(25, 50);
      const st = flockStats(game.farm);
      for (const k in st) {
        if (st[k].key !== "crowded") continue;
        const ms = males.filter((c) => kindOf(c) === k);
        if (ms.length >= 2) { startSquabble(ms); break; }
      }
    }
  }
}
// Roosters crow; other boys make their own calls (gobble, honk, "may-AWE"...)
function startCrow(c) {
  c.state = "crow"; c.goal = null; c.t = 1.9; c.peckT = 0; c.crowed = false;
  c.flapT = 0.45;
  c.crowT = rand(70, 150);
  crowQuiet = 8;
}
// The sun is up! Every rooster crows soon after leaving the coop.
function dawnChorus() {
  for (const c of F.birds) if (isRooster(c) && c.growth >= 1) c.crowT = rand(1, 8);
}
// "I found a snack!" The rooster bobs his head and calls the hens over.
function startTidbit(c, callHens) {
  c.state = "tidbit"; c.t = 1.5; c.peckT = 0;
  Sound.tidbit(panX(c.x), 0.8);
  if (!callHens) return;
  const sc = scaleAt(c.y);
  const hens = F.birds.filter((h) => h !== c && !isRooster(h) && kindOf(h) === kindOf(c) && h.growth >= 1 && canShow(h))
    .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)).slice(0, 2);
  for (const h of hens) {
    if (Math.hypot(h.x - c.x, h.y - c.y) > 360 * sc) continue;
    h.goal = "wander";
    walkTo(h, c.x + c.dir * rand(22, 40) * sc, c.y + rand(-10, 10), SETTINGS.runSpeed * 0.7, false);
  }
}
// Two boys walk up, puff out their feathers, and hop at each other
function startSquabble(males) {
  let a = null, b = null, bd = 1e9;
  for (const x of males) for (const y of males) {
    if (x === y || !canShow(x) || !canShow(y)) continue;
    const d = Math.hypot(x.x - y.x, x.y - y.y);
    if (d < bd) { bd = d; a = x; b = y; }
  }
  if (!a || bd > 420 * scaleAt(a.y)) return;
  const sc = scaleAt(b.y), side = a.x < b.x ? -1 : 1;
  a.goal = "squabble"; a.rival = b;
  walkTo(a, b.x + side * 34 * sc, b.y, SETTINGS.runSpeed * 0.8, false);
  b.state = "idle"; b.goal = null; b.t = 4; b.dir = -side;
}
function puffUp(c, rival) {
  c.state = "puff"; c.t = 1.7; c.peckT = 0; c.goal = null;
  c.dir = rival.x > c.x ? 1 : -1;
  c.vz = 150 * scaleAt(c.y); c.flapT = 0.6;
  feathers(c, 2);
}
// What boys do in their special states (called from the bird brain)
function updateRoosterState(c, dt) {
  switch (c.state) {
    case "crow":
      c.t -= dt; c.peckT += dt;
      if (!c.crowed && c.peckT > 0.3) {
        c.crowed = true;
        const v = scene === "yard" ? 0.9 : 0.4;
        Sound.call(c, panX(c.x), v);
        const sc = scaleAt(c.y);
        notes(c.x + c.dir * 16 * sc, c.y, headH(c) * sc + 6, 3, sc);
      }
      if (c.t <= 0) think(c);
      return true;
    case "tidbit":
      c.t -= dt; c.peckT += dt;
      if (c.t <= 0) {
        if (c.pile && c.pile.bites > 0) { c.state = "treatPeck"; c.biteT = 0; c.peckT = 0; }
        else { c.state = "peck"; c.t = rand(1, 2); c.peckT = 0; }
      }
      return true;
    case "guard":               // head up, watching the sky
      c.t -= dt;
      c.lookT -= dt;
      if (c.lookT <= 0) { c.lookT = rand(0.5, 1.2); c.dir *= -1; }
      if (c.t <= 0) { startCrow(c); }   // "All clear!"
      return true;
    case "puff":
      c.t -= dt; c.peckT += dt;
      if (c.peckT > 0.8 && c.peckT - dt <= 0.8) { c.vz = 130 * scaleAt(c.y); feathers(c, 1); }
      if (c.t <= 0) { c.goal = "wander"; wanderNear(c); }   // walk it off
      return true;
  }
  return false;
}

// ---------- Drawing a rooster's fancy feathers ----------
function isDark(hex) { const [r, g, b] = rgb(hex); return 0.3 * r + 0.59 * g + 0.11 * b < 80; }
// Long curved "sickle" tail feathers (drawn where the tail starts)
function drawSickles(g, B, R, now, c) {
  const L = lerp(0.45, 1, R) * (B.longTail ? 2.3 : 1);
  const sheen = isDark(B.tail) ? "#3F8F72" : B.light;
  g.save();
  g.rotate(Math.sin(now * 1.3 + c.id) * 0.04 - (B.longTail ? 0.35 : 0));
  const feather = (rot, len, col) => {
    g.save(); g.rotate(rot); g.scale(len * L, len * lerp(1, L, B.longTail ? 0.45 : 1));
    g.beginPath();
    g.moveTo(3, -1);
    g.quadraticCurveTo(-8, -64, -50, -16);         // up and over...
    g.quadraticCurveTo(-18, -44, -4, 4);           // ...and back down
    g.closePath();
    g.fillStyle = col; g.fill();
    g.strokeStyle = rgba(sheen, 0.55); g.lineWidth = 1.6 / (len * L);
    g.beginPath(); g.moveTo(2, -3); g.quadraticCurveTo(-8, -60, -46, -17); g.stroke();
    g.restore();
  };
  feather(0.28, 0.72, B.tail2 || B.tail);
  feather(0.05, 0.9, B.tail);
  feather(-0.18, 1, B.tail2 || B.tail);
  if (B.longTail) { feather(-0.35, 1.1, B.tail); feather(0.45, 0.8, B.tail2 || B.tail); }
  g.restore();
}
// Pointed, shiny neck feathers ("hackles") and back feathers ("saddle")
function drawHackles(g, B, R, headX, headY, by, flare) {
  const col = B.hackle || B.neck || B.body;
  g.save();
  g.globalAlpha = R;
  g.fillStyle = col;
  for (let i = 0; i < 6; i++) {
    const t = i / 5, px = lerp(headX - 3, 6, t), py = lerp(headY + 5, by - 10, t);
    const tx = px - 11 - 7 * t - flare * 8, ty = py + 10 + 4 * t - flare * 6;
    g.beginPath();
    g.moveTo(px + 5, py - 3);
    g.quadraticCurveTo(px - 3, py + 3, tx, ty);
    g.quadraticCurveTo(px + 2, py + 8, px + 6, py + 3);
    g.closePath(); g.fill();
  }
  for (let i = 0; i < 4; i++) {        // saddle feathers, flowing toward the tail
    const x = -6 - i * 5, y = by - 17 + i * 1.5;
    g.beginPath();
    g.moveTo(x + 5, y);
    g.quadraticCurveTo(x - 6, y + 2, x - 16, y + 12);
    g.quadraticCurveTo(x - 3, y + 7, x + 4, y + 5);
    g.closePath(); g.fill();
  }
  g.restore();
}
// Frizzled feathers curl up and out, like a feather duster!
function drawFrizzle(g, B, rx, ry, by, n, seed) {
  const R = seeded(seed * 17 + 3), count = n === 2 ? 17 : 11, k = n === 2 ? 1.35 : 1;
  for (let i = 0; i < count; i++) {
    const a = Math.PI * (0.95 + (i / (count - 1)) * 1.1) + (R() - 0.5) * 0.15;
    const x = -2 + Math.cos(a) * rx * 0.96, y = by + Math.sin(a) * ry * 0.96;
    g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2 + (R() - 0.5) * (n === 2 ? 0.9 : 0.4));
    g.beginPath(); g.moveTo(-3.4 * k, 1); g.quadraticCurveTo(-1, -8 * k, 3.4 * k, 1); g.closePath();
    g.fillStyle = i % 2 ? B.body : B.light; g.fill();
    g.strokeStyle = rgba(B.shade, 0.45); g.lineWidth = 0.8; g.stroke();
    g.restore();
  }
}

// ---------- Getting boys ----------
// Older farms get one free boy of each kind, so they can hatch babies right away
function giftMales() {
  game.maleGift = game.maleGift || {};
  if (game.roosterGift) game.maleGift.chicken = true;
  const met = [];
  for (const id of FARM_ORDER) {
    const st = farms[id];
    if (!st.unlocked) continue;
    const byKind = {};
    for (const c of st.birds) { const k = kindOf(c); if (!KINDS[k].sterile) (byKind[k] = byKind[k] || []).push(c); }
    for (const k in byKind) {
      if (game.maleGift[k]) continue;
      game.maleGift[k] = true;
      const list = byKind[k], grown = list.filter((c) => c.growth >= 1);
      if (list.some(isRooster) || !grown.length || st.birds.length >= capacityOf(id)) continue;
      const m = addBirdToFarm(id, pick(grown).breed, 1, "rooster");
      m.needsSpot = true; m.crowT = rand(4, 10);
      met.push(`${m.name} the ${KINDS[k].male === "male" ? KIND_NOUN[k].toLowerCase() : KINDS[k].male}`);
    }
  }
  if (!met.length) return "";
  const list = met.length > 1 ? `${met.slice(0, -1).join(", ")} and ${met[met.length - 1]}` : met[0];
  return `Say hello to ${list}! 💙 Now your dinosaurs can have babies.`;
}

// Things to remember about genes in the save
game.crossesSeen = {};    // famous crosses you've hatched
game.maleGift = {};       // kinds of birds that already got a free boy

// Older saves: a few crosses used to be their own breeds
const OLD_CROSS = {};

// Genes for a bird loaded from a save
function genoFromSave(b, sex) {
  const kind = kindOfBreed(b.breed);
  if (b.geno) return cleanGeno(kind, b.geno, sex);
  if (!BREEDS[b.breed].cross || kind === "mule") return null;        // made from its breed when needed
  // an older mix: rebuild its genes from its parents' breeds
  const find = (name) => Object.keys(BREEDS).find((k) => BREEDS[k].name === name && kindOfBreed(k) === kind);
  const any = () => pick(Object.keys(BREEDS).filter((k) => kindOfBreed(k) === kind && !BREEDS[k].cross));
  const M = (b.fromParents && b.fromParents.mom) || find(b.mom) || any(), D = (b.fromParents && b.fromParents.dad) || find(b.dad) || any();
  return inheritGenes(kind, genesFor(kind, BREEDS[M].genes, "hen"), genesFor(kind, BREEDS[D].genes, "rooster"), sex);
}

// ---------- Sticker book: more stickers ----------

SPECIAL_STICKERS.push(
  { id: "rooster", emoji: "🦖", name: "Big Boy!", how: "Get a boy dinosaur", done: () => farms.backyard.birds.some((c) => isRooster(c)) },
  { id: "perfectFlock", emoji: "💚", name: "Perfect Family", how: "Get the boy-girl balance just right", done: () => FARM_ORDER.some((id) => farms[id].unlocked && Object.values(flockStats(id)).some((s) => s.key === "good")) },
  ...GENE_STICKERS,
  ...NAMED_CROSSES.filter((x) => !x.breed).map((x) => ({ id: "x_" + x.name, emoji: x.emoji, name: x.name, how: x.hint, fact: x.fact, done: () => !!game.crossesSeen[x.name] })),
);


// Where each kind was found, and when it lived
const HOMES = {
  triceratops: "North America · 67 million years ago", trex: "North America · 67 million years ago", velociraptor: "Mongolia · 73 million years ago", pachycephalosaurus: "North America · 67 million years ago",
  parasaurolophus: "North America · 75 million years ago", spinosaurus: "Egypt and Morocco · 97 million years ago", stegosaurus: "North America · 150 million years ago", ankylosaurus: "North America · 67 million years ago",
  gallimimus: "Mongolia · 70 million years ago", oviraptor: "Mongolia · 75 million years ago", brachiosaurus: "North America · 153 million years ago", dilophosaurus: "North America · 190 million years ago", therizinosaurus: "Mongolia · 70 million years ago",
};
const ORIGINS = {}, TREE_PARENTS = {}, TREE_GROUPS = [];
for (const k in BREEDS) { const B = BREEDS[k]; if (B.cross) continue; ORIGINS[k] = HOMES[k] || (B.secret ? "A secret gene" : B.paint[0] === B.paint[1] ? `${PAINTS[B.paint].name} + ${PAINTS[B.paint].name.toLowerCase()}` : `${PAINTS[B.paint[0] + B.paint[0]].name} + ${PAINTS[B.paint[1] + B.paint[1]].name.toLowerCase()}`); if (!HOMES[k]) TREE_PARENTS[k] = [B.species]; }
for (const k in SPECIES) TREE_GROUPS.push({ id: k, title: SPECIES[k].name, icon: SPECIES[k].icon, kinds: [k] });

// ---------- The family tree ----------
// Like the sticker book: every breed starts gray and gets its colors when
// you raise one. Tap any bird to learn what makes it special.
let bookTab = "stickers", treeGroup = "triceratops", treeSel = null, treeScroll = 0;
const crossGenoCache = {};
function treeNodes(group) {
  const nodes = new Map();
  for (const k in BREEDS) {
    const B = BREEDS[k];
    if (!group.kinds.includes(kindOfBreed(k)) || (B.cross && !B.wild)) continue;
    nodes.set(k, { id: k, key: k, name: B.name, wild: !!B.wild, parents: (TREE_PARENTS[k] || []).slice() });
  }
  for (const x of NAMED_CROSSES) {
    if (!x.dad || !group.kinds.includes(x.kind === "mule" ? "mule" : x.kind) || x.breed) continue;
    nodes.set("x:" + x.name, { id: "x:" + x.name, cross: x, name: x.name, parents: [x.dad, x.mom] });
  }
  for (const n of nodes.values()) n.parents = n.parents.filter((p) => nodes.has(p));
  return nodes;
}
const nodeOpen = (n) => n.wild || (n.cross ? !!game.crossesSeen[n.cross.name] : !!game.stickers[n.key]);
// A pretend bird to draw for a tree node
function nodeBird(n, sex) {
  if (!n.cross) return portraitBird(n.key, n.wild && n.key === "junglefowl" ? "rooster" : sex);
  const x = n.cross, kind = x.kind === "mule" ? "mule" : x.kind, s = sex || "hen";
  if (!crossGenoCache[x.name + s] && kind !== "mule") {
    const dadG = genesFor(kind, BREEDS[x.dad].genes, "rooster"), momG = genesFor(kind, BREEDS[x.mom].genes, "hen");
    let G = inheritGenes(kind, momG, dadG, s);
    if (x.name === "Sizzle" || x.name === "Showgirl") G.silkie = ["h", "h"];   // (it takes a second generation)
    if (x.name === "Showgirl") G.naked = ["Na", "Na"];
    crossGenoCache[x.name + s] = G;
  }
  const c = makeBird({ breed: kind === "mule" ? "mulard" : KINDS[kind].mix, geno: crossGenoCache[x.name + s] || null, cross: x.name, sex: s, growth: 1, name: "Tree" });
  nextId--;
  c.portrait = true;
  return c;
}
function renderTree() {
  const body = $("treeBody"), kindsEl = $("treeKinds");
  kindsEl.textContent = "";
  for (const gr of TREE_GROUPS) {
    const b = el("button", "tree-kind" + (gr.id === treeGroup ? " on" : ""), `${gr.icon} ${gr.title}`);
    b.type = "button";
    b.addEventListener("click", () => { treeGroup = gr.id; treeSel = null; Sound.tick(); renderTree(); body.scrollTop = 0; });
    kindsEl.append(b);
  }
  body.textContent = "";
  const group = TREE_GROUPS.find((g) => g.id === treeGroup) || TREE_GROUPS[0], nodes = treeNodes(group);
  const all = [...nodes.values()].filter((n) => !n.wild), open = all.filter(nodeOpen).length;
  bookCount.textContent = `${open} of ${all.length} colored in`;
  if (treeSel && nodes.has(treeSel)) { renderTreeDetail(nodes.get(treeSel), nodes); return; }
  // children hang under their first parent
  const kids = new Map();
  for (const n of nodes.values()) if (n.parents.length) { const p = n.parents[0]; if (!kids.has(p)) kids.set(p, []); kids.get(p).push(n); }
  const byName = (a, b) => (!!a.cross - !!b.cross) || a.name.localeCompare(b.name);
  const roots = [...nodes.values()].filter((n) => !n.parents.length).sort((a, b) => (b.wild - a.wild) || byName(a, b));
  const branch = (list) => {
    const ul = el("ul", "tree");
    for (const n of list) {
      const li = el("li");
      const btn = el("button", "tree-node" + (nodeOpen(n) ? "" : " locked") + (n.wild ? " wild" : "") + (n.cross ? " cross" : ""));
      btn.type = "button";
      const cv = el("canvas", "tree-pic");
      drawPortrait(cv, nodeBird(n), 64, 52);
      const text = el("span", "tree-text");
      const sub = n.cross ? `${BREEDS[n.cross.dad].name} × ${BREEDS[n.cross.mom].name}` : n.wild ? "Wild ancestor" : n.parents.length > 1 ? `with ${n.parents.slice(1).map((p) => nodes.get(p).name).join(" & ")}` : ORIGINS[n.key] || "";
      text.append(el("b", null, n.name), el("small", null, sub));
      btn.append(cv, text);
      btn.addEventListener("click", () => { treeScroll = body.scrollTop; treeSel = n.id; Sound.tick(); renderTree(); body.scrollTop = 0; });
      li.append(btn);
      const ch = (kids.get(n.id) || []).sort(byName);
      if (ch.length) li.append(branch(ch));
      ul.append(li);
    }
    return ul;
  };
  body.append(branch(roots));
  requestAnimationFrame(() => { body.scrollTop = treeScroll; });
}
function renderTreeDetail(n, nodes) {
  const body = $("treeBody"), open = nodeOpen(n);
  const back = el("button", "tree-back", "‹ Back to the tree");
  back.type = "button";
  back.addEventListener("click", () => { treeSel = null; Sound.tick(); renderTree(); });
  const card = el("div", "tree-card" + (open ? "" : " locked"));
  const cv = el("canvas", "tree-big");
  drawPortrait(cv, nodeBird(n), 200, 160);
  const info = el("div", "tree-info");
  const tag = n.wild ? "Wild ancestor" : n.cross ? "Famous cross" : "Breed";
  info.append(el("span", "tree-tag", tag), el("h3", null, n.name));
  const where = n.cross ? "Made by hatching" : ORIGINS[n.key];
  if (where) info.append(el("p", "tree-origin", `🌍 ${where}`));
  info.append(el("p", "tree-fact", n.cross ? n.cross.fact : FACTS[n.key] || ""));
  // the genes that make it special
  const bird = nodeBird(n, "hen"), chips = el("div", "gene-row");
  for (const ch of geneChips(bird)) chips.append(el("span", "gene-chip" + (ch.shows ? "" : " carried"), ch.text));
  if (chips.childNodes.length) info.append(el("span", "field-label", "Special genes"), chips);
  const egg = lookOf(bird).egg, eggRow = el("p", "tree-egg"), dot = el("i", "egg-dot");
  dot.style.background = egg.color;
  eggRow.append(dot, document.createTextNode(`Lays ${egg.name.toLowerCase()} eggs`));
  if (!KINDS[kindOf(bird)].sterile) info.append(eggRow);
  // family: parents and babies in the tree
  const link = (id) => { const m = nodes.get(id), b = el("button", "tree-link" + (nodeOpen(m) ? "" : " locked"), m.name); b.type = "button"; b.addEventListener("click", () => { treeSel = id; Sound.tick(); renderTree(); }); return b; };
  if (n.parents.length) { const row = el("div", "tree-links"); row.append(el("span", "field-label", n.cross ? "Dad × Mom" : "Comes from")); n.parents.forEach((p) => row.append(link(p))); info.append(row); }
  const children = [...nodes.values()].filter((m) => m.parents.includes(n.id));
  if (children.length) { const row = el("div", "tree-links"); row.append(el("span", "field-label", "Led to")); children.forEach((m) => row.append(link(m.id))); info.append(row); }
  // how to get one
  let how;
  if (n.wild) how = "You can't trade for this one.";
  else if (n.cross) how = `Hatch one: a ${BREEDS[n.cross.dad].name} dad and a ${BREEDS[n.cross.mom].name} mom.`;
  else {
    const B = BREEDS[n.key], farm = FARMS[farmOfBreed(n.key)];
    const kin = (TREE_PARENTS[n.key] || []).filter((k) => BREEDS[k] && !BREEDS[k].wild).map((k) => BREEDS[k].name);
    how = B.shop ? `Market: ${B.price} eggs at the ${farm.name}${B.tier > 1 ? ` (needs the ${COOP_TIERS[B.tier].name})` : ""}.`
      : `You can't trade for this one. Hatch it! A baby whose genes match the ${B.name}'s special genes IS a ${B.name}.${kin.length ? ` Try starting with the ${kin.join(" and the ")}.` : ""} Watch for hidden genes and mutations too!`;
  }
  info.append(el("p", "tree-how", (open ? "" : "🔒 Raise one to color it in! ") + how));
  card.append(cv, info);
  body.append(back, card);
}
function setBookTab(tab) {
  bookTab = tab;
  $("tabStickers").classList.toggle("on", tab === "stickers");
  $("tabTree").classList.toggle("on", tab === "tree");
  $("tabStickers").setAttribute("aria-selected", String(tab === "stickers"));
  $("tabTree").setAttribute("aria-selected", String(tab === "tree"));
  bookGrid.hidden = tab !== "stickers";
  $("treeView").hidden = tab !== "tree";
  if (tab === "tree") renderTree(); else renderBook();
}
$("tabStickers").addEventListener("click", () => { Sound.tick(); setBookTab("stickers"); });
$("tabTree").addEventListener("click", () => { Sound.tick(); setBookTab("tree"); });

// ---------- Finding birds a new home ----------
// Too many roosters? Want fresh birds? A friendly farm down the road will
// take any bird, and they say thanks with a few eggs.
function rehomeGift(c) {
  if (c.growth < 1) return 1;
  const B = BREEDS[c.breed];
  return B.cross ? 3 * SP(c).eggValue : Math.max(2, Math.round(B.price * 0.4));
}
function rehomeBird(c) {
  if (!F.birds.includes(c) || c.leaving) return;
  const eggs = rehomeGift(c);
  game.eggs += eggs;
  game.stats.rehomed = (game.stats.rehomed || 0) + 1;
  updateHud(); bumpBasket();
  if (cardBird === c) hideSheet();
  if (hatchMom === c) hatchMom = null;
  if (hatchDad === c) hatchDad = null;
  if (c.loc === "yard" && scene === "yard") {       // a little goodbye wave of hearts, then off they go
    c.leaving = 1; c.state = "idle"; c.goal = null; c.t = 99; c.tagT = 0;
    const sc = scaleAt(c.y);
    hearts(c.x, c.y, c.z + (bodyH(c) + 20) * sc, sc);
  } else F.birds = F.birds.filter((b) => b !== c);
  Sound.chime();
  toast(`${c.name} went to live with a nice family over the hill. They gave you ${eggs} ${eggs === 1 ? "egg" : "eggs"} to say thanks! 💛`, 3800);
  save();
}
function updateLeaving(dt) {
  if (!F.birds.some((c) => c.leaving)) return;
  for (const c of F.birds) if (c.leaving) { c.leaving = Math.max(0, c.leaving - dt * 0.9); c.alpha = c.leaving; }
  F.birds = F.birds.filter((c) => !c.leaving || c.leaving > 0.01);
}
const rehomeBtn = $("rehomeBtn");
let rehomeArm = false, rehomeTimer = 0;
function resetRehome() {
  rehomeArm = false;
  clearTimeout(rehomeTimer);
  rehomeBtn.classList.remove("arm");
  rehomeBtn.textContent = "🏡 Find a new home";
}
rehomeBtn.addEventListener("click", () => {
  const c = cardBird;
  if (!c) return;
  if (!rehomeArm) {                // tap once to ask, tap again to be sure
    rehomeArm = true;
    rehomeBtn.classList.add("arm");
    rehomeBtn.textContent = `Tap again to say goodbye to ${c.name}`;
    rehomeTimer = setTimeout(resetRehome, 3500);
    Sound.tick();
    return;
  }
  resetRehome();
  rehomeBird(c);
});


/* ================================================================
   26. BREEDING IS THE STAR
   ================================================================
   The Market only sells "starter" breeds. Every other breed has to be
   BRED: when a chick matches a breed's standard (all its genes show
   the same way as that breed), you've bred that breed yourself!

   Where do the rare genes come from?
   - Some Market birds secretly CARRY a hidden gene (it says so in the
     Market). Breed two carriers together and a quarter of the babies
     can show it!
   - And once in a while a chick is born with a brand-new gene: a
     MUTATION. That's how many real color varieties first appeared.
*/
const SHOP = Object.keys(BREEDS).filter((k) => !BREEDS[k].cross && !BREEDS[k].bred);
for (const k of SHOP) BREEDS[k].shop = true;
// Secret genes some Market dinosaurs always carry (one copy, so you can't see it)
const CARRIES = {};
for (const k in SPECIES) { CARRIES[k] = { shine: "sh" }; const other = SHOP.find((s) => s !== k && BREEDS[s].species === k); if (other) CARRIES[other] = { glow: "gl" }; }
for (const k in CARRIES) BREEDS[k].carries = CARRIES[k];

function marketGeno(key, sex) {
  const kind = kindOfBreed(key), G = genesFor(kind, BREEDS[key].genes, sex);
  for (const [id, a] of Object.entries(BREEDS[key].carries || {})) {
    if (locusOf(kind, id).z && !isMaleSex(sex)) continue;   // girls have one Z, so they can't hide a Z gene
    G[id] = [G[id][0], a];
  }
  return G;
}
const carriesText = (key) => Object.entries(BREEDS[key].carries || {}).map(([id, a]) => {
  const L = locusOf(kindOfBreed(key), id);
  return (L.say[a] || L.name).toLowerCase() + (L.z ? " (boys only)" : "");
});

// New genes that can pop up by mutation
const MUTATIONS = {};
for (const k in SPECIES) MUTATIONS[k] = [["shine", "sh"], ["glow", "gl"], ["shine", "sh"], ["glow", "gl"], ["crest", "Bc"], ["crest", "Bc"], ["pat", "Sp"], ["pat", "St"], ["paint", "W"], ["paint", "K"]];
const MUTATION_CHANCE = 0.16;

function maybeMutate(kind, G) {
  const list = MUTATIONS[kind];
  if (!list || Math.random() > MUTATION_CHANCE) return null;
  const [id, a] = pick(list), v = G[id];
  if (!v || v.includes(a)) return null;
  v[Math.floor(Math.random() * v.length)] = a;
  const L = locusOf(kind, id);
  return (L.say[a] || L.say[1] || L.name).toLowerCase();
}

// Which breed is this baby? Secret genes come first, then its color.
const TOLERANCE = { size: 0.17 };
const stdCache = {};
function stdGeno(k, sex) { return stdCache[k + sex] || (stdCache[k + sex] = genesFor(kindOfBreed(k), BREEDS[k].genes, sex)); }
function trueToType(kind, G) {
  if (gAll(G, "glow", "gl")) return kind + "Glow";
  if (gAll(G, "shine", "sh")) return kind + "Shine";
  const p = paintKey(G.paint);
  return BREEDS[kind].paint === p ? kind : BREEDS[kind + p] ? kind + p : null;
}

SPECIAL_STICKERS.push(
  { id: "g_mutation", emoji: "🧪", name: "Mutation!", how: "Hatch a baby with a surprise color", done: () => (game.stats.mutations || 0) >= 1 },
  { id: "g_breeder", emoji: "🏅", name: "Breeder", how: "Hatch a color you can't trade for", done: () => (game.stats.bred || 0) >= 1 },
  { id: "g_master", emoji: "🎓", name: "Master Breeder", how: "Hatch 10 colors you can't trade for", done: () => Object.keys(game.stickers).filter((k) => BREEDS[k] && !BREEDS[k].shop && !BREEDS[k].cross).length >= 10 },
);
const TREE_OF_FARM = { backyard: "triceratops", pond: "parasaurolophus", meadow: "stegosaurus", lagoon: "brachiosaurus" };

// ---------- The Market ----------
let marketPick = null;   // the breed you tapped to learn about
function renderMarket() {
  const tabs = [[tabBirds, "birds"], [tabCoop, "house"], [tabYard, "yard"]];
  for (const [b, t] of tabs) { b.classList.toggle("on", marketTab === t); b.setAttribute("aria-selected", String(marketTab === t)); }
  tabCoop.textContent = cap1(houseName());
  marketGrid.textContent = "";
  marketGrid.classList.toggle("detail", marketTab === "birds" && !!marketPick);
  if (marketTab === "birds") renderBirdShop();
  else if (marketTab === "house") renderHouseShop();
  else renderYardShop();
}
function renderBirdShop() {
  if (marketPick) { renderBirdDetail(marketPick); return; }
  marketNote.textContent = "Tap a dinosaur to meet it. Want more colors? Hatch them yourself!";
  const order = [game.farm, ...FARM_ORDER.filter((id) => id !== game.farm)];
  for (const id of order) {
    const st = farms[id], cap = capacityOf(id), n = birdCount(id), full = n >= cap;
    const head = el("div", "grid-head", `${FARMS[id].emoji} ${FARMS[id].name}`);
    head.append(el("span", null, st.unlocked ? (full ? `Full · ${n} of ${cap}` : `${n} of ${cap} spots`) : `Unlock for ${FARMS[id].price} eggs`));
    marketGrid.append(head);
    for (const key of Object.keys(BREEDS)) {
      const B = BREEDS[key];
      if (farmOfBreed(key) !== id || !B.shop) continue;
      const locked = !st.unlocked || (id === "backyard" && (B.tier || 1) > farms.backyard.tier);
      const t = el("button", "tile mini" + (locked ? " locked" : ""));
      t.type = "button";
      const cv = el("canvas", "portrait-mini");
      drawPortrait(cv, portraitBird(key), 96, 76);
      const price = el("span", "price-pill");
      if (locked) price.textContent = "🔒";
      else price.append(el("i", "egg-dot"), document.createTextNode(String(B.price)));
      t.append(cv, el("span", "tile-name", B.name), price);
      t.setAttribute("aria-label", `${B.name}, ${B.price} eggs. Tap to learn more`);
      t.addEventListener("click", () => { marketPick = key; Sound.tick(); renderMarket(); marketGrid.scrollTop = 0; });
      marketGrid.append(t);
    }
    const bredOnly = Object.keys(BREEDS).filter((k) => farmOfBreed(k) === id && !BREEDS[k].shop && !BREEDS[k].cross);
    if (bredOnly.length) {
      const b = el("button", "tile mini breed-only");
      b.type = "button";
      b.append(el("span", "tile-emoji", "🧬"), el("span", "tile-name", `${bredOnly.length} more to breed`), el("span", "tile-sub", "See the Family Tree"));
      b.addEventListener("click", () => { hideSheet(undefined, true); bookTab = "tree"; treeGroup = TREE_OF_FARM[id]; treeSel = null; openBook(); });
      marketGrid.append(b);
    }
  }
}
function renderBirdDetail(key) {
  const B = BREEDS[key], id = farmOfBreed(key), st = farms[id], kind = kindOfBreed(key), W = KINDS[kind], S = SPECIES[B.species];
  const full = birdCount(id) >= capacityOf(id), tierLocked = id === "backyard" && (B.tier || 1) > farms.backyard.tier;
  marketNote.textContent = "";
  const back = el("button", "tree-back", "‹ All dinosaurs");
  back.type = "button";
  back.addEventListener("click", () => { marketPick = null; Sound.tick(); renderMarket(); });
  const card = el("div", "shop-card"), pics = el("div", "shop-pics");
  for (const sex of ["hen", "rooster"]) {
    const f = el("figure"), cv = el("canvas", "shop-pic");
    drawPortrait(cv, portraitBird(key, sex), 150, 120);
    f.append(cv, el("figcaption", null, cap1(W[sex === "hen" ? "female" : "male"])));
    pics.append(f);
  }
  const info = el("div", "tree-info");
  info.append(el("h3", null, B.name));
  if (ORIGINS[key]) info.append(el("p", "tree-origin", `🌍 ${ORIGINS[key]}`));
  info.append(el("p", "tree-fact", FACTS[key] || ""));
  const chips = el("div", "gene-row");
  for (const ch of geneChips(portraitBird(key, "hen"))) if (ch.shows) chips.append(el("span", "gene-chip", ch.text));
  if (chips.childNodes.length) info.append(el("span", "field-label", "Special genes"), chips);
  const carries = carriesText(key);
  if (carries.length) info.append(el("p", "shop-carries", `🎁 Secretly carries a hidden gene: ${carries.join(", ")}. Breed two of them and some babies may show it!`));
  const eggRow = el("p", "tree-egg"), dot = el("i", "egg-dot");
  dot.style.background = B.egg.color;
  eggRow.append(dot, document.createTextNode(`${B.egg.name} eggs${S.eggValue > 1 ? ` · each worth ${S.eggValue}` : ""}`));
  info.append(eggRow);
  const fl = flockStats(id)[kind];
  if (fl) info.append(el("p", "shop-flock", `Your ${KIND_TITLE[kind].toLowerCase()}: ${fl.males} ${fl.males === 1 ? W.male : plural(W.male)}, ${fl.females} ${fl.females === 1 ? W.female : plural(W.female)}. ${fl.label} Best: ${W.ideal}.`));
  const buys = el("div", "shop-buys");
  if (!st.unlocked) buys.append(el("p", "shop-locked", `🔒 Unlock the ${FARMS[id].name} on the map first.`));
  else if (tierLocked) buys.append(el("p", "shop-locked", `🔒 Build the ${COOP_TIERS[B.tier].name} first (in the ${cap1(FARMS.backyard.house)} tab).`));
  else if (full) buys.append(el("p", "shop-locked", `The ${FARMS[id].name} is full. Build a bigger home!`));
  else for (const sex of ["hen", "rooster"]) {
    const word = W[sex === "hen" ? "female" : "male"], b = el("button", "buy big");
    b.type = "button";
    b.append(document.createTextNode(`Buy a ${word}`), el("span", "buy-price"));
    b.lastChild.append(el("i", "egg-dot"), document.createTextNode(String(B.price)));
    b.disabled = game.eggs < B.price;
    b.setAttribute("aria-label", `Buy a ${word} ${B.name} for ${B.price} eggs`);
    b.addEventListener("click", () => { if (!b.disabled) buyBird(key, sex); });
    buys.append(b);
  }
  info.append(buys);
  card.append(pics, info);
  marketGrid.append(back, card);
}
function renderHouseShop() {
  const st = F, hname = houseName(), backyard = game.farm === "backyard", tierNow = st.tier, tiers = houseTiers(game.farm);
  marketNote.textContent = `Make the ${hname} cozy! Inside, drag decorations to wherever you like.`;
  {
    const next = tiers[st.tier + 1], t = el("div", "tile wide"), cv = el("canvas", "coop-mini");
    if (backyard) drawCoopMini(cv, next ? st.tier + 1 : st.tier, 132, 104);
    else drawHouseMini(cv, game.farm, next ? st.tier + 1 : st.tier, 132, 104);
    const text = el("div", "tile-text");
    text.append(el("div", "tile-name", next ? next.name : tiers[st.tier].name),
      el("div", "tile-sub", next ? `Room for ${next.capacity} birds, ${next.nestBoxes} nest boxes, a bigger incubator${backyard ? ", more breeds" : ""}, bigger feeders and fancier decorations` : `You built the grandest ${hname} there is! 👑`));
    t.append(cv, text);
    if (next) t.append(priceButton(next.price, `Build the ${next.name} for ${next.price} eggs`, game.eggs >= next.price, buyTier));
    marketGrid.append(t);
  }
  const roomLeft = st.decor.length < SETTINGS.maxDecor;
  for (const d of DECOR) {
    const locked = d.tier > tierNow, tile = el("div", "tile" + (locked ? " locked" : ""));
    const owned = st.decor.filter((x) => x.id === d.id).length;
    const note = locked ? `Needs the ${tiers[d.tier].name}` : owned ? `${owned} in your ${hname}` : d.toy ? "Tap it to play" : " ";
    tile.append(el("div", "tile-emoji", d.emoji), el("div", "tile-name", d.name), el("div", "tile-sub", note));
    if (locked) { const b = el("button", "buy", "Locked"); b.type = "button"; b.disabled = true; tile.append(b); }
    else tile.append(priceButton(d.price, `Buy ${d.name} for ${d.price} eggs`, roomLeft && game.eggs >= d.price, () => buyDecor(d.id)));
    marketGrid.append(tile);
  }
}
function buyDecor(id) {
  const d = DECOR_BY_ID[id], tierNow = F.tier;
  if (!d || d.tier > tierNow || game.eggs < d.price || F.decor.length >= SETTINGS.maxDecor) return;
  spend(d.price);
  const floorN = room.floorY / view.H;
  F.decor.push({ uid: nextId++, id, x: rand(0.34, 0.9), y: d.wall ? rand(0.3, floorN - 0.08) : rand(floorN + 0.1, 0.95), bounce: 0.5 });
  Sound.sparkle();
  toast(IS3D ? `${d.emoji} ${d.name} is in your ${houseName()}. Walk up to it to play with it or move it!` : scene === "coop" ? `${d.emoji} ${d.name} added. Drag it anywhere!` : `${d.emoji} ${d.name} is in your ${houseName()}. Go take a look!`, 2400);
  renderMarket();
  save();
}

// ---------- Yard toys: playgrounds, perches, scarecrows... ----------
// "perch" is how high a bird sits on it. "farms" limits where you can buy it.
const YARD_DECOR = [
  { id: "hay", name: "Fern Pile", price: 6, draw: "hay", w: 70, h: 34, perch: [30] },
  { id: "log", name: "Climbing Log", price: 5, draw: "log", w: 80, h: 22, perch: [18] },
  { id: "swing", name: "Dino Swing", price: 12, draw: "swing", w: 76, h: 82, perch: [34], toy: "swing" },
  { id: "gym", name: "Jungle Gym", price: 20, draw: "gym", w: 96, h: 84, perch: [22, 46, 70] },
  { id: "scarecrow", name: "Scare-Rex", price: 10, draw: "scarecrow", w: 64, h: 110, toy: "wiggle" },
  { id: "pinwheel", name: "Leaf Spinner", price: 6, draw: "pinwheel", w: 34, h: 70, toy: "spin" },
  { id: "birdbath", name: "Splash Stone", price: 14, draw: "birdbath", w: 52, h: 56, toy: "splash" },
  { id: "sandbox", name: "Dust Bath Box", price: 10, draw: "sandbox", w: 96, h: 22, dust: true },
  { id: "tractor", name: "Rock Car", price: 40, emoji: "🚗", w: 104, h: 90, perch: [58] },
  { id: "slide", name: "Long-Neck Slide", price: 18, emoji: "🦕", w: 84, h: 84, toy: "wiggle" },
  { id: "pumpkin", name: "Pumpkin", price: 4, emoji: "🎃", w: 44, h: 44 },
  { id: "sunflower", name: "Sunflowers", price: 5, emoji: "🌻", w: 52, h: 52 },
  { id: "toadstool", name: "Toadstool", price: 4, emoji: "🍄", w: 42, h: 42 },
  { id: "wheat", name: "Tall Grass", price: 5, emoji: "🌾", w: 52, h: 52, farms: ["backyard", "meadow"] },
  { id: "float", name: "Lily Pad", price: 10, emoji: "🪷", w: 52, h: 52, farms: ["pond", "lagoon"] },
  { id: "umbrella", name: "Leaf Umbrella", price: 12, emoji: "🌴", w: 84, h: 84, farms: ["pond", "lagoon"] },
  { id: "hibiscus", name: "Hibiscus", price: 6, emoji: "🌺", w: 42, h: 42, farms: ["lagoon"] },
  { id: "tiki", name: "Stone Face", price: 16, emoji: "🗿", w: 60, h: 64, farms: ["lagoon"] },
];
const YARD_BY_ID = Object.fromEntries(YARD_DECOR.map((d) => [d.id, d]));
const MAX_YARD_DECOR = 24;
INTERRUPTIBLE.add("perched");   // perched birds hop down for treats, bedtime, or laying
const PERCHERS = new Set();          // (dinosaurs are too heavy to hop up on things)
const yardPos = (d) => ({ x: d.x * view.W, y: view.horizon + d.g * (view.H - view.horizon) });
function renderYardShop() {
  marketNote.textContent = `Toys and treats for the ${FARMS[game.farm].name}! Dinosaurs love to play, and you can ${IS3D ? "move everything around" : "drag everything around"}.`;
  const roomLeft = F.yard.length < MAX_YARD_DECOR;
  for (const d of YARD_DECOR) {
    if (d.farms && !d.farms.includes(game.farm)) continue;
    const tile = el("div", "tile"), owned = F.yard.filter((x) => x.id === d.id).length;
    if (d.emoji) tile.append(el("div", "tile-emoji", d.emoji));
    else { const cv = el("canvas", "tile-toy"); drawToyIcon(cv, d); tile.append(cv); }
    tile.append(el("div", "tile-name", d.name), el("div", "tile-sub", owned ? `${owned} in the yard` : d.perch ? "Dinosaurs can climb on it" : d.toy ? "Tap it to play" : d.dust ? "For dust baths" : " "));
    tile.append(priceButton(d.price, `Buy ${d.name} for ${d.price} eggs`, roomLeft && game.eggs >= d.price, () => buyYardDecor(d.id)));
    marketGrid.append(tile);
  }
}
function drawToyIcon(cv, d) {
  const { g, dpr } = prepCanvas(cv, 64, 56);
  const s = Math.min(56 / (d.h + 14), 64 / (d.w + 10)) * dpr;
  g.setTransform(s, 0, 0, s, cv.width / 2, cv.height - 6 * dpr);
  drawToy(g, d, { uid: 1, kick: 0 });
}
function buyYardDecor(id) {
  const d = YARD_BY_ID[id];
  if (!d || game.eggs < d.price || F.yard.length >= MAX_YARD_DECOR) return;
  spend(d.price);
  const item = { uid: nextId++, id, x: rand(0.18, 0.82), g: rand(0.3, 0.85), kick: 0.5 };
  if (IS3D && window.BIRD3D.spotFor) Object.assign(item, window.BIRD3D.spotFor(item));      // in 3D: a nice clear spot
  F.yard.push(item);
  Sound.sparkle();
  hideSheet();
  if (scene === "yard") { const p = yardPos(item), sc = scaleAt(p.y); confetti(p.x, p.y, 40 * sc, 18, sc); }
  toast(`${d.emoji || "🎉"} ${d.name} is in the yard. ${IS3D ? "Walk up to it to play!" : "Drag it anywhere!"}`, 2600);
  save();
}
function swingAngle(item) { return Math.sin(clock * 1.6 + item.uid) * 0.12 + Math.sin(clock * 5) * (item.kick || 0) * 0.35; }
// Every toy is drawn standing on the ground at (0, 0)
function drawToy(g, d, item) {
  const kick = item.kick || 0;
  if (d.emoji) {
    const bounce = 1 + Math.sin(kick * 12) * kick * 0.12, s = emojiSprite(d.emoji, d.w * 2);
    g.save(); if (d.toy === "wiggle") g.rotate(Math.sin(clock * 20) * kick * 0.15);
    g.drawImage(s, -d.w * 0.6 * bounce, -d.h * 1.15 * bounce, d.w * 1.2 * bounce, d.w * 1.2 * bounce);
    g.restore();
    return;
  }
  const wood = "#9C6A3E", dark = "#6E4A2E";
  switch (d.draw) {
    case "hay":
      g.fillStyle = "#E3BE5C"; roundRect(g, -35, -32, 70, 32, 6); g.fill();
      g.strokeStyle = "#C79A3A"; g.lineWidth = 2;
      for (let x = -28; x < 34; x += 8) { g.beginPath(); g.moveTo(x, -30); g.lineTo(x + 3, -2); g.stroke(); }
      g.strokeStyle = "#8E5A2E"; g.lineWidth = 3; g.beginPath(); g.moveTo(-35, -20); g.lineTo(35, -20); g.moveTo(-35, -10); g.lineTo(35, -10); g.stroke();
      break;
    case "log":
      g.fillStyle = "#8A5A34"; roundRect(g, -40, -20, 80, 20, 10); g.fill();
      g.fillStyle = "#C9A06A"; ellipse(g, 36, -10, 6, 10); g.fill();
      g.strokeStyle = "#A07040"; g.lineWidth = 1.5; circle(g, 36, -10, 5); g.stroke();
      g.strokeStyle = "rgba(60,35,15,.4)"; g.beginPath(); g.moveTo(-30, -14); g.lineTo(20, -14); g.moveTo(-24, -7); g.lineTo(26, -7); g.stroke();
      break;
    case "swing": {
      g.strokeStyle = wood; g.lineWidth = 6; g.lineCap = "round";
      g.beginPath(); g.moveTo(-36, 0); g.lineTo(-28, -80); g.moveTo(36, 0); g.lineTo(28, -80); g.stroke();
      g.lineWidth = 7; g.strokeStyle = dark; g.beginPath(); g.moveTo(-32, -80); g.lineTo(32, -80); g.stroke();
      const a = swingAngle(item);
      g.save(); g.translate(0, -80); g.rotate(a);
      g.strokeStyle = "#D8C8A8"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-14, 46); g.moveTo(14, 0); g.lineTo(14, 46); g.stroke();
      g.fillStyle = "#C8453A"; roundRect(g, -18, 44, 36, 6, 3); g.fill();
      g.restore();
      break;
    }
    case "gym":
      g.strokeStyle = wood; g.lineWidth = 5; g.lineCap = "round";
      g.beginPath(); g.moveTo(-46, 0); g.lineTo(-12, -80); g.moveTo(46, 0); g.lineTo(12, -80); g.stroke();
      g.strokeStyle = "#E3A83A"; g.lineWidth = 5;
      for (const [y, w] of [[-22, 38], [-46, 28], [-70, 17]]) { g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke(); }
      g.fillStyle = "#C8453A"; g.beginPath(); g.moveTo(-10, -80); g.lineTo(0, -92); g.lineTo(10, -80); g.closePath(); g.fill();
      break;
    case "scarecrow": {
      g.save(); g.rotate(Math.sin(clock * 22) * kick * 0.12 + Math.sin(clock * 0.9 + item.uid) * 0.02);
      g.strokeStyle = dark; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -96); g.stroke();
      g.lineWidth = 3.5; g.beginPath(); g.moveTo(-30, -70); g.lineTo(30, -70); g.stroke();
      g.fillStyle = "#4A7AC8"; roundRect(g, -16, -76, 32, 38, 6); g.fill();                     // shirt
      g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 1.2;
      for (let x = -12; x < 16; x += 6) { g.beginPath(); g.moveTo(x, -76); g.lineTo(x, -38); g.stroke(); }
      g.fillStyle = "#E7C45A";                                                                     // straw hands & feet
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 28, -72); g.lineTo(s * 38, -76); g.lineTo(s * 36, -66); g.closePath(); g.fill(); }
      g.fillStyle = "#D9B889"; circle(g, 0, -86, 11); g.fill();                                  // burlap head
      g.fillStyle = "#3A2A1E"; circle(g, -4, -88, 1.6); g.fill(); circle(g, 4, -88, 1.6); g.fill();
      g.strokeStyle = "#3A2A1E"; g.lineWidth = 1.2; g.beginPath(); g.arc(0, -84, 4, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      g.fillStyle = "#6E4A2E"; roundRect(g, -16, -98, 32, 5, 2); g.fill(); roundRect(g, -9, -108, 18, 11, 3); g.fill();   // hat
      g.restore();
      break;
    }
    case "pinwheel": {
      g.strokeStyle = "#8E8E96"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -56); g.stroke();
      item.spin = (item.spin || 0) + 0.02 + kick * 0.4;
      g.save(); g.translate(0, -58); g.rotate(item.spin);
      ["#F25A5A", "#F2C14E", "#4AA8E0", "#6CC56A"].forEach((col, i) => {
        g.save(); g.rotate(i * Math.PI / 2); g.fillStyle = col;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -14); g.lineTo(10, -4); g.closePath(); g.fill(); g.restore();
      });
      g.fillStyle = "#FFFFFF"; circle(g, 0, 0, 2.5); g.fill();
      g.restore();
      break;
    }
    case "birdbath":
      g.fillStyle = "#B8B4AA"; roundRect(g, -8, -44, 16, 44, 4); g.fill(); roundRect(g, -16, -6, 32, 6, 3); g.fill();
      g.fillStyle = "#C9C5BA"; ellipse(g, 0, -46, 26, 8); g.fill();
      g.fillStyle = "#7CC7E6"; ellipse(g, 0, -48, 21, 5); g.fill();
      g.fillStyle = "rgba(255,255,255,.6)"; ellipse(g, -6, -49, 6, 1.6); g.fill();
      break;
    case "sandbox":
      g.fillStyle = "#8A5A34"; roundRect(g, -48, -18, 96, 18, 4); g.fill();
      g.fillStyle = "#E8D2A0"; roundRect(g, -43, -16, 86, 12, 3); g.fill();
      g.fillStyle = "rgba(160,120,70,.35)"; for (let i = 0; i < 12; i++) { circle(g, -38 + i * 7, -10 + (i % 3) * 2, 1.2); g.fill(); }
      break;
  }
}
function yardDecorHit(p) {
  for (const item of [...F.yard].sort((a, b) => b.g - a.g)) {
    const d = YARD_BY_ID[item.id], q = yardPos(item), sc = scaleAt(q.y);
    if (Math.abs(p.x - q.x) < (d.w * 0.5 + 6) * sc && p.y < q.y + 10 * sc && p.y > q.y - (d.h + 8) * sc) return item;
  }
  return null;
}
function dragYardDecor(item, p) {
  item.x = clamp(p.x / view.W, 0.05, 0.95);
  item.g = clamp((p.y - view.horizon) / (view.H - view.horizon), 0.12, 0.97);
  for (const c of F.birds) if (c.perch && c.perch.uid === item.uid) { c.perch = null; c.state = "idle"; c.t = 0.5; }
}
function tapYardDecor(item) {
  choreTick("toy");
  const d = YARD_BY_ID[item.id], q = yardPos(item), sc = scaleAt(q.y);
  item.kick = 1;
  if (d.toy === "splash") { Sound.splash(panX(q.x)); for (let i = 0; i < 8; i++) emit("drop", q.x, q.y, 48 * sc, { vz: rand(60, 120) * sc, vx: rand(-40, 40) * sc, life: 0.8, size: sc }); }
  else if (d.toy === "spin") Sound.whoosh();
  else if (d.toy === "swing") Sound.tone({ type: "triangle", f0: 300, f1: 240, dur: 0.3, gain: 0.05 });
  else if (d.toy === "wiggle") Sound.noise({ dur: 0.3, gain: 0.08, type: "bandpass", f: 1800, q: 0.8 });
  else { Sound.tick(); sparkles(q.x, q.y, d.h * sc * 0.6, 5, sc); }
}
function updateYardDecor(dt) {
  for (const item of F.yard) if (item.kick > 0) item.kick = Math.max(0, item.kick - dt * 0.8);
}
// Birds hop up onto perches now and then
function freePerch(c) {
  if (!PERCHERS.has(kindOf(c)) || !F.yard.length) return null;
  const spots = [];
  for (const item of F.yard) {
    const d = YARD_BY_ID[item.id];
    if (!d.perch) continue;
    d.perch.forEach((h, level) => { if (!F.birds.some((o) => o.perch && o.perch.uid === item.uid && o.perch.level === level)) spots.push({ item, level, h }); });
  }
  return spots.length ? pick(spots) : null;
}
function goPerch(c, spot) {
  const q = yardPos(spot.item), sc = scaleAt(q.y);
  c.goal = "perch"; c.perchTo = spot;
  walkTo(c, q.x + rand(-10, 10) * sc, q.y + 6, speedOf(c), false);
}
function landOnPerch(c) {
  const spot = c.perchTo;
  c.perchTo = null;
  if (!spot || !F.yard.includes(spot.item)) { think(c); return; }
  const q = yardPos(spot.item), sc = scaleAt(q.y), d = YARD_BY_ID[spot.item.id];
  const spread = spot.level === 0 && d.draw === "gym" ? 26 : d.draw === "gym" ? 14 - spot.level * 4 : d.w * 0.25;
  c.perch = { uid: spot.item.uid, level: spot.level, h: spot.h, ox: rand(-spread, spread) };
  c.state = "perched"; c.t = rand(5, 10); c.goal = null;
  c.x = q.x + c.perch.ox * sc; c.y = q.y + 2; c.z = spot.h * sc; c.vz = 0; c.flapT = 0.5;
}
function updatePerched(c, dt) {
  const item = F.yard.find((it) => it.uid === (c.perch && c.perch.uid));
  if (!item) { c.perch = null; c.state = "idle"; c.t = 0.5; return; }
  const q = yardPos(item), sc = scaleAt(q.y), d = YARD_BY_ID[item.id];
  c.z = c.perch.h * sc; c.x = q.x + c.perch.ox * sc; c.y = q.y + 2;
  if (d.draw === "swing") { const a = swingAngle(item); c.x = q.x + Math.sin(a) * 46 * sc; c.z = (80 - Math.cos(a) * 46) * sc; }
  c.t -= dt;
  if (c.t <= 0 || isBedtime()) { c.perch = null; c.state = "idle"; c.t = rand(0.4, 1); c.vz = 90 * sc; c.flapT = 0.5; }
}
function yardDust() {
  const boxes = F.yard.filter((it) => YARD_BY_ID[it.id].dust);
  return boxes.length ? yardPos(pick(boxes)) : null;
}

// ---------- Themed insides for every house ----------
function roomTier() { return game.farm === "backyard" ? farms.backyard.tier : 2; }


/* ================================================================
   27. FARM LIFE: broody hens, family trees, chores, molting, the fox
   ================================================================ */

// ---------- Broody hens ----------
// Sometimes a hen decides to hatch eggs herself! She sits on the eggs
// in her nest box and won't get up (farmers call that "going broody").
// Some breeds do it a lot (Silkies are famous for it), some almost never.
const BROODINESS = {};

const broodyOf = (c) => (c.breed in BROODINESS ? BROODINESS[c.breed] : 1);
function maybeGoBroody(c) {
  F.broody = F.broody || [];
  if (c.broody || F.broody.length >= 2 || isBedtime() || c.nestBox < 0) return;
  const eggs = F.nestEggs.filter((e) => e.box === c.nestBox && !e.golden);
  if (eggs.length < 2 || Math.random() > 0.1 * broodyOf(c)) return;
  startBroody(F, game.farm, c, c.nestBox);
}
function startBroody(st, farmId, hen, box) {
  const eggs = st.nestEggs.filter((e) => e.box === box && !e.golden);
  if (!eggs.length) return;
  st.nestEggs = st.nestEggs.filter((e) => !eggs.includes(e));
  const recFor = (e) => { const m = st.birds.find((b) => b.id === e.mom); return m ? parentRec(m) : { breed: e.breed, sex: "hen", name: "", id: -1, geno: null }; };
  const dadFor = (e) => {       // each egg's dad is a boy of the same kind (if there is one!)
    const kind = kindOfBreed(e.breed), dads = st.birds.filter((b) => isRooster(b) && b.growth >= 1 && canMate(kind, kindOf(b)) === "yes");
    return dads.length ? parentRec(pick(dads)) : null;
  };
  st.broody = st.broody || [];
  st.broody.push({ hen: hen.id, box, startedAt: Date.now(), eggs: eggs.map((e) => ({ breed: e.breed, egg: e.egg, mom: recFor(e), dad: dadFor(e), fertile: Math.random() < 0.9 })) });
  hen.broody = true;
  if (farmId === game.farm) { hen.loc = "nest"; hen.nestBox = box; hen.state = "broody"; hen.sit = 1; }
  game.stats.broody = (game.stats.broody || 0) + 1;
  if (started && farmId === game.farm) toast(`🦕 ${hen.name} is sitting on ${eggs.length} eggs to hatch them all by herself.${broodyOf(hen) >= 2 ? ` ${BREEDS[hen.breed].name}s love to go broody!` : ""}`, 4200);
  save();
}
const broodyTime = (r) => Math.max(...r.eggs.map((e) => incubateSeconds(e.breed)));
function broodyLeft(r) { return Math.max(0, broodyTime(r) - (Date.now() - r.startedAt) / 1000); }
function updateBroody() {
  for (const id of FARM_ORDER) {
    const st = farms[id];
    if (!st.broody || !st.broody.length) continue;
    for (const r of [...st.broody]) {
      const hen = st.birds.find((b) => b.id === r.hen);
      if (!hen) { endBroody(st, id, r, null); continue; }   // she found a new home
      if (broodyLeft(r) <= 0) hatchBroody(st, id, r, hen);
    }
  }
}
function hatchBroody(st, id, r, hen) {
  const P = placesFor(id), sc = scaleAt(P.coop.y), geo = houseGeo(id);
  const foot = { x: P.coop.x + geo.doorX * sc, y: P.coop.y + (geo.rampLen + 4) * sc };
  let n = 0, special = null;
  for (const e of r.eggs) {
    if (!e.fertile || !e.dad || birdCount(id) >= capacityOf(id)) continue;
    const { c, msg } = makeChick(kindOfBreed(e.breed), e.mom, e.dad, { x: clampX(foot.x + rand(-40, 40) * sc), y: clampY(foot.y + rand(14, 50) * sc) });
    c.momId = hen.id;                                      // she's their mama now, even if another hen laid the egg!
    c.loc = isBedtime() ? "coop" : "yard";
    c.needsSpot = id !== game.farm;
    st.birds.push(c);
    n++;
    if (/🎉|🧪/.test(msg)) special = msg;
  }
  endBroody(st, id, r, hen);
  if (n) game.stats.broodyHatch = (game.stats.broodyHatch || 0) + 1;
  if (id === game.farm && started) {
    toast(n ? `🐣 ${hen.name} hatched ${n} ${n === 1 ? "baby" : "babies"} all by herself! Look how they follow her around.${special ? " " + special : ""}`
      : `${hen.name}'s eggs didn't hatch. Eggs need a ${KINDS[kindOf(hen)].male} dad to grow into babies!`, 4600);
    if (n) Sound.fanfare();
  }
  save();
}
function endBroody(st, id, r, hen) {
  st.broody = st.broody.filter((x) => x !== r);
  if (!hen) return;
  hen.broody = false;
  if (id === game.farm && hen.loc === "nest") { if (isBedtime()) goRoost(hen); else exitCoop(hen); }
}
function broodyFor(c) { return (F.broody || []).find((r) => r.hen === c.id); }

// ---------- Family trees for every bird (a pedigree) ----------
const pedSnap = (r) => (r ? { n: r.name || "?", b: recName(r), s: r.sex, c: r.col || null, id: r.id } : null);
function pedOf(mom, dad) {
  if (!mom && !dad) return null;
  const withParents = (r) => {
    const s = pedSnap(r);
    if (s && r.ped) s.ped = { mom: r.ped.mom ? pedStrip(r.ped.mom) : null, dad: r.ped.dad ? pedStrip(r.ped.dad) : null };
    return s;
  };
  return { mom: withParents(mom), dad: withParents(dad) };
}
const pedStrip = (x) => ({ n: x.n, b: x.b, s: x.s, c: x.c, id: x.id });
function cleanPed(p, depth = 0) {
  if (!p || typeof p !== "object" || depth > 1) return null;
  const one = (x) => (x && typeof x === "object" ? {
    n: String(x.n || "?").slice(0, 16), b: String(x.b || "").slice(0, 60), s: x.s === "rooster" ? "rooster" : "hen",
    c: typeof x.c === "string" && HEX6.test(x.c) ? x.c : null, id: num(x.id, -1), ped: depth < 1 ? cleanPed(x.ped, depth + 1) : null,
  } : null);
  return { mom: one(p.mom), dad: one(p.dad) };
}
const pedBtn = $("pedBtn"), pedView = $("pedView");
pedBtn.addEventListener("click", () => { pedView.hidden = !pedView.hidden; pedBtn.classList.toggle("on", !pedView.hidden); if (!pedView.hidden) renderPed(); Sound.tick(); });
function renderPed() {
  const c = cardBird;
  pedView.textContent = "";
  if (!c) return;
  const box = (x, role) => {
    const d = el("div", "ped-box" + (x ? "" : " unknown"));
    if (x) {
      const dot = el("i", "ped-dot");
      if (x.c) dot.style.background = x.c;
      d.append(el("span", "ped-role", role), dot, el("b", null, x.n), el("small", null, x.b));
    } else d.append(el("span", "ped-role", role), el("small", null, "Unknown"));
    return d;
  };
  if (!c.ped) {
    pedView.append(el("p", "ped-note", c.cross || BREEDS[c.breed].shop ? `${c.name} came from far away, so we don't know ${c.sex === "rooster" ? "his" : "her"} parents. Hatch babies to start a family tree!` : `${c.name}'s family tree starts here!`));
    return;
  }
  const m = c.ped.mom, d = c.ped.dad;
  const grand = el("div", "ped-row");
  grand.append(box(m && m.ped && m.ped.mom, "Grandma"), box(m && m.ped && m.ped.dad, "Grandpa"), box(d && d.ped && d.ped.mom, "Grandma"), box(d && d.ped && d.ped.dad, "Grandpa"));
  const parents = el("div", "ped-row two");
  parents.append(box(m, "Mom"), box(d, "Dad"));
  const me = el("div", "ped-row one");
  me.append(box({ n: c.name, b: lookOf(c).name, c: lookOf(c).body }, "This dinosaur"));
  pedView.append(grand, el("div", "ped-lines", "↓"), parents, el("div", "ped-lines", "↓"), me);
}

// ---------- Daily chores ----------
const CHORES = [
  { id: "collect", text: (n) => `Collect ${n} eggs`, goals: [5, 10, 15] },
  { id: "feed", text: () => "Fill a feeder", goals: [1] },
  { id: "water", text: () => "Fill a waterer", goals: [1] },
  { id: "pet", text: (n) => `Pet ${n} birds`, goals: [3, 5] },
  { id: "treat", text: (n) => `Toss treats ${n} times`, goals: [2, 3] },
  { id: "set", text: () => "Set an egg in the warm nest", goals: [1] },
  { id: "candle", text: () => "Candle an egg", goals: [1] },
  { id: "hatch", text: () => "Hatch a baby", goals: [1] },
  { id: "door", text: () => "Close the door at night", goals: [1] },
  { id: "visit", text: () => "Visit another valley", goals: [1], need: () => FARM_ORDER.filter((id) => farms[id].unlocked).length > 1 },
  { id: "dress", text: () => "Dress up a dinosaur", goals: [1] },
  { id: "fair", text: () => "Show a dinosaur at the Dino Show", goals: [1] },
  { id: "toy", text: () => "Play with a yard toy", goals: [1], need: () => FARM_ORDER.some((id) => farms[id].yard.length) },
];
const choreBtn = $("choreBtn"), choreBadge = $("choreBadge"), choreSheet = $("chores"), choreList = $("choreList");
function ensureChores() {
  const old = game.chores;
  if (old && old.day === game.day) return;
  const streak = old && old.paid && old.day === game.day - 1 ? old.streak : 0;
  const pool = CHORES.filter((ch) => !ch.need || ch.need());
  const list = [];
  while (list.length < 3 && pool.length) { const ch = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; list.push({ id: ch.id, goal: pick(ch.goals), n: 0 }); }
  game.chores = { day: game.day, list, paid: false, streak };
}
function choreTick(id, amount = 1) {
  if (!game.chores) return;
  ensureChores();
  const ch = game.chores.list.find((x) => x.id === id && x.n < x.goal);
  if (!ch) return;
  ch.n = Math.min(ch.goal, ch.n + amount);
  if (ch.n >= ch.goal) {
    Sound.sparkle();
    if (game.chores.list.every((x) => x.n >= x.goal) && !game.chores.paid) {
      const G = game.chores, reward = 5 + Math.min(10, G.streak * 2);
      G.paid = true; G.streak++;
      game.stats.choreDays = (game.stats.choreDays || 0) + 1;
      game.eggs += reward; updateHud(); bumpBasket();
      toast(`🎉 All of today's chores are done! +${reward} eggs${G.streak > 1 ? ` (${G.streak} days in a row!)` : ""}`, 3600);
      Sound.fanfare();
    } else toast(`✅ Chore done: ${CHORES.find((x) => x.id === id).text(ch.goal)}`, 2200);
  }
  updateChoreBtn();
  if (openSheet === choreSheet) renderChores();
}
function updateChoreBtn() {
  if (!game.chores) return;
  const L = game.chores.list, done = L.filter((x) => x.n >= x.goal).length;
  choreBadge.textContent = `${done}/${L.length}`;
  choreBtn.classList.toggle("all-done", done === L.length);
}
function renderChores() {
  ensureChores();
  const G = game.chores;
  choreList.textContent = "";
  for (const x of G.list) {
    const ch = CHORES.find((c) => c.id === x.id), done = x.n >= x.goal;
    const row = el("div", "chore" + (done ? " done" : ""));
    row.append(el("span", "chore-check", done ? "✅" : "⬜"), el("span", "chore-text", ch.text(x.goal)));
    if (x.goal > 1) row.append(el("span", "chore-n", `${x.n}/${x.goal}`));
    choreList.append(row);
  }
  choreList.append(el("p", "sheet-note", G.paid ? `All done for today! 🌟 Come back tomorrow for new chores.${G.streak > 1 ? ` You're on a ${G.streak}-day streak!` : ""}`
    : `Finish all three for a reward of ${5 + Math.min(10, G.streak * 2)} eggs. Do chores every day for a bigger reward!`));
}
choreBtn.addEventListener("click", () => { Sound.unlock(); if (!started) begin(); renderChores(); showSheet(choreSheet); Sound.tick(); });

// ---------- Molting ----------
// In the fall, birds lose their old feathers and grow shiny new ones.
// Growing feathers takes a lot of energy, so molting birds stop laying for a while.
function dailyTick() {
  ensureChores();
  updateChoreBtn();
  const fall = SEASONS[seasonIndex()].id === "fall", year = Math.floor((game.day - 1) / (DAYS_PER_SEASON * 4));
  let began = 0;
  for (const id of FARM_ORDER) for (const c of farms[id].birds) {
    if (c.molt && game.day > c.molt) { c.molt = 0; if (id === game.farm && c.loc === "yard") { const sc = scaleAt(c.y); sparkles(c.x, c.y, headH(c) * sc, 6, sc); } }
    if (fall && !c.molt && c.moltYear !== year && c.growth >= 1 && Math.random() < 0.45) { c.molt = game.day + randInt(1, 2); c.moltYear = year; began++; }
  }
  if (began && started) setTimeout(() => toast("🍂 Shedding time! Some dinosaurs are getting shiny new skin, so they're taking a break from laying.", 4200), 3400);
}
function drawMolt(g, B, rx, ry, by, seed) {    // scruffy: little bare patches and pin feathers
  const R = seeded(seed * 29 + 5);
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (1.1 + R() * 0.9), x = -2 + Math.cos(a) * rx * 0.85, y = by + Math.sin(a) * ry * 0.85;
    g.fillStyle = "rgba(242,196,180,.8)"; ellipse(g, x, y, 3, 2); g.fill();
    g.strokeStyle = rgba(B.light, 0.9); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); g.stroke();
  }
}

// ---------- The sneaky dinosaur ----------
// On some nights an Oviraptor sneaks over to look at the eggs. Long ago,
// people thought Oviraptors STOLE eggs (the name means "egg snatcher").
// Then they found one sitting on her own nest. She was just a good mom!
// So ours never takes an egg. If the door is open, she leaves you one.
let fox = null;
Object.assign(Sound, { yip(pan = 0) { [0, 0.2].forEach((t) => this.tone({ type: "sawtooth", t, f0: 900, f1: 1400, dur: 0.1, gain: 0.07, filter: "bandpass", ff: 1600, q: 3, pan })); } });
function updateFox(dt) {
  if (fox) { stepFox(dt); return; }
  if (game.farm !== "backyard" || scene !== "yard" || !started || trans.on) return;
  if (game.time < 0.76 || game.time > 0.97 || game.foxDay === game.day) return;
  if (Math.random() > dt / 25) return;
  game.foxDay = game.day;
  const f = rampFoot(), left = Math.random() < 0.5;
  fox = { x: left ? -EDGE_OUT - 10 : view.W + EDGE_OUT + 10, y: f.y + 10, dir: left ? 1 : -1, state: "in", t: 0, egg: null, tx: f.x + (left ? -30 : 30) * scaleAt(f.y), ty: f.y + 8, walk: 0 };
  Sound.yip(left ? -0.8 : 0.8);
}
function stepFox(dt) {
  const f = fox, sc = scaleAt(f.y);
  f.t += dt;
  const go = (x, y, speed) => {
    const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy);
    if (d < 4) return true;
    const st = Math.min(d, speed * dt);
    f.x += (dx / d) * st; f.y += (dy / d) * st; f.dir = dx >= 0 ? 1 : -1; f.walk += st * 0.12;
    return false;
  };
  if (f.state === "in") { if (go(f.tx, f.ty, 110 * sc)) { f.state = F.doorClosed ? "sniff" : "sneak"; f.t = 0; } }
  else if (f.state === "sniff") {
    if (f.t > 2.4) {
      f.state = "out"; f.t = 0; f.ex = f.x < view.W / 2 ? -EDGE_OUT - 40 : view.W + EDGE_OUT + 40;
      game.stats.foxFoiled = (game.stats.foxFoiled || 0) + 1;
      toast("🦖 Sniff, sniff! A sneaky dinosaur came to peek at the eggs. Hee hee!", 3800);
    }
  } else if (f.state === "sneak") {
    f.hidden = f.t > 0.5 && f.t < 2.6;
    if (f.t >= 2.6) {
      f.state = "out"; f.t = 0; f.ex = f.x < view.W / 2 ? -EDGE_OUT - 40 : view.W + EDGE_OUT + 40; game.eggs++; updateHud();
      game.stats.foxFoiled = (game.stats.foxFoiled || 0) + 1; Sound.chirp(panX(f.x), 0.8, 1.3);
      toast("🦖 A sneaky dinosaur tiptoed in... and left you an EGG! 🥚", 4200);
      save();
    }
  } else if (f.state === "out") { if (go(f.ex, f.y + 20, 190 * sc)) fox = null; }
}

// ---------- The County Fair ----------
// Show your birds! The judge scores how well a bird matches its breed's
// standard, how healthy it is, and how friendly it is.
const RIBBONS = [
  { name: "Blue ribbon", emoji: "🥇", color: "#2F6FD8", prize: 20 },
  { name: "Red ribbon", emoji: "🥈", color: "#D8403A", prize: 10 },
  { name: "White ribbon", emoji: "🥉", color: "#9A9A9A", prize: 5 },
  { name: "Pink ribbon", emoji: "🎀", color: "#F29AB8", prize: 2 },
];
const fairSheet = $("fair"), fairBody = $("fairBody");
let fairShow = null, fairTimer = 0;
function openFair() { fairShow = null; clearTimeout(fairTimer); renderFair(); showSheet(fairSheet); Sound.tick(); }
function portraitCopy(c) {
  return Object.assign({}, c, { state: "idle", sit: 0, sleep: 0, moving: false, headDown: 0, headUp: 0, z: 0, dir: 1, fan: 0, portrait: true, wet: 0, alpha: 1, popIn: 0, tip: 0, preen: 0, oneLeg: 0 });
}
function renderFair() {
  fairBody.textContent = "";
  if (fairShow) { renderJudging(); return; }
  const R = game.ribbons || [], wall = el("div", "ribbon-wall");
  RIBBONS.forEach((r, i) => wall.append(el("span", "ribbon-count", `${r.emoji} ${R.filter((x) => x.p === i + 1).length}`)));
  wall.append(el("span", "ribbon-count", `🏆 ${R.filter((x) => x.best).length}`));
  fairBody.append(el("p", "sheet-note", "Pick a dinosaur to show! Everybody claps for happy, friendly dinosaurs! Each one can be in the show once a day."), wall);
  for (const id of FARM_ORDER) {
    const list = farms[id].birds.filter((c) => c.growth >= 1 && !c.leaving && !KINDS[kindOf(c)].sterile);
    if (!list.length) continue;
    fairBody.append(el("div", "grid-head", `${FARMS[id].emoji} ${FARMS[id].name}`));
    const grid = el("div", "fair-grid");
    for (const c of list) {
      const shown = c.shownDay === game.day, b = el("button", "tile mini fair-bird" + (shown ? " locked" : ""));
      b.type = "button";
      const cv = el("canvas", "portrait-mini");
      drawPortrait(cv, portraitCopy(c), 96, 76);
      b.append(cv, el("span", "tile-name", c.name), el("span", "tile-sub", shown ? "Shown today ✓" : BREEDS[c.breed].cross ? "Mixed class" : lookOf(c).name));
      b.disabled = shown;
      b.addEventListener("click", () => { fairShow = Object.assign({ c, step: 0 }, judge(c)); Sound.tick(); renderFair(); fairTimer = setTimeout(stepJudging, 1100); });
      grid.append(b);
    }
    fairBody.append(grid);
  }
}
// Do these two sets of genes LOOK the same for one trait?
function sameTrait(kind, L, A, S) {
  if (L.type === "inc") return gCount(kind, A, L.id) === gCount(kind, S, L.id);
  if (L.type === "blend") return [...A[L.id]].sort().join() === [...S[L.id]].sort().join();
  return gDom(kind, A, L.id) === gDom(kind, S, L.id);
}
function judge(c) {
  const kind = kindOf(c), B = BREEDS[c.breed], pure = !B.cross, notes = [];
  let standard;
  if (pure) {
    const S = stdGeno(c.breed, c.sex), G = genoOf(c);
    let pen = 0;
    for (const L of lociOf(kind)) {
      if (L.type === "num") {
        const d = gNum(G, L.id) - gNum(S, L.id), r = Math.abs(d) / (TOLERANCE[L.id] || 0.2);
        pen += Math.min(1, r) * 5;
        if (r > 0.45 && L.id === "size") notes.push(d < 0 ? `A little small for a ${B.name}.` : `A bit big for a ${B.name}.`);
        if (r > 0.45 && L.id === "combSize") notes.push(d < 0 ? "The comb could be a little bigger." : "What a big comb!");
      } else if (!sameTrait(kind, L, G, S)) { pen += 12; notes.push(`Not quite the ${B.name} look: the ${L.name.toLowerCase()} is different.`); }
    }
    standard = Math.max(8, 40 - pen);
    if (pen < 3) notes.unshift(`A picture-perfect ${B.name}!`);
  } else {
    standard = c.cross && NAMED_CROSSES.some((x) => x.name === c.cross) ? 32 : 26;
    notes.push("In the mixed class, the judge mostly looks at health and friendliness.");
  }
  const health = Math.round(mood(c) * 30), friendly = Math.round(clamp(c.x3 ? c.joy * 0.5 + (c.x3.trust || 0) * 0.55 : c.joy) * 30);
  notes.push(health >= 26 ? "Bright eyes and a shiny nose!" : c.food < 0.45 || c.water < 0.45 ? "Looks a little hungry and thirsty. Keep the feeder and waterer full!" : "Could be a little healthier. Food, water and treats help!");
  notes.push(friendly >= 24 ? "So friendly! It sat right in the judge's hands." : "A bit shy. Pet it more at home to make it friendlier!");
  const score = Math.round(standard + health + friendly);
  const who = ["Nana Yumma's", "Grandpa Ugg's", "Roka's", "Zuzu's", "Bam's", "Captain Shelly's", "Uncle Grok's", "Auntie Oona's"];
  for (let i = who.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [who[i], who[j]] = [who[j], who[i]]; }
  const pool = Object.keys(BREEDS).filter((k) => kindOfBreed(k) === kind && !BREEDS[k].cross);
  const table = who.slice(0, 5).map((w) => ({ who: w, breed: BREEDS[pick(pool)].name, score: Math.round(rand(56, 93)) }));
  table.push({ who: "Your", breed: lookOf(c).name, name: c.name, score, you: true });
  table.sort((a, b) => b.score - a.score);
  return { standard: Math.round(standard), health, friendly, score, notes: notes.slice(0, 3), table, place: table.findIndex((x) => x.you) + 1 };
}
function stepJudging() {
  if (!fairShow || openSheet !== fairSheet) return;
  fairShow.step++;
  Sound.tick();
  if (fairShow.step === 4) awardRibbon();
  renderFair();
  if (fairShow.step < 4) fairTimer = setTimeout(stepJudging, 900);
}
function renderJudging() {
  const f = fairShow, c = f.c;
  const card = el("div", "judge-card"), cv = el("canvas", "shop-pic");
  drawPortrait(cv, portraitCopy(c), 150, 120);
  const info = el("div", "tree-info");
  info.append(el("h3", null, c.name), el("p", "tree-origin", BREEDS[c.breed].cross ? `${lookOf(c).name} · Mixed class` : `${lookOf(c).name} class`));
  const bars = [["Looks great", f.standard, 40], ["Health", f.health, 30], ["Friendliness", f.friendly, 30]];
  if (f.step === 0) info.append(el("p", "judge-wait", "🔍 The judge is looking very closely..."));
  bars.forEach(([name, v, max], i) => {
    if (f.step < i + 1) return;
    const row = el("div", "odds-row judge-row"), bar = el("span", "odds-bar"), fill = el("i");
    fill.style.width = `${(v / max) * 100}%`; bar.append(fill);
    row.append(el("span", "odds-label", name), bar, el("span", "odds-pct", `${v}/${max}`));
    info.append(row);
  });
  card.append(cv, info);
  fairBody.append(card);
  if (f.step >= 4) {
    const r = RIBBONS[f.place - 1], best = f.place === 1 && f.score >= 95;
    const res = el("div", "judge-result");
    res.append(el("div", "judge-ribbon", best ? "🏆" : r ? r.emoji : "👏"),
      el("h3", null, best ? "Best in Show!" : r ? `${r.name}! (${ordinal(f.place)} place)` : `${ordinal(f.place)} place. Nice try!`),
      el("p", "judge-score", `Score: ${f.score} out of 100${r ? ` · Prize: ${r.prize + (best ? 20 : 0)} eggs` : ""}`));
    for (const n of f.notes) res.append(el("p", "judge-note", `“${n}”`));
    const tbl = el("div", "judge-table");
    f.table.forEach((x, i) => tbl.append(el("div", "judge-line" + (x.you ? " you" : ""), `${ordinal(i + 1)} · ${x.you ? `Your ${x.name}` : `${x.who} ${x.breed}`} · ${x.score}`)));
    const again = el("button", "slot-btn", "Show another dinosaur");
    again.type = "button";
    again.addEventListener("click", () => { fairShow = null; renderFair(); });
    res.append(tbl, again);
    fairBody.append(res);
  }
}
const ordinal = (n) => n + (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th");
function awardRibbon() {
  const f = fairShow, c = f.c, r = RIBBONS[f.place - 1], best = f.place === 1 && f.score >= 95;
  c.shownDay = game.day;
  choreTick("fair");
  if (r) {
    game.ribbons = (game.ribbons || []).concat([{ p: f.place, n: c.name, b: lookOf(c).name, d: game.day, best }]).slice(-200);
    c.ribbons = (c.ribbons || 0) + 1;
    game.eggs += r.prize + (best ? 20 : 0); updateHud(); bumpBasket();
    if (f.place === 1) Sound.fanfare(); else Sound.sparkle();
  }
  save();
}

// ---------- Bigger houses for every farm ----------
function houseTiers(id) {
  return {
    backyard: COOP_TIERS,
    pond: [null, { name: "Swamp Hut", price: 0, capacity: 24, nestBoxes: 5, troughSize: 3 }, { name: "Swamp Stone Hut", price: 70, capacity: 40, nestBoxes: 6, troughSize: 5 }, { name: "Swamp Cave", price: 180, capacity: 60, nestBoxes: 8, troughSize: 8 }],
    meadow: [null, { name: "Meadow Hut", price: 0, capacity: 30, nestBoxes: 6, troughSize: 4 }, { name: "Meadow Stone Hut", price: 100, capacity: 50, nestBoxes: 7, troughSize: 6 }, { name: "Meadow Cave", price: 240, capacity: 80, nestBoxes: 8, troughSize: 9 }],
    lagoon: [null, { name: "Beach Hut", price: 0, capacity: 16, nestBoxes: 4, troughSize: 3 }, { name: "Beach Stone Hut", price: 150, capacity: 28, nestBoxes: 5, troughSize: 5 }, { name: "Beach Cave", price: 350, capacity: 40, nestBoxes: 6, troughSize: 7 }],
  }[id];
}
function tierInfo(id) { return houseTiers(id)[farms[id].tier || 1]; }
function houseScale(tier) { return [1, 1, 1.22, 1.42][tier] || 1; }
function scaledGeo(id, tier) {
  const cache = scaledGeo.cache || (scaledGeo.cache = {}), key = id + tier;
  if (cache[key]) return cache[key];
  const g0 = HOUSE_GEO[id], k = houseScale(tier);
  return (cache[key] = { halfW: g0.halfW * k, floorH: g0.floorH * k, doorX: g0.doorX * k, rampLen: g0.rampLen * k, roofTop: g0.roofTop * k, glows: g0.glows.map(([x, y, r]) => [x * k, y * k, r * k]) });
}
// Flags, flower boxes and twinkly lights for fancier houses
function houseExtras(g, id, tier) {
  if (tier < 2) return;
  const geo = scaledGeo(id, tier), top = geo.roofTop, col = { pond: "#4AA8E0", meadow: "#E0533D", lagoon: "#F2A33A" }[id];
  const flag = (x, y, h) => {
    g.strokeStyle = "#6E5A46"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke();
    g.fillStyle = col; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + 20, y - h + 6 + Math.sin(clock * 4 + x) * 2); g.lineTo(x, y - h + 12); g.closePath(); g.fill();
  };
  flag(0, top + 4, 34);
  for (const s of [-1, 1]) {           // flower boxes
    g.fillStyle = "#8A5A36"; roundRect(g, s * geo.halfW * 0.7 - 14, -geo.floorH - 16, 28, 9, 3); g.fill();
    ["#F25A8A", "#F2C14E", "#FFFFFF"].forEach((fc, i) => { g.fillStyle = fc; circle(g, s * geo.halfW * 0.7 - 8 + i * 8, -geo.floorH - 19, 4); g.fill(); });
  }
  if (tier >= 3) {
    flag(-geo.halfW * 0.6, top * 0.62, 26); flag(geo.halfW * 0.6, top * 0.62, 26);
    g.fillStyle = "#F2C94E"; drawStar(g, 0, top - 36, 9);
    for (let i = 0; i <= 12; i++) {    // twinkly lights along the roof
      const t = i / 12, x = lerp(-geo.halfW, geo.halfW, t), y = lerp(top * 0.55, top * 0.55, t) + Math.sin(t * Math.PI) * -18;
      g.fillStyle = ["#FF6A6A", "#FFD24A", "#6AD8FF", "#8AFF8A"][i % 4]; circle(g, x, y, 3); g.fill();
    }
  }
}
function drawHouseMini(cv, id, tier, cssW, cssH) {
  const { g, dpr } = prepCanvas(cv, cssW, cssH), geo = scaledGeo(id, tier);
  const s = Math.min(cssW / (geo.halfW * 2 + 50), cssH / (-geo.roofTop + 90)) * dpr;
  g.setTransform(s, 0, 0, s, cv.width / 2, cv.height - (geo.rampLen + 12) * s);
  g.fillStyle = "#9CCB63"; ellipse(g, 0, geo.rampLen - 4, geo.halfW + 20, 18); g.fill();
  drawHouse(g, id, tier, 0, false);
}
function buyTier() {
  const st = F, tiers = houseTiers(game.farm), next = tiers[st.tier + 1];
  if (!next || game.eggs < next.price) return;
  spend(next.price);
  st.tier++;
  layoutInterior();
  buildRoomBg();
  buildBackground();
  for (const c of F.birds) if (c.loc === "coop") c.roostSlot = freeRoostSlot(c);
  const h = places.coop, sc = scaleAt(h.y);
  if (scene === "yard") confetti(h.x, h.y, -houseGeo().roofTop * sc * 0.6, 40, sc);
  Sound.fanfare();
  hideSheet();
  toast(`Your ${next.name} is ready! 🎉 Room for ${next.capacity} birds and a bigger incubator.`, 3400);
  save();
}

SPECIAL_STICKERS.push(
  { id: "ribbon", emoji: "🎗️", name: "First Ribbon", how: "Win a ribbon at the Dino Show", done: () => (game.ribbons || []).length >= 1 },
  { id: "blueRibbon", emoji: "🥇", name: "Blue Ribbon", how: "Win first place at the Dino Show", done: () => (game.ribbons || []).some((r) => r.p === 1) },
  { id: "bestShow", emoji: "🏆", name: "Best in Show", how: "Score 95 or more and win first place", done: () => (game.ribbons || []).some((r) => r.best) },
  { id: "motherHen", emoji: "🦕", name: "Super Mom", how: "A mom hatches her eggs by herself", done: () => (game.stats.broodyHatch || 0) >= 1 },
  { id: "perfectHatch", emoji: "🌡️", name: "Perfect Hatch", how: "Keep an egg just right the whole time", done: () => (game.stats.perfect || 0) >= 1 },
  { id: "foxFoiled", emoji: "🦖", name: "Hee Hee!", how: "Meet the sneaky dinosaur at night", done: () => (game.stats.foxFoiled || 0) >= 1 },
  { id: "hardWorker", emoji: "📋", name: "Hard Worker", how: "Finish all your chores on 3 days", done: () => (game.stats.choreDays || 0) >= 3 },
  { id: "grandkids", emoji: "🌳", name: "Three Generations", how: "Hatch a baby whose grandparents were hatched in your valley", done: () => anyBird((c) => c.ped && ((c.ped.mom && c.ped.mom.ped) || (c.ped.dad && c.ped.dad.ped))) },
);


/* ================================================================
   17. SAVING & LOADING
   ================================================================
   Your farms are saved on this device (in the browser's storage), so
   they're still here next time. Older saves from before there were
   several farms get moved into the Backyard automatically.
*/
const SAVE_KEY = IS3D ? window.BIRD3D.saveKey : "dinoFarm.v1";
const OLD_SAVE_KEY = "dinoFarm.v0";

function serializeFarm(id) {
  const st = farms[id];
  return {
    unlocked: st.unlocked, tier: st.tier, feeder: st.feeder, water: st.water, doorClosed: st.doorClosed,
    decor: st.decor.map((d) => ({ id: d.id, x: d.x, y: d.y, p: d.p, t: d.tier3 })),       // (p and r are only used in 3D)
    yard: st.yard.map((d) => ({ id: d.id, x: d.x, g: d.g, r: d.r })),
    broody: st.broody || [],
    birds: st.birds.filter((c) => !c.leaving).map((c) => ({
      id: c.id,                // so mamas and babies still know each other next time
      breed: c.breed, name: c.name, x: c.x, y: c.y, growth: c.growth, food: c.food, water: c.water,
      joy: c.joy, laid: c.laid, eggClock: c.eggClock, loc: c.loc === "yard" ? "yard" : "coop", needsSpot: c.needsSpot, hat: c.hat || null,
      sex: c.sex, known: c.sexKnown, geno: genoOf(c), cross: c.cross || undefined,
      ped: c.ped || undefined, x3: c.x3 || undefined, momId: c.momId, molt: c.molt || undefined, moltYear: c.moltYear, shownDay: c.shownDay,
      ribbons: c.ribbons || undefined, broody: c.broody || undefined, mom: c.mom || undefined, dad: c.dad || undefined, kids: c.kids || undefined,
    })),
    yardEggs: st.yardEggs.map((e) => ({ x: e.x, y: e.y, breed: e.breed, egg: e.egg, golden: e.golden })),
    nestEggs: st.nestEggs.map((e) => ({ box: e.box, breed: e.breed, egg: e.egg, golden: e.golden, mom: e.mom })),
    crates: id === game.farm ? fx.crates.filter((cr) => !cr.opened).map((cr) => ({ breed: cr.breed, sex: cr.sex })) : [],
    incubator: st.incubator.filter((e) => !e.baby).map((e) => ({ breed: e.breed, mom: e.mom, dad: e.dad, egg: e.egg, startedAt: e.startedAt, crack: e.crack || 0, delay: e.delay || 0, fertile: e.fertile !== false, candled: !!e.candled })),
  };
}
function serialize() {
  const out = {
    v: 5, savedAt: Date.now(), eggs: game.eggs, farm: game.farm, time: game.time, day: game.day,
    totalEggs: game.totalEggs, hints: game.hints, muted: game.muted, farms: {},
    stickers: game.stickers, special: game.special, stats: game.stats, bookNew: game.bookNew, roosterGift: game.roosterGift,
    crossesSeen: game.crossesSeen, maleGift: game.maleGift,
    chores: game.chores, ribbons: game.ribbons, foxDay: game.foxDay, x3: game.x3,
    weather: { kind: weather.kind, left: weather.left, next: weather.next, storm: weather.storm, nextStorm: weather.nextStorm },
  };
  for (const id of FARM_ORDER) out.farms[id] = serializeFarm(id);
  return out;
}
let saveReady = false;      // becomes true once your farm has been opened
function save() {
  // Never save before the farm has been read, or we'd write an empty farm over the real one!
  if (!saveReady) return;
  if (IS3D && window.BIRD3D.noSave) return;      // just visiting somebody else's farm
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(serialize())); } catch (e) { /* storage unavailable */ }
}
function loadSave() {
  try {
    // Try the save first. If it's damaged, use the spare copy from last time.
    for (const key of [SAVE_KEY, SAVE_KEY + ".spare"]) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const data = JSON.parse(raw);
        if (key === SAVE_KEY) try { localStorage.setItem(SAVE_KEY + ".spare", raw); } catch (e) { /* no room for a spare */ }
        return data;
      } catch (e) { /* damaged: try the next one */ }
    }
    const old = localStorage.getItem(OLD_SAVE_KEY);
    if (old) return migrateV4(JSON.parse(old));
  } catch (e) { /* fall through to a fresh farm */ }
  return null;
}
// A save from the one-farm version becomes the Backyard
function migrateV4(d) {
  if (!d || d.v !== 4) return null;
  return {
    v: 5, savedAt: d.savedAt, eggs: d.eggs, farm: "backyard", time: d.time, day: d.day,
    totalEggs: d.totalEggs, hints: d.hints, muted: d.muted,
    farms: {
      backyard: {
        unlocked: true, tier: d.tier, feeder: d.feeder, water: d.water, doorClosed: d.doorClosed,
        decor: d.decor, birds: d.chickens, yardEggs: d.yardEggs, nestEggs: d.nestEggs, crates: d.crates,
      },
    },
  };
}
const num = (v, def, min = -Infinity, max = Infinity) => (typeof v === "number" && isFinite(v) ? clamp(v, min, max) : def);
const arr = (v) => (Array.isArray(v) ? v : []);

function applyFarm(id, s) {
  const st = newFarmState(id);
  farms[id] = st;
  if (!s || typeof s !== "object") return;
  st.unlocked = id === "backyard" || !!s.unlocked;
  st.tier = Math.floor(num(s.tier, 1, 1, 3));
  if (id === "backyard") {
    st.doorClosed = !!s.doorClosed;
  }
  st.decor = arr(s.decor).filter((x) => x && DECOR_BY_ID[x.id]).slice(0, SETTINGS.maxDecor)
    .map((x) => ({ uid: nextId++, id: x.id, x: num(x.x, 0.5, 0.05, 0.95), y: num(x.y, 0.8, 0.14, 0.98), bounce: 0, p: arr(x.p).length === 4 && x.p.every(Number.isFinite) ? x.p : undefined, tier3: num(x.t, 0, 0, 3) }));
  st.yard = arr(s.yard).filter((x) => x && YARD_BY_ID[x.id]).slice(0, MAX_YARD_DECOR)
    .map((x) => ({ uid: nextId++, id: x.id, x: num(x.x, 0.5, 0.05, 0.95), g: num(x.g, 0.5, 0.04, 0.97), kick: 0, r: Math.floor(num(x.r, 0, 0, 3)) }));
  st.feeder = num(s.feeder, 1, 0, 1);
  st.water = num(s.water, 1, 0, 1);
  for (let b of arr(s.birds)) {
    if (st.birds.length >= capacityOf(id)) break;
    const old = b && OLD_CROSS[b.breed];     // crosses that used to be breeds
    if (old) b = Object.assign({}, b, { breed: "mix", cross: old.name, fromParents: old });
    if (!b || !BREEDS[b.breed] || farmOfBreed(b.breed) !== id) continue;
    const c = makeBird({
      id: b.id,
      breed: b.breed,
      name: typeof b.name === "string" && b.name.trim() ? b.name.trim().slice(0, 16) : undefined,
      x: clampX(num(b.x, view.W * 0.5)), y: clampY(num(b.y, view.H * 0.7)),
      growth: num(b.growth, 1, 0.1, 1), food: num(b.food, 0.8, 0, 1), water: num(b.water, 0.8, 0, 1),
      joy: num(b.joy, 0.5, 0, 1), laid: Math.floor(num(b.laid, 0, 0, 1e6)), eggClock: num(b.eggClock, 30, 0, 600),
      sex: b.sex, sexKnown: b.known !== false, geno: genoFromSave(b, b.sex === "rooster" ? "rooster" : "hen"),
      cross: typeof b.cross === "string" ? b.cross.slice(0, 40) : null,
      mom: typeof b.mom === "string" ? b.mom.slice(0, 30) : null, dad: typeof b.dad === "string" ? b.dad.slice(0, 30) : null,
      kids: Math.floor(num(b.kids, 0, 0, 1e5)),
      ped: cleanPed(b.ped),
    });
    c.needsSpot = !!b.needsSpot;
    if (b.x3 && typeof b.x3 === "object") c.x3 = b.x3;      // how much it trusts you, and its tricks (3D version)
    c.hat = HATS.some((h) => h.id && h.id === b.hat) ? b.hat : null;
    c.momId = b.id ? num(b.momId, -1) : -1; c.molt = Math.floor(num(b.molt, 0, 0, 1e6)); c.moltYear = num(b.moltYear, -1);
    c.shownDay = num(b.shownDay, -1); c.ribbons = Math.floor(num(b.ribbons, 0, 0, 999)); c.broody = !!b.broody;
    c.loc = b.loc === "coop" && isBedtime() ? "coop" : "yard";
    st.birds.push(c);
  }
  for (const cr of arr(s.crates)) {
    const breed = typeof cr === "string" ? cr : cr && cr.breed;   // older saves kept just the breed
    if (BREEDS[breed] && farmOfBreed(breed) === id && st.birds.length < capacityOf(id)) {
      const c = addBirdToFarm(id, breed, 0.12, cr && cr.sex);
      c.needsSpot = true;
    }
  }
  const boxes = nestCount(id);
  st.yardEggs = arr(s.yardEggs).filter((e) => e && BREEDS[e.breed]).slice(0, SETTINGS.maxYardEggs)
    .map((e) => ({ id: nextId++, x: clampX(num(e.x, view.W / 2)), y: clampY(num(e.y, view.H * 0.7)), breed: e.breed, egg: cleanEgg(e.egg) || undefined, golden: !!e.golden, glint: rand(0, 3) }));
  st.incubator = arr(s.incubator).filter((e) => e && BREEDS[e.breed] && farmOfBreed(e.breed) === id).slice(0, 8)
    .map((e) => ({
      breed: e.breed, mom: cleanRec(e.mom), dad: cleanRec(e.dad), egg: cleanEgg(e.egg) || undefined,
      startedAt: num(e.startedAt, Date.now(), 0, Date.now()), crack: Math.floor(num(e.crack, 0, 0, 2)), wobble: 0,
      delay: num(e.delay, 0, 0, 1e7), fertile: e.fertile !== false, candled: !!e.candled,
    }));
  st.nestEggs = arr(s.nestEggs).filter((e) => e && BREEDS[e.breed] && e.box >= 0 && e.box < boxes).slice(0, boxes * SETTINGS.nestBoxHolds)
    .map((e) => ({ id: nextId++, box: Math.floor(e.box), breed: e.breed, egg: cleanEgg(e.egg) || undefined, golden: !!e.golden, mom: num(e.mom, -1) }));
  // hens sitting on eggs to hatch them
  st.broody = arr(s.broody).filter((r) => r && Array.isArray(r.eggs)).slice(0, 4).map((r) => ({
    hen: num(r.hen, -1), box: Math.floor(num(r.box, 0, 0, 7)), startedAt: num(r.startedAt, Date.now(), 0, Date.now()),
    eggs: r.eggs.filter((e) => e && BREEDS[e.breed]).slice(0, 6).map((e) => ({
      breed: e.breed, egg: cleanEgg(e.egg) || undefined, fertile: e.fertile !== false,
      mom: cleanRec(e.mom) || { breed: e.breed, sex: "hen", name: "", id: -1, geno: null }, dad: cleanRec(e.dad),
    })),
  }));
  // Farms saved before birds kept their numbers: match each waiting nest to a broody hen
  for (const r of st.broody) {
    if (st.birds.some((c) => c.id === r.hen && c.broody)) continue;
    const hen = st.birds.find((c) => c.broody && !st.broody.some((x) => x.hen === c.id));
    if (hen) r.hen = hen.id;
  }
  for (const c of st.birds) if (c.broody && !st.broody.some((r) => r.hen === c.id)) c.broody = false;
}

function applySave(d) {
  game.eggs = Math.floor(num(d.eggs, 0, 0, 1e7));
  game.time = num(d.time, 0.1, 0, 0.9999);
  game.day = Math.floor(num(d.day, 1, 1, 1e6));
  game.totalEggs = Math.floor(num(d.totalEggs, 0, 0, 1e9));
  game.hints = d.hints && typeof d.hints === "object" ? d.hints : {};
  game.muted = !!d.muted;
  const obj = (v) => (v && typeof v === "object" ? v : {});
  game.stickers = obj(d.stickers);
  game.special = obj(d.special);
  game.stats = Object.assign(freshStats(), obj(d.stats));
  game.stats.seasons = obj(game.stats.seasons);
  game.bookNew = !!d.bookNew;
  game.roosterGift = !!d.roosterGift;
  game.crossesSeen = obj(d.crossesSeen);
  game.maleGift = obj(d.maleGift);
  game.chores = d.chores && Array.isArray(d.chores.list) ? d.chores : null;
  game.ribbons = arr(d.ribbons).slice(-200);
  game.foxDay = num(d.foxDay, -1);
  if (d.x3 && typeof d.x3 === "object") game.x3 = d.x3;
  if (d.weather && (d.weather.kind === "rain" || d.weather.kind === "snow" || d.weather.kind === "clear")) {
    weather.kind = d.weather.kind;
    weather.left = num(d.weather.left, 0, 0, IS3D ? SKY3.rain[1] : 200);
    weather.next = num(d.weather.next, 120, 10, IS3D ? SKY3.clear[1] : 400);
    weather.storm = num(d.weather.storm, 0, 0, SKY3.thunder[1]);
    weather.nextStorm = num(d.weather.nextStorm, weather.nextStorm, 0, 1e9);
  }
  const saved = d.farms && typeof d.farms === "object" ? d.farms : {};
  reserveIds(saved);
  applyFarm("backyard", saved.backyard);    // first, so the coop size is known
  layoutInterior();
  for (const id of FARM_ORDER) if (id !== "backyard") applyFarm(id, saved[id]);
  game.farm = FARMS[d.farm] && farms[d.farm].unlocked ? d.farm : "backyard";
  F = farms[game.farm];
  places = computePlaces(game.farm);
  buildBlades();
  buildBackground();
  layoutInterior();
  buildRoomBg();
  if (!farms.backyard.birds.length && game.farm === "backyard") starterFlock();
  const gift = giftMales();

  // While you were away, time kept going on every farm
  const away = (Date.now() - num(d.savedAt, Date.now())) / 1000;
  if (away > 5) welcomeMsg = catchUpWhileAway(away);
  if (gift) welcomeMsg = gift;
  arriveFarm();
}
function starterFlock() {
  const c = places.coop, sc = scaleAt(c.y), g = view.H - view.horizon;
  // A Triceratops family and a Velociraptor to start
  ["triceratops", "triceratopsRR", "velociraptor", "triceratops"].forEach((breed, i) => {
    const ch = makeBird({ breed, sex: i === 3 ? "rooster" : "hen", x: c.x + (150 + i * 85) * sc, y: c.y + (46 + i * 30) * sc, growth: 1, eggClock: rand(20, 45) });
    ch.t = rand(0.3, 1.5);
    farms.backyard.birds.push(ch);
  });
  // A surprise egg hidden by the tree, so there's something to find right away
  farms.backyard.yardEggs.push({ id: nextId++, x: clampX(places.tree.x - 70 * scaleAt(places.tree.y)), y: clampY(view.horizon + g * 0.3), breed: "triceratops", golden: false, glint: 0 });
  game.roosterGift = true;
  game.maleGift = { triceratops: true, velociraptor: true };
}


/* ================================================================
   18. THE GAME LOOP — the heartbeat
   ================================================================
   We move the game forward in small, equal steps (1/60th of a second)
   so it runs the same speed on every device, then paint one picture.
*/
const STEP = 1 / 60;

function update(dt) {
  clock += dt;
  flockCache = {};            // recount boys and girls this frame
  const prev = game.time;
  game.time += dayStep(dt);
  if (game.time >= 1) { game.time -= 1; game.day++; onNewDay(); }
  timeEvents(prev <= game.time ? prev : prev - 1, game.time);
  updateTransition(dt);
  for (const c of F.birds) {
    updateNeeds(c, dt);
    if (c.loc === "yard") updateYardBird(c, dt); else updateInsideBird(c, dt);
    updatePose(c, dt);
  }
  separate(dt);
  updateLeaving(dt);
  updateYardDecor(dt);
  updateFox(dt);
  // The farms you're not visiting tick along a few times a second
  awayT += dt;
  if (awayT >= 0.25) {
    for (const id of FARM_ORDER) if (id !== game.farm && farms[id].unlocked) simulateFarm(id, awayT);
    awayT = 0;
  }
  shown.feeder += (F.feeder - shown.feeder) * Math.min(1, dt * 3);
  shown.water += (F.water - shown.water) * Math.min(1, dt * 3);
  updateGrains(dt);
  updateButterflies(dt);
  updateFireflies(dt);
  updateClouds(dt);
  updateParticles(dt);
  updateFlyers(dt);
  updateCrates(dt);
  updateIncubators(dt);
  updateWeather(dt);
  updateVisitors(dt);
  updateRoosters(dt);
  updateSceneFx(dt);
  updateAmbient(dt);
  Music.update();
  coachTimer -= dt;
  if (coachTimer <= 0) { coachTimer = 0.4; pickCoach(); }
  stickerT -= dt;
  if (stickerT <= 0) {
    stickerT = 1;
    checkStickers(false);
    if (openSheet === hatchSheet) updateSlotText();
    if (candleEgg) updateCandleText();
  }
  hudT -= dt;
  if (hudT <= 0) {
    hudT = 0.5;
    updateFarmBtn();
    updateFlockBtn();
    updateBroody();
    ensureChores();
    updateChoreBtn();
    // Safety net: if the screen changed size and we somehow missed it, fix it now
    if (Math.round(view.w) !== window.innerWidth || Math.round(view.h) !== window.innerHeight) queueResize();
  }
  if (cardBird) { cardTimer -= dt; if (cardTimer <= 0) { cardTimer = 0.5; updateCardText(); } }
  saveT -= dt;
  if (saveT <= 0) { saveT = 4; save(); }
}

function render() {}

let lastFrame = performance.now(), saveT = 4, awayT = 0, hudT = 0;
function frame() {}

// Phones tell us their new size a moment AFTER turning, so we check again
// shortly after. We also wait while you're typing a name, because the
// keyboard popping up would otherwise make the whole farm redraw.
let resizeQueued = false, resizeLater = 0, resizePending = false;
function queueResize() {
  if (document.activeElement === nameInput) { resizePending = true; return; }
  if (!resizeQueued) {
    resizeQueued = true;
    requestAnimationFrame(() => { resizeQueued = false; resize(); });
  }
  clearTimeout(resizeLater);
  resizeLater = setTimeout(() => {
    if (Math.round(view.w) !== window.innerWidth || Math.round(view.h) !== window.innerHeight) resize();
  }, 400);
}
window.addEventListener("resize", queueResize);
window.addEventListener("orientationchange", queueResize);

function start() {
  resize();
  const data = loadSave();
  if (data && data.v === 5) applySave(data);
  else { starterFlock(); arriveFarm(); }
  saveReady = true;
  Sound.muted = game.muted;
  setMuteUI();
  game.stats.seasons[SEASONS[seasonIndex()].id] = true;
  checkStickers(true);                 // quietly give stickers for the birds you already have
  if (game.bookNew) bookBtn.classList.add("new");
  setupOfflineHint();
  updateHud();
  updateFarmBtn();
  if (window.location.hash === "#coop" && game.farm === "backyard") { scene = "coop"; onSceneChanged(); }
  requestAnimationFrame((t) => { lastFrame = t; frame(t); });
}
if (!IS3D) start();
