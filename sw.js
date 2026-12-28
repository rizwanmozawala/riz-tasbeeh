const CACHE = 'tasbeeh-v46';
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

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;

    // Pages: always try the network first so updates show up; fall back to the cached shell offline.
    if (request.mode === 'navigate') {
        const isAppShell = !/duas\.html$/.test(new URL(request.url).pathname);
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (isAppShell) {
                        const copy = response.clone();
                        caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
                    }
                    return response;
                })
                .catch(() => {
                    if (!isAppShell) return caches.match('./duas.html').then((hit) => hit || fetch(request));
                    return caches.match('./index.html').then((hit) => hit || caches.match('./'));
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
