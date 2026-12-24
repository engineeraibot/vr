// Street furniture and plants: monument, palms, cafe tables, garden walls, name plates, lanterns.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { rng, toPoints } from './world.js';
import { signAtlas } from './textures.js';

const STONE = rgb('#e6d2ab'), PALE = rgb('#efe0bf'), WOOD = rgb('#6b4a2e'), IRON = [0.03, 0.045, 0.04];

export function buildProps(world, materials, tex) {
    const group = new THREE.Group();
    const S = new Mesher(), P = new Mesher(), G = new Mesher();     // stone, plain colour, foliage
    const y = (x, z) => world.height(x, z);
    const r = rng('props');

    monument(world, S, P, G);

    // ---- palms: around the monument and in front of the church
    const palms = [[9.5, 6, 6.2], [-146, -76, 4.0]];
    // ---- plane trees, pines and cypresses near the squares and the church
    const round = [[-13, -7, 0.85], [-10, 9, 0.8], [-3, -13, 0.85], [8, -10, 0.8], [-122, -57, 0.8], [-108, -61.5, 0.75], [-140, -57, 0.7], [-146, -66, 0.55], [-129, -106, 1.1], [-120, -111, 1.0]];
    // ---- olive trees around the fountain
    const square = [[34.5, 15.5, 0.85], [45.5, 14.5, 0.8], [47.5, 24, 0.85], [37, 27.5, 0.8], [53, 14, 0.8], [54, 25, 0.85]];
    const cypress = [[-134, -97, 8.5], [-139, -99, 7.5], [-127, -101, 9], [-91, -113, 8]];
    for (const [x, z] of [...palms, ...round, ...square, ...cypress]) world.addCircle(x, z, 0.35);
    group.add(palmTrees(world, palms, materials));

    // ---- trees in yards and fields, wherever the ground map says it is free
    const olives = [], yards = [];
    for (let i = 0; i < 5200; i++) {
        const x = (r() * 2 - 1) * (world.half - 10), z = (r() * 2 - 1) * (world.half - 10);
        const g = world.ground(x, z);
        if (g.street > -2.2 || g.paved > -1 || g.built > -2.4) continue;
        const town = g.built > -3.95;
        if (town ? yards.length < 170 : olives.length < 520) (town ? yards : olives).push([x, z, town ? 0.35 + r() * 0.3 : 0.45 + r() * 0.35]);
    }
    group.add(crowns(world, round, '#6f9440', materials, 3.1), crowns(world, square, '#93a083', materials, 2.7), crowns(world, olives, '#8b9a68', materials, 1.2, true), crowns(world, yards, '#557f38', materials, 1.6, true));
    for (const [x, z, h] of cypress) {
        G.prism(x, y(x, z) + 0.5, z, 0.9, 1.05, h * 0.35, 9, 1.5, rgb('#3f5c30'));
        G.prism(x, y(x, z) + 0.5 + h * 0.35, z, 1.05, 0.05, h * 0.65, 9, 1.5, rgb('#46653a'), 0, false);
        P.prism(x, y(x, z) - 0.2, z, 0.16, 0.16, 1, 6, 1, WOOD);
    }

    // ---- garden walls
    for (const w of world.data.walls) {
        const p = toPoints(w);
        for (let i = 0; i + 1 < p.length; i++) gardenWall(world, S, p[i], p[i + 1], 1.9 + (w.length % 5) * 0.12, 0.3, rgb('#e2cca2'));
    }
    // ---- low wall with pillars in front of the church, open towards the square
    const yard = [[-145.6, -64], [-147.4, -72], [-152.3, -93], [-111.5, -116.5]];
    for (let i = 0; i + 1 < yard.length; i++) {
        const [a, b] = [yard[i], yard[i + 1]];
        gardenWall(world, S, a, b, 1.05, 0.45, rgb('#dfc99e'));
        world.addLine(a[0], a[1], b[0], b[1]);
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 7));
        for (let k = 0; k <= m; k++) {
            const x = a[0] + (b[0] - a[0]) * k / m, z = a[1] + (b[1] - a[1]) * k / m;
            const ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
            S.box(x, y(x, z) - 0.3, z, 0.7, 2.0, 0.7, 4, STONE, ang);
            S.box(x, y(x, z) + 1.7, z, 0.9, 0.16, 0.9, 4, PALE, ang);
            S.prism(x, y(x, z) + 1.86, z, 0.5, 0.02, 0.55, 4, 4, STONE, ang + Math.PI / 4, false);
        }
    }

    // ---- cafe terraces on both squares
    const terrace = (cx, cz, nx, nz, angle, color) => {
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
            const u = (i - (nx - 1) / 2) * 3.3, v = (j - (nz - 1) / 2) * 3.1;
            const x = cx + u * Math.cos(angle) + v * Math.sin(angle), z = cz - u * Math.sin(angle) + v * Math.cos(angle);
            cafeTable(P, x, y(x, z), z, r() * 6, (i + j) % 2 ? null : color);
            world.addCircle(x, z, 0.45);
        }
    };
    const T = 0.29;
    terrace(40, 14.5, 4, 1, T, '#efe6cf');
    terrace(6, 11.5, 3, 1, T, '#e7dcc0');
    terrace(49, 29, 3, 1, T, '#b5432f');

    // ---- fountain, post box, benches
    const fx = 41.0, fz = 20.6;
    const fy = y(fx, fz);
    S.prism(fx, fy - 0.4, fz, 2.75, 2.75, 0.78, 28, 4, STONE);
    P.prism(fx, fy + 0.31, fz, 2.45, 2.45, 0.08, 28, 1, rgb('#7fa3a8'));
    for (let i = 0; i < 28; i++) {                  // rim, hedge and low iron fence around the basin
        const a = (i + 0.5) / 28 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), t = Math.PI / 2 - a;
        S.box(fx + c * 2.6, fy + 0.36, fz + s * 2.6, 0.62, 0.12, 0.42, 4, PALE, t);
        if (i % 7 === 0) continue;                  // four gaps in the planting
        G.box(fx + c * 3.5, fy - 0.2, fz + s * 3.5, 0.86, 0.55, 0.9, 1.5, rgb('#5d7d3c'), t);
        P.box(fx + c * 4.05, fy + 0.42, fz + s * 4.05, 0.92, 0.03, 0.03, 1, IRON, t);
        for (const k of [-0.3, 0, 0.3]) P.box(fx + c * 4.05 - s * k, fy - 0.1, fz + s * 4.05 + c * k, 0.025, 0.53, 0.025, 1, IRON, t);
    }
    for (let i = 0; i < 5; i++) {                   // small jets
        const a = i * Math.PI * 2 / 5, d = i ? 0.8 : 0;
        P.prism(fx + Math.cos(a) * d, fy + 0.38, fz + Math.sin(a) * d, 0.05, 0.015, 0.7, 6, 1, rgb('#e8f1f2'));
    }
    world.addCircle(fx, fz, 4.1);
    P.prism(58.1, y(58.1, 30.1), 30.1, 0.28, 0.28, 1.25, 12, 1, rgb('#f2b705'));
    P.prism(58.1, y(58.1, 30.1) + 1.25, 30.1, 0.3, 0.05, 0.16, 12, 1, rgb('#d99f00'));
    world.addCircle(58.1, 30.1, 0.35);
    for (const [x, z, a] of [[-11, 2, 1.86], [11, -1, 1.86], [1, -11.5, T], [-120, -58.8, T], [-104, -63.5, T], [-138, -54, 1.86], [36, 29, T], [50, 9, T]]) bench(P, x, y(x, z), z, a);

    // ---- lanterns and name plates from the map data
    for (const [px, py, nx, ny] of world.data.lamps) {
        const x = px / 100, z = -py / 100, a = Math.atan2(nx, -ny), h = y(x, z) + 3.9;
        P.box(x + nx * 0.3, h + 0.75, z - ny * 0.3, 0.05, 0.05, 0.65, 1, IRON, a);
        P.box(x + nx * 0.6, h, z - ny * 0.6, 0.24, 0.42, 0.24, 1, rgb('#f7e8bd'), a);
        P.prism(x + nx * 0.6, h + 0.42, z - ny * 0.6, 0.26, 0.04, 0.24, 4, 1, rgb('#1f4a3a'), Math.PI / 4 - a);
        P.box(x + nx * 0.6, h - 0.05, z - ny * 0.6, 0.28, 0.05, 0.28, 1, rgb('#1f4a3a'), a);
    }
    const names = [...new Set(world.data.signs.map(s => s[4]))];
    const atlas = signAtlas(names);
    const N = new Mesher();
    for (const [px, py, nx, ny, name] of world.data.signs) {
        const x = px / 100 + nx * 0.05, z = -py / 100 - ny * 0.05, h = y(x, z) + 2.75;
        const ux = ny, uz = nx, w = 0.52;       // to the right when facing the plate
        const [u, v, du, dv] = atlas.uv(names.indexOf(name));
        const q = (s, t) => [x - ux * s, h + t, z - uz * s];
        N.quad(q(-w, 0), q(w, 0), q(w, 0.34), q(-w, 0.34), [u, v], [u + du, v], [u + du, v + dv], [u, v + dv], [1, 1, 1]);
    }
    group.add(N.mesh(new THREE.MeshLambertMaterial({ map: atlas.texture, side: THREE.DoubleSide }), false));

    group.add(S.mesh(materials.stone), P.mesh(materials.plain), G.mesh(materials.leaves));
    return group;
}

