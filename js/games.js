/*
  ================================================================
   games.js — THE MINI GAMES
  ================================================================
  Every mini game has a place in the world, a sign, and somebody
  standing next to it. Walk up, press the button, and it starts.

  This file does everything the games have in common: the signs, the
  Stop button, the stars, and the prizes. Each game has its own file
  (they all start with "g-"). A game is a list of things like this:

    id, emoji, name      what it's called
    spot                 which place in GAME_SPOTS (world.js) it's at
    sign: [x, z, turn]   where its sign stands, counted from that place
    who                  how the person looks    host: their name
    hi                   what they say           win: the title when you finish
    hat, toy             the two prizes: [name in the game's lists, emoji, what it's called]
    build(k, S)          the things that always stand there
    start(pick)          get ready              tick(dt)   about 60 times a second
    stop()               clean up               press(key) a button went down

  A game ends by calling finish({ stars, text, score }). Nobody ever
  loses! You always get at least one star and some eggs.
*/
import { toggle, mode } from "./build.js";
import * as THREE from "../lib/three.module.js";
import { GAME_SPOTS, SPOTS, heightAt, clamp, damp, TAU } from "./world.js";
import { Kit, V3, floorAt } from "./kit.js";
import { put } from "./carpenter.js";
import { signBoard } from "./places.js";
import { buildPerson, posePerson, CHOICES } from "./people.js";
import { me, setLook, putDown, letGo } from "./player.js";
import { puff } from "./fx.js";
import { X, give } from "./bag.js";
import { speak, big, did, talking } from "./story.js";
import { dismount } from "./livestock.js";

export const G = { list: [], now: null, t: 0, world: null, say: () => {} };
export const playing = () => G.now;
export const addGame = (g) => { G.list.push(g); return g; };
export const memory = (id) => { const a = X().games || (X().games = {}); return a[id] || (a[id] = { n: 0, stars: 0 }); };      // what you did in each game
export const won = () => X().won || (X().won = {});                // the prizes you have
const $ = (id) => document.getElementById(id), make = (tag, id, to = document.body) => { const e = document.createElement(tag); e.id = id; to.append(e); return e; };

// ================================================================
//  THE SCREEN WHILE YOU PLAY
// ================================================================
const pad = make("div", "gamePad"), bar = make("div", "gameBar"), info = make("div", "gameInfo", bar), out = make("button", "gameStop"), keyBox = make("div", "gameKeys"), cry = make("div", "shout");
pad.hidden = bar.hidden = out.hidden = keyBox.hidden = true; out.type = "button"; out.innerHTML = "<i>✖</i><span>Stop</span>"; out.addEventListener("click", () => { Sound.pop(); leave(true); }); cry.setAttribute("role", "status");
export const show = (html) => { if (info.innerHTML !== html) info.innerHTML = html; };
export function shout(text, ms = 1100) { cry.textContent = text; cry.className = ""; void cry.offsetWidth; cry.className = "on"; clearTimeout(shout.t); shout.t = setTimeout(() => { cry.className = ""; }, ms); }
// ● ● ○ ○  how many you have so far
export const dots = (n, all, full, empty = "·") => `<b class="g-dots">${Array.from({ length: all }, (_, i) => `<i class="${i < n ? "got" : ""}">${i < n ? full : empty}</i>`).join("")}</b>`;

// Big buttons. hold.left is true for as long as a finger is on the button named "left"
export const hold = {}; const fingers = new Map();
function held() { for (const k in hold) hold[k] = false; for (const k of fingers.values()) hold[k] = true; for (const b of keyBox.children) b.classList.toggle("on", !!hold[b.dataset.key]); }
export function buttons(list) {      // [[key, picture, words, where it goes]]
  keyBox.textContent = ""; fingers.clear(); for (const k in hold) delete hold[k]; keyBox.hidden = !list.length;
  for (const [key, pic, word, where] of list) { const b = document.createElement("button"); b.type = "button"; b.dataset.key = key; b.className = "g-key " + where; b.innerHTML = `<i>${pic}</i>${word ? `<span>${word}</span>` : ""}`; b.setAttribute("aria-label", word || key); keyBox.append(b); }
}
const keyAt = (x, y) => { const e = document.elementFromPoint(x, y), b = e && e.closest && e.closest(".g-key"); return b ? b.dataset.key : null; };
const press = (k) => { if (G.now && G.now.press && !talking()) G.now.press(k); };
keyBox.addEventListener("pointerdown", (e) => { const b = e.target.closest(".g-key"); if (!b) return; e.preventDefault(); fingers.set(e.pointerId, b.dataset.key); held(); press(b.dataset.key); });
addEventListener("pointermove", (e) => { if (!fingers.has(e.pointerId)) return; const k = keyAt(e.clientX, e.clientY); if (k && k !== fingers.get(e.pointerId)) { fingers.set(e.pointerId, k); held(); press(k); } });      // (slide from one button to another)
const lift = (e) => { if (fingers.delete(e.pointerId)) held(); };
addEventListener("pointerup", lift, true); addEventListener("pointercancel", lift, true); addEventListener("blur", () => { fingers.clear(); held(); });
for (const t of ["touchend", "touchcancel"]) addEventListener(t, (e) => { if (!e.touches.length && fingers.size) { fingers.clear(); held(); } }, { capture: true, passive: true });      // no fingers on the glass? Then nothing is held
addEventListener("keydown", (e) => { if (!G.now || e.repeat || (e.target.closest && e.target.closest("input, textarea"))) return; if (e.key === " " || e.key.toLowerCase() === "e") press("go"); if (e.key >= "1" && e.key <= "9") press(e.key); });

