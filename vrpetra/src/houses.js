// Builds the houses from their real outlines. Number of floors, colours and doors are chosen by
// rules (seeded by the house id) unless data/facades.json (read from photos of each house), data/overrides.json
// or the editor says otherwise.
import * as THREE from 'three';
import { mill } from './mills.js';
import { Mesher, rgb } from './build.js';
import { rng, toPoints } from './world.js';
import { AVERAGE, tileRect } from './textures.js';
import { Facade, PAINT, opening } from './openings.js';
import { FacadePlans } from './plans.js';
import { BANDS } from './finish.js';

// Usual colours of each kind of wall in the photos of the village
export const WALLS = {
    'Sandstone': { mat: 'stone', color: '#d8be9e' },
    'Golden stone': { mat: 'stone', color: '#dcbd92' },
    'Old brown stone': { mat: 'stone', color: '#c2a98c' },
    'Rubble stone': { mat: 'rubble', color: '#d9bea1' },
    'Cream plaster': { mat: 'plaster', color: '#eedfca' },
    'White plaster': { mat: 'plaster', color: '#eee8de' },
    'Yellow plaster': { mat: 'plaster', color: '#e2c8a0' },
    'Ochre plaster': { mat: 'plaster', color: '#e3b988' },
    'Tan plaster': { mat: 'plaster', color: '#d9bfa6' },
    'Pink plaster': { mat: 'plaster', color: '#e8c5ae' },
    'Grey cement': { mat: 'plaster', color: '#b3ada3' },
};
export const DOORS = ['door', 'persiana', 'portal', 'portalWood', 'garage', 'shop', 'glassDoor', 'shopArch'];
export const SHUTTERS = Object.keys(PAINT);
// The colour to paint with, so that a wall ends up with the colour asked for
const even = c => c.map(v => v / AVERAGE);
// Lower part of the wall in another material
const BASES = {
    stone: { mat: 'stone', color: '#d6bd9c' }, rubble: { mat: 'rubble', color: '#d3b797' },
    grey: { mat: 'plaster', color: '#b7b3a9' }, dark: { mat: 'plaster', color: '#7c7b79' },
    tan: { mat: 'plaster', color: '#a98a68' }, cream: { mat: 'plaster', color: '#eadcbb' }, white: { mat: 'plaster', color: '#efece2' },
};
// Large halls without rows of windows; their colour is a guess
const PLAIN_HALLS = ['b547baac-dbfb', 'v910057', '3db828a5-05d1', '46090b6d-47fc', 'v910006', 'v910008', 'v910015', 'v911001'];
export const FLOOR_H = 3.15;
const CHUNK = 120;
const FAR_CHUNK = 320;
const EAVE = 0.38;

const pick = (r, options) => {
    let t = r() * options.reduce((s, o) => s + o[1], 0);
    for (const [v, w] of options) { t -= w; if (t <= 0) return v; }
    return options[0][0];
};

export function polygonArea(p) {
    let a = 0;
    for (let i = 0; i < p.length; i++) {
        const q = p[(i + 1) % p.length];
        a += q[0] * p[i][1] - p[i][0] * q[1];
    }
    return a / 2;
}

// Heights, floors, roof type and roof colour were measured (see tools/official.py). Wall, shutters and
// door are chosen by rules from the year of construction, unless data/overrides.json says otherwise.
export function defaults(b) {
    const r = rng(b.id);
    const old = !b.y || b.y < 1945, modern = b.y >= 1975;
    const wall = pick(r, modern
        ? [['Cream plaster', 30], ['White plaster', 18], ['Ochre plaster', 14], ['Sandstone', 14], ['Tan plaster', 14], ['Rubble stone', 6], ['Pink plaster', 4]]
        : [['Sandstone', old ? 21 : 15], ['Golden stone', 9], ['Old brown stone', old ? 8 : 3], ['Rubble stone', old ? 19 : 8], ['Cream plaster', 17],
            ['White plaster', 7], ['Ochre plaster', 7], ['Tan plaster', 11], ['Pink plaster', 2], ['Grey cement', 5]]);
    const main = b.main;
    return {
        floors: main.f || Math.min(4, Math.max(1, Math.round((main.tall - 0.6) / 2.9))),
        wall,
        shutters: r() < 0.72 ? 'green' : 'brown',
        door: pick(r, [['door', 26], ['persiana', 34], ['portal', old ? 13 : 2], ['portalWood', old ? 13 : 3], ['garage', modern ? 30 : 14]]),
        roof: main.r ? 'flat' : 'tiled',
    };
}

// A front read from a photo has its openings on narrow walls too, such as cut-off corners
const seenIn = plan => plan && !plan.front.g;

