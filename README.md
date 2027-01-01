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
- `tools/`: the Blender scripts that sculpted the dinosaurs and photographed the grass.
- When you change anything, bump `VERSION` in `sw.js`.

Ground, rock, bark, plants and grass come from [Poly Haven](https://polyhaven.com) (CC0).
