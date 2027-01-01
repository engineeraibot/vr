import { copyPictures, restorePictures, wiped } from './canvas.js';
import * as THREE from 'three';
import { World, PLACES } from './world.js';
import { evenly, fromAbove, makeTextures, weathered } from './textures.js';
import { buildAround } from './around.js';
import { buildGround, Sky, drawMap } from './ground.js';
import { Houses } from './houses.js';
import { buildChurch } from './church.js';
import { buildChurchInside } from './church_inside.js';
import { buildConvent } from './convent.js';
import { buildConventInside, openConvent } from './convent_inside.js';
import { buildEnclosures } from './enclosures.js';
import { buildSchoolyards } from './schoolyard.js';
import { buildSerraInside, openHouses } from './serra_inside.js';
import { buildTheatreInside, openTheatre } from './theatre_inside.js';
import { buildOffices } from './offices.js';
import { buildTownhall } from './townhall.js';
import { buildHotel } from './hotel.js';
import { buildBarStop } from './barstop.js';
import { buildBonany } from './bonany.js';
import { Crossing } from './crossing.js';
import { Shops } from './shops.js';
import { buildBonanyInside } from './bonany_inside.js';
import { buildLandmarks } from './landmarks.js';
import { Routes } from './routes.js';
import { buildCasino } from './casino.js';
import { buildCorners, openCorners } from './corners.js';
import { buildEsCine, openEsCine } from './escine.js';
import { buildFora, openFora } from './fora.js';
import { buildLoggia, openLoggia } from './loggia.js';
import { buildMonterrey, openMonterrey } from './monterrey.js';
import { buildJanuary, openJanuary } from './january.js';
import { buildSolFont, buildSolRow, openSolFont, openSolRow } from './solfont.js';
import { buildBellavista, openBellavista } from './bellavista.js';
import { buildVilla, openVilla } from './villa.js';
import { buildSetts, buildStationSquare } from './station_square.js';
import { buildRailway } from './railway.js';
import { buildSchool } from './school.js';
import { buildSports, openSports } from './sports.js';
import { buildKids } from './kids.js';
import { buildTouches } from './touches.js';
import { buildSerra } from './serra.js';
import { buildFronts } from './fronts.js';
import { buildProps } from './props.js';
import { buildPots } from './pots.js';
import { Editor } from './editor.js';
import { landTexture, openSky, shaded } from './light.js';
import { Survey } from './survey.js';
import { Cinema } from './screen.js';
import { onLanguage, put, t } from './lang.js';
import { Tours } from './tours.js';
import { Festivals } from './festivals.js';
import { Finder } from './finder.js';
import { Input } from './input.js';
import { Interface } from './ui.js';
import { Journey } from './journey.js';
import { MapView } from './mapview.js';
import { BodyMotion } from './motion.js';
import { PhoneHead, StereoView } from './cardboard.js';

const EYE = 1.65, WALK = 3.0, RUN = 7.5, FLY = 14, RADIUS = 0.35;
// where the parts are that are built after the opening: west, north, east and south
const KIDS = [54, -281, 106, -237], SCHOOL = [331, 74, 470, 293], RAILWAY = [-639, -564, 650, -239];
const UP = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const $ = id => document.getElementById(id);
const clamp = THREE.MathUtils.clamp;

class App {
    constructor(world) {
        this.world = world;
        this.started = false;
        this.isTouch = matchMedia('(pointer: coarse)').matches;
        this.isPhone = this.isTouch && !/OculusBrowser|Quest|Pico|Wolvic/i.test(navigator.userAgent);

        const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        r.setPixelRatio(Math.min(devicePixelRatio, this.isPhone ? 1.5 : 2));
        r.setSize(innerWidth, innerHeight);
        r.xr.enabled = true;
        r.shadowMap.enabled = true;
        r.shadowMap.type = this.isPhone ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
        r.shadowMap.autoUpdate = false;            // nothing moves: drawn once, and again after an edit
        document.body.prepend(r.domElement);

        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.08, 80000);
        this.rig = new THREE.Group();
        this.rig.add(this.camera);
        this.scene.add(this.rig);

        const tex = makeTextures();
        const aerial = this.aerial(world.aerialImage);
        const lam = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
        this.materials = {
            stone: weathered(lam({ map: tex.stone, color: evenly('stone') }), tex.weather, '#d6cfc4'),
            plaster: weathered(lam({ map: tex.plaster, color: evenly('plaster') }), tex.weather, '#d6d1c8', 1),
            rubble: weathered(lam({ map: tex.rubble, color: evenly('rubble') }), tex.weather, '#cbc5bb'),
            tiles: weathered(lam({ map: tex.tiles }), tex.weather, '#c6bfae'),
            roofs: fromAbove(weathered(lam({ map: tex.tiles, color: evenly('tiles') }), tex.weather, '#c6bfae'), aerial, world),
            edges: weathered(lam({ map: tex.tiles, color: evenly('tiles') }), tex.weather, '#c6bfae'),
            terrace: fromAbove(weathered(lam({ map: tex.plaster, color: evenly('plaster') }), tex.weather, '#c6c0b6'), aerial, world),
            openings: lam({ map: tex.openings, alphaTest: 0.5 }),
            plain: lam({}),
            far: lam({}),
            dark: new THREE.MeshBasicMaterial({ vertexColors: true }),
            leaves: lam({ map: tex.leaves }),
            foliage: lam({ map: tex.foliage, alphaTest: 0.45, side: THREE.DoubleSide }),
            frond: lam({ map: tex.frond, alphaTest: 0.4, side: THREE.DoubleSide }),
        };
        const open = openSky(world);
        world.land = landTexture(world);
        for (const k of ['stone', 'plaster', 'rubble', 'edges', 'openings', 'leaves', 'plain']) shaded(this.materials[k], open, world);
        this.sky = new Sky(this.scene, r, this.isPhone);
        this.editor = new Editor(this);            // loads saved changes before the houses are built
        openHouses(world);
        openTheatre(world);
        openCorners(world); openEsCine(world); openVilla(world); openFora(world); openLoggia(world); openSolFont(world); openSolRow(world); openMonterrey(world); openJanuary(world); openBellavista(world); openSports(world);
        this.houses = new Houses(world, this.materials);
        const church = buildChurch(world, this.materials), convent = buildConvent(world, this.materials);
        openConvent(world, convent);
        this.rooms = [];        // the buildings one can walk into; they follow in prepare()
        this.scene.add(buildGround(world, tex, aerial, m => shaded(m, open, world)), this.houses.group, church, convent, buildTownhall(world, this.materials), buildHotel(world, this.materials), buildLandmarks(world, this.materials), buildCasino(world, this.materials), buildCorners(world, this.materials), buildEsCine(world, this.materials), buildSetts(world, tex, m => shaded(m, open, world)), buildTouches(world, this.materials, tex, m => shaded(m, open, world)), buildEnclosures(world, this.materials), buildFronts(world, this.houses, this.materials), buildProps(world, this.materials, tex), buildPots(world, this.materials));

