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
const ROOF = rgb('#bfb2aa');        // the usual roof colour in the aerial photo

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

export class Houses {
    constructor(world, materials) {
        this.world = world;
        this.materials = materials;
        this.group = new THREE.Group();
        this.chunks = new Map();
        this.byId = new Map();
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

    style(b) {
        return { ...defaults(b), ...(this.world.overrides[b.id] || {}) };
    }

    // Doors and windows far away cost a lot and can hardly be seen: switch them off.
    showNear(p, distance) {
        for (const c of this.chunks.values()) {
            for (const m of c.fine) {
                const s = m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere);
                m.visible = s.center.distanceTo(p) - s.radius < distance;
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
        const out = { stone: new Mesher(), rubble: new Mesher(), plaster: new Mesher(), tiles: new Mesher(), openings: new Mesher(), eaves: new Mesher(), sills: new Mesher() };
        for (const b of c.list) this.house(b, this.style(b), out);
        for (const k in out) {
            if (out[k].empty) continue;
            const m = out[k].mesh(this.materials[{ eaves: 'tiles', sills: 'plaster' }[k] || k], k !== 'openings');
            m.userData.houses = true;
            if (k === 'openings' || k === 'eaves' || k === 'sills') c.fine.push(m);
            c.group.add(m);
        }
    }

    house(b, st, out) {
        const own = this.world.overrides[b.id] || {};
        for (const v of b.v) this.volume(b, v, st, own, out);
    }

    // One part of a house: walls up to its measured height, its own roof, doors and windows.
    volume(b, v, st, own, out) {
        const W = this.world;
        const P = v.pts, n = P.length, main = v === b.main;
        const r = rng(b.id + 'x' + b.v.indexOf(v));
        const wall = v.s && !this.world.overrides[b.id] ? WALLS[r() < 0.5 ? 'Grey cement' : 'Rubble stone'] : WALLS[st.wall] || WALLS.Sandstone;
        const shade = 0.9 + rng(b.id + 'x')() * 0.2;
        const col = rgb(wall.color, shade);
        const base = out[wall.mat];
        const open = i => v.e[i] === 's' || v.e[i] === 'b';

        // The front is the longest wall on a street; the roof ridge runs along it.
        let front = 0, best = -1;
        for (let i = 0; i < n; i++) {
            const q = P[(i + 1) % n];
            const l = Math.hypot(q[0] - P[i][0], q[1] - P[i][1]) + (v.e[i] === 's' ? 1000 : v.e[i] === 'b' ? 5 : 0);
            if (l > best) { best = l; front = i; }
        }
        const A = P[front], B = P[(front + 1) % n];
        const fl = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
        const dx = (B[0] - A[0]) / fl, dz = (B[1] - A[1]) / fl;
        const ix = dz, iz = -dx;                     // points into the house
        const ground = P.map(p => W.height(p[0], p[1]));
        const g0 = W.height((A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
        const low = Math.min(...ground) - 0.8;

        const depth = p => (p[0] - A[0]) * ix + (p[1] - A[1]) * iz;
        const ds = P.map(depth);
        const d0 = Math.min(...ds), d1 = Math.max(...ds), D = d1 - d0;
        const flat = own.roof ? st.roof === 'flat' : !!v.r || !!v.h;
        const mid = D < 5 ? d1 : (d0 + d1) / 2;
        const slope = flat ? 0 : Math.min(0.27, 2.6 / Math.max(mid - d0, 1));
        const parapet = flat ? 0.45 : 0;
        // The measured height is the top of the roof; a changed number of floors in the editor replaces it.
        const rise = slope * (D < 5 ? D : (d1 - d0) / 2) + parapet;
        const changed = own.floors && own.floors !== (v.f || defaults(b).floors) && !v.s;
        const H = changed ? g0 + own.floors * FLOOR_H + 0.4 : Math.max(g0 + v.tall - rise, Math.max(...ground) + 1.9);
        const floors = changed ? own.floors : v.f || Math.min(4, Math.max(1, Math.round((H - g0) / 3)));
        if (main) {
            b.top = H;
            b.front = { a: A, b: B, ground: g0 };
        }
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
            const s = { plaster: 3, rubble: 2.6 }[wall.mat] || 4;
            const kind = v.e[ring[i].edge];
            if (kind === 'x') continue;
            if (b.c && !v.s && kind !== 'p') {
                (st.base ? out.plaster : base).wall(p[0], p[1], q[0], q[1], low, f0, st.base ? 3 : s, st.base ? rgb(st.base, shade) : col.map(v => v * 0.8), f1);
                base.wall(p[0], p[1], q[0], q[1], f0, y0, s, col, y1, f1);
            } else {
                // Party walls too start at the ground: the map leaves slits between some houses.
                base.wall(p[0], p[1], q[0], q[1], low, y0, s, col, y1);
            }
        }

        // Roof
        const tileTint = [0.9, 0.85, 0.8];
        if (flat) {
            const holes = (v.h || []).map(toPoints);
            this.roofPart([P, ...holes], () => H, out.plaster, p => [p[0] / 3, p[1] / 3], v.q ? rgb('#' + v.q) : rgb('#c9a07c', shade));
            for (const h of holes) {
                const q = polygonArea(h) > 0 ? h.slice().reverse() : h;
                for (let i = 0; i < q.length; i++) {
                    const k = q[(i + 1) % q.length];
                    base.wall(q[i][0], q[i][1], k[0], k[1], low, H, 4, col);
                }
            }
        } else {
            const tile = [shade, shade * (0.95 + r() * 0.06), shade * 0.97];
            if (v.q) rgb('#' + v.q).forEach((c, i) => { tile[i] = Math.min(1.7, 0.2 + 0.8 * c / ROOF[i]); });
            const along = p => (p[0] - A[0]) * dx + (p[1] - A[1]) * dz;
            const len = Math.hypot(1, slope);
            this.roofPart([clip(P, p => mid - depth(p))], roofY, out.tiles, p => [along(p) / 1.8, -(depth(p) - d0) * len / 1.8], tile);
            if (mid < d1) this.roofPart([clip(P, p => depth(p) - mid)], roofY, out.tiles, p => [-along(p) / 1.8, (depth(p) - d1) * len / 1.8], tile);
        }
        if (!b.c || v.s) return;

        const [doorPart, doorWall] = this.doorEdge(b, st.face), door = doorPart === v ? doorWall : -1;
        if (main && !flat && r() < 0.5) {                    // chimney near the ridge
            const p = [v.center[0] + dx * (r() - 0.5) * fl * 0.5, v.center[1] + dz * (r() - 0.5) * fl * 0.5];
            if (inside(P, p[0], p[1])) {
                out.sills.box(p[0], roofY(p) - 0.3, p[1], 0.6, 1.25, 0.45, 4, col, Math.atan2(-dz, dx));
                out.eaves.box(p[0], roofY(p) + 0.95, p[1], 0.75, 0.08, 0.6, 1.8, tileTint, Math.atan2(-dz, dx));
            }
        }
        // Eaves, doors and windows
        for (let i = 0; i < n; i++) {
            if (!open(i)) continue;
            const p = P[i], q = P[(i + 1) % n];
            const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (l < 0.9) continue;
            const ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, nx = -uz, nz = ux;
            const parallel = Math.abs(ux * dx + uz * dz) > 0.94;
            if (!flat && parallel) {
                const y0 = roofY(p), y1 = roofY(q);
                if (Math.max(y0, y1) < H + 0.5) this.eave(out, p, q, nx, nz, y0, y1, slope, l, col, shade);
            }
            if (v.e[i] === 's' && l > 3 && H - g0 > 4.4) this.cable(out, p, l, ux, uz, nx, nz, roofY(p), r);
            if (v.e[i] === 's' ? l > 1.9 : l > 3.2) this.openings(b, v, st, floors, i, p, l, ux, uz, nx, nz, H, g0, i === door, out);
        }
    }

    eave(out, p, q, nx, nz, y0, y1, slope, l, col, shade) {
        const o = EAVE, drop = slope * o, t = 0.09;
        const a = [p[0] + nx * o, y0 - drop, p[1] + nz * o], b = [q[0] + nx * o, y1 - drop, q[1] + nz * o];
        const A = [p[0], y0, p[1]], B = [q[0], y1, q[1]];
        const T = out.eaves, c = [shade, shade, shade], dark = [shade * 0.55, shade * 0.5, shade * 0.45];
        const dn = v => [v[0], v[1] - t, v[2]];
        const u = l / 1.8, v = o / 1.8;
        T.quad(a, b, B, A, [0, 0], [u, 0], [u, v], [0, v], c);
        T.quad(dn(a), dn(b), b, a, [0, 0], [u, 0], [u, 0.05], [0, 0.05], c);
        T.quad(dn(A), dn(B), dn(b), dn(a), [0, 0.1], [u, 0.1], [u, 0], [0, 0], dark);
        T.tri(dn(a), a, A, [0, 0], [0, 0.05], [0.2, 0.05], dark);
        T.tri(dn(b), B, b, [0, 0], [0.2, 0.05], [0, 0.05], dark);
    }

    // The electricity cable every street front carries, and now and then a downpipe.
    cable(out, p, l, ux, uz, nx, nz, top, r) {
        const W = this.world, M = out.sills, dark = [0.13, 0.13, 0.13], n = Math.ceil(l / 5);
        const y = t => W.height(p[0] + ux * l * t, p[1] + uz * l * t) + 3.05;
        const at = (t, sag, up, o) => [p[0] + ux * l * t + nx * o, y(t) - sag + up, p[1] + uz * l * t + nz * o];
        for (let i = 0; i < n * 2; i++) {
            const a = i / (n * 2), b = (i + 1) / (n * 2), s0 = i % 2 ? 0.07 : 0, s1 = i % 2 ? 0 : 0.07;
            M.quad(at(a, s0, -0.013, 0.05), at(b, s1, -0.013, 0.05), at(b, s1, 0.013, 0.05), at(a, s0, 0.013, 0.05), [0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1], dark);
        }
        if (r() < 0.45) {
            const s = 0.18, x = p[0] + ux * s + nx * 0.07, z = p[1] + uz * s + nz * 0.07, g = W.height(x, z);
            const c = r() < 0.5 ? [0.62, 0.36, 0.24] : [0.5, 0.5, 0.48];
            M.box(x, g, z, 0.1, top - g, 0.1, 3, c, Math.atan2(-uz, ux));
        }
    }

    openings(b, v, st, floors, i, p, l, ux, uz, nx, nz, H, g0, isFront, out) {
        const W = this.world, r = rng(b.id + 'e' + i + 'v' + b.v.indexOf(v));
        const street = v.e[i] === 's';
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
            out.sills.box(m[0], m[1], m[2], w, h, d, 3, color, Math.atan2(-uz, ux));
        };
        const stone = rgb('#eedcb6', 0.95);
        const cols = Math.max(1, Math.round((l - 0.6) / 3.3));
        const gap = l / cols;
        const doorCol = isFront ? st.balcony ? cols >> 1 : Math.floor(r() * cols) : -1;
        const upper = floors > 2 && r() < 0.7;   // small attic windows under the roof ("porxo")
        const balcony = st.balcony && isFront ? cols >> 1 : isFront && street && floors > 1 && l > 5.5 && r() < 0.24 ? Math.floor(r() * cols) : -1;

        for (let c = 0; c < cols; c++) {
            const s = gap * (c + 0.5);
            const gy = W.height(p[0] + ux * s, p[1] + uz * s);
            if (st.attic && isFront) panel('attic', s, Math.min(H - 1.35, g0 + 2 * FLOOR_H + 0.2), 1.3, 1.0);
            for (let f = 0; f < floors; f++) {
                const y = g0 + f * FLOOR_H + 0.12;
                if (f === 0 && c === doorCol) {
                    const type = st.door;
                    const wide = type === 'garage' || type.startsWith('shop');
                    const w = Math.min(gap * 0.98, wide ? 3.2 : type.startsWith('portal') ? 3.1 : type === 'door' ? 2.1 : 2.0);
                    const h = Math.min(H - gy - 0.1, wide ? 2.95 : type.startsWith('portal') ? Math.min(3.1, w + 0.15) : 2.7);
                    panel(type === 'persiana' && brown ? 'persianaBrown' : type, s, gy, w, h, 0.035);
                    if (!wide) slab(s, gy - 0.35, w * 0.62, 0.45, 0.3, stone);
                    continue;
                }
                if (f === 0 && gy + 1.0 > y + 1.9) continue;          // the street climbs over this window
                if (!street && r() < 0.45) continue;
                if (f === 0 && r() < 0.18) continue;
                const wy = Math.max(y + 0.85, gy + 0.75);
                if (f > 0 && (f === floors - 1 && upper || wy + 1.75 > H)) {      // low top floor
                    if (y + 1.0 < H) panel('attic', s, Math.min(y + 0.75, H - 1.3), 1.25, 1.25);
                    continue;
                }
                if (wy + 1.75 > H + 0.1) continue;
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
