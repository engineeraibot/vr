// Giant's Kitchen: cross a breakfast table at ant size. Phone VR headsets, WebXR headsets
// and desktop.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { initMaterials } from './textures.js';
import { Sound } from './audio.js';
import { BodyMotion } from './motion.js';
import { Input } from './input.js';
import { World, START, HOME } from './world.js';
import { buildRoom } from './room.js';
import { Giant } from './giant.js';
import { Crumbs, Ants, Peas, Steam } from './life.js';
import { Player } from './player.js';
import { Hud, clockText } from './hud.js';
import { PhoneHead, StereoView } from './cardboard.js';

const NEEDED = 8;               // crumbs that open the matchbox door
const FALL_Y = -40;
const LS_BEST = 'giantskitchen.best';
const HAZE = 0xf3dfba;
const START_YAW = -Math.PI / 2; // facing +x, along the table

const UP = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const clamp = THREE.MathUtils.clamp;

class Game {
    constructor() {
        initMaterials();
        this.needed = NEEDED;
        this.isTouch = matchMedia('(pointer: coarse)').matches;
        // Phones use our own stereo view (see cardboard.js); headsets like Quest use WebXR.
        this.isPhone = this.isTouch && !/OculusBrowser|Quest|Pico|Wolvic/i.test(navigator.userAgent);

        const r = this.renderer = new THREE.WebGLRenderer({ antialias: true });
        r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        r.setSize(window.innerWidth, window.innerHeight);
        r.xr.enabled = true;
        r.shadowMap.enabled = true;
        r.shadowMap.type = this.isTouch ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
        document.body.appendChild(r.domElement);
        this.clock = new THREE.Clock();
        this.phoneHead = new PhoneHead();
        this.stereo = new StereoView(r);

        const scene = this.scene = new THREE.Scene();
        scene.background = new THREE.Color(HAZE);
        scene.fog = new THREE.Fog(HAZE, 160, 1500);
        const pmrem = new THREE.PMREMGenerator(r);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1400);
        // Moved every frame so your eyes are the explorer's eyes.
        this.rig = new THREE.Group();
        this.rig.add(this.camera);
        scene.add(this.rig);

