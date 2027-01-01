// Correct the village while walking through the real one, on a phone: see which fronts follow a photo and which were
// guessed, stand where you are, and take photos of the houses that are wrong. The photos stay on the phone, in the
// storage of the browser, until they are packed into a zip file to send.
import * as THREE from 'three';
import { label, onLanguage, t } from './lang.js';
import { zip } from './zip.js';

const LAT0 = 39.6143884, LON0 = 3.1121998;      // the monument, as in tools/build_data.py
const COLOURS = { real: '#2f9e5a', guess: '#f5851f', mine: '#3576dd' };
const SIDE = 1600, PACK = 20e6;                 // longest side of a photo; bytes in one zip file
const DRAFT = 'petra.draft';
const $ = id => document.getElementById(id);

// Latitude and longitude to metres east and south of the monument. Good to a decimetre within the map.
export function fromGps(lat, lon) {
    const r = Math.PI / 180, a = 6378137, e2 = 0.00669438, s = Math.sin(LAT0 * r), w = Math.sqrt(1 - e2 * s * s);
    const N = a / w, M = a * (1 - e2) / w ** 3, east = (lon - LON0) * r * N * Math.cos(lat * r);
    return [east, -((lat - LAT0) * r * M + east * east * Math.tan(LAT0 * r) / (2 * N))];
}

export function toGps(x, z) {
    let lat = LAT0, lon = LON0;
    for (let i = 0; i < 4; i++) {
        const [e, s] = fromGps(lat, lon);
        lat += (s - z) / 111000;
        lon += (x - e) / (111320 * Math.cos(lat * Math.PI / 180));
    }
    return [lat, lon];
}

// The way the camera on the back of the phone points, clockwise from north, in radians.
export function heading({ alpha, beta, gamma }) {
    const r = Math.PI / 180, [a, b, g] = [alpha * r, beta * r, gamma * r];
    let e = -Math.cos(a) * Math.sin(g) - Math.sin(a) * Math.sin(b) * Math.cos(g);
    let n = -Math.sin(a) * Math.sin(g) + Math.cos(a) * Math.sin(b) * Math.cos(g);
    if (Math.hypot(e, n) < 0.35) { e = -Math.sin(a) * Math.cos(b); n = Math.cos(a) * Math.cos(b); }     // lying flat: its top edge
    return Math.atan2(e, n);
}

// The photos and notes, kept by the browser until they are deleted.
class Store {
    open() {
        return this.db ||= new Promise((ok, fail) => {
            const r = indexedDB.open('petra-fixes', 1);
            r.onupgradeneeded = () => r.result.createObjectStore('fixes', { keyPath: 'id' });
            r.onsuccess = () => ok(r.result);
            r.onerror = () => fail(r.error);
        });
    }

    async run(mode, f) {
        const db = await this.open();
        return new Promise((ok, fail) => {
            const t = db.transaction('fixes', mode), r = f(t.objectStore('fixes'));
            t.oncomplete = () => ok(r.result);
            t.onerror = t.onabort = () => fail(t.error || new Error('not saved'));
        });
    }

    all() { return this.run('readonly', s => s.getAll()); }
    put(fix) { return this.run('readwrite', s => s.put(fix)); }
    remove(id) { return this.run('readwrite', s => s.delete(id)); }
}

