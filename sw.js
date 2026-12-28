const CACHE = 'tasbeeh-v47';
const ASSETS = ['./', './index.html', './duas.html', './duas.js', './manifest.webmanifest'];

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

// Pages, scripts and data: network first, so a new dua or a fix shows up on the next open.
// Everything else (hashed bundles, images, fonts): cache first.
function isFresh(pathname) {
    return /\.(?:js|html|json|webmanifest)$/.test(pathname);
}

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    const networkFirst = request.mode === 'navigate' || isFresh(url.pathname);
    const isAppShell = !/duas\.html$/.test(url.pathname);

    if (networkFirst) {
        event.respondWith(
            fetch(request, { cache: 'reload' })
                .then((response) => {
                    const copy = response.clone();
                    const key = request.mode === 'navigate' && isAppShell ? './index.html' : request;
                    caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {});
                    return response;
                })
                .catch(() => {
                    if (request.mode === 'navigate' && !isAppShell) {
                        return caches.match('./duas.html').then((hit) => hit || fetch(request));
                    }
                    if (request.mode === 'navigate') {
                        return caches.match('./index.html').then((hit) => hit || caches.match('./'));
                    }
                    return caches.match(request);
                })
        );
        return;
    }

    event.respondWith(
        caches.match(request).then((hit) => hit || fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
            return response;
        }))
    );
});
