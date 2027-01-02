/*
  ================================================================
   map.js — THE PAINTED MAP
  ================================================================
  This paints the whole valley from above, like a cave painting. Tap a
  place to go there. The little caveman is you, and the star is the
  next thing in your story.

  Nobody drew this map by hand. It looks at how high the ground is, one
  spot at a time, and picks a color. So if you change the land in
  world.js, the map changes too!
*/
import { heightAt, waterAt, forestAt, FARM_SPOTS, SPOTS, PATHS, GAME_SPOTS, clamp, lerp } from "./world.js";
import { me } from "./player.js";
import { nowStep } from "./story.js";
import { say } from "./say.js";
import { G } from "./games.js";

const X0 = -254, X1 = 266, Z0 = -262, Z1 = 198, WW = X1 - X0, HH = Z1 - Z0;      // the part of the world you can see on the map
// picture, name, which spot in world.js it is, and a nudge [right, down] so the buttons don't sit on top of each other
const PLACES = [["🏠", "My Cave", "farmhouse", -38, -22], ["🦕", "Giant Cave", "redbarn", 8, -34], ["🥚", "Market", "market", -24, 38], ["🦖", "Dino Show", "fair", 16, 6]];
let painted = null;
function paint() {
  const c = document.createElement("canvas"); c.width = WW; c.height = HH; const g = c.getContext("2d"), im = g.createImageData(WW, HH), d = im.data;
  for (let j = 0; j < HH; j++) for (let i = 0; i < WW; i++) {
    const x = X0 + i, z = Z0 + j, h = heightAt(x, z), w = waterAt(x, z), sun = clamp(1 + (h - heightAt(x + 2, z + 2)) * 0.13, 0.62, 1.3); let r, gr, b;
    if (w > h) { const deep = clamp((w - h) / 4); r = lerp(112, 62, deep); gr = lerp(166, 118, deep); b = lerp(170, 140, deep); }
    else { const f = forestAt(x, z), up = clamp((h - 22) / 34), low = clamp((3 - h) / 2); r = lerp(158, 92, f); gr = lerp(158, 116, f); b = lerp(84, 62, f); r = lerp(r, 168, up); gr = lerp(gr, 146, up); b = lerp(b, 120, up); r = lerp(r, 216, low); gr = lerp(gr, 190, low); b = lerp(b, 134, low); r *= sun; gr *= sun; b *= sun; }
    const k = (j * WW + i) * 4; d[k] = r; d[k + 1] = gr; d[k + 2] = b; d[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); g.strokeStyle = "#ead2a0"; g.lineWidth = 3.4; g.lineCap = g.lineJoin = "round";
  for (const P of PATHS) { g.beginPath(); P.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0] - X0, p[1] - Z0)); g.stroke(); }
  return c;
}
const at = (e, x, z) => { e.style.left = (clamp((x - X0) / WW, 0.03, 0.97) * 100) + "%"; e.style.top = (clamp((z - Z0) / HH, 0.05, 0.95) * 100) + "%"; };
function pin(box, cls, emoji, name, x, z, tap) {
  const b = document.createElement(tap ? "button" : "div"); b.className = "pin " + cls; b.innerHTML = "<i></i><span></span>"; b.firstChild.textContent = emoji; b.lastChild.textContent = name; if (tap) { b.type = "button"; b.addEventListener("click", tap); } else b.setAttribute("aria-hidden", "true"); at(b, x, z); box.append(b); return b;
}
window.renderMap = function () {
  const box = document.getElementById("mapGrid"); box.textContent = ""; box.className = "map-box"; if (!painted) painted = paint();
  const c = document.createElement("canvas"); c.width = WW; c.height = HH; c.getContext("2d").drawImage(painted, 0, 0); box.append(c);
  for (const id of FARM_ORDER) {
    const F = FARMS[id], open = farms[id].unlocked, S = FARM_SPOTS[id];
    pin(box, "valley" + (open ? "" : " shut"), open ? F.emoji : "🔒", F.name, S.x, S.z, () => { if (open) window.travelTo(id); else { const t = `${F.name} is still closed. Follow your story to open it!`; toast(t, 2600); say(t); } });
  }
  for (const [emoji, name, k, right, down] of PLACES) pin(box, "place", emoji, name, SPOTS[k].x + right, SPOTS[k].z + down, () => { hideSheet(); window.BIRD3D.goSpot(k); });
  for (const g of G.list) { const s = GAME_SPOTS[g.spot]; pin(box, "game", g.emoji, "", s.x - (g.id === "hide" ? 26 : 0), s.z + (g.id === "hide" ? 4 : 0), () => { hideSheet(); window.BIRD3D.goGame(g); }).setAttribute("aria-label", g.name); }
  // If you or the star are right at a place that got nudged, nudge them too
  const near = (x, z) => { const q = PLACES.find(([, , k]) => Math.hypot(SPOTS[k].x - x, SPOTS[k].z - z) < 20); return q ? [x + q[3], z + q[4]] : [x, z]; };
  const st = nowStep(), p = st && st.at ? st.at() : null; if (p) pin(box, "star", "⭐", "", ...near(p[0], p[1]));
  pin(box, "you", me.mode === "ride" ? "🦕" : "🧒", "", ...near(me.x, me.z));
};
