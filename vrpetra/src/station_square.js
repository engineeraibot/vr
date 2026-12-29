// The square of the old station, the exercise park and the paving of the promenade and of Carrer del Sol, after photos and
// videos taken there in December 2026. Places are from the aerial photo.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { drape } from './ground.js';
import { evenly } from './textures.js';
import { SETTS, rng } from './world.js';

const at = ([x, n]) => [x, -n];
const P0 = [324.78, 137.09], DIR = [0.5833, -0.8123], OUT = [0.8123, 0.5833];             // the promenade: a point, its direction, towards the park
const along = (s, d) => at([P0[0] + DIR[0] * s + OUT[0] * d, P0[1] + DIR[1] * s + OUT[1] * d]);
const STATUE = at([344.8, 54.2]);
const OCHRE = [[343.6, 65.8], [344, 79.5], [360.5, 82.5], [367.5, 72.5], [377, 59], [373, 52.5], [362, 58.5], [352, 65]];
const LANE = [[340.8, 74.5], [343.4, 74.5], [344, 79.5], [347.5, 81.5], [336, 109], [329, 125], [322, 126.5], [331.2, 99.7]];
const GREY = [[331.8, 60.6], [342.6, 65.2], [352, 65], [362, 58.5], [368, 50.5], [363, 47.5], [345, 38.5], [341.5, 38.5]];

// Paving a little above the terrain, with its own colour
function lay(world, M, points, col, size = 1.6, turn = 0.31, lift = 0.025) {
    const c = Math.cos(turn), s = Math.sin(turn), up = p => [p[0], world.height(p[0], p[1]) + lift, p[1]], uv = p => [(p[0] * c - p[1] * s) / size, (p[0] * s + p[1] * c) / size];
    for (const t of THREE.ShapeUtils.triangulateShape(points.map(p => new THREE.Vector2(...p)), [])) {
        const [a, b, d] = t.map(i => points[i]), flip = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0;
        drape(world, flip ? [a, d, b] : [a, b, d], (p, q, r) => M.tri(up(p), up(q), up(r), uv(p), uv(q), uv(r), col));
    }
}

