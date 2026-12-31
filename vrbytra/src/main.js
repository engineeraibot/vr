// The hotel Bytra with the church and the houses next to it. The village part comes from ../vrpetra: this page loads a small
// piece of its data and uses its modules. What is new here is the inside of the hotel and its courtyard.
import * as THREE from 'three';
import './words.js';
import { World } from '../../vrpetra/src/world.js';
import { evenly, fromAbove, makeTextures, weathered } from '../../vrpetra/src/textures.js';
import { buildGround, Sky, HOURS } from '../../vrpetra/src/ground.js';
import { landTexture, openSky, shaded } from '../../vrpetra/src/light.js';
import { Houses } from '../../vrpetra/src/houses.js';
import { buildEnclosures } from '../../vrpetra/src/enclosures.js';
import { buildSetts } from '../../vrpetra/src/station_square.js';
import { buildChurch } from '../../vrpetra/src/church.js';
import { buildChurchInside } from '../../vrpetra/src/church_inside.js';
import { Input } from '../../vrpetra/src/input.js';
import { BodyMotion } from '../../vrpetra/src/motion.js';
import { PhoneHead, StereoView, VIEWERS } from '../../vrpetra/src/cardboard.js';
import { json, marked } from '../../vrpetra/src/files.js';
import { language, onLanguage, put, setLanguage, t } from '../../vrpetra/src/lang.js';
import { buildHotel } from './hotel.js';
import { buildInside } from './inside.js';
import { PLACES, zone } from './places.js';
import { buildHorizon, buildSetting, buildVillage } from './setting.js';

const EYE = 1.62, WALK = 2.6, RUN = 6, FLY = 11, RADIUS = 0.27;
const UP = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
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

class App {
    constructor(world) {
        this.world = world;
        this.isTouch = matchMedia('(pointer: coarse)').matches;
        this.isPhone = this.isTouch && !/OculusBrowser|Quest|Pico|Wolvic/i.test(navigator.userAgent);
        const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        r.setPixelRatio(Math.min(devicePixelRatio, this.isPhone ? 1.5 : 2));
        r.setSize(innerWidth, innerHeight);
        r.xr.enabled = true;
        r.shadowMap.enabled = true;
        r.shadowMap.type = this.isPhone ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
        r.shadowMap.autoUpdate = false;
        document.body.prepend(r.domElement);
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(70, 1, 0.06, 80000);
        this.rig = new THREE.Group();
        this.rig.add(this.camera);
        this.scene.add(this.rig);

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

        this.motion = new BodyMotion();
        this.phoneHead = new PhoneHead();
        this.stereo = new StereoView(r);
        this.input = new Input(r.domElement, this.motion, { move: $('stick-move'), look: $('stick-look') });
        this.pos = new THREE.Vector3();
        this.vel = new THREE.Vector3();
        this.feet = this.yaw = this.pitch = this.rigYaw = this.place = 0;
        this.flySpeed = 1;
        this.headPos = new THREE.Vector3(); this.headBase = new THREE.Vector3(); this.headQuat = new THREE.Quaternion();
        this.needRecenter = true;
        this.clock = new THREE.Clock();
        this.label = this.makeLabel();
        this.setupUI();
        if (!this.fromHash()) this.goTo(0);
        this.onResize();
        r.setAnimationLoop((_, f) => this.frame(f));
    }

    get inVR() { return this.renderer.xr.isPresenting || this.stereo.active; }