        const plain = this.scene.children.slice();
        const seen = [this.houses.group, church, convent];       // from the hill of Bonany
        this.small = plain.slice(plain.indexOf(this.houses.group) + 1).filter(o => !seen.includes(o));
        this.prepare(church, convent, tex, m => shaded(m, open, world));
        this.around = buildAround(world, tex, './data/', this.isPhone, this.hermitage).then(g => { this.scene.add(g); this.small.wood = g.getObjectByName('wood'); this.away = null; }).catch(e => console.warn('no surroundings', e));
        this.trees = this.scene.getObjectsByProperty('name', 'trees');
        this.motion = new BodyMotion();
        this.phoneHead = new PhoneHead();
        this.stereo = new StereoView(r);
        this.input = new Input(r.domElement, this.motion, { move: $('stick-move'), look: $('stick-look') });

        this.pos = new THREE.Vector3();
        this.feet = 0;
        this.yaw = this.pitch = 0;
        this.fly = false;
        this.flySpeed = 1;
        this.vel = new THREE.Vector3();
        this.place = 0;
        this.rigYaw = 0;
        this.headPos = new THREE.Vector3();
        this.headBase = new THREE.Vector3();
        this.headQuat = new THREE.Quaternion();
        this.hasHead = false;
        this.needRecenter = true;
        this.street = '';
        this.clock = new THREE.Clock();

