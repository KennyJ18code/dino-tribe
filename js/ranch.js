/*
  ================================================================
   ranch.js — BUTTONS AND CARDS FOR ANIMALS, COOKING AND SLEEPING
  ================================================================
  livestock.js decides how the animals act. This file is what you see
  when you tap one, when June shows you who needs a home, when you cook,
  and when you go to bed.
*/
import { clamp, heightAt, SPOTS } from "./world.js";
import { KINDS3, herd, beasts, addAnimal, roomLeft, homeList, makeBaby, ready3, isLittle, grown, wordFor, coatOf, genesOf, petBeast, feedBeast, babyShape, snacksLeft, gather3, mount, dismount, rideAlong, hearts, voice, loveUp, homes } from "./livestock.js";
import { makeAnimal } from "./animals.js";
import { trustOf } from "./hooks.js";
import { rigs } from "./flock.js";
import { puff } from "./fx.js";
import { me, walkTo3 } from "./player.js";
import { X, clock, give, take, have, canPay, pay, costText, icon, THINGS, pop } from "./bag.js";
import { did, fixed, S, STEP, speak, talking } from "./story.js";

const $ = (id) => document.getElementById(id), el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (to) to.append(e); return e; };
const btn = (cls, icon3, text, fn) => { const b = el("button", cls); b.type = "button"; b.innerHTML = `<i>${icon3}</i><span></span>`; b.lastChild.textContent = text; b.addEventListener("click", fn); return b; };
let W = null, chosen = null, baby = null;