export function buildStationSquare(world, materials, tex, shade) {
    const group = new THREE.Group(), B = new Mesher(), F = new Mesher(), S = new Mesher(), D = new Mesher(), G = new Mesher(), E = new Mesher();
    const steel = [0.1, 0.09, 0.09], grey = rgb('#c9c3b8'), ochre = rgb('#cdbdab'), pink = rgb('#cfb0a0');
    for (const [x0, z0, x1, z1, w] of SETTS) {
        const l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l * w, nz = (x1 - x0) / l * w;
        lay(world, B, [[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]], rgb('#c4bbae'), 1.6, Math.atan2(z1 - z0, x1 - x0) * -1);
    }
    if (world.data.buildings.some(b => b.k === 'station')) {
        lay(world, B, OCHRE.map(at), ochre); lay(world, B, GREY.map(at), grey);
        // the promenade: pinkish brick, grey between the two lines of the rails of the old railway
        const turn = Math.atan2(DIR[1], DIR[0]), strip = (a, b, d, e, col, lift) => lay(world, col === steel ? F : B, [along(a, d), along(b, d), along(b, e), along(a, e)], col, 1.6, turn, lift);
        strip(3, 124, -1.75, 1.75, pink, 0.035); strip(3, 124, -0.47, 0.47, grey, 0.045);
        for (const d of [-0.5, 0.5]) strip(3, 124, d - 0.04, d + 0.04, steel, 0.055);
        strip(36, 66, -5.3, -2.9, ochre, 0.03);
        // grass on both sides of it and under the plane trees
        for (const [a, b, d, e] of [[14, 57.2, 1.75, 3.25], [57.2, 124, 1.75, 6], [14, 58, -2.9, -1.75], [14, 36, -9, -2.9], [36, 58, -11, -5.3]]) lay(world, E, [along(a, d), along(b, d), along(b, e), along(a, e)], rgb('#8f9468'), 3.7, turn, 0.02);
        // --- the soft floor of the exercise park
        for (const [a, b, d, e, col, lift] of [[20, 40, 3.4, 8.1, '#3a66a0', 0.05], [40, 57, 3.4, 8.1, '#6f8f6c', 0.05], [49, 50.2, 2.2, 5.6, '#35558f', 0.06]]) lay(world, F, [along(a, d), along(b, d), along(b, e), along(a, e)], rgb(col), 1.6, turn, lift);
        for (const [a, b, d, e] of [[20, 57, 3.25, 3.4], [20, 57, 8.1, 8.25], [19.85, 20, 3.25, 8.25], [57, 57.15, 3.25, 8.25]]) strip(a, b, d, e, rgb('#c9c6be'), 0.07);
        gym(world, F);
        // low wall of sandstone behind it
        for (let s = 14; s < 47; s += 2.2) { const [x, z] = along(s + 1.1, 8.95); S.box(x, world.height(x, z) - 0.4, z, 2.2, 1.25, 0.38, 4, rgb('#e2c9a0'), Math.atan2(DIR[1], DIR[0])); }
        { const [a, b] = [along(14, 8.95), along(47.2, 8.95)]; world.addLine(...a, ...b); }
        statue(world, F, D);
        // cypresses beside the station and round clipped bushes
        for (const [x, n, h, w] of [[366.2, 56.6, 17, 1.7], [368.8, 54.0, 18, 1.9], [371.3, 52.2, 16, 1.7]]) {
            const [X, Z] = at([x, n]), y = world.height(X, Z);
            G.prism(X, y + 1.2, Z, w * 0.75, w, h * 0.3, 10, 1.5, rgb('#37502d')); G.prism(X, y + 1.2 + h * 0.3, Z, w, w * 0.7, h * 0.35, 10, 1.5, rgb('#3e5a32'), 0.3, false); G.prism(X, y + 1.2 + h * 0.65, Z, w * 0.7, 0.05, h * 0.35 - 1.2, 10, 1.5, rgb('#3e5a32'), 0, false);
            F.prism(X, y - 0.2, Z, 0.26, 0.24, 1.6, 7, 1, rgb('#8b7863')); world.addCircle(X, Z, 0.5);
        }
        for (const [x, n, r] of [[352.3, 60.8, 1.25], [356.2, 55.4, 1.2], [351.2, 46.7, 1.6], [337.6, 46.8, 1.5], [358.6, 50.4, 1.3]]) {
            const [X, Z] = at([x, n]), y = world.height(X, Z);
            G.add(new THREE.SphereGeometry(r, 16, 10).scale(1, 0.72, 1), new THREE.Matrix4().makeTranslation(X, y + 0.75 + r * 0.6, Z), rgb('#4a6334'), 1.5);
            F.prism(X, y - 0.1, Z, 0.1, 0.1, 1.0, 6, 1, rgb('#6d5a45')); world.addCircle(X, Z, r * 0.8);
        }
    }
    if (!B.empty && world.data.buildings.some(b => b.k === 'station')) {          // the lane between the houses and the plane trees
        const A = new Mesher();
        lay(world, A, LANE.map(at), evenly('asphalt').multiplyScalar(0.3).toArray(), 4.5, 0, 0.035);
        group.add(A.mesh(shade(new THREE.MeshLambertMaterial({ map: tex.asphalt, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), false));
    }
    if (!E.empty) group.add(E.mesh(shade(new THREE.MeshLambertMaterial({ map: tex.soil, vertexColors: true, color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), false));
    const brick = shade(new THREE.MeshLambertMaterial({ map: tex.setts, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    group.add(B.mesh(brick, false));
    for (const [m, mat] of [[F, materials.plain], [S, materials.stone], [D, materials.dark], [G, materials.leaves]]) if (!m.empty) group.add(m.mesh(mat));
    return group;
}

// The tall dark woman with a crown of glass, on a base like a rock with a hollow, inside a ring of posts with a chain
function statue(world, F, D) {
    const [x, z] = STATUE, y = world.height(x, z), bronze = rgb('#3d3b3c'), rock = rgb('#5a585a'), rust = rgb('#4a2a1e'), M = new THREE.Matrix4().makeRotationY(-0.6).setPosition(x, y, z);
    const add = (g, col) => F.add(g, M, col);
    add(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.75, 1.15, 1.55).translate(0.35, -0.05, 0), rock);
    add(new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.25, 0.5, 1.1).translate(-1.35, -0.05, 0.1), rock);
    add(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 20).translate(0.2, 1.1, 0), rgb('#7c675a'));
    for (const [a, b] of [[-0.2, 0.15], [0.2, 0.15], [0, -0.22]]) add(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8).translate(0.2 + a, 1.22, b), rust);
    // radius of the robe at each height: narrow hem, wide hips, slim shoulders
    const robe = [[0, 0], [0.40, 0], [0.47, 0.12], [0.47, 0.6], [0.52, 1.0], [0.56, 1.2], [0.5, 1.5], [0.41, 1.95], [0.35, 2.4], [0.33, 2.75], [0.28, 3.0], [0.15, 3.16], [0.095, 3.22], [0.09, 3.32]].map(p => new THREE.Vector2(...p));
    add(new THREE.LatheGeometry(robe, 26).scale(1, 1, 0.8).translate(0.2, 1.3, 0), bronze);
    add(new THREE.SphereGeometry(0.2, 18, 14).scale(0.92, 1.3, 1.05).translate(0.2, 4.82, 0.01), bronze);
    add(new THREE.SphereGeometry(0.03, 8, 6).translate(0.2, 4.82, 0.23), bronze);
    for (const s of [-1, 1]) {
        add(new THREE.CapsuleGeometry(0.085, 0.75, 4, 10).rotateZ(s * 0.16).translate(0.2 + s * 0.35, 3.85, 0.02), bronze);
        add(new THREE.CapsuleGeometry(0.07, 0.42, 4, 10).rotateX(-1.2).rotateY(-s * 0.7).translate(0.2 + s * 0.3, 3.5, 0.24), bronze);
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
    const ring = [[338.4, 53.4], [340.6, 56.2], [344.0, 57.5], [347.6, 57.0], [349.9, 54.6], [349.3, 51.6], [346.2, 50.2], [342.4, 50.6]].map(at);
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
        const m = spot(55.8, 4.6, Math.atan2(-OUT[1], OUT[0]) - Math.PI / 2);
        for (const s of [-1, 1]) block(m, s * 0.42, 0, 0, 0.07, 1.9, 0.07, rgb('#77808c'));
        block(m, 0, 0.95, 0, 0.86, 1.0, 0.05, rgb('#4a5a86')); for (const z of [-0.03, 0.03]) block(m, 0, 1.1, z, 0.74, 0.46, 0.005, white);
    }
}
