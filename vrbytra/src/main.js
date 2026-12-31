// The hotel Bytra with the church and the houses next to it. The village part comes from ../vrpetra: this page loads a small
// piece of its data and uses its modules. What is new here is the inside of the hotel and its courtyard.
import * as THREE from 'three';
import './words.js';
import { World } from '../../vrpetra/src/world.js';
import { evenly, fromAbove, makeTextures, weathered } from '../../vrpetra/src/textures.js';
import { buildGround, Sky } from '../../vrpetra/src/ground.js';
import { landTexture, openSky, shaded } from '../../vrpetra/src/light.js';
import { Houses } from '../../vrpetra/src/houses.js';
import { buildEnclosures } from '../../vrpetra/src/enclosures.js';
import { buildSetts } from '../../vrpetra/src/station_square.js';
import { buildChurch } from '../../vrpetra/src/church.js';
import { buildChurchInside } from '../../vrpetra/src/church_inside.js';
import { Input } from '../../vrpetra/src/input.js';
import { Journey } from '../../vrpetra/src/journey.js';
import { json, marked } from '../../vrpetra/src/files.js';
import { language, onLanguage, setLanguage, t } from '../../vrpetra/src/lang.js';
import { Guide } from './guide.js';
import { buildHotel } from './hotel.js';
import { buildInside } from './inside.js';
import { PLACES, zone } from './places.js';
import { floorAt, Plan } from './plan.js';
import { FLOORS, ROOMS } from './rooms.js';
import { buildHorizon, buildSetting, buildVillage } from './setting.js';
import { Interface } from './ui.js';

const EYE = 1.62, WALK = 2.6, RUN = 6, FLY = 11, RADIUS = 0.27;
const STILL = { amount: 0, takeJump() {} };        // no walking in place here: this page is for a screen only
const _v = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const $ = id => document.getElementById(id), clamp = THREE.MathUtils.clamp;

async function load() {
    const image = src => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => fail(new Error(src)); i.src = marked(src); });
    const [data, overrides, fronts, facades, village, ground, kerb, aerial, wide] = await Promise.all([
        ...['bytra', 'overrides', 'fronts', 'facades', 'village'].map(k => json(`./data/${k}.json`)), ...['ground.webp', 'kerb.webp', 'aerial.jpg', 'village.jpg'].map(k => image(`./data/${k}`))]);
    const world = new World(data, overrides, fronts, ground), c = document.createElement('canvas');
    world.site = { covers: () => false, x: 1e9, z: 1e9, near: 0, name: '' };       // the hill of Bonany is not part of this
    world.facades = facades;
    world.kerbImage = kerb;
    c.width = kerb.width >> 1; c.height = kerb.height >> 1;
    const g = c.getContext('2d');
    g.drawImage(kerb, 0, 0, c.width, c.height);
    world.kerb = g.getImageData(0, 0, c.width, c.height).data;
    world.aerialImage = aerial;
    world.village = [village, wide];
    return world;
}

// On the first page the camera goes round the hotel; from there it comes down to the street
class Trip extends Journey {
    circle(dt, camera) {
        if (!this.circling || this.app.started) return;
        this.angle += dt * 0.03;
        camera.position.set(-91 + Math.sin(this.angle) * 46, 27, -68 + Math.cos(this.angle) * 46);
        camera.lookAt(-91, 5, -68);
    }
}

