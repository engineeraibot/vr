// "My room": a walk through the model from the street to the door of a room, that plays like a film. The way is painted on the floor.
import * as THREE from 'three';
import { onLanguage, t } from '../../vrpetra/src/lang.js';
import { at, F1 } from './frame.js';
import { FLOORS, ROOMS } from './rooms.js';

const $ = id => document.getElementById(id), { clamp, lerp } = THREE.MathUtils;
const STEP = 0.05, WALK = 1.5, CLIMB = 1.05, SPIN = 1.25, AHEAD = 30;       // metres; metres and radians in a second; steps to look ahead
const RIDE = 92, BEHIND = [15.6, -8.1];                                      // steps of the clock in the elevator; its back wall
const GREEN = '#2f9e5a', EVERY = 0.55;

const soft = (list, r) => { const sum = [0]; for (const v of list) sum.push(sum[sum.length - 1] + v); return list.map((_, i) => { const n = Math.min(r, i, list.length - 1 - i); return (sum[i + n + 1] - sum[i - n]) / (2 * n + 1); }); };
const smooth = (list, r) => soft(soft(list, r), r);
const near = (angle, to) => to + Math.atan2(Math.sin(angle - to), Math.cos(angle - to));        // the same direction, less than half a turn from another

// A walk, point by point: place, height of the feet, direction, tilt, and the second in which one is there. It ends with a look at `face`
function walk(world, legs, face, y) {
    const X = [], Z = [], starts = [];
    let last = null;
    for (const { path } of legs) {
        starts.push(X.length);
        for (const p of path.map(q => at(...q))) {
            if (last) { const l = Math.hypot(p[0] - last[0], p[1] - last[1]), n = Math.max(1, Math.round(l / STEP)); for (let i = 1; i <= n; i++) { X.push(lerp(last[0], p[0], i / n)); Z.push(lerp(last[1], p[1], i / n)); } } else { X.push(p[0]); Z.push(p[1]); }
            last = p;
        }
    }
    const n = X.length, x = smooth(X, 7), z = smooth(Z, 7), floor = [];
    for (let i = 0, h = world.floor(x[0], z[0], y); i < n; i++) floor.push(h = world.floor(x[i], z[i], h));
    const feet = smooth(floor, 8), door = at(...face), yaw = [], pitch = [];
    // one looks a little ahead, and at the end at the door
    const l = Math.hypot(door[0] - x[n - 1], door[1] - z[n - 1]), beyond = i => i < n ? [x[i], z[i]] : [0, 1].map(k => lerp([x, z][k][n - 1], door[k], Math.min(1, (i - n + 1) * STEP / l)));
    for (let i = 0; i < n; i++) {
        const [a, b] = beyond(i + AHEAD), j = Math.min(n - 1, i + AHEAD);
        yaw.push(near(Math.atan2(x[i] - a, z[i] - b), i ? yaw[i - 1] : 0)); pitch.push(-0.05 + 0.55 * Math.atan2(feet[j] - feet[i], AHEAD * STEP));
    }
    const Y = smooth(yaw, 6), P = smooth(pitch, 10), time = [0];
    for (let i = 1; i < n; i++) {
        const steep = Math.abs(feet[i] - feet[i - 1]) / STEP, turn = Math.abs(Y[i] - Y[i - 1]) / STEP, edge = Math.min(i, n - i) * STEP;
        const v = Math.min(lerp(WALK, CLIMB, clamp(steep / 0.35, 0, 1)), SPIN / (turn + 1e-3), 0.35 + edge * 1.6);
        time.push(time[i - 1] + STEP / Math.max(v, 0.25));
    }
    return { x, z, feet, floor, yaw: Y, pitch: P, time, starts };
}

// The way to a room by the stairs or by the elevator. In the elevator one turns to its door, it gets dark, and one is upstairs
export function route(world, number, by = 'stairs') {
    const { ways, face, y } = ROOMS[number], legs = ways[by], cut = legs.findIndex(g => g.ride), says = legs.map(g => g.says || g.ride);
    let way;
    if (cut < 0) way = walk(world, legs, face, 0);
    else {
        way = walk(world, legs.slice(0, cut), BEHIND, 0);
        const up = walk(world, legs.slice(cut + 1), face, F1), n = way.x.length, turn = near(up.yaw[0], way.yaw[n - 1] + 0.01), late = way.time[n - 1], by = turn - up.yaw[0];
        const add = (k, list) => { for (const v of list) way[k].push(v); };
        way.ride = [n, n + RIDE];
        way.starts.push(n);
        for (let i = 1; i <= RIDE; i++) {
            const k = THREE.MathUtils.smoothstep(i, 6, RIDE * 0.55), high = i > RIDE * 0.7;
            for (const [key, v] of [['x', lerp(way.x[n - 1], up.x[0], k)], ['z', lerp(way.z[n - 1], up.z[0], k)], ['feet', high ? up.feet[0] : way.feet[n - 1]], ['floor', high ? up.floor[0] : way.floor[n - 1]], ['yaw', lerp(way.yaw[n - 1], turn, k)], ['pitch', -0.05], ['time', late + i * STEP]]) way[key].push(v);
        }
        const from = way.x.length, start = late + RIDE * STEP + STEP;
        for (const k of ['x', 'z', 'feet', 'floor', 'pitch']) add(k, up[k]);
        add('yaw', up.yaw.map(v => v + by)); add('time', up.time.map(v => v + start)); add('starts', up.starts.map(v => v + from));
    }
    return { ...way, number, by, says, long: way.time[way.time.length - 1], y };
}

