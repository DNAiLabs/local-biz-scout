/* Local Biz Scout: basic offline caching for client sites (registered per shop with scope /p/<slug>/). */
const CACHE = "lbs-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  const isStatic = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/img/") || /\/app-icon\//.test(url.pathname);
  if (isStatic) {
    // cache-first for build assets and images
    e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(req)) || fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; })));
    return;
  }
  if (req.mode === "navigate") {
    // network-first for pages, fall back to the last copy when offline
    e.respondWith(fetch(req).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return r; })
      .catch(async () => (await caches.match(req)) || new Response("<h1>You're offline</h1><p>Reconnect to book or check in.</p>", { headers: { "Content-Type": "text/html" } })));
  }
});
