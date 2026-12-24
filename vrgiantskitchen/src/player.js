// First-person ant-sized explorer. One unit is about half a centimetre of real kitchen.
import { STEP, HEIGHT } from './physics.js';

export const EYE = 1.6;
const WALK = 5.5;
const RUN = 9;
const ACCEL = 24;
const AIR_ACCEL = 12;
const FRICTION = 26;
const JUMP_V = 12.8;        // about 3.7 units high
const GRAVITY = 22;         // floaty: small things fall gently
const MAX_FALL = 24;
const STEEP = 1.3;          // steeper surfaces are slid down
const COYOTE = 0.14;
const JUMP_BUFFER = 0.18;

export class Player {
    constructor(game) {
        this.game = game;
        this.reset(0, 0, 0);
    }

    reset(x, y, z) {
        this.x = x; this.y = y; this.z = z;
        this.vx = this.vy = this.vz = 0;
        this.onGround = false;
        this.solid = null;
        this.coyote = this.jumpBuf = 0;
        this.eyeY = y + EYE;
        this.safe = { x, y, z };
        this.safeT = 0;
        this.stride = 0;
        this.knockT = 0;
        this.lift = false;
    }

    get speed() { return Math.hypot(this.vx, this.vz); }

    step(dt, inp) {
        const g = this.game;
        const solids = g.world.solids;

        // Ride along with whatever floats under our feet.
        if (this.onGround && this.solid && this.solid.moving) {
            this.x += this.solid.dx;
            this.z += this.solid.dz;
        }

        const fx = inp.fwdX, fz = inp.fwdZ;
        let wx = fx * inp.moveF - fz * inp.moveS;
        let wz = fz * inp.moveF + fx * inp.moveS;
        const wl = Math.hypot(wx, wz);
        if (wl > 1) { wx /= wl; wz /= wl; }
        const sticky = this.onGround && g.world.isSticky(this.x, this.y, this.z);
        const max = (WALK + (RUN - WALK) * inp.runAmt) * (sticky ? 0.35 : 1);
        if (this.knockT > 0) this.knockT -= dt;
        else if (wl > 0.01) {
            let ax = wx * max - this.vx, az = wz * max - this.vz;
            const al = Math.hypot(ax, az), lim = (this.onGround ? ACCEL : AIR_ACCEL) * dt;
            if (al > lim) { ax *= lim / al; az *= lim / al; }
            this.vx += ax;
            this.vz += az;
        } else {
            const sp = this.speed, dec = (this.onGround ? FRICTION : 4) * dt;
            const k = sp > dec ? 1 - dec / sp : 0;
            this.vx *= k;
            this.vz *= k;
        }

        if (inp.jumpP) this.jumpBuf = JUMP_BUFFER;
        if (this.jumpBuf > 0 && (this.onGround || this.coyote > 0)) {
            this.vy = JUMP_V * (sticky ? 0.75 : 1);
            this.onGround = false;
            this.coyote = this.jumpBuf = 0;
            g.sound.play('jump');
        }
        this.jumpBuf -= dt;
        this.coyote -= dt;

        // Warm steam carries you up and lets you down gently.
        const lift = g.world.updraft(this.x, this.y, this.z);
        if (lift > 0) {
            if (!this.lift) g.sound.play('steam');
            this.vy += (lift - this.vy) * Math.min(1, 3 * dt);
            this.onGround = false;
        } else if (!this.onGround) {
            this.vy = Math.max(this.vy - GRAVITY * dt, -MAX_FALL);
        }
        this.lift = lift > 0;

        const ox = this.x, oz = this.z;
        this.x += this.vx * dt;
        this.z += this.vz * dt;
        const mx = this.x, mz = this.z;
        solids.resolve(this, this.y, ox, oz);
        if (dt > 0 && (this.x !== mx || this.z !== mz)) {
            // Lose the part of the speed that went into the wall.
            const nx = this.x - mx, nz = this.z - mz, nl = Math.hypot(nx, nz);
            const into = (this.vx * nx + this.vz * nz) / nl;
            if (into < 0) { this.vx -= into * nx / nl; this.vz -= into * nz / nl; }
        }

        this.vertical(dt, solids);

        if (this.onGround && this.solid && !this.solid.moving && !this.solid.unsafe && !inp.jumpP) {
            this.safeT += dt;
            if (this.safeT > 0.25) this.safe = { x: this.x, y: this.y, z: this.z };
        } else this.safeT = 0;
    }

    vertical(dt, solids) {
        const g = this.game;
        const wasGround = this.onGround;
        const { y: top, solid } = solids.ground(this.x, this.z, this.y + STEP);
        if (this.onGround) {
            if (this.y - top < STEP) { this.y = top; this.solid = solid; this.vy = 0; } else { this.onGround = false; this.coyote = COYOTE; }
        }
        if (!this.onGround) {
            const dy = this.vy * dt;
            if (dy > 0) {
                const roof = solids.ceiling(this.x, this.z, this.y + HEIGHT - 0.05);
                if (this.y + HEIGHT + dy > roof) { this.y = Math.min(this.y, roof - HEIGHT); this.vy = 0; } else this.y += dy;
            } else {
                this.y += dy;
                if (this.y <= top) {
                    const impact = -this.vy;
                    this.y = top;
                    this.solid = solid;
                    if (solid.bounce) {
                        this.vy = solid.bounce;
                        solid.squash = 1;
                        g.sound.play('boing');
                        return;
                    }
                    this.vy = 0;
                    this.onGround = true;
                    if (!wasGround && impact > 5) g.sound.play('land');
                }
            }
        }
        // Too steep to stand on: slide down.
        if (this.onGround && this.solid && this.solid.dome) {
            const sl = this.solid.slope(this.x, this.z);
            if (Math.abs(sl) > STEEP) {
                const dx = this.x - this.solid.x, dz = this.z - this.solid.z;
                const k = Math.sign(sl) * 60 * dt / (Math.hypot(dx, dz) || 1);
                this.vx += dx * k;
                this.vz += dz * k;
            }
        }
    }

    // Smooths small steps so walking over crumbs does not shake the view.
    updateEye(dt) {
        const want = this.y + EYE;
        const d = want - this.eyeY;
        this.eyeY = this.onGround && Math.abs(d) < 2 ? this.eyeY + d * (1 - Math.exp(-14 * dt)) : want;
        if (this.onGround && this.speed > 1) {
            this.stride += this.speed * dt;
            if (this.stride > 2.6) { this.stride = 0; this.game.sound.play('step'); }
        }
    }
}
