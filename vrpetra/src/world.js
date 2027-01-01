// The map data: terrain heights, streets, ground types and collision lines.
// World axes: x = east, y = up, z = south, in metres from the Juniper Serra monument.

import { json, marked } from './files.js';
import { Site } from './site.js';
import { NO_FENCE, YARD_FENCES } from './finish.js';

// height of the kerbs above the roadway
export const KERB = 0.12;

// Streets paved with setts from wall to wall, without a raised pavement (tools/setts.py): direction and outline of each piece,
// and the pieces near each place
let SETTS = [], near = new Map();
const CELL = 8;
// The bed of the old railway: a point in its middle and its direction. Places on it are metres along it and to its north side.
const BED = [325.27, -137.43], ALONG = [0.56835, 0.82278];
export const onBed = (s, d) => [BED[0] + ALONG[0] * s + ALONG[1] * d, BED[1] + ALONG[1] * s - ALONG[0] * d];
export const fromBed = (x, z) => [(x - BED[0]) * ALONG[0] + (z - BED[1]) * ALONG[1], (x - BED[0]) * ALONG[1] - (z - BED[1]) * ALONG[0]];

// The path on it from the station to the end of the village, and half its width
const RAILS = [[14, 0, 252, 0.1, 2], [252, 0.1, 318, -0.1, 1.5], [318, -0.1, 326, -0.3, 1.5], [326, -2, 342, -1.9, 1]].map(([s, d, t, e, w]) => [...onBed(s, d), ...onBed(t, e), w]);
// There, and beside the plane trees of the station square, the pavement is level with the ground
const LEVEL = [[347.2, -66.2, 325.6, -122.6, 5.2], [...onBed(0, 0), ...onBed(40, 0), 3.8], ...RAILS];
// Between the walls beside the bed nothing is raised
const sunk = (x, z) => { const [s, d] = fromBed(x, z); return s > 124 && s < 347 && d < 6 && d > (s < 224.4 ? -5.2 : -4.95 + (s - 224.4) * 0.0165); };
function paveSetts(list) {
    SETTS = list.map(([turn, ...p]) => ({ turn: turn / 1000, p: toPoints(p) }));
    near = new Map();
    for (const { p } of SETTS) {
        const xs = p.map(q => q[0]), zs = p.map(q => q[1]);
        for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++) {
            for (let j = Math.floor(Math.min(...zs) / CELL); j <= Math.floor(Math.max(...zs) / CELL); j++) {
                const k = i * 10007 + j;
                if (!near.has(k)) near.set(k, []);
                near.get(k).push(p);
            }
        }
    }
    return SETTS;
}
const inside = (p, x, z) => p.reduce((odd, [a, b], i) => { const [c, d] = p[(i + 1) % p.length]; return (b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a ? !odd : odd; }, false);
export const setts = (x, z) => (near.get(Math.floor(x / CELL) * 10007 + Math.floor(z / CELL)) || []).some(p => inside(p, x, z)) || on(LEVEL, x, z) || sunk(x, z);
export const rails = (x, z) => on(RAILS, x, z);
const on = (list, x, z) => list.some(([a, b, c, d, w]) => {
    const l = Math.hypot(c - a, d - b), u = ((x - a) * (c - a) + (z - b) * (d - b)) / l, v = ((x - a) * (d - b) - (z - b) * (c - a)) / l;
    return u > 0 && u < l && Math.abs(v) < w;
});

function pixels(img) {
    const c = document.createElement('canvas');
    c.width = img.width >> 1;
    c.height = img.height >> 1;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, c.width, c.height);
    return g.getImageData(0, 0, c.width, c.height).data;
}

// Middle and radius of an outline that is a circle, such as the towers of the windmills
function circle(p) {
    if (p.length < 16) return null;
    const x = p.reduce((s, q) => s + q[0], 0) / p.length, z = p.reduce((s, q) => s + q[1], 0) / p.length, d = p.map(q => Math.hypot(q[0] - x, q[1] - z));
    const r = d.reduce((s, q) => s + q, 0) / p.length;
    return r < 3.5 && Math.max(...d) - Math.min(...d) < 0.2 * r ? { x, z, r } : null;
}

