/*
  ================================================================
   flavor.js — THE ANIMALS AND WORDS IN THE PUZZLES
  ================================================================
  puzzles.js makes up the puzzles. This file says who's in them.
*/
import { say } from "./say.js";
export const FLAVOR = {
  start: 1,                       // the level puzzles start at (1 to 6)
  auto: true, say: (t) => say(t), // auto: true reads every question out loud by itself
  animals: [["🦕", "longneck"], ["🦖", "T. rex"], ["🐢", "turtle"], ["🦎", "lizard"], ["🐊", "crocodile"], ["🦣", "mammoth"], ["🐸", "frog"]],
  the: (a) => `the ${(FLAVOR.animals.find((q) => q[0] === a) || ["", "animal"])[1]}`,
  egg: "🥚", walker: "🦕", penned: "🦕", food: "🍓", foods: "berries", eaters: ["🦕", "🦖", "🐢", "🦎", "🐊"], treasure: "🦴",
  mover: "🦖", moverName: "Rex", goal: "🥚", goalName: "egg", rock: "🪨", stoneBtn: "🗿 Go to a Puzzle Stone",
  pageNote: (n) => (n ? `You did ${n} puzzle${n === 1 ? "" : "s"}! Big brain!` : "Pick a puzzle!"),
};
