// Service worker for the PWA path (Safari on the iPhone, Chrome install). Not used inside Electron.
// Cache-first for everything the app ships; VERSION and PRECACHE are rewritten by scripts/stamp-version.mjs.
const VERSION = '0.1.0';
const CACHE = `alwird-${VERSION}`;
const PRECACHE = [
  // @precache-start
  'cards/duas/index.js',
  'cards/duas/style.css',
  'cards/hadith/index.js',
  'cards/hadith/style.css',
  'cards/index.js',
  'cards/quran/group.js',
  'cards/quran/index.js',
  'cards/quran/style.css',
  'core/alarm.js',
  'core/app.js',
  'core/data.js',
  'core/day-watch.js',
  'core/day.js',
  'core/platform.js',
  'core/pwa.js',
  'core/quran-progress.js',
  'core/registry.js',
  'core/select.js',
  'core/semver.js',
  'core/settings-panel.js',
  'core/settings.js',
  'core/storage.js',
  'core/ui.js',
  'data/hadith-order.json',
  'data/hadith.json',
  'data/hisn.json',
  'data/quran-pages.json',
  'fonts/LICENSES.md',
  'fonts/NotoNaskhArabic[wght].ttf',
  'fonts/UthmanicHafs1Ver18.woff2',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'index.html',
  'manifest.json',
  'styles/base.css',
  'styles/settings.css',
  'styles/theme.css',
  'version.json',
  // @precache-end
];

self.addEventListener('install', (event) => {
  // Bypass the HTTP cache while precaching so a new VERSION always ships fresh files,
  // even behind a host that sends long Cache-Control headers.
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => Promise.all(PRECACHE.map((url) => fetch(url, { cache: 'reload' }).then((res) => {
        if (!res.ok) throw new Error(`precache failed: ${url} ${res.status}`);
        return cache.put(url, res);
      }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((hit) => hit || fetch(event.request)),
  );
});
