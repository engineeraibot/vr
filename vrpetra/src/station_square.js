// The square of the old station, the exercise park and the paving of the promenade and of Carrer del Sol, after photos and
// videos taken there in December 2026. Places are from the aerial photo.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { drape } from './ground.js';
import { evenly } from './textures.js';
import { crowns, palmTrees, shrubs } from './props.js';
import { onBed, rng } from './world.js';

const at = ([x, n]) => [x, -n];
const along = onBed, TURN = Math.atan2(-0.82278, 0.56835);          // the promenade lies on the bed of the old railway
const STATUE = at([347.4, 59.1]);
const OCHRE = [[343.6, 65.8], [344, 79.5], [360.5, 82.5], [367.5, 72.5], [377, 59], [373, 52.5], [362, 58.5], [352, 65]];
// The asphalt reaches the feet of the plane trees, and black posts keep the cars off the grass
const EDGE = [[349.5, 90], [345.2, 95], [341.9, 98.9], [338.9, 102.9], [333.8, 111.8], [331, 121]];
// The promenade begins where the grass does. From there to the street its place is asphalt
const START = 14, YARD = [[331, 121], [331.8, 124.9], [334.84, 127.02], [327.6, 137.5], [323.2, 134.7], [322, 131], [322, 126.5], [329, 125]];
const LANE = [[340.8, 74.5], [343.4, 74.5], [344, 79.5], [349.2, 82.6], [349.1, 86.5], ...EDGE, [329, 125], [322, 126.5], [331.2, 99.7]];
const GREY = [[331.8, 60.6], [342.6, 65.2], [352, 65], [362, 58.5], [368, 50.5], [363, 47.5], [345, 38.5], [341.5, 38.5]];

const KERB = [[328.6, 60.2], [331.2, 53.2], [333.6, 46.6], [336.1, 40], [338.6, 33.4]];                   // between the square and the street
const FRONT = [...KERB, [342.4, 33.6], [341.5, 38.6], [332.6, 60.8]], STREET = [...KERB, [331.6, 31.4], [319.2, 57.6]];

// Paving a little above the terrain, with its own colour
// The five old plane trees, after a photo and the shadows of their trunks on the aerial photos of two winters:
// [x, z, height, radius of the crown, radius of the trunk, height of the fork]
export const PLANES = [[350.6, -86, 21.5, 8.6, 0.42, 4.6], [345.6, -96.5, 24, 8.4, 0.36, 7], [342.8, -99.8, 25, 8, 0.42, 4.4], [340.1, -103.4, 24.8, 8.6, 0.45, 5.4], [334.8, -112.5, 25, 9.6, 0.52, 4.6]];

export function lay(world, M, points, col, size = 1.6, turn = 0.31, lift = 0.025, [ox, oz] = [0, 0]) {
    const c = Math.cos(turn), s = Math.sin(turn), up = p => [p[0], world.height(p[0], p[1]) + lift, p[1]], uv = ([x, z]) => [((x - ox) * c - (z - oz) * s) / size, ((x - ox) * s + (z - oz) * c) / size];
    for (const t of THREE.ShapeUtils.triangulateShape(points.map(p => new THREE.Vector2(...p)), [])) {
        const [a, b, d] = t.map(i => points[i]), flip = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0;
        drape(world, flip ? [a, d, b] : [a, b, d], (p, q, r) => M.tri(up(p), up(q), up(r), uv(p), uv(q), uv(r), col));
    }
}

// The paving of the streets: rows of stones across them, three rows along the middle for the water, and a pale line beside each wall
const over = (shade, k, map) => shade(new THREE.MeshLambertMaterial({ ...(map && { map }), vertexColors: true, polygonOffset: true, polygonOffsetFactor: k, polygonOffsetUnits: k }));
export function buildSetts(world, tex, shade) {
    const group = new THREE.Group(), Q = new Mesher(), Q2 = new Mesher(), R = new Mesher();
    for (const { turn, p } of world.setts) lay(world, Q, p, rgb('#cfc4b2'), 1.6, turn + Math.PI / 2);
    for (const { kind, turn, from, p } of world.settLines) kind ? lay(world, R, p, rgb('#bdb6a8'), 1.6, turn, 0.035) : lay(world, Q2, p, rgb('#cdc4b4'), 1.6, turn, 0.035, from);
    for (const [m, k, map] of [[Q, -2, tex.rows], [Q2, -4, tex.rows], [R, -4]]) if (!m.empty) group.add(m.mesh(over(shade, k, map), false));
    return group;
}

