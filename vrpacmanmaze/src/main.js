// Lantern Reef: a first-person maze chase under the sea, for phone VR headsets, WebXR
// headsets and normal screens. Collect the pearls, dodge the locals, get back to your bell.
import * as THREE from 'three';
import { initTextures, uTime } from './materials.js';
import { Sound } from './audio.js';
import { BodyMotion } from './motion.js';
import { Input } from './input.js';
import { LEVELS, getLevel } from './levels.js';
import { Reef } from './reef.js';
import { Creature, KINDS } from './creatures.js';
import { Player, EYE } from './player.js';
import { Fx } from './effects.js';
import { Chart, Hud } from './hud.js';
import { PhoneHead, StereoView } from './cardboard.js';

const SUN_TIME = [9, 8.5, 8, 7.5, 7];   // seconds a sun pearl shines, per dive
const PEARLS_PER_BUBBLE = 20;
const MAX_BUBBLES = 5;
const MAX_AIR = 5;
const CHEST_TIME = 45;
const LS_BEST = 'lanternreef.best';
const LS_REACHED = 'lanternreef.reached';

const UP = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3();
const _u = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _c = new THREE.Color();
const clamp = THREE.MathUtils.clamp;

const load = k => { try { return parseInt(localStorage.getItem(k), 10) || 0; } catch { return 0; } };
const save = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* ignore */ } };

class Game {
    constructor() {
        initTextures();
        this.isTouch = matchMedia('(pointer: coarse)').matches;
        // Phones use our own stereo view (see cardboard.js); headsets like Quest use WebXR.
        this.isPhone = this.isTouch && !/OculusBrowser|Quest|Pico|Wolvic/i.test(navigator.userAgent);

        const r = this.renderer = new THREE.WebGLRenderer({ antialias: true });
        r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        r.setSize(window.innerWidth, window.innerHeight);
        r.xr.enabled = true;
        document.body.appendChild(r.domElement);
        this.clock = new THREE.Clock();
        this.phoneHead = new PhoneHead();
        this.stereo = new StereoView(r);

        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.Fog(0x1b8fb8, 5, 34);
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 160);
        // --- CAMERA RIG --- (moved every frame so your eyes are the diver's eyes)
        this.rig = new THREE.Group();
        this.rig.add(this.camera);
        this.scene.add(this.rig);
        this.hemi = new THREE.HemisphereLight(0xffffff, 0x406070, 1.5);
        this.sunLight = new THREE.DirectionalLight(0xffffff, 2);
        this.sunLight.position.set(4, 14, 3);
        this.lamp = new THREE.PointLight(0xffd9a0, 0, 11, 1.3); // your lantern
        this.scene.add(this.hemi, this.sunLight, this.lamp);

        this.sound = new Sound();
        this.motion = new BodyMotion();
        this.input = new Input(r.domElement, this.motion);
        this.fx = new Fx(this);
        this.chart = new Chart(this);
        this.hud = new Hud(this);
        this.creatures = [];
        this.score = 0;
        this.best = load(LS_BEST);
        this.reached = load(LS_REACHED);    // furthest dive so far, from 0
        this.air = 3;
        this.bubbles = 2;
        this.state = 'title';
        this.stateT = 0;
        this.gameTime = 0;
        this.fade = 0;
        this.fadeTarget = 0;
        this.flashT = 0;
        this.flashDur = 1;
        this.flashColor = 0xffffff;
        this.tint = { color: 0xffffff, css: 'transparent', alpha: 0 };
        this.sunT = 0;

        // Look direction. Screen: yaw/pitch from the mouse. VR: head pose + rig yaw.
        this.yaw = 0;
        this.pitch = 0;
        this.rigYaw = 0;
        this.headPos = new THREE.Vector3(0, 1.6, 0);
        this.headQuat = new THREE.Quaternion();
        this.headBase = new THREE.Vector3(0, 1.6, 0);
        this.hasHead = false;
        this.needRecenter = true;
        this.gaze = new THREE.Vector3(0, 0, -1);
        this.fwd = new THREE.Vector3(0, 0, -1);
        this.eye = new THREE.Vector3(0, EYE, 0);

        this.loadLevel(0);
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
        const status = $('vrStatus');
        const setStatus = t => { status.textContent = t; };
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