function gardenWall(world, S, a, b, h, w, col) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.05) return;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz * w / 2, nz = ux * w / 2;
    const parts = Math.max(1, Math.ceil(L / 5));
    for (let i = 0; i < parts; i++) {
        const s = L * i / parts, e = L * (i + 1) / parts;
        const p = [a[0] + ux * s, a[1] + uz * s], q = [a[0] + ux * e, a[1] + uz * e];
        const y0 = world.height(...p), y1 = world.height(...q);
        S.wall(p[0] + nx, p[1] + nz, q[0] + nx, q[1] + nz, y0 - 0.6, y0 + h, 4, col, y1 + h, y1 - 0.6, s);
        S.wall(q[0] - nx, q[1] - nz, p[0] - nx, p[1] - nz, y1 - 0.6, y1 + h, 4, col, y0 + h, y0 - 0.6, s);
        S.quad([p[0] + nx, y0 + h, p[1] + nz], [q[0] + nx, y1 + h, q[1] + nz], [q[0] - nx, y1 + h, q[1] - nz], [p[0] - nx, y0 + h, p[1] - nz],
            [s / 4, 0], [e / 4, 0], [e / 4, w / 4], [s / 4, w / 4], col.map(v => v * 1.08));
        if (i === 0) S.wall(p[0] - nx, p[1] - nz, p[0] + nx, p[1] + nz, y0 - 0.6, y0 + h, 4, col);
        if (i === parts - 1) S.wall(q[0] + nx, q[1] + nz, q[0] - nx, q[1] - nz, y1 - 0.6, y1 + h, 4, col);
    }
}

