// Keeps the last copy of the page on the phone, so that it opens in a street without signal. With signal it always comes
// fresh from the network: the browser has to ask whether its own copy of a file is still right, because right after a
// publish it would otherwise mix old files with new ones. The page itself decides for all its files whether they come from
// here, and is kept only once it has started, see main.js.
const WAIT = 5000;
let slow = false;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
    const { request } = e;
    if (request.method !== 'GET' || !request.url.startsWith('http')) return;
    e.respondWith((async () => {
        const cache = await caches.open('petra'), page = request.mode === 'navigate', kept = await cache.match(request, { ignoreSearch: page });
        if (kept && slow && !page) return kept;
        const mine = new URL(request.url).origin === location.origin && request.cache === 'default';
        const fresh = (mine ? fetch(page ? request.url : request, { cache: 'no-cache' }) : fetch(request)).then(r => {
            if (r.status === 200 && !page) e.waitUntil(cache.put(request, r.clone()));
            return r;
        });
        if (!kept) return fresh;
        const old = () => { if (page) slow = true; return kept; };
        if (!page) return fresh.catch(old);
        slow = false;
        return Promise.race([fresh.catch(old), new Promise(ok => setTimeout(ok, WAIT)).then(() => null)]).then(r => r || old());
    })());
});
