# Dino Tribe 🦕

A caveman dinosaur game for a young player, made for iPad. Live in a cave, hatch
eggs, raise and ride dinosaurs, and help your tribe find the lost egg. Nothing
scary, no losing, no timers. The steps are read out loud.

**Play:** https://kennyj18code.github.io/dino-tribe/

## Play without internet

Open the link in Safari, tap **Share**, then **Add to Home Screen**. Open the new
icon once while you still have internet. After that it works with no internet.

## How it's built

Plain HTML, CSS and JavaScript, drawn with three.js (in `lib`). No build step.

- `js/dinos.js`: the thirteen dinosaurs. `js/story.js`: the story.
- `js/catalog.js`: things to build. `js/toys.js`: yard toys and hut decorations.
- `js/puzzles.js`: thirteen kinds of puzzles (numbers, shapes, thinking). `flavor.js`
  says which dinosaurs are in them, `stones.js` puts the Puzzle Stones and treasure
  chests around the land, and the prizes are in `shapecastle.js`.
- `js/g-race.js`, `g-drums.js`, `g-hide.js`, `g-dig.js`: the four mini games. `js/games.js`
  is what they share. `js/big.js`: the huge prizes you win for 3 stars.
- `js/hints.js`: what happens when you tap the mission at the top.
- `tools/`: the Blender scripts that sculpted the dinosaurs and photographed the grass.
- When you change anything, bump `VERSION` in `sw.js`.

Ground, rock, bark, plants and grass come from [Poly Haven](https://polyhaven.com) (CC0).

The animal sounds are real recordings, from the
[National Park Service](https://www.nps.gov/subjects/sound/index.htm) (public domain) and
[BigSoundBank](https://bigsoundbank.com) by Joseph Sardin (CC0).
Nobody knows what dinosaurs sounded like, so these mix bison, bears, alligators, elk and birds.
