/*
  ================================================================
   rails.js — RIDING AROUND A TRACK
  ================================================================
  Used by the races. Your animal runs by itself. You only steer to the
  left and the right (and jump, if the game has jumping).

    s: how many meters along the track you are
    u: how many meters to the right of the middle
*/
import { onTrack, trackAt, TRACK_W, heightAt, clamp, damp } from "./world.js";
import { me } from "./player.js";
import { herd, lent, lend, mount, dismount, bodyOf, isLittle } from "./livestock.js";
import { buildPerson, posePerson } from "./people.js";
import { hold, G } from "./games.js";

export const R = { s: 0, u: 0, v: 0, want: 0, side: 0, vy: 0, on: false, run: 0 };
const o = {};
// Which animal will you ride? The one you're on, or the one that loves you most, or a borrowed one
export function myRide(fits, borrow) {
  const on = me.horse && me.horse.c; if (on && fits(on)) return on;
  const mine = herd().filter((c) => fits(c) && !isLittle(c)).sort((a, b) => (b.love || 0) - (a.love || 0))[0]; return mine && (mine.love || 0) >= 0.35 ? mine : borrow();
}
let home = null;
export function startRide(c, s, u = 0) {
  if (me.mode === "ride") dismount(); const b = bodyOf(c); home = { c, x: b.x, z: b.z, mine: herd().includes(c) }; Object.assign(R, { s, u, v: 0, want: 0, side: 0, vy: 0, on: true, run: 0, gravity: 17 });
  onTrack(s, u, o); b.x = o.x; b.z = o.z; b.y = heightAt(o.x, o.z); b.yaw = Math.atan2(o.dx, o.dz); mount(b); me.pitch = -0.17; me.camD = 9; me.hop = 0; me.rail = rail; me.rideRun = 9; return b;
}
export function endRide() { const b = me.horse; me.rail = me.railJump = null; me.hop = 0; R.on = false; if (b) { b.lean = 0; dismount(); if (home && !home.mine) { const i = lent.indexOf(b.c); if (i >= 0) lent.splice(i, 1); } } home = null; }
function rail(dt, wx) {
  const side = clamp(wx + (hold.right ? 1 : 0) - (hold.left ? 1 : 0), -1, 1); R.side = damp(R.side, side, 7, dt); R.v = damp(R.v, R.want * R.run, R.v < R.want ? 1.6 : 2.6, dt); R.s += R.v * dt; R.u = clamp(R.u + R.side * Math.min(5.4, R.v * 0.75) * dt, -TRACK_W + 1, TRACK_W - 1);
  if (me.hop > 0 || R.vy > 0) { R.vy -= R.gravity * dt; me.hop += R.vy * dt; if (me.hop <= 0) { me.hop = 0; R.vy = 0; if (R.landed) R.landed(); } } if (me.horse) me.horse.lean = me.hop > 0 ? clamp(R.vy * 0.055, -0.34, 0.34) : 0;
  onTrack(R.s, R.u, o); me.x = o.x; me.z = o.z; const look = onTrack(R.s + 5, R.u, {}), f = Math.atan2(look.x - o.x, look.z - o.z) + 0; me.face += Math.atan2(Math.sin(f - R.side * 0.22 - me.face), Math.cos(f - R.side * 0.22 - me.face)) * Math.min(1, dt * 7);
  const y = f + Math.PI; me.yaw += Math.atan2(Math.sin(y - me.yaw), Math.cos(y - me.yaw)) * Math.min(1, dt * 4); me.pitch = damp(me.pitch, R.pitch || -0.17, 3, dt);
}
export const hopUp = (v) => { if (me.hop > 0 || R.vy > 0) return false; R.vy = v; me.hop = 0.001; return true; };

// ---------- The others in the race ----------
// look: what the animal looks like    who: who's riding it
export function rival(kind, look, who, s, u) {
  onTrack(s, u, o); const c = lend(kind, look, o.x, o.z), b = bodyOf(c), P = buildPerson(who); b.state = "race"; G.world.scene.add(P.group); return { c, b, P, s, u, lane: u, v: 0, t: Math.random() * 9 };
}
export function moveRival(r, want, dt) {
  r.v = damp(r.v, want, 1.6, dt); r.s += r.v * dt; r.t += dt; r.u = damp(r.u, r.lane, 1.2, dt); onTrack(r.s, r.u, o); const b = r.b, f = Math.atan2(o.dx, o.dz); b.x = o.x; b.z = o.z; b.y = heightAt(o.x, o.z); b.speed = r.v; b.yaw += Math.atan2(Math.sin(f - b.yaw), Math.cos(f - b.yaw)) * Math.min(1, dt * 6);
  const A = b.A, k = r.P.k, seat = (A.seat === undefined ? A.height * 0.985 : A.seat) - (A.seat === undefined ? 0.575 : 0.5) * k, bob = A.rig ? (A.rig.s.bodyY || 0) * A.size : 0, z = A.seatZ || 0; r.P.group.position.set(b.x + Math.sin(b.yaw) * z, b.y + seat + bob, b.z + Math.cos(b.yaw) * z); r.P.group.rotation.y = b.yaw; r.P.group.visible = b.A.group.visible; posePerson(r.P, { speed: 0, ride: true, look: 0 }, dt);
}
export function goHome(r) { const i = lent.indexOf(r.c); if (i >= 0) lent.splice(i, 1); G.world.scene.remove(r.P.group); r.P.group.traverse((m) => { if (m.isMesh && m.geometry) m.geometry.dispose(); }); }
export { onTrack, trackAt };