    // ------------------------------------------------------------ page
    setupUI() {
        const canvas = this.renderer.domElement, status = $('status'), startXR = () => this.enterXR().catch(e => put(status, 'VR could not start: {e}', { e: e.message }));
        document.body.classList.toggle('touch', this.isTouch);
        const headset = navigator.xr?.isSessionSupported ? navigator.xr.isSessionSupported('immersive-vr').catch(() => false) : Promise.resolve(false);
        if (this.isPhone) {
            $('enterVR').hidden = $('viewerBox').hidden = false;
            $('enterVR').onclick = () => this.enterPhoneVR();
            $('webxr').onclick = startXR;
            headset.then(ok => { $('webxr').hidden = !ok; });
            $('viewer').innerHTML = Object.keys(VIEWERS).map(k => `<option value="${k}">${{ v2: 'Cardboard 2', v1: 'Cardboard 1', none: '–' }[k]}</option>`).join('');
            $('viewer').value = this.stereo.viewerId;
            $('viewer').onchange = e => this.stereo.setViewer(e.target.value);
        } else { $('enterVR').onclick = startXR; headset.then(ok => { $('enterVR').hidden = !ok; }); }
        const words = () => {
            $('credits').textContent = t(this.world.data.attribution);
            $('places').innerHTML = PLACES.map((p, i) => `<button data-i="${i}"><span>${t(p.name)}</span>${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}</button>`).join('');
            this.name = null;
        };
        words();
        onLanguage(words);
        put($('walk'), 'Look around');
        $('walk').disabled = false;
        $('walk').onclick = () => this.start();
        $('places').onclick = e => { const b = e.target.closest('button'); if (b) { this.menu(false); this.visit(+b.dataset.i); this.lock(); } };
        for (const [id, f] of [['b-places', () => this.menu()], ['b-light', () => this.nextLight()], ['b-fly', () => this.toggleFly()], ['b-help', () => this.help()]]) $(id).onclick = f;
        this.input.onKey = code => {
            if (!this.started) { if (code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') this.start(); return; }
            if (/^Digit[1-9]$/.test(code) && PLACES[+code[5] - 1]) this.visit(+code[5] - 1);
            else ({ KeyF: () => this.toggleFly(), KeyM: () => this.menu(), KeyT: () => this.nextLight(), KeyH: () => this.help(), Escape: () => this.menu(false), KeyR: () => { this.needRecenter = true; } })[code]?.();
        };
        // the pointer is caught with a click; without that, dragging turns the view
        let dragged = 0;
        canvas.addEventListener('pointerdown', () => { dragged = 0; });
        canvas.addEventListener('pointermove', e => {
            if (!this.started || document.pointerLockElement === canvas || e.pointerType !== 'mouse' || !(e.buttons & 3)) return;
            dragged += Math.abs(e.movementX) + Math.abs(e.movementY);
            this.input.lookX -= e.movementX * 0.004; this.input.lookY -= e.movementY * 0.004;
        });
        canvas.addEventListener('click', () => { if (this.started && !this.inVR && dragged < 6) { this.menu(false); this.lock(); } });
        this.input.onTap = () => this.menu(false);
        canvas.addEventListener('contextmenu', e => e.preventDefault());
        addEventListener('resize', () => this.onResize());
        matchMedia('(orientation: portrait)').addEventListener('change', () => { this.input.releaseSticks(); setTimeout(() => this.onResize(), 400); });
        addEventListener('hashchange', () => { if (location.hash !== this.hash) this.fromHash(); });
        addEventListener('pagehide', () => { if (this.started) this.saveHash(); });
        document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && this.stereo.active) this.exitPhoneVR(); });
        canvas.addEventListener('webglcontextrestored', () => location.reload());
    }

    start() { this.started = true; this.showTitle(false); this.lock(); if (this.isTouch) this.motion.enable(); }
    showTitle(on) { $('title').hidden = !on; $('hud').hidden = on; if (on) { this.started = false; put($('walk'), 'Continue'); document.exitPointerLock?.(); } }
    help() { this.menu(false); this.showTitle(true); $('walk').focus(); }
    menu(on = $('places').hidden) { $('places').hidden = !on; $('b-places').setAttribute('aria-expanded', on); if (on) document.exitPointerLock?.(); }
    lock() { if (this.isTouch || this.inVR) return; const p = this.renderer.domElement.requestPointerLock?.(); p?.catch?.(() => {}); }
    toggleFly(on = !this.fly) { this.fly = on; this.flySpeed = 1; if (on) this.feet += 0.4; $('b-fly').setAttribute('aria-pressed', on); }
    nextLight() { this.sky.set(this.sky.index + 1); this.toast(t(HOURS[this.sky.index].name)); }
    toast(text) { $('toast').textContent = text; $('toast').classList.add('on'); clearTimeout(this.toasting); this.toasting = setTimeout(() => $('toast').classList.remove('on'), 1600); }

    // ------------------------------------------------------------ places
    visit(i) {
        if (this.inVR) return this.goTo(i);
        $('veil').classList.add('on');
        clearTimeout(this.going);
        this.going = setTimeout(() => { this.goTo(i); $('veil').classList.remove('on'); }, 240);
    }

    goTo(i) {
        const p = PLACES[i];
        this.place = i;
        this.moveTo(p.x, p.z, p.y ?? -Infinity, Math.atan2(p.x - p.look[0], p.z - p.look[1]), p.pitch ?? -0.03);
        if (p.up) { this.toggleFly(true); this.feet = p.up; }
    }

    moveTo(x, z, y, yaw, pitch = 0) {
        this.pos.set(x, 0, z);
        this.feet = this.world.floor(x, z, y);
        this.toggleFly(false);
        this.vel.set(0, 0, 0);
        this.yaw = yaw; this.pitch = pitch;
        this.needRecenter = true;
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
        if (!this.inVR) $('veil').classList.add('on');
        this.toast(t(up ? 'Go up' : 'Go down'));
        setTimeout(() => {
            this.feet = up ? L.high : L.low;
            this.yaw = L.yaw; this.pitch = 0; this.needRecenter = true;
            this.waited = -1e6;                                // only once until one walks out
            this.riding = false;
            $('veil').classList.remove('on');
        }, 420);
    }

    // ------------------------------------------------------------ VR
    enterPhoneVR() {
        Promise.all([this.motion.enable(), this.phoneHead.enable()]);
        Promise.resolve(document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })).catch(() => {}).then(() => screen.orientation?.lock?.('landscape').catch(() => {}));
        navigator.wakeLock?.request('screen').then(l => { this.wake = l; }).catch(() => {});
        this.stereo.active = this.started = true;
        this.showTitle(false);
        document.body.classList.add('vr');
        this.needRecenter = true;
        history.pushState({ vr: true }, '');
        addEventListener('popstate', () => this.exitPhoneVR(), { once: true });
    }

    exitPhoneVR() { if (!this.stereo.active) return; this.stereo.active = false; this.wake?.release().catch(() => {}); this.leftVR(); }

    leftVR() {
        this.hasHead = this.label.visible = false;
        this.camera.position.set(0, 0, 0);
        document.body.classList.remove('vr');
        this.onResize();
        this.showTitle(true);
    }

    async enterXR() {
        const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] });
        let type = 'local-floor';
        try { await session.requestReferenceSpace(type); } catch { type = 'local'; }
        this.renderer.xr.setReferenceSpaceType(type);
        await this.renderer.xr.setSession(session);
        session.addEventListener('selectstart', () => this.input.selectStart());
        session.addEventListener('selectend', () => this.input.selectEnd());
        session.addEventListener('end', () => this.leftVR());
        this.started = this.needRecenter = true;
        this.showTitle(false);
    }

    // The name of the room, in front of the eyes for a few seconds in VR
    makeLabel() {
        const c = document.createElement('canvas');
        c.width = 1024; c.height = 160;
        const map = new THREE.CanvasTexture(c);
        map.colorSpace = THREE.SRGBColorSpace;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.156), new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, fog: false }));
        m.position.set(0, -0.34, -1.6); m.renderOrder = 20; m.visible = false;
        this.camera.add(m);
        return m;
    }

    showLabel(text) {
        const { map } = this.label.material, g = map.image.getContext('2d');
        g.clearRect(0, 0, 1024, 160);
        g.fillStyle = 'rgba(43,34,29,0.72)'; g.beginPath(); g.roundRect(8, 20, 1008, 120, 40); g.fill();
        g.fillStyle = '#fff6e0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 60px Georgia, serif';
        g.fillText(text, 512, 82, 920);
        map.needsUpdate = true;
        this.labelTime = 3;
    }

    onResize() {
        if (this.renderer.xr.isPresenting) return;
        this.camera.aspect = innerWidth / innerHeight;
        this.camera.fov = innerWidth < innerHeight ? 82 : 70;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(innerWidth, innerHeight);
    }

    // ------------------------------------------------------------ every frame
    frame(xrFrame) {
        const dt = Math.min(this.clock.getDelta(), 0.05), now = performance.now() / 1000;
        const xr = this.renderer.xr.isPresenting, phone = this.stereo.active && !xr, vr = xr || phone;
        if (xr && xrFrame) {
            const ref = this.renderer.xr.getReferenceSpace(), pose = ref && xrFrame.getViewerPose(ref);
            if (pose) {
                const { position: p, orientation: o } = pose.transform;
                this.headPos.set(p.x, p.y, p.z); this.headQuat.set(o.x, o.y, o.z, o.w); this.hasHead = true;
                if (!pose.emulatedPosition) this.motion.feedHead(p.y, now, dt);
            }
        } else if (phone && this.phoneHead.update()) { this.headQuat.copy(this.phoneHead.quat); this.headPos.set(0, 0, 0); this.hasHead = true; }
        this.motion.update(now, dt);
        this.input.holdWalks = vr || !this.isTouch;
        const inp = this.input.poll(dt, xr ? this.renderer.xr.getSession() : null, vr);
        if (this.started) { this.step(inp, dt, vr); this.lift(dt); }
        this.placeCamera(dt, vr, phone);
        this.hud(dt, vr);
        this.showRooms(5);
        this.houses.showNear(_v.set(this.pos.x, this.feet + EYE, this.pos.z), this.isPhone ? 40 : 130);
        this.sky.follow(vr ? this.rig.position : this.camera.position);
        if (phone) this.stereo.render(this.scene, this.camera); else this.renderer.render(this.scene, this.camera);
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

    step(inp, dt, vr) {
        if (vr) {
            if (inp.snap) this.rigYaw -= inp.snap * Math.PI / 6;
            if (inp.next) this.goTo((this.place + 1) % PLACES.length);
            if (this.needRecenter && this.hasHead) {
                this.needRecenter = false;
                _v.set(0, 0, -1).applyQuaternion(this.headQuat);
                this.rigYaw = this.yaw - Math.atan2(-_v.x, -_v.z);
                this.headBase.copy(this.headPos);
            }
            _v.set(0, 0, -1).applyQuaternion(this.headQuat).applyAxisAngle(UP, this.rigYaw);
            if (Math.hypot(_v.x, _v.z) > 0.05) this.yaw = Math.atan2(-_v.x, -_v.z);
        } else { this.yaw -= inp.lookX + inp.turn * 1.9 * dt; this.pitch = clamp(this.pitch - inp.lookY, -1.5, 1.5); }
        let fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), fy = 0;
        const rx = -fz, rz = fx;
        if (this.fly && !vr) {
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

    placeCamera(dt, vr, phone) {
        const y = this.feet + EYE;
        if (vr) {
            if (phone) { this.camera.position.set(0, 0, 0); this.camera.quaternion.copy(this.headQuat); }
            this.headBase.lerp(this.headPos, 1 - Math.exp(-dt / 8));
            _v.copy(this.headBase).applyAxisAngle(UP, this.rigYaw);
            this.rig.position.set(this.pos.x - _v.x, y - _v.y, this.pos.z - _v.z);
            this.rig.rotation.set(0, this.rigYaw, 0);
            return;
        }
        this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0);
        this.camera.position.set(this.pos.x, y, this.pos.z);
        this.camera.quaternion.copy(_q.setFromEuler(_e.set(this.pitch, this.yaw, 0, 'YXZ')));
    }

    hud(dt, vr) {
        if (this.labelTime > 0) { this.labelTime -= dt; this.label.visible = vr && this.labelTime > 0; this.label.material.opacity = Math.min(1, this.labelTime / 0.6); }
        this.hudTime = (this.hudTime || 0) + dt;
        if (this.hudTime < 0.15) return;
        this.hudTime = 0;
        const { x, z } = this.pos, name = !this.fly && (zone(x, z, this.feet) || this.rooms[1]?.userData.inside(x, z) && this.rooms[1].userData.name) || this.world.streetAt(x, z) || 'Petra', where = this.fly ? t('Flying') : 'Petra, Mallorca';
        if (name !== this.name) { this.name = name; $('street').textContent = t(name); if (this.started) this.showLabel(t(name)); }
        if (where !== this.where) $('where').textContent = this.where = where;
        if (this.started && !vr && (this.saves = (this.saves || 0) + 1) % 8 === 0) this.saveHash();
    }
}

setLanguage(language());
load().then(world => { window.app = new App(world); document.body.classList.remove('loading'); })
    .catch(e => { console.error(e); put($('status'), 'The scene could not be loaded: {e}', { e: e.message }); });
