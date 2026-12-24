// Maze grid: parsing the text maps, path finding, line of sight and the generator
// used for the endless dives. No three.js in here, so it also runs in plain Node.
//
// Map legend
//   #  reef (wall)          .  corridor with a pearl     (space)  empty corridor
//   S  diving bell (start)  O  sun pearl in a giant clam  D  creature den
//   W  whirlpool (a pair)   G  tide gate                  V  steam vent

export const TILE = 2.6;
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export class Maze {
    constructor(rows) {
        this.rows = rows;
        this.h = rows.length;
        this.w = rows[0].length;
        this.grid = new Uint8Array(this.w * this.h); // 1 = open
        this.pearls = [];
        this.suns = [];
        this.dens = [];
        this.whirlpools = [];
        this.gates = [];
        this.vents = [];
        this.openCells = [];
        for (let z = 0; z < this.h; z++) {
            for (let x = 0; x < this.w; x++) {
                const ch = rows[z][x];
                if (ch === '#') continue;
                const c = { x, z, i: z * this.w + x };
                this.grid[c.i] = 1;
                this.openCells.push(c);
                if (ch === '.') this.pearls.push(c);
                else if (ch === 'O') this.suns.push(c);
                else if (ch === 'D') this.dens.push(c);
                else if (ch === 'W') this.whirlpools.push(c);
                else if (ch === 'G') this.gates.push(c);
                else if (ch === 'V') this.vents.push(c);
                else if (ch === 'S') this.start = c;
            }
        }
        this._queue = new Int32Array(this.w * this.h);
    }

    open(x, z) { return x >= 0 && z >= 0 && x < this.w && z < this.h && this.grid[z * this.w + x] === 1; }
    index(x, z) { return z * this.w + x; }
    worldX(cx) { return (cx - (this.w - 1) / 2) * TILE; }
    worldZ(cz) { return (cz - (this.h - 1) / 2) * TILE; }
    cellX(x) { return Math.round(x / TILE + (this.w - 1) / 2); }
    cellZ(z) { return Math.round(z / TILE + (this.h - 1) / 2); }

    // Walking distance (in cells) from every open cell to (x, z); -1 = unreachable.
    field(x, z, out = new Int16Array(this.w * this.h)) {
        out.fill(-1);
        if (!this.open(x, z)) return out;
        const q = this._queue, w = this.w;
        let a = 0, b = 0;
        q[b++] = z * w + x;
        out[z * w + x] = 0;
        while (a < b) {
            const i = q[a++];
            const cx = i % w, cz = (i / w) | 0;
            for (const [dx, dz] of DIRS) {
                if (!this.open(cx + dx, cz + dz)) continue;
                const j = (cz + dz) * w + cx + dx;
                if (out[j] >= 0) continue;
                out[j] = out[i] + 1;
                q[b++] = j;
            }
        }
        return out;
    }

    // Direction index of a straight, open corridor from one cell to another, or -1.
    straight(ax, az, bx, bz, max = 99) {
        if ((ax !== bx) === (az !== bz)) return -1;
        const dx = Math.sign(bx - ax), dz = Math.sign(bz - az);
        const n = Math.abs(bx - ax) + Math.abs(bz - az);
        if (n > max) return -1;
        for (let k = 1; k <= n; k++) if (!this.open(ax + dx * k, az + dz * k)) return -1;
        return DIRS.findIndex(d => d[0] === dx && d[1] === dz);
    }

    // Can a point in the world be seen from another one (both in metres)?
    visible(x0, z0, x1, z1) {
        const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.4);
        for (let k = 1; k < n; k++) {
            const t = k / n;
            if (!this.open(this.cellX(x0 + (x1 - x0) * t), this.cellZ(z0 + (z1 - z0) * t))) return false;
        }
        return true;
    }
}

