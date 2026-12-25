// Sant Pere parish church, modelled by hand on its real outline from photographs of the west front, the south
// side and the tower. Heights come from the laser survey: nave eaves 18.6 m and ridge 22.4 m, front 19.9 m with a
// 1.3 m balustrade, chapels and apse terrace 10.4 m, tower 31.7 m to the top cornice and 39.3 m to the tip.
import * as THREE from 'three';
import { Mesher, finer, rgb } from './build.js';
import { tileUV } from './textures.js';
import { toPoints } from './world.js';

const STONE = '#f1c98d';
const V = (...p) => new THREE.Vector2(...p);
const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

export function buildChurch(world, materials) {
    const b = world.data.buildings.find(k => k.k === 'church');
    const pts = toPoints(b.p);
    for (let i = 0; i < pts.length; i++) {
        const q = pts[(i + 1) % pts.length];
        world.addLine(pts[i][0], pts[i][1], q[0], q[1]);
    }

    // Local frame: x runs from the front (west) to the apse, z towards the south, origin at the front's south corner.
    const angle = Math.atan2(15.12, 47.99);
    const group = new THREE.Group();
    const ox = -130.4, oz = -66.0;
    const floor = Math.min(...pts.map(p => world.height(p[0], p[1])));
    const front = world.height(ox - 3, oz - 8);
    group.position.set(ox, front, oz);
    group.rotation.y = angle;
    const sink = floor - front - 1.5;

    const S = new Mesher(), T = new Mesher(), D = new Mesher(), O = new Mesher();
    const c = rgb(STONE), pale = rgb('#e9d0a0'), shadow = rgb('#b89c70'), iron = [0.04, 0.045, 0.05];
    const WID = 22.6, LEN = 47, CZ = -11.3;
    const H = 19.85, EAVES = 18.55, RIDGE = 22.4, LOW = 10.45;
    const REC = 2.7;                            // depth of the arcades
    const k = 4;

    westFront({ S, D, O, T }, { f: -0.95, cz: CZ, WID, H, sink, c, pale, shadow, k });

    // --- long sides: plain chapel wall below, deep arches between square piers above
    const bays = 7, bay = (LEN - 1.2) / bays;
    const pipe = rgb('#8d9298');
    for (const side of [1, -1]) {
        const z0 = side > 0 ? 0 : -WID;
        const inner = z0 - side * REC;
        const out = side > 0 ? at(0, 0, z0) : new THREE.Matrix4().makeRotationY(Math.PI).setPosition(LEN + 0.6, 0, z0);
        const wall = (z, y0, y1, col) => (side > 0 ? S.wall(0, z, LEN, z, y0, y1, k, col) : S.wall(LEN, z, 0, z, y0, y1, k, col));
        wall(z0, sink, LOW, c);
        wall(inner, LOW, EAVES, c);
        S.box(LEN / 2, LOW - 0.25, z0 - side * REC / 2 + side * 0.14, LEN, 0.25, REC, k, pale);
        S.box(LEN / 2, EAVES - 0.2, z0 - side * REC / 2, LEN, 0.2, REC, k, shadow);
        S.box(LEN / 2, 1.1, z0 + side * 0.05, LEN, 0.2, 0.14, k, shadow);       // foot of the wall
        // Arcade: one wall with seven round-headed openings
        const s = new THREE.Shape([V(0.6, LOW), V(LEN, LOW), V(LEN, EAVES), V(0.6, EAVES)]);
        const rad = bay / 2 - 0.65;
        for (let i = 0; i < bays; i++) {
            const m = 0.9 + bay * (i + 0.5);
            const h = new THREE.Path();
            h.moveTo(m - rad, LOW + 0.05);
            h.lineTo(m - rad, EAVES - rad - 0.8);
            h.absarc(m, EAVES - rad - 0.8, rad, Math.PI, 0, true);
            h.lineTo(m + rad, LOW + 0.05);
            h.closePath();
            s.holes.push(h);
        }
        S.add(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, -0.5), out, c, k);
        for (let i = 0; i <= bays; i++) {
            const m = 0.9 + bay * i;
            const x = Math.min(Math.max(side > 0 ? m : LEN + 0.6 - m, 0.8), LEN - 0.5);
            S.box(x, LOW, z0 - side * REC / 2, 1.2, EAVES - LOW - 0.1, REC, k, c);
            S.box(x, LOW + 3.6, z0 - side * REC / 2 + side * 0.06, 1.36, 0.2, REC, k, pale);   // moulding half-way up the pier
            if (side > 0 && (i === 1 || i === 4)) {                                  // rain pipes
                S.prism(x, 0, z0 + 0.12, 0.07, 0.07, LOW, 6, k, pipe);
                S.prism(x, LOW, z0 + 0.12, 0.07, 0.07, EAVES - LOW, 6, k, pipe);
            }
        }
        // String course half-way up, broken by the south doorway, and the row of little spouts under the cornice
        const door = 0.9 + bay * 2.5, y = 5.35;
        for (const [a, e] of side > 0 ? [[0, door - 2.6], [door + 2.6, LEN]] : [[0, LEN]]) S.box((a + e) / 2, y, z0 + side * 0.04, e - a, 0.2, 0.2, k, pale);
        for (let x = 1.9; x < LEN; x += bay / 3) {
            if (side < 0 && x > 19 && x < 31 || side > 0 && Math.abs(x - door) < 1.6) continue;
            S.box(x, LOW - 1.15, z0 + side * 0.25, 0.18, 0.16, 0.5, k, shadow);
        }
    }
    // Last two recesses on the south side: a blind arched window, then a large glazed one
    {
        const s = new THREE.Shape(), x = 0.9 + bay * 5.5;
        s.moveTo(-1.05, 0); s.lineTo(1.05, 0); s.lineTo(1.05, 3); s.quadraticCurveTo(1.0, 4.1, 0, 4.5); s.quadraticCurveTo(-1.0, 4.1, -1.05, 3); s.closePath();
        S.add(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }), at(x, LOW + 1.1, -REC), shadow, k);
        const g = 0.9 + bay * 6.5;
        D.box(g, LOW + 1.6, -REC + 0.02, 3.2, 3.6, 0.06, 1, [0.32, 0.36, 0.38]);
        for (const o of [-1.6, -0.53, 0.53, 1.6]) S.box(g + o, LOW + 1.6, -REC + 0.06, 0.08, 3.6, 0.08, k, rgb('#d9d6cc'));
        for (const o of [0, 1.8, 3.55]) S.box(g, LOW + 1.6 + o, -REC + 0.06, 3.2, 0.08, 0.08, k, rgb('#d9d6cc'));
    }

    // --- east end of the nave, the terrace with its pierced parapet around it, and the lower rooms to the north
    const walls = (M, p, y0, y1, col, close = true) => {
        for (let i = 0; i < p.length - (close ? 0 : 1); i++) M.wall(...p[i], ...p[(i + 1) % p.length], y0, y1, k, col);
    };
    const lid = (p, y, col) => S.add(new THREE.ShapeGeometry(new THREE.Shape(p.map(q => V(q[0], -q[1])))).rotateX(-Math.PI / 2), at(0, y, 0), col, k);
    const end = [[LEN, 0], [LEN, -4.6], [49.2, -7.6], [49.2, -15.6], [LEN + 0.2, -20], [LEN, -WID]];
    walls(S, end, sink, EAVES + 0.3, c, false);
    const terrace = [[46.6, 0], [53.7, 0.2], [57.8, -4.4], [56.2, -6.3], [53.4, -17], [51.6, -18.6], [49.8, -20.2], [48.2, -22.6], [46.6, -22.6]];
    walls(S, terrace, sink, LOW, c);
    lid(terrace, LOW, shadow);
    for (const [i, stop] of [[0, 3], [4, 8]]) for (let j = i; j < stop; j++) parapet(S, terrace[j], terrace[j + 1], LOW, pale, c, k);
    for (let j = 0; j < 3; j++) {                // the string course and the cornice run on around the corner
        const [p, q] = [terrace[j], terrace[j + 1]], a = Math.atan2(p[1] - q[1], q[0] - p[0]), l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        for (const y of [5.35, LOW - 0.25]) S.box((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, l + 0.2, 0.22, 0.3, k, pale, a);
    }
    const rooms = [[48.4, -22.7], [51.6, -18.5], [54.1, -18.9], [53.3, -22.4], [52.6, -27.4], [48.9, -27.4]];
    walls(S, rooms, sink, 3.8, c);
    lid(rooms, 3.8, shadow);

    // --- low pitched roof, following the slanted corners of the east end
    const e = 0.55, rise = (RIDGE - EAVES) / (WID / 2 + e);
    const yAt = z => RIDGE - Math.abs(z - CZ) * rise;
    for (const side of [1, -1]) {
        const far = CZ + side * (WID / 2 + e), P = (x, z) => [x, yAt(z), z], uv = q => [q[0] / 1.8, Math.abs(q[2] - CZ) / 1.8];
        const a = P(0.4, far), g = P(LEN + 0.4, far), h = P(LEN + 0.4, CZ + side * 6.8), i = P(49.5, CZ + side * 3.8), j = P(49.5, CZ), m = P(0.4, CZ);
        for (const [p, q, r] of [[a, g, h], [a, h, i], [a, i, j], [a, j, m]]) {
            if (side > 0) T.tri(p, q, r, uv(p), uv(q), uv(r), [1, 1, 1]);
            else T.tri(p, r, q, uv(p), uv(r), uv(q), [1, 1, 1]);
        }
        S.box(LEN / 2, EAVES - 0.32, side > 0 ? 0.12 : -WID - 0.12, LEN, 0.3, 0.6, k, pale);
        S.box(LEN / 2, yAt(far) - 0.12, far, LEN - 0.4, 0.12, 0.14, k, pipe);        // gutter
    }
    S.tri([49.19, EAVES, -7.6], [49.19, EAVES, -15.6], [49.19, RIDGE - 0.1, CZ], [0, 0], [2, 0], [1, 0.8], c);
    S.tri([LEN, EAVES, 0], [49.2, EAVES, -7.6], [49.2, yAt(-7.6) - 0.05, -7.6], [0, 0], [2, 0], [2, 0.6], c);
    S.tri([49.2, EAVES, -15.6], [LEN, EAVES, -WID], [49.2, yAt(-15.6) - 0.05, -15.6], [0, 0], [2, 0], [0, 0.6], c);

    // --- sacristy on the north side: a high gabled block and a lower strip in front of it
    {
        const x0 = 19.9, x1 = 29.7, z0 = -30.1, low = 15.2, top = 16.2, m = (x0 + x1) / 2, col = [1, 1, 1];
        S.box(m, sink, (z0 - WID) / 2, x1 - x0, low - sink, -WID - z0, k, c);
        T.quad([x0 - 0.3, low, -WID], [m, top, -WID], [m, top, z0 - 0.3], [x0 - 0.3, low, z0 - 0.3], [0, 0], [0, 3], [4, 3], [4, 0], col);
        T.quad([m, top, -WID], [x1 + 0.3, low, -WID], [x1 + 0.3, low, z0 - 0.3], [m, top, z0 - 0.3], [0, 3], [0, 0], [4, 0], [4, 3], col);
        S.tri([x1, low, z0], [x0, low, z0], [m, top - 0.03, z0], [0, 0], [2, 0], [1, 0.3], c);
        S.box((20 + 28.4) / 2, sink, -32, 8.4, 10.1 - sink, 3.8, k, c);
        T.quad([28.7, 10.1, -34.1], [19.7, 10.1, -34.1], [19.7, 11, z0], [28.7, 11, z0], [0, 0], [5, 0], [5, 2], [0, 2], col);
    }

    tower(S, D, sink, c, pale, k);

    // --- south doorway towards the square, with its white frame, crockets, shields and the statue in the arch
    southDoor(S, D, O, at(0.9 + bay * 2.5, 0, 0.02), c, pale, shadow, k);
    S.box(0.9 + bay * 2.5, sink, 1.0, 5.4, -sink + 0.1, 2.0, k, pale);
    S.box(0.9 + bay * 3.05, 1.7, 0.06, 1.0, 1.5, 0.08, k, rgb('#e9e2cf'));            // stone tablet beside it
    for (const x of [0.9 + bay * 3.45, 0.9 + bay * 5.6, 0.9 + bay * 1.2]) {            // wall lanterns
        D.box(x, 4.5, 0.35, 0.05, 0.05, 0.7, 1, iron);
        D.prism(x, 3.95, 0.62, 0.1, 0.19, 0.42, 6, 1, [0.55, 0.52, 0.42]);
        D.prism(x, 4.37, 0.62, 0.23, 0.04, 0.2, 6, 1, iron);
    }

    for (const [m, mat] of [[S, 'stone'], [T, 'tiles'], [D, 'dark'], [O, 'openings']]) {
        if (!m.empty) { const q = m.mesh(materials[mat]); q.matrixAutoUpdate = true; if (mat === 'stone') finer(q); group.add(q); }
    }
    // The tower stands on the ground with its own collision outline inside the church walls.
    return group;
}

