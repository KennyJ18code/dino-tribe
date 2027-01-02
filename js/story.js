/*
  ================================================================
   story.js — OLD GRUMBLE HAS THE HICCUPS
  ================================================================
  Old Grumble is a volcano. He isn't mean. He just has the HICCUPS, and
  every "HIC!" shakes the whole valley. What could ever cure hiccups
  that big? (The answer is in the very last chapter. No peeking!)

  There's always one clear next step, and the game reads it out loud.
  STEPS is the whole story, in order. Each step has:
    ch      which chapter it's in
    text    what it says at the top of the screen (keep it short!)
    at      where to go (the sparkly trail leads there)
    need    how you finish it. One of these:
              { ev: "hatch", n: 1 }          do something n times
              { have: { wood: 6 } }          gather things
              { act: "Fix it", cost: {...}}  press the button there
              { talk: "ugg" }                talk to somebody in the tribe
              { reach: 8 }                   just get there
    say     what they say      done   what happens when it's finished

  After the last chapter, a new year starts with new goals. So the
  story has a big finish, but it never runs out.
*/
import * as THREE from "../lib/three.module.js";
import { SPOTS, FARM_SPOTS, PATHS, TAU, clamp, damp, lerp, heightAt, seeded, smooth } from "./world.js";
import { V3, floorAt } from "./kit.js";
import { buildPerson, posePerson } from "./people.js";
import { me, walkTo3 } from "./player.js";
import { puff } from "./fx.js";
import { X, clock, give, have, take, pay, canPay, costText, icon, nameOf, onBag, THINGS } from "./bag.js";
import { openPuzzle, KINDS } from "./puzzles.js";
import { herd, addAnimal, beasts, voice } from "./livestock.js";
import { say } from "./say.js";

const $ = (id) => document.getElementById(id);
let W = null;                                     // the world (from main.js)
export const S = () => X().story || (X().story = { step: 0, n: 0, year: 1, stars: 0, met: {}, req: {}, done: 0 });
export const fixed = (k) => !!(X().fixed && X().fixed[k]);
const setFixed = (k) => { (X().fixed = X().fixed || {})[k] = 1; W.places.fix(k); };

// ---------- The tribe ----------
// voice: how high they talk when the game reads out loud (1 = normal)
export const PEOPLE = {
  ugg: { name: "Grandpa Ugg", job: "Builder", voice: 0.55, look: { kid: 0, skin: 2, hair: 1, hairColor: 7, eyes: 0, outfit: 3, top: 2, pattern: 3, bottom: 1, boots: 1, neck: 1, hat: 3, glasses: 0, beard: 2, height: 4 }, hi: ["Ugg like bridge. Bridge strong!", "Ugg have idea. Wheel! No... too round.", "You good helper."] },
  roka: { name: "Roka", job: "Dino rider", voice: 1.05, look: { kid: 0, skin: 3, hair: 3, hairColor: 6, eyes: 2, outfit: 1, top: 0, pattern: 1, bottom: 0, boots: 2, neck: 1, hat: 5, glasses: 1, beard: 0, height: 3 }, hi: ["Giants love snacks!", "Did you ride today? I rode ALL day!", "Hold on tight!"] },
  yumma: { name: "Nana Yumma", job: "Cook", voice: 1.2, look: { kid: 1, skin: 4, hair: 2, hairColor: 7, eyes: 1, outfit: 3, top: 6, pattern: 3, bottom: 1, boots: 1, neck: 3, hat: 4, glasses: 0, beard: 0, height: 2 }, hi: ["Soup! Soup! Who wants soup?", "You look hungry. Eat!", "Smells yummy, yes?"] },
  zuzu: { name: "Zuzu", job: "Cave painter", voice: 1.35, look: { kid: 1, skin: 5, hair: 9, hairColor: 0, eyes: 0, outfit: 2, top: 4, pattern: 0, bottom: 5, boots: 0, neck: 2, hat: 0, glasses: 2, beard: 0, height: 3 }, hi: ["Red and yellow make ORANGE!", "I painted your dinosaur. It wiggled!", "Blue and yellow make GREEN!"] },
  bam: { name: "Bam", job: "Explorer", voice: 1.7, look: { kid: 0, skin: 1, hair: 3, hairColor: 6, eyes: 3, outfit: 0, top: 7, pattern: 1, bottom: 3, boots: 0, neck: 0, hat: 2, glasses: 0, beard: 0, height: 0 }, hi: ["RAWR! Did I scare you?", "I found a bug! It is MY bug.", "Race you to the big rock!"] },
  shelly: { name: "Captain Shelly", job: "Fire keeper", voice: 0.8, look: { kid: 1, skin: 2, hair: 8, hairColor: 5, eyes: 3, outfit: 0, top: 3, pattern: 2, bottom: 2, boots: 2, neck: 2, hat: 1, glasses: 3, beard: 0, height: 4 }, hi: ["The water is warm today!", "Look how bright my fire is!"] },
};
// Where everybody likes to stand: [x, z]
const POST = () => { const M = SPOTS.market, c = W.places.cottages.map((q) => q.at(1.9, 0, 2.1)), st = S().step; return {
  ugg: st <= STEP.fixBridge ? [W.places.bridge.x + W.places.bridge.half * 0.95 + 1.5, W.places.bridge.z + 1.4] : [M.x - 5, M.z + 4], roka: st < STEP.fixBarn + 1 ? [SPOTS.redbarn.x + 4, SPOTS.redbarn.z + 9.5] : [SPOTS.redbarn.x + 9.5, SPOTS.redbarn.z + 8], yumma: st <= STEP.fixMill ? [88, -109.5] : fixed("market") ? [c[0].x, c[0].z] : [M.x, M.z + 4.4],
  zuzu: fixed("market") ? [c[2].x, c[2].z] : [M.x + 1.8, M.z + 5.5], bam: [M.x - 1.5, M.z + 7], shelly: [SPOTS.lighthouse.x - 4, SPOTS.lighthouse.z + 3.6] }; };