// ---------- Where they live ----------
const barnSpot = (id, name, place, s, room) => ({ id, name, room, ready: () => fixed(id === "redbarn" ? "barn" : "oldbarn"), px: s.x, pz: s.z + 27, r: 20, get stalls() { const B = place(); return (B.stalls || []).map((q) => { const p = B.at(q[0], 0, q[1]); return [p.x, p.z]; }); }, get door() { const p = place().at(0, 0, 1.2); return [p.x, p.z]; }, get out() { const p = place().at(0, 0, 5); return [p.x, p.z]; }, inside: (x, z) => { const [a, b] = place().local(x, z); return Math.abs(a) < place().S.o.w / 2 && b < 0.3 && b > -place().S.o.d; } });
export function startRanch(world) {
  W = world; homeList.push(barnSpot("redbarn", "the big cave", () => W.places.redbarn, SPOTS.redbarn, 16), barnSpot("oldbarn", "the cave in the woods", () => W.places.oldbarn, SPOTS.oldbarn, 12), { id: "range", name: "the range", room: 0, ready: () => herd().some((c) => c.kind === "stegosaurus"), px: SPOTS.range.x, pz: SPOTS.range.z, r: 20 });
  W.beasts = beasts; W.openHerdShop = openHerdShop; W.growUp = askGrow; W.openCook = openCook; W.sleep = sleep; W.place3 = (c, x, z) => { c.at = [x, z]; c.spot = KINDS3[c.kind].wild ? "range" : "oldbarn"; }; W.dismount = () => { dismount(); W.hud(); }; W.onTap.push(tapBeast); W.things.push(near3);
}
// ---------- Tap an animal ----------
function beastAt(x, y) { let best = null, bd = 1e9; for (const b of beasts.values()) { if (!b.A.group.visible || b.state === "ride") continue; const d = W.cam.position.distanceTo(b.A.group.position); if (d > 40) continue; const s = W.onScreen(b.x, b.y + b.A.height * 0.55, b.z), r = Math.max(30, (b.A.height * 0.75 * innerHeight) / (2 * Math.tan((W.cam.fov * Math.PI) / 360) * d)), m = Math.hypot(s.x - x, s.y - y); if (s.front && m < r && d < bd) { bd = d; best = b; } } return best; }
function tapBeast(x, y) { if (me.mode !== "walk") return false; const b = beastAt(x, y); if (!b) { if (chosen) pickBeast(null); return false; } W.select(null); pickBeast(b); if (Math.hypot(b.x - me.x, b.z - me.z) > 3) go(b, () => {}); return true; }
const go = (b, then) => { const r = 1.5 + b.A.height * (b.little ? 1.1 : 0.75); b.held = Math.max(b.held || 0, 4); if (Math.hypot(b.x - me.x, b.z - me.z) < r + 0.7) { then(); return; } walkTo3(b.x, b.z, r, () => { b.held = Math.max(b.held || 0, 3); if (Math.hypot(b.x - me.x, b.z - me.z) < r + 1.4) then(); else go(b, then); }); };
function near3(add) { if (me.mode !== "walk") return; for (const b of beasts.values()) { if (Math.hypot(b.x - me.x, b.z - me.z) > 4 + b.A.height) continue; const K = KINDS3[b.c.kind], r = !window.BIRD3D.visit && ready3(b.c), g = !window.BIRD3D.visit && isLittle(b.c) && hasSnack(); add(b.x, b.y + b.A.height * 0.6, b.z, b.A.height * 0.5, r ? giveText(b.c) : g ? `🌿 Feed ${b.c.name} to GROW` : `🖐️ Pet ${b.c.name}`, () => { pickBeast(b); if (r) help(b); else if (g) { feedBeast(b); setTimeout(() => chosen === b && pickBeast(b), 150); } else petBeast(b); }, 1.9 + b.A.height * (b.little ? 1.25 : 0.7), { first: r ? 0.2 : -0.5 }); } }
const giveText = (c) => { const g = KINDS3[c.kind].gives; return g === "fruit" ? `🥭 Pick fruit with ${c.name}` : g === "fluff" ? `☁️ Brush ${c.name}` : `🦴 Dig with ${c.name}`; };
const help = (b) => { const was = b.c.given; gather3(b); if (b.c.given !== was) did("gather3"); setTimeout(() => chosen === b && pickBeast(b), 900); };
export function pickBeast(b) {
  chosen = b; const bar = $("birdBar"); bar.textContent = ""; bar.hidden = !b; if (!b) return; const c = b.c, K = KINDS3[c.kind], head = el("div", "bird-head", undefined, bar); el("b", "", c.name, head); if (isLittle(c)) el("span", "grow3", undefined, head).append(...[0, 1, 2, 3, 4, 5].map((i) => { const e = el("i"); if (i < 6 - snacksLeft(c)) e.className = "on"; return e; })); const t = el("span", "trust", undefined, head); t.setAttribute("role", "img"); t.setAttribute("aria-label", `Loves you ${Math.round(c.love * 100)} percent`); for (let i = 0; i < 5; i++) el("i", "", undefined, t).style.setProperty("--f", clamp(c.love * 5 - i) * 100 + "%");
  const row = el("div", "acts", undefined, bar), again = () => setTimeout(() => chosen === b && pickBeast(b), 150); row.append(btn("act", "🖐️", "Pet", () => go(b, () => { petBeast(b); again(); })), btn("act" + (isLittle(c) ? " be" : ""), "🌿", isLittle(c) ? "Feed to GROW" : "Feed", () => go(b, () => { feedBeast(b); again(); }))); if (K.gives && !isLittle(c)) row.append(btn("act" + (ready3(c) ? " be" : ""), icon(K.gives), K.verb, () => go(b, () => help(b)))); if (K.ride && !isLittle(c)) row.append(btn("act be", "🦖", "Ride", () => go(b, () => { if (mount(b)) { pickBeast(null); W.hud(); toast("Hold on tight! Push far to run. Tap 🦖 to ROAR!", 3000); } })));
  row.append(btn("act", b.follow ? "✋" : "👣", b.follow ? "Stay" : "Follow me", () => { b.follow = !b.follow; b.t = 0; Sound.pop(); toast(b.follow ? `${c.name} will follow you` : `${c.name} will stay here`, 1400); pickBeast(b); })); row.append(btn("act", "📖", "Card", () => openStock(c)));
}
// ---------- A picture of an animal ----------
const shots = new Map();
function photo(cv, kind, look, key) { cv.width = 300; cv.height = 240; const g = cv.getContext("2d"); let p = shots.get(key); if (!p) { const A = makeAnimal(kind, look, 0.4, { baby: /true$/.test(key), k: 1 }); p = document.createElement("canvas"); p.width = 300; p.height = 240; W.photo(p, A); A.dispose(); shots.set(key, p); } g.drawImage(p, 0, 0); }