// Fingers on the picture itself, for games where you touch things. Each finger tells the game where it is.
const P = (e) => { const r = pad.getBoundingClientRect(); return [e.clientX, e.clientY, r]; };
let finger = null;
pad.addEventListener("pointerdown", (e) => { e.preventDefault(); finger = e.pointerId; try { pad.setPointerCapture(finger); } catch (_) { /* fine */ } if (G.now && G.now.down) G.now.down(...P(e)); });
pad.addEventListener("pointermove", (e) => { if (!G.now) return; if (e.pointerId === finger) { if (G.now.drag) G.now.drag(...P(e)); } else if (finger === null && e.pointerType === "mouse" && G.now.hover) G.now.hover(...P(e)); });
for (const t of ["pointerup", "pointercancel"]) pad.addEventListener(t, (e) => { if (e.pointerId !== finger) return; finger = null; if (G.now && G.now.up) G.now.up(...P(e)); });
// Where does a finger at (x, y) touch a flat sheet? point: any spot on the sheet, n: which way the sheet faces
const rayD = V3(), rel = V3();
export function touchAt(x, y, point, n) {
  const cam = G.world.cam, h = G.world.renderer.domElement.clientHeight || innerHeight; cam.updateMatrixWorld(); rayD.set((x / innerWidth) * 2 - 1, -(y / h) * 2 + 1, 0.5).unproject(cam).sub(cam.position).normalize();
  const k = rayD.dot(n); if (Math.abs(k) < 1e-4) return null; const t = rel.copy(point).sub(cam.position).dot(n) / k; return t > 0 ? cam.position.clone().addScaledVector(rayD, t) : null;
}

