/* Service worker TKR 2 CONNECT: jaringan dulu (selalu versi terbaru), cadangan dari cache kalau offline.
   Data Firebase tidak disimpan di sini. */
const CACHE = "tkr2-connect-v1";
const FILE = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", function(e) {
    e.waitUntil(caches.open(CACHE).then(function(c) { return c.addAll(FILE); }).catch(function() {}));
    self.skipWaiting();
});

self.addEventListener("activate", function(e) {
    e.waitUntil(
        caches.keys().then(function(k) {
            return Promise.all(k.filter(function(n) { return n !== CACHE; }).map(function(n) { return caches.delete(n); }));
        }).then(function() { return self.clients.claim(); })
    );
});

self.addEventListener("fetch", function(e) {
    const r = e.request;
    if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) { return; }
    e.respondWith(
        fetch(r).then(function(res) {
            const salinan = res.clone();
            caches.open(CACHE).then(function(c) { c.put(r, salinan); });
            return res;
        }).catch(function() {
            return caches.match(r).then(function(m) { return m || caches.match("./index.html"); });
        })
    );
});