// ---------- The story, step by step ----------
export const CHAPTERS = ["The Lost Egg", "HIC! The Broken Bridge", "The Giant Cave", "Boom! Boom! Boom!", "The Painted Village", "Giant Footprints", "The Fire Tower", "The Biggest ROAR Ever"];
const spot = (k, dx = 0, dz = 0) => () => [SPOTS[k].x + dx, SPOTS[k].z + dz], yard = () => [0, 4], home = (x, z) => () => { const p = W.home.at(x, 0, z); return [p.x, p.z]; };
const nest = () => { const B = W.houses[game.farm], p = B.at(B.N.incubator.x, 0, B.N.incubator.z); return [p.x, p.z]; };
const PAINTING = ["Look! A story, painted on the wall!", "Long ago, people and dinosaurs were best friends.", "Then Old Grumble got the HICCUPS. He is the big volcano.", "HIC! The bridge fell down. HIC! The dinosaurs ran away to hide.", "Only ONE thing can stop hiccups that big. It is...", "Oh no! The last part of the picture is missing!"];
export const STEPS = [
  { ch: 0, text: "Look at the painting in your cave", at: home(-0.9, -6.4), need: { act: "🖐️ Look at the painting", letter: true }, r: 2.2 },
  { ch: 0, text: "Pet your dinosaurs", hint: "Walk to a dinosaur. Tap it. Then press Pet!", at: yard, need: { ev: "pet", n: 2 } },
  { ch: 0, text: "Find 3 eggs. Look in the nests!", hint: "Look in the nests! Some eggs hide in the tall grass. Walk close and press the big button.", at: yard, need: { ev: "collect", n: 3 } },
  // (You set the egg first, so it can keep warm while you fix the cave)
  { ch: 0, id: "setEgg", text: "Put an egg in the warm nest", hint: "Go to the warm nest. Tap it and pick an egg!", at: nest, need: { check: () => game.stats.hatched > 0 || FARM_ORDER.some((f) => farms[f].incubator.length) } },
  { ch: 0, text: "Pick up sticks", at: () => near("wood"), need: { have: { wood: 6 } } },
  { ch: 0, text: "Fix your cave", at: home(1.5, 3.4), need: { act: "🔨 Fix the cave", cost: { wood: 6 } }, done: () => { setFixed("home"); W.rebuildHome(); } },
  { ch: 0, id: "peek", text: "Your egg is wiggling! Go see!", hint: "Go to the warm nest and tap the egg. Your baby is coming!", at: nest, need: { check: () => game.stats.hatched > 0 }, star: "It's a baby dinosaur! Now you are a tribe!", gift: { egg: 15 } },
  { ch: 1, id: "meetUgg", text: "Who is by the broken bridge?", at: () => POST().ugg, need: { talk: "ugg" }, say: ["Me Ugg! Volcano go HIC! Bridge go CRASH!", "Ugg know how to stop hiccups. Hold breath! Mmmmmph... No. Did not work.", "Bring Ugg sticks and stones. We fix bridge!"] },
  { ch: 1, text: "Pick up sticks and stones", at: () => near(have("wood") < 8 ? "wood" : "stone"), need: { have: { wood: 8, stone: 4 } } },
  { ch: 1, id: "fixBridge", puzzle: ["bridge", "🌉 Ugg measures", "Find logs that fit the gap!"], text: "Fix the bridge", at: () => [W.places.bridge.x + W.places.bridge.half * 0.95, W.places.bridge.z], need: { act: "🔨 Fix the bridge", cost: { wood: 8, stone: 4 } }, done: () => setFixed("bridge"), r: 6 },
  { ch: 1, text: "Walk over the bridge. What's in the woods?", hint: "Walk over the bridge. Follow the sparkles into the trees!", at: spot("clearing"), need: { reach: 12 } },
  { ch: 1, id: "wild", text: "Shy dinosaurs! Walk slowly. Give them snacks.", hint: "Walk slowly. Do not run! Get close and press Give a snack. Do it again and again!", at: spot("clearing"), need: { check: () => !!X().wild && Object.keys(X().wild).length > 0 }, star: "The shy dinosaurs are your friends! Bonk! They love to bump heads.", gift: { egg: 10 }, done: () => openFarm("pond") },
  { ch: 2, id: "meetRoka", text: "Somebody is at the giant cave", at: () => POST().roka, need: { talk: "roka" }, say: ["Hi! I'm Roka. I ride GIANT dinosaurs!", "But the volcano went HIC, and big rocks fell in front of the cave. Now the giants have no home.", "Let's move those rocks!"] },
  { ch: 2, text: "Pick up sticks and stones", at: () => near(have("wood") < 10 ? "wood" : "stone"), need: { have: { wood: 10, stone: 6 } } },
  { ch: 2, id: "fixBarn", text: "Open the giant cave", at: spot("redbarn", 0, 8), need: { act: "💪 Push the rocks away", cost: { wood: 10, stone: 6 } }, r: 5, done: () => setFixed("barn") },
  { ch: 2, text: "Ask Roka for your very own GIANT", hint: "Talk to Roka. Press See the giants. Pick the one you like best!", at: () => POST().roka, need: { ev: "adopt", n: 1 } },
  { ch: 2, id: "ride1", text: "Ride your giant!", hint: "Walk to your giant and tap it. Press Ride. Now go, go, go!", at: spot("redbarn", 0, 16), need: { ev: "ride", n: 80, unit: " steps" }, star: "You are riding a GIANT DINOSAUR!", gift: { egg: 20, fluff: 2 } },
  { ch: 3, text: "Somebody is at the big broken drum", at: () => POST().yumma, need: { talk: "yumma" }, say: ["Hello, hello! I am Nana Yumma! This is my BIG drum.", "When I hit it, everybody comes to eat. But HIC! The volcano broke it.", "I think hot soup will stop those hiccups. Help me fix my drum, and we will make some!"] },
  { ch: 3, text: "Get sticks, and fluff for the drum", at: () => near(have("wood") < 8 ? "wood" : "fluff"), need: { have: { wood: 8, fluff: 2 } } },
  { ch: 3, id: "fixMill", puzzle: ["pattern", "🥁 Paint the drum", "The drum has a pattern. What comes next?"], text: "Fix the big drum", at: () => [84, -111], need: { act: "🔨 Fix the drum", cost: { wood: 8, fluff: 2 } }, r: 4.5, done: () => { setFixed("mill"); W.boom3 && W.boom3(); }, gift: { wood: 6 } },      // (sticks for the garden you build next)
  { ch: 3, id: "bed", text: "Press the hammer. Build a garden!", hint: "Press the hammer. Press Garden. Pick a garden, then press Build!", at: () => null, need: { check: () => (X().built || []).some((b) => b.k === "bed") } },
  { ch: 3, text: "Plant seeds, water them, and pick the food", hint: "Go to your garden. Plant a seed. Give it water. When it is big, pick it!", at: () => null, need: { ev: "harvest", n: 3 }, gift: { berry: 4 } },      // (the berries make sure there is always something to cook)
  { ch: 3, text: "Cook something yummy in your cave", hint: "Get some food first. 4 berries make jam! Then go to the fire in your cave and tap it.", at: home(-3.6, -6.8), need: { ev: "cook", n: 1 }, star: "Yum! The volcano smelled it too. He still has hiccups... but he smiled!", gift: { egg: 20 }, done: () => openFarm("meadow") },
  { ch: 4, text: "Somebody is painting the rocks!", at: () => POST().zuzu, need: { talk: "zuzu" }, say: ["I'm Zuzu! I paint EVERYTHING!", "Look at our huts. HIC! They all fell over.", "I tickled the volcano with my brush. He giggled, but he still has hiccups. Can you help us fix our huts?"] },
  { ch: 4, text: "Pick up sticks and stones", at: () => near(have("wood") < 12 ? "wood" : "stone"), need: { have: { wood: 12, stone: 8 } } },
  { ch: 4, id: "fixMarket", puzzle: ["shapes", "🔷 Build with shapes", "Huts are made of shapes!"], text: "Fix the huts", at: spot("market", 0, 8), need: { act: "🔨 Fix the huts", cost: { wood: 12, stone: 8 } }, r: 9, done: () => setFixed("market") },
  { ch: 4, text: "Help your tribe! See what they need", at: () => reqSpot(), need: { ev: "request", n: 2 } },
  { ch: 4, id: "mixed", text: "Zuzu says: mix two colors! Hatch a baby from a mom and dad", hint: "Pick a mom and a dad with different colors. Put their egg in the warm nest. Red and yellow make orange!", at: () => POST().zuzu, need: { check: () => anyBird((L, c) => !!c.mom && c.geno && c.geno.paint[0] !== c.geno.paint[1]) }, tip: "Babies mix the colors inside Mom and Dad, just like paint. Red and yellow make orange. Blue and red make purple!", star: "You mixed colors, just like paint!", gift: { egg: 30 } },
  { ch: 5, id: "tracks", text: "GIANT footprints! Follow them!", hint: "Follow the sparkles to a footprint. Press the big button!", at: () => trackSpot(), need: { ev: "track", n: 3 } },
  { ch: 5, text: "Pick up sticks and stones", at: () => near(have("wood") < 12 ? "wood" : "stone"), need: { have: { wood: 12, stone: 10 } } },
  { ch: 5, id: "fixOld", puzzle: ["clues", "🏠 Who sleeps where?", "Listen to the clues!"], text: "Open the secret cave", at: spot("oldbarn", 0, 7), need: { act: "💪 Push the rocks away", cost: { wood: 12, stone: 10 } }, r: 6, done: () => { setFixed("oldbarn"); const c = addAnimal("trex", "Brown", "m", { name: "Tiny", love: 0.1 }); W.place3(c, SPOTS.oldbarn.x + 3, SPOTS.oldbarn.z + 12); } },
  { ch: 5, id: "shy", text: "It's Tiny the T. rex! He is lonely. Pet him and feed him", hint: "Walk to Tiny and tap him. Press Pet. Then press Feed. Do it again until he loves you!", at: () => { const c = herd().find((h) => h.kind === "trex"), b = c && W.beasts.get(c.id); return b ? [b.x, b.z] : spot("oldbarn", 0, 12)(); }, need: { check: () => herd().some((c) => c.kind === "trex" && c.love >= 0.35) } },
  { ch: 5, id: "ride2", text: "Ride the T. rex! Tap ROAR!", hint: "Tap Tiny and press Ride. Then press ROAR!", at: () => null, need: { ev: "ride", n: 120, unit: " steps" } },
  { ch: 5, text: "Ride to the far away field", hint: "Get on your giant. Follow the sparkles to the far away field!", at: spot("range"), need: { reach: 20 }, star: "Stegosaurus! A whole family! They live in your valley now.", gift: { egg: 30 }, done: () => { const a = addAnimal("stegosaurus", "Olive", "m", { love: 0.1 }), b = addAnimal("stegosaurus", "Orange", "f", { love: 0.1 }), c = addAnimal("stegosaurus", "Olive", "f", { love: 0.1, born: clock() - 0.4 }); [a, b, c].forEach((q, i) => W.place3(q, SPOTS.range.x + i * 5 - 5, SPOTS.range.z - 6 + i)); } },
  { ch: 6, text: "The fire tower is dark. Who is there?", at: () => POST().shelly, need: { talk: "shelly" }, say: ["Ahoy! I'm Captain Shelly. I keep the big fire burning.", "HIC! went the volcano, and my three fire crystals flew away.", "I told him to drink water upside down. He is a volcano. It did not go well. Can you find my crystals?"] },
  { ch: 6, text: "Find the 3 fire crystals", hint: "The crystals glow! Follow the sparkles and press the big button.", at: () => lensSpot(), need: { ev: "lens", n: 3 } },
  { ch: 6, text: "Pick up stones for the tower", at: () => near("stone"), need: { have: { stone: 10 } } },
  { ch: 6, id: "lightIt", puzzle: ["eggs", "🧺 Count for the fire", "Help Captain Shelly count!"], text: "Light the big fire", at: spot("lighthouse", -3, 3), need: { act: "🔥 Light the fire", cost: { stone: 10 } }, r: 5, done: () => setFixed("light"), star: "WHOOSH! Dinosaurs from far away can see it. They are coming!", gift: { egg: 40 }, after: () => openFarm("lagoon") },
  { ch: 7, id: "meetBam", text: "Bam found something! Go see!", at: () => POST().bam, need: { talk: "bam" }, say: ["LOOK! LOOK! I found the missing piece of your painting!", "It's everybody! People and dinosaurs! And they are all going... ROOOOAR!", "THAT'S how you stop hiccups! You have to ROAR! Really, really LOUD! All together!", "Let's have a ROAR party tonight!"], after: () => W.rebuildHome() },
  { ch: 7, text: "Catch fireflies to light the party", hint: "Fireflies glow in the dark. Follow the sparkles and press the big button to catch one!", at: () => lanternSpot(), need: { ev: "lantern", n: 5 } },
  { ch: 7, text: "Get food for the party", at: () => null, need: { have: { veg: 4, berry: 4 } } },
  { ch: 7, text: "Bring the food to the party", at: spot("fair", 0, 6), need: { act: "🍖 Put out the food", cost: { veg: 4, berry: 4 } }, r: 6, done: () => setFixed("fair") },
  { ch: 7, id: "fair", text: "Come to the party when it's dark. Get ready to ROAR!", at: spot("fair", 0, 6), need: { act: "🦖 Everybody ROAR!", night: true }, r: 12, star: "Old Grumble laughed and laughed... and his hiccups are ALL GONE! You did it!", done: () => festival(), gift: { egg: 100 } },
];
export const STEP = {}; STEPS.forEach((s, i) => { s.i = i; if (s.id) STEP[s.id] = i; }); for (const k in PEOPLE) PEOPLE[k].from = Math.min(...STEPS.filter((s) => s.need.talk === k).map((s) => s.i), k === "bam" ? STEP.fixMarket + 1 : 99);
function openFarm(id) { if (farms[id].unlocked) { give("egg", 20); return; } farms[id].unlocked = true; FARMS[id].starter.forEach((key, i) => { const c = addBirdToFarm(id, key, 1, i === 0 && FARMS[id].starter.length > 1 ? "rooster" : "hen"); c.eggClock = 20; c.needsSpot = true; game.maleGift[kindOfBreed(key)] = true; }); save(); setTimeout(() => toast(`${FARMS[id].emoji} ${FARMS[id].name} is open! New dinosaurs live there.`, 4200), 4600); }