class App {
    constructor(world) {
        this.world = world;
        this.isTouch = matchMedia('(pointer: coarse)').matches;
        this.isPhone = this.isTouch;
        const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        r.setPixelRatio(Math.min(devicePixelRatio, this.isPhone ? 1.5 : 2));
        r.setSize(innerWidth, innerHeight);
        r.shadowMap.enabled = true;
        r.shadowMap.type = this.isPhone ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
        r.shadowMap.autoUpdate = false;
        document.body.prepend(r.domElement);
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(70, 1, 0.06, 80000);

        const tex = makeTextures(), aerial = new THREE.Texture(world.aerialImage), lam = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
        aerial.colorSpace = THREE.SRGBColorSpace; aerial.anisotropy = 4; aerial.needsUpdate = true;
        // the same surfaces as in ../vrpetra/src/main.js
        const M = this.materials = {
            stone: weathered(lam({ map: tex.stone, color: evenly('stone') }), tex.weather, '#d6cfc4'),
            plaster: weathered(lam({ map: tex.plaster, color: evenly('plaster') }), tex.weather, '#d6d1c8', 1),
            rubble: weathered(lam({ map: tex.rubble, color: evenly('rubble') }), tex.weather, '#cbc5bb'),
            tiles: weathered(lam({ map: tex.tiles }), tex.weather, '#c6bfae'),
            roofs: fromAbove(weathered(lam({ map: tex.tiles, color: evenly('tiles') }), tex.weather, '#c6bfae'), aerial, world),
            edges: weathered(lam({ map: tex.tiles, color: evenly('tiles') }), tex.weather, '#c6bfae'),
            terrace: fromAbove(weathered(lam({ map: tex.plaster, color: evenly('plaster') }), tex.weather, '#c6c0b6'), aerial, world),
            openings: lam({ map: tex.openings, alphaTest: 0.5 }), plain: lam({}), far: lam({}), dark: new THREE.MeshBasicMaterial({ vertexColors: true }),
            leaves: lam({ map: tex.leaves }), foliage: lam({ map: tex.foliage, alphaTest: 0.45, side: THREE.DoubleSide }), frond: lam({ map: tex.frond, alphaTest: 0.4, side: THREE.DoubleSide }),
        };
        const open = openSky(world), shade = m => shaded(m, open, world);
        world.land = landTexture(world);
        for (const k of ['stone', 'plaster', 'rubble', 'edges', 'openings', 'leaves', 'plain']) shade(M[k]);
        this.sky = new Sky(this.scene, r, this.isPhone);
        this.sky.wide.target.position.set(-100, 0, -75);
        this.sky.sun.shadow.bias = -0.00003;                         // less than in Petra: no strip of light along the foot of a wall
        this.sky.set(1);                                             // midday, as in Petra
        this.houses = new Houses(world, M);
        for (const key of this.houses.chunks.keys()) for (const _ of this.houses.building(key) || []);
        for (const _ of this.houses.strings()) ;
        const church = buildChurch(world, M), hotel = buildHotel(world, M);
        this.rooms = [buildInside(world, hotel, M)];                 // before the ground, that is left out under its floors
        this.scene.add(this.houses.group, church, hotel, buildEnclosures(world, M), buildSetting(world, this.houses, M, tex, shade), buildVillage(world, world.village[0], new THREE.Texture(world.village[1]), M), buildSetts(world, tex, shade), buildGround(world, tex, aerial, shade));
        const app = this;
        this.scene.add(this.rooms[0]);
        buildHorizon(world.village[0], tex, this.isPhone).then(g => { this.scene.add(g); this.horizon = g; }).catch(e => console.warn('no horizon', e));
        this.later = (function* () { const g = yield* buildChurchInside(world, church, M); church.add(g); app.rooms.push(g); })();

        this.input = new Input(r.domElement, STILL, { move: $('stick-move'), look: $('stick-look') });
        this.pos = new THREE.Vector3();
        this.vel = new THREE.Vector3();
        this.feet = this.yaw = this.pitch = 0;
        this.flySpeed = 1;
        this.clock = new THREE.Clock();
        this.rooms[0].userData.inside = (x, z) => !!zone(x, z, this.feet);
        this.journey = new Trip(this);
        this.guide = new Guide(this);
        this.plan = new Plan(this);
        this.ui = new Interface(this);
        this.setupUI();
        const wanted = this.wanted();
        if (wanted || !this.fromHash()) this.goTo(0);
        this.onResize();
        if (wanted) { this.start(false); this.ui.find(wanted); }
        r.setAnimationLoop(() => this.frame());
    }

