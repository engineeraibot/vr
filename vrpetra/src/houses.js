// Builds the houses from their real outlines. Number of floors, colours and doors are chosen by
// rules (seeded by the house id) unless data/overrides.json or the editor says otherwise.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { rng, toPoints } from './world.js';
import { tileUV } from './textures.js';

export const WALLS = {
    'Sandstone': { mat: 'stone', color: '#f0dcb4' },
    'Golden stone': { mat: 'stone', color: '#e8c893' },
    'Old brown stone': { mat: 'stone', color: '#cdb48c' },
    'Rubble stone': { mat: 'rubble', color: '#e2cba2' },
    'Cream plaster': { mat: 'plaster', color: '#f7ecd2' },
    'White plaster': { mat: 'plaster', color: '#f4efe2' },
    'Ochre plaster': { mat: 'plaster', color: '#ecca90' },
    'Tan plaster': { mat: 'plaster', color: '#d2b48e' },
    'Pink plaster': { mat: 'plaster', color: '#e4b99c' },
    'Grey cement': { mat: 'plaster', color: '#c9c4b8' },
};
export const DOORS = ['door', 'persiana', 'portal', 'portalWood', 'garage', 'shop', 'glassDoor', 'shopArch'];
export const SHUTTERS = ['green', 'brown', 'blue'];
export const FLOOR_H = 3.15;
const CHUNK = 110;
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

// What the house looks like before any manual change.
export function defaults(b) {
    const r = rng(b.id);
    const area = b.area;
    const street = b.e.includes('s');
    let floors = b.f;
    if (!floors) {
        if (area < 32) floors = 1;
        else if (street) floors = pick(r, [[2, 76], [1, 12], [3, 12]]);
        else floors = pick(r, [[1, 55], [2, 45]]);
        if (area > 700) floors = Math.min(floors, 2);
    }
    const wall = pick(r, [['Sandstone', 20], ['Golden stone', 10], ['Old brown stone', 7], ['Rubble stone', 17], ['Cream plaster', 18],
        ['White plaster', 7], ['Ochre plaster', 6], ['Tan plaster', 9], ['Pink plaster', 2], ['Grey cement', 4]]);
    return {
        floors,
        wall,
        shutters: r() < 0.7 ? 'green' : 'brown',
        door: pick(r, [['door', 26], ['persiana', 34], ['portal', 13], ['portalWood', 13], ['garage', 14]]),
        roof: b.h || area > 650 ? 'flat' : r() < 0.93 ? 'tiled' : 'flat',
    };
}

export class Houses {
    constructor(world, materials) {
        this.world = world;
        this.materials = materials;
        this.group = new THREE.Group();
        this.chunks = new Map();
        this.byId = new Map();
        for (const b of world.data.buildings) {
            if (b.k) continue;                     // modelled by hand
            b.pts = b.pts || toPoints(b.p);
            b.area = polygonArea(b.pts);
            const m = b.pts.reduce((s, p) => [s[0] + p[0], s[1] + p[1]], [0, 0]).map(v => v / b.pts.length);
            b.center = m;
            this.byId.set(b.id, b);
            const S = b.c ? CHUNK : FAR_CHUNK;
            const key = (b.c ? 'n' : 'f') + Math.floor(m[0] / S) + ',' + Math.floor(m[1] / S);
            b.chunk = key;
            if (!this.chunks.has(key)) this.chunks.set(key, { list: [], group: new THREE.Group() });
            this.chunks.get(key).list.push(b);
        }
        for (const [key, c] of this.chunks) {
            this.group.add(c.group);
            this.buildChunk(key);
        }
    }

    style(b) {
        return { ...defaults(b), ...(this.world.overrides[b.id] || {}) };
    }

    // Doors and windows far away cost a lot and can hardly be seen: switch them off.
    showNear(p, distance) {
        for (const c of this.chunks.values()) {
            if (!c.openings) continue;
            const s = c.openings.geometry.boundingSphere || (c.openings.geometry.computeBoundingSphere(), c.openings.geometry.boundingSphere);
            c.openings.visible = s.center.distanceTo(p) - s.radius < distance;
        }
    }