// A wooden door of two panelled leaves.
function leaves(w, h) {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, [u0, u1, v0, v1] = tileUV('panelled');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0);
    return g;
}

// The pierced balustrade: a rail over a row of four-leaved openings between small posts.
function pierced(S, m, len, h, step, pale, c, k) {
    const n = Math.max(1, Math.round(len / step)), w = len / n;
    const s = new THREE.Shape([V(0, 0), V(len, 0), V(len, h), V(0, h)]);
    const r = Math.min(w, h) * 0.15;
    for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * w, y = h * 0.5, p = new THREE.Path();
        for (let j = 0; j <= 24; j++) {
            const a = j / 24 * Math.PI * 2, q = r * (1.45 + 0.75 * Math.abs(Math.cos(2 * a)));
            p[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q);
        }
        s.holes.push(p);
    }
    S.add(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }).translate(0, 0, -0.08), m, c, k);
    S.add(new THREE.BoxGeometry(len, 0.18, 0.36).translate(len / 2, h + 0.09, 0), m, pale, k);
    S.add(new THREE.BoxGeometry(len, 0.12, 0.3).translate(len / 2, 0.06, 0), m, pale, k);
}

function parapet(S, p, q, y, pale, c, k) {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    pierced(S, new THREE.Matrix4().makeRotationY(Math.atan2(p[1] - q[1], q[0] - p[0])).setPosition(p[0], y, p[1]), len, 0.85, 0.95, pale, c, k);
}