        this.label = this.makeLabel();
        this.map = drawMap(world, 1400);
        this.journey = new Journey(this);
        this.ui = new Interface(this);
        this.survey = new Survey(this);
        this.crossing = new Crossing(this, PLACES.findIndex(p => world.site.covers(p.x, p.z)), 0);
        this.shops = new Shops(this, './data/');
        this.routes = new Routes(this, './data/');
        this.atlas = new MapView(this);
        this.tours = new Tours(this, './data/');
        this.festivals = new Festivals(this, './data/');
        this.finder = new Finder(this);
        this.setupUI();
        if (!this.fromHash()) this.goTo(0);
        this.onResize();
        this.survey.restore();
        this.comeBack();
        this.finder.resume();
        r.setAnimationLoop((t, frame) => this.frame(frame));
    }

    // The page opens with the streets around the visitor. All the rest is built straight after it, whatever the visitor does, in
    // short turns between the pictures and the nearest first: the other blocks of houses, the rooms of the buildings, the
    // railway, the school, the station square, the sports ground, single houses made by hand, and the hermitage of Bonany. `prepared` is kept once all is there.
    // A piece has a place (at: a point, or an area from west and north to east and south) and may work in steps.
    prepare(church, convent, tex, shade) {
        const { world, materials, houses } = this, enter = (g, parent) => { this.rooms.push(g); parent?.add(g); if (g.userData.far) this.scene.add(g.userData.far); };
        const add = (...list) => { this.scene.add(...list); this.small.push(...list); this.away = null; };
        const at = o => [o.position.x, o.position.z], home = PLACES.find(p => p.name.startsWith('Casa natal')), hill = [world.site.x, world.site.z];
        const app = this, bonany = function* () { app.scene.add(app.bonany = yield* buildBonany(world, materials)); app.away = null; };
        this.pace = 30;
        this.later = [
            ...[...houses.chunks].map(([key, c]) => ({ at: c.reach, key, build: () => houses.building(key) })),
            { at: [469, -184, 690, -7], build: function* () { add(yield* buildSports(world, materials, tex, shade)); } },
            { at: [-14, -285, 280, -130], more: [240, -215, 523, 146], build: function* () { add(yield* buildStationSquare(world, materials, tex, shade)); } },
            { at: [66, -262, 102, -229], build: () => add(buildOffices(world, materials)) },
            { at: [317, -158, 353, -133], build: () => add(buildBarStop(world, materials)) },
            { at: [-81, 579, -9, 725], build: function* () { add(yield* buildBellavista(world, materials)); } },
            { at: [-138, 308, -59, 355], build: () => add(buildSerra(world, materials)) },
            { at: [154, -1, 220, 173], build: () => add(buildFora(world, materials), buildLoggia(world, materials)) },
            { at: [245, 5, 515, 216], build: function* () { add(yield* buildMonterrey(world, materials)); } },
            { at: [-25, -190, 186, 140], build: function* () { add(yield* buildJanuary(world, materials)); } },
            { at: [207, -23, 217, -18], build: () => add(buildSolRow(world, materials)) },
            { at: [110, 4, 121, 14], build: () => add(buildSolFont(world, materials)) },
            { at: [291, -47, 319, -20], build: () => add(buildVilla(world, materials)) },
            { at: [248, -28, 280, 1], build: () => this.theatre(enter) },
            { at: at(church), wait: 100, build: function* () { enter(yield* buildChurchInside(world, church, materials), church); } },
            { at: at(convent), wait: 100, build: function* () { enter(yield* buildConventInside(world, convent, materials), convent); } },
            { at: [home.x, home.z], wait: 100, build: () => { for (const g of buildSerraInside(world, materials)) enter(g, this.scene); } },
            { at: KIDS, build: function* () { add(yield* buildKids(world, materials, tex, shade)); } },
            { at: SCHOOL, build: function* () { add(buildSchool(world, materials)); yield; add(buildSchoolyards(world, materials)); } },
            { at: RAILWAY, build: function* () { add(yield* buildRailway(world, materials)); } },
            { at: hill, wait: -2900, build: bonany },      // the land around waits for it
            { at: hill, build: function* () { enter(yield* buildBonanyInside(world, app.bonany.userData.front, materials)); } },
            { at: hill, build: () => this.crossing.build() },
        ];
        this.hermitage = new Promise(done => { this.later.find(p => p.wait < 0).done = done; });
        this.prepared = new Promise(done => {
            const next = () => {
                // a part of the time between two pictures: more while the first page is still open
                const end = performance.now() + (document.hidden ? 200 : clamp(this.pace * (this.started ? 0.35 : 0.8), this.started ? 6 : 25, 150));
                while (this.later.length && performance.now() < end) {
                    const rank = p => this.gap(p, this.pos.x, this.pos.z) + (p.wait || 0);
                    this.now ||= this.later.reduce((a, b) => rank(b) < rank(a) ? b : a);
                    this.work(this.now);
                }
                if (this.later.length) setTimeout(next, this.pace * (this.started ? 0.6 : 0.1)); else { this.sky.redraw(); done(); }
            };
            setTimeout(next, 100);
        });
    }

    // The theatre brings its screen along
    theatre(enter) {
        for (const g of buildTheatreInside(this.world, this.materials)) {
            enter(g, this.scene);
            this.cinema = new Cinema(this, g.userData.screen, './data/');
            if (this.tours?.data) this.cinema.setLang(this.tours.lang, this.tours.data);
        }
    }

    // Metres from a place to a piece
    gap({ at: [x0, z0, x1 = x0, z1 = z0], more }, x, z) { return Math.min(more ? this.gap({ at: more }, x, z) : Infinity, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1))); }

    // One step of a piece
    work(piece) {
        try {
            piece.steps ||= piece.build() || [][Symbol.iterator]();
            if (!piece.steps.next().done) return;
        } catch (e) { console.error(e); }
        this.later.splice(this.later.indexOf(piece), 1);
        if (this.now === piece) this.now = null;
        piece.done?.();
        if (!piece.cables && this.gap(piece, this.sky.at.x, this.sky.at.z) < 150) this.sky.redraw(false);
        if (!piece.key) return;
        if (!this.later.some(p => p.key)) this.later.push({ at: [this.pos.x, this.pos.z], wait: -5000, cables: true, build: () => this.houses.strings(), done: () => this.sky.redraw() });
    }

    build(piece) { while (this.later.includes(piece)) this.work(piece); }

    // Builds at once what is still missing around a place, before one stands there
    buildNear(x, z) {
        const hill = this.world.site.covers(x, z), near = p => hill ? this.world.site.covers(...p.at) : this.gap(p, x, z) < 100;
        const list = this.later.filter(near);
        for (const piece of list) this.build(piece);
        if (!list.length) return;
        const { houses } = this;                          // their cables; those of the whole village follow
        for (const _ of houses.strings(new Set([...houses.chunks].filter(([, c]) => this.gap({ at: c.reach }, x, z) < 100).map(([key]) => key))));
        this.sky.redraw();
    }

    // All houses at once, for the views that need every one of them
    finish(cables) {
        for (const kind of cables ? ['key', 'cables'] : ['key']) for (const piece of this.later.filter(p => p[kind])) this.build(piece);
    }

    // The aerial photo as a texture, smaller on phones to save memory.
    aerial(image) {
        let source = image;
        if (this.isPhone) {
            source = document.createElement('canvas');
            source.width = source.height = 2048;
            source.getContext('2d').drawImage(image, 0, 0, 2048, 2048);
        }
        const t = new THREE.Texture(source);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        t.needsUpdate = true;
        return t;
    }

    get inVR() { return this.renderer.xr.isPresenting || this.stereo.active; }

    // ------------------------------------------------------------ page
    setupUI() {
        const enter = $('enterVR'), status = $('status'), xr = $('webxr');
        const startXR = () => this.enterXR().catch(e => { put(status, 'VR could not start: {e}', { e: e.message }); });
        const check = navigator.xr?.isSessionSupported ? navigator.xr.isSessionSupported('immersive-vr').catch(() => false) : Promise.resolve(false);
        if (this.isPhone) {
            enter.onclick = () => this.enterPhoneVR();
            xr.onclick = startXR;
            $('b-vr').hidden = false;
            check.then(ok => { xr.hidden = !ok; });
            if (!isSecureContext) put(status, 'Looking around needs the https address.');
        } else {
            enter.onclick = startXR;
            check.then(ok => {
                enter.disabled = $('b-vr').hidden = !ok;
                if (!ok) put(status, 'To try it in VR, open this page on your phone or headset.');
            });
        }
        $('walk').onclick = () => this.start();
        $('viewer').value = this.stereo.viewerId;
        $('viewer').onchange = e => this.stereo.setViewer(e.target.value);
        $('sens').value = String(this.motion.sensitivity);
        $('sens').onchange = e => this.motion.setSensitivity(parseFloat(e.target.value));
        const words = () => {
            $('credits').textContent = t(this.world.data.attribution);
            this.street = null;                                    // the name of a room may change too
        };
        words();
        onLanguage(words);
        const small = $('minimap');
        small.onclick = e => {
            if (!this.bigMap) { this.toggleMap(true); return; }
            const b = small.getBoundingClientRect(), u = (e.clientX - b.left) / b.width, v = (e.clientY - b.top) / b.height;
            if (this.routes.on) { this.routes.tap(u, v); return; }
            if (this.wide) { this.crossing.choose(u, v); return; }
            const away = p => Math.hypot(p.u - u, p.v - v), pin = this.pins().filter(p => away(p) < 0.035).sort((a, c) => away(a) - away(c))[0];
            if (this.shops.tap(u, v, pin ? away(pin) * b.width : Infinity)) return;
            const { cx, cz, half, site } = this.mapped();
            this.toggleMap(false);
            if (pin) this.visit(pin.i);
            else {
                const at = [cx + (2 * u - 1) * half, cz + (2 * v - 1) * half], [x, z] = site ? site.spot(...at) : this.world.freeSpot(...at);
                this.journey.go(() => this.moveTo(x, z, this.yaw));
            }
        };
        for (const [id, f] of [['b-map', () => this.toggleMap()], ['b-fly', () => this.toggleFly()], ['b-edit', () => this.editor.toggle()], ['b-help', () => this.help()]]) {
            $(id).onclick = f;
        }

        $('m-close').onclick = () => { this.toggleMap(false); this.lock(); };

        const canvas = this.renderer.domElement;
        // choosing a house, for the editor or to correct it
        const point = (x, y) => {
            const tool = this.editor.active ? this.editor : this.survey.active ? this.survey : null;
            tool?.pick(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2);
            return !!tool || this.festivals.pick(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2) || this.tours.pick(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2) || !this.tours.touring && this.crossing.pick(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2);
        };
        canvas.addEventListener('click', e => {
            if (!this.started || this.inVR || dragged > 6) return;
            const held = document.pointerLockElement === canvas;        // then the cross in the middle points
            if (!point(held ? innerWidth / 2 : e.clientX, held ? innerHeight / 2 : e.clientY) && !this.isTouch) this.lock();
        });
        this.input.onTap = (x, y) => { if (this.started && !this.inVR) point(x, y); };
        // While the pointer is free: drag to look around. What was dragged is not a click.
        let dragged = 0;
        canvas.addEventListener('pointerdown', () => { dragged = 0; });
        canvas.addEventListener('pointermove', e => {
            if (this.started && document.pointerLockElement !== canvas && e.pointerType === 'mouse' && e.buttons & 3) {
                dragged += Math.abs(e.movementX) + Math.abs(e.movementY);
                this.input.lookX -= e.movementX * 0.004;
                this.input.lookY -= e.movementY * 0.004;
            }
        });
        canvas.addEventListener('contextmenu', e => e.preventDefault());
        this.input.onKey = code => this.key(code);
        addEventListener('resize', () => this.onResize());
        matchMedia('(orientation: portrait)').addEventListener('change', () => {     // the phone was turned
            this.input.releaseSticks();
            this.onResize();
            setTimeout(() => this.onResize(), 400);      // iPhones report the new size late
        });
        addEventListener('hashchange', () => { if (location.hash !== this.hash) this.fromHash(); });
        document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && this.stereo.active) this.exitPhoneVR(); });
        document.addEventListener('visibilitychange', () => { if (!document.hidden && (this.stereo.active || this.finder.live)) this.keepAwake(); });
        $('title').addEventListener('pointerdown', () => { if (this.isTouch) this.enableSensors(); });
        this.motion.onStep = () => { put($('steps'), 'Steps felt: {n}', { n: this.motion.stepCount }); };
        $('phoneBox').hidden = !this.isTouch;
        document.body.classList.toggle('touch', this.isTouch);
    }

    key(code) {
        if (this.started && (this.finder.key(code) || this.festivals.key(code) || this.tours.key(code))) return;
        if (code === 'Escape') {
            if (!this.started) { this.ui.how(false); return; }
            if (this.ui.opened) { this.ui.open(null); return; }
            if (this.bigMap && this.routes.on) this.routes.show(false);
            else if (this.bigMap) this.toggleMap(false);
            else if (this.editor.active) this.editor.toggle(false);
            else if (this.survey.active) this.survey.close();
            return;
        }
        if (!this.started) { if (code === 'Enter') this.start(); return; }
        if (/^Digit[1-9]$/.test(code) && PLACES[+code[5] - 1]) this.visit(+code[5] - 1);
        else if (code === 'KeyF') this.toggleFly();
        else if (code === 'KeyM') this.toggleMap();
        else if (code === 'KeyT') this.nextLight();
        else if (code === 'KeyE') { if (this.survey.active) this.survey.close(); this.editor.toggle(); }
        else if (code === 'KeyG') this.survey.tint();
        else if (code === 'KeyH') this.help();
        else if (code === 'KeyR') this.needRecenter = true;
        else if (code === 'KeyP') this.cinema?.next();
    }

    start() {
        this.started = true;
        this.showTitle(false);
        this.journey.land();
        this.ui.hint();
        if (!this.isTouch) this.lock();
    }

    // A phone that runs short of memory closes a page in the background, or takes back only what the graphics card holds.
    // Then the visitor finds the village again as it was: in the same place, with the same light, without the first page.
    comeBack() {
        const canvas = this.renderer.domElement, read = k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } };
        const write = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
        const leave = () => { if (this.started) this.saveHash(); write('petra-left', this.started ? { at: Date.now(), light: this.sky.index } : null); };
        addEventListener('pagehide', leave);
        const left = read('petra-left');
        if (left && this.isTouch && Date.now() - left.at < 12 * 3600e3 && !this.started) { if (left.light !== this.sky.index) this.sky.set(left.light); this.start(); }

        let lost = false, timer = 0;
        // not given back within a few seconds: load the page again, but not over and over
        const wait = () => {
            clearTimeout(timer);
            if (lost && !document.hidden) timer = setTimeout(() => {
                if (!lost || document.hidden || Date.now() - (read('petra-again') || 0) < 60e3) return;
                write('petra-again', Date.now()); leave(); location.reload();
            }, 3000);
        };
        canvas.addEventListener('webglcontextlost', () => { lost = true; wait(); });
        canvas.addEventListener('webglcontextrestored', async () => {
            this.holding = true;                                  // draw nothing until the pictures are back
            const stone = this.materials.stone.map.image;
            if (wiped(stone)) await restorePictures();
            if (wiped(stone)) { wait(); return; }                 // without its pictures the village would be black
            if (this.renderer.getContext().isContextLost()) return;
            lost = this.holding = false;
            this.mapDirty = true;
            this.sky.redraw();
        });
        Promise.all([this.around, this.prepared]).finally(() => setTimeout(copyPictures, 3000));
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) leave();
            else setTimeout(() => {                               // only the drawn pictures may be gone, for example the small map
                if (!lost && !this.holding && !document.hidden && wiped(this.map)) restorePictures().then(() => { this.mapDirty = true; });
            }, 1000);
            wait();
        });
    }

    showTitle(on) {
        $('title').hidden = !on;
        $('hud').hidden = on;
        this.ui.how(false);
        if (on) { this.started = false; document.exitPointerLock?.(); }
    }

    help() {
        this.clear();
        this.showTitle(true);
        this.ui.how(true);
    }

    // Closes what lies over the picture
    clear() {
        this.ui.open(null);
        this.tours.shut();
        this.festivals.show(false);
        this.finder.show(false);
        if (this.bigMap) this.toggleMap(false);
    }

    lock() {
        if (this.isTouch || this.editor.active || this.survey.active || this.tours.open || this.festivals.open || this.finder.open || this.inVR) return;
        const p = this.renderer.domElement.requestPointerLock?.();
        if (p?.catch) p.catch(() => {});
    }

    toggleFly() {
        this.finder.loose();
        this.fly = !this.fly;
        this.flySpeed = 1;
        if (this.fly) this.feet += 0.5;
        this.flying();
    }

    flying() {
        $('b-fly').classList.toggle('on', this.fly);
        $('b-fly').setAttribute('aria-pressed', this.fly);
        this.where = null;
    }

    toggleMap(on = !this.bigMap) {
        this.bigMap = on;
        $('minimap').classList.toggle('big', on);
        if (on) {
            this.wide = this.crossing.away;
            this.tours.shut();
            this.festivals.show(false);
            this.finder.show(false);
            this.ui.open(null);
            this.ui.quiet();
        }
        this.routes.show(false);
        if (on) this.finder.frame();
        this.ui.sync();
        if (on) document.exitPointerLock?.();
        this.mapDirty = true;
    }

    nextLight() { this.ui.light(this.sky.index + 1); }

    toast(text, ms = 1600) {
        $('toast').textContent = text;
        $('toast').classList.add('on');
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => $('toast').classList.remove('on'), ms);
    }

    // ------------------------------------------------------------ places
    visit(i) {
        this.ui.sign(null);
        this.journey.go(() => this.goTo(i));
    }

    goTo(i) {
        this.place = i;
        const p = PLACES[i];
        this.buildNear(p.x, p.z);
        const [x, z] = p.inside ? [p.x, p.z] : this.world.freeSpot(p.x, p.z);
        this.moveTo(x, z, Math.atan2(-(p.look[0] - x), -(p.look[1] - z)));
    }

    moveTo(x, z, yaw) {
        this.journey.cancel();
        this.finder?.loose();
        this.buildNear(x, z);
        this.pos.set(x, 0, z);
        this.feet = this.world.floor(x, z);
        this.fly = false;
        this.flying();
        this.vel.set(0, 0, 0);
        this.yaw = yaw;
        this.pitch = 0.08;
        this.needRecenter = true;
    }

    // The address keeps your position, so reloading after a code change brings you back.
    fromHash() {
        const m = location.hash.slice(1).split(',').map(Number);
        if (m.length < 3 || m.some(v => !Number.isFinite(v))) return false;
        const p = { x: m[0], z: -m[1] };
        this.world.keep(p);
        this.moveTo(p.x, p.z, -m[2] * Math.PI / 180);
        if (m[3] > 0.5) { this.fly = true; this.feet += m[3]; this.flying(); }
        if (Number.isFinite(m[4])) this.pitch = m[4] * Math.PI / 180;
        return true;
    }

    saveHash() {
        const deg = Math.round((-this.yaw * 180 / Math.PI % 360 + 360) % 360);
        const up = this.fly ? this.feet - this.world.height(this.pos.x, this.pos.z) : 0;
        this.hash = '#' + [this.pos.x.toFixed(1), (-this.pos.z).toFixed(1), deg, up.toFixed(1), Math.round(this.pitch * 180 / Math.PI)].join(',');
        if (location.hash !== this.hash) history.replaceState(null, '', this.hash);
    }

    // ------------------------------------------------------------ VR
    enableSensors() { return Promise.all([this.motion.enable(), this.phoneHead.enable()]); }

    enterPhoneVR() {
        this.finder.stop();
        this.enableSensors();
        const el = document.documentElement;
        Promise.resolve(el.requestFullscreen?.({ navigationUI: 'hide' })).catch(() => {}).then(() => screen.orientation?.lock?.('landscape').catch(() => {}));
        this.keepAwake();
        if (this.editor.active) this.editor.toggle(false);
        if (this.survey.active) this.survey.close();
        this.stereo.active = true;
        this.started = true;
        this.showTitle(false);
        document.body.classList.add('vr');
        this.needRecenter = true;
        history.pushState({ vr: true }, '');
        addEventListener('popstate', () => this.exitPhoneVR(), { once: true });
    }

    exitPhoneVR() {
        if (!this.stereo.active) return;
        this.stereo.active = false;
        this.wakeLock?.release().catch(() => {});
        this.wakeLock = null;
        this.leftVR();
    }

    leftVR() {
        this.hasHead = false;
        this.camera.position.set(0, 0, 0);
        document.body.classList.remove('vr');
        this.label.visible = false;
        this.onResize();
        this.showTitle(true);
    }

    keepAwake() {
        if (!navigator.wakeLock || (this.wakeLock && !this.wakeLock.released)) return;
        navigator.wakeLock.request('screen').then(l => { this.wakeLock = l; }).catch(() => {});
    }

    async enterXR() {
        this.finder.stop();
        this.enableSensors();
        this.motion.startSensorApi();
        const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] });
        let type = 'local-floor';
        try { await session.requestReferenceSpace('local-floor'); } catch { type = 'local'; }
        this.renderer.xr.setReferenceSpaceType(type);
        await this.renderer.xr.setSession(session);
        session.addEventListener('selectstart', () => this.input.selectStart());
        session.addEventListener('selectend', () => this.input.selectEnd());
        session.addEventListener('end', () => this.leftVR());
        if (this.editor.active) this.editor.toggle(false);
        if (this.survey.active) this.survey.close();
        this.started = true;
        this.showTitle(false);
        this.needRecenter = true;
    }

    // Street name shown in front of you in VR for a few seconds.
    makeLabel() {
        const c = document.createElement('canvas');
        c.width = 1024;
        c.height = 160;
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.156), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, fog: false }));
        m.position.set(0, -0.34, -1.6);
        m.renderOrder = 20;
        m.visible = false;
        this.camera.add(m);
        return m;
    }

    showLabel(text) {
        const t = this.label.material.map, g = t.image.getContext('2d');
        g.clearRect(0, 0, 1024, 160);
        g.fillStyle = 'rgba(35,30,24,0.72)';
        g.beginPath(); g.roundRect(8, 20, 1008, 120, 40); g.fill();
        g.fillStyle = '#fff6e0';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        let s = 66;
        do { g.font = `600 ${s}px Georgia, serif`; s -= 3; } while (g.measureText(text).width > 920);
        g.fillText(text, 512, 82);
        t.needsUpdate = true;
        this.labelTime = 3.5;
    }

    onResize() {
        if (this.renderer.xr.isPresenting) return;
        this.camera.aspect = innerWidth / innerHeight;
        this.camera.fov = innerWidth < innerHeight ? 85 : 70;       // upright, 70 would show a very narrow strip
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(innerWidth, innerHeight);
    }

    // ------------------------------------------------------------ every frame
    frame(xrFrame) {
        const dt = Math.min(this.clock.getDelta(), 0.05);
        const xr = this.renderer.xr.isPresenting, phone = this.stereo.active && !xr, vr = xr || phone;
        const now = performance.now() / 1000;
        this.pace += (Math.min(1000 * (now - (this.last || now)), 500) - this.pace) * 0.2;     // milliseconds from picture to picture
        this.last = now;

        if (xr && xrFrame) {
            const ref = this.renderer.xr.getReferenceSpace(), pose = ref && xrFrame.getViewerPose(ref);
            if (pose) {
                const { position: p, orientation: o } = pose.transform;
                this.headPos.set(p.x, p.y, p.z);
                this.headQuat.set(o.x, o.y, o.z, o.w);
                this.hasHead = true;
                if (!pose.emulatedPosition) this.motion.feedHead(p.y, now, dt);
            }
        } else if (phone && this.phoneHead.update()) {
            this.headQuat.copy(this.phoneHead.quat);
            this.headPos.set(0, 0, 0);
            this.hasHead = true;
        }
        this.motion.update(now, dt);
        this.input.holdWalks = vr || !this.isTouch;
        const inp = this.input.poll(dt, xr ? this.renderer.xr.getSession() : null, vr);
        if (this.started && !vr) { this.survey.update(dt, inp); this.finder.update(dt, inp); }
        this.journey.update(dt);
        if (this.started && !this.journey.busy) this.step(inp, dt, vr);
        this.placeCamera(dt, vr, phone);
        this.updateHud(dt, vr);
        this.ui.update(dt, vr);
        this.tours.update(dt, vr);
        this.festivals.update(dt, vr);
        this.cinema?.update(dt, vr);
        const inside = !this.fly && this.rooms.some(g => g.userData.inside(this.pos.x, this.pos.z));
        const away = this.world.site.covers(this.pos.x, this.pos.z);
        const reach = inside ? 70 : this.isPhone && !this.fly ? 180 : Infinity;      // from the street the houses hide the rest
        this.showSmall(away);
        this.houses.showNear(_v.set(this.pos.x, this.feet + EYE, this.pos.z), this.isPhone ? 40 : 130, reach);
        for (const t of this.trees) t.visible = Math.hypot(t.userData.x - this.pos.x, t.userData.z - this.pos.z) < Math.min(1500, reach + 110);
        this.showRooms(this.pos.x, this.pos.z, 5);
        this.sky.follow(this.rig.position.lengthSq() ? this.rig.position : this.camera.position);

        if (this.bigMap && this.isPhone && !vr) return;           // the map covers all of it
        if (this.holding) return;
        if (phone) this.stereo.render(this.scene, this.camera);
        else this.renderer.render(this.scene, this.camera);
    }

    // From the hill of Bonany only the houses of Petra are drawn, and from Petra only the church on its hill.
    showSmall(away) {
        if (away === this.away) return;
        this.away = away;
        this.houses.group.visible = !away;
        if (this.crossing.town) this.crossing.town.visible = away;
        this.crossing.words();
        for (const o of this.small) o.visible = !away;
        if (this.small.wood) this.small.wood.visible = away;
        if (this.bonany) this.bonany.visible = away || !this.isPhone;
        for (const o of this.bonany?.children || []) o.visible = away || o === this.bonany.userData.front;
    }

    // The inside of a building is drawn only when one is near it. Its light is worked out little by little after loading.
    showRooms(x, z, ms) {
        for (const g of this.rooms) {
            const { room, middle, reach, far } = g.userData;
            g.visible = Math.hypot(x - middle[0], z - middle[1]) < reach;
            if (g.visible && !room.made) room.make();
            if (far) far.visible = !g.visible && Math.hypot(x - middle[0], z - middle[1]) < 1500;
            if (room.baking && ms) { room.work(ms); ms = 0; }
        }
    }

    step(inp, dt, vr) {
        let fx, fz, fy = 0;
        if (vr) {
            if (inp.snap) this.rigYaw -= inp.snap * Math.PI / 6;
            if (inp.next) { if (this.tours.touring) this.tours.go(1); else this.goTo((this.place + 1) % PLACES.length); }
            if (this.needRecenter && this.hasHead) {     // face the way the place wants
                this.needRecenter = false;
                _v.set(0, 0, -1).applyQuaternion(this.headQuat);
                this.rigYaw = this.yaw - Math.atan2(-_v.x, -_v.z);
                this.headBase.copy(this.headPos);
            }
            _v.set(0, 0, -1).applyQuaternion(this.headQuat).applyAxisAngle(UP, this.rigYaw);
            this.yaw = Math.hypot(_v.x, _v.z) > 0.05 ? Math.atan2(-_v.x, -_v.z) : this.yaw;
        } else {
            this.yaw -= inp.lookX + inp.turn * 1.9 * dt;
            this.pitch = clamp(this.pitch - inp.lookY, -1.5, 1.5);
        }
        fx = -Math.sin(this.yaw);
        fz = -Math.cos(this.yaw);
        let rx = -fz, rz = fx;
        if (this.fly && !vr) {
            if (inp.wheel) this.flySpeed = clamp(this.flySpeed * Math.exp(-inp.wheel * 0.0012), 0.15, 8);
            fy = Math.sin(this.pitch);
            fx *= Math.cos(this.pitch);
            fz *= Math.cos(this.pitch);
        }
        const speed = this.fly ? FLY * this.flySpeed * (1 + 2 * inp.run) : WALK + (RUN - WALK) * inp.run;
        const k = 1 - Math.exp(-dt * (this.fly ? 6 : 11));
        this.vel.x += ((fx * inp.f + rx * inp.s) * speed - this.vel.x) * k;
        this.vel.z += ((fz * inp.f + rz * inp.s) * speed - this.vel.z) * k;
        this.vel.y += ((this.fly ? fy * inp.f + inp.up : 0) * speed - this.vel.y) * k;

        const steps = Math.max(1, Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / 0.2));
        for (let i = 0; i < steps; i++) {
            this.pos.x += this.vel.x * dt / steps;
            this.pos.z += this.vel.z * dt / steps;
            if (!this.fly) this.world.collide(this.pos, RADIUS, this.feet);
        }
        this.world.keep(this.pos, 5);
        const g = this.world.floor(this.pos.x, this.pos.z, this.feet);
        if (this.fly) this.feet = Math.max(this.feet + this.vel.y * dt, g);
        else this.feet += (g - this.feet) * (1 - Math.exp(-dt * 14));
    }

    placeCamera(dt, vr, phone) {
        const y = this.feet + EYE;
        if (vr) {
            if (phone) {
                this.camera.position.set(0, 0, 0);
                this.camera.quaternion.copy(this.headQuat);
            }
            this.headBase.lerp(this.headPos, 1 - Math.exp(-dt / 8));
            _v.copy(this.headBase).applyAxisAngle(UP, this.rigYaw);
            this.rig.position.set(this.pos.x - _v.x, y - _v.y, this.pos.z - _v.z);
            this.rig.rotation.set(0, this.rigYaw, 0);
        } else {
            this.rig.position.set(0, 0, 0);
            this.rig.rotation.set(0, 0, 0);
            if (this.journey.circle(dt, this.camera)) return;
            this.camera.position.set(this.pos.x, y, this.pos.z);
            this.camera.quaternion.copy(_q.setFromEuler(_e.set(this.pitch, this.yaw, 0, 'YXZ')));
        }
    }

    updateHud(dt, vr) {
        this.hudTime = (this.hudTime || 0) + dt;
        if (this.labelTime > 0) {
            this.labelTime -= dt;
            this.label.visible = vr && this.labelTime > 0;
            this.label.material.opacity = Math.min(1, this.labelTime / 0.6);
        }
        if (this.hudTime < 0.12) return;
        this.saveTime = (this.saveTime || 0) + this.hudTime;
        this.hudTime = 0;
        const name = this.rooms.find(g => g.userData.inside(this.pos.x, this.pos.z))?.userData.name || this.world.streetAt(this.pos.x, this.pos.z);
        if (name && name !== this.street && !this.journey.busy) {
            this.street = name;
            $('street').textContent = t(name);
            if (this.started && !this.tours.touring) this.showLabel(t(name));
        }
        if (vr) return;
        const where = this.fly ? t('Flying, {n} m up', { n: Math.max(0, Math.round(this.feet - this.world.height(this.pos.x, this.pos.z))) }) : this.crossing.away ? 'Bonany, Petra' : 'Petra, Mallorca';
        if (where !== this.where) $('where').textContent = this.where = where;
        if (this.saveTime > 0.6 && this.started && !this.journey.busy) { this.saveTime = 0; this.saveHash(); }
        this.drawMinimap();
    }

    // What the map shows: all of Petra, or the top of the hill of Bonany
    mapped() {
        const { site, plan } = this.world;
        if (this.shops.on && this.shops.view) return this.shops.view;
        return site.covers(this.pos.x, this.pos.z) ? { cx: site.x, cz: site.z, half: site.near, site } : plan;
    }

    // Numbers of the places on the big map, from 0 to 1 across; the way to the other map is a number at the edge.
    pins() {
        if (this.shops.on && this.shops.kind) return [];
        const { cx, cz, half, site } = this.mapped(), other = site ? 0 : PLACES.findIndex(p => this.world.site.covers(p.x, p.z)), edge = t => clamp(t, 0.03, 0.97);
        return PLACES.map((p, i) => ({ i, u: ((p.look[0] - cx) / half + 1) / 2, v: ((p.look[1] - cz) / half + 1) / 2 }))
            .filter(p => p.i === other && !this.shops.view || Math.max(Math.abs(p.u - 0.5), Math.abs(p.v - 0.5)) < 0.5).map(p => ({ i: p.i, u: edge(p.u), v: edge(p.v) }))
            .map(p => (p.u > 0.82 && p.v < 0.18 ? { ...p, v: 0.22 } : p));         // clear of the cross that closes the map
    }

    // Radius of the numbers on the map, for a map this wide on the screen
    pinSize(wide) { return Math.max(wide / 62, 8.5); }

    drawMinimap() {
        const c = $('minimap'), g = c.getContext('2d'), M = this.map, P = this.world.plan, far = this.bigMap && this.routes.on && this.routes, wide = far || this.bigMap && this.wide && this.crossing, on = wide ? wide.area : this.mapped();
        const size = Math.round(c.clientWidth * Math.min(devicePixelRatio, 2));
        if (!size) return;
        if (c.width !== size) c.width = c.height = size;
        const k = M.width / (2 * P.half);
        const view = this.bigMap ? 2 * on.half : on.site ? 120 : 190;            // metres across
        const cx = this.bigMap ? on.cx : this.pos.x, cz = this.bigMap ? on.cz : this.pos.z;
        g.fillStyle = '#dde4d1';
        g.fillRect(0, 0, size, size);
        const S = size / view;
        if (on.site) on.site.plan(g, x => (x - cx) * S + size / 2, z => (z - cz) * S + size / 2, S);
        else if (wide) wide.draw(g, size);
        else if (this.shops.sharp && this.bigMap && this.shops.view) g.drawImage(this.shops.sharp, 0, 0, size, size);
        else g.drawImage(M, (cx - view / 2 - P.cx + P.half) * k, (cz - view / 2 - P.cz + P.half) * k, view * k, view * k, 0, 0, size, size);
        if (this.survey.mapTint && !on.site && !wide) g.drawImage(this.survey.mapTint, (cx - view / 2 - P.cx + P.half) * k, (cz - view / 2 - P.cz + P.half) * k, view * k, view * k, 0, 0, size, size);
        const X = (this.pos.x - cx) * S + size / 2, Y = (this.pos.z - cz) * S + size / 2;
        if (!wide && !on.site) this.finder.draw(g, x => (x - cx) * S + size / 2, z => (z - cz) * S + size / 2, size / c.clientWidth);
        if (this.shops.on) this.shops.draw(g, size, c.clientWidth);
        else if (!this.bigMap && !on.site) this.shops.dots(g, x => (x - cx) * S + size / 2, z => (z - cz) * S + size / 2, size);
        if (this.bigMap && !wide) {
            const r = this.pinSize(c.clientWidth) * size / c.clientWidth;
            g.font = `650 ${r * 1.2}px 'Instrument Sans', sans-serif`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            this.pins().forEach(({ i, u, v }) => {
                const x = u * size, y = v * size;
                g.beginPath();
                g.arc(x, y, r, 0, 7);
                g.fillStyle = '#1b2b24';
                g.fill();
                g.fillStyle = '#fff';
                g.fillText(i + 1, x, y);
            });
        }
        const gps = this.survey.gps;
        if (gps) {                                         // the phone, and how sure it is
            const x = (gps.x - cx) * S + size / 2, y = (gps.z - cz) * S + size / 2;
            g.fillStyle = 'rgba(53,118,221,0.25)';
            g.beginPath(); g.arc(x, y, Math.max(gps.accuracy * S, size / 60), 0, 7); g.fill();
            g.fillStyle = '#3576dd';
            g.beginPath(); g.arc(x, y, size / 60, 0, 7); g.fill();
        }
        g.save();
        g.translate(X, Y);
        g.rotate(-this.yaw);
        const s = this.bigMap ? Math.max(size * 0.016, 9 * size / c.clientWidth) : size * 0.06;
        if (!wide) {                                       // what one sees from here
            const far = s * 5, look = g.createRadialGradient(0, 0, 0, 0, 0, far);
            look.addColorStop(0, 'rgba(214,51,28,0.42)'); look.addColorStop(1, 'rgba(214,51,28,0)');
            g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, far, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); g.closePath();
            g.fillStyle = look; g.fill();
        }
        g.beginPath();
        g.moveTo(0, -s); g.lineTo(s * 0.7, s * 0.8); g.lineTo(0, s * 0.45); g.lineTo(-s * 0.7, s * 0.8);
        g.closePath();
        g.fillStyle = '#d6331c';
        g.strokeStyle = '#fff';
        g.lineWidth = s * 0.2;
        g.fill();
        g.stroke();
        g.restore();
    }
}