// Monument to Juniper Serra (0, 0): stepped base, tall pedestal with a shield, standing friar with a cross.
function monument(world, S, P, G) {
    const y0 = world.height(0, 0);
    const T = 0.29;                               // the square is turned like the streets
    const old = rgb('#d2bd96'), light = rgb('#e2cfa6');
    S.box(0, y0 - 0.5, 0, 8.4, 0.72, 8.4, 4, PALE, T);
    // planting inside an iron railing between four stone posts
    const turnT = (dx, dz) => [dx * Math.cos(T) + dz * Math.sin(T), -dx * Math.sin(T) + dz * Math.cos(T)];
    for (const [dx, dz, w, d] of [[0, 2.9, 6.6, 1.0], [0, -2.9, 6.6, 1.0], [2.9, 0, 1.0, 4.8], [-2.9, 0, 1.0, 4.8]]) {
        const [x, z] = turnT(dx, dz);
        G.box(x, y0 + 0.2, z, w, 0.32, d, 1.5, rgb('#54733a'), T);
    }
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const [x, z] = turnT(sx * 3.75, sz * 3.75);
        S.box(x, y0 + 0.2, z, 0.62, 1.35, 0.62, 4, light, T);
        S.box(x, y0 + 1.55, z, 0.8, 0.14, 0.8, 4, PALE, T);
    }
    for (const [ax, az] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const rail = (h, t) => { const [x, z] = turnT(ax * 3.75, az * 3.75); P.box(x, y0 + h, z, ax ? t : 6.9, t, ax ? 6.9 : t, 1, IRON, T); };
        rail(0.32, 0.05);
        rail(1.18, 0.05);
        for (let k = -3.3; k < 3.35; k += 0.22) {
            const [x, z] = turnT(ax ? ax * 3.75 : k, az ? az * 3.75 : k);
            P.box(x, y0 + 0.2, z, 0.022, 1.12, 0.022, 1, IRON, T);
        }
    }
    const b = [[4.2, 0.3], [3.4, 0.3], [2.6, 0.35], [2.0, 1.1], [2.25, 0.18], [1.45, 2.2], [1.8, 0.2], [1.2, 0.7], [1.4, 0.16]];
    let y = y0 + 0.2;
    for (const [w, h] of b) { S.box(0, y, 0, w, h, w, 4, h < 0.3 ? light : old, T); y += h; }
    const m = new THREE.Matrix4().makeRotationY(T);
    const put = (g, col) => S.add(g, m, col, 4);
    // carved shield and garland on the pedestal
    for (const a of [0, Math.PI]) {
        const q = new THREE.Matrix4().makeRotationY(T + a);
        S.add(new THREE.SphereGeometry(0.42, 12, 10).scale(1, 1.35, 0.35).translate(0, y0 + 4.0, 0.78), q, light, 4);
        S.add(new THREE.TorusGeometry(0.56, 0.12, 6, 16).scale(1, 1.3, 1).translate(0, y0 + 4.0, 0.74), q, old, 4);
    }
    // the friar
    const robe = [[0.0, 0], [0.5, 0], [0.47, 0.3], [0.38, 0.95], [0.36, 1.25], [0.42, 1.65], [0.36, 1.95], [0.2, 2.1], [0, 2.12]].map(p => new THREE.Vector2(...p));
    put(new THREE.LatheGeometry(robe, 14).translate(0, y, 0), light);
    put(new THREE.TorusGeometry(0.24, 0.1, 6, 14).rotateX(Math.PI / 2).translate(0, y + 2.08, 0), old);
    put(new THREE.SphereGeometry(0.21, 14, 12).scale(0.92, 1.15, 1).translate(0, y + 2.38, 0.02), light);
    put(new THREE.CylinderGeometry(0.09, 0.14, 0.95, 8).rotateZ(-0.75).translate(0.5, y + 2.0, 0.1), light);   // raised arm
    put(new THREE.CylinderGeometry(0.1, 0.14, 0.8, 8).rotateX(-0.9).translate(-0.34, y + 1.45, 0.25), light);
    P.add(new THREE.BoxGeometry(0.06, 1.0, 0.06).rotateZ(-0.25).translate(0.88, y + 2.62, 0.1), m, WOOD);
    P.add(new THREE.BoxGeometry(0.44, 0.06, 0.06).rotateZ(-0.25).translate(0.95, y + 2.85, 0.1), m, WOOD);
    const c = [[-4.3, -4.3], [4.3, -4.3], [4.3, 4.3], [-4.3, 4.3]].map(([x, z]) => [x * Math.cos(T) + z * Math.sin(T), -x * Math.sin(T) + z * Math.cos(T)]);
    c.forEach((p, i) => { const q = c[(i + 1) % 4]; world.addLine(p[0], p[1], q[0], q[1]); });
}