function westFront({ S, D, O, T }, { f, cz, WID, H, sink, c, pale, shadow, k }) {
    // In this frame x runs along the front to the right (south), y up, z out of the wall, origin under the rose.
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)).setPosition(f, 0, cz);
    const half = WID / 2, cy = 15.35, R = 2.75, r = 1.42, deep = 1.7;
    const plate = (shape, z0, d, col) => S.add(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, z0), m, col, k);
    const slab = (x, y, w, h, z, d, col, M = S) => M.add(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), m, col, k);

    // Main wall with the round window and the toothed gap left by a doorway that was never finished
    const gap = [];
    for (let y = 0.9, i = 0; y < 8.3; y += 0.34, i++) gap.push([2.75 + (i % 2 ? 0.14 : 0), y], [2.75 + (i % 2 ? 0.14 : 0), y + 0.34]);
    for (const [x, y0, y1] of [[2.7, 8.4, 8.66], [2.36, 8.66, 8.96], [2.17, 8.96, 9.2], [1.85, 9.2, 9.47], [1.48, 9.47, 9.79], [1.11, 9.79, 10.03], [0.79, 10.03, 10.27], [0.46, 10.27, 10.65]]) gap.push([x, y0], [x, y1]);
    const hole = [[2.75, 0.02], [2.75, 0.9], ...gap];
    const face = new THREE.Shape([V(-half, sink), V(half, sink), V(half, H), V(-half, H)]);
    face.holes.push(new THREE.Path().absellipse(0, cy, R, R, 0, Math.PI * 2, true));
    face.holes.push(new THREE.Path([...hole.map(p => V(...p)), ...hole.map(p => V(-p[0], p[1])).reverse()]));
    for (const x of [-4.65, 4.65]) face.holes.push(new THREE.Path().absellipse(x, 8.95, 0.42, 0.42, 0, Math.PI * 2, true));
    S.add(new THREE.ExtrudeGeometry(face, { depth: 0.34, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -0.34), m, c, k);
    for (const x of [-4.65, 4.65]) {                       // two small blind roundels
        slab(x, 8.4, 1.1, 1.1, -0.36, 0.04, shadow);
        S.add(new THREE.RingGeometry(0.42, 0.58, 24).translate(x, 8.95, 0.02), m, pale, k);
    }
    for (const x of [-1, 1]) slab(x * 7.2, 0, 8.1, 1.5, 0.04, 0.12, shadow);   // rougher foot of the wall

    // Inside the gap: plastered wall, pointed arch with a niche, a flatter arch below, the framed door
    slab(0, sink, 5.9, 5.3 - sink, -0.36, 0.06, rgb('#ffe9c4'));
    slab(0, 5.3, 5.9, 5.4, -0.36, 0.06, rgb('#d9b881'));
    const lancet = (w, spring, top) => {
        const q = [];
        for (let i = 0; i <= 14; i++) { const t = i / 14; q.push([w * Math.cos(t * Math.PI / 2) ** 0.86, spring + (top - spring) * Math.sin(t * Math.PI / 2) ** 1.08]); }
        return q;
    };
    const arch = (w0, s0, t0, w1, s1, t1, foot) => {
        const a = lancet(w0, s0, t0), i = lancet(w1, s1, t1);
        const right = [[w0, foot], ...a], left = right.slice(0, -1).reverse().map(p => [-p[0], p[1]]);
        const inr = [[w1, foot], ...i], inl = inr.slice(0, -1).reverse().map(p => [-p[0], p[1]]);
        return new THREE.Shape([...right, ...left, ...[...inr, ...inl].reverse()].map(p => V(...p)));
    };
    plate(arch(2.72, 6.6, 10.35, 2.34, 6.6, 9.8, 5.2), -0.33, 0.2, c);
    {
        const s = new THREE.Shape(), n = new THREE.Path();
        s.absarc(0, 4.55, 2.62, 0.27, Math.PI - 0.27, false); s.absarc(0, 4.15, 2.08, Math.PI - 0.53, 0.53, true); s.closePath();
        plate(s, -0.33, 0.14, c);
        n.moveTo(0.7, 7.1); n.lineTo(0.7, 8.8); n.absarc(0, 8.8, 0.7, 0, Math.PI, false); n.lineTo(-0.7, 7.1); n.closePath();
        S.add(new THREE.ShapeGeometry(new THREE.Shape(n.getPoints(12))).translate(0, 0, -0.32), m, shadow, k);
        const rim = new THREE.Shape(); rim.moveTo(0.86, 7.0); rim.lineTo(0.86, 8.8); rim.absarc(0, 8.8, 0.86, 0, Math.PI, false); rim.lineTo(-0.86, 7.0); rim.closePath();
        rim.holes.push(new THREE.Path(n.getPoints(12)));
        plate(rim, -0.33, 0.12, c);
    }
    for (const x of [-1.48, 1.48]) { slab(x, 0, 0.46, 4.98, -0.2, 0.26, pale); slab(x * 1.03, 0, 0.62, 0.95, -0.18, 0.3, pale); }
    slab(0, 4.55, 3.42, 0.46, -0.2, 0.26, pale);
    slab(0, 4.86, 1.5, 0.14, -0.16, 0.28, pale);
    O.add(leaves(2.5, 4.55).translate(0, 2.275, -0.27), m, [0.3, 0.2, 0.15]);
    for (const x of [-0.62, -0.32, 0.32, 0.62]) D.add(new THREE.SphereGeometry(0.055, 8, 6).translate(x, 1.4, -0.24), m, [0.75, 0.55, 0.2]);
    slab(0, -0.32, 4.2, 0.36, 0.2, 1.0, pale);

    // Splayed round window with its stone tracery
    const seg = 48;
    const p = (rad, t, z) => new THREE.Vector3(Math.cos(t) * rad, cy + Math.sin(t) * rad, z).applyMatrix4(m).toArray();
    for (let i = 0; i < seg; i++) {
        const a = i / seg * Math.PI * 2, e = (i + 1) / seg * Math.PI * 2;
        const ring = (r0, z0, r1, z1, col) => S.quad(p(r0, a, z0), p(r0, e, z0), p(r1, e, z1), p(r1, a, z1), [i / 8, 0], [(i + 1) / 8, 0], [(i + 1) / 8, 0.4], [i / 8, 0.4], col);
        ring(R + 0.42, 0.1, R, 0.1, pale);
        ring(R + 0.42, 0, R + 0.42, 0.1, pale);
        ring(R, 0.1, R - 0.12, -0.35, c);
        ring(R - 0.12, -0.35, R - 0.3, -0.35, pale);
        ring(R - 0.3, -0.35, r + 0.14, -deep, c);
        ring(r + 0.14, -deep, r - 0.02, -deep - 0.1, pale);
        const y = Math.sin(a), up = cy + y * (R + 0.5);
        if (up > 14.9 && up < cy + R + 0.6 && y > -0.2) {                   // hood mould over it
            const w = new THREE.Matrix4().makeRotationZ(a + Math.PI / 2 + Math.PI / seg).setPosition(Math.cos(a + Math.PI / seg) * (R + 0.5), cy + Math.sin(a + Math.PI / seg) * (R + 0.5), 0.1);
            S.add(new THREE.BoxGeometry((R + 0.6) * Math.PI * 2 / seg, 0.18, 0.26), m.clone().multiply(w), pale, k);
        }
    }
    D.add(new THREE.CircleGeometry(r, 24).translate(0, cy, -deep - 0.4), m, [0.02, 0.025, 0.035]);
    const lace = new THREE.Shape();
    lace.absarc(0, cy, r, 0, Math.PI * 2, false);
    const petal = (rad, w, h, t) => {
        const q = new THREE.Path();
        for (let j = 0; j < 12; j++) {
            const a = j / 12 * Math.PI * 2, x = Math.cos(a) * h, y = Math.sin(a) * w * (1 - 0.35 * Math.cos(a) * (rad < 0.6 ? -1 : 1));
            const u = Math.cos(t) * (rad + x) - Math.sin(t) * y, v = Math.sin(t) * (rad + x) + Math.cos(t) * y;
            q[j ? 'lineTo' : 'moveTo'](u, cy + v);
        }
        q.closePath();
        lace.holes.push(q);
    };
    const eye = new THREE.Path(); eye.absarc(0, cy, 0.12, 0, Math.PI * 2, true); lace.holes.push(eye);
    for (let i = 0; i < 12; i++) petal(0.33, 0.055, 0.14, (i + 0.5) / 12 * Math.PI * 2);
    for (let i = 0; i < 8; i++) petal(0.66, 0.13, 0.13, (i + 0.5) / 8 * Math.PI * 2);
    for (let i = 0; i < 16; i++) petal(0.94, 0.05, 0.07, i / 16 * Math.PI * 2);
    plate(lace, -deep - 0.2, 0.16, pale);

    // String courses: the lowest stops at the doorway, the third climbs over the round window
    const band = (y, x0, x1) => slab((x0 + x1) / 2, y - 0.12, x1 - x0, 0.24, 0.06, 0.26, pale);
    for (const s of [-1, 1]) {
        const g = (a, e, y) => band(y, Math.min(s * a, s * e), Math.max(s * a, s * e));
        g(2.85, half, 6.54); g(3.28, half, 14.95); g(1.35, half, 18.35);
    }
    band(11.16, -half, half);
    slab(0, H - 0.3, WID, 0.3, 0.12, 0.45, pale);
    pierced(S, m.clone().multiply(at(-half + 1, H, 0.1)), WID - 2, 1.12, 0.57, pale, c, k);

    // Walkway behind the balustrade and the wall that closes it towards the roof
    S.box(f + 1.05, H - 0.1, cz, 2.1, 0.1, WID, k, shadow);
    S.box(f + 2.1, 17, cz, 0.3, H + 1.3 - 17, WID, k, c);
    for (const z of [cz - half, cz + half]) S.box(f + 1.05, sink, z, 2.1, H - sink, 0.1, k, c);

    // Corner turrets
    for (const z of [cz - half + 0.2, cz + half - 0.2]) {
        S.prism(f + 0.5, sink, z, 1.4, 1.35, H - sink + 0.1, 8, k, c, Math.PI / 8);
        for (const y of [6.42, 11.04, 14.83, 18.23, H - 0.25]) S.prism(f + 0.5, y, z, 1.5, 1.5, 0.25, 8, k, pale, Math.PI / 8);
        for (let i = 0; i < 8; i++) {
            const a = (i + 0.5) * Math.PI / 4;
            S.box(f + 0.5 + Math.cos(a) * 1.2, H, z + Math.sin(a) * 1.2, 0.26, 1.15, 0.26, k, pale, -a);
        }
        S.prism(f + 0.5, H + 1.1, z, 1.42, 1.42, 0.22, 8, k, pale, Math.PI / 8);
    }
}

