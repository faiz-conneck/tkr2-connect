/* Class Connect - service worker.
   Hanya menyimpan app-shell (halaman + ikon) supaya aplikasi bisa dibuka
   cepat dan terpasang sebagai PWA. Request Firebase/Firestore dan CDN
   TIDAK pernah di-cache: data kelas selalu diambil langsung dari server. */
var VERSI_CACHE = "class-connect-v1";
var APP_SHELL = [
    "./",
    "./index.html",
    "./manifest.json",
    "./icon-192.png",
    "./icon-512.png"
];

self.addEventListener("install", function (e) {
    e.waitUntil(
        caches.open(VERSI_CACHE)
            .then(function (cache) { return cache.addAll(APP_SHELL); })
            .then(function () { return self.skipWaiting(); })
    );
});

self.addEventListener("activate", function (e) {
    e.waitUntil(
        caches.keys().then(function (nama) {
            return Promise.all(nama.map(function (n) {
                return n === VERSI_CACHE ? null : caches.delete(n);
            }));
        }).then(function () { return self.clients.claim(); })
    );
});

self.addEventListener("fetch", function (e) {
    var url = new URL(e.request.url);

    /* Selain GET dan selain origin sendiri (Firebase, Firestore, CDN
       ExcelJS, WhatsApp) dibiarkan lewat langsung ke jaringan. */
    if (e.request.method !== "GET" || url.origin !== self.location.origin) {
        return;
    }

    /* Halaman utama: jaringan dulu supaya update di GitHub langsung
       terbaca, cache hanya cadangan saat offline. */
    if (e.request.mode === "navigate") {
        e.respondWith(
            fetch(e.request)
                .then(function (res) {
                    var salinan = res.clone();
                    caches.open(VERSI_CACHE).then(function (cache) {
                        cache.put("./index.html", salinan);
                    });
                    return res;
                })
                .catch(function () { return caches.match("./index.html"); })
        );
        return;
    }

    /* Berkas statis app-shell: cache dulu, lalu jaringan. */
    e.respondWith(
        caches.match(e.request).then(function (diCache) {
            return diCache || fetch(e.request);
        })
    );
});