// ================================================================
//  STARTING AND STOPPING
// ================================================================
export function begin(g, pick) {
  if (G.now || me.mode === "bird") return; if (me.held) putDown(); G.world.select(null); letGo(); me.goal = null; me.sit = 0; G.now = g; G.t = 0; G.back = { x: me.x, z: me.z, yaw: me.yaw };
  document.body.classList.add("gaming"); document.body.classList.toggle("g-walk", !!g.walk); document.body.classList.toggle("g-jump", !!g.jump); bar.hidden = out.hidden = false; pad.hidden = !g.touch; show(""); buttons([]);
  Sound.unlock(); g.start(pick); if (g.how) { toast(g.how, 4200); G.say(g.how); } G.world.hud();
}
// Put everything back the way it was. early: you pressed Stop
export function leave(early) {
  const g = G.now; if (!g) return; if (g.stop) g.stop(!!early); G.now = null; me.rail = me.stage = me.railJump = null; me.hop = 0; me.vy = 0; document.body.classList.remove("gaming", "g-walk", "g-jump"); bar.hidden = out.hidden = pad.hidden = true; finger = null; buttons([]); cry.className = ""; letGo();
  if (!g.walk || early) { const s = stations.get(g), h = s.host, x = h.x + Math.sin(h.face) * 2.6, z = h.z + Math.cos(h.face) * 2.6; if (me.mode !== "ride") Object.assign(me, { x, z, y: floorAt(x, z, heightAt(x, z) + 1, 1), yaw: h.face, face: h.face + Math.PI, speed: 0, ground: true, deep: 0 }); me.pitch = -0.1; me.camD = 3; me.eyeY = me.y; }
  if (early) toast("Come back and play any time!", 1800); G.world.hud(); save();
}
const EGGS = [0, 4, 7, 10];
export function finish({ stars = 1, text = "", score, low }) {
  const g = G.now; if (!g) return; stars = clamp(Math.round(stars), 1, 3); leave(false); const m = memory(g.id), first = !m.n; m.n++; const record = score !== undefined && (m.best === undefined || (low ? score < m.best : score > m.best)); if (record) m.best = score; m.stars = Math.max(m.stars, stars);
  give("egg", EGGS[stars], true); did("game"); big("⭐".repeat(stars), g.win || "Hooray!", text + (record && !first ? " That's your best ever!" : ""), { egg: EGGS[stars] });
  // Prizes! A hat the first time you finish, and something to build when you get 3 stars (or finish 3 times)
  const W3 = won(); let prize = null; if (g.hat && !W3[g.hat[0]]) { W3[g.hat[0]] = 1; prize = () => speak(g.host, [`You won a prize! It's a ${g.hat[2]}!`], [[`${g.hat[1]} Put it on!`, () => wear(g.hat[0])], ["Later", null]], stations.get(g).host); }
  // 3 stars? Then you win the plans for something HUGE (see big.js). Keep playing and you'll get it anyway
  else if (g.big && !W3[g.big[0]] && (m.stars >= 3 || m.n >= 8)) { W3[g.big[0]] = 1; prize = () => speak(g.host, [`WOW! What a score! You won a ${g.big[2]}! It's HUGE!`], [["🔨 Build it!", () => { mode.cat = "prize"; toggle(true); }], [`${g.big[1]} Later`, null]], stations.get(g).host); }
  else if (g.toy && !W3[g.toy[0]]) { W3[g.toy[0]] = 1; prize = () => speak(g.host, [`Wow! Now you can build a ${g.toy[2]}! Look in the Prizes part of your build box.`], [[`${g.toy[1]} Thank you!`, null]], stations.get(g).host); }
  if (prize) setTimeout(() => { if (!G.now && !talking() && !openSheet) prize(); }, 4900); save();
}
function wear(hat) { const F3 = window.BIRD3D.farmer, i = CHOICES.hat.indexOf(hat); if (i < 0) return; F3.look = { ...(F3.look || {}), hat: i }; window.BIRD3D.keep(); setLook(G.world.scene, F3.look); me.third = true; me.yaw = me.face; me.pitch = -0.08; Sound.sparkle(); for (let i2 = 0; i2 < 14; i2++) puff("sparkle", me.x + (Math.random() - 0.5), me.y + 1 + Math.random() * 0.6, me.z + (Math.random() - 0.5), { life: 1, size: 0.16, vy: 0.5, color: "#fff2b8", vr: 2 }); }

