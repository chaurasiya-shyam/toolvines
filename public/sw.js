// Service worker stub for PWA readiness
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Pass-through stub. Ready for custom caching strategy in PWA Phase B.
  event.respondWith(fetch(event.request));
});