    // The wall with the main door: the longest one on a street, or the one facing `st.face` (N, E, S, W).
    doorEdge(b, st, front) {
        const dir = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }[st.face];
        if (!dir) return front;
        let best = -1, edge = front;
        b.pts.forEach((p, i) => {
            const q = b.pts[(i + 1) % b.pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (b.e[i] === 'p' || l < 2) return;
            const facing = (-(q[1] - p[1]) * dir[0] + (q[0] - p[0]) * dir[1]) / l;
            if (facing > 0.7 && l > best) { best = l; edge = i; }
        });
        return edge;
    }

    rebuild(b) { this.buildChunk(b.chunk); }

    buildChunk(key) {
        const c = this.chunks.get(key);
        for (const m of c.group.children) m.geometry.dispose();
        c.group.clear();
        const out = { stone: new Mesher(), rubble: new Mesher(), plaster: new Mesher(), tiles: new Mesher(), openings: new Mesher() };
        for (const b of c.list) this.house(b, this.style(b), out);
        for (const k in out) {
            if (out[k].empty) continue;
            const m = out[k].mesh(this.materials[k], k !== 'openings');
            m.userData.houses = true;
            if (k === 'openings') c.openings = m;
            c.group.add(m);
        }
    }

    house(b, st, out) {
        const W = this.world;
        const P = b.pts, n = P.length;
        const r = rng(b.id + 'x');
        const wall = WALLS[st.wall] || WALLS.Sandstone;
        const shade = 0.9 + r() * 0.2;
        const col = rgb(wall.color, shade);
        const base = out[wall.mat];

        // The front is the longest wall on a street; the roof ridge runs along it.
        let front = 0, best = -1;
        for (let i = 0; i < n; i++) {
            const q = P[(i + 1) % n];
            const l = Math.hypot(q[0] - P[i][0], q[1] - P[i][1]) + (b.e[i] === 's' ? 1000 : 0);
            if (l > best) { best = l; front = i; }
        }
        const A = P[front], B = P[(front + 1) % n];
        const fl = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
        const dx = (B[0] - A[0]) / fl, dz = (B[1] - A[1]) / fl;
        const ix = dz, iz = -dx;                     // points into the house
        const ground = P.map(p => W.height(p[0], p[1]));
        const g0 = W.height((A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
        const low = Math.min(...ground) - 0.8;
        const H = Math.max(g0, ground.reduce((s, v) => s + v, 0) / n - 0.4) + st.floors * FLOOR_H + 0.25 + r() * 0.5;
        b.top = H;
        b.front = { a: A, b: B, ground: g0 };

        const depth = p => (p[0] - A[0]) * ix + (p[1] - A[1]) * iz;
        const ds = P.map(depth);
        const d0 = Math.min(...ds), d1 = Math.max(...ds), D = d1 - d0;
        const flat = st.roof === 'flat' || !!b.h;
        const mid = D < 5 ? d1 : (d0 + d1) / 2;
        const slope = flat ? 0 : Math.min(0.27, 2.6 / Math.max(mid - d0, 1));
        const parapet = flat ? 0.7 : 0;
        const roofY = p => H + slope * Math.max(0, Math.min(depth(p) - d0, D < 5 ? 99 : d1 - depth(p)));

        // Outline with extra points where the walls cross the ridge.
        const ring = [];
        for (let i = 0; i < n; i++) {
            const p = P[i], q = P[(i + 1) % n];
            ring.push({ p, edge: i });
            const a = depth(p) - mid, c = depth(q) - mid;
            if (!flat && a * c < -1e-4) {
                const t = a / (a - c);
                ring.push({ p: [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], edge: i });
            }
        }
        const foot = st.base ? 1.05 : 0.55;
        for (let i = 0; i < ring.length; i++) {
            const p = ring[i].p, q = ring[(i + 1) % ring.length].p;
            const y0 = roofY(p) + parapet, y1 = roofY(q) + parapet;
            // A darker band at the foot of the wall: rising damp and dust.
            const f0 = W.height(p[0], p[1]) + foot, f1 = W.height(q[0], q[1]) + foot;
            const s = wall.mat === 'plaster' ? 3 : 4;
            if (b.c && ring[i].edge !== undefined && b.e[ring[i].edge] !== 'p') {
                (st.base ? out.plaster : base).wall(p[0], p[1], q[0], q[1], low, f0, st.base ? 3 : s, st.base ? rgb(st.base, shade) : col.map(v => v * 0.8), f1);
                base.wall(p[0], p[1], q[0], q[1], f0, y0, s, col, y1, f1);
            } else {
                base.wall(p[0], p[1], q[0], q[1], low, y0, s, col, y1);
            }
        }

        // Roof
        if (flat) {
            const holes = (b.h || []).map(toPoints);
            this.roofPart([P, ...holes], () => H, base, p => [p[0] / 4, p[1] / 4], rgb('#c9a07c', shade));
            for (const h of holes) {
                const q = polygonArea(h) > 0 ? h.slice().reverse() : h;
                for (let i = 0; i < q.length; i++) {
                    const k = q[(i + 1) % q.length];
                    base.wall(q[i][0], q[i][1], k[0], k[1], low, H, 4, col);
                }
            }
        } else {
            const tile = [shade, shade * (0.95 + r() * 0.06), shade * 0.97];
            const along = p => (p[0] - A[0]) * dx + (p[1] - A[1]) * dz;
            const len = Math.hypot(1, slope);
            this.roofPart([clip(P, p => mid - depth(p))], roofY, out.tiles, p => [along(p) / 1.8, -(depth(p) - d0) * len / 1.8], tile);
            if (mid < d1) this.roofPart([clip(P, p => depth(p) - mid)], roofY, out.tiles, p => [-along(p) / 1.8, (depth(p) - d1) * len / 1.8], tile);
        }
        if (!b.c) return;

        const door = b.door = this.doorEdge(b, st, front);
        // Eaves, doors and windows
        for (let i = 0; i < n; i++) {
            if (b.e[i] === 'p') continue;
            const p = P[i], q = P[(i + 1) % n];
            const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (l < 0.9) continue;
            const ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, nx = -uz, nz = ux;
            const parallel = Math.abs(ux * dx + uz * dz) > 0.94;
            if (!flat && parallel) {
                const y0 = roofY(p), y1 = roofY(q);
                if (Math.max(y0, y1) < H + 0.5) this.eave(out, p, q, nx, nz, y0, y1, slope, l, col, shade);
            }
            if (b.e[i] === 's' ? l > 1.9 : l > 3.2) this.openings(b, st, i, p, l, ux, uz, nx, nz, H, g0, i === door, out);
        }
    }

    eave(out, p, q, nx, nz, y0, y1, slope, l, col, shade) {
        const o = EAVE, drop = slope * o, t = 0.09;
        const a = [p[0] + nx * o, y0 - drop, p[1] + nz * o], b = [q[0] + nx * o, y1 - drop, q[1] + nz * o];
        const A = [p[0], y0, p[1]], B = [q[0], y1, q[1]];
        const T = out.tiles, c = [shade, shade, shade], dark = [shade * 0.55, shade * 0.5, shade * 0.45];
        const dn = v => [v[0], v[1] - t, v[2]];
        const u = l / 1.8, v = o / 1.8;
        T.quad(a, b, B, A, [0, 0], [u, 0], [u, v], [0, v], c);
        T.quad(dn(a), dn(b), b, a, [0, 0], [u, 0], [u, 0.05], [0, 0.05], c);
        T.quad(dn(A), dn(B), dn(b), dn(a), [0, 0.1], [u, 0.1], [u, 0], [0, 0], dark);
        T.tri(dn(a), a, A, [0, 0], [0, 0.05], [0.2, 0.05], dark);
        T.tri(dn(b), B, b, [0, 0], [0.2, 0.05], [0, 0.05], dark);
    }

    openings(b, st, i, p, l, ux, uz, nx, nz, H, g0, isFront, out) {
        const W = this.world, r = rng(b.id + 'e' + i);
        const street = b.e[i] === 's';
        const brown = st.shutters === 'brown';
        const suffix = { brown: 'Brown', blue: 'Blue' }[st.shutters] || '';
        const M = out.openings;
        const at = (s, y, o) => [p[0] + ux * s + nx * o, y, p[1] + uz * s + nz * o];
        // A picture on the wall. Its 4 cm of thickness gives the depth you notice in VR.
        const panel = (tile, s, y, w, h, o = 0.04, tint = 1) => {
            const [u0, u1, v0, v1] = tileUV(tile);
            const t = [tint, tint, tint];
            M.quad(at(s - w / 2, y, o), at(s + w / 2, y, o), at(s + w / 2, y + h, o), at(s - w / 2, y + h, o), [u0, v0], [u1, v0], [u1, v1], [u0, v1], t);
        };
        const slab = (s, y, w, h, d, color) => {
            const m = at(s, y, d / 2);
            out.plaster.box(m[0], m[1], m[2], w, h, d, 3, color, Math.atan2(-uz, ux));
        };
        const stone = rgb('#eedcb6', 0.95);
        const cols = Math.max(1, Math.round((l - 0.6) / 3.3));
        const gap = l / cols;
        const doorCol = isFront ? st.balcony ? cols >> 1 : Math.floor(r() * cols) : -1;
        const upper = st.attic ?? (st.floors > 2 && r() < 0.7);   // small attic windows under the roof ("porxo")
        const balcony = st.balcony && isFront ? cols >> 1 : isFront && street && st.floors > 1 && l > 5.5 && r() < 0.24 ? Math.floor(r() * cols) : -1;

        for (let c = 0; c < cols; c++) {
            const s = gap * (c + 0.5);
            const gy = W.height(p[0] + ux * s, p[1] + uz * s);
            for (let f = 0; f < st.floors; f++) {
                const y = g0 + f * FLOOR_H + 0.12;
                if (f === 0 && c === doorCol) {
                    const type = st.door;
                    const wide = type === 'garage' || type.startsWith('shop');
                    const w = Math.min(gap * 0.98, wide ? 3.2 : type.startsWith('portal') ? 3.1 : type === 'door' ? 2.1 : 2.0);
                    const h = wide ? 2.95 : type.startsWith('portal') ? Math.min(3.1, w + 0.15) : 2.7;
                    panel(type === 'persiana' && brown ? 'persianaBrown' : type, s, gy, w, h, 0.035);
                    if (!wide) slab(s, gy - 0.35, w * 0.62, 0.45, 0.3, stone);
                    continue;
                }
                if (f === 0 && gy + 1.0 > y + 1.9) continue;          // the street climbs over this window
                if (!street && r() < 0.45) continue;
                if (f === 0 && r() < 0.18) continue;
                if (f === st.floors - 1 && upper) {
                    panel('attic', s, y + 0.75, 1.5, 1.5);
                    continue;
                }
                const wy = Math.max(y + 0.85, gy + 0.75);
                if (f === 1 && c === balcony) {
                    panel(brown ? 'persianaBrown' : 'persiana', s, y + 0.05, 2.0, 2.65);
                    slab(s, y - 0.12, 2.3, 0.16, 0.85, stone);
                    this.railing(M, at, s, y + 0.04, 2.2, 0.8);
                    continue;
                }
                const open = r() < 0.3;
                const w = Math.min(gap * 0.96, open ? 2.05 : 1.55);
                panel((open ? 'windowOpen' : 'window') + suffix, s, wy, w, 1.75);
                slab(s, wy + 0.08, 1.35, 0.09, 0.15, stone);
            }
        }
    }

    railing(M, at, s, y, w, d) {
        const [u0, u1, v0, v1] = tileUV('railing'), h = 0.95;
        const side = (a, b, f) => {
            const top = v => [v[0], v[1] + h, v[2]], U = u0 + (u1 - u0) * f;
            M.quad(a, b, top(b), top(a), [u0, v0], [U, v0], [U, v1], [u0, v1], [1, 1, 1]);
            M.quad(b, a, top(a), top(b), [U, v0], [u0, v0], [u0, v1], [U, v1], [1, 1, 1]);
        };
        side(at(s - w / 2, y, d), at(s, y, d), 0.6);
        side(at(s, y, d), at(s + w / 2, y, d), 0.6);
        side(at(s - w / 2, y, 0), at(s - w / 2, y, d), 0.4);
        side(at(s + w / 2, y, d), at(s + w / 2, y, 0), 0.4);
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
            if (inside(b.pts, x, z)) return b;
            for (let i = 0; i < b.pts.length; i++) {
                const p = b.pts[i], q = b.pts[(i + 1) % b.pts.length];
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