export class World {
    static async load() {
        const image = src => new Promise((ok, fail) => {
            const i = new Image();
            i.onload = () => ok(i);
            i.onerror = () => fail(new Error(src + ' could not be loaded'));
            i.src = marked(src);
        });
        const [hill, data, overrides, fronts, facades, img, kerb, aerial] = await Promise.all([
            json('./data/bonany.json'),
            json('./data/petra.json'),
            json('./data/overrides.json').catch(() => ({})),
            json('./data/fronts.json').catch(() => []),
            json('./data/facades.json').catch(() => ({ houses: {}, fronts: [], doubtful: [] })),
            image('./data/ground.webp'), image('./data/kerb.webp'), image('./data/aerial.jpg'),
        ]);
        const world = new World(data, overrides, fronts, img);
        world.site = new Site(hill);
        world.facades = facades;
        world.kerbImage = kerb;
        world.kerb = pixels(kerb);
        world.aerialImage = aerial;
        return world;
    }

    constructor(data, overrides, fronts, img) {
        this.fronts = fronts;
        this.data = data;
        this.overrides = overrides;
        // the edges of the village: metres east and north of the monument, and its size
        [this.west, this.south, this.east, this.north] = data.limits;
        this.wide = this.east - this.west;
        this.deep = this.north - this.south;
        this.plan = { cx: (this.west + this.east) / 2, cz: -(this.south + this.north) / 2, half: Math.max(this.wide, this.deep) / 2 };          // the square of the map
        this.cell = data.cell;
        this.columns = Math.round(this.wide / data.cell) + 1;
        this.rows = Math.round(this.deep / data.cell) + 1;
        this.h = Float32Array.from(data.height, v => v / 100);
        // the bed of the old railway with its ramps and walls has rows of its own: metres along it, places across it, heights
        this.bed = (data.bed || []).map(([s, ...v]) => ({ s: s / 100, d: v.slice(0, v.length / 2).map(q => q / 100), y: v.slice(v.length / 2).map(q => q / 100) }));
        this.groundImage = img;

        this.mask = pixels(img);
        this.dots = [img.width >> 1, img.height >> 1];

        this.setts = paveSetts(data.setts || []);
        this.settLines = (data.settLines || []).map(([kind, turn, x, n, ...p]) => ({ kind, turn: turn / 1000, from: [x / 100, -n / 100], p: toPoints(p) }));
        this.streets = data.streets.map(s => ({ pts: toPoints(s.p), name: s.n || '', kind: s.k }));
        this.grid = new Map();
        this.decks = [];               // heights feet can stand on: (x, z) => y, or -Infinity where there is nothing
        this.zones = [];               // places with a name of their own: { name, inside(x, z) }
        this.rooms = [];               // floors inside buildings: (x, z) => y, or -Infinity outside them
        this.cuts = [];                // four corners of every place where the terrain is left out, under such a floor
        this.cutouts = new Map();      // 'house/part/wall' of the walls with an open door in them: (facade, low) => its openings
        this.rims = new Map();         // how the top of a wall ends: b beams, c a cornice, r a balustrade, p a parapet, '' plain eaves
        this.bare = new Set();         // those that get no eaves, cables or pipes of their own
        this.exact = new Set();        // the same, where that module also puts the small things on the wall
        this.piped = new Set();        // those whose module also puts on the rain pipes
        this.handmade = new Set();     // 'house/part/wall' of the walls that a module of their own finishes, from a photo
        const kept = w => !toPoints(w.slice(0, 2)).some(p => NO_FENCE.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3));
        if (data.wallHeights) data.wallHeights = data.wallHeights.filter((_, i) => kept(data.walls[i]));
        for (const k of ['fences', 'walls', 'gates']) data[k] = data[k].filter(kept);
        if (data.buildings.some(b => b.k === 'offices') && !data.fences.includes(YARD_FENCES[0])) data.fences.push(...YARD_FENCES);
        for (const w of [...data.walls, ...data.fences, ...data.gates, ...(data.hedges || [])]) {
            const p = toPoints(w);
            for (let i = 0; i + 1 < p.length; i++) this.addLine(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]);
        }
        for (const b of data.buildings) {
            if (b.k) b.p = b.v[0].p;                // one outline for the buildings that are modelled by hand
            for (const v of b.v) { v.pts = toPoints(v.p); v.round = v.t !== undefined && circle(v.pts); }
            if (b.k === 'church' || b.k === 'convent' || b.k === 'offices' || b.k === 'station' || b.k === 'museum' || b.k === 'oven' || b.k === 'hotel' || b.k === 'stop' || b.k === 'club') continue;         // these add their own outline
            for (const { pts: p, e } of b.v) for (let i = 0; i < p.length; i++) {
                if (e[i] === 'x' || e[i] === 'p') continue;      // against another part of the house or a neighbour
                const q = p[(i + 1) % p.length];
                this.addLine(p[i][0], p[i][1], q[0], q[1]);
            }
        }
    }

    // Terrain height; the same triangles as the ground mesh, so feet and walls meet it exactly.
    height(x, z) {
        if (this.site?.covers(x, z)) return this.site.height(x, z);
        const y = this.bedHeight(x, z);
        if (y !== null) return y;
        const n = this.columns;
        const fx = Math.min(Math.max((x - this.west) / this.cell, 0), n - 1.001);
        const fy = Math.min(Math.max((-z - this.south) / this.cell, 0), this.rows - 1.001);
        const i = Math.floor(fx), j = Math.floor(fy);
        const u = fx - i, v = fy - j;
        const a = this.h[j * n + i], b = this.h[j * n + i + 1], c = this.h[(j + 1) * n + i], d = this.h[(j + 1) * n + i + 1];
        return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
    }

    // The rows of the bed around a place: [row, part of the way to the next], or null beside it
    bedRow(s, d) {
        const R = this.bed;
        if (!R.length || !(s >= R[0].s && s <= R[R.length - 1].s)) return null;
        let a = 0, b = R.length - 1;
        while (b - a > 1) { const m = (a + b) >> 1; if (R[m].s <= s) a = m; else b = m; }
        const t = (s - R[a].s) / (R[b].s - R[a].s), n = R[a].d.length - 1, at = k => R[a].d[k] + (R[b].d[k] - R[a].d[k]) * t;
        return d >= at(0) && d <= at(n) ? [a, t] : null;
    }

    bedHeight(x, z) {
        if (x < 395 || x > 540 || z < -30 || z > 170 || !this.bed.length) return null;
        const [s, d] = fromBed(x, z), row = this.bedRow(s, d);
        if (!row) return null;
        const [a, t] = row, A = this.bed[a], B = this.bed[a + 1], mix = (l, m, k) => l[k] + (m[k] - l[k]) * t;
        let k = 0;
        while (k < A.d.length - 2 && mix(A.d, B.d, k + 1) < d) k++;
        const p = mix(A.d, B.d, k), q = mix(A.d, B.d, k + 1), f = q > p ? (d - p) / (q - p) : 0;
        return mix(A.y, B.y, k) * (1 - f) + mix(A.y, B.y, k + 1) * f;
    }

    // Where feet stand: the terrain, a pavement raised above it, or a deck such as a platform of the station.
    // `y` tells the storeys of a building apart: where the feet are now.
    floor(x, z, y = -Infinity) {
        for (const room of this.rooms) { const f = room(x, z, y); if (f > -Infinity) return f; }
        return this.decks.reduce((h, deck) => Math.max(h, deck(x, z)), this.pavement(x, z));
    }

    pavement(x, z) {
        const g = this.ground(x, z);
        if (g.street < -0.3 || g.paved > 0 || setts(x, z)) return this.height(x, z);
        const [i, j, w] = this.dot(x, z);
        const d = (this.kerb[(j * w + i) * 4] ?? 0) / 255 * 8 - 4;
        return this.height(x, z) + KERB * Math.min(1, Math.max(0, d * 2 + 0.5));
    }

    // Column and row of a place in the pictures of the ground, and their size
    dot(x, z) {
        const [w, h] = this.dots;
        return [Math.floor((x - this.west) / this.wide * w), Math.floor((z + this.north) / this.deep * h), w, h];
    }

    // Inside the edges of the village, `edge` metres away from them
    within(x, z, edge = 0) { return x > this.west + edge && x < this.east - edge && z > edge - this.north && z < -this.south - edge; }

    // Signed distances (metres, positive inside, clamped to +-4) to street, paving and houses.
    ground(x, z) {
        const [i, j, w, h] = this.dot(x, z);
        if (i < 0 || j < 0 || i >= w || j >= h) return { street: -4, paved: -4, built: -4 };
        const k = (j * w + i) * 4, m = this.mask;
        return { street: m[k] / 255 * 8 - 4, paved: m[k + 1] / 255 * 8 - 4, built: m[k + 2] / 255 * 8 - 4 };
    }

    // `lo` and `hi` limit it to feet between these heights, for walls on one storey only
    addLine(x0, z0, x1, z1, lo = -Infinity, hi = Infinity) {
        const line = [x0, z0, x1, z1, lo, hi];
        const S = 8, R = 0.6;
        for (let i = Math.floor((Math.min(x0, x1) - R) / S); i <= Math.floor((Math.max(x0, x1) + R) / S); i++) {
            for (let j = Math.floor((Math.min(z0, z1) - R) / S); j <= Math.floor((Math.max(z0, z1) + R) / S); j++) {
                const k = i * 10007 + j;
                if (!this.grid.has(k)) this.grid.set(k, []);
                this.grid.get(k).push(line);
            }
        }
    }

    // Opens the wall from p to q between a and b metres along it
    openLine(p, q, a, b) {
        const same = l => Math.abs(l[0] - p[0]) + Math.abs(l[1] - p[1]) + Math.abs(l[2] - q[0]) + Math.abs(l[3] - q[1]) < 0.01, l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        for (const [k, list] of this.grid) this.grid.set(k, list.filter(w => !same(w)));
        const at = s => [p[0] + (q[0] - p[0]) * s / l, p[1] + (q[1] - p[1]) * s / l];
        this.addLine(...p, ...at(a));
        this.addLine(...at(b), ...q);
    }

    addCircle(x, z, r) {
        for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4, b = a + Math.PI / 4;
            this.addLine(x + Math.cos(a) * r, z + Math.sin(a) * r, x + Math.cos(b) * r, z + Math.sin(b) * r);
        }
    }

    // Push a circle out of the walls around it.
    collide(p, r, y) {
        const near = this.grid.get(Math.floor(p.x / 8) * 10007 + Math.floor(p.z / 8));
        if (!near) return;
        for (let pass = 0; pass < 3; pass++) {
            let hit = false;
            for (const [x0, z0, x1, z1, lo, hi] of near) {
                if (y < lo || y > hi) continue;
                const dx = x1 - x0, dz = z1 - z0;
                const t = Math.min(1, Math.max(0, ((p.x - x0) * dx + (p.z - z0) * dz) / (dx * dx + dz * dz || 1)));
                const ex = p.x - x0 - dx * t, ez = p.z - z0 - dz * t;
                const d = Math.hypot(ex, ez);
                if (d >= r) continue;
                hit = true;
                if (d > 1e-4) { p.x += ex / d * (r - d); p.z += ez / d * (r - d); }
            }
            if (!hit) break;
        }
    }

    streetAt(x, z) {
        if (this.site.covers(x, z)) return this.site.name;
        let best = 9, name = '';
        for (const s of this.streets) {
            if (!s.name) continue;
            for (let i = 0; i + 1 < s.pts.length; i++) {
                const [x0, z0] = s.pts[i], dx = s.pts[i + 1][0] - x0, dz = s.pts[i + 1][1] - z0;
                const t = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1)));
                const d = Math.hypot(x - x0 - dx * t, z - z0 - dz * t);
                if (d < best) { best = d; name = s.name; }
            }
        }
        for (const p of PLAZAS) if (Math.hypot(x - p.x, z - p.z) < p.r) name = p.name;
        return this.zones.find(q => q.inside(x, z))?.name || name;
    }

    // Keeps a point on the ground that one can reach: the village, or the hill of Bonany
    keep(p, edge = 0) {
        const s = this.site, near = Math.hypot(p.x - s.x, p.z - s.z) < 1200, H = s.near - 5;
        const [a, b, c, d] = near ? [s.x - H, s.x + H, s.z - H, s.z + H] : [this.west + edge, this.east - edge, edge - this.north, -this.south - edge];
        p.x = Math.min(b, Math.max(a, p.x));
        p.z = Math.min(d, Math.max(c, p.z));
    }

    // Nearest free spot on a street or square, used after jumping to a place on the map.
    freeSpot(x, z) {
        for (let r = 0; r < 40; r += 1) {
            for (let a = 0; a < 12; a++) {
                const px = x + Math.cos(a * Math.PI / 6) * r, pz = z + Math.sin(a * Math.PI / 6) * r;
                const g = this.ground(px, pz);
                if (g.built < -0.8 && (r > 25 || g.street > 0.6 || g.paved > 0.6)) return [px, pz];
            }
        }
        return [x, z];
    }
}