// ---------- After the story: there's always another party ----------
// name: [what to say, how to check it]
const TRAITS = { orange: ["orange", (L) => L.color === "Orange"], green: ["green", (L) => L.color === "Green"], purple: ["purple", (L) => L.color === "Purple"], pink: ["pink", (L) => L.color === "Pink"], teal: ["teal", (L) => L.color === "Teal"], gray: ["gray", (L) => L.color === "Gray"], sky: ["sky blue", (L) => L.color === "Sky Blue"], stripes: ["stripy", (L) => L.stripes > 0], spots: ["spotty", (L) => L.spots > 0], patches: ["patchy", (L) => L.patches > 0], big: ["extra big", (L) => L.size > 1.12] };
const THEMES = ["the Orange Dinosaur", "the Big Feet", "the Rainbow", "the Stripes", "the Spots", "the Long Necks", "the Moon Glow", "the Loud Roar"];
export function yearSteps(year) {
  const R = seeded(year * 991), k = Object.keys(TRAITS), pick = () => k.splice(Math.floor(R(k.length)), 1)[0], a = pick(), b = pick(), q = Math.min(3, 1 + (year - 2) * 0.25), n = (v) => Math.round(v * q), mk = (t) => ({ text: `Hatch a baby that is ${TRAITS[t][0]}`, at: () => POST().zuzu, need: { check: () => anyBird((L, c) => TRAITS[t][1](L, c) && (c.x3.year3 || 0) >= year) }, tip: "Babies mix the paint inside Mom and Dad. Look at a dinosaur's card to see the two paints inside!" });
  return [{ text: "Help your tribe get ready for the party", at: () => reqSpot(), need: { ev: "request", n: n(2) } }, mk(a), { text: "Get food for the party", at: () => null, need: { have: { veg: n(5), berry: n(4) } } }, { text: "Bring the food to the party", at: spot("fair", 0, 6), need: { act: "🍖 Put out the food", cost: { veg: n(5), berry: n(4) } }, r: 6 }, { text: "Have a baby GIANT", at: spot("redbarn", 0, 10), need: { ev: "babyanimal", n: 1 } }, mk(b), { text: "Come to the party when it's dark!", at: spot("fair", 0, 6), need: { act: "🦖 Everybody ROAR!", night: true }, r: 12, star: `Party number ${year} was the best one yet!`, done: () => festival(), gift: { egg: 100 + year * 20 } }].map((s, i) => ({ ...s, ch: 8, i }));
}
export const themeOf = (y) => THEMES[(y - 2) % THEMES.length];
export const nowStep = () => { const s = S(); return s.step < STEPS.length ? STEPS[s.step] : yearSteps(s.year)[s.step - STEPS.length]; };
const anyBird = (f) => FARM_ORDER.some((id) => farms[id].birds.some((c) => { try { return f(lookOf(c), c); } catch (e) { return false; } })) ? 1 : 0;
export function progress(st = nowStep()) { const n = st.need; if (n.ev) return [Math.min(n.n, Math.floor(S().n)), n.n]; if (n.have) { const e = Object.entries(n.have); return [e.reduce((t, [k, v]) => t + Math.min(v, have(k)), 0), e.reduce((t, [, v]) => t + v, 0)]; } return null; }