export class Survey {
    constructor(app) {
        this.app = app;
        this.store = new Store();
        this.fixes = [];
        this.active = false;                     // the panel is open
        this.view = null;                        // 'fix' or 'send'
        this.photos = [];
        this.gps = null;
        this.follow = false;
        onLanguage(() => { this.changed(); if (this.view === 'send') this.list(); else if (this.view) this.show(); });
        this.ready = this.store.all().then(list => { this.fixes = list; this.changed(); }).catch(() => {});

        $('s-real').onclick = () => this.tint();
        $('legend-off').onclick = () => this.tint(false);
        $('s-gps').onclick = () => this.locate();
        $('s-fix').onclick = () => this.fix();
        $('s-send').onclick = () => this.open('send');
        $('fx-close').onclick = $('fx-done').onclick = () => this.close();
        $('fx-save').onclick = () => this.save();
        $('fx-pack').onclick = () => this.pack();
        $('fx-clear').onclick = () => this.clear();
        for (const id of ['fx-camera', 'fx-gallery']) {
            // a phone short of memory may close this page while the camera is open: remember the house
            $(id).onclick = () => this.draft();
            $(id).onchange = e => { this.add([...e.target.files]); e.target.value = ''; };
        }
        $('fx-note').oninput = () => this.draft();
        $('fx-list').onclick = e => {
            const id = e.target.closest('button')?.dataset.id;
            if (id && confirm(t('Delete this correction from the phone?'))) this.store.remove(id).then(() => this.reload());
        };
        $('fx-photos').onclick = e => {
            const i = e.target.closest('button')?.dataset.i;
            if (i !== undefined) { URL.revokeObjectURL(this.photos[i].url); this.photos.splice(i, 1); this.show(); }
        };
    }

    // ------------------------------------------------------------ real or guessed
    // Every wall on a street: { id, a, b, y: [tops], kind: real, guess or mine }.
    walls() {
        const { houses, world } = this.app, out = [], mine = new Set(this.fixes.map(f => f.house?.id));
        for (const b of houses.byId.values()) {
            if (!b.c) continue;
            b.v.forEach((v, part) => {
                if (v.s) return;
                v.pts.forEach((p, i) => {
                    if (v.e[i] !== 's' || !v.tops?.[i]) return;
                    const front = houses.plans.wall(b.id, part, i)?.front, seen = front && !front.g || world.handmade.has(`${b.id}/${part}/${i}`);
                    out.push({ id: b.id, a: p, b: v.pts[(i + 1) % v.pts.length], y: v.tops[i], kind: mine.has(b.id) ? 'mine' : seen ? 'real' : 'guess' });
                });
            });
        }
        // the church, the convent and the other buildings that were modelled one by one from photos
        for (const b of world.data.buildings) if (b.k) for (const v of b.v) v.pts.forEach((a, i) => {
            const y = v.t ? v.t / 100 : world.height(...a) + 8;
            if (v.e[i] === 's' && !v.s) out.push({ id: b.id, a, b: v.pts[(i + 1) % v.pts.length], y: [y, y], kind: b.k === 'infants' ? 'guess' : 'real' });
        });
        return out;
    }

    tint(on = !this.tinted) {
        this.tinted = on;
        $('s-real').setAttribute('aria-checked', on);
        $('legend').hidden = !on;
        this.peel('mesh');
        this.mapTint = null;
        if (!on) return;
        this.app.finish();
        const W = this.app.world, list = this.walls();
        const map = this.mapTint = document.createElement('canvas'), { cx, cz, half } = W.plan, k = this.app.map.width / (2 * half), g = map.getContext('2d');
        map.width = map.height = this.app.map.width;
        g.lineWidth = 3;
        for (const { a, b, kind } of list) {
            g.strokeStyle = COLOURS[kind];
            g.beginPath();
            g.moveTo((a[0] - cx + half) * k, (a[1] - cz + half) * k);
            g.lineTo((b[0] - cx + half) * k, (b[1] - cz + half) * k);
            g.stroke();
        }
        this.mesh = this.film(list, 0.13, 0.38);
    }