World.load().then(async world => {
    $('loading').removeAttribute('data-t');
    put($('loading'), 'Building the village…');
    await new Promise(r => setTimeout(r, 30));
    window.petra = new App(world);
    $('loading').hidden = true;
    document.body.classList.remove('loading');
    $('buttons').hidden = false;
    window.petraStart.done();
    return keep();
}).catch(e => {
    console.error(e);
    window.petraStart.failed();
    $('loading').hidden = false;
    $('loading').removeAttribute('data-t');
    put($('loading'), 'Petra could not be loaded: {e}', { e: e.message });
});

// Keeps a copy on the phone, for streets without signal: all files first and the page last, so that a kept page is complete
async function keep() {
    if (!navigator.serviceWorker || !window.caches) return;
    try {
        await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
        await navigator.serviceWorker.ready;
        const cache = await caches.open('petra'), page = location.origin + location.pathname, now = new Set(performance.getEntriesByType('resource').map(r => r.name).filter(u => u.startsWith('http') && !u.endsWith('/sw.js')));
        await Promise.all([...now].map(async url => { if (!await cache.match(url)) await cache.add(url).catch(() => {}); }));
        const fresh = await fetch(page, { cache: 'no-cache' }), text = await fresh.clone().text(), marks = s => (s.match(/\?v=\w+/g) || []).join();
        if (!fresh.ok || marks(text) !== marks(document.documentElement.outerHTML)) return;      // published again meanwhile
        await cache.put(page, fresh);
        const names = new Set([...now].map(u => u.split('?')[0]));          // earlier versions of the same files
        const gone = /\/data\/(ground|kerb|bonany_paving)\.png$/;         // now .webp
        for (const { url } of await cache.keys()) if (!now.has(url) && (names.has(url.split('?')[0]) || gone.test(url))) await cache.delete(url);
    } catch { /* it works without */ }
}