// ---------- An animal's card: its name, its genes, and babies ----------
function openStock(c) {
  const b = $("stockBody"), K = KINDS3[c.kind], L = coatOf(c); b.textContent = ""; const top = el("div", "stock-top", undefined, b), cv = el("canvas", "stock-pic", undefined, top), info = el("div", "stock-info", undefined, top); photo(cv, c.kind, L, c.id + babyShape(c)); const nm = el("input", "stock-name", undefined, info); nm.value = c.name; nm.maxLength = 14; nm.setAttribute("aria-label", "Name"); nm.addEventListener("change", () => { c.name = nm.value.trim().slice(0, 14) || c.name; save(); });
  el("p", "stock-breed", `${c.breed} ${K.name}${isLittle(c) ? ` · ${snacksLeft(c)} more ${snacksLeft(c) === 1 ? "snack" : "snacks"} to be a giant` : ""}`, info); el("p", "sheet-note", `${wordFor(c)}${c.ped ? ` · Dad: ${c.ped[0]}, Mom: ${c.ped[1]}` : ""}`, info); const f = K.breeds[c.breed]; if (f) el("p", "stock-fact", "💡 " + f[2], b);
  el("h3", "", "Paint inside", b); const gs = el("div", "gene-row", undefined, b), P = c.geno.paint.map((q) => PAINTS[q + q]); P.forEach((p, n) => { const d = el("span", "gene", undefined, gs); el("b", "", n ? "From Dad" : "From Mom", d); const i = el("i", "", p.name, d); i.style.background = p.base; i.style.color = p.name === "White" || p.name === "Yellow" ? "#3a2a1a" : "#fff"; i.style.padding = "2px 10px"; i.style.borderRadius = "9px"; });
  el("p", "sheet-note", P[0] === P[1] ? `${P[0].name} and ${P[1].name.toLowerCase()} make ${c.breed.toLowerCase()}.` : `${P[0].name} + ${P[1].name.toLowerCase()} = ${PAINTS[paintKey(c.geno.paint)].name.toLowerCase()}!`, b); if (!isLittle(c)) { el("h3", "", "Have a baby", b); const mates = herd().filter((m) => m.kind === c.kind && m.sex !== c.sex && !isLittle(m)), row = el("div", "acts", undefined, b); if (!mates.length) el("p", "sheet-note", `${c.name} needs a grown-up ${K.words[c.sex === "f" ? 1 : 0]} to have a ${K.words[2]} with.`, row); const mom = c.sex === "f" ? c : null; for (const m of mates) { const M = mom || m, D = mom ? m : c; row.append(btn("act", "💕", `with ${m.name}`, () => { if (M.due) { toast(`${M.name} is already having a ${K.words[2]}!`, 2000); return; } if (c.love < 0.4 || m.love < 0.4) { toast(`They need to trust you more first. ${c.love < 0.4 ? c.name : m.name} would love some pets and snacks!`, 2800); return; } if (roomLeft() < K.room) { toast("The cave is full! Build another big cave to make room.", 2400); return; } M.due = clock() + 0.6; M.dadId = D.id; hideSheet($("stock")); Sound.sparkle(); const q = beasts.get(M.id); if (q) hearts(q, 9); toast(`${M.name} is going to have a ${K.words[2]}! Check back soon.`, 2800); save(); })); } }
  if (herd().length > 1) { const r = el("div", "acts", undefined, b); let sure = false; const x = btn("act", "🏡", `Find ${c.name} a new home`, () => { if (!sure) { sure = true; x.lastChild.textContent = "Are you sure? Tap again"; return; } const i = herd().indexOf(c); if (i >= 0) herd().splice(i, 1); pickBeast(null); hideSheet($("stock")); give("egg", Math.round(KINDS3[c.kind].price * 0.3) + 10); toast(`${c.name} went to live in the next valley. They'll wave to you!`, 3200); save(); }); r.append(x); } showSheet($("stock"));
}