// Things that happen anywhere in the game get reported here
export function did(ev, n = 1) { if (window.BIRD3D.visit) return; const st = nowStep(); if (st && st.need.ev === ev) { S().n += n; check(); } for (const k in S().req) { const q = S().req[k]; if (q && q.ev === ev) q.got = (q.got || 0) + n; } drawQuest(); }
let busy = 0;
function check() {
  const st = nowStep(); if (!st || busy > 0 || window.BIRD3D.visit) return; const n = st.need; let ok = false; if (n.ev) ok = S().n >= n.n; else if (n.have) ok = canPay(n.have); else if (n.check) ok = !!n.check(); else if (n.reach) { const p = st.at(); ok = Math.hypot(me.x - p[0], me.z - p[1]) < n.reach; } if (ok) finish(st);
}
function finish(st) {
  const s = S(); s.step++; s.n = 0; busy = 1.2; if (st.done) st.done(); if (st.gift) for (const k in st.gift) give(k, st.gift[k], true); if (st.star) { s.stars++; big("⭐", st.ch < 8 ? CHAPTERS[st.ch] : "Hooray!", st.star, st.gift); if (st.after) st.after(); if (s.step >= STEPS.length + (s.step > STEPS.length ? yearSteps(s.year).length : 0)) { s.year++; s.step = STEPS.length; } } else { Sound.chime ? Sound.chime(0) : Sound.sparkle(); pop3("✓ Yes!"); } save(); drawQuest(true);
}
const pop3 = (t) => { const d = document.createElement("div"); d.className = "pop good"; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 1300); };
// The big "you did it!" card
export function big(emoji, title, text, gift) {
  const el = $("bigCard"); el.innerHTML = `<div class="big-emoji"></div><h2></h2><p></p><div class="big-gift"></div>`; el.children[0].textContent = emoji; el.children[1].textContent = title; el.children[2].textContent = text; say(text, 1.15, 700); el.children[3].textContent = gift ? "You got " + Object.entries(gift).map(([k, n]) => `${n} ${icon(k)}`).join("  ") : ""; el.hidden = false; requestAnimationFrame(() => el.classList.add("on")); Sound.fanfare(); for (let i = 0; i < 40; i++) puff("confetti", me.x + (Math.random() - 0.5) * 3, me.y + 2.4 + Math.random() * 1.4, me.z + (Math.random() - 0.5) * 3, { life: 2.6, size: 0.09, vy: 0.4, grav: 1.1, vx: Math.random() - 0.5, vz: Math.random() - 0.5, vr: 5, color: ["#f2c14e", "#e8556a", "#5aa8e0", "#7ac46a", "#b46ad8"][i % 5] }); clearTimeout(big.t); big.t = setTimeout(() => { el.classList.remove("on"); setTimeout(() => { el.hidden = true; }, 500); }, 4200);
}

