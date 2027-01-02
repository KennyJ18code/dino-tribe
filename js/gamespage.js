/*
  ================================================================
   gamespage.js — ALL THE MINI GAMES ON ONE PAGE
  ================================================================
  The Games page in the bag. It shows your stars, your prizes, and a
  button that takes you right to each game.
*/
import { G, memory, won } from "./games.js";
import { say } from "./say.js";
const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; to.append(e); return e; };
export function openGames() {
  const b = document.getElementById("gamesBody"), W3 = won(); b.textContent = ""; const list = el("div", "game-list", undefined, b);
  for (const g of G.list) {
    const m = memory(g.id), c = el("div", "game-card", undefined, list); el("i", "", g.emoji, c); el("b", "", g.name, c); const s = el("span", "", "⭐".repeat(m.stars || 0) + "☆".repeat(3 - (m.stars || 0)), c); s.setAttribute("aria-label", `${m.stars || 0} of 3 stars`);
    // its three prizes: a hat, a toy, and something huge (gray until you win it)
    const row = el("em", "prizes", undefined, c); [g.hat, g.toy, g.big].forEach((p, i) => { const s = el("i", (i === 2 ? "huge" : "") + (W3[p[0]] ? "" : " off"), p[1], row); s.setAttribute("aria-label", p[2] + (W3[p[0]] ? ", you won it" : ", not won yet")); }); if (!W3[g.big[0]]) el("small", "", "⭐⭐⭐", row);
    const go = el("button", "buy", "Go!", c); go.type = "button"; go.setAttribute("aria-label", `Go to ${g.name}`); go.addEventListener("click", () => { hideSheet(); window.BIRD3D.goGame(g); });
  }
  say("Pick a game!");
  window.showSheet(document.getElementById("games"));
}