export class Houses {
    constructor(world, materials) {
        this.world = world;
        this.materials = materials;
        this.group = new THREE.Group();
        this.chunks = new Map();
        this.byId = new Map();
        this.plans = new FacadePlans(world);
        for (const b of world.data.buildings) {
            if (b.k) continue;                     // modelled by hand
            let best = -1;
            b.area = 0;
            const sum = [0, 0, 0];
            for (const v of b.v) {
                const p = v.pts;
                v.area = polygonArea(p);
                b.area += v.area;
                v.center = p.reduce((s, k) => [s[0] + k[0] / p.length, s[1] + k[1] / p.length], [0, 0]);
                sum[0] += v.center[0] * v.area; sum[1] += v.center[1] * v.area; sum[2] += v.area;
                // height above the ground; volumes without a measurement get one from their size
                const g = world.height(v.center[0], v.center[1]);
                v.tall = v.t === undefined ? (v.area < 32 ? 3.4 : v.f ? v.f * 3 + 1.2 : 7.2) : v.t / 100 - g;
                // the part with the longest street front holds the main door
                let front = Math.sqrt(v.area) * 0.1;
                p.forEach((k, i) => { if (v.e[i] === 's') { const q = p[(i + 1) % p.length]; front = Math.max(front, 10 + Math.hypot(q[0] - k[0], q[1] - k[1])); } });
                if (v.s) front *= 0.01;
                if (front > best) { best = front; b.main = v; }
            }
            b.pts = b.main.pts;
            b.center = [sum[0] / sum[2], sum[1] / sum[2]];
            this.byId.set(b.id, b);
            const S = b.c ? CHUNK : FAR_CHUNK;
            const key = (b.c ? 'n' : 'f') + Math.floor(b.center[0] / S) + ',' + Math.floor(b.center[1] / S);
            b.chunk = key;
            if (!this.chunks.has(key)) this.chunks.set(key, { list: [], group: new THREE.Group() });
            this.chunks.get(key).list.push(b);
        }
        for (const [key, c] of this.chunks) {
            this.group.add(c.group);
            this.buildChunk(key);
        }
    }

    // What the house looks like before anybody changes it in the editor.
    defaults(b) { return { ...defaults(b), ...this.plans.style(b.id), ...(PLAIN_HALLS.includes(b.id) && { wall: 'White plaster', base: null }) }; }

    style(b) {
        return { ...this.defaults(b), ...(this.world.overrides[b.id] || {}) };
    }

    // Frames, shutters and eaves far away cost a lot and can hardly be seen: switch them off.
    // `all` is the distance beyond which whole blocks are left out, for phones.
    showNear(p, distance, all = Infinity) {
        for (const c of this.chunks.values()) {
            c.box ||= new THREE.Box3().setFromObject(c.group);
            c.group.visible = c.box.distanceToPoint(p) < all;
            for (const m of c.fine) {
                if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
                m.visible = m.geometry.boundingBox.distanceToPoint(p) < distance;
            }
        }
    }

    // The wall with the main door, as [part of the house, wall number]: the longest one on a street,
    // or the longest one facing `face` (N, E, S, W).
    doorEdge(b, face) {
        const dir = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }[face];
        let best = -1, edge = [b.main, 0];
        for (const v of dir ? b.v : [b.main]) v.pts.forEach((p, i) => {
            const q = v.pts[(i + 1) % v.pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (v.s || 'px'.includes(v.e[i])) return;
            if (dir && (-(q[1] - p[1]) * dir[0] + (q[0] - p[0]) * dir[1]) / l < 0.7) return;
            const score = l + (v.e[i] === 's' ? 100 : 0);
            if (score > best) { best = score; edge = [v, i]; }
        });
        return edge;
    }

    rebuild(b) { this.buildChunk(b.chunk); }

    buildChunk(key) {
        const c = this.chunks.get(key);
        for (const m of c.group.children) m.geometry.dispose();
        c.group.clear();
        c.fine = [];                               // small parts, left out from far away
        const ground = (x, z) => this.world.height(x, z);
        const out = { stone: new Mesher(), rubble: new Mesher(), plaster: new Mesher(), roofs: new Mesher(), terrace: new Mesher(), openings: new Mesher(), eaves: new Mesher(), sills: new Mesher(), leaves: new Mesher() };
        out.taken = [];                            // places along the walls where there is a door or window
        for (const b of c.list) { out.taken.length = 0; this.house(b, this.style(b), out); }
        delete out.taken;
        for (const k in out) {
            if (out[k].empty) continue;
            const m = out[k].mesh(this.materials[{ eaves: 'edges', sills: 'plaster', leaves: 'openings' }[k] || k]);
            m.userData.houses = true;
            if (k === 'stone' || k === 'rubble' || k === 'plaster') m.geometry.setAttribute('wear', out[k].wearAbove(ground));
            if (k === 'leaves' || k === 'eaves' || k === 'sills') c.fine.push(m);
            c.group.add(m);
        }
    }

    house(b, st, out) {
        const own = this.world.overrides[b.id] || {};
        for (const v of b.v) {
            if (v.own) continue;               // built by a module of its own
            if (v.round && !Object.keys(own).length) mill(this.world, b, v, out); else this.volume(b, v, st, own, out);
        }
    }