        // Dive picker. Starts on the furthest dive you have reached.
        this.startAt = Math.min(this.reached, LEVELS.length);
        const dives = $('dives');
        const buttons = [...LEVELS.map(l => l.name), 'Endless Deep'].map((name, i) => {
            const b = document.createElement('button');
            b.className = 'dive';
            b.textContent = `${i + 1}. ${name}`;
            b.onclick = () => {
                this.startAt = i;
                buttons.forEach((o, k) => o.classList.toggle('on', k === i));
                this.loadLevel(i);
            };
            b.classList.toggle('on', i === this.startAt);
            dives.appendChild(b);
            return b;
        });
        if (this.startAt) this.loadLevel(this.startAt);
        $('best').textContent = this.best ? `Best score: ${this.best}` : '';

        const sens = $('sens');
        sens.value = String(this.motion.sensitivity);
        if (sens.value === '') sens.value = '1';
        sens.onchange = () => this.motion.setSensitivity(parseFloat(sens.value));
        const enableBtn = $('enableMotion');
        const refresh = () => { enableBtn.hidden = !this.motion.needsPermission; };
        refresh();
        enableBtn.onclick = () => this.enableSensors().then(refresh);
        this.enableSensors().then(refresh);
        // Browsers that ask for sensor permission only allow it from a tap or click.
        $('title').addEventListener('pointerdown', () => this.enableSensors().then(refresh));
        setInterval(() => { if (this.state === 'title') refresh(); }, 1000);
        this.motion.onStep = () => { this.hud.stepFlash = 0.2; };
        this.motion.onJump = () => { this.hud.jumpFlash = 0.45; };
        this.titleUI = { meter: $('meterBar'), steps: $('stepCount'), jumps: $('jumpCount'), status: $('motionStatus') };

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
            if (!locked && this.wasLocked) this.togglePause(true);
            this.wasLocked = locked;
        });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && !this.renderer.xr.isPresenting) this.togglePause(true);
            if (!document.hidden && this.stereo.active) this.keepAwake();
        });
        window.addEventListener('keydown', e => {
            if (e.code === 'Enter' && this.state === 'title' && e.target.tagName !== 'BUTTON') this.playFlat();
        });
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
        this.startGame(this.startAt);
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
        this.beginVR();
    }

    beginVR() {
        document.getElementById('title').classList.add('hidden');
        this.needRecenter = true;
        if (this.state === 'title') this.startGame(this.startAt);
        else if (this.state === 'paused') this.togglePause(false);
    }

    leaveVR() {
        this.hasHead = false;
        this.needRecenter = true;
        this.camera.position.set(0, 0, 0);
        this.camera.quaternion.identity();
        this.onResize();
        this.togglePause(true);
    }

    exitPhoneVR() {
        this.stereo.active = false;
        if (this.wakeLock) { this.wakeLock.release().catch(() => {}); this.wakeLock = null; }
        this.leaveVR();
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
        const session = await navigator.xr.requestSession('immersive-vr', {
            optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
        });
        let type = 'local-floor';
        try { await session.requestReferenceSpace('local-floor'); } catch { type = 'local'; }
        this.renderer.xr.setReferenceSpaceType(type);
        await this.renderer.xr.setSession(session);
        session.addEventListener('selectstart', () => this.input.selectStart());
        session.addEventListener('selectend', () => this.input.selectEnd());
        session.addEventListener('visibilitychange', () => this.togglePause(session.visibilityState !== 'visible'));
        session.addEventListener('end', () => this.leaveVR());
        this.beginVR();
    }

    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        if (!this.renderer.xr.isPresenting) this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    // ------------------------------------------------------------------ main loop

    frame(xrFrame) {
        const dt = Math.min(this.clock.getDelta(), 0.05);
        this.update(dt, xrFrame);
        this.draw();
    }

    draw() {
        if (this.stereo.active && !this.renderer.xr.isPresenting) this.stereo.render(this.scene, this.camera);
        else this.renderer.render(this.scene, this.camera);
    }

    update(dt, xrFrame) {
        this.gameTime += dt;
        const xr = this.renderer.xr.isPresenting;
        const phoneVR = this.stereo.active && !xr;
        const vr = xr || phoneVR;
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
        const inp = this.input.poll(dt, xr ? this.renderer.xr.getSession() : null, now);
        if (inp.muteP) this.sound.toggleMute();
        if (inp.pauseP && !vr) this.togglePause();
        if (inp.recenterP) this.needRecenter = true;
        this.updateLook(inp, dt, vr);

        this.stateT += dt;
        switch (this.state) {
            case 'title': this.updateTitle(); break;
            case 'intro': if (this.stateT > (this.respawning ? 1.2 : 3.6)) this.beginPlay(vr); break;
            case 'playing': this.updatePlaying(dt, inp); break;
            case 'hurt': if (this.stateT > 1.4) this.afterHurt(); break;
            case 'clear':
                if (this.stateT > 7 || (this.stateT > 1.8 && inp.startP)) this.startLevel(this.levelNo + 1);
                break;
            case 'gameover':
                if (this.stateT > 1.8 && inp.startP) this.startGame(this.levelNo);
                break;
            case 'paused': if (inp.startP && !this.isTouch) this.togglePause(false); break;
        }
        this.placeCamera(dt, vr, phoneVR);
        this.animate(dt);
        this.hud.update(dt);
        this.chart.update(dt, this.eye);
        this.updateSound(dt);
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
        // Looking almost straight down or up keeps the last heading.
        const hl = Math.hypot(this.gaze.x, this.gaze.z);
        if (hl > 0.25) this.fwd.set(this.gaze.x / hl, 0, this.gaze.z / hl);
    }

    // Make the direction you are facing right now point down the first corridor.
    recenter() {
        this.needRecenter = false;
        _v.set(0, 0, -1).applyQuaternion(this.headQuat);
        this.rigYaw = this.startYaw - Math.atan2(-_v.x, -_v.z);
        this.headBase.copy(this.headPos);
    }

    placeCamera(dt, vr, phoneVR) {
        const P = this.player;
        const sway = this.state === 'title' ? 0 : Math.sin(this.gameTime * 1.1) * 0.012;
        this.eye.set(P.x, EYE + sway, P.z);
        if (phoneVR) {
            // With WebXR the browser poses the camera; here we do it from the gyroscope.
            this.camera.position.copy(this.headPos);
            this.camera.quaternion.copy(this.headQuat);
        }
        if (vr) {
            // Keep the head's rest position on the diver; small real head movements still add parallax.
            this.headBase.lerp(this.headPos, 1 - Math.exp(-dt / 8));
            _v.copy(this.headBase).applyAxisAngle(UP, this.rigYaw);
            this.rig.position.set(P.x - _v.x, EYE - _v.y, P.z - _v.z);
            this.rig.rotation.set(0, this.rigYaw, 0);
        } else {
            this.rig.position.set(0, 0, 0);
            this.rig.rotation.set(0, 0, 0);
            this.camera.position.copy(this.eye);
            _e.set(this.pitch, this.yaw, 0);
            this.camera.quaternion.setFromEuler(_e);
        }
        this.rig.updateMatrixWorld(true);
        this.lamp.position.set(P.x + this.fwd.x * 0.3, 1.7, P.z + this.fwd.z * 0.3);
    }

    // ------------------------------------------------------------------ game flow

    loadLevel(n) {
        if (this.reef) {
            this.scene.remove(this.reef.group);
            this.reef.dispose();
        }
        for (const c of this.creatures) { this.scene.remove(c.wrap); c.dispose(); }
        this.sound.forget();
        this.fx.clear();
        this.levelNo = n;
        this.level = getLevel(n);
        const reef = this.reef = new Reef(this.level);
        this.scene.add(reef.group);
        const t = reef.theme;
        this.scene.fog.color.set(t.water);
        [this.scene.fog.near, this.scene.fog.far] = t.fog;
        this.hemi.color.set(t.waterTop).lerp(_c.set(0xffffff), 0.45);
        this.hemi.groundColor.set(t.water).lerp(_c.set(t.sand), 0.4);
        this.hemi.intensity = t.ambient;
        this.sunLight.intensity = t.sun;
        this.lampPower = t.lamp ? 14 : 0;
        this.chart.setReef(reef);

        this.player = this.player || new Player(this);
        this.playerField = new Int16Array(reef.maze.w * reef.maze.h);
        this.creatures = this.level.creatures.map((k, i) => new Creature(this, k, i));
        for (const c of this.creatures) this.scene.add(c.wrap);
        this.sunT = 0;
        this.streak = 0;
        this.streakT = 0;
        this.levelTime = 0;
        this.hits = 0;
        this.chestState = 'waiting';
        this.sinceBubble = 0;

        // Start looking down an open corridor out of the plaza.
        const { x, z } = reef.maze.start;
        const exits = [[0, -1, 0], [1, 0, -Math.PI / 2], [-1, 0, Math.PI / 2], [0, 1, Math.PI]];
        this.startYaw = (exits.find(([dx, dz]) => reef.maze.open(x + dx * 2, z + dz * 2)) || exits[0])[2];
        this.placePlayer();
    }

    placePlayer() {
        const s = this.reef.start;
        this.player.reset(s.x, s.z);
        this.yaw = this.startYaw;
        this.pitch = 0;
        this.needRecenter = true;
        this.warpCd = 0;
        this.trackPlayer(true);
    }

    trackPlayer(force) {
        const mz = this.reef.maze;
        const cx = mz.cellX(this.player.x), cz = mz.cellZ(this.player.z);
        if (!force && cx === this.playerCX && cz === this.playerCZ) return;
        this.playerCX = cx;
        this.playerCZ = cz;
        mz.field(cx, cz, this.playerField);
    }

    startGame(n = 0) {
        this.score = 0;
        this.air = 3;
        this.bubbles = 2;
        this.startLevel(n);
    }

    startLevel(n) {
        if (n > this.reached) { this.reached = n; save(LS_REACHED, n); }
        this.loadLevel(n);
        this.respawning = false;
        this.hud.hint('', 0);
        this.setState('intro');
        this.fade = 1;
        this.fadeTarget = 0;
        this.sound.stopMusic();
        const crew = this.level.creatures.map(k => KINDS[k].name).join(', ');
        this.hud.message(`Dive ${n + 1}: ${this.level.name}`, `${this.level.tip}\nHunting here: ${crew}`);
    }

    beginPlay(vr) {
        this.setState('playing');
        this.hud.clearMessage();
        this.needRecenter = true; // forward = wherever you face when the dive starts
        this.player.inv = 2.5;
        this.playMusic();
        if (this.levelNo === 0 && !this.respawning) {
            this.hud.hint(vr
                ? 'Walk in place to move, look to steer. Look down for your chart. Hop or tap to blow a bubble'
                : this.isTouch
                    ? 'Hold a finger to walk, drag to steer, tap to blow a bubble'
                    : 'WASD to walk, mouse to look, SHIFT to run, SPACE to blow a bubble', 9);
        }
    }

    playMusic() {
        this.sound.music(this.sunT > 0 ? 'sun' : this.reef.home ? 'home' : 'dive');
    }

    togglePause(on = this.state !== 'paused') {
        if (on && this.state === 'playing') {
            this.setState('paused');
            this.hud.message('Paused', this.renderer.xr.isPresenting ? '' : this.isTouch ? 'Tap to resume' : 'Click or press P to resume');
            this.sound.pause(true);
        } else if (!on && this.state === 'paused') {
            this.setState('playing');
            this.hud.clearMessage();
            this.sound.pause(false);
        }
    }

    updateTitle() {
        // Drift slowly around the plaza behind the title.
        this.yaw = this.startYaw + Math.sin(this.gameTime * 0.15) * 0.9;
        this.pitch = 0.08 + Math.sin(this.gameTime * 0.21) * 0.06;
        const m = this.motion, ui = this.titleUI;
        ui.meter.style.width = Math.min(100, m.level / 12 * 100) + '%';
        ui.steps.textContent = 'Steps: ' + m.stepCount;
        ui.jumps.textContent = 'Hops: ' + m.jumpCount;
        ui.status.textContent = m.hasSensor
            ? 'Motion sensor OK: walk in place and hop to test it.'
            : this.isTouch
                ? 'Waiting for the motion sensor (the page must be opened over https).'
                : 'No motion sensor here: use the keyboard, a gamepad or VR controllers.';
    }

    updatePlaying(dt, inp) {
        const P = this.player, reef = this.reef;
        this.levelTime += dt;
        P.step(dt, inp, this.fwd);
        this.trackPlayer(false);
        reef.update(dt, P, (what, at) => {
            if (what === 'gate') this.chart.dirty = true;
            if (Math.hypot(at.x - P.x, at.z - P.z) < 12) this.sound.play(what, at);
        });
        if (this.sunT > 0) {
            this.sunT -= dt;
            if (this.sunT <= 0) { this.sunT = 0; this.sound.play('sunEnd'); this.playMusic(); }
        }
        for (const c of this.creatures) c.update(dt);
        this.collect(dt);
        this.updateChest();
        if (inp.actionP) this.blowBubble();
        this.useWhirlpools(dt);
        this.touchCreatures();
        if (this.state !== 'playing') return;
        if (P.inv <= 0) {
            for (const v of reef.vents) if (v.on && Math.hypot(v.x - P.x, v.z - P.z) < 1) { this.hurt('Scalded by a steam vent'); return; }
        }
        if (reef.home && Math.hypot(reef.start.x - P.x, reef.start.z - P.z) < 1.5) this.clearLevel();
    }

    addScore(n, x, y, z, color) {
        this.score += n;
        if (x !== undefined) this.fx.popup(x, y, z, '+' + n, color);
    }

    collect(dt) {
        const P = this.player, reef = this.reef;
        this.streakT -= dt;
        if (this.streakT <= 0) this.streak = 0;
        const i = reef.pearlAt[reef.maze.index(this.playerCX, this.playerCZ)];
        if (i >= 0 && !reef.pearls[i].taken && Math.hypot(reef.pearls[i].x - P.x, reef.pearls[i].z - P.z) < 1.05) {
            reef.takePearl(i);
            this.chart.dirty = true;
            this.sound.play('pearl', null, this.streak);
            this.streak++;
            this.streakT = 1.6;
            this.score += 15 + Math.min(10, this.streak) * 2; // keep moving for a better score
            this.fx.burst(reef.pearls[i].x, 0.65, reef.pearls[i].z, 0xfff0d0, 5, 0.9);
            if (++this.sinceBubble >= PEARLS_PER_BUBBLE) {
                this.sinceBubble = 0;
                if (this.bubbles < MAX_BUBBLES) { this.bubbles++; this.hud.hint('+1 bubble', 1.8); }
            }
            if (reef.pearlsLeft === 0) this.headHome();
        }
        for (const s of reef.suns) {
            if (s.taken || Math.hypot(s.x - P.x, s.z - P.z) > 1.15) continue;
            s.taken = true;
            this.chart.dirty = true;
            this.sunT = SUN_TIME[Math.min(this.levelNo, SUN_TIME.length - 1)];
            this.caught = 0;
            this.addScore(100);
            this.flash(0xffc850, 0.7);
            this.fx.burst(s.x, 0.9, s.z, 0xffc850, 30, 3);
            this.sound.play('sun');
            this.playMusic();
            for (const c of this.creatures) c.turnBack();
            this.hud.hint('Sun pearl! They are afraid of you now: chase them', 3);
        }
    }

    headHome() {
        this.reef.home = true;
        this.sound.play('home');
        this.playMusic();
        this.hud.hint('All pearls found! Follow the beam of light back to your bell', 6);
    }

    // A treasure chest turns up once per dive, somewhere away from you.
    updateChest() {
        const reef = this.reef, P = this.player;
        if (this.chestState === 'waiting' && reef.pearlsLeft < reef.pearls.length * 0.6) {
            const free = reef.pearls.filter(p => p.taken && this.playerField[p.cell.i] > 5);
            if (!free.length) return;
            reef.showChest(free[Math.floor(Math.random() * free.length)].cell);
            this.chestState = 'out';
            this.chestT = this.levelTime;
            this.chart.dirty = true;
            this.sound.play('chest', reef.chest.position);
            this.hud.hint('A treasure chest has appeared: the pink mark on your chart', 4);
        } else if (this.chestState === 'out') {
            const c = reef.chest.position;
            const got = Math.hypot(c.x - P.x, c.z - P.z) < 1.1;
            if (!got && this.levelTime - this.chestT < CHEST_TIME) return;
            this.chestState = 'done';
            reef.showChest(null);
            this.chart.dirty = true;
            if (!got) return;
            this.addScore(750, c.x, 1.5, c.z, '#ffd257');
            this.fx.burst(c.x, 0.7, c.z, 0xffd257, 30, 2.5);
            this.sound.play('treasure');
            if (this.air < MAX_AIR) { this.air++; this.hud.hint('Treasure! +1 air tank', 3); }
        }
    }

    // Picks the creature you are looking at; the bubble flies to it by itself.
    blowBubble() {
        const P = this.player, mz = this.reef.maze;
        if (this.fx.shotTarget) return;
        let best = null, bs = 0;
        for (const c of this.creatures) {
            if (c.state !== 'active') continue;
            const dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz);
            const dot = (dx * this.fwd.x + dz * this.fwd.z) / (d || 1);
            if (d > 15 || dot < (d < 3 ? 0.4 : 0.8) || !mz.visible(P.x, P.z, c.x, c.z)) continue;
            const s = dot / (1 + d * 0.05);
            if (s > bs) { bs = s; best = c; }
        }
        // Without a target nothing is wasted.
        if (!best || this.bubbles <= 0) {
            this.sound.play('empty');
            if (best) this.hud.hint(`No bubbles left: every ${PEARLS_PER_BUBBLE} pearls make one`, 2.5);
            else this.fx.fizz(P.x + this.fwd.x * 0.6, 1.45, P.z + this.fwd.z * 0.6, 4, 0.08);
            return;
        }
        this.bubbles--;
        this.sound.play('blow');
        _v.set(P.x + this.fwd.x * 0.4, 1.4, P.z + this.fwd.z * 0.4);
        this.fx.blow(_v, best);
    }

    bubbleHit(c) {
        if (c.state !== 'active') return;
        c.trap();
        this.sound.play('trap', c);
        this.fx.fizz(c.x, 1, c.z, 14, 0.5);
        this.addScore(50, c.x, 2, c.z, c.def.color);
    }

    useWhirlpools(dt) {
        const w = this.reef.whirlpools, P = this.player;
        this.warpCd -= dt;
        if (w.length < 2) return;
        for (let i = 0; i < 2; i++) {
            const at = Math.hypot(w[i].x - P.x, w[i].z - P.z) < 0.8;
            if (!at) continue;
            // Has to be stepped out of before it works again.
            if (this.warpCd > 0) { this.warpCd = Math.max(this.warpCd, 0.4); return; }
            this.fx.fizz(P.x, 1, P.z, 12, 0.5);
            P.x = w[1 - i].x;
            P.z = w[1 - i].z;
            P.inv = Math.max(P.inv, 1.2);
            this.warpCd = 1;
            this.fade = 1; // a blink, so the jump is comfortable
            this.sound.play('whirl');
            this.trackPlayer(true);
            return;
        }
    }

    touchCreatures() {
        const P = this.player;
        for (const c of this.creatures) {
            if (Math.hypot(c.x - P.x, c.z - P.z) > c.hitRadius + 0.4) continue;
            if (c.catchable) {
                c.sendAway();
                this.caught++;
                this.addScore(250 * this.caught, c.x, 1.9, c.z, '#ffd257');
                this.sound.play('catch');
                this.fx.fizz(c.x, 1, c.z, 20, 0.6);
            } else if (c.harmful && P.inv <= 0) {
                this.hurt(`${c.def.name} got you`);
                return;
            }
        }
    }

    // First sight of a hunter: a warning, at most every few seconds.
    spotted(c) {
        if (this.gameTime - (this.lastAlert || -9) < 3) return;
        this.lastAlert = this.gameTime;
        this.sound.play('alert', c);
    }

    hurt(why) {
        this.air--;
        this.hits++;
        this.why = why;
        this.setState('hurt');
        this.flash(0xff3040, 0.9);
        this.fadeTarget = 1;
        this.sound.play('hurt');
        this.sound.stopMusic();
        this.fx.clear();
        this.hud.message(why, this.air > 0 ? `${this.air} air tank${this.air > 1 ? 's' : ''} left. Your pearls are safe` : '');
    }

    afterHurt() {
        if (this.air <= 0) {
            const record = this.saveBest();
            this.setState('gameover');
            this.fade = 0.75;
            this.fadeTarget = 0.75;
            this.sound.play('gameover');
            this.hud.message('Out of air', `Score ${this.score}${record ? ', a new record!' : `. Best ${this.best}`}\n${this.inVR || this.isTouch ? 'Hop or tap' : 'Press SPACE'} to dive again from here`);
            return;
        }
        this.sunT = 0;
        for (const c of this.creatures) c.goHome();
        this.placePlayer();
        this.respawning = true;
        this.fadeTarget = 0;
        this.setState('intro');
        this.hud.message('Try again', this.reef.home ? 'Your bell is right here!' : `${this.reef.pearlsLeft} pearls to go`);
    }

    saveBest() {
        if (this.score <= this.best) return false;
        this.best = this.score;
        save(LS_BEST, this.best);
        return true;
    }

    clearLevel() {
        const par = this.reef.pearls.length * 4;
        const quick = Math.max(0, Math.round((par - this.levelTime) * 10));
        const clean = this.hits === 0 ? 500 : 0;
        this.score += 500 + quick + clean;
        this.saveBest();
        const next = this.levelNo + 1;
        if (next > this.reached) { this.reached = next; save(LS_REACHED, next); }
        this.setState('clear');
        this.fadeTarget = 0.45;
        this.sunT = 0;
        this.sound.stopMusic();
        this.sound.play('clear');
        this.flash(0xffe9a8, 1);
        const last = this.levelNo === LEVELS.length - 1 ? 'You explored the whole reef! The Endless Deep awaits.\n' : '';
        this.hud.message(last ? 'Reef master!' : 'Dive complete!',
            `${last}Time ${Math.floor(this.levelTime / 60)}:${String(Math.floor(this.levelTime % 60)).padStart(2, '0')}  +${quick}`
            + `${clean ? `   Untouched  +${clean}` : ''}\nScore ${this.score}\nNext dive in a moment`);
    }

    // ------------------------------------------------------------------ per-frame visuals and sound

    flash(color, dur) {
        this.flashColor = color;
        this.flashT = this.flashDur = dur;
    }

    animate(dt) {
        const t = this.gameTime;
        const run = this.state === 'paused' ? 0 : dt;
        uTime.value = t;
        this.reef.animate(run, t, this.eye);
        for (const c of this.creatures) c.animate(run, t);
        this.fx.update(run);
        if (this.state === 'playing') {
            for (const c of this.creatures) if (Math.random() < run * 1.2) this.fx.fizz(c.x, c.def.y + 0.4, c.z, 1, 0.2);
        }
        // The lantern flares up while a sun pearl shines.
        const glow = this.sunT > 0 ? 26 + Math.sin(t * 9) * 5 : this.lampPower;
        this.lamp.intensity += (glow - this.lamp.intensity) * (1 - Math.exp(-6 * dt));

        this.fade += clamp(this.fadeTarget - this.fade, -2.4 * dt, 2.4 * dt);
        let a = 0, col = 0xffffff;
        if (this.flashT > 0) {
            this.flashT -= dt;
            a = 0.45 * Math.max(0, this.flashT / this.flashDur);
            col = this.flashColor;
        } else if (this.sunT > 0) {
            col = 0xffb020;
            a = 0.07 * Math.min(1, this.sunT);
        }
        this.tint.color = col;
        this.tint.alpha = a;
        this.tint.css = '#' + _c.setHex(col).getHexString();
    }

    updateSound(dt) {
        const s = this.sound;
        if (!s.ctx) return;
        let danger = 0;
        if (this.state === 'playing') {
            for (const c of this.creatures) {
                if (!c.harmful) continue;
                const d = this.playerField[this.reef.maze.index(c.cx, c.cz)];
                if (d >= 0) danger = Math.max(danger, clamp(1.2 - d / 8, 0, 1) * (c.hunting ? 1 : 0.5));
            }
            s.creatureCalls(this.creatures);
            s.breathe(dt);
        }
        s.danger = danger;
        this.camera.getWorldDirection(_v);
        _u.set(0, 1, 0).applyQuaternion(this.camera.getWorldQuaternion(_q));
        s.listen(this.eye.x, this.eye.y, this.eye.z, _v, _u);
        if (this.state !== 'paused') s.update();
    }
}

new Game();