// ---------- A little dinosaur from your pens becomes a GIANT ----------
const hasSnack = () => ["fern", "lettuce", "carrot", "fruit", "corn", "pumpkin"].some((k) => have(k));
function askGrow(c) {
  const kind = kindOf(c), K = KINDS3[kind]; if (!K) return;
  if (!fixed("barn")) { toast("Giants need a giant cave to live by. Help Roka open it! 🪨", 3000); return; }
  if (trustOf(c) < 0.34) { toast(`${c.name} is a little shy. Pet and feed first! 💛`, 2800); return; }
  if (F.birds.filter((b) => !b.leaving).length < 2) { toast(`${c.name} is the only one in this pen. Hatch a friend first!`, 3000); return; }
  if (roomLeft() < K.room) { toast("Your caves are full of giants! Build a small cave to make room.", 3200); return; }
  speak(c.name, [`Do you want ${c.name} to grow into a GIANT?`], [["🦕 Yes! GROW!", () => growUp(c)], ["Not yet", null]]);
}
let fresh = null;      // the one that just left the pen: open its buttons as soon as its new body is ready
function growUp(c) {
  const kind = kindOf(c), r = rigs.get(c.id); if (!r || !F.birds.includes(c) || c.loc !== "yard" || roomLeft() < KINDS3[kind].room) return; const p = r.rig.group.position, geno = JSON.parse(JSON.stringify(genoOf(c)));
  // Out of the pen, and into the herd. It keeps its name, its colors, its hat and how much it loves you
  F.birds = F.birds.filter((b) => b !== c); if (hatchMom === c) hatchMom = null; if (hatchDad === c) hatchDad = null; if (cardBird === c) hideSheet(); W.select(null);
  const n = addAnimal(kind, colorWords(kind, geno)[0], isMaleSex(c.sex) ? "m" : "f", { geno, name: c.name, love: Math.max(0.4, trustOf(c)), born: clock(), raised: 1, hat: c.hat || null, at: [p.x, p.z] }), home = homeList.find((h) => h.ready() && h.room - herd().filter((o) => o !== n && o.spot === h.id).reduce((s, o) => s + KINDS3[o.kind].room, 0) >= KINDS3[kind].room); if (home) n.spot = home.id;
  for (let i = 0; i < 26; i++) puff("sparkle", p.x + (Math.random() - 0.5) * 2, p.y + Math.random() * 1.6, p.z + (Math.random() - 0.5) * 2, { life: 1.3, size: 0.22, vy: 0.7, color: "#fff2b8", vr: 2 });
  if (!hasSnack()) give("fern", 2); did("adopt"); Sound.sparkle(); toast(`${n.name} is ready to grow! Feed snacks and watch!`, 3600); updateHud(); save(); fresh = n.id;
}
// Roka tells you about it, the first time somebody is ready
function tellMe() {
  if (X().toldGrow || !fixed("barn") || me.mode !== "walk" || me.held || talking() || window.BIRD3D.visit || document.querySelector(".sheet:not([hidden])") || document.body.classList.contains("building")) return; const c = F.birds.find((b) => b.growth >= 1 && b.loc === "yard" && trustOf(b) >= 0.34); if (!c || F.birds.length < 2) return;
  X().toldGrow = 1; speak("Roka", ["Hey! Did you know? Little dinosaurs can grow into GIANTS!", `Tap ${c.name}. Then tap the star!`]); save();
}

// ---------- June knows who needs a home ----------
function openHerdShop() {
  const b = $("herdBody"); b.textContent = ""; const room = roomLeft(); el("p", "sheet-note", room > 1 ? "Who would you like to bring home? You can ride every one of them!" : "Your caves are full! Build another big cave to make room.", b); const done = S().step; for (const kind in KINDS3) { const K = KINDS3[kind]; if (kind === "trex" && done <= STEP.fixOld) continue; const L = Object.entries(K.breeds).filter(([, v]) => v[1] > 0); if (!L.length) continue; const h = el("h3", "", `${K.emoji} ${K.name}`, b); void h; const g = el("div", "grid", undefined, b); for (const [br, v] of L) { const d = el("div", "item", undefined, g), cv = el("canvas", "shop-pic", undefined, d); photo(cv, kind, dinoLook(kind, genesOf(kind, br), false), kind + br); el("h3", "", `${br} ${K.name}`, d); el("p", "stock-fact", v[2], d); const price = first() ? 0 : v[1], r = el("div", "acts", undefined, d); for (const [sex, w] of [["f", K.words[0]], ["m", K.words[1]]]) { const q = btn("act be", "🥚", `${price || "Free"} · ${w}`, () => { if (roomLeft() < K.room) { toast("Your caves are full. You can build another one!", 2400); return; } if (have("egg") < price) { toast(`You need ${price} eggs`, 1600); return; } const gift = !price; if (price) take("egg", price); if (gift) X().gift3 = 1; const c = addAnimal(kind, br, sex, { love: 0.3 }); c.at = [SPOTS.redbarn.x + Math.random() * 5 - 2, SPOTS.redbarn.z + 12 + Math.random() * 3]; c.spot = "redbarn"; did("adopt"); hideSheet($("herd")); Sound.fanfare(); voice(c); toast(`${c.name} the ${wordFor(c)} is waiting by the big cave!`, 3000); save(); }); r.append(q); } } } showSheet($("herd"));
}
const first = () => !X().gift3;        // the very first one is a present from June

