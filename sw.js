// Bump with js/version.js: a new cache name is what makes the iPad fetch the new files.
const VERSION = '1.41';
const CACHE = 'spacerace-' + VERSION;
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/main.js',
  'js/version.js',
  'js/content.js',
  'js/voice.js',
  'js/engine.js',
  'js/save.js',
  'js/race.js',
  'js/art.js',
  'js/sound.js',
  'js/mic.js',
  'content/ui-en.json',
  'content/de/pack1.json',
  'content/de/pack2.json',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
];
// Ships, item drawings and track backgrounds: any may be missing (SPEC §15), so one that isn't uploaded (404) must not stop the install.
const OPTIONAL = [
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `art/rockets/rocket-${n}.png`),
  ...['rocket-booster', 'triple-boosters', 'double-boosters', 'asteroid', 'distraction-satellite', 'rapid-missile-shooter', 'takeaway-satellite', 'fuel-boost']
    .map((id) => `art/items/${id}.png`),
  ...['sternenstrasse', 'asteroidenguertel', 'mondkrater', 'kometenschweif'].map((id) => `art/tracks/${id}.jpg`),
];

// But a drawing that exists and fails to download must stop it: the old, complete version then stays in use and the
// iPad tries again at the next launch. Installing without it would lose his drawing until the next version.
async function storeDrawing(cache, file) {
  for (let tries = 0; tries < 3; tries++) {
    const res = await fetch(new Request(file, { cache: 'reload' })).catch(() => null);
    if (res?.ok) return cache.put(file, res);
    if (res?.status === 404) return;
  }
  throw new Error('Download failed: ' + file);
}

self.addEventListener('install', (e) => {
  // cache: 'reload' skips the browser's HTTP cache, so a new version never stores old files.
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all([
        c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))),
        ...OPTIONAL.map((f) => storeDrawing(c, f)),
      ]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('spacerace-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache first: the game must open in Airplane Mode. Updates arrive via a new sw.js.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
