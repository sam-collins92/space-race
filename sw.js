// Bump with js/version.js: a new cache name is what makes the iPad fetch the new files.
const VERSION = '1.14';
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
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
];
// His drawings: any may be missing (SPEC §15), so one absent file must not stop the install.
const OPTIONAL = [
  ...[1, 2, 3, 4, 5, 6].map((n) => `art/rockets/rocket-${n}.png`),
  ...['rocket-booster', 'triple-boosters', 'double-boosters', 'asteroid', 'distraction-satellite', 'rapid-missile-shooter', 'takeaway-satellite', 'fuel-boost']
    .map((id) => `art/items/${id}.png`),
];

self.addEventListener('install', (e) => {
  // cache: 'reload' skips the browser's HTTP cache, so a new version never stores old files.
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all([
        c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))),
        ...OPTIONAL.map((f) => c.add(new Request(f, { cache: 'reload' })).catch(() => {})),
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