export function* buildStationSquare(world, materials, tex, shade) {
    const group = new THREE.Group(), B = new Mesher(), F = new Mesher(), S = new Mesher(), D = new Mesher(), G = new Mesher(), E = new Mesher(), R = new Mesher();
    const steel = [0.1, 0.09, 0.09], grey = rgb('#c9c3b8'), ochre = rgb('#cdbdab'), pink = rgb('#cfb0a0');
    if (world.data.buildings.some(b => b.k === 'station')) {
        lay(world, B, OCHRE.map(at), ochre); lay(world, B, GREY.map(at), grey); lay(world, B, FRONT.map(at), grey, 1.6, 0.31, 0.06);
        KERB.slice(1).forEach((q, i) => { const [a, b] = [at(KERB[i]), at(q)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l), t = Math.atan2(a[1] - b[1], b[0] - a[0]); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * (k + 0.5) / n, z = a[1] + (b[1] - a[1]) * (k + 0.5) / n; F.box(x, world.height(x, z) - 0.2, z, l / n - 0.01, 0.275, 0.16, 1, rgb(k % 3 ? '#b9b2a4' : '#aca596'), t); } });
        // the promenade: pinkish brick, grey between the two lines of the rails of the old railway
        const turn = TURN, strip = (a, b, d, e, col, lift) => lay(world, col === steel ? R : B, [along(a, d), along(b, d), along(b, e), along(a, e)], col, 1.6, turn, lift);
        strip(START, 124, -1.75, 1.75, pink, 0.035); strip(START, 124, -0.47, 0.47, grey, 0.045);
        for (const d of [-0.5, 0.5]) strip(START, 124, d - 0.04, d + 0.04, steel, 0.055);
        strip(36, 66, -5.3, -2.9, ochre, 0.03);
        yield; railbed(world, B, R, E, S, pink, grey, steel); yield;
        // grass on both sides of it and under the plane trees
        for (const [a, b, d, e] of [[14, 57.2, 1.75, 3.25], [57.2, 124, 1.75, 6], [14, 58, -2.9, -1.75], [14, 36, -9, -2.9], [36, 58, -11, -5.3]]) lay(world, E, [along(a, d), along(b, d), along(b, e), along(a, e)], rgb('#8f9468'), 3.7, turn, 0.02);
        // --- the soft floor of the exercise park
        for (const [a, b, d, e, col, lift] of [[20, 40, 3.4, 8.1, '#3a66a0', 0.05], [40, 57, 3.4, 8.1, '#6f8f6c', 0.05], [49, 50.2, 2.2, 5.6, '#35558f', 0.06]]) lay(world, F, [along(a, d), along(b, d), along(b, e), along(a, e)], rgb(col), 1.6, turn, lift);
        for (const [a, b, d, e] of [[20, 57, 3.25, 3.4], [20, 57, 8.1, 8.25], [19.85, 20, 3.25, 8.25], [57, 57.15, 3.25, 8.25]]) strip(a, b, d, e, rgb('#c9c6be'), 0.07);
        gym(world, F);
        // low wall of sandstone behind it
        for (let s = 14; s < 47; s += 2.2) { const [x, z] = along(s + 1.1, 8.95); S.box(x, world.height(x, z) - 0.4, z, 2.2, 1.25, 0.38, 4, rgb('#e2c9a0'), TURN); }
        { const [a, b] = [along(14, 8.95), along(47.2, 8.95)]; world.addLine(...a, ...b); }
        yield; statue(world, F, D);
        yield; gardens(world, group, materials, shade, F, E);
        yield; walk(world, group, E, tex, shade); yield;
        pergola(world, F);
        sides(world, F, S);
        // cypresses beside the station and round clipped bushes
        for (const [x, n, h, w] of [[366.2, 56.6, 17, 1.7], [368.8, 54.0, 18, 1.9], [371.3, 52.2, 16, 1.7]]) {
            const [X, Z] = at([x, n]), y = world.height(X, Z);
            G.prism(X, y + 1.2, Z, w * 0.75, w, h * 0.3, 10, 1.5, rgb('#37502d')); G.prism(X, y + 1.2 + h * 0.3, Z, w, w * 0.7, h * 0.35, 10, 1.5, rgb('#3e5a32'), 0.3, false); G.prism(X, y + 1.2 + h * 0.65, Z, w * 0.7, 0.05, h * 0.35 - 1.2, 10, 1.5, rgb('#3e5a32'), 0, false);
            F.prism(X, y - 0.2, Z, 0.26, 0.24, 1.6, 7, 1, rgb('#8b7863')); world.addCircle(X, Z, 0.5);
        }
        for (const [x, n, r] of [[352.3, 60.8, 1.25], [356.2, 55.4, 1.2], [350.6, 45.6, 1.6], [347.9, 41.6, 1.7]]) {
            const [X, Z] = at([x, n]), y = world.height(X, Z);
            G.add(new THREE.SphereGeometry(r, 16, 10).scale(1, 0.72, 1), new THREE.Matrix4().makeTranslation(X, y + 0.75 + r * 0.6, Z), rgb('#4a6334'), 1.5);
            F.prism(X, y - 0.1, Z, 0.1, 0.1, 1.0, 6, 1, rgb('#6d5a45')); world.addCircle(X, Z, r * 0.8);
        }
    }
    if (!B.empty && world.data.buildings.some(b => b.k === 'station')) {          // the lane between the houses and the plane trees
        const A = new Mesher();
        lay(world, A, LANE.map(at), evenly('asphalt').multiplyScalar(0.3).toArray(), 4.5, 0, 0.035);
        yield; posts(world, group, materials);
        lay(world, A, YARD.map(at), evenly('asphalt').multiply(new THREE.Color(0.53, 0.49, 0.475)).toArray(), 4.5, 0, 0.035);
        lay(world, A, STREET.map(at), evenly('asphalt').multiply(new THREE.Color(0.46, 0.45, 0.44)).toArray(), 4.5, 0, 0.03);
        group.add(A.mesh(shade(new THREE.MeshLambertMaterial({ map: tex.asphalt, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), false));
    }
    if (!E.empty) group.add(E.mesh(shade(new THREE.MeshLambertMaterial({ map: tex.soil, vertexColors: true, color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), false));
    const brick = shade(new THREE.MeshLambertMaterial({ map: tex.setts, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    group.add(B.mesh(brick, false));
    if (!R.empty) group.add(R.mesh(shade(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), false));   // the rails lie over the brick, also far away
    for (const [m, mat] of [[F, materials.plain], [S, materials.stone], [D, materials.dark], [G, materials.leaves]]) if (!m.empty) group.add(m.mesh(mat));
    return group;
}

// The bed of the old railway goes on from the station to the last houses of the village: metres along it, its middle and half
// its width. Its heights, and those of the ramps up to the streets, are in `bed` of petra.json (tools/railbed.py).
const CURVE = [[123.9, 0, 1.75], [240, 0.1, 1.75], [252, 0.2, 1.65], [262, 0, 1.5], [272, -0.1, 1.35], [285, -0.2, 1.15], [318, -0.1, 1.05], [326, -0.3, 1.05]];
// Paving of the ramps and of the places where they start: beside Carrer de la Pagesia, beside Carrer dels Fideus, and the one
// halfway to Camí de Son Fogó. Right beside the camí the bricks and rails end at a small paved place, and the last ramp climbs
// between the retaining wall and a low kerb.
const RAMPS = [
    [[150, -1.7], [170, -1.7], [166, -4.45], [155, -4.45]], [[155, -5.1], [155, -4.45], [165.1, -4.45], [165.1, -5.1]],
    [[195.5, -1.7], [199, -1.7], [203.2, -3.62], [203.2, -5.05], [200, -5.05]], [[203.2, -5.05], [203.2, -3.62], [224.3, -3.62], [224.3, -5.05]],
    [[254, -1.6], [260.5, -1.45], [260.5, -4.1], [254, -4.25]], [[260.5, -4.1], [260.5, -1.9], [276.1, -1.88], [276.1, -3.88]],
    [[321, -3.3], [321, 2.7], [327.8, 2.7], [327.8, -3.2]], [[327.8, -3.2], [327.8, -0.8], [342, -0.8], [342, -2.95]],
];
// Walls: places on the bed and the height of the top above it, from the survey of 2024
const WALLS = [
    [[202, -3.5, 0.12], [206, -3.5, 0.5], [210, -3.5, 0.82], [214, -3.5, 1.05], [218, -3.5, 1.38], [222, -3.5, 1.66], [224.4, -3.5, 1.66], [224.4, -4.95, 1.66], [233, -4.75, 1.52], [236, -4.7, 1.62], [240, -4.6, 2.0], [246, -4.47, 2.15], [256, -4.3, 2.06], [264, -4.17, 2.03], [268, -4.12, 1.9], [271, -4.07, 1.76]],
    [[160.2, -4.5, 0.35], [162, -4.5, 0.55], [164, -4.5, 0.7], [165.2, -4.5, 0.7], [165.2, -5.2, 0.7]],
    [[214, -5.15, 1.6], [221, -5.15, 1.65]],
    [[260, -1.75, 0.3], [262, -1.75, 0.72], [264, -1.75, 1.05], [266, -1.75, 1.3], [268, -1.75, 1.6], [270, -1.75, 1.95], [276.2, -1.75, 1.93], [276.2, -3.99, 1.93], [287, -3.87, 1.83], [290, -3.85, 1.75], [294, -3.8, 1.66], [302, -3.67, 1.59], [306, -3.61, 1.55], [310, -3.55, 1.49], [314, -3.49, 1.4], [322, -3.36, 1.31], [326, -3.28, 1.26], [330, -3.2, 1.2], [334, -3.15, 1.06], [337.5, -3.1, 0.92]],
    [[285, 5.4, 1.45], [333, 5.4, 1.45]],
    [[268, 2.75, 0.4], [327.8, 2.75, 0.42], [327.8, -0.8, 0.42], [330, -0.8, 0.52], [334, -0.8, 0.8], [338, -0.8, 0.98], [342, -0.8, 0.94]],
];
// A wall 28 cm thick from p to q whose top rises from `y0` to `y1`
function slab(M, p, q, low, y0, y1) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], w = 0.14, col = rgb('#d8c6a6');
    const at = (e, s, y) => { const c = e ? q : p, o = e ? 0.02 : -0.02; return [c[0] + u[0] * o - u[1] * w * s, y, c[1] + u[1] * o + u[0] * w * s]; };
    for (const s of [1, -1]) {
        const [a, b] = s > 0 ? [0, 1] : [1, 0], top = e => (e ? y1 : y0), t = e => (e ? l / 4 : 0);
        M.quad(at(a, s, low), at(b, s, low), at(b, s, top(b)), at(a, s, top(a)), [t(a), low / 4], [t(b), low / 4], [t(b), top(b) / 4], [t(a), top(a) / 4], col);
        M.quad(at(b, s, low), at(b, -s, low), at(b, -s, top(b)), at(b, s, top(b)), [0, low / 4], [0.07, low / 4], [0.07, top(b) / 4], [0, top(b) / 4], col);
    }
    M.quad(at(0, 1, y0), at(1, 1, y1), at(1, -1, y1), at(0, -1, y0), [0, 0], [l / 4, 0], [l / 4, 0.07], [0, 0.07], col);
}

function railbed(world, B, R, E, S, pink, grey, steel) {
    const value = (s, k) => { const i = Math.max(0, CURVE.findIndex(c => c[0] >= s) - 1), [a, b] = [CURVE[i], CURVE[i + 1]]; return a[k] + (b[k] - a[k]) * (s - a[0]) / (b[0] - a[0]); };
    const strip = (M, a, b, d, e, col, size, lift, D = d, E = e) => lay(world, M, [along(a, d), along(b, D), along(b, E), along(a, e)], col, size, TURN, lift);
    const green = rgb('#8d8b62'), dry = rgb('#8f9468');
    for (let i = 0; i + 1 < CURVE.length; i++) {
        const [a, m, v] = CURVE[i], [b, n, w] = CURVE[i + 1];
        strip(B, a, b, m - v, m + v, pink, 1.6, 0.035, n - w, n + w); strip(B, a, b, m - 0.47, m + 0.47, grey, 1.6, 0.045, n - 0.47, n + 0.47);
        for (const d of [-0.5, 0.5]) strip(R, a, b, m + d - 0.04, m + d + 0.04, steel, 1.6, 0.055, n + d - 0.04, n + d + 0.04);
        strip(E, a, b, m + v, 5.2, green, 3.7, 0.02, n + w, 5.2);
    }
    const south = s => value(s, 1) - value(s, 2);
    for (const [a, b, d, e] of [[124, 150, -5, -5], [170, 195.5, -5, -5], [224.6, 240, -4.8, -4.4], [240, 254, -4.4, -4.1], [276.4, 285, -3.8, -3.7], [285, 318, -3.7, -3.3], [318, 321, -3.3, -3.2]]) strip(E, a, b, d, south(a), dry, 3.7, 0.02, e, south(b));
    for (const p of [[[199.4, -1.75], [224.3, -1.75], [224.3, -3.36], [203.5, -3.36]], [[195.5, -5], [199.8, -5], [195.5, -1.85]], [[327.8, -0.7], [342, -0.7], [342, 3.5], [327.8, 3.5]]]) lay(world, E, p.map(q => along(...q)), dry, 3.7, TURN, 0.02);
    for (const p of RAMPS) lay(world, B, p.map(q => along(...q)), rgb('#c9c4ba'), 1.6, TURN, 0.03);
    const zero = world.height(...along(240, 0));
    for (const line of WALLS) for (let i = 0; i + 1 < line.length; i++) {
        const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), [p, q] = [along(a[0], a[1]), along(b[0], b[1])];
        if (l > 0.01) slab(S, p, q, zero + (a[1] > 5 ? 0.5 : -0.25), zero + a[2], zero + b[2]);
        world.addLine(...p, ...q);
    }
    const [x, z] = along(288.1, -3.75);                    // a pillar in the wall
    S.box(x, zero - 0.25, z, 0.5, 3.15, 0.42, 4, rgb('#d8c6a6'), TURN); world.addCircle(x, z, 0.3);
}

// The line of the promenade in short steps, from the west to Bar Stop: a point i steps along and d to its south side, and the
// steps that lie between two crossing streets
function promenade(world) {
    const way = world.streets.find(s => s.name === 'Passeig del tren' && s.pts.length > 9);
    if (!way) return null;
    const cars = world.streets.filter(s => s.kind !== 'pedestrian' && s.kind !== 'footway' && s.kind !== 'path');
    const far = (x, z) => cars.every(({ pts }) => pts.slice(1).every((q, i) => {
        const p = pts[i], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1)));
        return Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z) > 5;
    }));
    const line = [];
    for (let i = 0; i + 1 < way.pts.length; i++) {
        const [p, q] = [way.pts[i], way.pts[i + 1]], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.5);
        for (let k = 0; k < n; k++) line.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
    }
    const last = line.findIndex(p => p[0] > 314.5);
    const side = line.map((p, i) => { const a = line[Math.max(0, i - 2)], b = line[Math.min(line.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const at = (i, d) => [line[i][0] + side[i][0] * d, line[i][1] + side[i][1] * d];
    const steps = [];
    for (let i = 0; i < last; i++) if (far(...line[i]) && far(...line[i + 1])) steps.push(i);
    return { line, at, steps, edge: i => line[i][0] > 242 && line[i][0] < 297 ? 4.6 : 3.7 };       // how far the grass reaches
}

// Trees on the promenade and the pavement beside it stand in its grass. Moves the tree [x, z] there; false if it stands elsewhere.
let grass;
export function toVerge(world, t) {
    grass ??= (p => p ? p.steps.filter(i => p.line[i][0] < 306).flatMap(i => [-1, 1].map(s => { const d = s * (2.3 + p.edge(i)) / 2; return [p.at(i, d), p.at(i + 1, d)]; })) : [])(promenade(world));
    if (world.ground(t[0], t[1]).street < -0.4) return false;
    let best = 6.5, spot = null;
    for (const [a, b] of grass) {
        const dx = b[0] - a[0], dz = b[1] - a[1], f = Math.max(0, Math.min(1, ((t[0] - a[0]) * dx + (t[1] - a[1]) * dz) / (dx * dx + dz * dz))), x = a[0] + dx * f, z = a[1] + dz * f, l = Math.hypot(x - t[0], z - t[1]);
        if (l < best) { best = l; spot = [x, z]; }
    }
    if (spot) [t[0], t[1]] = spot;
    return !!spot;
}

// The promenade towards the west: worn asphalt between verges of grass, up to every street that crosses it
function walk(world, group, E, tex, shade) {
    const way = promenade(world), A = new Mesher(), col = evenly('asphalt').multiply(new THREE.Color(0.33, 0.295, 0.265)).toArray();
    if (!way) return;
    const { line, at, steps, edge } = way;
    for (const i of steps) {
        const strip = (M, d, e, c, size, lift) => lay(world, M, [at(i, d), at(i + 1, d), at(i + 1, e), at(i, e)], c, size, 0, lift);
        strip(A, -2.3, 2.3, col, 4.5, 0.035);
        if (line[i][0] < 306) for (const s of [-1, 1]) strip(E, s * 2.3, s * edge(i), rgb('#7f9468'), 3.7, 0.02);
    }
    if (!A.empty) group.add(A.mesh(shade(new THREE.MeshLambertMaterial({ map: tex.asphalt, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), false));
}

// The gardens on both sides of the promenade between the pergola and the next crossing: low walls with a wire
// fence on top, higher ones of blocks at the west end. Metres along the promenade and to its south side, height, fence.
function sides(world, F, S) {
    const O = [231.47, -226.4], u = [0.7565, 0.654], p = (s, d) => [O[0] + u[0] * s - u[1] * d, O[1] + u[1] * s + u[0] * d], turn = Math.atan2(-u[1], u[0]);
    for (const [from, to, d, h, wire, M, col] of [[15, 31, 4.6, 1.65, 0, S, '#c9c0b2'], [31, 84, 4.6, 0.65, 1, S, '#dcc6a0'], [40.5, 50, -6.3, 2.2, 0, F, '#bdb8b0'], [50, 84, -5.6, 0.5, 1, F, '#d3c8b8']]) {
        const n = Math.round((to - from) / 2.4), l = (to - from) / n;
        for (let i = 0; i < n; i++) {
            const s = from + (i + 0.5) * l, [x, z] = p(s, d), y = world.height(x, z);
            M.box(x, y - 0.4, z, l + 0.02, h + 0.4, 0.22, 4, rgb(col), turn);
            if (!wire) continue;
            F.box(x, y + h, z, 0.04, 0.95, 0.04, 1, rgb('#8d928c'), turn);
            for (const up of [0.15, 0.4, 0.65, 0.9]) F.box(x, y + h + up, z, l + 0.02, 0.012, 0.012, 1, rgb('#7f857f'), turn);
        }
        world.addLine(...p(from, d), ...p(to, d));
    }
}

// Where the promenade meets the street beside Bar Stop: the steel pergola, and beside the street lamp the board for notices
function pergola(world, F) {
    const steel = rgb('#4f5a57'), a = Math.atan2(-33.28, 28.5), u = [Math.cos(a), -Math.sin(a)], w = [-u[1], u[0]], C = [314.6, -149.0], turn = a;
    const p = (s, d) => [C[0] + u[0] * s + w[0] * d, C[1] + u[1] * s + w[1] * d];
    for (let s = -4.5; s <= 4.6; s += 3) for (const d of [-1.7, 1.7]) { const [x, z] = p(s, d), y = world.height(x, z); F.box(x, y - 0.1, z, 0.09, 2.75, 0.09, 1, steel, turn); world.addCircle(x, z, 0.1); }
    const y = world.height(...C) + 2.62;
    for (const d of [-1.7, 1.7]) { const [x, z] = p(0, d); F.box(x, y, z, 9.6, 0.12, 0.08, 1, steel, turn); }
    for (let s = -4.7; s <= 4.75; s += 0.31) { const [x, z] = p(s, 0); F.box(x, y + 0.12, z, 0.05, 0.07, 3.9, 1, rgb('#9a8f7c'), turn); }
    // the board: two wooden posts, a brown panel and a small roof of boards
    const [x, z] = [331.75, -135.35], g = world.pavement(x, z), wood = rgb('#9a5c30'), b = 0.13, q = d => [x + Math.cos(b) * d, z - Math.sin(b) * d];
    for (const d of [-0.72, 0.72]) { const [X, Z] = q(d); F.box(X, g - 0.1, Z, 0.13, 2.35, 0.13, 1, wood, b); world.addCircle(X, Z, 0.15); }
    F.box(x, g + 0.95, z, 1.32, 1.15, 0.05, 1, rgb('#5d3822'), b);
    const M = new THREE.Matrix4().makeRotationY(b).setPosition(x, g + 2.28, z);
    for (const s of [-1, 1]) F.add(new THREE.BoxGeometry(1.95, 0.05, 0.55).rotateX(s * 0.42).translate(0, 0.06, s * 0.24), M, rgb('#6b4a33'));
}

// The bed between the square and the street: a bank of grey blocks leans against it from the pavement,
// highest along the street and falling to a low kerb at the square. Heights and outline are from the laser survey of 2024,
// the blocks, the plants, the benches and the lamps are after photos of December 2026.
// s runs 20 m along the street from the north end, d towards the square: foot of the bank, its edge, the kerb.
const BANK = { o: [334, -50.5], u: [0.38625, 0.92239], from: -1.7, to: 18.3, foot: -0.6, edge: 0.22, back: 2, hip: 0.8, high: 0.5, low: 0.12 };
const onBank = (s, d) => [BANK.o[0] + BANK.u[0] * s + BANK.u[1] * d, BANK.o[1] + BANK.u[1] * s - BANK.u[0] * d];
const BED = [[345.0, 37.0], [345.6, 41.8], [348.9, 46.4], [353.2, 48.2], [357.3, 46.2], [357.6, 43.2]];      // in front of the house
const ROUND = [345.5, 54, 1.75];                                         // the small bed beside the sculpture
export const STATION_LAMPS = [[331.9, 58.9], [342.8, 63.3], [343.9, 54.6], [335.9, 51.7], [345.4, 45.7], [341.9, 38.7]].map(at);
export const nearStation = ([x, z]) => Math.hypot(x - 343, z + 52) < 15;

function blocks() {
    const c = document.createElement('canvas'), n = 512, r = rng('blocks');
    c.width = c.height = n;
    const g = c.getContext('2d'), h = n / 6, w = n / 2;
    g.fillStyle = '#4d4c4b'; g.fillRect(0, 0, n, n);
    for (let j = 0; j < 6; j++) for (let i = -1; i < 3; i++) {
        const x = i * w + (j % 2) * w / 2, y = j * h, v = 150 + ((i + 2) % 2 * 17 + j * 29) % 23;
        g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(x + 3, y + 5, w - 6, h - 8);
        g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 3, y + 5, w - 6, 7);
        g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 3, y + h - 14, w - 6, 11);
    }
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.10)'; g.fillRect(r() * n, r() * n, 2, 2); }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    return t;
}

function posts(world, group, materials) {
    const M = new Mesher();
    let k = 0, d = 0.6;
    // where the promenade begins there are some on both sides of it
    for (const o of [-4.6, -2.7, 2.6, 4.8, 7]) { const [x, z] = along(START - 0.35, o); M.box(x, world.height(x, z) - 0.1, z, 0.13, 1.0, 0.13, 1, [0.03, 0.032, 0.035], TURN); world.addCircle(x, z, 0.1); }
    EDGE.slice(1).forEach((q, i) => {
        const p = EDGE[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
        for (; d < l; d += 2.5, k++) {
            const [x, z] = at([p[0] + (q[0] - p[0]) * d / l + n[0] * 0.25, p[1] + (q[1] - p[1]) * d / l + n[1] * 0.25]), y = world.height(x, z);
            M.box(x, y - 0.1, z, 0.13, 1.0, 0.13, 1, k === 1 || k === 3 ? rgb('#d9a92a') : [0.03, 0.032, 0.035], TURN);
            world.addCircle(x, z, 0.1);
        }
        d -= l;
    });
    group.add(M.mesh(materials.plain));
}

function gardens(world, group, materials, shade, F, E) {
    const M = new Mesher(), K = new Mesher(), { from, to, foot, edge, back, hip, high, low } = BANK, white = [0.86, 0.86, 0.86], earth = rgb('#8a7a58');
    const p = (s, d, up) => { const [x, z] = onBank(s, d); return [x, world.height(x, z) + up, z]; };
    const base = s => world.height(...onBank(s, foot)), crest = s => { const [x, z] = onBank(s, edge); return [x, base(s) + high, z]; };
    const kerb = s => { const q = p(s, back, 0); return [q[0], Math.min(q[1] + low, base(s) + high), q[2]]; };
    const T = (s, v) => [s / 0.8, v / 0.96], slope = Math.hypot(edge - foot, high);
    const a = from + hip, b = to - hip, n = 18;
    const face = (P, Q, R, S, tp, tq, tr, ts) => M.quad(P, Q, R, S, tp, tq, tr, ts, white);
    for (let i = 0; i < n; i++) {
        const s = a + (b - a) * i / n, e = a + (b - a) * (i + 1) / n;
        face(p(s, foot, -0.05), p(e, foot, -0.05), crest(e), crest(s), T(s, 0), T(e, 0), T(e, slope), T(s, slope));
        K.quad(crest(s), crest(e), kerb(e), kerb(s), [s / 3, 0], [e / 3, 0], [e / 3, 0.6], [s / 3, 0.6], earth);
        const [x, z] = onBank((s + e) / 2, back + 0.05);
        F.box(x, world.height(x, z) - 0.1, z, (b - a) / n + 0.02, low + 0.12, 0.12, 1, rgb('#b9b1a2'), Math.atan2(-BANK.u[1], BANK.u[0]));
    }
    // both ends lean in the same way, down to the kerb of the square
    M.tri(p(from, foot, -0.05), p(a, foot, -0.05), crest(a), T(from, 0), T(a, 0), T(a, slope), white);
    M.tri(p(b, foot, -0.05), p(to, foot, -0.05), crest(b), T(b, 0), T(to, 0), T(b, slope), white);
    face(p(from, back, -0.05), p(from, foot, -0.05), crest(a), kerb(a), T(back, 0), T(foot, 0), T(edge, slope), T(back, 0.3));
    face(p(to, foot, -0.05), p(to, back, -0.05), kerb(b), crest(b), T(foot, 0), T(back, 0), T(back, 0.3), T(edge, slope));
    const corners = [[from, foot], [to, foot], [to, back], [from, back]].map(q => onBank(...q));
    corners.forEach((q, i) => world.addLine(...q, ...corners[(i + 1) % 4]));
    group.add(M.mesh(shade(new THREE.MeshLambertMaterial({ map: blocks(), vertexColors: true, side: THREE.DoubleSide }))));
    group.add(K.mesh(shade(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))));

    // the bed in front of the house and the small one beside the sculpture, each with a kerb of stone
    const [cx, cn, half] = ROUND, small = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [cx + (i * 0.93 - j * 0.36) * half, cn + (i * 0.36 + j * 0.93) * half]);
    for (const [bed, all] of [[BED, false], [small, true]]) {
        const pts = bed.map(at);
        lay(world, E, pts, rgb('#8a9160'), 3.7, 0, 0.06);
        pts.forEach((q, i) => {
            if (!all && i === pts.length - 1) return;
            const r = pts[(i + 1) % pts.length], l = Math.hypot(r[0] - q[0], r[1] - q[1]), k = Math.ceil(l / 1.2);
            for (let j = 0; j < k; j++) { const t = (j + 0.5) / k, x = q[0] + (r[0] - q[0]) * t, z = q[1] + (r[1] - q[1]) * t; F.box(x, world.height(x, z) - 0.1, z, l / k + 0.02, 0.27, 0.14, 1, rgb(j % 2 ? '#c2b8a4' : '#b8ae9b'), Math.atan2(q[1] - r[1], r[0] - q[0])); }
            world.addLine(...q, ...r);
        });
    }

    // plants: on the bank everything stands on its earth
    const raised = { height: (x, z) => { const dx = x - BANK.o[0], dz = z - BANK.o[1], d = dx * BANK.u[1] - dz * BANK.u[0]; return world.height(x, z) + 0.42 - 0.17 * Math.max(0, d); } };
    const bank = l => l.map(([s, d, ...rest]) => [...onBank(s, d), ...rest]);
    // a cut back tree at the end: a pale trunk that forks into two long limbs with a tuft of leaves on each
    const [tx, tz] = onBank(-0.1, 0.75), ty = raised.height(tx, tz), bark = rgb('#a2917a'), q = (l, y) => [tx + BANK.u[0] * l, ty + y, tz + BANK.u[1] * l];
    const limbs = [[[0, -0.2], [0.05, 0.7], [0, 1.35], 0.12, 0.1], [[0, 1.3], [-0.5, 1.75], [-0.75, 2.5], 0.07, 0.045], [[0, 1.3], [0.45, 1.7], [0.7, 2.5], 0.075, 0.05]];
    for (const [a0, a1, a2, r0, r1] of limbs) F.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a0, a1, a2].map(v => new THREE.Vector3(...q(...v)))), 8, (r0 + r1) / 2, 7), new THREE.Matrix4(), bark);
    group.add(shrubs({ height: () => ty + 2.2 }, [[...q(-0.8, 0).filter((v, i) => i !== 1), 0.48]], materials), shrubs({ height: () => ty + 2.1 }, [[...q(0.85, 0).filter((v, i) => i !== 1), 0.8]], materials));
    group.add(shrubs(raised, bank([[4.6, 0.85, 1.55], [6.2, 0.95, 1.5], [5.4, 1.1, 1.7], [8.0, 0.8, 1.15], [9.5, 0.9, 1.1], [10.7, 0.9, 0.75]]), materials));
    group.add(shrubs(raised, bank([[0.7, 1, 0.22], [1.3, 0.7, 0.28], [2.0, 1.1, 0.3], [2.6, 0.6, 0.25], [12, 0.8, 0.3], [13.1, 1, 0.35], [14.2, 0.7, 0.28], [16.7, 0.9, 0.3]]), materials));
    group.add(palmTrees(raised, bank([[15.7, 0.8, 5.0]]), materials), palmTrees(world, [[...at([351.5, 43]), 7.6]], materials));
    world.addCircle(...at([351.5, 43]), 0.35);
    const olives = [[332.6, 60.3, 1.7, 4.4], [340.3, 62.9, 1.8, 4.6]].map(([x, n, ...o]) => [...at([x, n]), ...o]);
    group.add(crowns(world, olives, '#93a083', materials));
    for (const [x, z] of olives) world.addCircle(x, z, 0.35);
    // a sago palm among lavender
    const [X, Z] = at([cx + 0.3, cn - 0.2]), Y = world.height(X, Z) + 0.3, green = rgb('#5f7f3a');
    for (let i = 0; i < 22; i++) {
        const t = i * 2.4, up = 0.35 + (i % 4) * 0.2, q = (l, y) => [X + Math.cos(t) * l, Y + y, Z + Math.sin(t) * l], w = [-Math.sin(t) * 0.09, 0, Math.cos(t) * 0.09];
        const o = (v, k) => [v[0] + w[0] * k, v[1], v[2] + w[2] * k], A = q(0.05, 0), B2 = q(0.5, up), C = q(0.95, up * 0.75);
        for (const [k, m] of [[1, -1], [-1, 1]]) { F.quad(o(A, k * 0.4), o(A, m * 0.4), o(B2, m), o(B2, k), [0, 0], [0, 0], [0, 0], [0, 0], green); F.quad(o(B2, k), o(B2, m), o(C, m * 0.2), o(C, k * 0.2), [0, 0], [0, 0], [0, 0], [0, 0], green); }
    }
    group.add(shrubs(world, [[-1.1, -0.9, 0.42], [-1.2, 0.4, 0.38], [-0.3, 1.1, 0.4], [1.1, 0.9, 0.36], [0.9, -1.1, 0.4], [-0.1, -1.2, 0.34]].map(([i, j, k]) => [...at([cx + i, cn + j]), k]), materials));

    // benches of brown steel with a seat and a back of planks: along the bank and in front of the bed of the house
    const face2 = Math.atan2(BANK.u[1], -BANK.u[0]), list = [[5, 2.75], [9.2, 2.75], [11.5, 2.75]].map(q => [...onBank(...q), face2]);
    list.push([...at([347.0, 45.6]), -2.35], [...at([345.0, 42.9]), -1.75]);
    for (const [x, z, t] of list) {
        const y = world.height(x, z), c = Math.cos(t), s = Math.sin(t), rust = rgb('#7a3f2b'), wood = rgb('#a5643a');
        const put = (l, o, up, w, h, d, col) => F.box(x + c * l + s * o, y + up, z - s * l + c * o, w, h, d, 1, col, t);
        for (const o of [-0.12, 0.05, 0.22]) put(0, o, 0.42, 1.9, 0.045, 0.15, wood);
        for (const up of [0.58, 0.76]) put(0, -0.27, up, 1.9, 0.14, 0.04, wood);
        for (const l of [-0.72, 0.72]) { put(l, 0.03, 0, 0.07, 0.42, 0.42, rust); put(l, -0.31, 0.3, 0.07, 0.6, 0.05, rust); }
        world.addLine(x - c * 0.95, z + s * 0.95, x + c * 0.95, z - s * 0.95);
    }
}

