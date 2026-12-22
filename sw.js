/* TwoSheet service worker — app-shell cache (optional PWA offline support) */
const CACHE = 'twosheet-v11';
const SHELL = ['./', './index.html', './css/styles.css', './js/data.js', './js/app.js', './manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // let CDN/images pass through
  /* Documents/scripts/styles always revalidate so a redeploy reaches
     returning users on their next reload instead of serving stale cache. */
  const isAsset = ['document', 'script', 'style'].includes(e.request.destination);
  const request = isAsset ? new Request(e.request, { cache: 'no-cache' }) : e.request;
  e.respondWith(
    fetch(request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
