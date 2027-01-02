/*
  ================================================================
   hints.js — "WHAT DO I DO NOW?"
  ================================================================
  Tap the mission at the top of the screen and a card opens. It tells
  you what to do, what you still need, and which way to go. "Show me"
  turns you around so you're looking the right way.

  The hint for each step is written in story.js, right next to the step
  (look for  hint: ). If a step doesn't have one, this file makes one up
  from what the step needs.
*/
import { clamp, SPOTS } from "./world.js";
import { nowStep, progress, asking, reqReady, PEOPLE, talking, look, wayNow } from "./story.js";
import { X, have, canPay, icon, nameOf } from "./bag.js";
import { me } from "./player.js";
import { puff } from "./fx.js";
import { floorAt } from "./kit.js";
import { say } from "./say.js";
const $ = (id) => document.getElementById(id);
// Where do you find things?
const WHERE = {
  wood: "Sticks are under the trees! Walk close and press the big button.", stone: "Stones are in the grass and by the rocky hills. Walk close and press the big button.",
  fluff: "Fluff comes from the fuzzy giant with the long claws. Stand by it and press the big button.", fruit: "Your long neck giants pick fruit from high trees. Stand by one and press the big button.", fern: "Ferns grow in the shade under big trees.", fossil: "Your giant Triceratops digs up fossils! Some are on the ground, far away.",
  veg: "Grow food in your garden! Plant seeds, give them water, and pick them when they are big.", berry: "Berries grow on bushes. Look for the blue dots!", mushroom: "Mushrooms grow in the shade under trees.", shell: "Shells are on the sand by the water.", egg: "Look in the nests, and in the tall grass!",
  carrot: "Plant carrots in your garden.", corn: "Plant corn in your garden.", tomato: "Plant tomatoes in your garden.", pumpkin: "Plant pumpkins in your garden.", strawberry: "Plant strawberries in your garden.", sunflower: "Plant sunflowers in your garden.", lettuce: "Plant lettuce in your garden.", potato: "Plant potatoes in your garden.",
  pie: "Cook a pie at the fire in your cave.", smoothie: "Make a smoothie from 2 fruits in your cave.", bread: "Cook bread at the fire in your cave.", salad: "Make a salad in your cave.", jam: "Cook 4 berries at the fire in your cave.", cake: "Cook a cake at the fire in your cave.", scarf: "Make a scarf from 2 fluff in your cave.",
};
const box = document.createElement("div"); box.id = "hintCard"; box.className = "glass hint-card"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Hint"); document.body.append(box);
let W = null, open = false, t = 0, step = null, turn = null, arrow = null, far = null, startX = 0, startZ = 0;

const costOf = (st) => st.need.have || st.need.cost || null, missing = (st) => Object.entries(costOf(st) || {}).filter(([k, n]) => have(k) < n);
// The words on the card
export function hintFor(st = nowStep()) {
  const n = st.need, miss = missing(st);
  if (n.ev === "request") { const q = asking(); if (q) return q.q.kind === "puzzle" ? `${q.name} has a puzzle for you! Go see them!` : reqReady(q.q) ? `${q.name} is waiting! You have it. Go give it to them!` : q.q.kind === "trait" || q.q.kind === "lost" ? `${q.name} says: ${q.q.text}` : `${q.name} needs ${q.q.n} ${nameOf(q.q.kind).toLowerCase()} ${icon(q.q.kind)}. You have ${have(q.q.kind)}. ${WHERE[q.q.kind] || ""}`; }
  if (miss.length && !(typeof st.hint === "string" && n.have)) return WHERE[miss[0][0]] || `Look for ${nameOf(miss[0][0]).toLowerCase()}.`;
  if (n.night && !(game.time > 0.74 || game.time < 0.01)) return "It is not dark yet. Take a nap in your bed, or go play!";
  if (st.hint) return typeof st.hint === "function" ? st.hint() : st.hint; if (st.tip) return st.tip;
  if (n.ev === "babyanimal") return "Tap a giant and press Card. Press Have a baby. Then wait for your baby giant!";
  if (n.talk) return `See the big ! sign? Walk there and tap the person to talk.`;
  if (n.act) return "You have everything! Walk to the gold light and press the big button!";
  if (n.reach) return "Follow the sparkles to the gold light!";
  return "Follow the sparkles!";
}
// Where to go: the step knows, or we look for the closest thing you still need
export function goal(st = nowStep()) {
  const m = missing(st)[0], ev = st.need.ev, close = (L) => L.sort((a, b) => Math.hypot(a[0] - me.x, a[1] - me.z) - Math.hypot(b[0] - me.x, b[1] - me.z))[0] || null;
  if (m) { const q = ["milk", "fruit", "wool", "fluff"].includes(m[0]) ? [SPOTS.redbarn.x, SPOTS.redbarn.z + 12] : look.near(m[0]); if (q) return q; }
  const p = st.at ? st.at() : null; if (p) return p;
  if (ev === "ride" && me.mode !== "ride") return close([...W.beasts.values()].filter((b) => b.c.love >= 0.35 && !b.little).map((b) => [b.x, b.z]));      // your closest friend to ride
  if (ev === "harvest" || (m && m[0] === "veg")) return close((X().built || []).filter((b) => b.k === "bed").map((b) => [b.x, b.z])); return null;
}

