// Keeps the last copy of the page on the phone, so that it opens in a street without signal and does not fetch again what
// has not changed. The page itself always comes fresh from the network when there is signal. Every file it needs has a mark
// of its content in its address (tools/stamp.py), so a kept copy that fits its mark is exactly the file the page asks for.
// That is worked out again each time, because right after a publish the network may still give the old file under the new
// address; such a copy, and every file without a mark, is asked for again. The page is kept only once it has started, see main.js.
const WAIT = 5000, THREE = 'https://cdn.jsdelivr.net/npm/three@';        // three.js of a fixed version never changes
let slow = false;

const fits = async (response, url) => {
    const mark = /[?&]v=([0-9a-f]{8})$/.exec(url);
    if (!mark) return url.startsWith(THREE);
    const sum = new Uint8Array(await crypto.subtle.digest('SHA-1', await response.clone().arrayBuffer()));
    return [...sum.subarray(0, 4)].map(b => b.toString(16).padStart(2, '0')).join('') === mark[1];
};

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
    const { request } = e;
    if (request.method !== 'GET' || !request.url.startsWith('http')) return;
    e.respondWith((async () => {
        const cache = await caches.open('petra'), page = request.mode === 'navigate', kept = await cache.match(request, { ignoreSearch: page });
        if (kept && slow && !page) return kept;
        if (kept && !page && request.cache === 'default' && await fits(kept, request.url).catch(() => false)) return kept;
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