function cafeTable(P, x, y, z, turn, parasol) {
    const metal = rgb('#8d9296'), seat = rgb('#7a5a3a');
    P.prism(x, y, z, 0.24, 0.2, 0.04, 10, 1, metal);
    P.prism(x, y, z, 0.035, 0.035, 0.72, 6, 1, metal);
    P.prism(x, y + 0.72, z, 0.38, 0.38, 0.035, 14, 1, rgb('#d9d5ca'));
    for (let i = 0; i < 3; i++) {
        const a = turn + i * 2.09, cx = x + Math.cos(a) * 0.78, cz = z + Math.sin(a) * 0.78, t = Math.PI / 2 - a;
        P.box(cx, y + 0.43, cz, 0.42, 0.04, 0.42, 1, seat, t);
        P.box(cx + Math.cos(a) * 0.2, y + 0.45, cz + Math.sin(a) * 0.2, 0.42, 0.42, 0.04, 1, seat, t);
        for (const [u, v] of [[-0.18, -0.18], [0.18, -0.18], [0.18, 0.18], [-0.18, 0.18]]) P.box(cx + u, y, cz + v, 0.03, 0.43, 0.03, 1, metal);
    }
    if (!parasol) return;
    P.prism(x, y + 0.7, z, 0.025, 0.025, 1.75, 6, 1, rgb('#e8e4da'));
    const c = rgb(parasol);
    P.prism(x, y + 2.15, z, 1.45, 0.04, 0.5, 8, 1, c, 0, false);
    P.prism(x, y + 2.0, z, 1.45, 1.45, 0.15, 8, 1, c.map(v => v * 0.85), 0, false);
    for (let i = 0; i < 8; i++) {                       // underside
        const a = i * Math.PI / 4, b = a + Math.PI / 4;
        P.tri([x, y + 2.6, z], [x + Math.cos(a) * 1.44, y + 2.14, z + Math.sin(a) * 1.44], [x + Math.cos(b) * 1.44, y + 2.14, z + Math.sin(b) * 1.44], [0, 0], [0, 0], [0, 0], c.map(v => v * 0.6));
    }
}