// The doorway in the south wall. m: x to the right, y up, z out of the wall.
function southDoor(S, D, O, m, c, pale, shadow, k) {
    const add = (g, col) => S.add(g, m, col, k);
    const frame = [[-2.55, 0], [2.55, 0], [2.55, 8.5], [0.85, 8.5], [0.85, 9.65], [-0.85, 9.65], [-0.85, 8.5], [-2.55, 8.5]].map(p => V(...p));
    const curve = (w, s, t) => {
        const q = [];
        for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; q.push([w * Math.cos(a) ** 0.9, s + (t - s) * Math.sin(a)]); }
        return q;
    };
    const arch = (w, s, t) => { const q = curve(w, s, t); return [[w, 0.02], ...q, ...q.slice(0, -1).reverse().map(p => [-p[0], p[1]]), [-w, 0.02]].map(p => V(...p)); };
    const steps = [[1.95, 7.0], [1.75, 6.75], [1.55, 6.5], [1.35, 6.25]];
    let out = frame;
    steps.forEach(([w, t], i) => {                 // the frame, then ever deeper mouldings of the arch
        const s = new THREE.Shape(out), next = arch(w, 4.0, t);
        s.holes.push(new THREE.Path(next));
        add(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }).translate(0, 0, 0.42 - i * 0.12), i % 2 ? c : pale);
        out = next;
    });
    add(new THREE.ShapeGeometry(new THREE.Shape(out)).translate(0, 0, 0.06), shadow);
    const edge = (x0, y0, x1, y1) => {
        const l = Math.hypot(x1 - x0, y1 - y0);
        add(new THREE.BoxGeometry(l + 0.16, 0.16, 0.3).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, 0.55), shadow);
    };
    for (let i = 1; i < frame.length; i++) edge(frame[i].x, frame[i].y, frame[(i + 1) % frame.length].x, frame[(i + 1) % frame.length].y);
    const leaf = curve(2.12, 4.0, 7.2);
    for (let i = 0; i < leaf.length; i++) for (const s of [-1, 1]) add(new THREE.DodecahedronGeometry(0.13).translate(s * leaf[i][0], leaf[i][1], 0.66), shadow);
    // Finial with a crown, a shield on each side
    add(new THREE.CylinderGeometry(0.08, 0.1, 0.7, 8).translate(0, 7.55, 0.68), pale);
    add(new THREE.CylinderGeometry(0.34, 0.2, 0.34, 8).translate(0, 8.05, 0.68), shadow);
    add(new THREE.SphereGeometry(0.16, 8, 6).translate(0, 8.4, 0.68), shadow);
    const shield = new THREE.Shape([V(-0.25, 0.3), V(0.25, 0.3), V(0.23, -0.08), V(0, -0.38), V(-0.23, -0.08)]);
    for (const x of [-1.85, 1.85]) add(new THREE.ExtrudeGeometry(shield, { depth: 0.1, bevelEnabled: false }).translate(x, 7.6, 0.62), shadow);
    // Doors, lintel, the statue on its bracket
    O.add(leaves(2.1, 3.1).translate(0, 1.55, 0.1), m, [0.3, 0.2, 0.15]);
    add(new THREE.BoxGeometry(2.7, 0.28, 0.34).translate(0, 3.24, 0.2), pale);
    add(new THREE.BoxGeometry(0.6, 0.22, 0.4).translate(0, 3.6, 0.24), pale);
    add(new THREE.CylinderGeometry(0.16, 0.27, 1.25, 10).translate(0, 4.33, 0.26), rgb('#fbe6be'));
    add(new THREE.SphereGeometry(0.15, 10, 8).translate(0, 5.08, 0.28), rgb('#fbe6be'));
    for (const x of [-0.7, 0.7]) D.add(new THREE.CircleGeometry(0.16, 10).translate(x, 4.55, 0.08), m, [0.12, 0.09, 0.06]);
}