// Makes a maze without dead ends (being cornered with no way out is no fun), with a
// small plaza in the middle for the diving bell. Width and height must be odd.
export function generateMaze(w, h, seed, { loops = 6, whirlpools = false, gates = 0, vents = 0 } = {}) {
    const rng = makeRng(seed);
    const pick = a => a[Math.floor(rng() * a.length)];
    const g = Array.from({ length: h }, () => Array(w).fill('#'));
    const inside = (x, z) => x > 0 && z > 0 && x < w - 1 && z < h - 1;
    const links = (x, z, wantOpen) => DIRS.filter(([dx, dz]) =>
        inside(x + dx * 2, z + dz * 2) && (g[z + dz][x + dx] !== '#') === wantOpen);

    // Depth-first carving, biased to go straight so there are some long corridors.
    const stack = [[1, 1, null]];
    g[1][1] = '.';
    while (stack.length) {
        const [x, z, last] = stack[stack.length - 1];
        const free = DIRS.filter(([dx, dz]) => inside(x + dx * 2, z + dz * 2) && g[z + dz * 2][x + dx * 2] === '#');
        if (!free.length) { stack.pop(); continue; }
        const d = last && free.includes(last) && rng() < 0.45 ? last : pick(free);
        g[z + d[1]][x + d[0]] = '.';
        g[z + d[1] * 2][x + d[0] * 2] = '.';
        stack.push([x + d[0] * 2, z + d[1] * 2, d]);
    }
    // Open up every dead end, then a few more walls.
    for (let z = 1; z < h; z += 2) {
        for (let x = 1; x < w; x += 2) {
            if (links(x, z, true).length > 1) continue;
            const d = pick(links(x, z, false));
            if (d) g[z + d[1]][x + d[0]] = '.';
        }
    }
    for (let i = 0; i < loops; i++) {
        const x = 1 + 2 * Math.floor(rng() * (w - 1) / 2), z = 1 + 2 * Math.floor(rng() * (h - 1) / 2);
        const c = links(x, z, false);
        if (c.length) { const d = pick(c); g[z + d[1]][x + d[0]] = '.'; }
    }
    // Plaza around the middle node.
    const mx = 1 + 2 * Math.floor((w - 1) / 4), mz = 1 + 2 * Math.floor((h - 1) / 4);
    for (let z = mz - 1; z <= mz + 1; z++) for (let x = mx - 1; x <= mx + 1; x++) g[z][x] = ' ';
    g[mz][mx] = 'S';

    const maze = new Maze(g.map(r => r.join('')));
    const dist = maze.field(mx, mz);
    const cells = maze.pearls.slice().sort((a, b) => dist[b.i] - dist[a.i]);
    const far = (c, list, d) => list.every(o => Math.abs(o.x - c.x) + Math.abs(o.z - c.z) >= d);
    const placed = [{ x: mx, z: mz }];
    const put = (ch, c) => { g[c.z][c.x] = ch; placed.push(c); };
    const corner = (x, z) => cells.filter(c => far(c, placed, 3))
        .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    put('O', corner(2, 1));
    put('O', corner(w - 2, 2));
    put('O', corner(1, h - 3));
    put('O', corner(w - 3, h - 2));
    for (let i = 0; i < 2; i++) { const c = cells.find(c => far(c, placed, 5)) || cells.find(c => far(c, placed, 3)); if (c) put('D', c); }
    if (whirlpools) {
        put('W', corner(0, h / 2));
        put('W', corner(w - 1, h / 2));
    }
    // Gates and vents go in plain corridors, never at a junction.
    const plain = () => cells.filter(c => (c.x % 2 === 0) !== (c.z % 2 === 0) && dist[c.i] > 3 && far(c, placed, 3));
    for (let i = 0; i < gates; i++) { const c = plain(); if (c.length) put('G', pick(c)); }
    for (let i = 0; i < vents; i++) { const c = plain(); if (c.length) put('V', pick(c)); }
    return g.map(r => r.join(''));
}
