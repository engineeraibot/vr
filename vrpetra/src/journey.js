// How the view gets from one place to another: over the roofs in one movement, or with a short fade where that makes no
// sense (into a building, to Bonany, on a phone, or for people who asked their device for less motion).
import * as THREE from 'three';

const { clamp, lerp } = THREE.MathUtils, FAR = 1400, FADE = 260;
const EYE = 1.65;
const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const $ = id => document.getElementById(id);

export class Journey {
    constructor(app) {
        this.app = app;
        this.trip = null;
        this.waiting = 0;
        this.circling = !app.isTouch && !still.matches;      // around the village, behind the first page
        this.angle = 0.6;
    }

    get busy() { return !!this.trip || !!this.waiting; }

    get state() { const { pos, feet, yaw, pitch } = this.app; return { x: pos.x, z: pos.z, feet, yaw, pitch }; }
    set state({ x, z, feet, yaw, pitch }) { const { app } = this; app.pos.x = x; app.pos.z = z; Object.assign(app, { feet, yaw, pitch }); }

    cancel() {
        this.trip = null;
        clearTimeout(this.waiting);
        if (this.waiting) $('veil').classList.remove('on');
        this.waiting = 0;
    }

    // `move` puts the visitor at the new place at once; what lies between is shown here
    go(move) {
        const { app } = this, indoors = () => !app.fly && app.rooms.some(g => g.userData.inside(app.pos.x, app.pos.z));
        if (app.inVR) return move();
        this.cancel();
        const from = this.state, closed = indoors();
        move();
        const to = this.state, far = Math.hypot(to.x - from.x, to.z - from.z);
        if (far < 0.5) return;
        if (app.isPhone || still.matches || closed || indoors() || far > FAR) return this.fade(from, to);
        this.set(from, to, clamp(1 + far / 260, 1.2, 2.8), far < 15 ? 0 : clamp(far * 0.25, 24, 90));
    }

    fade(from, to) {
        this.state = from;
        $('veil').classList.add('on');
        this.waiting = setTimeout(() => { this.state = to; this.app.needRecenter = true; this.cancel(); }, FADE);
    }

    set(from, to, time, high, late = 1) {
        const turn = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw));
        this.trip = { from, to: { ...to, yaw: from.yaw + turn }, time, high, late, t: 0 };
        this.state = from;
    }

    // From the circle above the village down to the street, when the visit starts
    land() {
        if (!this.circling) return;
        this.circling = false;
        const { app } = this, { x, y, z } = app.camera.position, to = this.state;
        if (app.inVR || app.rooms.some(g => g.userData.inside(to.x, to.z))) return;
        const e = new THREE.Euler().setFromQuaternion(app.camera.quaternion, 'YXZ');
        this.set({ x, z, feet: y - EYE, yaw: e.y, pitch: e.x }, to, 2.8, 0, 2.6);
    }

    update(dt) {
        const { trip } = this;
        if (!trip) return;
        trip.t = Math.min(1, trip.t + dt / trip.time);
        const { from, to, t, high, late } = trip, k = ease(t), up = 1 - (2 * t - 1) ** 4;        // up first, then across, then down
        this.state = {
            x: lerp(from.x, to.x, k), z: lerp(from.z, to.z, k), feet: lerp(from.feet, to.feet, k ** late) + high * up,
            yaw: lerp(from.yaw, to.yaw, k), pitch: lerp(from.pitch, to.pitch, k) - (high ? 0.25 + high / 200 : 0) * up,
        };
        if (t === 1) { this.state = to; this.trip = null; }
    }

    // Behind the first page the camera goes slowly round the place where the visit starts. True when it set the camera.
    circle(dt, camera) {
        const { app } = this;
        if (!this.circling || app.started) return false;
        this.angle += dt * 0.025;
        const { pos, feet } = app;
        camera.position.set(pos.x + Math.sin(this.angle) * 165, feet + 78, pos.z + Math.cos(this.angle) * 165);
        camera.lookAt(pos.x, feet + 8, pos.z);
        return true;
    }
}