function bench(P, x, y, z, a) {
    for (let i = 0; i < 4; i++) P.box(x + Math.sin(a) * (i * 0.12 - 0.2), y + 0.44, z + Math.cos(a) * (i * 0.12 - 0.2), 1.8, 0.04, 0.1, 1, WOOD, a);
    for (let i = 0; i < 3; i++) P.box(x - Math.sin(a) * 0.28, y + 0.55 + i * 0.13, z - Math.cos(a) * 0.28, 1.8, 0.1, 0.04, 1, WOOD, a);
    for (const s of [-0.75, 0.75]) P.box(x + Math.cos(a) * s, y - 0.1, z - Math.sin(a) * s, 0.06, 0.55, 0.45, 1, IRON, a);
}

function instances(geometry, material, matrices, colors) {
    const m = new THREE.InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((q, i) => m.setMatrixAt(i, q));
    if (colors) colors.forEach((c, i) => m.setColorAt(i, c));
    m.castShadow = true;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    return m;
}

function palmTrees(world, list, materials) {
    const T = new Mesher(), F = new Mesher();
    const r = rng('palm');
    for (let i = 0; i < 10; i++) T.prism(0, i * 0.1, 0, 1, i === 9 ? 0.95 : 0.82, 0.1, 9, 3, rgb(i % 2 ? '#7d6448' : '#8d7352'), i * 0.4);
    T.prism(0, 0.9, 0, 1.0, 1.7, 0.1, 9, 3, rgb('#6f5a3a'));
    for (let i = 0; i < 30; i++) {
        const a = i * 2.4, up = 1.15 - i / 30 * 1.5, len = 2.9 + r() * 0.6;
        let p = [0, 0, 0], el = up;
        const n = 5, side = [-Math.sin(a), 0, Math.cos(a)], w = 0.62;
        for (let k = 0; k < n; k++) {               // a drooping strip
            const q = [p[0] + Math.cos(a) * Math.cos(el) * len / n, p[1] + Math.sin(el) * len / n, p[2] + Math.sin(a) * Math.cos(el) * len / n];
            const o = (v, s) => [v[0] + side[0] * w * s, v[1] - Math.abs(s) * 0.12, v[2] + side[2] * w * s];
            const u0 = k / n, u1 = (k + 1) / n, c = i > 24 ? rgb('#b59a62') : [1, 1, 1];
            F.quad(o(p, -1), o(p, 0), o(q, 0), o(q, -1), [u0, 0], [u0, 0.5], [u1, 0.5], [u1, 0], c);
            F.quad(o(p, 0), o(p, 1), o(q, 1), o(q, 0), [u0, 0.5], [u0, 1], [u1, 1], [u1, 0.5], c);
            p = q;
            el -= 0.36;
        }
    }
    const g = new THREE.Group();
    const trunk = [], crown = [];
    for (const [x, z, h] of list) {
        const y = world.height(x, z) - 0.2, s = 0.85 + r() * 0.25;
        trunk.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(0.27, h, 0.27)));
        crown.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y + h, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6), new THREE.Vector3(s, s, s)));
    }
    g.add(instances(T.geometry(), materials.plain, trunk), instances(F.geometry(), materials.frond, crown));
    return g;
}

