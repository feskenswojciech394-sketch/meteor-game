const BUILD = 'development';
const PREFIX = 'meteor-town:' + self.registration.scope + ':';
const CACHE = PREFIX + BUILD;
const ENTRY = new URL('./index.html', self.registration.scope).href;
const PLAYER = './assets/player.json';
const CORE = [
  './src/core/dialogue-state.mjs', './src/core/world-rules.mjs',
  './src/core/world-loader.mjs', './src/core/scenery-data.mjs', './src/core/prologue.mjs',
  './index.html', './manifest.json', './src/style.css', './src/main.js',
  './src/controls.js', './src/ui/input.js', './src/ui/hud.js', './src/ui/dialogs.js', './src/ui/stage.js', './src/ui/cg.js', './src/ui/skin.js',
  './src/scenes/TownScene.js', './src/scenes/scenery-cache.js', './src/scenes/lighting.js', './src/scenes/meteor.js',
  './src/art/palette.js', './src/art/pixel.js', './src/art/raster.js', './src/art/figure.js', './src/art/foliage.js', './src/art/terrain.js', './src/art/scenery.js', './src/art/actors.js',
  './src/art/icons.js', './src/art/sky.js', './src/art/cast.js', './src/art/meteor-cg.js',
  './assets/actors/shopkeeper/actor.json', './assets/actors/shopkeeper/walk.png', './assets/actors/shopkeeper/dialogue.png',
  './assets/actors/shopkeeper/smile.png', './assets/actors/shopkeeper/worried.png',
  './assets/actors/protagonist/dialogue.png', './assets/actors/protagonist/smile.png', './assets/actors/protagonist/worried.png',
  './assets/vendor/phaser-arcade-physics-3.90.0.min.js', './assets/fonts/town-pixel.woff2',
  './assets/icons/meteor-192.png', './assets/icons/meteor-512.png', './assets/world.json', PLAYER
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const fresh = path => new Request(new URL(path,self.registration.scope), {cache:'reload'});
    await cache.addAll(CORE.map(fresh));
    const registry = await (await cache.match(fresh('./assets/world.json'))).json();
    const player = await (await cache.match(fresh(PLAYER))).json();
    const assets = new Set([registry.dialogues, ...Object.values(registry.maps)]);
    if (player.image) assets.add(player.image);
    await cache.addAll(Array.from(assets, fresh));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = request.mode === 'navigate' ? ENTRY : request;
    const saved = await cache.match(key);
    if (saved && BUILD !== 'development') return saved;
    try {
      const response = await fetch(request);
      if (saved && response.ok && BUILD === 'development') await cache.put(key,response.clone());
      return response;
    } catch (error) {
      if (saved) return saved;
      throw error;
    }
  })());
});
