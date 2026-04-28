const CACHE_NAME = 'keysec-v2';
const STATIC_ASSETS = [
    '/',
    '/recipes',
    '/manifest.json',
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(STATIC_ASSETS);
        })
    );
    // Activate immediately
    self.skipWaiting();
});

// Activate event - clean old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames
                    .filter((name) => name !== CACHE_NAME)
                    .map((name) => caches.delete(name))
            );
        })
    );
    // Take control immediately
    self.clients.claim();
});

// Fetch event - serve from cache, fallback to network
// IMPORTANT: Do NOT cache HTML pages — let Next.js handle those so crawlers
// always see fresh server-rendered content.
self.addEventListener('fetch', (event) => {
    // Skip non-GET requests
    if (event.request.method !== 'GET') return;

    // Skip external requests
    if (!event.request.url.startsWith(self.location.origin)) return;

    const url = new URL(event.request.url);

    // Don't cache API routes or HTML navigation requests
    // HTML pages must always go to the network so crawlers see fresh SSR content
    if (url.pathname.startsWith('/api/') ||
        event.request.mode === 'navigate' ||
        event.request.headers.get('accept')?.includes('text/html')) {
        return;
    }

    event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
            if (cachedResponse) {
                // Return cached version but fetch update in background
                event.waitUntil(
                    fetch(event.request).then((response) => {
                        if (response.ok) {
                            caches.open(CACHE_NAME).then((cache) => {
                                cache.put(event.request, response.clone());
                            });
                        }
                    }).catch(() => {
                        // Network failed, cached version is still served
                    })
                );
                return cachedResponse;
            }

            // Not in cache, fetch from network
            return fetch(event.request).then((response) => {
                // Only cache static assets (JS, CSS, images, fonts)
                if (response.ok && isStaticAsset(url.pathname)) {
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseClone);
                    });
                }
                return response;
            }).catch(() => {
                // Network failed and not in cache
                if (event.request.mode === 'navigate') {
                    return caches.match('/');
                }
                return new Response('Offline', { status: 503 });
            });
        })
    );
});

/**
 * Check if a path looks like a static asset that should be cached.
 * Only cache JS bundles, CSS, images, and fonts — NOT HTML pages.
 */
function isStaticAsset(pathname) {
    return /\.(js|css|png|jpg|jpeg|gif|svg|ico|woff2?|ttf|eot|webp|avif)$/i.test(pathname) ||
        pathname.startsWith('/_next/static/');
}