// ================================================================
//  THE TRIBE: standing around, waving, and asking for things
// ================================================================
const folk = new Map();
const here = () => Object.keys(PEOPLE).filter((k) => S().step >= PEOPLE[k].from);
// Little requests. Everybody in the tribe can have one at a time.
const ASK = {
  ugg: [["wood", 4, "Ugg make chair. Need sticks!"], ["stone", 4, "Ugg make wall. Need stones!"], ["smoothie", 1, "Ugg thirsty. You have fruit drink?"]],
  roka: [["fruit", 2, "My giant is hungry. Do you have fruit?"], ["fern", 3, "Giants love ferns! Can you bring some?"], ["carrot", 2, "Crunch, crunch! Do you have carrots?"]],
  yumma: [["egg", 4, "I need eggs for egg soup!"], ["berry", 4, "I want to make berry mush!"], ["mushroom", 2, "Mushroom soup! Can you find mushrooms?"], ["corn", 2, "Do you have corn? Pop, pop, pop!"]],
  zuzu: [["berry", 4, "I need berries to make purple paint!"], ["fluff", 1, "I need fluff to make a new brush!"], ["trait", 1]],
  bam: [["lost", 1, "I saw a lost baby dinosaur! Can you find it?"], ["shell", 2, "I want seashells! They sound like the sea!"], ["fossil", 1, "I want a cool old bone!"]],
  shelly: [["wood", 6, "My fire is hungry. Can you bring sticks?"], ["jam", 1, "Berry mush on the beach. That is the life!"]],
};
// puzzles they need help with (see puzzles.js)
const PUZ = {
  ugg: [["bridge", "Ugg need logs for bridge. Which ones fit?"], ["shapes", "Ugg have many shapes. Ugg mixed up! You help?"], ["pen", "Ugg build pen. How big? Ugg not know!"]], roka: [["path", "Help me show my little one the way!"], ["scale", "How heavy is it? Let's find out!"], ["clues", "Who sleeps in which cave? Help me find out!"]],
  yumma: [["eggs", "Count the eggs with me!"], ["share", "Snack time! Everybody gets the same."], ["clock", "Is it time for soup? Look at the sun clock!"]], zuzu: [["pattern", "I am painting a pattern! What comes next?"], ["mirror", "I am painting a butterfly. Make both wings match!"], ["shapes", "I paint with shapes! Can you find them?"]],
  bam: [["odd", "One of my rocks is different! Can you find it?"], ["map", "I found a treasure map! Where do we dig?"], ["path", "Show my turtle the way to the water!"]], shelly: [["map", "I can read maps. Can you?"], ["pattern", "I put shells in a row. What comes next?"]],
};
function newRequest(k) { if (PUZ[k] && Math.random() < 0.45) { const p = PUZ[k][Math.floor(Math.random() * PUZ[k].length)]; return { kind: "puzzle", p: p[0], n: 1, text: p[1], pay: 14, at: clock() }; } const L = ASK[k], o = L[Math.floor(Math.random() * L.length)]; if (o[0] === "trait") { const ks = Object.keys(TRAITS), t = ks[Math.floor(Math.random() * ks.length)]; return { kind: "trait", t, n: 1, text: `I want to paint something special. Can you show me a dinosaur that is ${TRAITS[t][0]}?`, pay: 25, at: clock() }; } const value = { fluff: 4, fern: 2, smoothie: 12, berry: 2, egg: 1.5, fruit: 4, strawberry: 4, pumpkin: 5, corn: 3, carrot: 3, wood: 1.5, stone: 1.5, pie: 14, jam: 12, bread: 12, shell: 3, mushroom: 3, fossil: 12, lost: 15 }[o[0]] || 4; return { kind: o[0], n: o[1], text: o[2], pay: Math.round(o[1] * value + 4), at: clock() }; }
export const reqReady = (q) => q && (q.kind === "puzzle" ? true : q.kind === "trait" ? anyBird(TRAITS[q.t][1]) : q.kind === "lost" ? q.found : have(q.kind) >= q.n);
function refresh() { const s = S(); if (s.step < STEP.fixMarket && s.step < STEP.fixMill) return; for (const k of here()) { if (!ASK[k]) continue; const q = s.req[k]; if (q && q.rest && clock() < q.rest) continue; if (!q || q.rest) { s.req[k] = newRequest(k); if (s.req[k].kind === "lost") placeLost(s.req[k]); } } }
function placeLost(q) { const M = SPOTS.market; for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, d = 18 + Math.random() * 30, x = M.x + Math.cos(a) * d, z = M.z + Math.sin(a) * d; if (!FARM_ORDER.some((f) => Math.abs(x - FARM_SPOTS[f].x) < 26 && Math.abs(z - FARM_SPOTS[f].z) < 20)) { q.x = x; q.z = z; return; } } q.x = M.x + 12; q.z = M.z + 12; }
// Who needs something, and what? The one who's ready comes first, then whoever is closest
export const asking = () => { const s = S(), P = POST(), ks = here().filter((k) => s.req[k] && !s.req[k].rest), far = (k) => Math.hypot(P[k][0] - me.x, P[k][1] - me.z); ks.sort((a, b) => !!reqReady(s.req[b]) - !!reqReady(s.req[a]) || far(a) - far(b)); return ks.length ? { k: ks[0], name: PEOPLE[ks[0]].name, q: s.req[ks[0]] } : null; };
const reqSpot = () => { const s = S(), P = POST(), ks = here().filter((k) => s.req[k] && !s.req[k].rest); ks.sort((a, b) => !!reqReady(s.req[b]) - !!reqReady(s.req[a]) || Math.hypot(P[a][0] - me.x, P[a][1] - me.z) - Math.hypot(P[b][0] - me.x, P[b][1] - me.z)); return ks.length ? (ks[0] === "bam" && !reqReady(s.req.bam) && SPOT3.lost()) || P[ks[0]] : spot("market", 0, 4)(); };

export function talkTo(k) {
  const P = PEOPLE[k], s = S(), st = nowStep(), q = s.req[k]; s.met[k] = (s.met[k] || 0) + 1; const f = folk.get(k); if (f) f.wave = 1.5;
  if (st.need.talk === k) return speak(P.name, st.say, [["👍 Okay!", () => { finish(st); }]], f);
  const more = []; if (k === "roka" && fixed("barn")) more.push(["🦕 See the giants", () => W.openHerdShop()]);
  if (q && !q.rest && q.kind === "puzzle") { const thanks = () => { give("egg", q.pay); s.req[k] = { rest: clock() + 0.7 }; s.met[k] += 3; s.done++; did("request"); save(); }; return speak(P.name, [q.text], [[`${KINDS[q.p].emoji} I'll help!`, () => openPuzzle(q.p, { title: `${KINDS[q.p].emoji} Helping ${P.name}`, done: thanks, closed: () => { speak(P.name, [["You are SO smart! Thank you!", "Wow! Big brain! Here, have some eggs.", "Ooga booga! You did it!"][Math.floor(Math.random() * 3)]], null, f); Sound.sparkle(); } })], ...more, ["Something else?", () => { for (let i = 0; i < 9 && s.req[k].kind === "puzzle"; i++) s.req[k] = newRequest(k); if (s.req[k].kind === "lost") placeLost(s.req[k]); save(); talkTo(k); }], ["Later", null]], f); }
  if (q && !q.rest) { const ok = reqReady(q), line = q.kind === "trait" || q.kind === "lost" ? q.text : `${q.text} (${Math.min(have(q.kind), q.n)} of ${q.n} ${icon(q.kind)})`; return speak(P.name, [line], [...(ok ? [[q.kind === "trait" ? "🦖 Look at this one!" : q.kind === "lost" ? "🐣 Here's the baby" : `${icon(q.kind)} Give ${q.n}`, () => { if (q.kind !== "trait" && q.kind !== "lost") take(q.kind, q.n); give("egg", q.pay); s.req[k] = { rest: clock() + 0.7 }; s.met[k] += 3; s.done++; did("request"); speak(P.name, [["Thank you! You are the BEST!", "Ooga booga! That means thank you!", "Yay! Here, these eggs are for you."][Math.floor(Math.random() * 3)]], null, f); Sound.sparkle(); if (f) for (let i = 0; i < 6; i++) puff("heart", f.x + (Math.random() - 0.5) * 0.6, f.y + 1.7, f.z + (Math.random() - 0.5) * 0.6, { life: 1.4, size: 0.18, vy: 0.5, color: "#ff6a8a" }); save(); }]] : []), ...more, ...(ok ? [] : [["Something else", () => { const was = q.kind; for (let i = 0; i < 9 && s.req[k].kind === was; i++) s.req[k] = newRequest(k); if (s.req[k].kind === "lost") placeLost(s.req[k]); save(); talkTo(k); }]]), [ok ? "Later" : "👀 I'll look!", null]], f); }
  speak(P.name, [P.hi[Math.floor(Math.random() * P.hi.length)]], [...more, ["👋 Bye!", null]], f);
}
// The talking box at the bottom. lines: one at a time. choices: [[button, what it does]]
let talk = null;
export function speak(name, lines, choices, who) { talk = { name, lines, choices, who, i: 0 }; me.goal = null; showLine(); }
function showLine() {
  const el = $("talk"), t = talk; if (!t) { el.hidden = true; document.body.classList.remove("talking"); return; } document.body.classList.add("talking"); el.hidden = false; el.textContent = ""; const h = document.createElement("b"), p = document.createElement("p"), r = document.createElement("div"); h.textContent = t.name; p.textContent = t.lines[t.i]; r.className = "talk-row"; const last = t.i >= t.lines.length - 1, add = (label, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "talk-btn"; b.textContent = label; b.addEventListener("click", fn); r.append(b); };
  if (!last) add("Next ›", () => { t.i++; showLine(); Sound.tick(); }); else for (const [label, fn] of t.choices || [["👍", null]]) add(label, () => { talk = null; showLine(); Sound.pop(); if (fn) fn(); }); el.append(h, p, r); blip(t.name); const who = Object.values(PEOPLE).find((q) => q.name === t.name); say(t.lines[t.i], who ? who.voice : 1.08, 380);
}
export const talking = () => !!talk; export const hush = () => { talk = null; showLine(); };
function blip(name) { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 97; for (let i = 0; i < 5; i++) setTimeout(() => Sound.tone && Sound.tone({ f0: 220 + h * 3 + Math.random() * 90, dur: 0.07, type: "triangle", vol: 0.05 }), i * 85); }

