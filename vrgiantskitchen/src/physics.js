// Collision for a table full of round food.
// Every solid is a slab described by two height functions, top(x, z) and bot(x, z), over a
// footprint. That is enough for bowls, plates, mugs, ramps and tunnels, and the player can
// walk under anything whose underside is high enough.

export const STEP = 0.5;        // ledges this low are simply walked over
export const FEET = 0.35;       // player radius
export const HEIGHT = 1.8;
const SCAN = 0.1;               // radial resolution when looking for walls

// Round solid around a vertical axis. top/bot are functions of the distance to the axis.
export class Round {
    constructor(x, z, R, top, bot = () => 0, opts = {}) {
        this.x = x; this.z = z; this.R = R;
        this.y = 0; // vertical offset, animated by floating things
        this.topR = typeof top === 'function' ? top : () => top;
        this.botR = typeof bot === 'function' ? bot : () => bot;
        Object.assign(this, opts);
    }

    dist(x, z) { return Math.hypot(x - this.x, z - this.z); }
    near(x, z, r) { return this.dist(x, z) < this.R + r; }

    topAt(x, z, r) {
        const d = this.dist(x, z);
        return d < this.R + r ? this.y + this.topR(Math.min(d, this.R)) : -Infinity;
    }

    botAt(x, z) {
        const d = this.dist(x, z);
        return d < this.R ? this.y + this.botR(d) : Infinity;
    }

    // Steepness of the surface, + = falls away from the axis.
    slope(x, z) {
        const d = Math.min(this.dist(x, z), this.R);
        const a = Math.max(0, d - 0.1), b = Math.min(this.R, d + 0.1);
        return (this.topR(a) - this.topR(b)) / (b - a || 1);
    }

    wall(r, y) {
        return r >= 0 && r <= this.R && this.y + this.topR(r) > y + STEP && this.y + this.botR(r) < y + HEIGHT;
    }

    // Moves p out of the wall. Returns false when there is no sensible way out.
    push(p, y) {
        const d = this.dist(p.x, p.z);
        if (d >= this.R + FEET) return true;
        const i0 = Math.max(0, Math.floor((d - FEET) / SCAN)), i1 = Math.ceil((d + FEET) / SCAN);
        let hit = -1;
        for (let i = i0; i <= i1; i++) {
            const r = i * SCAN;
            if (Math.abs(r - d) <= FEET && this.wall(r, y) && (hit < 0 || Math.abs(r - d) < Math.abs(hit * SCAN - d))) hit = i;
        }
        if (hit < 0) return true;
        let lo = hit, hi = hit;
        const reach = Math.ceil(1.2 / SCAN);
        while (hi - hit < reach && this.wall((hi + 1) * SCAN, y)) hi++;
        while (hit - lo < reach && lo > 0 && this.wall((lo - 1) * SCAN, y)) lo--;
        const out = hi * SCAN + FEET - d;
        const inw = lo > 0 ? d - (lo * SCAN - FEET) : Infinity;
        const by = out <= inw ? out : -inw;
        if (Math.abs(by) > 0.8) return false;
        const k = d > 1e-4 ? (d + by) / d : 0;
        p.x = this.x + (p.x - this.x) * k;
        p.z = this.z + (p.z - this.z) * k;
        return true;
    }
}

// Box turned by `yaw`, whose top may slope along its local x axis from y0 to y1.
export class Slab {
    constructor(x, z, hx, hz, y0, y1, { yaw = 0, thick = Infinity, ...opts } = {}) {
        this.x = x; this.z = z; this.hx = hx; this.hz = hz;
        this.y0 = y0; this.y1 = y1; this.thick = thick;
        this.c = Math.cos(yaw); this.s = Math.sin(yaw);
        this.y = 0;
        Object.assign(this, opts);
    }

    local(x, z) {
        const dx = x - this.x, dz = z - this.z;
        this.u = dx * this.c - dz * this.s;
        this.v = dx * this.s + dz * this.c;
    }

    near(x, z, r) {
        this.local(x, z);
        return Math.abs(this.u) < this.hx + r && Math.abs(this.v) < this.hz + r;
    }

    height(u) {
        const t = Math.min(1, Math.max(0, (u / this.hx + 1) / 2));
        return this.y + this.y0 + (this.y1 - this.y0) * t;
    }

    topAt(x, z, r) { return this.near(x, z, r) ? this.height(this.u) : -Infinity; }
    botAt(x, z) { return this.near(x, z, 0) ? this.height(this.u) - this.thick : Infinity; }

    push(p, y) {
        if (!this.near(p.x, p.z, FEET)) return true;
        const h = this.height(this.u);
        if (h <= y + STEP || h - this.thick >= y + HEIGHT) return true;
        const pu = this.hx + FEET - Math.abs(this.u), pv = this.hz + FEET - Math.abs(this.v);
        if (Math.min(pu, pv) > 0.8) return false;
        let u = this.u, v = this.v;
        if (pu < pv) u += Math.sign(u) * pu; else v += Math.sign(v) * pv;
        p.x = this.x + u * this.c + v * this.s;
        p.z = this.z - u * this.s + v * this.c;
        return true;
    }
}

export class Solids {
    constructor() { this.list = []; }

    add(s) { this.list.push(s); return s; }

    // Highest surface at or below `maxY`, and the solid it belongs to.
    ground(x, z, maxY, r = FEET * 0.6) {
        let y = -Infinity, solid = null;
        for (const s of this.list) {
            const t = s.topAt(x, z, r);
            if (t <= maxY && t > y) { y = t; solid = s; }
        }
        return { y, solid };
    }

    // Lowest underside above `minY`.
    ceiling(x, z, minY) {
        let y = Infinity;
        for (const s of this.list) {
            const b = s.botAt(x, z);
            if (b >= minY && b < y) y = b;
        }
        return y;
    }

    // Walls: push the point out of everything, or undo the move if it is wedged.
    resolve(p, y, oldX, oldZ) {
        for (let pass = 0; pass < 3; pass++) {
            const x = p.x, z = p.z;
            for (const s of this.list) {
                if (!s.push(p, y)) { p.x = oldX; p.z = oldZ; return; }
            }
            if (p.x === x && p.z === z) return;
        }
        p.x = oldX;
        p.z = oldZ;
    }
}