// Bell tower on a stretched six-sided plan: two wide faces to the west and east, four narrower ones.
function tower(S, D, sink, c, pale, k) {
    const plan = [[50.2, -7.8], [53.6, -6.2], [56.9, -8.0], [56.9, -15.5], [53.4, -17.2], [50.0, -15.7]];
    const mid = plan.reduce((q, p) => [q[0] + p[0] / 6, q[1] + p[1] / 6], [0, 0]);
    const grow = d => plan.map(p => { const l = Math.hypot(p[0] - mid[0], p[1] - mid[1]); return [p[0] + (p[0] - mid[0]) / l * d, p[1] + (p[1] - mid[1]) / l * d]; });
    const block = (p, y0, y1, col) => {
        for (let i = 0; i < p.length; i++) S.wall(...p[i], ...p[(i + 1) % p.length], y0, y1, k, col);
        for (const [y, flip] of [[y0, 1], [y1, 0]]) {
            const g = new THREE.ShapeGeometry(new THREE.Shape(p.map(q => V(q[0], flip ? q[1] : -q[1])))).rotateX(flip ? Math.PI / 2 : -Math.PI / 2);
            S.add(g, at(0, y, 0), col, k);
        }
    };
    const FOOT = 21.7, MIDDLE = 26.6, TOP = 31.7;
    block(grow(0.12), sink, 12.8, c);
    block(grow(0.06), 12.8, 17.2, c);
    block(plan, 17.2, TOP, c);
    for (const y of [12.7, 17.1]) block(grow(0.24), y, y + 0.22, pale);
    const cornice = (y, h, d) => { for (let i = 0; i < 3; i++) block(grow(d * (i + 1) / 3), y - h * (3 - i) / 3, y - h * (2 - i) / 3, i === 1 ? c : pale); };
    cornice(FOOT, 0.55, 0.65);
    cornice(MIDDLE, 0.5, 0.5);
    cornice(TOP, 1.1, 0.95);

    // One face at a time: arched openings, two on the wide faces and one on the narrow ones
    for (let i = 0; i < 6; i++) {
        const [p, q] = [plan[i], plan[(i + 1) % 6]], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const m = new THREE.Matrix4().makeRotationY(Math.atan2(p[1] - q[1], q[0] - p[0])).setPosition((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2);
        for (const x of len > 5 ? [-0.98, 0.98] : [0]) for (const [y, h, low] of [[FOOT + 0.15, 3.35, 1], [MIDDLE + 0.2, 2.95, 0]]) {
            const w = 0.56, s = new THREE.Shape();
            s.moveTo(-w, y); s.lineTo(w, y); s.lineTo(w, y + h - w); s.absarc(0, y + h - w, w, 0, Math.PI, false); s.closePath();
            D.add(new THREE.ShapeGeometry(s, 10).translate(x, 0, 0.02), m, [0.03, 0.025, 0.02]);
            const e = new THREE.Shape();
            e.moveTo(-w - 0.2, y - 0.1); e.lineTo(w + 0.2, y - 0.1); e.lineTo(w + 0.2, y + h - w); e.absarc(0, y + h - w, w + 0.2, 0, Math.PI, false); e.closePath();
            e.holes.push(new THREE.Path(s.getPoints(10)));
            S.add(new THREE.ExtrudeGeometry(e, { depth: 0.12, bevelEnabled: false, curveSegments: 10 }).translate(x, 0, 0), m, c, k);
            for (const o of [-1, 1]) S.add(new THREE.BoxGeometry(0.42, 0.13, 0.24).translate(x + o * (w + 0.2), y + h - w, 0.08), m, pale, k);
            if (low) {                                 // little pierced balustrade at the foot
                S.add(new THREE.BoxGeometry(w * 2, 0.24, 0.12).translate(x, y + 0.78, 0.06), m, pale, k);
                for (const o of [-0.5, -0.17, 0.17, 0.5]) S.add(new THREE.BoxGeometry(0.12, 0.68, 0.12).translate(x + o, y + 0.34, 0.06), m, pale, k);
            }
        }
        if (len > 5) for (const y of [14.2, 18.4]) D.add(new THREE.PlaneGeometry(0.18, 0.95).translate(0, y, 0.2), m, [0.03, 0.025, 0.02]);
    }

    // Set-back storey, four-sided roof of brown stone, and the round stair turret at the north corner
    const inner = [[51.8, -9.1], [53.7, -8.6], [55.3, -9.4], [55.2, -14.2], [54.2, -15.2], [51.0, -14.6], [50.5, -13.6], [50.5, -9.8]];
    block(inner, TOP, 33.9, c);
    block(inner.map(p => [mid[0] + (p[0] - mid[0]) * 1.06, mid[1] + (p[1] - mid[1]) * 1.04]), 33.9, 34.2, pale);
    const base = [[50.7, -8.7], [54.9, -8.7], [54.9, -14.3], [50.7, -14.3]], top = [[52.4, -11.1], [52.95, -11.1], [52.95, -11.8], [52.4, -11.8]], brown = rgb('#c9a273');
    for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, P = (p, y) => [p[0], y, p[1]];
        S.quad(P(base[i], 34.2), P(base[j], 34.2), P(top[j], 38.9), P(top[i], 38.9), [0, 0], [1.4, 0], [0.8, 1.4], [0.6, 1.4], brown);
    }
    S.box(52.68, 38.85, -11.45, 0.85, 0.2, 0.95, k, pale);
    D.box(52.68, 39, -11.45, 0.05, 4.2, 0.05, 1, [0.12, 0.12, 0.12]);
    S.prism(54.2, TOP, -14.9, 0.95, 0.95, 3.1, 12, k, c);
    S.prism(54.2, TOP + 3.1, -14.9, 1.12, 1.12, 0.2, 12, k, pale);
    S.prism(54.2, TOP + 3.3, -14.9, 0.9, 0.35, 0.55, 12, k, c);
    S.prism(54.2, TOP + 3.85, -14.9, 0.14, 0.05, 0.6, 8, k, pale);
}