const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; to.append(e); return e; };
const btn = (cls, emoji, text, fn, to) => { const b = el("button", cls, undefined, to); b.type = "button"; el("i", "", emoji, b); el("span", "", text, b); b.addEventListener("click", fn); return b; };
export function openHint() {
  const st = nowStep(); if (!st || talking()) return; open = true; t = 0; step = st; startX = me.x; startZ = me.z; box.textContent = ""; box.hidden = false; $("quest").classList.add("asked"); document.body.classList.add("asking");
  const x = el("button", "hc-x", "✕", box); x.type = "button"; x.setAttribute("aria-label", "Close"); x.addEventListener("click", () => { closeHint(); Sound.tick(); });
  el("b", "", st.text, box); const words = hintFor(st); el("p", "", words, box);
  const cost = costOf(st); if (cost) { const r = el("div", "hc-need", undefined, box); for (const [k, n] of Object.entries(cost)) el("span", have(k) >= n ? "ok" : "", `${icon(k)} ${Math.min(n, have(k))} of ${n}${have(k) >= n ? " ✓" : ""}`, r); } else { const p = progress(st); if (p && p[1] > 1) el("span", "", `${p[0]} of ${p[1]}${st.need.unit || ""}`, el("div", "hc-need", undefined, box)); }
  const p = goal(st); arrow = far = null; if (p) { const r = el("div", "hc-way", undefined, box); arrow = el("i", "", "⬆", r); far = el("span", "", "", r); aim(p); }
  const row = el("div", "hc-acts", undefined, box); if (p && me.mode !== "bird") btn("act be", "👣", "Show me!", () => { showWay(); closeHint(); }, row); btn("act", "🔊", "Again", () => say(words), row);
  Sound.tick(); say(words);
}
export function closeHint() { if (!open) return; open = false; box.hidden = true; $("quest").classList.remove("asked"); document.body.classList.remove("asking"); }
// The arrow points the way, and turns as you turn
function aim(p) { const dx = p[0] - me.x, dz = p[1] - me.z, d = Math.hypot(dx, dz), a = Math.atan2(-dx, -dz) - me.yaw; arrow.style.transform = `rotate(${-a}rad)`; far.textContent = d < 5 ? "You are there!" : `${d < 20 ? Math.round(d) : Math.round(d / 10) * 10} steps that way`; }
// Look toward it, and send sparkles along the path
function showWay() {
  const p = goal(); if (!p) return; const way = wayNow(p), q = way.find((w) => Math.hypot(w[0] - me.x, w[1] - me.z) > 6) || p; me.goal = null; turn = { to: Math.atan2(me.x - q[0], me.z - q[1]), t: 0 }; Sound.sparkle(); let left = 0, n = 0;
  for (let i = 1; i < way.length && n < 46; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], l = Math.hypot(bx - ax, bz - az); for (; left < l && n < 46; left += 1.1, n++) { const x = ax + ((bx - ax) * left) / l, z = az + ((bz - az) * left) / l, y = floorAt(x, z, me.y + 1.5, 1.5); setTimeout(() => puff("sparkle", x, y + 0.35, z, { life: 2.4, size: 0.34, vy: 0.25, color: "#ffe27a", vr: 1.5 }), 300 + n * 45); } left -= l; }
}
export function startHints(world) {
  W = world; if (window.BIRD3D.visit) return; $("quest").setAttribute("aria-label", "What do I do now?"); $("quest").addEventListener("click", () => { if (open) closeHint(); else openHint(); });
  world.ticks.push((dt) => {
    if (turn) { turn.t += dt; const d = Math.atan2(Math.sin(turn.to - me.yaw), Math.cos(turn.to - me.yaw)); me.yaw += d * Math.min(1, dt * 5); me.pitch += (-0.1 - me.pitch) * Math.min(1, dt * 4); if (Math.abs(d) < 0.02 || turn.t > 1.6) turn = null; }
    if (!open) return; t += dt; if (nowStep() !== step && nowStep().text !== step.text || talking() || openSheet || document.body.classList.contains("gaming") || document.body.classList.contains("building") || (t > 6 && Math.hypot(me.x - startX, me.z - startZ) > 14)) { closeHint(); return; } const p = arrow && goal(step); if (p) aim(p);
  });
}
void clamp; void W; void canPay; void PEOPLE;
