// Sant Pere parish church, modelled by hand on its real outline from photographs of the west front, the south
// side and the tower. Heights come from the laser survey: nave eaves 18.6 m and ridge 22.4 m, front 19.9 m with a
// 1.3 m balustrade, chapels and apse terrace 10.4 m, tower 31.7 m to the top cornice and 39.3 m to the tip.
import * as THREE from 'three';
import { Mesher, finer, rgb } from './build.js';
import { tileUV } from './textures.js';
import { toPoints } from './world.js';
import { ground } from './inside.js';

const STONE = '#f0c899';
const V = (...p) => new THREE.Vector2(...p);
const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

export function buildChurch(world, materials) {
    const b = world.data.buildings.find(k => k.k === 'church');
    const pts = toPoints(b.p);

    // Local frame: x runs from the front (west) to the apse, z towards the south, origin at the front's south corner.
    const angle = Math.atan2(15.12, 47.99);
    const group = new THREE.Group();
    const ox = -130.4, oz = -66.0;
    const floor = Math.min(...pts.map(p => world.height(p[0], p[1])));
    const front = world.height(ox - 3, oz - 8);
    group.position.set(ox, front, oz);
    group.rotation.y = angle;
    const sink = floor - front - 1.5;
    // The outline stops feet, except at the two doorways: [side, middle, half width] in the local frame
    const { back, line } = ground(world, group);
    pts.forEach((p, i) => {
        const a = back(...p), e = back(...pts[(i + 1) % pts.length]);
        const cut = (axis, m, w) => {
            const s = Math.sign(e[axis] - a[axis]), t = q => (q - a[axis]) / (e[axis] - a[axis]), P = q => [a[0] + (e[0] - a[0]) * t(q), a[1] + (e[1] - a[1]) * t(q)];
            line(...a, ...P(m - s * w)); line(...P(m + s * w), ...e);
        };
        if (Math.abs(a[1] - e[1]) > 15 && a[0] < 0) cut(1, -11.3, 1.25);
        else if (Math.abs(a[0] - e[0]) > 40 && a[1] > -5) cut(0, 0.9 + 6.19 * 3.5, 1.64);
        else line(...a, ...e);
    });

    const S = new Mesher(), T = new Mesher(), D = new Mesher(), O = new Mesher(), L = new Mesher();
    const c = rgb(STONE), pale = rgb('#e8d0a9'), shadow = rgb('#b69c78'), iron = [0.04, 0.045, 0.05], dim = rgb('#c9a67c');
    const WID = 22.6, LEN = 47, CZ = -11.3;
    const H = 19.85, EAVES = 18.55, RIDGE = 22.4, LOW = 10.45;
    const REC = 2.7;                            // depth of the arcades
    const k = 4;

    westFront({ S, D, O, T }, { f: -0.95, cz: CZ, WID, H, sink, c, pale, shadow, k });

    // --- long sides: plain chapel wall below, deep arches between square piers above
    // Seven bays of the nave and a short piece of the presbytery. The south doorway is in the fourth, opposite the Roser chapel.
    const bays = 7, bay = 6.19, door = 0.9 + bay * 3.5;
    const pipe = rgb('#8d9298');
    for (const side of [1, -1]) {
        const z0 = side > 0 ? 0 : -WID;
        const inner = z0 - side * REC;
        const out = side > 0 ? at(0, 0, z0) : new THREE.Matrix4().makeRotationY(Math.PI).setPosition(LEN + 0.6, 0, z0);
        const wall = (z, y0, y1, col) => (side > 0 ? S.wall(0, z, LEN, z, y0, y1, k, col) : S.wall(LEN, z, 0, z, y0, y1, k, col));
        if (side > 0) {                          // the south doorway fills its own piece of the wall
            const d = door;
            S.wall(0, z0, d - 2.9, z0, sink, LOW, k, c);
            S.wall(d + 2.9, z0, LEN, z0, sink, LOW, k, c);
        } else {                                 // none where the Roser chapel stands against it, which one can walk into
            S.wall(LEN, z0, 29, z0, sink, LOW, k, c);
            S.wall(18.3, z0, 0, z0, sink, LOW, k, c);
        }
        wall(inner, LOW, EAVES, dim);                                            // little light reaches the back of the recesses
        // [middle, radius] of the arches and the middles of the piers. On the north side the last recess is wider and
        // the fourth is walled up.
        const arches = side > 0 ? Array.from({ length: bays }, (_, i) => [0.9 + bay * (i + 0.5), bay / 2 - 0.65])
            : [...[0, 1, 2, 4, 5].map(i => [LEN + 0.6 - 0.9 - 6.19 * (i + 0.5), 2.43]), [LEN + 0.6 - 42, 3.35]];
        const piers = side > 0 ? [...Array.from({ length: bays + 1 }, (_, i) => 0.9 + bay * i), LEN] : [...Array.from({ length: 7 }, (_, i) => 0.9 + 6.19 * i), LEN];
        S.box(LEN / 2, LOW - 0.25, z0 - side * REC / 2 + side * 0.14, LEN, 0.25, REC, k, pale);
        S.box(LEN / 2, EAVES - 0.2, z0 - side * REC / 2, LEN, 0.2, REC, k, shadow);
        for (const [a, e] of side > 0 ? [[0, door - 2.6], [door + 2.6, LEN]] : [[0, 18.3], [29, LEN]]) S.box((a + e) / 2, 1.1, z0 + side * 0.05, e - a, 0.2, 0.14, k, shadow);       // foot of the wall
        // Arcade: one wall with seven round-headed openings
        const s = new THREE.Shape([V(0.6, LOW), V(LEN, LOW), V(LEN, EAVES), V(0.6, EAVES)]);
        for (const [m, rad] of arches) {
            const h = new THREE.Path();
            h.moveTo(m - rad, LOW + 0.05);
            h.lineTo(m - rad, EAVES - rad - 0.8);
            h.absarc(m, EAVES - rad - 0.8, rad, Math.PI, 0, true);
            h.lineTo(m + rad, LOW + 0.05);
            h.closePath();
            s.holes.push(h);
        }
        S.add(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, -0.5), out, c, k);
        for (let i = 0; i < piers.length; i++) {
            const x = Math.min(Math.max(piers[i], 0.8), LEN - 0.5);
            S.box(x, LOW, z0 - side * REC / 2, 1.2, EAVES - LOW - 0.1, REC, k, c);
            S.box(x, LOW + 3.6, z0 - side * REC / 2 + side * 0.06, 1.36, 0.2, REC, k, pale);   // moulding half-way up the pier
            if (side > 0 ? i === 0 || i === 2 || i === 5 : i > 4 && i < 7) {                     // rain pipes
                S.prism(x, 0, z0 + side * 0.12, 0.07, 0.07, LOW, 6, k, pipe);
                S.prism(x, LOW, z0 + side * 0.12, 0.07, 0.07, EAVES - LOW, 6, k, pipe);
            }
        }
        // String course half-way up, broken by the south doorway, and the row of little spouts under the cornice
        const y = 5.35;
        for (const [a, e] of side > 0 ? [[0, door - 2.6], [door + 2.6, LEN]] : [[0, 18.3], [29, LEN]]) S.box((a + e) / 2, y, z0 + side * 0.04, e - a, 0.2, 0.2, k, pale);
        for (let x = 1.9; x < LEN; x += bay / 3) {
            if (side < 0 && x > 19 && x < 31 || side > 0 && Math.abs(x - door) < 1.6) continue;
            S.box(x, LOW - 1.15, z0 + side * 0.25, 0.18, 0.16, 0.5, k, shadow);
        }
    }
    // Last recess on the south side: a blind arched window. The glazed screen beyond it stands on the slanted wall.
    {
        const s = new THREE.Shape(), x = 0.9 + bay * 6.5;
        s.moveTo(-1.05, 0); s.lineTo(1.05, 0); s.lineTo(1.05, 3); s.quadraticCurveTo(1.0, 4.1, 0, 4.5); s.quadraticCurveTo(-1.0, 4.1, -1.05, 3); s.closePath();
        S.add(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }), at(x, LOW + 1.1, -REC), shadow, k);
    }

    // North side: the pointed window with its tracery in the wide recess, the glazed screen on the slanted corner beside
    // the tower, small openings in the walled-up recess
    {
        const m = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(42, 0, -WID + REC), w = 0.88, foot = 11.05, spring = 14.7, top = 16.9;
        const head = (M, a, t, z, d, col, inner) => {
            const h = new THREE.Shape(), go = (q, b, u) => { q.moveTo(-b, foot); q.lineTo(-b, spring); q.quadraticCurveTo(-b * 0.9, spring + (u - spring) * 0.72, 0, u); q.quadraticCurveTo(b * 0.9, spring + (u - spring) * 0.72, b, spring); q.lineTo(b, foot); q.closePath(); };
            go(h, a, t);
            if (inner) { const q = new THREE.Path(); go(q, inner, top); h.holes.push(q); }
            M.add(d ? new THREE.ExtrudeGeometry(h, { depth: d, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, z) : new THREE.ShapeGeometry(h, 10).translate(0, 0, z), m, col, k);
        };
        head(S, w + 0.22, top + 0.25, 0, 0.1, c, w);
        head(D, w, top, 0.03, 0, [0.075, 0.095, 0.12]);
        const bar = (x, y, l, h, a = 0) => S.add(new THREE.BoxGeometry(l, h, 0.08).rotateZ(a).translate(x, y, 0.07), m, c, k);
        bar(0, (foot + spring) / 2 - 0.1, 0.11, spring - foot - 0.2);
        for (const x of [-0.44, 0.44]) S.add(new THREE.TorusGeometry(0.4, 0.045, 5, 14, Math.PI).scale(1, 1.25, 1).translate(x, spring - 0.25, 0.07), m, c, k);
        for (const [x, y, q] of [[-0.42, 14.95, 0.2], [0.42, 14.95, 0.2], [0, 15.4, 0.3], [-0.47, 15.6, 0.17], [0.47, 15.6, 0.17], [0, 16.15, 0.26]]) S.add(new THREE.TorusGeometry(q, 0.04, 5, 12).translate(x, y, 0.07), m, c, k);
        const pale2 = rgb('#d9d6cc');
        for (const g of [new THREE.Matrix4().makeRotationY(Math.PI / 2 + 0.08).setPosition(LEN + 0.24, 0, -21.3), new THREE.Matrix4().makeRotationY(0.94).setPosition(LEN + 1.14, 0, -6.08)]) {
            D.add(new THREE.PlaneGeometry(2.3, 6.6).translate(0, LOW + 3.75, 0), g, [0.3, 0.34, 0.36]);
            for (const x of [-1.15, 0, 1.15]) S.add(new THREE.BoxGeometry(0.07, 6.6, 0.07).translate(x, LOW + 3.75, 0.04), g, pale2, k);
            for (let i = 0; i < 5; i++) S.add(new THREE.BoxGeometry(2.3, 0.07, 0.07).translate(0, LOW + 0.45 + i * 1.65, 0.04), g, pale2, k);
        }
        const n = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -WID - 0.02);
        D.add(new THREE.CircleGeometry(0.5, 12, 0, Math.PI).translate(-25.2, 17.0, 0), n, [0.05, 0.045, 0.04]);
        for (const [x, y] of [[-27, 16.9], [-20.5, 17.3], [-18.9, 14.2]]) D.add(new THREE.PlaneGeometry(0.22, 0.28).translate(x, y, 0), n, [0.05, 0.045, 0.04]);
    }

    // --- east end of the nave, the terrace with its pierced parapet around it, and the lower rooms to the north
    const walls = (M, p, y0, y1, col, close = true) => {
        for (let i = 0; i < p.length - (close ? 0 : 1); i++) M.wall(...p[i], ...p[(i + 1) % p.length], y0, y1, k, col);
    };
    const lid = (p, y, col) => S.add(new THREE.ShapeGeometry(new THREE.Shape(p.map(q => V(q[0], -q[1])))).rotateX(-Math.PI / 2), at(0, y, 0), col, k);
    const end = [[LEN, 0], [LEN, -4.6], [49.2, -7.6], [49.2, -15.6], [LEN + 0.2, -20], [LEN, -WID]];
    walls(S, end, sink, EAVES + 0.3, c, false);
    const terrace = [[46.6, 0], [53.7, 0.2], [57.8, -4.4], [56.2, -6.3], [53.4, -17], [51.6, -18.6], [49.8, -20.2], [48.2, -22.6], [46.6, -22.6]];
    walls(S, terrace, sink, LOW, c, false);
    lid([[LEN, 0], ...terrace.slice(1, -1), [LEN, -WID], ...end.slice(1, -1).reverse()], LOW, shadow);         // the presbytery stands in the middle of it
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
        const a = P(0.4, far), g = P(LEN + 0.4, far), h = P(LEN + 0.45, CZ + side * (side > 0 ? 6.8 : 9)), i = P(49.55, CZ + side * (side > 0 ? 3.8 : 4.5)), j = P(49.5, CZ), m = P(0.4, CZ);
        for (const [p, q, r] of [[a, g, h], [a, h, i], [a, i, j], [a, j, m]]) {
            if (side > 0) T.tri(p, q, r, uv(p), uv(q), uv(r), [1, 1, 1]);
            else T.tri(p, r, q, uv(p), uv(r), uv(q), [1, 1, 1]);
        }
        S.box(LEN / 2, EAVES - 0.32, side > 0 ? 0.12 : -WID - 0.12, LEN, 0.3, 0.6, k, pale);
        S.box(LEN / 2, yAt(far) - 0.12, far, LEN - 0.4, 0.12, 0.14, k, pipe);        // gutter
    }
    for (let i = 0; i + 1 < end.length; i++) {           // the end walls reach up to the roof
        const [p, q] = [end[i], end[i + 1]];
        S.wall(...p, ...q, EAVES, yAt(p[1]) - 0.06, k, c, yAt(q[1]) - 0.06);
    }
    S.tri([49.19, EAVES, -7.6], [49.19, EAVES, -15.6], [49.19, RIDGE - 0.1, CZ], [0, 0], [2, 0], [1, 0.8], c);
    S.tri([LEN, EAVES, 0], [49.2, EAVES, -7.6], [49.2, yAt(-7.6) - 0.05, -7.6], [0, 0], [2, 0], [2, 0.6], c);
    S.tri([49.2, EAVES, -15.6], [LEN, EAVES, -WID], [49.2, yAt(-15.6) - 0.05, -15.6], [0, 0], [2, 0], [0, 0.6], c);

    // --- sacristy on the north side: a high gabled block and a lower strip in front of it
    {
        const x0 = 18.3, x1 = 29, z0 = -31, low = 14.6, top = 16.5, m = (x0 + x1) / 2, col = [1, 1, 1];
        walls(S, [[x1, -WID], [x1, z0], [x0, z0], [x0, -WID]], sink, low, c, false);       // open to the church
        T.quad([x0 - 0.3, low - 0.05, -WID], [m, top, -WID], [m, top, z0 - 0.3], [x0 - 0.3, low - 0.05, z0 - 0.3], [0, 0], [0, 3], [4, 3], [4, 0], col);
        T.quad([m, top, -WID], [x1 + 0.3, low - 0.05, -WID], [x1 + 0.3, low - 0.05, z0 - 0.3], [m, top, z0 - 0.3], [0, 3], [0, 0], [4, 0], [4, 3], col);
        S.tri([x1, low, z0], [x0, low, z0], [m, top - 0.03, z0], [0, 0], [2, 0], [1, 0.4], c);
        for (const q of [-1, 1]) S.add(new THREE.BoxGeometry(5.7, 0.16, 0.36).rotateZ(-q * Math.atan2(top - low, 5.65)).translate(m + q * 2.75, (low + top) / 2 - 0.06, z0 - 0.14), at(0, 0, 0), pale, k);
        // two pointed windows in the gable, a narrow one on the east side
        const slit = (g, x, w, y0, y1) => {
            const h = new THREE.Shape(), y = y1 - w * 1.5;
            h.moveTo(x - w, y0); h.lineTo(x + w, y0); h.lineTo(x + w, y); h.quadraticCurveTo(x + w * 0.9, y + w, x, y1); h.quadraticCurveTo(x - w * 0.9, y + w, x - w, y); h.closePath();
            D.add(new THREE.ShapeGeometry(h, 8), g, [0.045, 0.04, 0.035]);
        };
        const north = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(m, 0, z0 - 0.02);
        for (const x of [-2.7, 2.65]) {
            slit(north, x, 0.42, 11.5, 13.2);
            S.add(new THREE.BoxGeometry(1.15, 0.1, 0.12).translate(x, 11.4, 0.05), north, pale, k);
        }
        slit(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x1 + 0.02, 0, -27.5), 0, 0.2, 11.4, 13);
        // the lower room in front of it, with a roof that slopes to three sides
        const [a, b, f, e, r] = [20, 28, -34.3, 10.15, 11.75], g = (a + b) / 2, o = 0.3;
        S.box(g, sink, (f + z0) / 2, b - a, e - sink, z0 - f, k, c);
        T.tri([b + o, e, f - o], [a - o, e, f - o], [g, r, z0], [0, 0], [4.8, 0], [2.4, 2], col);
        T.tri([a - o, e, f - o], [a - o, e, z0], [g, r, z0], [0, 0], [2, 0], [2, 2.4], col);
        T.tri([b + o, e, z0], [b + o, e, f - o], [g, r, z0], [0, 0], [2, 0], [0, 2.4], col);
        S.box(g, e - 0.2, f - 0.05, b - a + 0.2, 0.16, 0.2, k, pale);
    }

    tower(S, D, sink, c, pale, k);

    // --- south doorway towards the square, with its white frame, crockets, shields and the statue in the arch
    southDoor(S, L, D, at(door, 0, 0), c, pale, shadow, k, sink, LOW);
    S.box(door, sink, 0.9, 5.4, -sink + 0.04, 1.8, k, pale);
    S.box(door + 3.6, 1.7, 0.06, 1.0, 1.5, 0.08, k, rgb('#e9e2cf'));            // stone tablet beside it
    for (const x of [door + 5.4, 0.9 + bay * 6.4, door - 6.1, 2.6]) {            // wall lanterns
        D.box(x, 4.5, 0.35, 0.05, 0.05, 0.7, 1, iron);
        D.prism(x, 3.95, 0.62, 0.1, 0.19, 0.42, 6, 1, [0.55, 0.52, 0.42]);
        D.prism(x, 4.37, 0.62, 0.23, 0.04, 0.2, 6, 1, iron);
    }

    for (const [m, mat] of [[S, 'stone'], [L, 'plaster'], [T, 'tiles'], [D, 'dark'], [O, 'openings']]) {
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
    for (const x of [-1, 1]) slab(x * 2.1, sink, 1.7, 5.3 - sink, -0.36, 0.06, rgb('#ffe9c4'));       // the way in is between them
    slab(0, 4.5, 2.6, 0.8, -0.36, 0.06, rgb('#ffe9c4'));
    slab(0, sink, 2.6, 0.04 - sink, -0.36, 0.06, rgb('#ffe9c4'));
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
    for (const x of [-1, 1]) {                              // both leaves stand open against the sides of the passage
        O.add(leaves(1.25, 4.5), m.clone().multiply(new THREE.Matrix4().makeRotationY(-x * Math.PI / 2).setPosition(x * 1.2, 2.28, -0.95)), [0.3, 0.2, 0.15]);
        D.add(new THREE.SphereGeometry(0.055, 8, 6), m.clone().multiply(at(x * 1.16, 1.4, -1.3)), [0.75, 0.55, 0.2]);
    }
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

// The doorway in the south wall, measured on a frontal photo: a low pointed arch with crockets in a plastered field with
// a raised frame, two doors under a flat lintel, the statue of a saint between two quatrefoils.
// m: x to the right, y up, z out of the wall. W takes the stone of the wall, S the smooth stone, D the dark parts.
function southDoor(W, S, D, m, c, pale, shadow, k, sink, top) {
    const add = (g, col, M = S) => M.add(g, m, col, k);
    const put = (shape, z, d, col, M = S) => add(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, z), col, M);
    const bar = (x, y, w, h, z, d, col, M = S) => add(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z + d / 2), col, M);
    const plaster = rgb('#ffe6c4'), cut = rgb('#f4d3a4'), carved = rgb('#a48c6a');
    const curve = (w, t, s = 4) => {
        const q = [];
        for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; q.push([w * Math.cos(a) ** 1.1, s + (t - s) * Math.sin(a)]); }
        return q;
    };
    const arch = (w, t, foot) => { const q = curve(w, t); return [[w, foot], ...q, ...q.slice(0, -1).reverse().map(p => [-p[0], p[1]]), [-w, foot]].map(p => V(...p)); };

    // wall around it, the plastered field and its frame
    const field = [[-2.6, sink], [2.6, sink], [2.6, 7.72], [0.87, 7.72], [0.87, 8.35], [-0.87, 8.35], [-0.87, 7.72], [-2.6, 7.72]].map(p => V(...p));
    const wall = new THREE.Shape([V(-2.9, sink), V(2.9, sink), V(2.9, top), V(-2.9, top)]);
    wall.holes.push(new THREE.Path(field.map(p => V(p.x, p.y === sink ? sink + 0.01 : p.y))));
    add(new THREE.ShapeGeometry(wall), c, W);
    const plain = new THREE.Shape(field);
    plain.holes.push(new THREE.Path(arch(2.2, 6.55, sink + 0.02)));
    put(plain, -0.12, 0.12, plaster);
    const edge = (x0, y0, x1, y1) => {
        const l = Math.hypot(x1 - x0, y1 - y0);
        add(new THREE.BoxGeometry(l + 0.14, 0.14, 0.2).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, 0.06), carved);
    };
    edge(2.65, 5.35, 2.65, 7.72); edge(-2.65, 5.35, -2.65, 7.72);
    for (let i = 2; i < 7; i++) edge(field[i].x, field[i].y, field[i + 1].x, field[i + 1].y);
    for (const x of [-1, 1]) bar(x * 2.45, sink, 0.42, 1.25 - sink, 0, 0.08, c, W);

    // orders of the arch, each one further back, with a slender column under every edge
    const orders = [[2.2, 6.55], [2.06, 6.4], [1.93, 6.22], [1.8, 6.06], [1.68, 5.9]];
    for (let i = 0; i + 1 < orders.length; i++) {
        const s = new THREE.Shape(arch(...orders[i], 0.3));
        s.holes.push(new THREE.Path(arch(...orders[i + 1], 0.31)));
        put(s, -0.7, 0.62 - i * 0.12, i % 2 ? plaster : cut);
        for (const x of [-1, 1]) {
            const px = x * orders[i + 1][0], z = -0.08 - i * 0.12;
            add(new THREE.CylinderGeometry(0.055, 0.055, 3.4, 8).translate(px, 2.1, z), plaster);
            add(new THREE.CylinderGeometry(0.12, 0.06, 0.24, 8).translate(px, 3.86, z), carved);
            add(new THREE.CylinderGeometry(0.06, 0.1, 0.16, 8).translate(px, 0.62, z), cut);
        }
    }
    for (const x of [-1, 1]) bar(x * 1.98, 0, 0.66, 0.5, -0.62, 0.7, rgb('#fff6ea'));          // white marble feet
    // hood mould with crockets, ogee tip and flower
    const hood = new THREE.Shape(arch(2.46, 6.92, 4));
    hood.holes.push(new THREE.Path(arch(2.32, 6.74, 4.001)));
    put(hood, 0, 0.16, cut);
    const leaf = curve(2.52, 7.0);
    let run = 0;
    for (let i = 1; i < leaf.length; i++) {
        const [p, q] = [leaf[i - 1], leaf[i]];
        run += Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (run < 0.44 || i === leaf.length - 1) continue;
        run = 0;
        for (const x of [-1, 1]) {
            add(new THREE.DodecahedronGeometry(0.1).translate(x * q[0], q[1], 0.14), carved);
            for (const [dx, dy] of [[0.09, 0.07], [0.02, 0.13], [0.13, -0.03]]) add(new THREE.DodecahedronGeometry(0.055).translate(x * (q[0] + dx), q[1] + dy, 0.16), carved);
        }
    }
    for (const x of [-1, 1]) {
        add(new THREE.DodecahedronGeometry(0.17).scale(1, 0.8, 0.8).translate(x * 2.42, 3.92, 0.1), carved);
        add(new THREE.BoxGeometry(0.44, 0.1, 0.12).rotateZ(-x * 0.75).translate(x * 0.17, 7.02, 0.1), cut);
        for (const [dx, dy, r] of [[0.2, 7.18, 0.11], [0.2, 7.62, 0.12], [0.14, 7.78, 0.1]]) add(new THREE.DodecahedronGeometry(r).translate(x * dx, dy, 0.16), carved);
    }
    add(new THREE.CylinderGeometry(0.06, 0.09, 0.8, 8).translate(0, 7.4, 0.12), cut);
    add(new THREE.CylinderGeometry(0.15, 0.08, 0.1, 8).translate(0, 7.45, 0.14), cut);
    add(new THREE.DodecahedronGeometry(0.17).translate(0, 7.68, 0.17), carved);
    add(new THREE.CylinderGeometry(0.12, 0.06, 0.16, 8).translate(0, 8.0, 0.14), cut);
    const shield = new THREE.Shape([V(-0.23, 0.26), V(0, 0.22), V(0.23, 0.26), V(0.22, -0.02), V(0.12, -0.18), V(0, -0.27), V(-0.12, -0.18), V(-0.22, -0.02)]);
    for (const x of [-1.83, 1.8]) {
        put(new THREE.Shape(shield.getPoints().map(p => V(p.x + x, p.y + 6.95))), 0, 0.08, pale);
        add(new THREE.DodecahedronGeometry(0.11).scale(1.1, 1.1, 0.5).translate(x, 6.95, 0.09), carved);
    }

    // tympanum and lintel with the two door openings
    const face = new THREE.Shape(arch(1.72, 5.95, 0.1)), dx = 0.925, w = 0.72;
    for (const x of [-dx, dx]) {
        const h = new THREE.Path();
        h.moveTo(x - w, 0.15); h.lineTo(x - w, 3.12); h.quadraticCurveTo(x - w, 3.4, x - w + 0.28, 3.4); h.lineTo(x + w - 0.28, 3.4); h.quadraticCurveTo(x + w, 3.4, x + w, 3.12); h.lineTo(x + w, 0.15); h.closePath();
        face.holes.push(h);
        const rim = new THREE.Shape(), g = w + 0.06;
        rim.moveTo(x - g, 0.12); rim.lineTo(x - g, 3.14); rim.quadraticCurveTo(x - g, 3.46, x - g + 0.3, 3.46); rim.lineTo(x + g - 0.3, 3.46); rim.quadraticCurveTo(x + g, 3.46, x + g, 3.14); rim.lineTo(x + g, 0.12); rim.closePath();
        rim.holes.push(h);
        put(rim, -0.56, 0.06, cut);
    }
    put(face, -0.86, 0.3, plaster);
    bar(0, 3.88, 3.36, 0.07, -0.56, 0.08, cut);
    bar(0, 0, 0.5, 0.5, -0.62, 0.22, rgb('#fff6ea'));
    bar(0, 0, 3.4, 0.14, -0.9, 0.6, rgb('#fff6ea'));
    for (const x of [-0.78, 0.78]) {
        add(new THREE.TorusGeometry(0.3, 0.035, 6, 24).translate(x, 4.83, -0.55), cut);
        for (const [a, b] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) add(new THREE.CircleGeometry(0.105, 12).translate(x + a, 4.83 + b, -0.545), [0.05, 0.055, 0.06], D);
    }
    // doors: panels with lozenges in the lower half
    const wood = rgb('#77452c'), frame = rgb('#56291a');
    for (const x of [-dx, dx]) {
        const M = m.clone().multiply(new THREE.Matrix4().makeRotationY(-Math.sign(x) * 1.5).setPosition(x + Math.sign(x) * (w + 0.01), 0, -0.88)).multiply(at(-Math.sign(x) * w, 0, 0)), add = (g, col) => D.add(g, M, col, k);
        const b = (px, y, bw, bh) => add(new THREE.BoxGeometry(bw, bh, 0.05).translate(px, y + bh / 2, 0.02), frame);
        add(new THREE.BoxGeometry(w * 2, 3.3, 0.04).translate(0, 1.78, -0.02), wood);
        for (const px of [-0.67, -0.49, 0, 0.49, 0.67]) b(px, 0.15, 0.07, 3.25);
        for (const y of [0.15, 0.36, 0.52, 0.98, 1.6, 2.05, 2.24, 2.74, 3.26]) b(0, y, 1.4, 0.07);
        for (const y of [0.9, 1.6]) for (const [px, dy, t] of [[-0.18, 0.18, -1], [0.18, 0.18, 1], [-0.18, -0.18, 1], [0.18, -0.18, -1]]) {
            add(new THREE.BoxGeometry(0.52, 0.06, 0.06).rotateZ(-t * Math.PI / 4).translate(px, y + dy, 0.03), frame);
        }
        add(new THREE.SphereGeometry(0.06, 8, 6).translate(-Math.sign(x) * 0.33, 1.42, 0.07), [0.03, 0.03, 0.03]);
    }
    // bracket, the statue in its long robe, the halo
    const saint = rgb('#eccfa4'), z = -0.38;
    add(new THREE.CylinderGeometry(0.3, 0.08, 0.5, 8).translate(0, 3.65, z), cut);
    for (let i = 0; i < 5; i++) add(new THREE.DodecahedronGeometry(0.09).translate(Math.cos(i * Math.PI / 4) * 0.23, 3.76, z + Math.sin(i * Math.PI / 4) * 0.23), carved);
    add(new THREE.CylinderGeometry(0.29, 0.27, 0.2, 8).translate(0, 4.02, z), pale);
    add(new THREE.CylinderGeometry(0.17, 0.24, 0.75, 10).scale(1, 1, 0.8).translate(0, 4.48, z), saint);
    add(new THREE.CylinderGeometry(0.13, 0.19, 0.42, 10).scale(1.15, 1, 0.8).translate(0, 5.02, z), saint);
    add(new THREE.CapsuleGeometry(0.055, 0.34, 3, 8).rotateZ(1.0).translate(-0.08, 4.97, z + 0.14), saint);
    add(new THREE.CapsuleGeometry(0.055, 0.3, 3, 8).rotateZ(-0.5).translate(0.17, 4.93, z + 0.1), saint);
    add(new THREE.CylinderGeometry(0.06, 0.035, 0.16, 8).translate(0.07, 5.06, z + 0.2), saint);
    add(new THREE.SphereGeometry(0.105, 12, 10).scale(0.9, 1.15, 0.95).translate(0, 5.36, z), saint);
    D.add(new THREE.TorusGeometry(0.17, 0.014, 5, 20).translate(0, 5.42, z - 0.08), m, [0.05, 0.05, 0.05]);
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

    // a slightly pointed head from (w, y0) over (0, y1) to (-w, y0)
    const point = (q, w, y0, y1) => { const u = y0 + (y1 - y0) * 0.72; q.lineTo(w, y0); q.quadraticCurveTo(w * 0.92, u, 0, y1); q.quadraticCurveTo(-w * 0.92, u, -w, y0); };
    // scrolls that lean on the corners of the top storey
    for (const [x, z] of plan) {
        const a = Math.atan2(-(z - mid[1]), x - mid[0]), q = new THREE.Shape([V(0, 0.15), V(0.62, 0.2), V(0.68, 0.5), V(0.5, 0.75), V(0.42, 1.4), V(0.26, 2.4), V(0.12, 3.3), V(0, 3.7)]);
        S.add(new THREE.ExtrudeGeometry(q, { depth: 0.5, bevelEnabled: false }).translate(-0.12, 0, -0.25), new THREE.Matrix4().makeRotationY(a).setPosition(x, MIDDLE, z), c, k);
    }

    // One face at a time: arched openings, two on the wide faces and one on the narrow ones
    for (let i = 0; i < 6; i++) {
        const [p, q] = [plan[i], plan[(i + 1) % 6]], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const m = new THREE.Matrix4().makeRotationY(Math.atan2(p[1] - q[1], q[0] - p[0])).setPosition((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2);
        if (i === 3) {                                   // the north-east face has only blind arches with little holes
            for (const [y, h, holes] of [[FOOT + 0.15, 3.35, [0.35, 2.95]], [MIDDLE + 0.2, 3.4, [0.85, 2.75]]]) {
                S.add(new THREE.TorusGeometry(0.62, 0.05, 5, 14, Math.PI).scale(1, 1.4, 1).translate(0, y + h - 0.87, 0.02), m, pale, k);
                for (const o of [-1, 1]) S.add(new THREE.BoxGeometry(0.62, 0.12, 0.2).translate(o * 0.95, y + h - 0.87, 0.06), m, pale, k);
                for (const q of holes) D.add(new THREE.PlaneGeometry(0.24, 0.3).translate(0, y + q, 0.03), m, [0.03, 0.025, 0.02]);
            }
            for (const y of [8.5, 11.2, 14.3, 18.4]) D.add(new THREE.PlaneGeometry(0.18, 0.4).translate(0.1, y, 0.2), m, [0.03, 0.025, 0.02]);
            continue;
        }
        for (const x of len > 5 ? [-0.98, 0.98] : [0]) for (const [y, h, low] of [[FOOT + 0.15, 3.35, 1], [MIDDLE + 0.2, 2.95, 0]]) {
            const w = 0.56, s = new THREE.Shape();
            s.moveTo(-w, y); s.lineTo(w, y); point(s, w, y + h - 0.85, y + h); s.closePath();
            D.add(new THREE.ShapeGeometry(s, 10).translate(x, 0, 0.02), m, [0.03, 0.025, 0.02]);
            const e = new THREE.Shape();
            e.moveTo(-w - 0.2, y - 0.1); e.lineTo(w + 0.2, y - 0.1); point(e, w + 0.2, y + h - 0.85, y + h + 0.24); e.closePath();
            e.holes.push(new THREE.Path(s.getPoints(10)));
            S.add(new THREE.ExtrudeGeometry(e, { depth: 0.12, bevelEnabled: false, curveSegments: 10 }).translate(x, 0, 0), m, c, k);
            for (const o of [-1, 1]) S.add(new THREE.BoxGeometry(0.42, 0.13, 0.24).translate(x + o * (w + 0.2), y + h - 0.85, 0.08), m, pale, k);
            if (low && i === 4) {                      // closed with a slab at the foot
                S.add(new THREE.BoxGeometry(w * 2, 1.45, 0.08).translate(x, y + 0.72, 0.04), m, c, k);
            } else if (low) {                          // little pierced balustrade at the foot
                S.add(new THREE.BoxGeometry(w * 2, 0.24, 0.12).translate(x, y + 0.78, 0.06), m, pale, k);
                for (const o of [-0.5, -0.17, 0.17, 0.5]) S.add(new THREE.BoxGeometry(0.12, 0.68, 0.12).translate(x + o, y + 0.34, 0.06), m, pale, k);
            }
        }
        if (len > 5) for (const y of [14.2, 18.4]) D.add(new THREE.PlaneGeometry(0.18, 0.95).translate(0, y, 0.2), m, [0.03, 0.025, 0.02]);
    }

    // Set-back storey, four-sided roof of brown stone, and the head of the stair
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
    S.prism(53.6, 34.2, -14.4, 0.72, 0.7, 0.75, 8, k, c);                 // head of the stair on the north side
    S.prism(53.6, 34.95, -14.4, 0.86, 0.2, 0.55, 8, k, pale);
    S.prism(53.6, 35.5, -14.4, 0.12, 0.05, 0.3, 6, k, pale);
    const n = new THREE.Matrix4().makeRotationY(Math.atan2(0.6, -3.2) + 0).setPosition(52.6, 0, -14.93);
    D.add(new THREE.PlaneGeometry(0.42, 0.95).translate(-0.7, 32.9, 0.03), n, [0.03, 0.025, 0.02]);
}
