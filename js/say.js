/*
  ================================================================
   say.js — READING OUT LOUD
  ================================================================
  The game reads every step and everything people say, so you can play
  even if you can't read yet. You can turn it off in Settings.
  (The voice is already inside your iPad or phone. It works offline.)
*/
const KEY = "dinofarm.read"; let on = true; try { on = localStorage.getItem(KEY) !== "off"; } catch (e) { /* storage is off */ }
export const reading = () => on;
export function setReading(v) { on = v; try { localStorage.setItem(KEY, v ? "on" : "off"); } catch (e) { /* storage is off */ } if (!v) quiet(); }
export const quiet = () => { try { speechSynthesis.cancel(); } catch (e) { /* no voice here */ } };
// Take out the little pictures, or the voice would say "sauropod emoji"
const plain = (t) => t.replace(/[\p{Extended_Pictographic}\uFE0F\u200D✉✓›▲◆]/gu, " ").replace(/\s+/g, " ").trim();
// pitch: 1 is normal, higher is a squeaky kid, lower is a big deep voice
export function say(text, pitch = 1.08, wait = 0) {
  if (!on || !text || (typeof game !== "undefined" && game.muted) || !("speechSynthesis" in window)) return; const words = plain(text); if (!words) return;
  clearTimeout(say.t); say.t = setTimeout(() => { quiet(); const u = new SpeechSynthesisUtterance(words); u.rate = 0.95; u.pitch = Math.min(1.15, Math.max(0.9, pitch)); u.lang = "en-US"; const v = speechSynthesis.getVoices().filter((q) => /^en[-_]US/i.test(q.lang)); const nice = v.find((q) => /samantha|ava|allison|aria|jenny|google us/i.test(q.name)); if (nice) u.voice = nice; speechSynthesis.speak(u); }, wait);
}
addEventListener("pagehide", quiet); document.addEventListener("visibilitychange", () => { if (document.hidden) quiet(); });
