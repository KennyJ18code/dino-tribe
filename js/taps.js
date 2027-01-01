/*
  ================================================================
   taps.js — BUTTONS THAT ALWAYS WORK
  ================================================================
  A web page only counts a tap as a "click" if ONE finger is on the
  screen and it holds very still. But kids rest a thumb on the arrows
  and a hand on the glass! So we watch each finger ourselves. If a
  finger goes down on a button and comes up near it, that's a press,
  no matter what the other fingers are doing.
*/
const SLIDE = 34;                       // how far a finger may slide and still count, in dots
const down = new Map(); let done = [];      // fingers on buttons right now, and presses we already counted
const stop = (e) => e.preventDefault();

addEventListener("pointerdown", (e) => {
  if (e.pointerType === "mouse" || !e.target.closest) return; const b = e.target.closest("button"); if (b) down.set(e.pointerId, { b, x: e.clientX, y: e.clientY });
}, true);
addEventListener("pointercancel", (e) => down.delete(e.pointerId), true);      // (the finger was scrolling the page)
addEventListener("pointerup", (e) => {
  const q = down.get(e.pointerId); if (!q) return; down.delete(e.pointerId);
  if (q.b.disabled || !q.b.isConnected || Math.hypot(e.clientX - q.x, e.clientY - q.y) > SLIDE) return;
  done = done.filter((d) => e.timeStamp - d.t < 800); done.push({ t: e.timeStamp, x: e.clientX, y: e.clientY }); q.b.click();
});
// The page may send its own click for the same press a moment later. Don't count it twice
addEventListener("click", (e) => {
  if (!e.isTrusted || e.detail === 0) return; const i = done.findIndex((d) => e.timeStamp - d.t < 800 && Math.hypot(d.x - e.clientX, d.y - e.clientY) < SLIDE + 10); if (i >= 0) { done.splice(i, 1); e.stopImmediatePropagation(); e.preventDefault(); }
}, true);

// Two fingers would zoom the whole page in, and then nothing is where it should be
for (const t of ["gesturestart", "gesturechange"]) document.addEventListener(t, stop, { passive: false });
document.addEventListener("dblclick", stop);

// ---------- If something goes wrong, remember it, and keep playing ----------
const KEY = "dinofarm.oops"; let n = 0;
export const troubles = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } };
export function oops(where, e) {
  if (n++ > 20) return; console.warn(where, e); const text = `${where}: ${(e && (e.stack || e.message)) || e}`.slice(0, 400), L = troubles(); if (L.some((q) => q.text === text)) return;
  L.push({ when: new Date().toLocaleString(), text }); try { localStorage.setItem(KEY, JSON.stringify(L.slice(-5))); } catch (x) { /* storage is full */ }
}
addEventListener("error", (e) => oops("page", e.error || e.message)); addEventListener("unhandledrejection", (e) => oops("promise", e.reason));
// Do one part of the game. If it breaks, the other parts keep going
export const safely = (where, f) => { try { return f(); } catch (e) { oops(where, e); } };

// A busy iPad sometimes throws the 3D picture away. Save, wait for it to come back, and if it doesn't, start the page again
export function watchPicture(cv, keep) {
  let timer = 0; cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); oops("picture", "the iPad ran out of room for the 3D picture"); keep(); timer = setTimeout(() => location.reload(), 4000); });
  cv.addEventListener("webglcontextrestored", () => clearTimeout(timer));
}
