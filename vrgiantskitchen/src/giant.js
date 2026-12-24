// The giant having breakfast. Looks at the table from time to time; anything that moves then
// gets a hand slapped down on it.
import * as THREE from 'three';
import { Builder, ball, cyl, lathe, capsule, torus, rbox, tube } from './kit.js';
import { range } from './textures.js';

const HEAD = new THREE.Vector3(0, 116, -114);
const REST = new THREE.Vector3(-53, 3.4, -63);
const SHOULDER = new THREE.Vector3(-50, 58, -120);
const REACH_R = 9;          // how far from the middle of the hand you get caught
const NOTICE = 0.4;         // seconds of movement before the giant is sure
const FIRST_LOOK = 24;
const SEG = 60;             // modelled length of an arm segment, stretched to fit
const UP = new THREE.Vector3(0, 1, 0);

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _d = new THREE.Vector3();
const damp = THREE.MathUtils.damp;
const clamp = THREE.MathUtils.clamp;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export class Giant {
    constructor(game) {
        this.game = game;
        this.group = new THREE.Group();
        this.buildBody();
        this.buildHead();
        this.buildArm();
        this.target = new THREE.Vector3();
        this.gaze = new THREE.Vector3(0, 0, 60);
        this.reset();
    }

    reset() {
        this.setState('idle');
        this.wait = FIRST_LOOK;
        this.notice = 0;
        this.blinkT = 2;
        this.lid = 0;
        this.hand.position.copy(REST);
        this.time = 0;
    }

    setState(s) {
        this.state = s;
        this.t = 0;
    }

    get watching() { return this.state === 'look'; }

    // ---------------------------------------------------------------- model

    buildBody() {
        const b = new Builder();
        b.add('stripes', lathe([[0, -100], [52, -96], [66, -60], [68, -20], [62, 20], [50, 50], [34, 68], [18, 76], [0, 78]], 48), 0, 0, -132, { sz: 0.72 });
        for (const k of [-1, 1]) {
            b.add('strap', tube([[k * 26, -40, -83], [k * 27, 0, -82], [k * 27, 40, -92], [k * 24, 66, -112], [k * 22, 74, -130]], 4, 30, 8));
            b.add('brass', cyl(6, 6, 3, 20), k * 26.5, 10, -80, { rx: Math.PI / 2 });
        }
        b.add('skin', cyl(16, 20, 30, 28), 0, 82, -124);
        // The other arm hangs down beside the chair.
        b.add('stripes', ball(19, 24, 18), 52, 56, -122);
        b.add('stripes', capsule(14, 70, 18), 68, 20, -118, { rz: 0.35 });
        b.add('skin', capsule(10, 50, 16), 72, -38, -98, { rx: -0.7, rz: -0.1 });
        b.add('strap', rbox(130, 150, 8, 4), 0, 10, -190);
        this.body = b.build();
        this.group.add(this.body);
    }

    buildHead() {
        const head = this.head = new THREE.Group();
        head.position.copy(HEAD);
        const b = new Builder();
        b.add('skin', ball(33, 48, 36), 0, 0, 0, { sy: 1.08, sz: 0.96 });
        b.add('skin', ball(24, 32, 24), 0, -20, 5, { sx: 1.15 });
        b.add('blush', ball(8.5, 24, 18), 0, -5, 36, { sy: 0.9, sx: 1.12 });
        for (const k of [-1, 1]) {
            b.add('blush', ball(3.6, 16, 12), k * 7, -7, 33);
            b.add('blush', ball(9, 20, 14), k * 20, -9, 21, { sz: 0.7 });
            b.add('skin', ball(10, 20, 16), k * 34, -1, -2, { sx: 0.45, sy: 1.2 });
            b.add('blush', ball(6, 16, 12), k * 36.5, -1, 0, { sx: 0.4, sy: 1.1 });
            // Moustache curls.
            b.add('beard', ball(7, 20, 14), k * 7, -15, 33, { rz: -k * 0.35, sx: 1.4, sy: 0.75, sz: 0.7 });
            b.add('beard', ball(5, 18, 12), k * 17, -17, 28, { rz: k * 0.45, sx: 1.5, sy: 0.7, sz: 0.7 });
            b.add('beard', torus(4, 1.9, 10, 20, Math.PI * 1.4), k * 24.5, -13, 24, { ry: k * 0.6, rz: k > 0 ? -2.2 : 0.9 });
        }
        b.add('black', ball(8, 20, 12), 0, -23, 24, { sy: 0.45, sz: 0.7 });
        // Beard: a soft shape covered in wavy locks that all run down to the tip.
        b.add('beard', ball(19, 32, 24), 0, -31, 9, { sx: 1.12, sy: 1.1, sz: 0.85 });
        const lock = (a, y0, r0, len, r) => {
            const pts = [];
            for (let i = 0; i <= 5; i++) {
                const t = i / 5, w = Math.sin(t * 5 + a * 3) * 1.8 * t;
                const R = r0 * (1 - 0.62 * t * t);
                pts.push([Math.sin(a) * R + w, y0 - len * t, Math.cos(a) * R * 0.92 + 1 - 3 * t]);
            }
            const g = tube(pts, r, 20, 10), p = g.attributes.position;
            for (let i = 0; i < p.count; i++) { // taper the lock towards its end
                const ring = Math.floor(i / 11) / 20, k = 1 - 0.75 * ring * ring;
                const c = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))).getPointAt(ring);
                p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k);
            }
            g.computeVertexNormals();
            b.add('beard', g);
            b.add('beard', ball(r, 12, 10), ...pts[0]);
        };
        for (let i = -6; i <= 6; i++) {
            const a = i * 0.25;
            lock(a, -21 + Math.abs(a) * 13, 31, 34 - Math.abs(a) * 5, 4.6);
        }
        for (let i = -5; i <= 5; i++) lock(i * 0.24 + 0.12, -31 + Math.abs(i) * 2, 27.5, 34 - Math.abs(i) * 2.4, 4.4);
        for (const k of [-1, 1]) for (let i = 0; i < 4; i++) lock(k * (1.5 + i * 0.22), 20, 33, 30, 4.4); // sideburns
        // Knitted hat with a floppy tip.
        b.add('knit', lathe([[34.5, 0], [35, 9], [31, 22], [23, 34], [14, 42], [0, 46]], 40), 0, 14, -3, { rx: -0.14, sy: 1.05 });
        b.add('ginghamBlue', torus(34, 4.6, 14, 48), 0, 19, -2.5, { rx: Math.PI / 2 - 0.14 });
        b.add('knit', tube([[0, 52, -8], [10, 66, -12], [28, 66, -12], [40, 52, -8]], 9, 30, 14));
        b.add('gingham', ball(10, 20, 16), 42, 46, -7);
        head.add(b.build());

        this.eyes = [];
        for (const k of [-1, 1]) {
            const eye = new THREE.Group();
            eye.position.set(k * 12.5, 6.5, 26);
            const ballB = new Builder();
            ballB.add('white', ball(7.2, 28, 20));
            const iris = new Builder();
            iris.add('iris', ball(4.2, 24, 16), 0, 0, 3.9, { sz: 0.9 });
            iris.add('black', ball(2.4, 18, 12), 0, 0, 6.1, { sz: 0.85 });
            iris.add('white', ball(0.8, 10, 8), 1.5, 1.7, 7.5);
            const look = new THREE.Group();
            look.add(iris.build({ cast: false }));
            const lidB = new Builder();
            lidB.add('skin', new THREE.SphereGeometry(8, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2));
            const lid = lidB.build({ cast: false });
            eye.add(ballB.build({ cast: false }), look, lid);
            const brow = new Builder();
            brow.add('beard', capsule(2.5, 11, 10), 0, 0, 0, { rz: Math.PI / 2 });
            const br = brow.build({ cast: false });
            br.position.set(k * 13, 14.5, 31.5);
            head.add(eye, br);
            this.eyes.push({ look, lid, brow: br, k });
        }
        this.group.add(head);
    }

    buildArm() {
        const h = new Builder();
        h.add('skin', rbox(15, 6, 16, 2.8), 0, 0, 0);
        h.add('skin', ball(6.4, 20, 14), 0, 0.4, -9, { sy: 0.75 });
        [[-5.7, 10.5, 1.75], [-1.9, 12.5, 1.95], [2, 12, 1.95], [5.7, 9.2, 1.7]].forEach(([x, len, r]) => {
            const spread = x * 0.022;
            const z = 7 + len * 0.3;
            h.add('skin', capsule(r, len * 0.5, 14), x + spread * z * 0.5, 0.6, z, { rx: Math.PI / 2 - 0.12, rz: -spread });
            const z2 = 7 + len * 0.86;
            h.add('skin', capsule(r * 0.93, len * 0.42, 14), x + spread * z2, -0.6, z2, { rx: Math.PI / 2 + 0.24, rz: -spread });
            h.add('nail', ball(r * 0.72, 12, 8), x + spread * (z2 + 3), -0.6 - len * 0.058 + r * 0.72, z2 + len * 0.24, { rx: 0.24, sy: 0.4, sz: 1.25 });
        });
        h.add('skin', capsule(2.2, 8, 14), 9.2, -0.4, 3, { rx: Math.PI / 2, ry: 0.65 });
        this.hand = h.build();
        this.group.add(this.hand);
        const seg = (mat, r0, r1) => {
            const s = new Builder();
            s.add(mat, cyl(r1, r0, SEG, 22), 0, SEG / 2, 0);
            const g = s.build();
            this.group.add(g);
            return g;
        };
        this.upper = seg('stripes', 16, 13);
        this.fore = seg('stripes', 13, 9.5);
        this.wrist = seg('skin', 7, 5.6);
        const j = new Builder();
        j.add('stripes', ball(13.4, 22, 16));
        this.elbow = j.build();
        const s = new Builder();
        s.add('stripes', ball(19, 24, 18), SHOULDER.x, SHOULDER.y - 2, SHOULDER.z);
        this.group.add(this.elbow, s.build());
    }

    limb(mesh, from, to) {
        _d.subVectors(to, from);
        const L = _d.length();
        mesh.position.copy(from);
        mesh.scale.set(1, L / SEG, 1);
        mesh.quaternion.setFromUnitVectors(UP, _d.divideScalar(L));
    }

    poseArm() {
        const h = this.hand.position;
        _d.set(h.x - SHOULDER.x, 0, h.z - SHOULDER.z).normalize();
        const yaw = Math.atan2(_d.x, _d.z) * 0.8;
        this.hand.rotation.set(this.tilt || 0, yaw, 0, 'YXZ');
        const wrist = _a.set(0, 0.5, -10).applyEuler(this.hand.rotation).add(h);
        const elbow = this.elbow.position;
        elbow.addVectors(SHOULDER, wrist).multiplyScalar(0.5);
        const far = SHOULDER.distanceTo(wrist);
        const bend = Math.max(0, 1 - far / 170) * 46;
        elbow.x -= bend;
        elbow.y += bend * 0.15 + 4;
        this.limb(this.upper, SHOULDER, elbow);
        const cuff = _b.lerpVectors(elbow, wrist, 0.8);
        this.limb(this.fore, elbow, cuff);
        this.limb(this.wrist, cuff, wrist);
    }

    // ---------------------------------------------------------------- behaviour

    update(dt, playing) {
        const g = this.game, P = g.player;
        this.time += dt;
        this.t += dt;
        const hidden = g.world.hidden(P.x, P.y, P.z) || P.lift;
        this.playerHidden = hidden;

        switch (this.state) {
            case 'idle':
                if (playing && this.t > this.wait) {
                    this.setState('warn');
                    g.sound.play('hmm');
                    g.onGiant('warn');
                }
                break;
            case 'warn':
                if (this.t > 2.6) {
                    this.setState('look');
                    this.notice = 0;
                    g.sound.play('look');
                    g.onGiant('look');
                }
                break;
            case 'look': {
                const moving = P.speed > 0.8 || !P.onGround;
                this.notice = playing && moving && !hidden ? this.notice + dt : Math.max(0, this.notice - dt * 0.5);
                if (this.notice > NOTICE) {
                    this.setState('reach');
                    g.sound.play('aha');
                    g.onGiant('seen');
                } else if (this.t > 3.6) {
                    this.rest(16, 26);
                    g.onGiant('clear');
                }
                break;
            }
            case 'reach': this.reach(dt, hidden); break;
        }
        this.animate(dt);
    }

    rest(a, b) {
        this.setState('idle');
        this.wait = a + Math.random() * (b - a);
    }

    // Lift, aim, slap, wait, go back. The aim is fixed a moment before the slap: run!
    reach(dt, hidden) {
        const g = this.game, P = g.player, t = this.t, h = this.hand.position;
        if (t < 0.9) {
            const floor = g.world.solids.ground(P.x, P.z, P.y + 0.5).y;
            this.target.set(P.x, Math.max(0, floor), P.z);
        }
        const T = this.target;
        this.tilt = t < 1.9 ? -0.35 * smooth(t / 0.8) : -0.35 * (1 - smooth((t - 1.9) / 0.2));
        if (t < 1.9) {
            h.x = damp(h.x, T.x, 5, dt);
            h.z = damp(h.z, T.z - 5, 5, dt);
            h.y = damp(h.y, T.y + 34, 5, dt);
            this.hit = false;
        } else if (t < 2.15) {
            h.y = T.y + 3.4 + 30 * (1 - smooth((t - 1.9) / 0.22));
        } else if (t < 2.9) {
            h.y = T.y + 3.4;
            if (!this.hit) {
                this.hit = true;
                const d = Math.hypot(P.x - T.x, P.z - T.z);
                g.sound.play('slap');
                g.onSlap(d < REACH_R && Math.abs(P.y - T.y) < 9 && !hidden);
            }
        } else {
            this.tilt = 0;
            const lift = Math.sin(clamp((t - 2.9) / 1.4, 0, 1) * Math.PI) * 26;
            h.x = damp(h.x, REST.x, 3.5, dt);
            h.z = damp(h.z, REST.z, 3.5, dt);
            h.y = Math.max(damp(h.y, REST.y, 5, dt), REST.y + lift);
            if (t > 4.6) {
                h.copy(REST);
                this.rest(18, 28);
                g.onGiant('clear');
            }
        }
    }

    animate(dt) {
        const t = this.time, P = this.game.player;
        const alert = this.state === 'look' || this.state === 'reach';
        // Where the giant is looking: around the room, or straight at the table.
        if (alert) _a.set(P.x, P.y + 1, P.z);
        else if (this.state === 'warn') _a.set(P.x * 0.4, 20, 40);
        else _a.set(Math.sin(t * 0.21) * 240, 130 + Math.sin(t * 0.13) * 70, 150);
        const k = 1 - Math.exp(-(alert ? 5 : 1.6) * dt);
        this.gaze.lerp(_a, k);
        _d.subVectors(this.gaze, HEAD);
        const yaw = Math.atan2(_d.x, _d.z), pitch = Math.atan2(-_d.y, Math.hypot(_d.x, _d.z));
        this.head.rotation.set(clamp(pitch * 0.55, -0.5, 0.5), clamp(yaw * 0.7, -0.9, 0.9), Math.sin(t * 0.4) * 0.03, 'YXZ');
        this.head.position.y = HEAD.y + Math.sin(t * 1.1) * 0.8;
        this.body.scale.set(1, 1 + Math.sin(t * 1.1) * 0.006, 1);

        this.blinkT -= dt;
        if (this.blinkT < 0) this.blinkT = alert ? 9 : 2 + Math.random() * 3;
        const blink = this.blinkT < 0.16 ? 1 : 0;
        const open = alert ? 0 : this.state === 'warn' ? 0.12 : 0.42;
        this.lid += ((blink || open) - this.lid) * (1 - Math.exp(-(blink ? 40 : 14) * dt));
        for (const e of this.eyes) {
            e.look.rotation.set(clamp(pitch * 0.5, -0.45, 0.6), clamp(yaw * 0.35, -0.5, 0.5), 0, 'YXZ');
            e.lid.rotation.x = -0.55 + this.lid * 1.9;
            const up = alert ? 2.5 : this.state === 'warn' ? 1.2 : 0;
            e.brow.position.y = damp(e.brow.position.y, 14.5 + up, 8, dt);
            e.brow.rotation.z = damp(e.brow.rotation.z, e.k * (this.state === 'reach' ? 0.45 : -0.12), 8, dt);
        }
        this.poseArm();
    }
}