    // See-through colour in front of some walls.
    film(list, off, opacity) {
        const pos = [], col = [], W = this.app.world, c = new THREE.Color();
        for (const { a, b, y, kind } of list) {
            const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
            if (l < 0.05) continue;
            const nx = -(b[1] - a[1]) / l * off, nz = (b[0] - a[0]) / l * off;        // a little in front of the wall
            const P = [a[0] + nx, W.height(...a) - 0.1, a[1] + nz], Q = [b[0] + nx, W.height(...b) - 0.1, b[1] + nz];
            const R = [Q[0], y[1], Q[2]], S = [P[0], y[0], P[2]];
            pos.push(...P, ...Q, ...R, ...P, ...R, ...S);
            c.set(COLOURS[kind]);
            for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
        this.app.scene.add(mesh);
        return mesh;
    }

    peel(name) {
        const mesh = this[name];
        if (!mesh) return;
        this.app.scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
        this[name] = null;
    }

    // ------------------------------------------------------------ where you are
    locate() {
        const app = this.app;
        if (app.finder?.on) return app.finder.rejoin();
        if (!this.listen()) return app.toast(t('This browser gives no position on this page'), 4000);
        this.follow = true;
        this.placed = false;
        $('s-gps').classList.add('on');
        if (this.gps && Date.now() - this.gps.time < 8000) return this.place();
        app.toast(t('Looking for your position…'), 6000);
    }

    // Asks the phone for its position and its compass. False when the browser has none to give
    listen(anew) {
        if (!navigator.geolocation || !isSecureContext) return false;
        this.compass();
        if (anew && this.watch !== undefined) { navigator.geolocation.clearWatch(this.watch); this.watch = undefined; }
        this.watch ??= navigator.geolocation.watchPosition(p => this.found(p), e => this.lost(e), { enableHighAccuracy: true, maximumAge: 2000, timeout: 30000 });
        return true;
    }

    found({ coords, timestamp }) {
        const [x, z] = fromGps(coords.latitude, coords.longitude);
        this.gps = { x, z, lat: coords.latitude, lon: coords.longitude, accuracy: Math.round(coords.accuracy), time: timestamp || Date.now() };
        if (this.app.finder?.on) return this.app.finder.found(this.gps);
        if (!this.follow) return;
        if (!this.placed) this.place();
        else if (this.inside()) this.target = this.app.world.freeSpot(x, z);
    }

    lost(e) {
        const { finder } = this.app;
        if (e.code !== 1) {                               // no signal: it keeps looking
            if (finder?.on) finder.lost(false);
            else if (this.follow && !this.placed) this.app.toast(t('No position yet. It works best under the open sky'), 6000);
            return;
        }
        this.stop();
        navigator.geolocation.clearWatch(this.watch);
        this.watch = undefined;
        if (finder?.on) return finder.lost(true);
        this.app.toast(t('Allow the location for this page in your browser'), 5000);
    }

    inside() { return this.app.world.within(this.gps.x, this.gps.z, 6); }

    // Jumps to the position, looking the way the phone points.
    place() {
        const app = this.app, { x, z, accuracy } = this.gps;
        if (!this.inside()) {
            const d = Math.hypot(x, z);
            this.stop();
            return app.toast(t('You are {d} km from Petra', { d: d < 10000 ? (d / 1000).toFixed(1) : Math.round(d / 1000) }), 5000);
        }
        this.placed = true;
        this.target = null;
        this.turn = this.north === undefined;             // turn as soon as the compass answers
        app.moveTo(...app.world.freeSpot(x, z), this.north === undefined ? app.yaw : -this.north);
        app.toast(t('You are here, give or take {m} m', { m: accuracy }), 4000);
    }

    // Ends following, for example because a joystick was moved.
    stop() {
        this.follow = false;
        this.target = null;
        $('s-gps').classList.remove('on');
    }

    compass() {
        if (this.listening) return;
        this.listening = true;
        addEventListener('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', e => {
            if (e.webkitCompassHeading >= 0) this.north = e.webkitCompassHeading * Math.PI / 180;
            else if (e.absolute && e.alpha !== null) this.north = heading(e);
            else return;
            this.heard = performance.now();
            if (this.turn && this.follow) this.app.yaw = -this.north;
            this.turn = false;
        });
        window.DeviceOrientationEvent?.requestPermission?.().catch(() => {});       // iPhones ask first
    }

    // Every frame: glides to the last position of the phone, until somebody walks with the joystick.
    update(dt, inp) {
        if (!this.follow || !this.placed) return;
        if (Math.abs(inp.f) + Math.abs(inp.s) > 0.2) return this.stop();
        if (!this.target) return;
        const p = this.app.pos, dx = this.target[0] - p.x, dz = this.target[1] - p.z, d = Math.hypot(dx, dz);
        if (d < 0.1) this.target = null;
        else if (d > 40) { this.app.moveTo(...this.target, this.app.yaw); this.target = null; }
        else { const k = 1 - Math.exp(-dt * 1.5); p.x += dx * k; p.z += dz * k; }
    }

    // ------------------------------------------------------------ correcting a house
    open(view) {
        const app = this.app;
        if (app.editor.active) app.editor.toggle(false);
        app.clear();
        document.exitPointerLock?.();
        app.input.releaseSticks();
        this.active = true;
        this.view = view;
        $('fixer').hidden = false;
        $('fx-fix').hidden = view !== 'fix';
        $('fx-sending').hidden = view !== 'send';
        document.body.classList.add('fixing');
        if (view === 'send') this.list();
    }

    fix() {
        this.open('fix');
        this.pick(0, 0);
    }

    pick(x, y) {
        if (this.view !== 'fix') return;
        const b = this.app.editor.hit(x, y);
        if (b || !this.house) this.choose(b);
    }

    choose(b) {
        this.house = b;
        this.app.editor.mark(b);
        this.peel('glow');
        if (b) this.glow = this.film(this.walls().filter(w => w.id === b.id).map(w => ({ ...w, kind: 'mine' })), 0.17, 0.3);
        this.show();
        if (b) this.draft();
    }

    street(b) { return b.n || this.app.world.streetAt((b.front.a[0] + b.front.b[0]) / 2, (b.front.a[1] + b.front.b[1]) / 2) || 'House'; }

    show() {
        const b = this.house;
        $('fx-name').textContent = b ? t(this.street(b)) : t('Which house is wrong?');
        $('fx-info').textContent = b ? t('Now: {what}. Tap another house to change.', { what: this.app.houses.plans.origin(b.id) }) : t('Tap it in the picture. Drag to look around.');
        $('fx-form').hidden = !b;
        $('fx-photos').innerHTML = this.photos.map((p, i) => `<span><img src="${p.url}" alt="${t('Photo {n}', { n: i + 1 })}"><button data-i="${i}" aria-label="${t('Remove photo {n}', { n: i + 1 })}">×</button></span>`).join('');
    }

    draft() {
        try { sessionStorage.setItem(DRAFT, JSON.stringify({ house: this.house?.id, note: $('fx-note').value, at: [this.app.pos.x, this.app.pos.z, this.app.yaw], gps: this.gps })); } catch { /* private mode */ }
    }

    // After the phone closed the page behind the camera: back to the same house.
    restore() {
        let d = null;
        try { d = JSON.parse(sessionStorage.getItem(DRAFT)); } catch { /* nothing kept */ }
        const b = d && this.app.houses.byId.get(d.house);
        if (!b) return;
        this.app.start();
        this.app.moveTo(...d.at);
        this.gps = d.gps;
        this.open('fix');
        $('fx-note').value = d.note || '';
        this.choose(b);
        this.app.toast(t('The page was reloaded. If you took a photo, add it again'), 6000);
    }

    async add(files) {
        for (const f of files) {
            try {
                const blob = await smaller(f);
                this.photos.push({ blob, url: URL.createObjectURL(blob) });
            } catch { this.app.toast(t('That photo could not be read'), 4000); }
        }
        this.show();
    }

    async save() {
        const b = this.house, note = $('fx-note').value.trim(), app = this.app;
        if (!b) return;
        if (!this.photos.length && !note) return app.toast(t('Add a photo or a note first'), 3000);
        const now = new Date(), [lat, lon] = toGps(app.pos.x, app.pos.z), gps = this.gps && now - this.gps.time < 120000 ? this.gps : null;
        const fix = {
            id: now.toISOString().replace(/[:.]/g, '-'), time: now.toISOString(), note,
            house: { id: b.id, street: this.street(b), east: +b.center[0].toFixed(1), north: +(-b.center[1]).toFixed(1), look: app.houses.plans.origin(b.id) },
            stood: { east: +app.pos.x.toFixed(1), north: +(-app.pos.z).toFixed(1), lat: +lat.toFixed(6), lon: +lon.toFixed(6), heading: Math.round((-app.yaw * 180 / Math.PI % 360 + 360) % 360) },
            gps: gps && { lat: gps.lat, lon: gps.lon, accuracy: gps.accuracy },
            photos: this.photos.map(p => p.blob), sent: false,
        };
        try { await this.store.put(fix); } catch (e) { return app.toast(t('It could not be saved: {e}', { e: e?.message || t('the phone is full') }), 6000); }
        navigator.storage?.persist?.().catch(() => {});
        this.close();
        await this.reload();
        app.toast(t('Saved on this phone'), 2500);
    }

    close() {
        for (const p of this.photos) URL.revokeObjectURL(p.url);
        this.photos = [];
        this.house = null;
        this.active = false;
        this.view = null;
        $('fx-note').value = '';
        $('fixer').hidden = true;
        document.body.classList.remove('fixing');
        this.app.editor.mark(null);
        this.peel('glow');
        try { sessionStorage.removeItem(DRAFT); } catch { /* private mode */ }
    }

    // ------------------------------------------------------------ sending
    async reload() {
        this.fixes = await this.store.all();
        this.changed();
        if (this.view === 'send') this.list();
    }

    changed() {
        const n = this.fixes.filter(f => !f.sent).length;
        $('s-send').hidden = !this.fixes.length;
        label($('s-send'), n ? t('Send ({n})', { n }) : t('Sent'));
        $('more-count').hidden = !n;
        $('more-count').textContent = n;
        if (this.tinted) this.tint(true);
    }

    list() {
        const left = this.fixes.filter(f => !f.sent).length, done = this.fixes.length - left, box = $('fx-list');
        for (const i of box.querySelectorAll('img')) URL.revokeObjectURL(i.src);
        box.replaceChildren(...this.fixes.map(f => {
            const row = document.createElement('li'), text = document.createElement('span'), del = document.createElement('button');
            if (f.photos[0]) { const i = document.createElement('img'); i.src = URL.createObjectURL(f.photos[0]); i.alt = ''; row.append(i); }
            text.textContent = `${f.house.street}${f.note ? ': ' + f.note : ''}${f.sent ? t(' (packed)') : ''}`;
            del.textContent = '×';
            del.dataset.id = f.id;
            del.setAttribute('aria-label', t('Delete'));
            row.append(text, del);
            return row;
        }));
        $('fx-count').textContent = left ? t('{n} to send. Pack them, then attach the file to your chat with Claude.', { n: left })
            : t('All packed. The file is in the downloads of your phone: attach it to your chat with Claude.');
        $('fx-pack').textContent = t(left ? 'Pack into one file' : 'Pack again');
        $('fx-pack').hidden = !this.fixes.length;
        $('fx-clear').hidden = !done;
    }

    async pack() {
        let todo = this.fixes.filter(f => !f.sent), size = 0;
        if (!todo.length) todo = this.fixes = this.fixes.map(f => ({ ...f, sent: false }));
        const some = [];
        for (const f of todo) {
            const s = f.photos.reduce((n, p) => n + p.size, 0);
            if (some.length && size + s > PACK) break;
            some.push(f);
            size += s;
        }
        const files = [], notes = some.map(f => ({ ...f, sent: undefined, photos: f.photos.map((blob, i) => {
            const name = `${f.id}-${i + 1}.jpg`;
            files.push({ name, blob });
            return name;
        }) }));
        files.unshift({ name: 'fixes.json', blob: new Blob([JSON.stringify(notes, null, 1)]) });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(await zip(files));
        a.download = `petra-fixes-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.zip`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        for (const f of todo) await this.store.put({ ...f, sent: some.includes(f) });
        await this.reload();
        const rest = todo.length - some.length;
        this.app.toast(rest ? t('File saved. Press again for the other {n}', { n: rest }) : t('File saved in your downloads'), 5000);
    }

    async clear() {
        if (!confirm(t('Delete the packed corrections from this phone? Do it only after you have sent the file.'))) return;
        for (const f of this.fixes) if (f.sent) await this.store.remove(f.id);
        await this.reload();
        if (!this.fixes.length) this.close();
    }
}

// A copy of a photo that is light enough to send. It also leaves out what the camera wrote in the file.
async function smaller(file) {
    const img = new Image(), url = URL.createObjectURL(file);
    try {
        img.src = url;
        await img.decode();
        const k = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k);
        c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.84));
        if (!blob) throw new Error('empty');
        return blob;
    } finally { URL.revokeObjectURL(url); }
}
