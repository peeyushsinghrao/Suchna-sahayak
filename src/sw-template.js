/* Soochna Sahayak service worker — generated at build time from src/sw-template.js.
 * Precaches the whole build so every feature (including PDF/Excel export) works
 * offline after the first visit. Nothing is sent anywhere: the app has no server. */
const CACHE = "soochna-sahayak-__CACHE_VERSION__";
const PRECACHE = __PRECACHE__;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(PRECACHE.map((p) => new URL(p, self.registration.scope).toString())),
    ),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith("soochna-sahayak-") && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  // Pages: network first so updates arrive promptly, cached shell when offline.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() =>
        caches.match(new URL("index.html", self.registration.scope).toString(), { ignoreVary: true }),
      ),
    );
    return;
  }

  // Build assets are content-hashed: cache first. ignoreVary because module
  // requests carry an Origin header that the precache requests did not.
  event.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req)));
});