// The tall dark woman with a crown of glass, on a base like a rock with a hollow, inside a ring of posts with a chain
function statue(world, F, D) {
    const [x, z] = STATUE, y = world.height(x, z), bronze = rgb('#3d3b3c'), rock = rgb('#5a585a'), rust = rgb('#4a2a1e'), M = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x, y, z);
    const add = (g, col) => F.add(g, M, col);
    add(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.55, 1.15, 1.75).translate(0.2, -0.05, 0.3), rock);
    add(new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.1, 0.5, 1.25).translate(0.1, -0.05, -1.4), rock);
    add(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 20).translate(0.2, 1.1, 0), rgb('#7c675a'));
    for (const [a, b] of [[-0.4, 0.15], [0.4, 0.15], [-0.4, -0.2], [0.4, -0.2]]) add(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8).translate(0.2 + a, 1.22, b), rust);
    // radius of the robe at each height: narrow hem, wide hips, slim shoulders
    const robe = [[0, 0], [0.40, 0], [0.47, 0.12], [0.47, 0.6], [0.52, 1.0], [0.56, 1.2], [0.5, 1.5], [0.41, 1.95], [0.35, 2.4], [0.33, 2.75], [0.28, 3.0], [0.15, 3.16], [0.095, 3.22], [0.09, 3.32]].map(p => new THREE.Vector2(...p));
    add(new THREE.LatheGeometry(robe, 26).scale(1.6, 1, 0.95).translate(0.2, 1.3, 0), bronze);
    add(new THREE.SphereGeometry(0.2, 18, 14).scale(0.92, 1.3, 1.05).translate(0.2, 4.82, 0.01), bronze);
    add(new THREE.SphereGeometry(0.03, 8, 6).translate(0.2, 4.82, 0.23), bronze);
    for (const s of [-1, 1]) {
        add(new THREE.CapsuleGeometry(0.085, 0.75, 4, 10).rotateZ(s * 0.16).translate(0.2 + s * 0.52, 3.8, 0.02), bronze);
        add(new THREE.CapsuleGeometry(0.07, 0.42, 4, 10).rotateX(-1.2).rotateY(-s * 0.7).translate(0.2 + s * 0.42, 3.42, 0.28), bronze);
    }
    add(new THREE.CylinderGeometry(0.21, 0.19, 0.17, 18).translate(0.2, 5.1, 0), rgb('#9a9a9c'));
    const r = rng('crown');
    for (let i = 0; i < 22; i++) {
        const a = i * 2.4, w = 0.05 + 0.13 * Math.sqrt(i / 22), h = 0.95 - w * 2.2 + r() * 0.2, q = [0.2 + Math.cos(a) * w, Math.sin(a) * w];
        add(new THREE.CylinderGeometry(0.006, 0.01, h, 4).translate(0, h / 2, 0).rotateX(Math.sin(a) * 0.12).rotateZ(-Math.cos(a) * 0.12).translate(q[0], 5.15, q[1]), rgb('#b9bcc6'));
        for (let k = 0; k < 2; k++) add(new THREE.SphereGeometry(0.018 + r() * 0.02, 6, 5).translate(q[0] * (1 + 0) + Math.cos(a) * 0.05, 5.3 + r() * h * 0.7, q[1] * 1.3), rgb(['#3f49b8', '#8f7bd0', '#7fa0dc'][i % 3]));
    }
    world.addCircle(x, z, 2.0);
    // posts and a chain that hangs between them
    const ring = [[343.6, 58.9], [344.6, 61.2], [347.0, 62.2], [349.4, 61.7], [350.6, 59.6], [350.0, 57.5], [347.8, 56.5], [345.0, 56.9]].map(at);
    ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length], g = world.height(...p), h = world.height(...q);
        F.prism(p[0], g - 0.1, p[1], 0.055, 0.055, 1.0, 10, 1, rust);
        world.addLine(...p, ...q);
        for (let k = 0; k < 26; k++) {
            const t = (k + 0.5) / 26, sag = 0.82 - 0.38 * 4 * t * (1 - t);
            F.box(p[0] + (q[0] - p[0]) * t, g + (h - g) * t + sag, p[1] + (q[1] - p[1]) * t, 0.12, k % 2 ? 0.045 : 0.02, k % 2 ? 0.02 : 0.045, 1, rust, Math.atan2(p[1] - q[1], q[0] - p[0]));
        }
    });
}

