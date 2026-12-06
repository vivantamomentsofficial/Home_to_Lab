const CACHE_NAME = 'cloudvault-v13-cache';
const STATIC_ASSETS = [
  '/manifest.json',
  '/fonts/InstagramSans-Regular.woff',
  '/fonts/InstagramSans-Medium.woff',
  '/fonts/InstagramSans-Bold.woff',
  '/fonts/InstagramSansHead-Bold.woff',
  '/assets/android-chrome-192x192.png',
  '/assets/android-chrome-512x512.png',
  '/assets/apple-touch-icon.png',
  '/assets/favicon.svg',
];

// ─── Install: Pre-cache all static assets ──────────────────────────
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

// ─── Activate: Remove old caches ───────────────────────────────────
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith('cloudvault-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

// ─── Fetch: Network-first with cache fallback ──────────────────────
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;

  const url = new URL(e.request.url);

  if (url.origin !== self.location.origin || url.search) return;
  if (/^\/(api|admin|dashboard|login|register)(\/|$)/i.test(url.pathname)) return;

  e.respondWith(
    fetch(e.request)
      .then(async (networkRes) => {
        if (networkRes.status === 200 && !networkRes.redirected) {
          await caches.open(CACHE_NAME)
            .then((cache) => cache.put(e.request, networkRes.clone()))
            .catch(() => {});
        }
        return networkRes;
      })
      .catch(() => {
        return caches.match(e.request, { cacheName: CACHE_NAME }).then((cached) =>
          cached || new Response('You are offline. Reconnect to open this page.', { status: 503 })
        );
      })
  );
});

// ─── Message: Force update ─────────────────────────────────────────
self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});