    // ------------------------------------------------------------ page
    setupUI() {
        const canvas = this.renderer.domElement;
        document.body.classList.toggle('touch', this.isTouch);
        $('phoneBox').hidden = !this.isTouch;
        const words = () => { $('credits').textContent = t(this.world.data.attribution); this.name = this.where = null; };
        words();
        onLanguage(words);
        $('loading').hidden = true;
        $('buttons').hidden = false;
        $('walk').onclick = () => this.start();
        for (const [id, f] of [['b-map', () => this.plan.show()], ['b-fly', () => this.toggleFly()], ['b-help', () => this.help()]]) $(id).onclick = f;
        this.input.onKey = code => this.key(code);
        // the pointer is caught with a click; without that, dragging turns the view
        let dragged = 0;
        canvas.addEventListener('pointerdown', () => { dragged = 0; });
        canvas.addEventListener('pointermove', e => {
            if (!this.started || document.pointerLockElement === canvas || e.pointerType !== 'mouse' || !(e.buttons & 3)) return;
            dragged += Math.abs(e.movementX) + Math.abs(e.movementY);
            this.input.lookX -= e.movementX * 0.004; this.input.lookY -= e.movementY * 0.004;
        });
        canvas.addEventListener('click', () => { if (this.started && dragged < 6) { this.ui.room(false); this.lock(); } });
        this.input.onTap = () => this.ui.room(false);
        canvas.addEventListener('contextmenu', e => e.preventDefault());
        addEventListener('resize', () => this.onResize());
        matchMedia('(orientation: portrait)').addEventListener('change', () => { this.input.releaseSticks(); setTimeout(() => this.onResize(), 400); });
        addEventListener('hashchange', () => {
            const n = this.wanted();
            if (n) { if (!this.started) this.start(false); this.ui.find(n); } else if (location.hash !== this.hash) { this.guide.stop(); this.fromHash(); }
        });
        addEventListener('pagehide', () => { if (this.started && !this.guide.on) this.saveHash(); });
        canvas.addEventListener('webglcontextrestored', () => location.reload());
    }