        scene.add(new THREE.HemisphereLight(0xfff3dc, 0x9a6b42, 0.75));
        const sun = this.sun = new THREE.DirectionalLight(0xffe2b0, 1.95);
        sun.castShadow = true;
        const size = this.isTouch ? 1024 : 2048;
        sun.shadow.mapSize.set(size, size);
        const reach = 62;
        Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 320 });
        sun.shadow.bias = -0.0006;
        sun.shadow.normalBias = 0.12;
        scene.add(sun, sun.target);

        this.sound = new Sound();
        this.motion = new BodyMotion();
        this.input = new Input(r.domElement, this.motion);
        this.world = new World();
        scene.add(this.world.group, buildRoom());
        this.player = new Player(this);
        this.crumbs = new Crumbs(scene);
        this.ants = new Ants(scene);
        this.peas = new Peas(scene, this.sound);
        this.steam = new Steam(scene);
        this.giant = new Giant(this);
        scene.add(this.giant.group);
        this.hud = new Hud(this);

        this.state = 'title';
        this.stateT = 0;
        this.gameTime = 0;
        this.time = 0;
        this.fade = 0;
        this.fadeTarget = 0;
        this.seen = new Set(); // hints already given

        // Look direction. Desktop: yaw/pitch from the mouse. VR: head pose + rig yaw.
        this.yaw = this.rigYaw = START_YAW;
        this.pitch = 0;
        this.headPos = new THREE.Vector3(0, 1.6, 0);
        this.headQuat = new THREE.Quaternion();
        this.headBase = new THREE.Vector3(0, 1.6, 0);
        this.hasHead = false;
        this.needRecenter = true;
        this.gaze = new THREE.Vector3(1, 0, 0);
        this.fwd = new THREE.Vector3(1, 0, 0);

        this.resetLevel();
        this.setupUI();
        window.addEventListener('resize', () => this.onResize());
        r.setAnimationLoop((t, frame) => this.frame(frame));
        window.game = this; // handy for debugging from the console
    }

    // ------------------------------------------------------------------ UI / VR

    setupUI() {
        const $ = id => document.getElementById(id);
        const vrBtn = $('enterVR');
        const xrBtn = $('webxr');
        const setStatus = t => { $('vrStatus').textContent = t; };
        const startXR = () => this.enterVR().catch(err => setStatus('Could not start WebXR: ' + err.message));
        const xrCheck = navigator.xr && navigator.xr.isSessionSupported
            ? navigator.xr.isSessionSupported('immersive-vr').catch(() => false)
            : Promise.resolve(false);
        if (this.isPhone) {
            // Phone in a headset: our own stereo view keeps the motion sensors running.
            vrBtn.onclick = () => this.enterPhoneVR();
            xrCheck.then(ok => { xrBtn.hidden = !ok; });
            xrBtn.onclick = startXR;
            if (!window.isSecureContext) setStatus('Motion sensors need https: open the page through ngrok (see readme).');
        } else {
            vrBtn.onclick = startXR;
            xrCheck.then(ok => {
                vrBtn.disabled = !ok;
                if (!ok) {
                    setStatus(window.isSecureContext
                        ? 'VR is not available in this browser. Open the page on your phone or VR headset.'
                        : 'VR needs https: serve the page through ngrok (see readme).');
                }
            });
        }
        $('play').onclick = () => this.playFlat();
        const viewer = $('viewer');
        viewer.value = this.stereo.viewerId;
        viewer.onchange = () => this.stereo.setViewer(viewer.value);
        document.addEventListener('fullscreenchange', () => {
            if (!document.fullscreenElement && this.stereo.active) this.exitPhoneVR();
        });

        const sens = $('sens');
        sens.value = String(this.motion.sensitivity);
        if (sens.value === '') sens.value = '1';
        sens.onchange = () => this.motion.setSensitivity(parseFloat(sens.value));
        const enableBtn = $('enableMotion');
        const refresh = () => { enableBtn.hidden = !this.isTouch || !this.motion.needsPermission; };
        refresh();
        enableBtn.onclick = () => this.enableSensors().then(refresh);
        this.enableSensors().then(refresh);
        // Browsers that ask for sensor permission only allow it from a tap or click.
        $('title').addEventListener('pointerdown', () => this.enableSensors().then(refresh));
        setInterval(() => { if (this.state === 'title') refresh(); }, 1000);
        this.motion.onStep = () => { this.hud.stepFlash = 0.2; };
        this.motion.onJump = () => { this.hud.jumpFlash = 0.45; };
        this.titleUI = { meter: $('meterBar'), steps: $('stepCount'), jumps: $('jumpCount'), status: $('motionStatus') };
        const best = this.best();
        if (best) $('best').textContent = `Best crossing: ${clockText(best)}`;

        const canvas = this.renderer.domElement;
        canvas.addEventListener('pointerdown', () => { if (this.isPhone) this.enableSensors(); });
        canvas.addEventListener('click', () => {
            if (this.state === 'paused') this.togglePause(false);
            if (!this.renderer.xr.isPresenting && !this.isTouch && this.state !== 'title') this.lockPointer();
        });
        canvas.addEventListener('touchend', () => { if (this.state === 'paused' && !this.renderer.xr.isPresenting) this.togglePause(false); });
        this.wasLocked = false;
        document.addEventListener('pointerlockchange', () => {
            const locked = document.pointerLockElement === canvas;
            if (!locked && this.wasLocked && this.state === 'playing') this.togglePause(true);
            this.wasLocked = locked;
        });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.state === 'playing' && !this.renderer.xr.isPresenting) this.togglePause(true);
            if (!document.hidden && this.stereo.active) this.keepAwake();
        });
        window.addEventListener('keydown', e => {
            if (e.code === 'Enter' && this.state === 'title') this.playFlat();
        });
    }

    best() {
        try { return parseFloat(localStorage.getItem(LS_BEST)) || 0; } catch { return 0; }
    }

    // Both permission requests start in the same tap (neither is awaited before the other).
    enableSensors() {
        return Promise.all([this.motion.enable(), this.phoneHead.enable()]);
    }

    lockPointer() {
        const p = this.renderer.domElement.requestPointerLock && this.renderer.domElement.requestPointerLock();
        if (p && p.catch) p.catch(() => {});
    }

    playFlat() {
        this.sound.unlock();
        this.enableSensors();
        document.getElementById('title').classList.add('hidden');
        this.startGame();
        if (!this.isTouch) this.lockPointer();
    }

    get inVR() {
        return this.renderer.xr.isPresenting || this.stereo.active;
    }

    // Phone headset mode: fullscreen side-by-side stereo, gyroscope head tracking.
    enterPhoneVR() {
        // Permission prompts must come before requestFullscreen, which uses up the click.
        this.sound.unlock();
        this.enableSensors();
        const el = document.documentElement;
        const fs = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : null;
        Promise.resolve(fs).catch(() => {}).then(() => {
            if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
        });
        this.keepAwake();
        this.stereo.active = true;
        this.vrStarted();
    }

    // Shared by both VR modes: start, or carry on after a pause.
    vrStarted() {
        document.getElementById('title').classList.add('hidden');
        this.needRecenter = true;
        if (this.state === 'title' || this.state === 'win') this.startGame();
        else if (this.state === 'paused') this.togglePause(false);
    }

    vrEnded() {
        this.hasHead = false;
        this.camera.position.set(0, 0, 0);
        this.camera.quaternion.identity();
        this.onResize();
        this.togglePause(true);
    }

    exitPhoneVR() {
        this.stereo.active = false;
        if (this.wakeLock) { this.wakeLock.release().catch(() => {}); this.wakeLock = null; }
        this.vrEnded();
    }

    keepAwake() {
        if (!navigator.wakeLock || (this.wakeLock && !this.wakeLock.released)) return;
        navigator.wakeLock.request('screen').then(l => { this.wakeLock = l; }).catch(() => {});
    }

    async enterVR() {
        // Both need the click's user activation, so start them before any await.
        this.sound.unlock();
        this.enableSensors();
        this.motion.startSensorApi();
        const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] });
        let type = 'local-floor';
        try { await session.requestReferenceSpace('local-floor'); } catch { type = 'local'; }
        this.renderer.xr.setReferenceSpaceType(type);
        await this.renderer.xr.setSession(session);
        session.addEventListener('selectstart', () => this.input.selectStart());
        session.addEventListener('selectend', () => this.input.selectEnd());
        session.addEventListener('visibilitychange', () => this.togglePause(session.visibilityState !== 'visible'));
        session.addEventListener('end', () => this.vrEnded());
        this.vrStarted();
    }

    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        if (!this.renderer.xr.isPresenting) this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    // ------------------------------------------------------------------ main loop

    frame(xrFrame) {
        const dt = Math.min(this.clock.getDelta(), 0.05);
        const xr = this.renderer.xr.isPresenting;
        const phoneVR = this.stereo.active && !xr;
        const now = performance.now() / 1000;

        if (xr && xrFrame) {
            const ref = this.renderer.xr.getReferenceSpace();
            const pose = ref && xrFrame.getViewerPose(ref);
            if (pose) {
                const { position: p, orientation: o } = pose.transform;
                this.headPos.set(p.x, p.y, p.z);
                this.headQuat.set(o.x, o.y, o.z, o.w);
                this.hasHead = true;
                // Only real positional tracking (not a phone's emulated neck model) can see steps.
                if (!pose.emulatedPosition) this.motion.feedHead(p.y, now, dt);
            }
        } else if (phoneVR && this.phoneHead.update()) {
            this.headQuat.copy(this.phoneHead.quat);
            this.headPos.set(0, 1.6, 0);
            this.hasHead = true;
        }
        // A phone whose sensor stopped reporting (e.g. inside WebXR) can only use taps / holds.
        this.sensorStale = this.motion.hasSensor && now - this.motion.lastSample > 1.5;
        this.motion.update(now, dt);
        this.update(dt, this.input.poll(dt, xr ? this.renderer.xr.getSession() : null, now), xr || phoneVR);
        this.placeCamera(dt, xr || phoneVR, phoneVR);
        this.hud.update(dt);
        if (phoneVR) this.stereo.render(this.scene, this.camera);
        else this.renderer.render(this.scene, this.camera);
    }

    update(dt, inp, vr) {
        this.gameTime += dt;
        this.stateT += dt;
        this.sound.update();
        if (inp.muteP) this.sound.toggleMute();
        if (inp.pauseP && !vr) this.togglePause();
        if (inp.recenterP) this.needRecenter = true;
        this.updateLook(inp, dt, vr);
        inp.fwdX = this.fwd.x;
        inp.fwdZ = this.fwd.z;

        if (this.state === 'title') this.updateTitle();
        else if (this.state === 'playing') this.updatePlaying(dt, inp);
        else if (this.state === 'caught') this.updateCaught();
        else if (this.state === 'win' && this.stateT > 2.5 && inp.startP) this.startGame();

        if (this.state !== 'paused') {
            const playing = this.state === 'playing';
            this.world.update(dt, this.player);
            this.giant.update(dt, playing);
            this.ants.update(dt, this.player);
            this.peas.update(dt, this.player, p => { if (playing) this.bonk(p); });
            this.steam.update(dt, this.gameTime);
            this.crumbs.update(dt, this.gameTime, this.player, () => this.takeCrumb());
        }
        const d = this.fadeTarget - this.fade;
        this.fade += clamp(d, -dt * 2.2, dt * 4);
    }

    setState(s) {
        this.state = s;
        this.stateT = 0;
    }

    updateLook(inp, dt, vr) {
        if (vr) {
            if (inp.snap) this.rigYaw -= inp.snap * Math.PI / 6;
            if (this.needRecenter && this.hasHead) this.recenter();
            _q.setFromAxisAngle(UP, this.rigYaw).multiply(this.headQuat);
            this.gaze.set(0, 0, -1).applyQuaternion(_q);
        } else {
            if (this.state !== 'title' && this.state !== 'paused') {
                this.yaw -= inp.lookX + inp.turn * 2.2 * dt;
                this.pitch = clamp(this.pitch - inp.lookY, -1.45, 1.45);
            }
            _e.set(this.pitch, this.yaw, 0);
            this.gaze.set(0, 0, -1).applyEuler(_e);
        }
        const hl = Math.hypot(this.gaze.x, this.gaze.z);
        if (hl > 0.05) this.fwd.set(this.gaze.x / hl, 0, this.gaze.z / hl);
    }

    // Make the direction you are facing right now point along the table (+x).
    recenter() {
        this.needRecenter = false;
        _v.set(0, 0, -1).applyQuaternion(this.headQuat);
        this.rigYaw = START_YAW - Math.atan2(-_v.x, -_v.z);
        this.headBase.copy(this.headPos);
    }

    placeCamera(dt, vr, phoneVR) {
        const P = this.player;
        P.updateEye(this.state === 'paused' ? 0 : dt);
        if (phoneVR) {
            // With WebXR the browser poses the camera; here we do it from the gyroscope.
            this.camera.position.copy(this.headPos);
            this.camera.quaternion.copy(this.headQuat);
        }
        if (vr) {
            // Keep the head's rest position on the explorer; small real movements add parallax.
            this.headBase.lerp(this.headPos, 1 - Math.exp(-dt / 8));
            _v.copy(this.headBase).applyAxisAngle(UP, this.rigYaw);
            this.rig.position.set(P.x - _v.x, P.eyeY - _v.y, P.z - _v.z);
            this.rig.rotation.set(0, this.rigYaw, 0);
        } else if (this.state === 'title') {
            // Slow flight over the table behind the menu.
            const a = this.gameTime * 0.06 + 0.5;
            this.rig.position.set(Math.sin(a) * 105, 40 + Math.sin(a * 1.7) * 14, 92);
            this.rig.rotation.set(0, 0, 0);
            this.camera.position.set(0, 0, 0);
            this.camera.lookAt(0, 26, -50);
        } else {
            this.rig.position.set(P.x, P.eyeY, P.z);
            this.rig.rotation.set(0, 0, 0);
            this.camera.position.set(0, 0, 0);
            this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
        }
        // The sun's shadow follows you, in whole texels so its edges do not shimmer.
        const f = this.state === 'title' ? _v.set(0, 0, 0) : _v.set(P.x + this.fwd.x * 28, 0, P.z + this.fwd.z * 28);
        const snap = 124 / this.sun.shadow.mapSize.x * 8;
        f.x = Math.round(f.x / snap) * snap;
        f.z = Math.round(f.z / snap) * snap;
        this.sun.target.position.copy(f);
        this.sun.position.set(f.x - 100, 125, f.z + 62);
    }

    // ------------------------------------------------------------------ game

    updateTitle() {
        const m = this.motion, ui = this.titleUI;
        ui.meter.style.width = Math.min(100, m.level * 12) + '%';
        ui.steps.textContent = 'Steps: ' + m.stepCount;
        ui.jumps.textContent = 'Hops: ' + m.jumpCount;
        ui.status.textContent = m.hasSensor ? 'Motion sensor working.'
            : this.isTouch ? 'No motion sensor data yet. Tap here to allow it.'
                : 'No motion sensor on this device. Use the keyboard and mouse.';
    }

    resetLevel() {
        this.player.reset(START.x, START.y, START.z);
        this.crumbs.reset();
        this.giant.reset();
        this.world.openDoor(false);
        this.time = 0;
        this.caught = 0;
        this.falling = false;
        this.yaw = START_YAW;
        this.pitch = 0;
        this.needRecenter = true;
        this.doorHintT = 0;
    }

    startGame() {
        this.resetLevel();
        this.setState('playing');
        this.hud.clearMessage();
        this.fade = 1;
        this.fadeTarget = 0;
        this.seen.clear();
        this.sound.music('waltz');
        this.hud.hint(this.inVR
            ? 'Walk in place to move, hop or tap to jump. Follow the golden lights.'
            : this.isTouch
                ? 'Drag to look, hold to walk, tap to jump. Follow the golden lights.'
                : 'WASD to walk, mouse to look, SPACE to jump, SHIFT to run. Follow the golden lights.', 9);
    }

    togglePause(on = this.state !== 'paused') {
        if (on && this.state === 'playing') {
            this.setState('paused');
            this.hud.message('Paused', this.renderer.xr.isPresenting ? '' : this.isTouch ? 'Tap to carry on' : 'Click or press P to carry on');
            this.sound.pauseMusic(true);
            this.sound.play('pause');
        } else if (!on && this.state === 'paused') {
            this.setState('playing');
            this.hud.clearMessage();
            this.sound.pauseMusic(false);
        }
    }

    // Explain something the first time it matters.
    once(key, text, seconds = 5) {
        if (this.seen.has(key)) return;
        this.seen.add(key);
        this.hud.hint(text, seconds);
    }

    updatePlaying(dt, inp) {
        const P = this.player, W = this.world;
        this.time += dt;
        const n = Math.max(1, Math.ceil(dt * 90));
        for (let i = 0; i < n; i++) {
            P.step(dt / n, inp);
            inp.jumpP = false;
            // Floating things move once per frame, so only carry the player once.
            for (const f of W.floaters) f.s.dx = f.s.dz = 0;
        }

        const wet = W.liquid(P.x, P.y, P.z);
        if (wet) {
            this.sound.play('splash');
            this.lose(wet === 'milk' ? 'Splash! Into the milk.' : 'Ouch, hot cocoa!');
            return;
        }
        if (P.y < -3 && !this.falling) { this.falling = true; this.sound.play('fall'); }
        if (P.y < FALL_Y) { this.lose('That was a long way down.'); return; }

        if (P.y > 11 && P.solid && P.solid.moving) this.once('float', 'They sink a little, but they hold you. Do not fall in!');
        if (P.lift) this.once('steam', 'Warm steam lifts you up, and the giant cannot see you in it.');
        if (W.isSticky(P.x, P.y, P.z)) this.once('syrup', 'Sticky syrup! It slows you down.');
        if (Math.hypot(P.x + 82, P.z - 41) < 9) this.once('fork', 'Climb the fork, then jump up the pancakes.');
        if (Math.hypot(P.x + 36, P.z - 65) < 9) this.once('spoon', 'The spoon goes all the way up to the milk.');
        if (Math.hypot(P.x - 51.8, P.z - 44.2) < 12) this.once('jelly', 'Jump on the jelly!');

        if (Math.abs(P.z - HOME.z) < 2.2 && P.x > HOME.doorX - 2 && P.x < HOME.doorX + 1 && P.y < 2) {
            const left = NEEDED - this.crumbs.found;
            if (left <= 0) this.win();
            else this.hud.hint(`The door opens when you have ${left} more golden crumb${left === 1 ? '' : 's'}.`, 1);
        }
    }

    takeCrumb() {
        const n = this.crumbs.found;
        this.sound.play('crumb');
        if (n === NEEDED) {
            this.world.openDoor(true);
            this.sound.play('open');
            this.hud.hint('The matchbox door is open! It is at the far end of the table.', 7);
        } else if (n < NEEDED) this.hud.hint(`Golden crumb! ${NEEDED - n} to go.`, 3);
        else this.hud.hint(n === this.crumbs.list.length ? 'You found every crumb!' : 'An extra crumb!', 3);
    }

    // Rolling peas push you over but do no harm.
    bonk(p) {
        const P = this.player;
        if (P.knockT > 0) return;
        this.sound.play('bonk');
        const side = Math.sign(P.x - p.x) || 1;
        P.vx = side * 7;
        P.vz = p.v * 0.6;
        P.vy = 6;
        P.onGround = false;
        P.knockT = 0.45;
        this.once('pea', 'Watch out for rolling peas!', 3);
    }

    onGiant(what) {
        if (this.state !== 'playing') return;
        if (what === 'warn') {
            this.sound.music('watched');
            this.hud.hint(this.seen.has('giant') ? 'Hmm...' : 'The giant heard something. Stand still or hide under food!', 3.5);
            this.seen.add('giant');
        } else if (what === 'seen') this.hud.hint('Seen! Run from the shadow of the hand!', 2);
        else if (what === 'clear') {
            this.sound.music('waltz');
            this.sound.play('phew');
        }
    }

    onSlap(hit) {
        if (this.state !== 'playing') return;
        if (hit) this.lose('Caught! The giant brushed you away.');
        else this.hud.hint('Missed!', 2);
    }

    // Fade out and go back to the last safe place.
    lose(why) {
        this.setState('caught');
        this.caught++;
        this.fadeTarget = 1;
        this.hud.message('Oops!', why);
    }

    updateCaught() {
        if (this.stateT < 1.6) return;
        const s = this.player.safe;
        this.player.reset(s.x, s.y, s.z);
        this.falling = false;
        this.fadeTarget = 0;
        this.hud.clearMessage();
        this.setState('playing');
    }

    win() {
        this.setState('win');
        const best = this.best();
        const record = !best || this.time < best;
        if (record) try { localStorage.setItem(LS_BEST, String(this.time)); } catch { /* ignore */ }
        this.sound.stopMusic();
        this.sound.play('win');
        this.hud.message('Home at last!',
            `${this.crumbs.found} of ${this.crumbs.list.length} crumbs in ${clockText(this.time)}${record ? ', your best time' : ''}\n`
            + (this.isTouch || this.inVR ? 'Tap to play again' : 'Press Enter to play again'));
    }
}

new Game();
