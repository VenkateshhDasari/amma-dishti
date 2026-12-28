// Offline support: network first, fall back to the last cached copy.
// Bump VERSION when you want every phone to drop its old cache.
const PREFIX = 'amma-dishti-';
const VERSION = PREFIX + 'custom-v1';
const SHELL = [
  './',
  'index.html',
  'css/styles.css',
  'js/app.js',
  'js/config.js',
  'js/custom.js',
  'js/customise.js',
  'js/data.js',
  'js/store.js',
  'js/sound.js',
  'js/cropper.js',
  'js/ritual.js',
  'js/voicestore.js',
  'js/voicefx.js',
  'js/recorder.js',
  'manifest.webmanifest',
  'icons/icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  // Other sites on the same github.io address share this origin's caches,
  // so only caches starting with PREFIX are ever deleted above.
  const { request } = event;
  if (request.method !== 'GET') return;
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok && (res.type === 'basic' || res.type === 'cors')) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(request, copy));
        }
        return res;
      })
      .catch(() => caches.match(request).then((hit) => hit || (request.mode === 'navigate' ? caches.match('index.html') : Response.error()))),
  );
});