// ---------- Cooking ----------
const RECIPES = { bread: [{ corn: 2, egg: 1 }, "Cornbread"], salad: [{ lettuce: 2, tomato: 1, carrot: 1 }, "Garden salad"], jam: [{ berry: 4 }, "Berry jam"], smoothie: [{ fruit: 2 }, "Fruit smoothie"], pie: [{ pumpkin: 1, egg: 2, fruit: 1 }, "Pumpkin pie"], cake: [{ strawberry: 3, egg: 3, fruit: 1 }, "Strawberry cake"], scarf: [{ fluff: 2 }, "Scarf (knitting, not cooking!)"] }, VALUE = { bread: 14, salad: 16, jam: 12, smoothie: 12, pie: 22, cake: 30, scarf: 16 };
function openCook() { const b = $("cookBody"); b.textContent = ""; for (const k in RECIPES) { const [c, n] = RECIPES[k], ok = canPay(c), d = el("div", "ask" + (ok ? " ok" : ""), undefined, b); el("b", "", `${THINGS[k][0]} ${n}`, d); el("span", "", Object.entries(c).map(([q, m]) => `${icon(q)} ${Math.min(have(q), m)}/${m}`).join("   "), d); const r = el("div", "acts", undefined, d); if (ok) r.append(btn("act be", "🍳", "Make it", () => { pay(c); hideSheet($("cook")); me.reach = 3; let i = 0; const go2 = () => { Sound.tick(); if (++i < 7) setTimeout(go2, 260); else { give(k, 1); did("cook"); Sound.sparkle(); toast(`Fresh ${n.toLowerCase().replace(" (knitting, not cooking!)", "")}! Mmm.`, 2000); } }; go2(); })); if (have(k)) r.append(btn("act", "🥚", `Sell one for ${VALUE[k]}`, () => { take(k); give("egg", VALUE[k]); openCook(); Sound.pop(); })); } showSheet($("cook")); }

// ---------- Good night! ----------
function sleep() {
  // Like Minecraft: you can sleep at night or in a thunderstorm, and the rain is gone when you wake up.
  if (me.held) return; const day = game.time > 0.06 && game.time < 0.7; if (day && !isStorming()) { speak("Your bed", ["It's still daytime. Do you want to nap until the sun goes down?"], [["😴 Nap", () => snooze(0.77, "The sun is going down 🌙")], ["Not now", null]]); return; }
  snooze(0.07);
}
function snooze(until, say) {
  Sound.sleepy && Sound.sleepy(0); W.blink(() => { let left = (((until - game.time) % 1) + 1) % 1; while (left > 0) { const hop = dayStep(5); left -= hop; game.time += hop; if (game.time >= 1) { game.time -= 1; game.day++; game.stats.seasons[SEASONS[seasonIndex()].id] = true; } for (const id of FARM_ORDER) if (farms[id].unlocked) simulateFarm(id, 5); } Object.assign(weather, { left: 0, storm: 0, next: Math.max(weather.next, 600) }); updateHud(); save(); toast(say || ["Good morning! ☀️", "Rise and shine! ☀️", "ROAR! Good morning! 🦖"][Math.floor(Math.random() * 3)], 2400); Sound.crow && Sound.crow(0); }, 900);
}
// ---------- Every frame ----------
let t = 0, rode = 0;
export function updateRanch(dt) {
  if (fresh && beasts.has(fresh)) { const b = beasts.get(fresh); fresh = null; b.follow = true; pickBeast(b); }
  if (me.mode === "ride") { rideAlong(dt); rode += me.real * dt; if (rode > 2) { did("ride", rode); rode = 0; } } t -= dt; if (t > 0) return; t = 1; tellMe(); if (chosen && (!herd().includes(chosen.c) || Math.hypot(chosen.x - me.x, chosen.z - me.z) > 26)) pickBeast(null); else if (chosen && beasts.get(chosen.c.id) !== chosen) chosen = beasts.get(chosen.c.id) || null;
  for (const m of [...herd()]) if (m.due && clock() > m.due) { const d = herd().find((q) => q.id === m.dadId); m.due = 0; if (!d) continue; const c = makeBaby(m, d), b = beasts.get(m.id); if (b) { c.at = [b.x + 1, b.z + 0.5]; hearts(b, 10); } c.spot = m.spot; baby = c; Sound.fanfare(); toast(`💛 ${m.name} had a baby ${KINDS3[m.kind].words[2]}! It's a ${c.breed} named ${c.name}.`, 4200); did("babyanimal"); save(); }
}
void loveUp; void homes; void heightAt; void pop; void baby;