const PLAZAS = [
    { name: 'Plaça de Fra Juníper Serra', x: 1, z: 0, r: 19 },
    { name: 'Plaça de Ramon Llull', x: 42, z: 21, r: 18.5 },
];

// Places to jump to. `look` is the point to face on arrival.
export const PLACES = [
    { name: 'Plaça de Fra Juníper Serra', x: -7.5, z: 15, look: [0, 0] },
    { name: 'Plaça de Ramon Llull', x: 58, z: 28, look: [34, 18] },
    { name: 'Església de Sant Pere', x: -157, z: -97, look: [-128, -78] },
    { name: 'Plaça de sa Rectoria', x: -133, z: -52, look: [-96, -84] },
    { name: 'Carrer Major', x: -93.5, z: -38, look: [-52, 118] },
    { name: 'Carrer Ample', x: 24, z: -149, look: [110, -178] },
    { name: 'Convent de Sant Bernadí', x: -72, z: 312, look: [-52, 308] },
    { name: 'Inside Sant Pere', x: -125.7, z: -79.3, look: [-92, -90], inside: true },
    { name: 'Inside the convent', x: -26.7, z: 305.5, look: [-57, 315.3], inside: true },
    { name: 'Casa natal de Fra Juníper Serra', x: -118.2, z: 348.0, look: [-124.5, 346.6], inside: true },
    { name: 'Museu Juníper Serra', x: -143.4, z: 330.6, look: [-143.5, 345], inside: true },
    { name: 'Teatre de Petra', x: 256.1, z: -29.1, look: [258.2, -22.6], inside: true },
    { name: 'Ermita de Bonany', x: -2100.5, z: 2171.2, look: [-2131.8, 2197.1], inside: true },
    { name: 'Inside Bonany', x: -2136.3, z: 2200.8, look: [-2150, 2212.1], inside: true },
    { name: 'Bar Stop', x: 321.5, z: -133.5, look: [331, -145.5] },
];

export function toPoints(flat) {
    const p = [];
    for (let i = 0; i < flat.length; i += 2) p.push([flat[i] / 100, -flat[i + 1] / 100]);
    return p;
}

// Small repeatable random numbers, so the village looks the same on every visit.
export function rng(seed) {
    let s = 2166136261;
    for (const ch of String(seed)) s = Math.imul(s ^ ch.charCodeAt(0), 16777619);
    return () => {
        s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 | 0;
        const t = Math.imul(s ^ (s >>> 13), 3266489909);
        return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
    };
}
