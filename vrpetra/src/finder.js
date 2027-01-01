// "Guide me": the way on foot to a place of the village. In the real Petra it follows the position of the phone: the view
// walks along, green arrows lie on the street ahead and the panel says where to turn. Anywhere else the same walk plays like
// a film. The way itself comes from src/way.js, the position and the compass from src/survey.js. The position stays on the phone.
import * as THREE from 'three';
import { PLACES } from './world.js';
import { KINDS, svg } from './shops.js';
import { language, onLanguage, t } from './lang.js';
import { Streets } from './way.js';

const $ = id => document.getElementById(id), { clamp } = THREE.MathUtils, { hypot, atan2, sin, cos, abs, min, max, round, PI } = Math;
const GREEN = '#2f9e5a', EVERY = 2.4, FAR = 70;     // metres between two arrows, and how far ahead they go
const PACE = 1.2, FILM = 4;                         // metres in a second: a visitor who looks around, and the film
const LOST = 18, AGAIN = 4000;                      // metres beside the way, and milliseconds between two new ways
const WEAK = 80, OLD = 45000;                       // a position worse than this, in metres, or older is no help
const KEPT = 'petra-way', turned = (a, b) => atan2(sin(b - a), cos(b - a));

// What there is to see: where one stops in the street, what to look at there, and the place inside it, if it can be visited
const SIGHTS = [
    { name: 'Plaça de Fra Juníper Serra', what: 'Square with the monument to Serra', at: [-3.5, 9.6], look: [0, 0] },
    { name: 'Plaça de Ramon Llull', what: 'Square with cafés', at: [55, 30], look: [41, 20.6] },
    { name: 'Església de Sant Pere', what: 'Parish church', at: [-157, -97], look: [-128, -78], inside: 'Inside Sant Pere' },
    { name: 'Convent de Sant Bernadí', what: 'Franciscan church', at: [-72, 312], look: [-52, 308], inside: 'Inside the convent' },
    { name: 'Casa natal de Fra Juníper Serra', what: 'The house where Serra lived as a child', at: [-111.5, 352], look: [-119, 348], inside: 'Casa natal de Fra Juníper Serra' },
    { name: 'Museu Juníper Serra', what: 'Museum', at: [-123.8, 328.7], look: [-126.4, 329.6], inside: 'Museu Juníper Serra' },
    { name: 'Teatre de Petra', what: 'Theatre', at: [252.3, -34.6], look: [256.9, -26.5], inside: 'Teatre de Petra' },
    { name: 'Casa de la Vila', what: 'The old town hall', at: [4.6, 62], look: [-0.2, 70] },
    { name: 'S\'Estació', what: 'The old station', at: [341, -52], look: [354, -68] },
];
const GROUPS = { see: ['Sights', '#1f6146', 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.2 3.2 0 1 0-.1 0'], ...KINDS };

// 347 m is said as 350 m, and 62 m as 60 m
const about = m => (m >= 995 ? `${new Intl.NumberFormat(language(), { maximumFractionDigits: 1 }).format(m / 1000)} km` : `${m > 100 ? round(m / 10) * 10 : max(5, round(m / 5) * 5)} m`);

export class Finder {
    constructor(app) {
        Object.assign(this, { app, on: false, open: false, kind: 'see', state: null, s: 0, way: null });
        this.streets = new Streets(app.world.streets, (a, b) => this.solid(a, b));
        this.sights = SIGHTS.map(p => ({ ...p, id: p.name, kind: 'see' }));
        this.shops = new Map();

        const arrow = new THREE.Shape([[-0.5, -0.42], [0, 0.08], [0.5, -0.42], [0.5, -0.02], [0, 0.48], [-0.5, -0.02]].map(p => new THREE.Vector2(...p)));
        this.arrows = new THREE.InstancedMesh(new THREE.ShapeGeometry(arrow).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: GREEN, side: THREE.DoubleSide, fog: false, toneMapped: false }), Math.ceil(FAR / EVERY) + 1);
        this.arrows.frustumCulled = this.arrows.visible = false;
        app.scene.add(this.arrows);

        $('b-find').onclick = () => this.show();
        $('p-close').onclick = () => { this.show(false); app.lock(); };
        $('p-kinds').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k) { this.kind = k; this.list(); } };
        $('p-list').onclick = e => { const i = e.target.closest('button')?.dataset.i; if (i !== undefined) this.start(this.rows[i]); };
        $('w-end').onclick = () => { this.stop(); app.lock(); };
        $('w-film').onclick = () => this.film();
        $('w-play').onclick = () => { this.paused = !this.paused; this.write(); };
        $('w-back').onclick = () => this.rejoin();
        $('w-more').onclick = () => this.show(true);
        $('w-in').onclick = () => { const i = PLACES.findIndex(p => p.name === this.to.inside); this.stop(); app.visit(i); app.lock(); };
        document.addEventListener('visibilitychange', () => { if (!document.hidden && (this.live || this.state === 'wait')) app.survey.listen(true); });     // some phones stop it in the pocket
        onLanguage(() => { if (this.open) this.list(); this.said = null; this.sign(); this.write(); });
    }

    // Metres of houses on the straight line between two places
    solid(a, b) {
        const n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) * 2);
        let inner = 0;
        for (let i = 0; i <= n; i++) if (this.app.world.ground(a[0] + (b[0] - a[0]) * i / (n || 1), a[1] + (b[1] - a[1]) * i / (n || 1)).built > 0.3) inner += 0.5;
        return inner;
    }

    // A shop or bar of the map as a place to go to
    of(s) {
        if (!this.shops.has(s)) this.shops.set(s, { id: `${s.name}, ${s.where}`, name: s.name, what: s.what, where: s.where, about: s.about, kind: s.kind, at: this.app.world.freeSpot(s.x, s.z), look: [s.x, s.z], street: s.where.split(',')[0] });
        return this.shops.get(s);
    }

    places(kind) { return kind === 'see' ? this.sights : this.app.shops.list.filter(s => s.kind === kind).map(s => this.of(s)); }

    // The position of the phone, when it is fresh, good enough and in the village
    get here() {
        const { gps } = this.app.survey;
        return gps && Date.now() - gps.time < OLD && gps.accuracy <= WEAK && this.app.survey.inside() ? gps : null;
    }

    // Where a walk in the model starts: where one stands in it, or the main square
    get stand() {
        const { app } = this, { pos } = app;
        return app.crossing.away ? [PLACES[0].x, PLACES[0].z] : app.world.freeSpot(pos.x, pos.z);
    }

    get live() { return this.on && this.state === 'live'; }

    // ------------------------------------------------------------ choosing
    show(on = !this.open) {
        if (on === this.open) return;
        const { app } = this;
        if (on) {
            this.stop();
            app.tours.end(false);
            app.tours.shut();
            app.festivals.show(false);
            if (app.bigMap) app.toggleMap(false);
            document.exitPointerLock?.();
            this.list();
        }
        this.open = on;
        $('finder').hidden = !on;
        if (on) $('finder').scrollTop = 0;
        app.ui.sync();
    }

    list() {
        const { here } = this, from = here ? [here.x, here.z] : this.stand;
        $('p-kinds').innerHTML = Object.entries(GROUPS).map(([k, [name, col, d]]) => `<button data-k="${k}" style="--c:${col}" class="${k === this.kind ? 'on' : ''}" aria-pressed="${k === this.kind}"><i>${svg(d)}</i>${t(name)}</button>`).join('');
        this.rows = this.places(this.kind).map(p => ({ p, long: this.streets.find(from, p.at, p.street)?.long ?? Infinity })).sort((a, b) => a.long - b.long).map(({ p, long }) => Object.assign(p, { long }));
        $('p-list').innerHTML = this.rows.map((p, i) => `<button data-i="${i}"><span>${t(p.name)}<small>${[t(p.what || ''), p.where && t(p.where)].filter(Boolean).join(' · ')}</small></span>${p.long < Infinity ? `<em>${about(p.long)}</em>` : ''}</button>`).join('');
    }

    // ------------------------------------------------------------ on the way
    start(to) {
        const { app } = this;
        this.stop();
        this.show(false);
        app.tours.end(false);
        app.clear();
        if (app.editor.active) app.editor.toggle(false);
        if (app.survey.active) app.survey.close();
        app.survey.stop();
        if (app.fly) app.toggleFly();
        Object.assign(this, { to, on: true, state: 'wait', why: null, way: null, s: 0, goal: 0, free: false, paused: false, off: 0, hold: 0, said: null });
        document.body.classList.add('touring', 'guiding');
        $('way').hidden = false;
        app.ui.sign(null);
        this.keep(true);
        if (!app.survey.listen()) this.why = 'none';
        else if (this.here) return this.found(this.here);
        this.write();
    }

    stop() {
        if (!this.on) return;
        this.on = false;
        this.state = null;
        this.arrows.visible = false;
        this.app.vel.set(0, 0, 0);
        this.app.ui.sign(null);
        if (!this.app.stereo.active) { this.app.wakeLock?.release().catch(() => {}); this.app.wakeLock = null; }
        document.body.classList.remove('touring', 'guiding');
        $('way').hidden = true;
        this.app.mapDirty = true;
        this.keep(false);
    }

    // A phone may close the page in the pocket: the walk goes on when it is opened again
    keep(on) {
        try { if (on) sessionStorage.setItem(KEPT, JSON.stringify({ id: this.to.id, kind: this.to.kind, at: Date.now() })); else sessionStorage.removeItem(KEPT); } catch { /* private mode */ }
    }

    resume() {
        let kept = null;
        try { kept = JSON.parse(sessionStorage.getItem(KEPT)); } catch { /* nothing kept */ }
        if (!kept || !this.app.started || Date.now() - kept.at > 3600e3) return this.keep(false);
        this.app.shops.ready.then(() => { const to = this.places(kept.kind).find(p => p.id === kept.id); if (to && !this.on) this.start(to); });
    }

    // A position of the phone. Called by src/survey.js
    found(gps) {
        if (this.state === 'film' || this.state === 'there') return;
        const { app } = this, p = [gps.x, gps.z];
        this.dim = false;
        if (!app.survey.inside()) { if (!this.live) { this.why = 'far'; this.write(); } return; }
        if (gps.accuracy > WEAK) { if (!this.live) { this.why = 'weak'; this.write(); } return; }
        if (!this.live) {
            if (!this.plan(p)) return;
            this.state = 'live';
            app.keepAwake();
            this.put();
            return this.write();
        }
        const m = this.way.match(p, this.goal), wide = max(LOST, min(gps.accuracy * 1.2, 40));
        if (m.off > wide) {
            // twice beside it, or far away: another way from here
            if (++this.off < 2 && m.off < 2 * wide || Date.now() - this.planned < AGAIN) return;
            if (this.plan(p)) app.toast(t('New way from here'), 2500);
        } else {
            this.off = 0;
            this.goal += (m.s - this.goal) * (abs(m.s - this.goal) > 25 ? 1 : gps.accuracy < 10 ? 0.8 : 0.5);      // the position trembles
        }
        const left = this.way.long - this.goal, near = clamp(gps.accuracy * 0.8, 8, 15);
        if (left < near || m.off < wide && this.way.long - m.s < near) this.arrive();
        this.write();
    }

    lost(denied) {
        if (denied && this.live) { this.state = 'wait'; this.arrows.visible = false; }
        this.dim = true;
        if (this.state !== 'wait') return;
        this.why = denied ? 'denied' : 'weak';
        this.write();
    }

    // The same walk without a position, from where one stands in the model
    film() {
        const { to } = this;
        let from = this.stand;
        if (hypot(from[0] - to.at[0], from[1] - to.at[1]) < 15) from = to.kind === 'see' && to.name === PLACES[0].name ? [PLACES[1].x, PLACES[1].z] : [PLACES[0].x, PLACES[0].z];
        if (!this.plan(from)) return;
        Object.assign(this, { state: 'film', paused: false, speed: clamp(this.way.long / 90, FILM, 8) });
        this.keep(false);
        this.put();
        this.write();
    }

    plan(from) {
        const { world } = this.app, way = this.streets.find(from, this.to.at, this.to.street);
        if (!way) { this.why = 'none'; this.write(); return false; }
        const high = [];
        for (let s = 0; s <= way.long + 0.5; s += 0.5) high.push(world.floor(...way.point(s)));
        Object.assign(this, { way, high, s: 0, goal: 0, off: 0, planned: Date.now(), said: null });
        this.arrows.visible = true;
        this.frame();
        return true;
    }

    // Puts the visitor on the way, where the walk is now
    put() {
        const [x, z] = this.way.point(this.s), { app } = this;
        this.moving = true;
        app.moveTo(x, z, -this.way.course(this.s, 8));
        app.pitch = -0.1;
        this.moving = false;
        this.free = false;
    }

    // Somebody went elsewhere by the map, or walks with the keys: the picture lets go of the way
    loose() {
        if (!this.on || this.moving) return;
        if (this.state === 'film') this.stop();
        else if (this.live && !this.free) { this.free = true; this.write(); }
    }

    rejoin() { if (this.live) { this.s = this.goal; this.put(); this.write(); } }

    arrive() {
        this.state = 'there';
        this.goal = this.way.long;
        this.arrows.visible = false;
        this.keep(false);
        this.sign();
        navigator.vibrate?.([120, 80, 120]);
    }

    // The name over the place, once one is near
    sign() {
        const { to } = this;
        if (this.on && this.way && this.way.long - this.s < 55) this.app.ui.sign({ x: to.look[0], z: to.look[1], name: t(to.name), what: t(to.what || ''), colour: GROUPS[to.kind][1] });
    }

    key(code) {
        if (code === 'KeyN') { this.show(); return true; }
        if (code !== 'Escape') return false;
        if (this.open) { this.show(false); return true; }
        if (!this.on || this.app.bigMap) return false;
        this.stop();
        return true;
    }

    update(dt, inp) {
        if (!this.on || !this.way) return;
        const { app, way, state } = this;
        if (abs(inp.f) + abs(inp.s) > 0.2) this.loose();
        if (!this.on) return;
        const left = way.long - this.s;
        if (state === 'film' && !this.paused) {
            this.goal = this.s = min(way.long, this.s + dt * this.speed * clamp(left / 6, 0.25, 1));
            if (left < 0.1) this.arrive();
        } else if (state !== 'film') this.s += (this.goal - this.s) * (1 - Math.exp(-dt * 1.2));          // glides from one position to the next
        if (!app.ui.place && left < 50) this.sign();
        if (!this.free && !app.journey.busy) {
            const [x, z] = way.point(this.s), { survey } = app;
            app.pos.x = x; app.pos.z = z;
            app.vel.set(0, 0, 0);
            // whoever drags looks around; after that the view comes back to where the phone points, or to the way
            if (abs(inp.lookX) + abs(inp.lookY) + abs(inp.turn) > 1e-4) this.hold = 3.5; else this.hold -= dt;
            if (this.hold <= 0 && !this.paused) {
                const real = state !== 'film' && survey.heard > performance.now() - 3000, { look } = this.to;
                const to = real ? -survey.north : left < 9 ? atan2(x - look[0], z - look[1]) : -way.course(this.s + 1, 8);
                app.yaw += turned(app.yaw, to) * (1 - Math.exp(-dt * (real ? 5 : 2.6)));
                app.pitch += ((left < 9 ? 0.06 : -0.1) - app.pitch) * (1 - Math.exp(-dt * 2));
            }
        }
        this.paint(dt);
        this.wait = (this.wait || 0) + dt;
        if (this.wait > 0.25) { this.wait = 0; this.write(); }
    }

    // Arrows run ahead on the ground
    paint(dt) {
        const { arrows, way, high } = this;
        if (!arrows.visible) return;
        this.run = ((this.run || 0) + (this.paused ? 0 : dt * 0.45)) % 1;
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), v = new THREE.Vector3();
        const up = s => { const i = clamp(s * 2, 0, high.length - 1), a = Math.floor(i); return high[a] + ((high[a + 1] ?? high[a]) - high[a]) * (i - a); };
        let k = 0;
        for (let i = Math.ceil(this.s / EVERY - this.run); k < arrows.instanceMatrix.count; i++) {
            const s = (i + this.run) * EVERY, gone = s - this.s;
            if (s > way.long - 0.8 || gone > FAR) break;
            const a = way.point(max(0, s - 0.8)), b = way.point(min(way.long, s + 0.8)), [x, z] = way.point(s), ya = up(s - 0.8), yb = up(s + 0.8);
            e.set(atan2(yb - ya, 1.6), atan2(a[0] - b[0], a[1] - b[1]), 0);
            p.set(x, max(up(s), (ya + yb) / 2) + 0.09, z);
            arrows.setMatrixAt(k++, m.compose(p, q.setFromEuler(e), v.setScalar(0.95 * clamp((gone - 1.5) / 1.5, 0, 1) * clamp((FAR - gone) / 12, 0, 1))));
        }
        arrows.count = k;
        arrows.instanceMatrix.needsUpdate = true;
    }

    // ------------------------------------------------------------ on the map
    // The large map shows the whole way
    frame() {
        const { app, way } = this;
        if (!this.on || !way || !app.bigMap || !app.shops.on) return;
        const X = way.pts.map(p => p[0]), Z = way.pts.map(p => p[1]), a = min(...X), b = max(...X), c = min(...Z), d = max(...Z);
        app.shops.look((a + b) / 2, (c + d) / 2, max(b - a, d - c) / 2 * 1.2 + 20);
    }

    draw(g, X, Z, dot) {
        const { way } = this;
        if (!this.on || !way) return;
        const i = way.piece(this.s), line = [way.point(this.s), ...way.pts.slice(i + 1)], [ex, ez] = way.pts[way.pts.length - 1];
        g.lineCap = g.lineJoin = 'round';
        for (const [w, c] of [[7, '#fffaf0'], [4, GREEN]]) {
            g.beginPath();
            for (const [x, z] of line) g.lineTo(X(x), Z(z));
            g.lineWidth = w * dot; g.strokeStyle = c; g.stroke();
        }
        g.beginPath(); g.arc(X(ex), Z(ez), 5.5 * dot, 0, 7); g.fillStyle = '#fffaf0'; g.fill();
        g.lineWidth = 3 * dot; g.strokeStyle = GREEN; g.stroke();
    }

    // ------------------------------------------------------------ what the panel says
    write() {
        if (!this.on) return;
        const { to, way, state, app } = this, { gps, north, heard } = app.survey, name = t(to.name);
        let sign = 'go', angle = 0, head = '', line = '', data = name;
        if (state === 'wait') {
            sign = 'seek';
            head = this.why === 'far' ? t('You are {d} km from Petra', { d: this.km(gps) }) : this.why === 'denied' || this.why === 'none' ? t('Your position is not available') : t('Looking for your position…');
            line = this.why === 'far' ? t('In Petra, the way starts where you stand. You can watch the walk now.') : this.why === 'denied' ? t('Allow the location for this page in your browser') : this.why === 'none' ? t('You can watch the walk instead.') : t('It works best under the open sky.');
        } else if (state === 'there') {
            sign = 'there';
            head = t('You have arrived');
            const a = way.course(max(0, way.long - 12), 10), [x, z] = way.point(way.long), side = turned(a, atan2(to.look[0] - x, z - to.look[1]));
            line = hypot(to.look[0] - x, to.look[1] - z) < 1.5 || to.about ? name : t(abs(side) < 0.5 ? '{name} is in front of you' : side < 0 ? '{name} is on your left' : '{name} is on your right', { name });
            data = to.about ? t('(exact house not checked)') : '';
        } else {
            const left = max(0, way.long - this.goal), next = way.steps.find(q => q.s > this.goal - 2), far = next ? next.s - this.goal : left, minutes = max(1, round(left / PACE / 60));
            const facing = state === 'live' && heard > performance.now() - 3000 ? turned(north, way.course(this.goal, 10)) : 0;
            if (abs(facing) > 1.9 && far > 12) { angle = facing; head = t('Turn around'); line = t('The way is behind you'); } else if (next) {
                angle = next.turn.startsWith('half') ? 0.8 * Math.sign(next.by) : PI / 2 * Math.sign(next.by);
                head = t({ left: 'Turn left', right: 'Turn right', 'half left': 'Bear left', 'half right': 'Bear right' }[next.turn]);
                line = [far < 10 ? t('now') : t('in {n}', { n: about(far) }), next.name && t(next.name)].filter(Boolean).join(' · ');
                // told once, a little before the corner
                if (state === 'live' && far < 15 && this.buzzed !== next) { this.buzzed = next; navigator.vibrate?.(90); }
            } else { head = t('Straight on'); line = t('{n} to go', { n: about(left) }); }
            if (state === 'live' && next && far > 60) angle = 0;
            data = [name, about(left), t('{n} min', { n: minutes })].join(' · ');
            if (state === 'live') data += this.dim ? ` · ${t('no signal')}` : ` · ± ${gps.accuracy} m`;
        }
        const buttons = { 'w-film': state === 'wait', 'w-play': state === 'film', 'w-back': this.live && this.free, 'w-in': state === 'there' && !!to.inside, 'w-more': state === 'there' };
        const key = JSON.stringify([sign, angle.toFixed(1), head, line, data, buttons, this.paused, document.documentElement.lang]);
        if (key === this.said) return;
        this.said = key;
        $('way').dataset.sign = sign;
        $('w-sign').querySelector('use').setAttribute('href', { go: '#i-up', seek: '#i-locate', there: '#i-pin' }[sign]);
        $('w-sign').firstElementChild.style.transform = `rotate(${sign === 'go' ? angle : 0}rad)`;
        for (const [id, text] of [['w-head', head], ['w-line', line], ['w-data', data]]) if ($(id).textContent !== text) $(id).textContent = text;
        for (const [id, on] of Object.entries(buttons)) $(id).hidden = !on;
        $('w-play').textContent = t(this.paused ? 'Play' : 'Pause');
        $('w-end').textContent = t(state === 'there' ? 'Close' : 'End');
    }

    km(gps) { const d = hypot(gps.x, gps.z) / 1000; return d < 10 ? d.toFixed(1) : round(d); }
}
