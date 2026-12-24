// Merges keyboard, mouse, touch, gamepads, VR controllers and walking in place into one movement.
const TAP = 0.25, HOLD = 0.3, MOUSE = 0.0022;
const dz = v => (Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85);
const pressed = (gp, i) => !!(gp.buttons[i] && gp.buttons[i].pressed);

export class Input {
    constructor(canvas, motion) {
        this.canvas = canvas;
        this.motion = motion;
        this.keys = new Set();
        this.lookX = this.lookY = 0;
        this.touches = new Map();
        this.select = { down: false, t0: 0 };
        this.taps = 0;
        this.lastTap = -9;
        this.wheel = 0;
        this.prev = {};
        this.onKey = null;

        addEventListener('keydown', e => {
            if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
            if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault();
            this.keys.add(e.code);
            if (!e.repeat && this.onKey) this.onKey(e.code);
        });
        addEventListener('keyup', e => this.keys.delete(e.code));
        addEventListener('blur', () => this.keys.clear());
        addEventListener('mousemove', e => {
            if (document.pointerLockElement !== canvas) return;
            this.lookX += e.movementX * MOUSE;
            this.lookY += e.movementY * MOUSE;
        });
        canvas.addEventListener('wheel', e => { this.wheel += e.deltaY; e.preventDefault(); }, { passive: false });

        const opt = { passive: false };
        canvas.addEventListener('touchstart', e => {
            e.preventDefault();
            for (const t of e.changedTouches) this.touches.set(t.identifier, { x: t.clientX, y: t.clientY, t0: performance.now() / 1000, moved: false });
        }, opt);
        canvas.addEventListener('touchmove', e => {
            e.preventDefault();
            for (const t of e.changedTouches) {
                const s = this.touches.get(t.identifier);
                if (!s) continue;
                const dx = t.clientX - s.x, dy = t.clientY - s.y;
                if (Math.hypot(dx, dy) > 4) s.moved = true;
                if (!s.moved) continue;
                this.lookX -= dx * 0.005;
                this.lookY -= dy * 0.005;
                s.x = t.clientX;
                s.y = t.clientY;
            }
        }, opt);
        const end = e => {
            for (const t of e.changedTouches) {
                const s = this.touches.get(t.identifier);
                if (s && !s.moved && performance.now() / 1000 - s.t0 < TAP) this.tap();
                this.touches.delete(t.identifier);
            }
        };
        canvas.addEventListener('touchend', end);
        canvas.addEventListener('touchcancel', end);
    }

    tap() {
        const now = performance.now() / 1000;
        this.taps = now - this.lastTap < 0.45 ? 2 : 1;
        this.lastTap = now;
    }

    // XR "select": the Cardboard button, a controller trigger or a pinch
    selectStart() { this.select = { down: true, t0: performance.now() / 1000 }; }
    selectEnd() {
        if (this.select.down && performance.now() / 1000 - this.select.t0 < TAP) this.tap();
        this.select.down = false;
    }

    poll(dt, session) {
        const now = performance.now() / 1000, k = c => (this.keys.has(c) ? 1 : 0);
        const s = {
            f: Math.max(k('KeyW'), k('ArrowUp')) - Math.max(k('KeyS'), k('ArrowDown')),
            s: k('KeyD') - k('KeyA'),
            up: k('Space') - Math.max(k('KeyC'), k('ControlLeft')),
            turn: k('ArrowRight') - k('ArrowLeft'),
            run: Math.max(k('ShiftLeft'), k('ShiftRight')),
            lookX: this.lookX, lookY: this.lookY, wheel: this.wheel, snap: 0, next: false,
        };
        this.lookX = this.lookY = this.wheel = 0;
        for (const t of this.touches.values()) if (!t.moved && now - t.t0 > HOLD) s.f = 1;
        if (this.touches.size > 1) s.f = 1;
        if (this.select.down && now - this.select.t0 > HOLD) s.f = 1;

        let next = false;
        for (const gp of navigator.getGamepads ? navigator.getGamepads() : []) {
            if (!gp || !gp.connected || gp.mapping !== 'standard') continue;
            s.s += dz(gp.axes[0] || 0);
            s.f -= dz(gp.axes[1] || 0);
            s.lookX += dz(gp.axes[2] || 0) * 2.4 * dt;
            s.lookY += dz(gp.axes[3] || 0) * 1.8 * dt;
            if (pressed(gp, 7) || pressed(gp, 10)) s.run = 1;
            if (pressed(gp, 0)) next = true;
        }
        let snap = 0;
        if (session) {
            for (const src of session.inputSources) {
                const gp = src.gamepad;
                if (!gp || gp.axes.length < 2) continue;
                const o = gp.axes.length >= 4 ? 2 : 0;
                if (src.handedness === 'right') snap = gp.axes[o];
                else { s.s += dz(gp.axes[o]); s.f -= dz(gp.axes[o + 1]); }
                if (pressed(gp, 1)) s.run = 1;
                if (pressed(gp, 4)) next = true;
            }
        }
        if (Math.abs(snap) > 0.7 && !this.prev.snap) { s.snap = Math.sign(snap); this.prev.snap = true; }
        if (Math.abs(snap) < 0.3) this.prev.snap = false;
        s.next = (next && !this.prev.next) || this.taps === 2;
        this.prev.next = next;
        if (this.taps === 2) this.taps = 0;

        const amount = this.motion.amount;
        if (amount > 0) {
            s.f = Math.max(s.f, Math.min(1, amount));
            s.run = Math.max(s.run, Math.min(1, Math.max(0, (amount - 1) / 0.6)));
        }
        this.motion.takeJump();
        const l = Math.hypot(s.f, s.s);
        if (l > 1) { s.f /= l; s.s /= l; }
        return s;
    }
}
