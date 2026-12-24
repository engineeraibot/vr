// Rhythm Path: walk on the beat to keep a bridge of light solid under your feet.
// For phone VR headsets (step detection), WebXR headsets, and a normal screen.
import * as THREE from 'three';
import { SONGS, TUNING, buildSong } from './songs.js';
import { Run, TIMING, measureDelay } from './judge.js';
import { Music } from './music.js';
import { World, SPACING } from './world.js';
import { Hud, Menu, button, heading, songCard, results } from './hud.js';
import { BodyMotion } from './motion.js';
import { PhoneHead, StereoView } from './cardboard.js';

const EYE = 1.62;
const LEAD_IN = 1.4;            // quiet seconds before the first beat
const HOLD_PAUSE = 1.2;         // hold the headset button this long to pause
const LS_KEY = 'rhythmpath.save';
const DEFAULT_DELAY = { body: 0.09, hand: 0.01 }; // how late each kind of input reaches the game
const STEP_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'KeyF', 'KeyJ', 'ArrowDown', 'KeyS']);
const HOP_KEYS = new Set(['ArrowUp', 'KeyW', 'Space']);

const UP = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3(), _o = new THREE.Vector3();
const clamp = THREE.MathUtils.clamp;
const $ = id => document.getElementById(id);
const seconds = () => performance.now() / 1000;

function loadSave() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(LS_KEY)); } catch { /* ignore */ }
    s = s || {};
    return { songs: s.songs || {}, timing: TIMING[s.timing] ? s.timing : 'normal', delay: { ...DEFAULT_DELAY, ...s.delay }, tuned: !!s.tuned };
}

class Game {
    constructor() {
        this.isTouch = matchMedia('(pointer: coarse)').matches;
        // Phones use our own stereo view (see cardboard.js); headsets like Quest use WebXR.
        this.isPhone = this.isTouch && !/OculusBrowser|Quest|Pico|Wolvic/i.test(navigator.userAgent);
        const r = this.renderer = new THREE.WebGLRenderer({ antialias: true });
        r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        r.setSize(window.innerWidth, window.innerHeight);
        r.xr.enabled = true;
        document.body.appendChild(r.domElement);

        this.scene = new THREE.Scene();
        this.scene.add(new THREE.HemisphereLight(0xfff0ff, 0x4a3a70, 2.2));
        const sun = new THREE.DirectionalLight(0xffe0c0, 1.6);
        sun.position.set(-4, 6, -8);
        this.scene.add(sun);
        this.camera = new THREE.PerspectiveCamera(62, 1, 0.05, 140);
        this.rig = new THREE.Group();
        this.rig.add(this.camera);
        this.scene.add(this.rig);
        this.clock = new THREE.Clock();
        this.phoneHead = new PhoneHead();
        this.stereo = new StereoView(r);

        this.world = new World(this.scene);
        this.hud = new Hud(this.world.stage);
        this.menu = new Menu(this.world.stage);
        this.music = new Music();
        this.motion = new BodyMotion();
        this.save = loadSave();

        this.state = 'title';
        this.stateT = 0;
        this.beat = 0;
        this.t = 0;
        this.run = null;
        this.built = null;
        this.song = SONGS[0];
        this.fade = 0;
        this.fadeTo = 0;
        this.after = null;              // what to do once the screen is dark
        this.dropY = 0;
        this.press = null;
        this.pointer = new THREE.Vector2(0, 0);
        this.hasPointer = false;
        this.headPos = new THREE.Vector3(0, EYE, 0);
        this.headQuat = new THREE.Quaternion();
        this.headBase = new THREE.Vector3(0, EYE, 0);
        this.hasHead = false;
        this.rigYaw = 0;
        this.needRecenter = true;

        this.makeOverlays();
        this.setupUI();
        this.setupInput();
        this.onResize();
        window.addEventListener('resize', () => this.onResize());
        r.setAnimationLoop((t, frame) => this.frame(Math.min(this.clock.getDelta(), 0.05), frame));
        window.game = this; // handy for debugging from the console
    }