// ---------- Places to look for things (explore.js fills these in) ----------
export const SPOT3 = { lost: () => null };      // where the lost baby is
export const look = { near: () => null, track: () => null, lens: () => null, lantern: () => null };
const near = (k) => look.near(k), trackSpot = () => look.track(), lensSpot = () => look.lens(), lanternSpot = () => look.lantern();

// ================================================================
//  THE SPARKLY TRAIL, AND THE QUEST BOX
// ================================================================
// The paths are like a connect-the-dots. This finds the shortest way along them.
const nodes = [], links = [];
{ const id = (p) => { let i = nodes.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 5); if (i < 0) { nodes.push([p[0], p[1]]); links.push([]); i = nodes.length - 1; } return i; }; for (const P of PATHS) for (let i = 1; i < P.length; i++) { const a = id(P[i - 1]), b = id(P[i]), d = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]); links[a].push([b, d]); links[b].push([a, d]); } }
function route(x, z, X1, Z1) {
  const straight = Math.hypot(X1 - x, Z1 - z); if (straight < 30) return [[x, z], [X1, Z1]]; const D = nodes.map(() => 1e9), from = nodes.map(() => -1), open = new Set(nodes.keys()); nodes.forEach((n, i) => { const d = Math.hypot(n[0] - x, n[1] - z); if (d < 70) D[i] = d * 1.25; }); if (D.every((d) => d > 1e8)) return [[x, z], [X1, Z1]];
  while (open.size) { let b = -1; for (const i of open) if (b < 0 || D[i] < D[b]) b = i; open.delete(b); if (D[b] > 1e8) break; for (const [j, d] of links[b]) if (D[b] + d < D[j]) { D[j] = D[b] + d; from[j] = b; } } let end = -1, best = straight * 1.5; nodes.forEach((n, i) => { const d = D[i] + Math.hypot(n[0] - X1, n[1] - Z1) * 1.25; if (d < best) { best = d; end = i; } }); const out = [[X1, Z1]]; while (end >= 0) { out.unshift(nodes[end]); end = from[end]; } out.unshift([x, z]);
  while (out.length > 2 && Math.hypot(out[2][0] - x, out[2][1] - z) < Math.hypot(out[2][0] - out[1][0], out[2][1] - out[1][1]) + 2) out.splice(1, 1); return out;
}
export const wayNow = (p) => way || route(me.x, me.z, p[0], p[1]);      // (hints.js sends extra sparkles along it)
let beam = null, way = null, wayT = 0, crumb = 0, slow = 0;
function trail(dt) {
  wayT -= dt; const st = nowStep(), p = st && !talk && party <= 0 && st.at ? st.at() : null; if (!p) { beam.visible = false; way = null; return; } const d = Math.hypot(p[0] - me.x, p[1] - me.z); if (wayT <= 0) { wayT = 0.8; way = d > 4 ? route(me.x, me.z, p[0], p[1]) : null; }
  beam.visible = d > 7 && me.mode !== "bird"; beam.position.set(p[0], heightAt(p[0], p[1]), p[1]); beam.material.opacity = (0.13 + Math.sin(slow * 2) * 0.03) * smooth(6, 16, d); beam.scale.set(1 + d * 0.006, 1, 1 + d * 0.006); crumb -= dt; if (!way || crumb > 0 || me.mode === "bird") return; crumb = 0.11; slow += 0.11;
  const go = ((slow * 5) % 15) + 1.6; let left = go; for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (left < l) { const t = left / l, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), y = floorAt(x, z, me.y + 1.5, 1.5); puff("sparkle", x + (Math.random() - 0.5) * 0.25, y + 0.22, z + (Math.random() - 0.5) * 0.25, { life: 1.5, size: 0.17, vy: 0.12, color: "#ffe27a", vr: 1 }); return; } left -= l; }
}
const qEl = $("quest"); let seenText = "", said = "";
export function drawQuest(flash) {
  if (!qEl || !W || window.BIRD3D.visit) return; const st = nowStep(); if (!st) return; const p = progress(st), t = st.text + (p && p[1] > 1 ? ` (${p[0]}/${p[1]}${st.need.unit || ""})` : ""), full = st.need.have ? Object.entries(st.need.have).map(([k, n]) => `${icon(k)} ${Math.min(n, have(k))}/${n}`).join("   ") : ""; const txt = (st.need.have ? st.text : t) + full; if (txt === seenText && !flash) return; seenText = txt;
  qEl.hidden = false; qEl.innerHTML = `<i>🔊</i><span><b></b><em></em></span>`; qEl.querySelector("b").textContent = st.need.have ? st.text : t; qEl.querySelector("em").textContent = full || (st.ch < 8 ? CHAPTERS[st.ch] : `Party ${S().year}: The Party of ${themeOf(S().year)}`); if (st.text !== said && document.body.classList.contains("playing")) { const first = said === ""; said = st.text; if (!talk) say(st.text, 1.08, first ? 1500 : 900); } if (flash) { qEl.classList.remove("new"); void qEl.offsetWidth; qEl.classList.add("new"); }
}
onBag.push(() => { check(); drawQuest(); });