    key(code) {
        if (!this.started) { if (code === 'Escape') this.ui.how(false); else if (code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') this.start(); return; }
        if (this.guide.key(code)) return;
        if (code === 'Escape') { if (this.ui.opened) this.ui.open(null); else if (this.plan.big) this.plan.show(false); else this.ui.room(false); return; }
        if (/^Digit[1-9]$/.test(code) && PLACES[+code[5] - 1]) this.visit(+code[5] - 1);
        else ({ KeyF: () => this.toggleFly(), KeyM: () => this.plan.show(), KeyT: () => this.ui.light(this.sky.index + 1), KeyH: () => this.help(), KeyR: () => this.ui.room(true) })[code]?.();
    }

    start(walk = true) {
        this.started = true;
        this.showTitle(false);
        this.journey.land();
        if (walk) { this.ui.hint(); this.lock(); }
    }

    showTitle(on) { $('title').hidden = !on; $('hud').hidden = on; this.ui.how(false); if (on) { this.started = false; document.exitPointerLock?.(); } }
    help() { this.goodbye(); this.showTitle(true); this.ui.how(true); }
    // Closes what lies over the picture and stops what is on its way
    goodbye() { this.ui.open(null); this.ui.room(false); this.plan.show(false); this.guide.stop(); this.journey.cancel(); this.toggleFly(false); }
    lock() { if (this.isTouch || this.guide.on || this.plan.big) return; const p = this.renderer.domElement.requestPointerLock?.(); p?.catch?.(() => {}); }
    toggleFly(on = !this.fly) { if (on && !this.fly) this.feet += 0.4; this.fly = on; this.flySpeed = 1; $('b-fly').classList.toggle('on', on); $('b-fly').setAttribute('aria-pressed', on); }
    toast(text, time = 1600) { $('toast').textContent = text; $('toast').classList.add('on'); clearTimeout(this.toasting); this.toasting = setTimeout(() => $('toast').classList.remove('on'), time); }

    // An address that ends in #room=204 starts with the way to that room
    wanted() { const n = /^#room=(\d+)$/.exec(location.hash)?.[1]; return ROOMS[n] ? +n : 0; }

    // ------------------------------------------------------------ places
    visit(i) { this.travel(() => this.goTo(i)); }
    travel(move) { this.guide.stop(); this.plan.show(false); this.ui.room(false); this.journey.go(move); }

    goTo(i) {
        const p = PLACES[i];
        this.moveTo(p.x, p.z, p.y ?? -Infinity, Math.atan2(p.x - p.look[0], p.z - p.look[1]), p.pitch ?? -0.03);
    }

    moveTo(x, z, y, yaw, pitch = 0) {
        this.pos.set(x, 0, z);
        this.feet = this.world.floor(x, z, y);
        this.toggleFly(false);
        this.vel.set(0, 0, 0);
        this.yaw = yaw; this.pitch = pitch;
    }

    // The address keeps the place: metres east and north, height of the feet, direction and tilt in degrees, 1 when flying
    fromHash() {
        const m = location.hash.slice(1).split(',').map(Number);
        if (m.length < 4 || m.some(v => !Number.isFinite(v))) return false;
        const p = { x: m[0], z: -m[1] };
        this.world.keep(p, 3);
        this.moveTo(p.x, p.z, m[2] + 0.3, -m[3] * Math.PI / 180, clamp((m[4] || 0) * Math.PI / 180, -1.5, 1.5));
        if (m[5]) { this.toggleFly(true); this.feet = m[2]; }
        return true;
    }

    saveHash() {
        const deg = v => Math.round(v * 180 / Math.PI);
        this.hash = '#' + [this.pos.x.toFixed(2), (-this.pos.z).toFixed(2), this.feet.toFixed(2), (deg(-this.yaw) % 360 + 360) % 360, deg(this.pitch), +!!this.fly].join(',');
        if (location.hash !== this.hash) history.replaceState(null, '', this.hash);
    }

    // The lift: whoever stands in it for a moment with the doors closed comes out on the other floor
    lift(dt) {
        const L = this.world.lift, on = !this.fly && L?.inside(this.pos.x, this.pos.z);
        if (!on) { this.waited = 0; return; }
        this.waited = (this.waited || 0) + dt;
        if (this.waited < 1.6 || this.riding) return;
        this.riding = true;
        const up = this.feet < L.half;
        $('veil').classList.add('on');
        this.toast(t(up ? 'Go up' : 'Go down'));
        setTimeout(() => {
            this.feet = up ? L.high : L.low;
            this.yaw = L.yaw; this.pitch = 0;
            this.waited = -1e6;                                // only once until one walks out
            this.riding = false;
            $('veil').classList.remove('on');
        }, 420);
    }

    onResize() {
        this.camera.aspect = innerWidth / innerHeight;
        this.camera.fov = innerWidth < innerHeight ? 82 : 70;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(innerWidth, innerHeight);
    }

    // ------------------------------------------------------------ every frame
    frame() {
        const dt = Math.min(this.clock.getDelta(), 0.05), inp = this.input.poll(dt, null, false);
        this.journey.update(dt);
        if (this.guide.on) this.guide.update(dt, inp);
        else if (this.started && !this.journey.busy) { this.step(inp, dt); this.lift(dt); }
        this.camera.position.set(this.pos.x, this.feet + EYE, this.pos.z);
        this.camera.quaternion.setFromEuler(_e.set(this.pitch, this.yaw, 0, 'YXZ'));
        this.journey.circle(dt, this.camera);
        this.hud(dt);
        this.ui.update(dt);
        this.showRooms(5);
        this.houses.showNear(_v.set(this.pos.x, this.feet + EYE, this.pos.z), this.isPhone ? 40 : 130);
        this.sky.follow(this.camera.position);
        this.renderer.render(this.scene, this.camera);
    }

    // Rooms are drawn only from near by. Their light is worked out little by little after opening.
    showRooms(ms) {
        if (this.later && this.later.next().done) this.later = null;
        const { x, z } = this.pos;
        for (const g of this.rooms) {
            const { room, middle, reach, far } = g.userData;
            g.visible = Math.hypot(x - middle[0], z - middle[1]) < reach;
            if (far) far.visible = !g.visible;
            if (g.visible && !room.made) room.make();
            if (room.baking && ms) { room.work(ms * (this.started ? 1 : 4)); ms = 0; }
        }
    }

    step(inp, dt) {
        this.yaw -= inp.lookX + inp.turn * 1.9 * dt; this.pitch = clamp(this.pitch - inp.lookY, -1.5, 1.5);
        let fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), fy = 0;
        const rx = -fz, rz = fx;
        if (this.fly) {
            if (inp.wheel) this.flySpeed = clamp(this.flySpeed * Math.exp(-inp.wheel * 0.0012), 0.15, 6);
            fy = Math.sin(this.pitch); fx *= Math.cos(this.pitch); fz *= Math.cos(this.pitch);
        }
        const speed = this.fly ? FLY * this.flySpeed * (1 + 2 * inp.run) : WALK + (RUN - WALK) * inp.run, k = 1 - Math.exp(-dt * (this.fly ? 6 : 11));
        this.vel.x += ((fx * inp.f + rx * inp.s) * speed - this.vel.x) * k;
        this.vel.z += ((fz * inp.f + rz * inp.s) * speed - this.vel.z) * k;
        this.vel.y += ((this.fly ? fy * inp.f + inp.up : 0) * speed - this.vel.y) * k;
        const n = Math.max(1, Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / 0.12));
        for (let i = 0; i < n; i++) {
            const { x, z } = this.pos;
            this.pos.x += this.vel.x * dt / n; this.pos.z += this.vel.z * dt / n;
            if (this.fly) continue;
            this.world.collide(this.pos, RADIUS, this.feet);
            if (this.crossed(x, z)) { this.pos.x = x; this.pos.z = z; }
            const g = this.world.floor(this.pos.x, this.pos.z, this.feet);
            if (n > 1 && Math.abs(g - this.feet) < 0.5) this.feet += (g - this.feet) * 0.25;      // steps, when one runs up them
        }
        this.world.keep(this.pos, 4);
        const g = this.world.floor(this.pos.x, this.pos.z, this.feet);
        if (this.fly) this.feet = Math.max(this.feet + this.vel.y * dt, this.world.height(this.pos.x, this.pos.z) - 0.2);
        else this.feet += (g - this.feet) * (1 - Math.exp(-dt * 14));
    }

    // In a narrow corner two walls can push the visitor through a third one: true when the way from (x, z) crosses a wall or ends almost
    // inside one, nearer to it than before
    crossed(x, z) {
        const { x: X, z: Z } = this.pos, y = this.feet, side = (a, b, c, d, p, q) => (c - a) * (q - b) - (d - b) * (p - a);
        const gap = (a, b, c, d, p, q) => { const u = c - a, v = d - b, t = clamp(((p - a) * u + (q - b) * v) / (u * u + v * v || 1), 0, 1); return Math.hypot(p - a - u * t, q - b - v * t); };
        for (const [p, q] of [[x, z], [X, Z]]) for (const [a, b, c, d, lo, hi] of this.world.grid.get(Math.floor(p / 8) * 10007 + Math.floor(q / 8)) || []) {
            if (y < lo || y > hi) continue;
            if (side(a, b, c, d, x, z) * side(a, b, c, d, X, Z) < 0 && side(x, z, X, Z, a, b) * side(x, z, X, Z, c, d) < 0) return true;
            const near = gap(a, b, c, d, X, Z);
            if (near < 0.1 && near < gap(a, b, c, d, x, z)) return true;
        }
        return false;
    }

    hud(dt) {
        this.hudTime = (this.hudTime || 0) + dt;
        if (this.hudTime < 0.15) return;
        this.hudTime = 0;
        const { x, z } = this.pos, name = !this.fly && (zone(x, z, this.feet) || this.rooms[1]?.userData.inside(x, z) && this.rooms[1].userData.name) || this.world.streetAt(x, z) || 'Petra', storey = this.fly ? -1 : floorAt(x, z, this.feet);
        const where = this.fly ? t('Flying') : storey < 0 ? 'Petra, Mallorca' : ['Hotel Bytra', ...FLOORS[storey] === name ? [] : [t(FLOORS[storey])]].join(' · ');
        if (name !== this.name) { this.name = name; $('street').textContent = t(name); }
        if (where !== this.where) $('where').textContent = this.where = where;
        if (this.started) this.plan.draw();
        if (this.started && !this.guide.on && !this.journey.busy && (this.saves = (this.saves || 0) + 1) % 8 === 0) this.saveHash();
    }
}

setLanguage(language());
load().then(world => { window.app = new App(world); document.body.classList.remove('loading'); bytraStart.done(); })
    .catch(e => { console.error(e); bytraStart.failed(); });