// ================================================================
//  THE SIGNS, AND THE PEOPLE NEXT TO THEM
// ================================================================
const stations = new Map();
export const hostOf = (g) => stations.get(g).host;
function emojiSprite(t) { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); g.beginPath(); g.arc(64, 64, 60, 0, TAU); g.fillStyle = "#fff6dc"; g.fill(); g.lineWidth = 7; g.strokeStyle = "#e08a2a"; g.stroke(); g.font = "74px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#222"; g.fillText(t, 64, 70); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.scale.setScalar(1.1); return s; }
function build(g) {
  const s = GAME_SPOTS[g.spot], k = new Kit(), S = { walls: [], floors: [] }; if (g.build) g.build(k, S); const B = put(G.world.scene, k, S, s.x, s.z, { y: heightAt(s.x, s.z) });
  // the sign: two posts with a board
  const [sx, sz, turn] = g.sign, q = new Kit(); for (const x of [-1.5, 1.5]) q.cyl("wood", 0.1, 0.085, 2.5, x, -0.3, 0, { color: "#7a5a3c", sides: 9 }); q.box("wood", 3.3, 0.12, 0.14, 0, 2.05, 0, { color: "#8a6a48" }); const sign = q.glue(), board = signBoard(`${g.emoji} ${g.name}`, 2.9, 0.62), x = s.x + sx, z = s.z + sz; board.position.set(0, 1.62, 0.07); sign.add(board); sign.position.set(x, heightAt(x, z), z); sign.rotation.y = turn; G.world.scene.add(sign);
  const hx = x + Math.cos(turn) * 2.3 + Math.sin(turn) * 0.5, hz = z - Math.sin(turn) * 2.3 + Math.cos(turn) * 0.5, body = buildPerson(g.who), tag = emojiSprite(g.emoji); G.world.scene.add(body.group, tag);
  const host = { P: body, x: hx, z: hz, y: heightAt(hx, hz), face: turn, home: turn, wave: 0, tag }; stations.set(g, { B, host }); if (g.built) g.built(B); return stations.get(g);
}
function ask(g) {
  const h = hostOf(g), m = memory(g.id); h.wave = 1.5; const extra = g.choices ? g.choices() : [["▶️ Play!", null]];
  speak(g.host, [m.n ? g.again || g.hi : g.hi], [...extra.map(([label, pick]) => [label, () => begin(g, pick)]), ["👋 Not now", null]], h);
}
export function startGames(world) {
  G.world = world; if (window.BIRD3D.visit) return;
  world.things.push((add) => { for (const [g, s] of stations) { const h = s.host; if (Math.hypot(h.x - me.x, h.z - me.z) < 14 && !talking()) add(h.x, h.y + 1.2, h.z, 0.6, `${g.emoji} ${g.name}`, () => ask(g), 3.2, { first: 0.8, ride: true }); if (g.extra && !talking()) g.extra(add); } });
  world.ticks.push(tick); world.goGame = (g) => { const s = GAME_SPOTS[g.spot], t = g.sign[2], x = s.x + g.sign[0], z = s.z + g.sign[1]; return [x + Math.cos(t) * 2 + Math.sin(t) * 3.2, z - Math.sin(t) * 2 + Math.cos(t) * 3.2, t]; };      // right in front of the person by the sign
}
let t0 = 0;
function tick(dt, night) {
  t0 -= dt; if (t0 <= 0) { t0 = 0.5; for (const g of G.list) { const s = GAME_SPOTS[g.spot]; if (!stations.has(g) && Math.hypot(me.x - s.x, me.z - s.z) < 150) { build(g); break; } } }
  for (const [g, s] of stations) {
    const h = s.host, d = Math.hypot(me.x - h.x, me.z - h.z), on = d < 75; h.P.group.visible = on; h.tag.visible = on && !G.now && !talking(); if (s.B.obj) s.B.obj.visible = d < 260; if (g.always) g.always(dt, d, night); if (!on) continue;
    h.wave = Math.max(0, h.wave - dt); if (d < 9 && d > 6.5 && h.wave <= 0 && !h.said) { h.said = 1; h.wave = 2; } if (d > 20) h.said = 0; const to = d < 9 ? Math.atan2(me.x - h.x, me.z - h.z) : h.home; h.face += Math.atan2(Math.sin(to - h.face), Math.cos(to - h.face)) * Math.min(1, dt * 4);
    h.P.group.position.set(h.x, h.y, h.z); h.P.group.rotation.y = h.face; posePerson(h.P, { speed: 0, wave: h.wave > 0 ? 1 : 0, look: 0 }, dt); h.tag.position.set(h.x, h.y + 1.75 * h.P.k + 0.55 + Math.sin(performance.now() * 0.002) * 0.06, h.z);
  }
  if (G.now && !talking()) { G.t += dt; G.now.tick(dt, night); }
}
// Little helpers the games share
export const party = (x, y, z, n = 30, wide = 2) => { for (let i = 0; i < n; i++) puff("confetti", x + (Math.random() - 0.5) * wide, y + Math.random() * 1.2, z + (Math.random() - 0.5) * wide, { life: 2.4, size: 0.1, vy: 1.2, grav: 1.6, vx: (Math.random() - 0.5) * 2, vz: (Math.random() - 0.5) * 2, vr: 5, color: ["#f2c14e", "#e8556a", "#5aa8e0", "#7ac46a", "#b46ad8"][i % 5] }); };
export const shine3 = (x, y, z, n = 8, color = "#fff2b8") => { for (let i = 0; i < n; i++) puff("sparkle", x + (Math.random() - 0.5) * 0.9, y + (Math.random() - 0.3) * 0.8, z + (Math.random() - 0.5) * 0.9, { life: 0.8, size: 0.2, vy: 0.7, vx: (Math.random() - 0.5) * 1.5, vz: (Math.random() - 0.5) * 1.5, color, vr: 2 }); };
export const ding = (n = 0) => Sound.tone({ type: "triangle", f0: 523.25 * Math.pow(2, n / 12), dur: 0.22, gain: 0.11 });
// 3... 2... 1... GO!   then() happens on GO
export function countdown(then) { const g = G.now; [["3", 0], ["2", 800], ["1", 1600], ["GO!", 2400]].forEach(([t, ms]) => setTimeout(() => { if (G.now !== g) return; shout(t, 760); Sound.tone({ type: "triangle", f0: t === "GO!" ? 880 : 440, dur: t === "GO!" ? 0.5 : 0.18, gain: 0.13 }); G.say(t); if (t === "GO!") then(); }, ms)); }
export const clockText = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
// The person who's playing, in games where you stay in one spot and the camera watches
export function stage(o) { me.stage = o; me.speed = 0; me.sit = 0; }
export { dismount, damp, SPOTS };
