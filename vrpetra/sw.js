// Keeps the last copy of the page on the phone, so that it opens in a street without signal. With signal it always comes
// fresh from the network. The page itself decides for all its files, so that old and new ones are not mixed.
const WAIT = 5000;
let slow = false;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
    const { request } = e;
    if (request.method !== 'GET' || !request.url.startsWith('http')) return;
    e.respondWith((async () => {
        const cache = await caches.open('petra'), kept = await cache.match(request);
        const page = request.mode === 'navigate';
        if (kept && slow && !page) return kept;
        const fresh = fetch(request).then(r => {
            if (r.status === 200) e.waitUntil(cache.put(request, r.clone()));
            return r;
        });
        if (!kept) return fresh;
        const old = () => { if (page) slow = true; return kept; };
        if (!page) return fresh.catch(old);
        slow = false;
        return Promise.race([fresh.catch(old), new Promise(ok => setTimeout(ok, WAIT)).then(() => null)]).then(r => r || old());
    })());
});