// The machines of the park, in grey steel with blue plates
function gym(world, F) {
    const steel = rgb('#6f737b'), blue = rgb('#2f6fc0'), pale = rgb('#7fa9c4'), white = rgb('#eceef0'), black = rgb('#2c3036');
    const spot = (s, d, turn) => { const [x, z] = along(s, d); world.addCircle(x, z, 0.6); return new THREE.Matrix4().makeRotationY(turn).setPosition(x, world.height(x, z) + 0.05, z); };
    const tube = (m, a, b, r, col) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), v = q.clone().sub(p); F.add(new THREE.CylinderGeometry(r, r, v.length(), 8), m.clone().multiply(new THREE.Matrix4().compose(p.add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()), new THREE.Vector3(1, 1, 1))), col); };
    const block = (m, x, y, z, w, h, d, col) => F.add(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), m, col);
    const seat = (m, handles) => {
        F.add(new THREE.CylinderGeometry(0.2, 0.31, 0.5, 4).rotateY(Math.PI / 4).translate(0, 0.25, 0), m, steel);
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) block(m, s * 0.19, 0.12 + i * 0.09, 0, 0.012, 0.035, 0.26, pale);
        tube(m, [0, 0.5, 0], [0, 0.62, 0], 0.04, steel); block(m, 0, 0.62, 0, 0.42, 0.035, 0.36, black);
        F.add(new THREE.BoxGeometry(0.38, 0.52, 0.03).rotateX(-0.15).translate(0, 0.95, -0.22), m, black);
        if (handles) for (const s of [-1, 1]) { tube(m, [s * 0.25, 0.12, 0.1], [s * 0.3, 0.3, 0.75], 0.03, steel); tube(m, [s * 0.3, 0.3, 0.75], [s * 0.3, 0.78, 1.15], 0.03, steel); tube(m, [s * 0.3, 0.78, 1.15], [s * 0.3, 0.88, 1.24], 0.036, white); }
    };
    seat(spot(32, 5.2, 2.2), true); seat(spot(36, 6.2, 2.2), true); seat(spot(52.5, 6.2, -0.9), false);
    {   // walking machine: a curved mast, two swinging arms and pedals
        const m = spot(26, 5.8, 2.5);
        tube(m, [0, 0, 0.55], [0, 0.45, 0.62], 0.045, steel); tube(m, [0, 0.45, 0.62], [0, 1.25, 0.5], 0.045, steel); tube(m, [-0.3, 1.25, 0.5], [0.3, 1.25, 0.5], 0.05, steel); tube(m, [0, 0.06, 0.5], [0, 0.06, -0.75], 0.045, steel);
        for (const s of [-1, 1]) { tube(m, [s * 0.27, 0.25, 0.45], [s * 0.25, 1.85, 0.42 + s * 0.12], 0.028, steel); tube(m, [s * 0.25, 1.7, 0.42 + s * 0.11], [s * 0.25, 1.86, 0.42 + s * 0.12], 0.036, white); tube(m, [s * 0.27, 0.3, 0.45], [s * 0.17, 0.4, -0.65], 0.025, steel); block(m, s * 0.24, 0.33, -0.12, 0.16, 0.04, 0.42, steel); }
        F.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 18).rotateZ(Math.PI / 2).translate(0, 0.5, -0.65), m, steel); tube(m, [0, 0.06, -0.65], [0, 0.5, -0.65], 0.05, steel);
        block(m, 0, 1.1, 0.57, 0.24, 0.3, 0.02, white);
    }
    {   // two wheels to turn by hand
        const m = spot(43.5, 5.8, 0.4);
        block(m, 0, 0, 0, 0.09, 1.0, 0.09, steel); block(m, 0, 0.98, 0, 0.95, 0.09, 0.09, steel);
        for (const s of [-1, 1]) { F.add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 20).rotateZ(Math.PI / 2).translate(s * 0.5, 1.02, 0), m, white); F.add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 20).rotateZ(Math.PI / 2).translate(s * 0.52, 1.02, 0), m, blue); tube(m, [s * 0.52, 1.14, 0], [s * 0.7, 1.14, 0], 0.02, white); }
    }
    {   // the board with the rules, on two posts
        const m = spot(55.8, 4.6, Math.atan2(-0.56835, 0.82278) - Math.PI / 2);
        for (const s of [-1, 1]) block(m, s * 0.42, 0, 0, 0.07, 1.9, 0.07, rgb('#77808c'));
        block(m, 0, 0.95, 0, 0.86, 1.0, 0.05, rgb('#4a5a86')); for (const z of [-0.03, 0.03]) block(m, 0, 1.1, z, 0.74, 0.46, 0.005, white);
    }
}