    // One part of a house: walls up to its measured height, its own roof, doors and windows.
    volume(b, v, st, own, out) {
        const W = this.world;
        const P = v.pts, n = P.length, main = v === b.main;
        const r = rng(b.id + 'x' + b.v.indexOf(v));
        st = { ...st, ...this.plans.style(b.id, b.v.indexOf(v)), ...own };
        const shed = v.s && !this.world.overrides[b.id] && WALLS[r() < 0.5 ? 'Grey cement' : 'Rubble stone'];
        const wall = shed || WALLS[st.wall] || WALLS.Sandstone;
        const shade = 0.9 + rng(b.id + 'x')() * 0.2;
        // the colour measured in the photo, unless the wall was changed in the editor or seen on the street
        const tone = !v.s && !own.wall && st.tone, paint = tone ? rgb(tone) : rgb(wall.color, shade);
        const col = even(paint);
        const base = out[wall.mat];
        const part = b.v.indexOf(v);
        // A wall with a look of its own, see side() in plans.js
        const side = i => {
            const s = !shed && !own.wall && !own.base && this.plans.side(b.id, part, i);
            if (!s) return null;
            const w = WALLS[s.wall];
            return { wall: w, col: even(s.tone && !v.s ? rgb(s.tone) : rgb(w.color, shade)), base: s.base, st: { ...st, ...s } };
        };
        // Old houses are more worn than new or whitewashed ones; see weathered() in textures.js
        const worn = Math.max(0.02, (b.y >= 1975 ? 0.25 : b.y >= 1945 ? 0.55 : 0.8) * (0.35 + 0.8 * rng(b.id + 'worn')()) * (own.wall ? 0.6 : 1) * (wall === WALLS['White plaster'] ? 0.35 : 1));
        for (const k of ['stone', 'rubble', 'plaster']) out[k].worn = worn;
        const open = i => !PLAIN_HALLS.includes(b.id) && (v.e[i] === 's' || v.e[i] === 'b');

        // The front is the longest wall on a street; the roof ridge runs along it.
        let front = 0, best = -1;
        for (let i = 0; i < n; i++) {
            const q = P[(i + 1) % n];
            const l = Math.hypot(q[0] - P[i][0], q[1] - P[i][1]) + (v.e[i] === 's' ? 1000 : v.e[i] === 'b' ? 5 : 0);
            if (l > best) { best = l; front = i; }
        }
        const A = P[front], B = P[(front + 1) % n];
        const fl = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
        const changed = own.floors && own.floors !== (v.f || this.defaults(b).floors) && !v.s;
        // The measured roof: its highest line, and how it falls on both sides. Without one, the ridge runs along the front.
        const seen = !own.roof && v.o, turn = seen && v.o[3] * Math.PI / 180;
        const dx = seen ? Math.cos(turn) : (B[0] - A[0]) / fl, dz = seen ? -Math.sin(turn) : (B[1] - A[1]) / fl;
        const ix = dz, iz = -dx;                     // across the ridge; into the house, if the roof was not measured
        const O = seen ? [v.o[1] / 100, -v.o[2] / 100] : A;
        const ground = P.map(p => W.height(p[0], p[1]));
        const g0 = W.height((A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
        const low = Math.min(...ground) - 0.8;

        const depth = p => (p[0] - O[0]) * ix + (p[1] - O[1]) * iz;
        const ds = P.map(depth);
        const d0 = Math.min(...ds), d1 = Math.max(...ds), D = d1 - d0;
        const flat = own.roof ? st.roof === 'flat' : !!v.r || !!v.h;
        const mid = seen ? 0 : D < 5 ? d1 : (d0 + d1) / 2;
        const usual = flat ? 0 : Math.min(0.27, 2.6 / Math.max(mid - d0, 1));
        const [s0, s1] = seen ? [v.o[4], v.o[5]] : [usual, D < 5 ? 0 : usual];      // fall before and after the ridge
        const parapet = flat ? 0.45 : 0;
        // The measured height is the top of the roof; a changed number of floors in the editor replaces it.
        const fall = p => { const t = depth(p) - mid; return t < 0 ? -t * s0 : t * s1; };
        const rise = seen ? Math.max(fall(A), fall(B)) : s0 * (mid - d0) + parapet;     // from the front eave to the top
        const g1 = W.height(v.center[0], v.center[1]);           // v.tall counts from here
        const H = changed ? g0 + own.floors * FLOOR_H + 0.4 : Math.max(g1 + v.tall - rise, Math.max(...ground) + (seen ? 1.6 : 1.9));
        const floors = changed ? own.floors : v.f || Math.min(4, Math.max(1, Math.round((H - g0) / 3)));
        if (main) {
            b.top = H;
            b.front = { a: A, b: B, ground: g0 };
        }
        const roofY = p => H + rise - parapet - fall(p);

        const [doorPart, doorWall] = this.doorEdge(b, st.face), door = doorPart === v ? doorWall : -1;
        // How the top of a wall ends in the photo of the house (see tools/places.txt), when its roof was not changed
        const rim = i => own.roof || own.floors ? null : this.plans.wall(b.id, part, i)?.front.t;
        // Height of the painted or stone band: measured for many houses, else about a metre
        const foot = (i, base) => base ? Math.min(1.7, (!own.base && this.plans.wall(b.id, part, i)?.front.s || 10) / 10) : 0.55;
        const size = { plaster: 3, rubble: 3.4, stone: 4 }, usually = { wall, col, base: st.base, st };
        // frames: sandstone on stone walls, sandstone, cement or whitewash on plastered ones
        const frames = mat => even(rgb(mat !== 'plaster' || shade > 1.03 ? '#e4d3b8' : shade > 0.965 ? '#d8d2c6' : '#eee8dc'));
        const ridge = [];                            // where the walls cross the ridge of the roof
        const detailed = b.c && !v.s;
        for (let i = 0; i < n; i++) {
            const p = P[i], q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
            const a = depth(p) - mid, c = depth(q) - mid;
            const cross = !flat && a * c < -1e-4 ? l * a / (a - c) : 0;
            if (cross) ridge.push([p[0] + (q[0] - p[0]) * cross / l, p[1] + (q[1] - p[1]) * cross / l]);
            if (v.e[i] === 'x' || l < 0.02) continue;
            const face = side(i) || usually, { col, wall: { mat } } = face, s = size[mat];
            const foundation = face.base && (BASES[face.base] || { mat: 'plaster', color: face.base });
            const over = flat && rim(i) === 'r' ? 0.06 : parapet;      // a balustrade takes the place of the parapet
            const F = new Facade(p, q, (x, z) => W.height(x, z), foot(i, face.base), k => roofY(k) + over, cross);
            (v.tops ||= [])[i] = [roofY(p) + over, roofY(q) + over];
            const cut = W.cutouts.get(`${b.id}/${part}/${i}`);
            const holes = cut ? cut(F, low) : detailed && open(i) && (v.e[i] === 's' ? l > (seenIn(this.plans.wall(b.id, part, i)) ? 1.2 : 1.9) : l > 3.2) ? this.openings(b, v, face.st, floors, i, F, H, g0, i === door, out) : [];
            // Party walls too start at the ground: the map leaves slits between some houses.
            // A darker band at the foot of the others: rising damp and dust.
            const band = detailed && v.e[i] !== 'p';
            F.wall(out[mat], foundation ? out[foundation.mat] : out[mat], low, s, foundation ? size[foundation.mat] : s, col,
                band ? foundation ? even(rgb(foundation.color, shade)) : col : null, holes);
            const y = W.height((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
            for (const [m, c, from, to, y0, y1, d = 0] of BANDS[`${b.id}/${part}/${i}`] || []) F.band(out[m], from, Math.min(to, l), y + y0, y1 === null ? null : y + y1, d, size[m] || 4, rgb(c), holes);
            for (const h of holes) {
                if (h.through) continue;          // the module that opened it draws the rest
                if (h.y0 < g0 + 1.4) out.taken.push({ wall: p, x0: h.a, x1: h.b });
                F.back(out.openings, h, col);
                F.detail(out.sills, out.leaves, h, col, r, frames(mat), mat !== 'plaster' && !(b.y >= 1960), this.plans.wall(b.id, part, i)?.front.q);
            }
        }

        // Roof
        const tileTint = [0.9, 0.85, 0.8], edge = [0.42 * shade, 0.36 * shade, 0.3 * shade];      // edge: tiles along the eaves and the ridge
        if (flat) {
            const holes = (v.h || []).map(toPoints);
            this.roofPart([P, ...holes], () => H, out.terrace, p => [p[0] / 3, p[1] / 3], [shade, shade, shade]);
            for (const h of holes) {
                const q = polygonArea(h) > 0 ? h.slice().reverse() : h;
                for (let i = 0; i < q.length; i++) {
                    const k = q[(i + 1) % q.length];
                    base.wall(q[i][0], q[i][1], k[0], k[1], low, H, 4, col);
                }
            }
        } else {
            const tile = [shade, shade * (0.95 + r() * 0.06), shade * 0.97];           // on top of the colour in the aerial photo
            if (v.q) rgb('#' + v.q).forEach((c, i) => { edge[i] = tile[i] * c; });
            const along = p => (p[0] - A[0]) * dx + (p[1] - A[1]) * dz;
            this.roofPart([clip(P, p => mid - depth(p))], roofY, out.roofs, p => [along(p) / 1.8, -(depth(p) - d0) * Math.hypot(1, s0) / 1.8], tile);
            if (mid < d1) this.roofPart([clip(P, p => depth(p) - mid)], roofY, out.roofs, p => [-along(p) / 1.8, (depth(p) - d1) * Math.hypot(1, s1) / 1.8], tile);
        }
        if (!b.c || v.s) return;

        if (main && !flat && r() < 0.5) {                    // chimney near the ridge
            const p = [v.center[0] + dx * (r() - 0.5) * fl * 0.5, v.center[1] + dz * (r() - 0.5) * fl * 0.5];
            if (inside(P, p[0], p[1])) {
                out.sills.box(p[0], roofY(p) - 0.3, p[1], 0.6, 1.25, 0.45, 4, col, Math.atan2(-dz, dx));
                out.eaves.box(p[0], roofY(p) + 0.95, p[1], 0.75, 0.08, 0.6, 1.8, tileTint, Math.atan2(-dz, dx));
            }
        }
        if (ridge.length === 2) this.ridge(out, ridge, roofY, edge);
        // Eaves and cables. Most street fronts have a gutter: zinc, painted or copper brown
        const pipe = rng(b.id + 'pipe'), gutter = pipe() < 0.7 && [[0.4, 0.4, 0.39], [0.3, 0.31, 0.31], [0.36, 0.22, 0.15]][Math.floor(pipe() * 3)];
        for (let i = 0; i < n; i++) {
            if (!open(i) || W.bare.has(`${b.id}/${part}/${i}`)) continue;
            const p = P[i], q = P[(i + 1) % n];
            const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (l < 0.9) continue;
            const ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, nx = -uz, nz = ux;
            const parallel = Math.abs(ux * dx + uz * dz) > 0.94;
            const end = rim(i), top = roofY(p) + parapet, level = Math.abs(roofY(p) - roofY(q)) < 0.25;
            if (end === 'r' && level) {
                this.balustrade(out, new Facade(p, q, () => 0, 0, () => 0, 0), l, Math.max(roofY(p), roofY(q)) + 0.04, col);
            } else if (end === 'p' && !flat && level) {
                new Facade(p, q, () => 0, 0, () => 0, 0).block(out.sills, 0, l, roofY(p) - 0.12, roofY(p) + 0.16, 0.03, col.map(k => k * 0.94), -0.16);
            } else if (end && end !== 'p' && flat) {                    // a flat roof with a few rows of tiles along the street
                this.eave(out, p, q, nx, nz, top, top, 0.3, l, col, edge, gutter, end);
            } else if (!flat && parallel) {
                const y0 = roofY(p), y1 = roofY(q);
                // only where the roof falls towards this wall
                const before = nx * ix + nz * iz < 0, slope = before ? s0 : s1;
                if (slope > 0.02 && (depth(p) + depth(q) < 2 * mid) === before) this.eave(out, p, q, nx, nz, y0, y1, slope, l, col, edge, gutter, end);
            }
            if (v.e[i] === 's' && l > 3) this.meter(out, P, i, l, ux, uz, r);
            const known = v.e[i] === 's' && this.plans.wall(b.id, part, i);
            if (known && known.front.u !== undefined) this.wires(out, known, p, l, ux, uz, nx, nz, t => roofY([p[0] + ux * l * t, p[1] + uz * l * t]));
            else if (v.e[i] === 's' && l > 3 && H - g0 > 4.4) this.cable(out, p, l, ux, uz, nx, nz, roofY(p), r, !W.cutouts.has(`${b.id}/${part}/${i}`));
            if (!flat && !parallel) this.verge(out, p, q, nx, nz, roofY, mid, depth, edge);
        }
    }

    // Row of tiles along the sloping edge of a gable, a little beyond the wall.
    verge(out, p, q, nx, nz, roofY, mid, depth, col) {
        const a = depth(p) - mid, c = depth(q) - mid, t = a * c < 0 ? a / (a - c) : 0;
        const m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        for (const [A, B] of t ? [[p, m], [m, q]] : [[p, q]]) {
            const l = Math.hypot(B[0] - A[0], B[1] - A[1]) / 1.8;
            const at = (k, y, o) => [k[0] + nx * o, roofY(k) + y, k[1] + nz * o];
            const f = (a, b, c, d, w) => out.eaves.quad(a, b, c, d, [0, 0], [0, l], [w, l], [w, 0], col);
            f(at(A, 0.07, 0.13), at(B, 0.07, 0.13), at(B, 0.09, 0), at(A, 0.09, 0), 0.07);
            f(at(A, -0.05, 0.13), at(B, -0.05, 0.13), at(B, 0.07, 0.13), at(A, 0.07, 0.13), 0.07);
            f(at(B, 0, -0.14), at(A, 0, -0.14), at(A, 0.09, 0), at(B, 0.09, 0), 0.07);
            f(at(B, -0.05, 0.13), at(A, -0.05, 0.13), at(A, -0.05, 0), at(B, -0.05, 0), 0.07);
        }
    }

    // Half-round tiles along the top of the roof.
    ridge(out, [A, B], roofY, c) {
        const l = Math.hypot(B[0] - A[0], B[1] - A[1]);
        if (l < 0.5) return;
        const nx = -(B[1] - A[1]) / l, nz = (B[0] - A[0]) / l, y = Math.max(roofY(A), roofY(B));
        const at = (k, h, o) => [k[0] + nx * o, y + h, k[1] + nz * o], v = l / 1.8;
        const strip = (h0, o0, h1, o1) => out.eaves.quad(at(A, h0, o0), at(B, h0, o0), at(B, h1, o1), at(A, h1, o1), [0, 0], [0, v], [0.12, v], [0.12, 0], c);
        strip(-0.08, 0.17, 0.08, 0.08);
        strip(0.08, 0.08, 0.08, -0.08);
        strip(0.08, -0.08, -0.08, -0.17);
    }

    // Stone balusters between short pillars, along the top of a wall.
    balustrade(out, F, l, y, col) {
        const n = Math.max(1, Math.round(l / 2.6)), stone = even(rgb('#e4d9c4'));
        for (let i = 0; i <= n; i++) {
            const s = Math.min(l - 0.14, Math.max(0.14, l * i / n));
            F.block(out.sills, s - 0.14, s + 0.14, y, y + 0.95, 0.03, col, -0.22);
            F.block(out.sills, s - 0.18, s + 0.18, y + 0.95, y + 1.02, 0.07, stone, -0.26);
        }
        for (let i = 0; i < n; i++) F.railing(out.sills, out.leaves, l * i / n + 0.12, l * (i + 1) / n - 0.12, y, 0, 0, 0.88, 's', stone);
    }

    // Tiles that stick out over a wall. `end`: b rests them on wooden beams, c on a moulded cornice.
    eave(out, p, q, nx, nz, y0, y1, slope, l, col, c, gutter, end) {
        const ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l;
        if (end === 'c') {
            const F = new Facade(p, q, () => 0, 0, () => 0, 0), y = Math.min(y0, y1) - 0.1;
            for (const [low, high, d] of [[0.46, 0.34, 0.07], [0.34, 0.2, 0.15], [0.2, 0.02, 0.25]]) F.block(out.sills, 0, l, y - low, y - high, d, even(rgb('#e4d9c4')));
        }
        if (end === 'b') {
            gutter = null;
            const n = Math.max(1, Math.round(l / 0.55)), wood = [0.3, 0.19, 0.11], o = 0.56;
            for (let i = 0; i < n; i++) {
                const s = l * (i + 0.5) / n, Y = y0 + (y1 - y0) * s / l - 0.09;
                const at = (k, d, h) => [p[0] + ux * (s + k) + nx * d, Y - slope * d - h, p[1] + uz * (s + k) + nz * d], w = 0.05, O = [0, 0];
                const f = (A, B, C, D) => out.sills.quad(A, B, C, D, O, [0.1, 0], [0.1, 0.1], [0, 0.1], wood);
                f(at(-w, o, 0.12), at(w, o, 0.12), at(w, o, 0), at(-w, o, 0));
                f(at(-w, 0, 0.12), at(w, 0, 0.12), at(w, o, 0.12), at(-w, o, 0.12));
                f(at(-w, 0, 0.12), at(-w, o, 0.12), at(-w, o, 0), at(-w, 0, 0));
                f(at(w, o, 0.12), at(w, 0, 0.12), at(w, 0, 0), at(w, o, 0));
            }
        }
        const o = end === 'b' ? 0.66 : EAVE, drop = slope * o, t = 0.09;
        const a = [p[0] + nx * o, y0 - drop, p[1] + nz * o], b = [q[0] + nx * o, y1 - drop, q[1] + nz * o];
        const A = [p[0], y0, p[1]], B = [q[0], y1, q[1]];
        const T = out.eaves, dark = [c[0] * 0.55, c[1] * 0.5, c[2] * 0.45];
        const dn = v => [v[0], v[1] - t, v[2]];
        const u = l / 1.8, v = o / 1.8;
        T.quad(a, b, B, A, [0, 0], [u, 0], [u, v], [0, v], c);
        T.quad(dn(a), dn(b), b, a, [0, 0], [u, 0], [u, 0.05], [0, 0.05], c);
        T.quad(dn(A), dn(B), dn(b), dn(a), [0, 0.1], [u, 0.1], [u, 0], [0, 0], dark);
        // ends of the tiles
        const [u0, u1, v0, v1] = tileRect('eave', 0, 0, 256, 256), E = out.leaves, n = Math.max(1, Math.round(l / 1.8));
        const at = (k, y) => [a[0] + (b[0] - a[0]) * k + nx * 0.012, a[1] + (b[1] - a[1]) * k + y, a[2] + (b[2] - a[2]) * k + nz * 0.012];
        for (let i = 0; i < n; i++) E.quad(at(i / n, -0.1), at((i + 1) / n, -0.1), at((i + 1) / n, 0.05), at(i / n, 0.05), [u0, v0], [u1, v0], [u1, v1], [u0, v1], c);
        if (gutter) {                                 // zinc gutter hung under the ends of the tiles
            const G = out.sills, g = gutter, w = 0.11, P = (k, y, d) => [k[0] + nx * d, k[1] + y, k[2] + nz * d], t2 = [0, 0];
            const strip = (y2, d2, y3, d3, k) => G.quad(P(a, y2, d2), P(b, y2, d2), P(b, y3, d3), P(a, y3, d3), t2, [u, 0], [u, 0.1], [0, 0.1], g.map(v => v * k));
            strip(-0.2, w * 0.7, -0.09, w, 1);
            strip(-0.2, 0, -0.2, w * 0.7, 0.7);
            strip(-0.09, w, -0.09, 0, 0.35);
        }
        T.tri(dn(a), a, A, [0, 0], [0, 0.05], [0.2, 0.05], dark);
        T.tri(dn(b), B, b, [0, 0], [0.2, 0.05], [0, 0.05], dark);
    }

    // The small metal doors of the water and electricity meters.
    meter(out, P, i, l, ux, uz, r) {
        const s = l * (0.08 + r() * 0.84), [x, z] = [P[i][0] + ux * s, P[i][1] + uz * s], w = 0.34 + r() * 0.2;
        if (out.taken.some(h => h.x0 < s + w && h.x1 > s - w && h.wall === P[i])) return;
        const c = r() < 0.7 ? [0.42, 0.43, 0.42] : [0.6, 0.57, 0.48];
        out.sills.box(x, this.world.height(x, z) + 0.42 + r() * 0.35, z, w, w * 0.72, 0.05, 3, c, Math.atan2(-uz, ux));
    }

    // The electricity cable every street front carries, and now and then a downpipe.
    cable(out, p, l, ux, uz, nx, nz, top, r, pipe) {
        const W = this.world, M = out.sills, dark = [0.13, 0.13, 0.13], n = Math.ceil(l / 5);
        const y = t => W.height(p[0] + ux * l * t, p[1] + uz * l * t) + 3.05;
        const at = (t, sag, up, o) => [p[0] + ux * l * t + nx * o, y(t) - sag + up, p[1] + uz * l * t + nz * o];
        for (let i = 0; i < n * 2; i++) {
            const a = i / (n * 2), b = (i + 1) / (n * 2), s0 = i % 2 ? 0.07 : 0, s1 = i % 2 ? 0 : 0.07;
            for (const [y0, y1] of [[-0.017, 0.017], [-0.07, -0.05]]) {
                M.quad(at(a, s0, y0, 0.05), at(b, s1, y0, 0.05), at(b, s1, y1, 0.05), at(a, s0, y1, 0.05), [0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1], dark);
            }
        }
        if (r() < 0.45 && pipe) {
            const s = 0.18, x = p[0] + ux * s + nx * 0.07, z = p[1] + uz * s + nz * 0.07, g = W.height(x, z);
            const c = r() < 0.5 ? [0.62, 0.36, 0.24] : [0.5, 0.5, 0.48];
            M.box(x, g, z, 0.1, top - g, 0.1, 3, c, Math.atan2(-uz, ux));
        }
    }

    // Cables and rain pipes where the photo of the front shows them, see tools/cables.txt.
    wires(out, { front, at }, p, l, ux, uz, nx, nz, roof) {
        if (front.step === undefined) this.plans.measure(front);
        const M = out.sills, dark = [0.13, 0.13, 0.13], n = Math.max(2, Math.ceil(l / 1.6));
        for (const line of front.u ? front.u.split('/') : []) {
            const h = line.split(' ').map(v => v / 100);
            const y = s => { const t = Math.min(Math.max((at + s) / front.l, 0), 1) * 4, i = Math.min(3, Math.floor(t)); return h[i] + (h[i + 1] - h[i]) * (t - i); };
            const P = (i, up, o) => { const s = l * i / n; return [p[0] + ux * s + nx * o, front.ground + y(s) + up - (i % 2 ? 0.03 : 0), p[1] + uz * s + nz * o]; };
            for (let i = 0; i < n; i++) {
                if (front.ground + y(l * (i + 0.5) / n) > roof((i + 0.5) / n) - 0.15) continue;       // a lower part of the house
                for (const [a, b] of [[-0.03, 0.03], [-0.085, -0.055]]) M.quad(P(i, a, 0.06), P(i + 1, a, 0.06), P(i + 1, b, 0.05), P(i, b, 0.05), [0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1], dark);
            }
        }
        for (const pipe of front.o ? front.o.split(' ') : []) {
            const [s0, c] = pipe.split(':'), s = Math.min(Math.max(s0 / 100 - at, 0.06), l - 0.06);
            if (s0 / 100 < at - 0.05 || s0 / 100 > at + l + 0.05) continue;
            const x = p[0] + ux * s + nx * 0.07, z = p[1] + uz * s + nz * 0.07, g = this.world.height(x, z);
            M.box(x, g, z, 0.1, roof(s / l) - g, 0.1, 3, rgb('#' + c), Math.atan2(-uz, ux));
        }
    }

    // Chooses the doors and windows of one wall.
    openings(b, v, st, floors, i, F, H, g0, isFront, out) {
        const plan = this.plans.wall(b.id, b.v.indexOf(v), i);
        const own = this.world.overrides[b.id] || {};
        if (plan && !own.floors) return this.plans.openings(plan, F, st, own.door, isFront, out);
        const r = rng(b.id + 'e' + i + 'v' + b.v.indexOf(v));
        const street = v.e[i] === 's', l = F.l, list = [];
        const cols = Math.max(1, Math.round((l - 0.6) / 3.3));
        const gap = l / cols, room = gap - 0.5;
        const doorCol = isFront ? st.balcony ? cols >> 1 : Math.floor(r() * cols) : -1;
        const upper = floors > 2 && r() < 0.7;   // small attic windows under the roof ("porxo")
        const balcony = st.balcony && isFront ? cols >> 1 : isFront && street && floors > 1 && l > 5.5 && r() < 0.24 ? Math.floor(r() * cols) : -1;
        const add = (kind, s, y) => list.push(opening(kind, s, y, st.shutters, room));

        for (let c = 0; c < cols; c++) {
            const s = gap * (c + 0.5), gy = F.ground(s);
            if (st.attic && isFront) add('loggia', s, Math.min(H - 1.2, g0 + 2 * FLOOR_H + 0.35));
            for (let f = 0; f < floors; f++) {
                const y = g0 + f * FLOOR_H + 0.12;
                if (f === 0 && c === doorCol) {
                    const h = opening(st.door, s, gy, st.shutters, room);
                    h.y0 = Math.max(F.ground(h.a), F.ground(h.b)) + 0.06;
                    list.push(h);
                    continue;
                }
                if (f === 0 && gy + 1.0 > y + 1.9) continue;          // the street climbs over this window
                if (!street && r() < 0.45) continue;
                if (f === 0 && r() < 0.18) continue;
                const wy = Math.max(y + 0.85, gy + 0.75);
                if (f > 0 && (f === floors - 1 && upper || wy + 1.75 > H)) {      // low top floor
                    if (y + 1.0 < H) add('attic', s, Math.min(y + 1.05, H - 1.0));
                    continue;
                }
                if (f === 1 && c === balcony) add('persiana', s, y + 0.05);
                else add(r() < 0.36 ? 'pane' : 'window', s, wy + 0.18);
            }
        }
        const holes = F.fit(list);
        for (const h of holes) {
            const s = (h.a + h.b) / 2;
            if (h.kind === 'persiana' && h.y0 > g0 + 2.5) F.balcony(out.sills, out.leaves, s, h.y0, Math.min(2.2, gap * 0.94), 0.8);
            else if (['door', 'persiana', 'glassDoor'].includes(h.kind)) F.block(out.sills, h.a - 0.08, h.b + 0.08, h.y0 - 0.5, h.y0, 0.28, rgb('#d9c8a2'));
        }
        return holes;
    }

    roofPart(rings, height, mesher, uv, col) {
        const clean = rings.map(ring => ring.filter((p, i) => {
            const q = ring[(i + 1) % ring.length];
            return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3;
        })).filter(ring => ring.length > 2);
        if (!clean.length) return;
        const v = clean.map(ring => ring.map(p => new THREE.Vector2(p[0], -p[1])));
        if (!THREE.ShapeUtils.isClockWise(v[0])) { /* already counter-clockwise */ } else { v[0].reverse(); clean[0].reverse(); }
        const all = clean.flat();
        for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) {
            const [p, q, s] = [all[a], all[b], all[c]];
            const P3 = k => [k[0], height(k), k[1]];
            const up = (q[0] - p[0]) * -(s[1] - p[1]) + (q[1] - p[1]) * (s[0] - p[0]) > 0;
            if (up) mesher.tri(P3(p), P3(q), P3(s), uv(p), uv(q), uv(s), col);
            else mesher.tri(P3(p), P3(s), P3(q), uv(p), uv(s), uv(q), col);
        }
    }

    // The house whose wall is hit by a ray, for the editor.
    at(x, z) {
        let best = null, bd = 0.6;
        for (const b of this.byId.values()) {
            if (Math.abs(b.center[0] - x) > 60 || Math.abs(b.center[1] - z) > 60) continue;
            for (const v of b.v) for (let i = 0; i < v.pts.length; i++) {
                if (!i && inside(v.pts, x, z)) return b;
                const p = v.pts[i], q = v.pts[(i + 1) % v.pts.length];
                const dx = q[0] - p[0], dz = q[1] - p[1];
                const t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1)));
                const d = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t);
                if (d < bd) { bd = d; best = b; }
            }
        }
        return best;
    }
}

export function inside(p, x, z) {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    }
    return c;
}

// Part of a polygon where side(p) >= 0.
function clip(P, side) {
    const out = [];
    for (let i = 0; i < P.length; i++) {
        const p = P[i], q = P[(i + 1) % P.length], a = side(p), b = side(q);
        if (a >= 0) out.push(p);
        if ((a > 1e-6 && b < -1e-6) || (a < -1e-6 && b > 1e-6)) {
            const t = a / (a - b);
            out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        }
    }
    return out;
}
