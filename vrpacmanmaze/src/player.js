// The diver: you are the camera. Moves through the corridors with a little steering help,
// because walking in place there is no way to sidestep around a corner.

export const EYE = 1.6;
const WALK = 2.9;
const RUN = 4.6;
const ACCEL = 9;

export class Player {
    constructor(game) {
        this.game = game;
        this.r = 0.45;
        this.reset(0, 0);
    }

    reset(x, z) {
        this.x = x;
        this.z = z;
        this.vx = this.vz = 0;
        this.inv = 0;       // seconds of safety left after being hurt
        this.stride = 0;
    }

    step(dt, inp, fwd) {
        const { reef } = this.game;
        const mz = reef.maze;
        let wx = fwd.x * inp.moveF - fwd.z * inp.moveS;
        let wz = fwd.z * inp.moveF + fwd.x * inp.moveS;
        const wl = Math.hypot(wx, wz);
        if (wl > 1) { wx /= wl; wz /= wl; }
        const max = WALK + (RUN - WALK) * inp.run;
        const k = 1 - Math.exp(-ACCEL * dt);
        this.vx += (wx * max - this.vx) * k;
        this.vz += (wz * max - this.vz) * k;

        const cx = mz.cellX(this.x), cz = mz.cellZ(this.z);
        const ox = mz.worldX(cx) - this.x, oz = mz.worldZ(cz) - this.z;
        const open = (x, z) => reef.walkable(x, z);
        let dx = this.vx * dt, dz = this.vz * dt;

        // Steering help: drift to the middle of a corridor while walking along it.
        const pull = Math.min(1, Math.hypot(this.vx, this.vz) / WALK) * 2.2 * dt;
        if (Math.abs(this.vx) > Math.abs(this.vz)) {
            const s = Math.sign(this.vx);
            const side = !open(cx, cz - 1) && !open(cx, cz + 1);
            if (side || (open(cx + s, cz) && !open(cx + s, cz + Math.sign(-oz)))) dz += oz * pull;
        } else if (this.vz !== 0) {
            const s = Math.sign(this.vz);
            const side = !open(cx - 1, cz) && !open(cx + 1, cz);
            if (side || (open(cx, cz + s) && !open(cx + Math.sign(-ox), cz + s))) dx += ox * pull;
        }

        // Slide along the walls, one axis at a time.
        const r = this.r, fits = (x, z) => {
            for (const ax of [-r, r]) for (const az of [-r, r]) if (!open(mz.cellX(x + ax), mz.cellZ(z + az))) return false;
            return true;
        };
        const x0 = this.x, z0 = this.z;
        if (fits(this.x + dx, this.z)) this.x += dx; else this.vx = 0;
        if (fits(this.x, this.z + dz)) this.z += dz; else this.vz = 0;

        const moved = Math.hypot(this.x - x0, this.z - z0);
        this.speed = moved / dt;
        this.stride += moved;
        if (this.stride > 1.15) { this.stride = 0; this.game.sound.play('step'); }
        if (this.inv > 0) this.inv -= dt;
    }
}

