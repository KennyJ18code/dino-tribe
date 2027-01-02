/*
  ================================================================
   DINO TRIBE — sw.js (the "service worker")
  ================================================================
  This little helper keeps a copy of the 3D game on the iPad, so it
  opens fast and works with no internet.

  The 3D game is made of lots of files that have to match each other.
  So instead of swapping them one at a time, it saves a whole new set,
  and you get it the NEXT time you open the game.

  If you change the game, bump the version number below.
  ================================================================
*/
const VERSION = "dinofarm-v15";
const FONTS = "dinofarm-fonts";
const FILES = [
  "./",
  "./index.html",
  "./3d.css",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
  "game.js",
  "style.css",
  "favicon-32.png",
  "./lib/three.core.js",
  "./lib/three.module.js",
  "./lib/libktx_read.js", "./lib/libktx_read.wasm", "./js/squeeze.js", "./js/map.js", "./js/taps.js",
  "./tex/bark-bumps.ktx2", "./tex/bark.ktx2", "./tex/boulder-bumps.ktx2", "./tex/boulder.ktx2", "./tex/cliff-bumps.ktx2", "./tex/cliff.ktx2", "./tex/cloth-bumps.ktx2", "./tex/cloth.ktx2", "./tex/dino-ankylosaurus.ktx2", "./tex/dino-brachiosaurus.ktx2", "./tex/dino-dilophosaurus.ktx2", "./tex/dino-gallimimus.ktx2", "./tex/dino-oviraptor.ktx2", "./tex/dino-pachycephalosaurus.ktx2", "./tex/dino-parasaurolophus.ktx2", "./tex/dino-spinosaurus.ktx2", "./tex/dino-stegosaurus.ktx2", "./tex/dino-therizinosaurus.ktx2", "./tex/dino-trex.ktx2", "./tex/dino-triceratops.ktx2", "./tex/dino-velociraptor.ktx2", "./tex/fern.ktx2", "./tex/ground-cliff-bumps.ktx2", "./tex/ground-cliff.ktx2", "./tex/ground-forest-bumps.ktx2", "./tex/ground-forest.ktx2", "./tex/ground-grass-bumps.ktx2", "./tex/ground-grass.ktx2", "./tex/ground-path-bumps.ktx2", "./tex/ground-path.ktx2", "./tex/ground-sand-bumps.ktx2", "./tex/ground-sand.ktx2", "./tex/hide-bumps.ktx2", "./tex/hide.ktx2", "./tex/leafy.ktx2", "./tex/palm-bumps.ktx2", "./tex/palm.ktx2", "./tex/pine-bumps.ktx2", "./tex/pine.ktx2", "./tex/planks-bumps.ktx2", "./tex/planks.ktx2", "./tex/stones-bumps.ktx2", "./tex/stones.ktx2", "./tex/thatch-bumps.ktx2", "./tex/thatch.ktx2", "./tex/tufts.ktx2",
  "./js/animals.js",
  "./js/bag.js", "./js/counts.js",
  "./js/dinos.js",
  "./js/volcano.js", "./js/shine.js",
  "./tex/boulder.jpg", "./tex/scans.json", "./tex/scans.bin",
  "./tex/dinos.json", "./tex/dinos.bin", 
  "./js/tablet.js",
  "./js/say.js",
  "./js/boot.js",
  "./js/build.js",
  "./js/carpenter.js",
  "./js/catalog.js",
  "./js/explore.js",
  "./js/farms.js",
  "./js/flock.js",
  "./js/fx.js",
  "./js/hooks.js",
  "./js/hud.js",
  "./js/kit.js",
  "./js/land.js",
  "./js/livestock.js",
  "./js/main.js",
  "./js/people.js",
  "./js/bodies.js",
  "./tex/people.json",
  "./tex/people.bin",
  "./js/places.js",
  "./js/plants.js",
  "./js/player.js",
  "./js/ranch.js",
  "./js/story.js",
  "./js/closeup.js",
  "./js/friends.js",
  "./js/menu.js",
  "./js/storm.js",
  "./js/toys.js",
  "./js/hints.js", "./js/sounds.js", "./js/gamespage.js", "./js/games.js", "./js/big.js", "./js/puzzles.js", "./js/flavor.js", "./js/stones.js", "./js/shapecastle.js", "./js/rails.js", "./js/g-race.js", "./js/g-drums.js", "./js/g-hide.js", "./js/g-dig.js",
  "./snd/chirp1.aac", "./snd/chirp2.aac", "./snd/chirp3.aac", "./snd/chirp4.aac", "./snd/grunt1.aac", "./snd/grunt2.aac", "./snd/grunt3.aac", "./snd/grunt4.aac", "./snd/peep1.aac", "./snd/peep2.aac", "./snd/peep3.aac", "./snd/roar1.aac", "./snd/roar2.aac", "./snd/roar3.aac", "./snd/rumble1.aac", "./snd/rumble2.aac", "./snd/rumble3.aac", "./snd/trumpet1.aac", "./snd/trumpet2.aac", "./snd/trumpet3.aac",
  "./js/guests.js",
  "./js/textures.js",
  "./js/world.js",
];

// Save every game file (straight from the internet, never an old leftover copy)
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

// Throw away older versions of the 3D game (and nothing else)
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("dinofarm") && k !== VERSION && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Use the saved copy. If we don't have one, ask the internet (and save it for next time).
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url), isFont = url.hostname.endsWith("fonts.googleapis.com") || url.hostname.endsWith("fonts.gstatic.com");
  if (isFont) {
    event.respondWith(caches.open(FONTS).then(async (cache) => (await cache.match(req)) || fetch(req).then((res) => { if (res.ok || res.type === "opaque") cache.put(req, res.clone()); return res; })));
    return;
  }
  if (url.origin !== self.location.origin) return;
  event.respondWith(caches.open(VERSION).then(async (cache) => (await cache.match(req, { ignoreSearch: true })) || fetch(req).then((res) => { if (res.ok && res.status === 200) cache.put(req, res.clone()); return res; })));
});