// ---------- The journal ----------
export function openJournal() {
  const b = $("journalBody"), s = S(), cur = nowStep(), ch = cur ? cur.ch : 8; b.textContent = ""; const el = (tag, cls, text, to = b) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; to.append(e); return e; };
  // item slots: what you have, and some empty ones waiting to be filled
  const g = el("div", "slots"), mine = Object.keys(THINGS).filter((k) => have(k) > 0), many = Math.max(18, Math.ceil(mine.length / 9) * 9), note = el("p", "sheet-note slot-note", mine.length ? "Tap something to hear what it is." : "Your bag is empty. Go find sticks, stones and berries!");
  for (let n = 0; n < many; n++) { const k = mine[n], d = el(k ? "button" : "div", "slot", undefined, g); if (!k) continue; d.type = "button"; d.setAttribute("aria-label", `${nameOf(k)}: ${have(k)}`); el("i", "", icon(k), d); if (have(k) > 1) el("b", "", String(have(k)), d); d.addEventListener("click", () => { note.textContent = `${icon(k)} ${nameOf(k)}: ${have(k)}`; say(`${have(k)} ${nameOf(k)}`); Sound.tick(); }); }
  const asks = here().filter((k) => s.req[k] && !s.req[k].rest); if (asks.length) { el("h3", "", "Your tribe needs"); for (const k of asks) { const q = s.req[k], d = el("div", "ask" + (reqReady(q) ? " ok" : "")); el("b", "", PEOPLE[k].name, d); el("span", "", q.text, d); el("em", "", reqReady(q) ? "You have it! Go give it" : q.kind === "trait" || q.kind === "lost" ? "" : `${Math.min(q.n, have(q.kind))}/${q.n} ${icon(q.kind)}`, d); } }
  el("h3", "", "Your story"); CHAPTERS.forEach((c, i) => { const d = el("div", "chap" + (i < ch ? " did" : i === ch ? " now" : " later")); el("i", "", i < ch ? "⭐" : String(i + 1), d); el("b", "", i <= ch ? c : "?", d); if (i === ch) el("span", "", cur.text, d); if (i === ch && cur.tip) el("span", "tip", "💡 " + cur.tip, d); });
  for (let y = 2; y <= s.year; y++) { const d = el("div", "chap" + (y < s.year || ch < 8 ? " did" : " now")); el("i", "", y < s.year ? "⭐" : "🌟", d); el("b", "", `Party ${y}: The Party of ${themeOf(y)}`, d); if (y === s.year && cur) { el("span", "", cur.text, d); if (cur.tip) el("span", "tip", "💡 " + cur.tip, d); } } showSheet($("journal")); Sound.tick();
}

// ---------- OLD GRUMBLE'S HICCUPS ----------
// HIC! The ground wobbles, every dinosaur hops, and the volcano burps out a smoke ring.
let hicT = 25, shake = 0; export const cured = () => S().step > STEP.fair;
export function hiccup() {
  shake = 1; if (W.burp3) W.burp3(1); const d = document.createElement("div"); d.className = "hic"; d.textContent = "HIC!"; document.body.append(d); setTimeout(() => d.remove(), 1500);
  Sound.tone({ f0: 170, f1: 520, dur: 0.16, gain: 0.16, type: "triangle" }); setTimeout(() => { Sound.tone({ f0: 120, f1: 40, dur: 0.5, gain: 0.2 }); Sound.noise({ dur: 0.5, gain: 0.05, type: "lowpass", f: 160 }); }, 150);
  for (const c of farms[game.farm].birds) if (c.loc === "yard" && c.state !== "player" && c.state !== "carried" && c.z <= 0) c.vz = 120 + Math.random() * 60;
}
function grumble(dt, cam) {
  if (shake > 0) { shake = Math.max(0, shake - dt * 1.5); const q = shake * shake * 0.05; cam.position.y += Math.sin(shake * 40) * q; cam.position.x += Math.cos(shake * 33) * q * 0.6; }
  if (cured() || talk || openSheet || party > 0) return; hicT -= dt; if (hicT <= 0) { hicT = 70 + Math.random() * 60; hiccup(); }
}
// ---------- The ROAR party: everybody comes! ----------
let party = 0, sky3 = []; export const partying = () => party > 0;
export function festival() {
  party = 75; for (const f of folk.values()) f.spot = null; W.places.fair.still = false; toast("3... 2... 1... ROOOAR!", 3600); const roars = ["roar", "trumpet", "rumble", "grunt", "roar"]; for (let i = 0; i < 16; i++) setTimeout(() => Sound[roars[i % 5]] && Sound[roars[i % 5]](Math.random() - 0.5, 0.9, 0.7 + Math.random() * 0.6), 500 + i * 190); for (const b of beasts.values()) setTimeout(() => voice(b.c, 1), 600 + Math.random() * 2000);
  setTimeout(() => { shake = 1; if (W.burp3) W.burp3(12); }, 2600);      // ...and the volcano laughs out a rainbow
}
const rocket = () => { const F = SPOTS.fair, c = ["#ff6a5a", "#ffd24a", "#6ad0ff", "#9aff8a", "#ff8af0", "#ffffff"][Math.floor(Math.random() * 6)], x = F.x + (Math.random() - 0.5) * 46, z = F.z - 30 - Math.random() * 24, y = F.y + 24 + Math.random() * 16; for (let i = 0; i < 12; i++) puff("glow", x, F.y + (i / 12) * (y - F.y), z, { life: 0.3 + i * 0.05, size: 0.3, a: 0.5, color: "#ffe2a0" }); sky3.push([0.65, () => { const n = 64, big3 = 11 + Math.random() * 6; for (let i = 0; i < n; i++) { const q = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - q * q), a = i * 2.4; puff("glow", x, y, z, { vx: Math.cos(a) * r * big3, vy: q * big3 + 1, vz: Math.sin(a) * r * big3, grav: 3.6, life: 1.5 + Math.random() * 0.8, size: 1.7, color: i % 5 ? c : "#ffffff", bright: 1 }); } Sound.noise && !Sound.muted && boom(); }]); };
function boom() { const S3 = Sound, c = S3.ctx; if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.5); g.gain.setValueAtTime(0.28, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7); o.connect(g).connect(S3.master); o.start(t); o.stop(t + 0.75); }