// Round-headed trees: a trunk and a few leafy lumps.
function crowns(world, list, color, materials, trunkH, simple = false) {
    const T = new Mesher(), F = new Mesher(), r = rng(color);
    T.prism(0, -0.4, 0, 0.2, 0.13, trunkH + 0.9, 6, 1, rgb('#6d5a45'), 0, false);
    const lumps = [[0, trunkH + 1.3, 0, 1.7], [1.15, trunkH + 0.75, 0.3, 1.15], [-0.8, trunkH + 0.8, 0.95, 1.2], [-0.35, trunkH + 0.9, -1.1, 1.2]].slice(0, simple ? 1 : 4);
    for (const [x, y, z, s] of lumps) {
        const g = new THREE.IcosahedronGeometry(simple ? s * 1.15 : s, 1);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
            const f = 0.88 + 0.24 * Math.abs(Math.sin(p.getX(i) * 7.1 + p.getY(i) * 5.3 + p.getZ(i) * 9.7));
            p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.85, p.getZ(i) * f);
        }
        g.computeVertexNormals();
        const n = g.attributes.normal;
        for (let i = 0; i < n.count; i++) {            // soft shading: normals point away from the middle
            const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).normalize();
            n.setXYZ(i, v.x, v.y, v.z);
        }
        F.add(g, new THREE.Matrix4().makeTranslation(x, y, z), [1, 1, 1], 0.5);
    }
    const ms = [], cs = [], base = new THREE.Color(color);
    for (const [x, z, s] of list) {
        ms.push(new THREE.Matrix4().compose(new THREE.Vector3(x, world.height(x, z), z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28),
            new THREE.Vector3(s * (0.9 + r() * 0.25), s * (0.9 + r() * 0.3), s * (0.9 + r() * 0.25))));
        cs.push(base.clone().offsetHSL((r() - 0.5) * 0.05, (r() - 0.5) * 0.1, (r() - 0.5) * 0.1));
    }
    const g = new THREE.Group();
    g.add(instances(T.geometry(), materials.plain, ms), instances(F.geometry(), materials.leaves, ms, cs));
    return g;
}