    // A veil for fades and a small gaze pointer, both attached to your head.
    makeOverlays() {
        this.veil = new THREE.Mesh(
            new THREE.SphereGeometry(0.25, 16, 12),
            new THREE.MeshBasicMaterial({ color: 0x05030f, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false }),
        );
        this.veil.renderOrder = 100;
        const ring = (a, b, color, opacity) => {
            const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 40, 1, Math.PI / 2, -Math.PI * 2),
                new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide }));
            m.position.z = -1.6;
            m.renderOrder = 60;
            return m;
        };
        this.reticle = ring(0.009, 0.015, 0xffffff, 0.75);
        this.dwellRing = ring(0.024, 0.034, 0xffd76a, 1);
        this.camera.add(this.veil, this.reticle, this.dwellRing);
    }

    // ------------------------------------------------------------------ title page, VR, sensors

    setupUI() {
        const status = t => { $('vrStatus').textContent = t; };
        const startXR = () => this.enterXR().catch(err => status('Could not start WebXR: ' + err.message));
        const xrCheck = navigator.xr && navigator.xr.isSessionSupported
            ? navigator.xr.isSessionSupported('immersive-vr').catch(() => false) : Promise.resolve(false);
        if (this.isPhone) {
            $('enterVR').onclick = () => this.enterPhoneVR();
            if (!window.isSecureContext) status('Step detection needs https: open the page through ngrok (see readme).');
        } else {
            $('enterVR').onclick = startXR;
            xrCheck.then(ok => {
                $('enterVR').disabled = !ok;
                if (!ok) status(window.isSecureContext ? 'No VR headset found here. Open this page on your phone or headset, or play on screen.' : 'VR needs https: serve the page through ngrok (see readme).');
            });
        }
        $('play').onclick = () => this.begin();
        $('pause').onclick = () => this.pause();
        const viewer = $('viewer');
        viewer.value = this.stereo.viewerId;
        viewer.onchange = () => this.stereo.setViewer(viewer.value);
        const sens = $('sens');
        sens.value = String(this.motion.sensitivity);
        if (sens.value === '') sens.value = '1';
        sens.onchange = () => this.motion.setSensitivity(parseFloat(sens.value));

        const refresh = () => { $('enableMotion').hidden = !this.isTouch || !this.motion.needsPermission; };
        $('enableMotion').onclick = () => this.enableSensors().then(refresh);
        // Browsers that ask for sensor permission only allow it from a tap.
        $('title').addEventListener('click', () => this.enableSensors().then(refresh));
        this.enableSensors().then(refresh);
        setInterval(() => {
            if (this.state !== 'title') return;
            refresh();
            const m = this.motion;
            $('meterBar').style.width = Math.min(100, m.level / 12 * 100) + '%';
            $('stepCount').textContent = `Steps: ${m.stepCount}   Hops: ${m.jumpCount}`;
            $('motionStatus').textContent = m.hasSensor ? 'Sensor found. Walk on the spot and hop to test it.'
                : this.isTouch ? 'Waiting for the motion sensor. The page must be opened over https.'
                    : 'No motion sensor on this device. Use the keyboard, the mouse or VR controllers.';
        }, 100);

        document.addEventListener('fullscreenchange', () => {
            if (!document.fullscreenElement && this.stereo.active) this.exitPhoneVR();
        });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.pause();
            else if (this.stereo.active) this.keepAwake();
        });
    }

    enableSensors() { return Promise.all([this.motion.enable(), this.phoneHead.enable()]); }

    get inVR() { return this.renderer.xr.isPresenting || this.stereo.active; }

    // Leaves the title page. Called from a click, so sound may start.
    begin() {
        this.music.unlock();
        this.enableSensors();
        $('title').classList.add('hidden');
        this.needRecenter = true;
        if (this.state === 'title') this.showSongs();
        else this.refreshMenu();
    }

    // Phone headset: fullscreen side-by-side view with gyroscope head tracking. Not WebXR, because
    // browsers stop sending motion-sensor data to the page during a WebXR session.
    enterPhoneVR() {
        this.music.unlock();
        this.enableSensors();
        const el = document.documentElement;
        const fs = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : null;
        Promise.resolve(fs).catch(() => {}).then(() => {
            if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
        });
        this.keepAwake();
        this.stereo.active = true;
        this.begin();
    }

    exitPhoneVR() {
        this.stereo.active = false;
        if (this.wakeLock) { this.wakeLock.release().catch(() => {}); this.wakeLock = null; }
        this.leftVR();
    }

    async enterXR() {
        this.music.unlock();
        this.enableSensors();
        const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] });
        let type = 'local-floor';
        try { await session.requestReferenceSpace('local-floor'); } catch { type = 'local'; }
        this.renderer.xr.setReferenceSpaceType(type);
        await this.renderer.xr.setSession(session);
        session.addEventListener('selectstart', () => this.tapDown(seconds()));
        session.addEventListener('selectend', () => { this.press = null; });
        session.addEventListener('visibilitychange', () => { if (session.visibilityState !== 'visible') this.pause(); });
        session.addEventListener('end', () => this.leftVR());
        this.begin();
    }

    leftVR() {
        this.hasHead = false;
        this.camera.position.set(0, 0, 0);
        this.camera.quaternion.identity();
        this.onResize();
        this.pause();
        this.refreshMenu();
    }

    keepAwake() {
        if (!navigator.wakeLock || (this.wakeLock && !this.wakeLock.released)) return;
        navigator.wakeLock.request('screen').then(l => { this.wakeLock = l; }).catch(() => {});
    }

    onResize() {
        const w = window.innerWidth, h = window.innerHeight;
        this.camera.aspect = w / h;
        // Keep the whole bridge in view on a tall, narrow screen.
        this.camera.fov = w > h ? 62 : 78;
        this.camera.updateProjectionMatrix();
        if (!this.renderer.xr.isPresenting) this.renderer.setSize(w, h);
        this.refreshMenu();
    }

    // ------------------------------------------------------------------ input

    setupInput() {
        const stamp = e => (e.timeStamp > 0 ? e.timeStamp / 1000 : seconds());
        window.addEventListener('keydown', e => {
            const tag = e.target && e.target.tagName;
            if (e.repeat || tag === 'SELECT' || this.state === 'title') return;
            if (STEP_KEYS.has(e.code)) { e.preventDefault(); this.input('step', 'hand', stamp(e)); }
            else if (HOP_KEYS.has(e.code)) { e.preventDefault(); this.input('hop', 'hand', stamp(e)); }
            else if (e.code === 'KeyP' || e.code === 'Escape') { if (this.state === 'paused') this.resume(); else this.pause(); }
            else if (e.code === 'KeyR') this.needRecenter = true;
        });
        const canvas = this.renderer.domElement;
        const point = e => {
            this.pointer.set(e.clientX / window.innerWidth * 2 - 1, 1 - e.clientY / window.innerHeight * 2);
            this.hasPointer = true;
        };
        canvas.addEventListener('pointermove', point);
        canvas.addEventListener('pointerdown', e => {
            e.preventDefault();
            point(e);
            this.enableSensors();
            this.tapDown(stamp(e));
        });
        for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, () => { this.press = null; });
        canvas.addEventListener('contextmenu', e => e.preventDefault());
        this.motion.onStep = now => this.input('step', 'body', now);
        this.motion.onJump = now => this.input('hop', 'body', now);
    }

    // The headset button, a touch, a mouse click or a controller trigger.
    tapDown(now) {
        if (this.state !== 'playing') { this.aim(); this.menu.update(0, _o, _v, false); this.menu.click(); return; }
        if (this.inVR) this.press = now;
        else {
            // On a screen, tapping an orb collects it.
            this.aim();
            if (this.lookForOrbs(0, 0.2, true)) return;
        }
        this.input('any', 'hand', now);
    }

    // kind: step, hop or any. source: body or hand. now: when it happened (performance.now seconds).
    input(kind, source, now) {
        if (this.state !== 'playing' || !this.music.playing) return;
        const raw = this.music.time(now), t = raw - this.save.delay[source];
        if (this.song.tuning) {
            const beat = raw / this.built.spb;
            if (beat > 3.5 && beat < 24.5) {
                this.taps.push({ raw, source });
                this.music.chime(this.chordAt(beat), this.taps.length, 'great');
                this.world.ring((this.taps.length % 2 ? -1 : 1) * 0.5, 0.13, this.world.stage.position.z - 3, new THREE.Color(this.world.theme.left), 1.3);
            }
            return;
        }
        const r = this.run.hit(kind, t);
        if (!r) return;
        if (r.type === 'hit') {
            this.onHit(r);
            // Follow small drifts in how late your steps arrive, without straying from the tuned value.
            const d = this.save.delay;
            d[source] = clamp(d[source] + clamp(r.err, -0.08, 0.08) * 0.05, this.baseDelay[source] - 0.07, this.baseDelay[source] + 0.07);
        } else if (r.type === 'stray' && this.beat > 0) {
            this.music.sfx('foot', 0.3);
            this.world.label('stray');
            this.checkFall();
        }
    }

    chordAt(beat) { return this.built.chords[clamp(Math.floor(beat / 4), 0, this.built.chords.length - 1)]; }

    onHit(r) {
        this.world.burst(r.note, r.grade);
        this.music.chime(this.chordAt(r.note.beat), this.run.streak, r.grade, r.note.kind === 'hop');
        this.music.setMuted(false);
        this.music.setMult(this.run.mult);
        if (navigator.vibrate && this.stereo.active === false && this.isTouch) navigator.vibrate(12);
    }

    onMiss(r) {
        this.world.label('miss');
        this.music.setMuted(true);
        this.music.setMult(1);
        this.music.sfx('crack', 0.45);
        if (!this.checkFall() && this.run.energy < 30 && !this.warned) {
            this.warned = true;
            this.hud.message('The bridge is breaking', 'Find the beat again to mend it', 2.5);
        }
        if (r.lost >= 16) this.hud.message(`Streak of ${r.lost} lost`, '', 1.5);
    }

    // ------------------------------------------------------------------ menus

    setState(s) {
        this.state = s;
        this.stateT = 0;
        $('pause').classList.toggle('hidden', s !== 'playing' || this.inVR);
    }

    // The menu is laid out for the current view, so build it again when the view changes.
    refreshMenu() {
        if (this.menuRows && this.menu.group.visible) this.openMenu(this.menuRows);
    }

    openMenu(rows) {
        this.menuRows = rows;
        this.placeCamera(0);
        this.scene.updateMatrixWorld();
        this.menu.show(rows(), this.inVR, this.camera);
    }

    goDark(fn) {
        if (this.after) return;
        this.menu.group.visible = false;
        this.fadeTo = 1;
        this.after = fn;
    }

    backToStart() {
        this.dropY = 0;
        this.beat = 0;
        this.run = null;
        this.built = null;
        this.world.setRun(null, null);
        this.hud.clear();
        this.needRecenter = true;
    }

    unlocked(i) {
        return i === 0 || !!this.save.songs[SONGS[i - 1].id] || !!this.save.songs[SONGS[i].id] || new URLSearchParams(location.search).has('all');
    }

    showSongs() {
        this.backToStart();
        this.setState('menu');
        this.openMenu(() => {
            const next = SONGS.findIndex((s, i) => this.unlocked(i) && !this.save.songs[s.id]);
            const tune = button('Tune my steps', () => this.goDark(() => this.startSong(TUNING)), {
                w: 1.62, color: this.save.tuned ? null : 'rgba(190,78,96,.95)', sub: this.save.tuned ? 'Match the game to your walk' : 'Do this first, it takes 17 seconds', h: 0.42,
            });
            const timing = button('Timing: ' + TIMING[this.save.timing].label, () => {
                const ids = Object.keys(TIMING);
                this.save.timing = ids[(ids.indexOf(this.save.timing) + 1) % ids.length];
                this.store();
                this.refreshMenu();
            }, { w: 1.62, h: 0.42, sub: { relaxed: 'Forgiving, fewer points', normal: 'A fair walk', strict: 'Precise, more points' }[this.save.timing] });
            return [
                [heading('Choose a bridge', next > 0 ? `Next: ${SONGS[next].title}` : 'Step on the beat to keep it solid')],
                SONGS.map((s, i) => songCard(s, i + 1, this.save.songs[s.id], this.unlocked(i), () => this.goDark(() => this.startSong(s)))),
                [tune, timing],
            ];
        });
    }

    async startSong(song) {
        this.backToStart();
        this.song = song;
        this.world.setTheme(song.theme);
        this.setState('loading');
        this.menu.clear();
        this.fadeTo = 0;
        const built = buildSong(song);
        this.hud.message(song.title, 'Tuning the instruments', 60);
        this.music.stop(0.05);
        await this.music.resume();
        await this.music.load(built, p => this.hud.message(song.title, `Tuning the instruments ${Math.round(p * 100)}%`, 60));
        if (this.state !== 'loading') return;
        this.built = built;
        this.run = new Run(built.notes, this.save.timing, { practice: !!song.tuning, spb: built.spb });
        this.baseDelay = { ...this.save.delay };
        this.taps = [];
        this.warned = false;
        this.count = -1;
        this.world.setRun(built, this.run);
        this.music.start(built, LEAD_IN);
        this.setState('playing');
        const body = this.motion.hasSensor;
        if (song.tuning) this.hud.message('Walk with the click', body || this.inVR ? 'March on the spot, one step per beat' : 'Tap or press a key on every beat', 5);
        else this.hud.message(song.title, body ? 'March on the spot, on the beat' : this.isTouch ? 'Tap on the beat' : 'Arrow keys to step, Space to hop', 3.6);
        if (document.hidden) this.pause();
    }

    pause() {
        if (this.state !== 'playing') return;
        this.music.pause();
        this.setState('paused');
        this.hud.clear();
        this.openMenu(() => [
            [heading('Paused', this.song.title)],
            [button('Keep walking', () => this.resume()), button('Start again', () => this.goDark(() => this.startSong(this.song))), button('Songs', () => this.quit())],
        ]);
    }

    resume() {
        if (this.state !== 'paused') return;
        this.menu.clear();
        this.setState('ready');
        this.hud.message('Ready', 'Pick up the beat', 1.4);
    }

    quit() {
        this.goDark(() => { this.music.stop(0.05); this.music.resume(); this.showSongs(); this.fadeTo = 0; });
    }

    store() {
        try { localStorage.setItem(LS_KEY, JSON.stringify(this.save)); } catch { /* ignore */ }
    }

    // ------------------------------------------------------------------ the end of a song

    checkFall() {
        if (!this.run.failed || this.state !== 'playing') return false;
        this.setState('falling');
        this.music.collapse();
        this.world.collapse();
        this.hud.clear();
        this.crossed = clamp(this.beat / this.built.endBeat, 0, 1);
        return true;
    }

    showResults(won) {
        const { run, song } = this;
        const i = SONGS.indexOf(song), old = this.save.songs[song.id];
        const record = won && (!old || run.score > old.score);
        if (won) this.save.songs[song.id] = { score: Math.max(run.score, old ? old.score : 0), stars: Math.max(run.stars, old ? old.stars : 0) };
        this.store();
        this.backToStart();
        this.fadeTo = 0;
        this.setState('results');
        const chord = this.lastChord;
        if (won) this.music.sparkle(chord, 7);
        const c = run.counts;
        const again = button('Walk it again', () => this.goDark(() => this.startSong(song)));
        const songs = button('Songs', () => this.goDark(() => { this.showSongs(); this.fadeTo = 0; }));
        const next = won && SONGS[i + 1] ? button('Next: ' + SONGS[i + 1].title, () => this.goDark(() => this.startSong(SONGS[i + 1])), { w: 1.6, color: 'rgba(38,120,104,.95)' }) : null;
        const allDone = won && !SONGS[i + 1];
        this.openMenu(() => [
            [heading(won ? (allDone ? 'You crossed the sky' : 'You made it across') : 'The bridge gave way', won ? song.title + (record && old ? ', new best score' : '') : `You were ${Math.round(this.crossed * 100)}% of the way across ${song.title}`)],
            [results({
                stars: won ? run.stars : 0,
                main: run.score.toLocaleString('en-US'),
                facts: [['Perfect', c.perfect], ['Great', c.great], ['OK', c.ok], ['Missed', c.miss], ['Best streak', run.best]],
            })],
            [next, again, songs].filter(Boolean),
        ]);
    }

    finishTuning() {
        const src = this.taps.filter(t => t.source === 'body').length >= 8 ? 'body' : 'hand';
        const times = this.taps.filter(t => t.source === src).map(t => t.raw);
        const d = measureDelay(times, this.built.spb);
        if (d !== null) { this.save.delay[src] = clamp(d, -0.1, 0.42); this.save.tuned = true; }
        this.store();
        this.backToStart();
        this.fadeTo = 0;
        this.setState('results');
        const ms = Math.round((d || 0) * 1000);
        this.openMenu(() => [
            [d === null ? heading('Could not find your beat', times.length < 8 ? 'Too few steps were felt. Step a little harder.' : 'The steps were too uneven. Follow the click.')
                : heading('You are in tune', `Your ${src === 'body' ? 'steps' : 'taps'} reach the game ${Math.abs(ms)} ms ${ms < 0 ? 'early' : 'late'}. That is now corrected.`)],
            [button('Songs', () => this.goDark(() => { this.showSongs(); this.fadeTo = 0; })), button('Tune again', () => this.goDark(() => this.startSong(TUNING)))],
        ]);
    }

    // ------------------------------------------------------------------ main loop

    frame(dt, xrFrame) {
        const now = seconds();
        this.stateT += dt;
        this.readHead(dt, now, xrFrame);

        this.fade += clamp(this.fadeTo - this.fade, -dt * 2.6, dt * 3.2);
        if (this.after && this.fade >= 1) {
            const fn = this.after;
            this.after = null;
            fn();
        }
        // Drift slowly along an endless bridge behind the title and the menus.
        if (!this.run) this.beat += dt * 0.35;

        if (this.state === 'playing') this.updatePlaying(dt, now);
        else if (this.state === 'ready' && this.stateT > 1.3) { this.music.resume(); this.setState('playing'); }
        else if (this.state === 'falling') {
            // Keep it short and fade quickly, so the drop does not upset your stomach.
            this.dropY = -2.6 * this.stateT * this.stateT;
            if (this.stateT > 0.35) this.goDark(() => this.showResults(false));
        }
        this.world.update(dt, this.beat, this.t);
        this.placeCamera(dt);
        this.hud.update(dt, this.run && !this.song.tuning && this.state !== 'falling' ? this.run : null, this.t, this.built ? clamp(this.beat / this.built.endBeat, 0, 1) : 0);

        this.aim();
        const vr = this.inVR;
        const dwell = this.menu.update(dt, _o, _v, vr);
        this.reticle.visible = vr && (this.menu.group.visible || this.state === 'playing');
        this.dwellRing.visible = dwell > 0;
        this.dwellRing.geometry.setDrawRange(0, Math.ceil(dwell * 40) * 6);
        this.veil.visible = this.fade > 0.003;
        this.veil.material.opacity = this.fade;

        if (this.stereo.active && !this.renderer.xr.isPresenting) this.stereo.render(this.scene, this.camera);
        else this.renderer.render(this.scene, this.camera);
    }

    updatePlaying(dt, now) {
        const { run, built } = this;
        this.t = this.music.time(now);
        this.beat = this.t / built.spb;
        this.lastChord = this.chordAt(this.beat);

        if (this.song.tuning) {
            if (this.beat > built.beats - 2) this.finishTuningSoon();
            return;
        }
        // Steps that are still on their way from the sensor must not count as missed yet.
        const late = this.motion.hasSensor ? Math.max(this.save.delay.body, this.save.delay.hand) : this.save.delay.hand;
        for (const r of run.update(this.t - Math.max(0, late))) {
            if (r.type === 'miss') this.onMiss(r);
            else this.onHit(r);
            if (this.state !== 'playing') return;
        }
        this.motion.expectHop = run.hopNear(this.t - this.save.delay.body);
        this.aim();
        this.lookForOrbs(dt, 0.15, false);

        // Count in over the last bar before the first step.
        const first = run.notes[0].beat, n = Math.ceil(first - this.beat);
        if (n !== this.count && n >= 1 && n <= 4) this.hud.message(String(n), '', 0.9);
        this.count = n;

        if (this.press && now - this.press > HOLD_PAUSE) { this.press = null; this.pause(); return; }
        if (this.motion.hasSensor && this.inVR && now - this.motion.lastSample > 2 && !this.warnedSensor) {
            this.warnedSensor = true;
            this.hud.message('Motion sensor paused', 'Press the headset button on the beat instead', 4);
        }
        if (this.beat > built.endBeat + 1.5) this.goDark(() => { this.music.stop(1); this.showResults(true); });
    }

    finishTuningSoon() {
        this.goDark(() => { this.music.stop(0.2); this.finishTuning(); });
    }

    // Look at (or point at) an orb for a moment to collect it.
    lookForOrbs(dt, angle, instant) {
        for (const o of this.world.orbs || []) {
            const d = o.beat - this.beat;
            if (d > 11) break;
            if (o.taken || d < -1.8) continue;
            const x = o.x - _o.x, y = o.y - _o.y, z = o.z - _o.z;
            const cos = (x * _v.x + y * _v.y + z * _v.z) / Math.hypot(x, y, z);
            const on = cos > Math.cos(angle);
            o.gaze = clamp((o.gaze || 0) + (on ? dt : -dt), 0, 0.2);
            if (!on || (!instant && o.gaze < 0.18)) continue;
            this.world.takeOrb(o);
            const lit = this.run.orb(this.t);
            this.music.sparkle(this.chordAt(this.beat), lit ? 7 : 3);
            if (lit) this.hud.message('Aurora', 'Double points and an unbreakable bridge', 2.2);
            return true;
        }
        return false;
    }

    // Sets _o and _v to where you are looking from and to.
    aim() {
        this.camera.updateWorldMatrix(true, false);
        if (this.inVR || !this.hasPointer) {
            this.camera.getWorldPosition(_o);
            _v.set(0, 0, -1).transformDirection(this.camera.matrixWorld);
            // Without a headset or a mouse there is nothing to aim with yet.
            if (!this.inVR) _v.set(0, 1, 0);
        } else {
            _o.setFromMatrixPosition(this.camera.matrixWorld);
            _v.set(this.pointer.x, this.pointer.y, 0.5).unproject(this.camera).sub(_o).normalize();
        }
    }

    // ------------------------------------------------------------------ head tracking and camera

    readHead(dt, now, xrFrame) {
        const xr = this.renderer.xr.isPresenting;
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
        } else if (this.stereo.active && this.phoneHead.update()) {
            this.headQuat.copy(this.phoneHead.quat);
            this.headPos.set(0, EYE, 0);
            this.hasHead = true;
        }
        if (this.needRecenter && this.hasHead) {
            // The way you are facing now becomes straight ahead.
            this.needRecenter = false;
            _v.set(0, 0, -1).applyQuaternion(this.headQuat);
            this.rigYaw = -Math.atan2(-_v.x, -_v.z);
            this.headBase.copy(this.headPos);
        }
    }

    placeCamera(dt) {
        const z = -this.beat * SPACING, y = EYE + this.dropY;
        this.world.stage.position.z = z;
        if (this.inVR) {
            if (this.stereo.active) {
                this.camera.position.copy(this.headPos);
                this.camera.quaternion.copy(this.headQuat);
            }
            // Your head rests at the middle of the bridge; small real movements still show.
            this.headBase.lerp(this.headPos, 1 - Math.exp(-dt / 6));
            _v.copy(this.headBase).applyAxisAngle(UP, this.rigYaw);
            this.rig.position.set(-_v.x, y - _v.y, z - _v.z);
            this.rig.rotation.set(0, this.rigYaw, 0);
        } else {
            this.rig.position.set(0, y, z);
            this.rig.rotation.set(0, 0, 0);
            this.camera.position.set(0, 0, 0);
            this.camera.rotation.set(-0.1, 0, 0);
        }
    }
}

// Load the font first, because the panels are painted onto canvases.
const font = document.fonts ? Promise.all([500, 600, 700, 800].map(w => document.fonts.load(`${w} 40px Outfit`))).catch(() => {}) : null;
Promise.race([font, new Promise(r => setTimeout(r, 2500))]).then(() => new Game());
