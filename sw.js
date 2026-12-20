const CACHE_NAME = 'fif-os-carrie-home-v1';

// Use relative paths ('./') so it works whether hosted at username.github.io
// or username.github.io/fif-os-homepage/
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './style.css'
];

// 1. Install Event: Pre-cache the core homepage files
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
    // Activate the new service worker immediately
    self.skipWaiting();
});

// 2. Activate Event: Clean up old caches when you bump CACHE_NAME
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((key) => {
                    if (key !== CACHE_NAME) {
                        return caches.delete(key);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// 3. Fetch Event: Network-first with automatic offline cache fallback
self.addEventListener('fetch', (event) => {
    // Only intercept GET requests for your own GitHub Pages origin
    if (event.request.method !== 'GET') return;

    const requestUrl = new URL(event.request.url);
    if (requestUrl.origin !== self.location.origin) return;

    // Let the ?ping= connectivity check bypass the cache so offline detection stays accurate
    if (requestUrl.searchParams.has('ping')) {
        return;
    }

    event.respondWith(
        fetch(event.request)
            .then((networkResponse) => {
                // Save a fresh copy to the cache whenever online
                const responseClone = networkResponse.clone();
                caches.open(CACHE_NAME).then((cache) => {
                    cache.put(event.request, responseClone);
                });
                return networkResponse;
            })
            .catch(() => {
                // When offline, serve the cached page instantaneously
                return caches.match(event.request).then((cachedResponse) => {
                    return cachedResponse || caches.match('./index.html');
                });
            })
    );
});
