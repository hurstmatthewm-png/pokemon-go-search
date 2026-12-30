// Lets the site open with no signal once it has been visited.
// The page itself is fetched fresh when online (so updates show up straight away)
// and falls back to the saved copy when offline.
const CACHE = "pgs-v36";
const FILES = [
  "./",
  "./index.html",
  "./themes.css",
  "./themes.js",
  "./manifest.webmanifest",
  "./favicon-32.png",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./pokemon-data.js",
  "./search-words.js",
  "./qrcode.js",
  "./guides/guides.css",
  "./guides/guides.js",
  "./guides/type-chart.js",
  "./guides/raid-lineups.js",
  "./guides/raid-picker.js",
  "./guides/trading.html",
  "./guides/trade-builder.css",
  "./guides/trade-builder.js",
  "./guides/search-syntax.html",
  "./guides/search-syntax.css",
  "./guides/search-syntax.js",
  "./guides/battle-league.html",
  "./guides/battle-league.css",
  "./guides/battle-league.js"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;

  // The builder is saved as "./". Guide pages are saved under their own address once visited,
  // so they never replace the builder's saved copy.
  if (req.mode === "navigate") {
    const guide = url.pathname.includes("/guides/");
    const key = guide ? url.pathname : "./";
    e.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(key, copy));
          }
          return res;
        })
        .catch(() => caches.match(key).then(hit => hit || caches.match("./")))
    );
    return;
  }

  // Battle League and event data change every few hours: always try for the latest, use the saved copy when offline.
  if (/\/data\/(pvp|events)\.json$/.test(url.pathname)) {
    e.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(url.pathname, copy));
          }
          return res;
        })
        .catch(() => caches.match(url.pathname))
    );
    return;
  }

  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