export class Guide {
    constructor(app) {
        this.app = app;
        this.on = this.playing = false;
        this.group = new THREE.Group();
        this.group.visible = false;
        app.scene.add(this.group);
        const arrow = new THREE.Shape([[-0.15, -0.1], [0, 0.05], [0.15, -0.1], [0.15, 0.02], [0, 0.17], [-0.15, 0.02]].map(p => new THREE.Vector2(...p)));
        const paint = new THREE.MeshBasicMaterial({ color: GREEN, side: THREE.DoubleSide, fog: false, toneMapped: false });
        this.arrows = new THREE.InstancedMesh(new THREE.ShapeGeometry(arrow).rotateX(-Math.PI / 2), paint, 40);
        this.arrows.frustumCulled = false;
        this.frame = new THREE.Group();
        for (const [px, py, w, h] of [[-0.6, 1.19, 0.05, 2.38], [0.6, 1.19, 0.05, 2.38], [0, 2.4, 1.25, 0.05]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), paint); m.position.set(px, py, 0); this.frame.add(m); }
        this.group.add(this.arrows, this.frame);
        $('g-play').onclick = () => this.toggle();
        $('g-again').onclick = () => this.seek(0, true);
        $('g-back').onclick = () => this.jump(-1);
        $('g-next').onclick = () => this.jump(1);
        $('g-end').onclick = () => this.stop();
        onLanguage(() => { if (this.on) this.write(); });
    }

    start(number, by = 'stairs') {
        const { app } = this;
        app.goodbye();                                   // what else was going on
        this.way = route(app.world, number, by);
        this.on = true;
        const { out, face, y } = ROOMS[number], a = at(...face), b = at(face[0] + out[0], face[1] + out[1]);
        this.frame.position.set(lerp(a[0], b[0], 0.1), y, lerp(a[1], b[1], 0.1));
        this.frame.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
        this.frame.scale.x = ROOMS[number].floor > 1 ? 0.72 : 1;      // the doors upstairs stand right beside a corner
        this.group.visible = true;
        $('g-steps').innerHTML = this.way.says.map(() => '<i><b></b></i>').join('');
        document.body.classList.add('touring');
        $('guide').hidden = false;
        $('veil').classList.add('on');
        this.said = null;
        this.seek(0, false);
        clearTimeout(this.waiting);
        this.dark = false;
        this.waiting = setTimeout(() => { $('veil').classList.remove('on'); this.play(true); }, 500);
    }

    stop() {
        if (!this.on) return;
        clearTimeout(this.waiting);
        $('veil').classList.remove('on');
        this.on = this.group.visible = false;
        this.play(false);
        this.app.vel.set(0, 0, 0);
        this.app.feet = this.way.floor[this.index];
        document.body.classList.remove('touring');
        $('guide').hidden = true;
    }

    get done() { return this.t >= this.way.long; }

    play(on) { this.playing = on && this.on; this.write(); }
    toggle() { if (this.done) this.seek(0, true); else this.play(!this.playing); }
    seek(time, play = this.playing) { this.t = clamp(time, 0, this.way.long); this.off = [0, 0]; this.put(); this.play(play); }

    // To the beginning of the leg before or after
    jump(by) {
        const { starts, time } = this.way, i = this.leg(), late = this.t - time[starts[i]] > 1.5;
        const to = by > 0 ? i + 1 : late ? i : i - 1;
        this.seek(to >= starts.length ? this.way.long : time[starts[Math.max(0, to)]]);
    }

    leg() { return this.way.starts.findLastIndex(s => this.way.time[s] <= this.t + 1e-6); }

    key(code) {
        if (!this.on) return false;
        const f = { Space: () => this.toggle(), KeyR: () => this.app.ui.room(true), Escape: () => this.stop(), ArrowLeft: () => this.jump(-1), ArrowRight: () => this.jump(1) }[code];
        if (code === 'Space' && document.activeElement?.closest?.('#guide')) return true;      // the button takes it by itself
        f?.();
        return !/^Key[HMT]$/.test(code);
    }

    // The visitor stands where the film is
    put() {
        const { app, way, t } = this, { time } = way;
        let i = time.findLastIndex(v => v <= t);
        this.index = i;
        const j = Math.min(i + 1, time.length - 1), k = j > i ? (t - time[i]) / (time[j] - time[i]) : 0, m = a => lerp(a[i], a[j], k);
        app.pos.set(m(way.x), 0, m(way.z));
        app.feet = m(way.feet);
        app.yaw = m(way.yaw) + this.off[0];
        app.pitch = clamp(m(way.pitch) + this.off[1], -1.4, 1.4);
    }

    update(dt, inp) {
        if (!this.on) return;
        // dragging looks around; while the film plays the view comes back by itself
        this.off[0] -= inp.lookX; this.off[1] -= inp.lookY;
        if (this.playing) { const k = Math.exp(-dt * 1.5); this.off = this.off.map(v => v * k); this.t = Math.min(this.way.long, this.t + dt); }
        this.put();
        if (this.playing && this.done) this.play(false);
        const { ride, time } = this.way, dark = !!ride && this.playing && this.t > time[ride[0]] + RIDE * STEP * 0.6 && this.t < time[ride[0]] + RIDE * STEP * 0.85;
        if (dark !== this.dark) { this.dark = dark; $('veil').classList.toggle('on', dark); }
        this.paint(dt);
        this.write();
    }

    // Arrows run ahead of the visitor, a little over the floor
    paint(dt) {
        const { way, arrows } = this, n = way.x.length, every = EVERY / STEP;
        this.run = ((this.run || 0) + (this.playing ? dt * 0.5 / EVERY : 0)) % 1;
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3();
        let k = 0;
        for (let i = Math.ceil(this.index / every - this.run) ; k < arrows.instanceMatrix.count; i++) {
            const c = Math.round((i + this.run) * every);
            if (c > n - 4) break;
            if (way.ride && c > way.ride[0] - 12 && c < way.ride[1] + 12) { if (this.index < way.ride[0]) break; continue; }
            const a = Math.max(0, c - 3), b = Math.min(n - 1, c + 3), gone = c - this.index, size = clamp((gone - 8) / 12, 0, 1) * clamp((n - c) / 10, 0, 1);
            const rise = way.feet[b] - way.feet[a], flat = Math.hypot(way.x[b] - way.x[a], way.z[b] - way.z[a]) || 1;
            e.set(Math.atan2(rise, flat), Math.atan2(way.x[a] - way.x[b], way.z[a] - way.z[b]), 0);
            p.set(way.x[c], Math.max(way.feet[c], way.floor[c]) + 0.03 + 0.09 * Math.min(1, Math.abs(rise) / flat * 3), way.z[c]);
            arrows.setMatrixAt(k++, m.compose(p, q.setFromEuler(e), s.setScalar(size)));
        }
        arrows.count = k;
        arrows.instanceMatrix.needsUpdate = true;
    }

    // What the panel says
    write() {
        if (!this.on) return;
        const { way } = this, { done } = this, leg = this.leg(), state = [leg, this.playing, done, document.documentElement.lang].join();
        [...$('g-steps').children].forEach((el, i) => {
            const from = way.time[way.starts[i]], to = i + 1 < way.starts.length ? way.time[way.starts[i + 1]] : way.long;
            el.firstChild.style.width = `${(100 * clamp((this.t - from) / (to - from), 0, 1)).toFixed(1)}%`;
        });
        if (state === this.said) return;
        this.said = state;
        const { floor } = ROOMS[way.number], name = t('Room {n}', { n: way.number });
        $('g-count').textContent = `${name} · ${t(FLOORS[floor])}`;
        const text = done ? t('Here is your room, {n}. Enjoy your stay!', { n: way.number }) : t(way.says[leg]);
        if ($('g-text').textContent !== text) $('g-text').textContent = text;
        const word = t(done ? 'Watch again' : this.playing ? 'Pause' : 'Play'), b = $('g-play');
        b.querySelector('use').setAttribute('href', done ? '#i-again' : this.playing ? '#i-pause' : '#i-play');
        b.setAttribute('aria-label', word); b.title = word;
        for (const [id, text] of [['g-back', 'Back'], ['g-next', 'Next'], ['g-again', 'From the start']]) { $(id).setAttribute('aria-label', t(text)); $(id).title = t(text); }
        $('g-back').disabled = this.t === 0; $('g-next').disabled = $('g-again').hidden = done;
        $('g-end').textContent = t(done ? 'Close' : 'End');
        document.body.classList.toggle('arrived', done);
    }
}