// ================================================================
//  EVERY FRAME
// ================================================================
export function startStory(world) {
  W = world; W.boom3 = drum; beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 60, 20, 12, true).translate(0, 30, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd75a").multiplyScalar(3.2), vertexColors: true, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); { const q = beam.geometry.attributes.position, c = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) c.fill(Math.pow(1 - q.getY(i) / 60, 1.6), i * 3, i * 3 + 3); beam.geometry.setAttribute("color", new THREE.BufferAttribute(c, 3)); } beam.visible = false; world.scene.add(beam);
  world.things.push((add) => {
    const st = nowStep(), P = POST(); if (!st || window.BIRD3D.visit) return;
    if (st.need.act) { const p = st.at(), y = floorAt(p[0], p[1], me.y + 1, 1), dark = !st.need.night || game.time > 0.74 || game.time < 0.01, can = (!st.need.cost || canPay(st.need.cost)) && dark; add(p[0], y + 0.9, p[1], 0.8, can ? st.need.act : !dark ? "🌙 Wait until it's dark" : `Needs ${costText(st.need.cost)}`, () => { if (!can) { if (!dark) toast("The party starts when it is dark. You can nap in your bed!", 3000); else drawQuest(true); return; } if (st.need.letter) { speak("The painting", PAINTING, [["🦖 I will help!", () => finish(st)]]); return; } const go3 = () => { if (st.need.cost && !pay(st.need.cost)) return; building(p, () => finish(st), !!st.need.cost); }; if (st.puzzle && S().pz !== st.i) { openPuzzle(st.puzzle[0], { title: st.puzzle[1], why: st.puzzle[2], done: () => { S().pz = st.i; save(); }, closed: go3 }); return; } go3(); }, st.r || 2.5, { first: 4, ride: !st.need.letter }); }
    if (fixed("mill") && Math.hypot(me.x - 84, me.z + 116) < 8) add(84, W.places.windmill.position.y + 1.6, -116, 1.6, "🥁 Boom! Boom! Boom!", drum, 4.6);
    for (const k of here()) { const f = folk.get(k), p = f ? [f.x, f.z] : P[k]; if (Math.hypot(p[0] - me.x, p[1] - me.z) < 14 && !talk) add(p[0], heightAt(p[0], p[1]) + 1.2, p[1], 0.5, `💬 ${PEOPLE[k].name}`, () => talkTo(k), 2.6, { first: 0.6, ride: true }); }
  });
}
// Boom! Boom! Boom!  The sticks hit the big drum
function drum() { const D = W.places.windmill; D.hit(); [0, 380, 760].forEach((t, i) => setTimeout(() => { Sound.tone({ f0: i === 2 ? 130 : 105, f1: 42, dur: 0.55, gain: 0.3 }); Sound.noise({ dur: 0.12, gain: 0.09, type: "lowpass", f: 500 }); for (let q = 0; q < 8; q++) puff("note", D.position.x + (Math.random() - 0.5) * 3, D.position.y + 3.2, D.position.z + (Math.random() - 0.5) * 3, { life: 1.3, size: 0.3, vy: 1.4, color: "#ffe9a0" }); }, t)); for (const c of farms[game.farm].birds) if (c.loc === "yard") c.watch = 2; }
// Hammering, dust and a flash: then it's fixed!
function building(p, then, hammer) { if (!hammer) { then(); return; } me.reach = 2.2; let i = 0; const go = () => { Sound.thunk && Sound.thunk(); for (let q = 0; q < 9; q++) puff("dust", p[0] + (Math.random() - 0.5) * 5, heightAt(p[0], p[1]) + Math.random() * 2, p[1] + (Math.random() - 0.5) * 5, { life: 1.1, size: 0.5, grow: 0.8, a: 0.5, color: "#d8c4a0" }); if (++i < 7) setTimeout(go, 260); else then(); }; go(); }
let reqT = 0;
export function updateStory(dt, cam, night, on) {
  if (!W) return; if (on && !window.BIRD3D.visit) grumble(dt, cam); busy = Math.max(0, busy - dt); reqT -= dt; if (reqT <= 0) { reqT = 1; if (on) { refresh(); check(); drawQuest(); } } if (on) trail(dt); else beam.visible = false;
  const P = POST(), F = SPOTS.fair; here().forEach((k, i) => {
    let p = P[k]; if (party > 0) { const a = (i / 7) * Math.PI - 0.2; p = [F.x + Math.cos(a) * 6, F.z + 9 + Math.sin(a) * 4]; } const far = Math.hypot(p[0] - me.x, p[1] - me.z); let f = folk.get(k); if (far > 75) { if (f) { f.P.group.visible = false; } if (!f) return; } if (!f) { f = { P: buildPerson(PEOPLE[k].look), x: p[0], z: p[1], face: 0, wave: 0, seen: 0, ph: i * 1.7 }; W.scene.add(f.P.group); folk.set(k, f); f.tag = bubble(); W.scene.add(f.tag); }
    f.P.group.visible = far < 75; const dx = p[0] - f.x, dz = p[1] - f.z, d = Math.hypot(dx, dz); let sp = 0; if (d > 30) { f.x = p[0]; f.z = p[1]; } else if (d > 0.3) { sp = 1.7; f.x += (dx / d) * sp * dt; f.z += (dz / d) * sp * dt; f.face = turn3(f.face, Math.atan2(dx, dz), dt * 6); } f.y = floorAt(f.x, f.z, heightAt(f.x, f.z) + 1, 1); const near3 = Math.hypot(me.x - f.x, me.z - f.z); if (!sp && near3 < 9) { f.face = turn3(f.face, Math.atan2(me.x - f.x, me.z - f.z), dt * 3); if (!f.seen) { f.wave = 2; f.seen = 1; } } else if (near3 > 22) f.seen = 0; f.wave = Math.max(0, f.wave - dt); const hop = party > 0 ? Math.abs(Math.sin(f.ph + performance.now() * 0.006)) * 0.12 : 0; f.P.group.position.set(f.x, f.y + hop, f.z); f.P.group.rotation.y = f.face + (party > 0 ? Math.sin(performance.now() * 0.003 + f.ph) * 0.5 : 0); posePerson(f.P, { speed: sp, wave: f.wave > 0 || (party > 0 && Math.sin(performance.now() * 0.002 + f.ph) > 0.2) ? 1 : 0 }, dt);
    const q = S().req[k], st = nowStep(), need = st.need.talk === k, show = need || (q && !q.rest); f.tag.visible = !!show && f.P.group.visible && party <= 0; if (show) { f.tag.material.map = tagTex(need || reqReady(q) ? "!" : "?"); f.tag.position.set(f.x, f.y + 1.72 * f.P.k + 0.12 + Math.sin(performance.now() * 0.003) * 0.04, f.z); }
  });
  sky3 = sky3.filter((b) => (b[0] -= dt) > 0 || (b[1](), false));   // rockets that are ready to burst
  if (party > 0) { party -= dt; if (Math.random() < dt * 1.1) rocket(); if (Math.random() < dt * 3) { const a = Math.random() * TAU; puff("lantern", F.x + Math.cos(a) * 16, F.y + 2, F.z + Math.sin(a) * 16, { life: 9, size: 0.5, vy: 1.3, vx: 0.3, color: "#ffb45a", bright: 1 }); } }
}
const turn3 = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
const tags = {}; function tagTex(t) { if (tags[t]) return tags[t]; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); g.fillStyle = t === "!" ? "#f2b632" : "#fffaf0"; g.beginPath(); g.arc(64, 54, 46, 0, TAU); g.moveTo(48, 92); g.lineTo(64, 122); g.lineTo(80, 92); g.fill(); g.fillStyle = "#4a3420"; g.font = "900 74px ui-rounded, Nunito, system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, 64, 58); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return (tags[t] = x); }
const bubble = () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex("?"), transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.scale.setScalar(0.42); return s; };
export { damp, clamp, walkTo3, sky3, V3 };
