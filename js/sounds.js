/*
  ================================================================
   sounds.js — REAL ANIMAL SOUNDS
  ================================================================
  Nobody has ever heard a dinosaur! But dinosaurs are related to birds
  and crocodiles, so movie makers mix up the voices of real animals. We
  did the same thing:
    ROAR     a bison + a grizzly bear + an elk + an alligator, slowed down
    grunt    a bison and a pig frog
    rumble   a cow, very slow, and an elk
    trumpet  an elk or a donkey, blown through a long pretend crest
    chirp    a crane, a water bird and a raven
    peep     grizzly bear cubs (for the babies)

  The sound files are in the snd folder. Want to change how deep an
  animal sounds? Change the "pitch" numbers at the bottom: smaller is
  deeper, bigger is squeakier.

  If a file can't be opened, nothing breaks: the game goes back to the
  sounds that game.js makes out of math.
*/
// name of the sound: how many different recordings there are of it
const CLIPS = { roar: 3, grunt: 4, rumble: 3, trumpet: 3, chirp: 4, peep: 3 };
const LOUD = { roar: 0.62, grunt: 0.5, rumble: 0.55, trumpet: 0.45, chirp: 0.34, peep: 0.34 };
const ready = {}, last = {}; let going = 0, loading = false;

// Open all the files, a few at a time, as soon as sound is allowed (that's after the first tap)
async function load() {
  const c = Sound.ctx; if (loading || !c) return; loading = true; const jobs = []; for (const k in CLIPS) for (let i = 1; i <= CLIPS[k]; i++) jobs.push([k, i]);
  const worker = async () => { while (jobs.length) { const [k, i] = jobs.shift(); try { const r = await fetch(`./snd/${k}${i}.aac`); if (!r.ok) continue; const data = await r.arrayBuffer(), b = await new Promise((yes, no) => { const p = c.decodeAudioData(data, yes, no); if (p && p.catch) p.catch(no); }); (ready[k] = ready[k] || []).push(b); } catch (e) { /* the old sound will play instead */ } } };
  await Promise.all([worker(), worker(), worker()]);
}
export const loaded = () => Object.fromEntries(Object.entries(ready).map(([k, v]) => [k, v.length]));

// Play one. It picks a different recording than last time. It answers false if there isn't one, so the old sound can play.
export function play(name, pan = 0, vol = 1, rate = 1) {
  const L = ready[name], c = Sound.ctx; if (!c || !L || !L.length) return false; if (Sound.muted || going > 7) return true;
  let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === last[name]) i = (i + 1) % L.length; last[name] = i;
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = L[i]; s.playbackRate.value = Math.min(2, Math.max(0.5, rate * (0.95 + Math.random() * 0.1))); g.gain.value = (LOUD[name] || 0.5) * vol; s.connect(g); Sound.out(g, pan); going++; s.onended = () => { going--; }; s.start(); return true;
}
// Put a recording in place of one of the math sounds. how: turns what the old sound was given into [pan, loudness, pitch]
function swap(name, clip, how) { const old = Sound[name]; if (!old) return; Sound[name] = function (...a) { if (!play(clip, ...how(...a))) old.apply(this, a); }; }
const deep = (p) => 0.58 + p * 0.55;      // a giant (0.65) sounds huge, a little dinosaur (1) sounds smaller
for (const k of ["roar", "grunt", "rumble", "trumpet", "chirp"]) swap(k, k, (pan = 0, v = 1, pitch = 1) => [pan, v, deep(pitch)]);
swap("peep", "peep", (pan = 0, v = 1, pitch = 1) => [pan, v, 0.55 + pitch * 0.5]);
const unlock = Sound.unlock; Sound.unlock = function (...a) { const r = unlock.apply(this, a); if (this.ctx && !loading) setTimeout(load, 400); return r; };
