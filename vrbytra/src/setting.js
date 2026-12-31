// What stands around the houses: trees, the wall of the churchyard with its pillars, the bust, lamps, and the land beyond the edge
// of the model. Places and sizes are those of ../vrpetra/src/props.js, which has the same for the whole village.
import * as THREE from 'three';
import { Mesher, rgb } from '../../vrpetra/src/build.js';
import { bench, crowns, gardenWall, pines, shrubs } from '../../vrpetra/src/props.js';
import { rng, toPoints } from '../../vrpetra/src/world.js';

const STONE = rgb('#e6d2ab'), PALE = rgb('#efe0bf'), GREEN = rgb('#2f5247'), WOOD = rgb('#6b4a2e');
// [x, z, radius of the crown, height]
const OLIVES = [[-144.2, -77.8, 3.1, 5.1], [-141.3, -67.4, 3.7, 5.6], [-139.4, -59.4, 3.3, 5.5], [-154.6, -64.6, 2.2, 4.4], [-151.8, -110, 2.7, 3.6]];
const BROAD = [[-140.2, -93.8, 3.7, 9.3], [-131, -52.6, 3.3, 7], [-125, -53, 3, 6.4]];
const CYPRESS = [[-132.6, -98.6, 16, 2], [-124.6, -94.6, 19, 2.4], [-126.6, -101, 10, 1.5]];
const PINES = [[-126.2, -58.2, 3.9, 11.8], [-116.6, -60.4, 3.9, 16], [-112.8, -62.4, 3.4, 15], [-99.6, -65.4, 3.6, 16.2], [-93, -70.6, 3.6, 19], [-89, -69.6, 3.1, 18.2], [-88, -74.6, 2.9, 18.2], [-83, -77.4, 2.8, 17.4]];
// the squares around the church, whose trees are in the lists above
const square = (x, z) => (x < -112 && x > -160 && z < -50 && z > -118) || (x < -78 && x > -113 && z < -60 && z > -80);

export function buildSetting(world, materials) {
    const group = new THREE.Group(), S = new Mesher(), R = new Mesher(), P = new Mesher(), G = new Mesher(), D = world.data;
    const y = (x, z) => world.height(x, z), r = rng('props');

    const trees = [];
    for (let i = 0; i < D.trees.length; i += 3) {
        const x = D.trees[i] / 10, z = -D.trees[i + 1] / 10, g = world.ground(x, z);
        if (!square(x, z) && g.street < -0.4 && g.built < -0.5) trees.push([x, z, D.trees[i + 2] / 10, D.tall[i / 3] / 10]);
    }
    for (const [x, z] of [...OLIVES, ...BROAD, ...CYPRESS, ...PINES, ...trees]) world.addCircle(x, z, 0.35);
    group.add(crowns(world, OLIVES, '#93a083', materials), crowns(world, BROAD, '#6f9440', materials), pines(world, PINES, materials), crowns(world, trees, '#66803f', materials, true));
    for (const [x, z, h, w] of CYPRESS) {
        G.prism(x, y(x, z) + 0.8, z, w * 0.55, w, h * 0.3, 9, 1.5, rgb('#3f5c30'));
        G.prism(x, y(x, z) + 0.8 + h * 0.3, z, w, w * 0.62, h * 0.35, 9, 1.5, rgb('#46653a'), 0, false);
        G.prism(x, y(x, z) + 0.8 + h * 0.65, z, w * 0.62, 0.05, h * 0.35 - 0.8, 9, 1.5, rgb('#46653a'), 0, false);
        P.prism(x, y(x, z) - 0.2, z, 0.2, 0.2, 1.1, 6, 1, WOOD);
    }

    // walls of the yards, as high as the survey has them
    D.walls.forEach((w, j) => { const p = toPoints(w); for (let i = 0; i + 1 < p.length; i++) gardenWall(world, R, p[i], p[i + 1], D.wallHeights[j] / 10 || 1.9, 0.3, rgb('#c8b395')); });

    // the churchyard: pillars with pointed tops in the north, flat ones in the south
    for (const [yard, pointed] of [[[[-144.6, -77.6], [-148.7, -92.3], [-138, -98.6], [-125, -107], [-111.5, -116.5]], true], [[[-143.4, -73.6], [-140.4, -62]], false]]) for (let i = 0; i + 1 < yard.length; i++) {
        const [a, b] = [yard[i], yard[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 7)), turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
        gardenWall(world, S, a, b, 1.3, 0.45, rgb('#cdb691'));
        world.addLine(...a, ...b);
        for (let k = i && pointed ? 1 : 0; k <= n; k++) {
            const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n;
            S.box(x, y(x, z) - 0.3, z, 0.7, 2.25, 0.7, 4, STONE, turn);
            S.box(x, y(x, z) + 1.95, z, 0.86, 0.14, 0.86, 4, PALE, turn);
            if (!pointed) continue;
            S.prism(x, y(x, z) + 2.09, z, 0.44, 0.4, 0.2, 8, 4, STONE, turn);
            S.prism(x, y(x, z) + 2.29, z, 0.4, 0.08, 0.42, 8, 4, STONE, turn, false);
        }
    }
    // the bust on its pedestal inside a clipped hedge
    const [bx, bz, a] = [-143.6, -89.2, 0.3], b = y(bx, bz), m = new THREE.Matrix4().makeTranslation(bx, b + 1.15, bz), bronze = rgb('#4d5a4c');
    for (const [u, v, w, d] of [[0, 1, 2.4, 0.4], [0, -1, 2.4, 0.4], [1, 0, 0.4, 1.6], [-1, 0, 0.4, 1.6]]) G.box(bx + u * Math.cos(a) + v * Math.sin(a), b - 0.2, bz - u * Math.sin(a) + v * Math.cos(a), w, 0.75, d, 1.5, rgb('#46653a'), a);
    S.box(bx, b - 0.2, bz, 0.7, 0.4, 0.7, 4, PALE, a); S.box(bx, b + 0.2, bz, 0.5, 0.95, 0.5, 4, STONE, a);
    P.add(new THREE.SphereGeometry(0.26, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.9, 0.65).rotateY(a + Math.PI / 2), m, bronze);
    P.add(new THREE.CapsuleGeometry(0.11, 0.1, 4, 10).translate(0, 0.42, 0), m, bronze);
    world.addCircle(bx, bz, 1.3);
    group.add(shrubs(world, [[-158.6, -81.2, 1.1], [-156.9, -82.6, 0.8], [-156.4, -79.8, 0.9], [-155.9, -76.4, 1.2], [-141.6, -92.8, 1.9], [-139, -95.6, 2]], materials));

    // the south garden of the church, along the street to the hotel
    const t = Math.atan2(15.12, 47.99), at = (u, v) => [-130.4 + Math.cos(t) * u + Math.sin(t) * v, -66 - Math.sin(t) * u + Math.cos(t) * v];
    gardenWall(world, S, at(38, 13), at(54.6, 13), 0.75, 0.4, rgb('#dfc99e'));
    world.addLine(...at(38, 13), ...at(54.6, 13));
    const bushes = [];
    for (let u = 38; u < 55; u += 5.5) { const [x, z] = at(u, 13); S.box(x, y(x, z) - 0.3, z, 0.85, 1.85, 0.85, 4, rgb('#cdb286'), t); S.box(x, y(x, z) + 1.5, z, 1.02, 0.12, 1.02, 4, STONE, t); }
    for (let u = 41; u < 54; u += 2.9) bushes.push([...at(u, 11.5), 0.95 + r() * 0.35]);
    group.add(shrubs(world, bushes, materials));
    for (const [x, z, q] of [[-120, -58.8, 0.29], [-104, -63.5, 0.29], [-138, -54, 1.86]]) bench(P, x, y(x, z), z, q);

    // lanterns on the walls and on posts
    const lantern = (x, h, z, q) => {
        P.prism(x, h, z, 0.13, 0.13, 0.03, 4, 1, GREEN, q); P.prism(x, h + 0.03, z, 0.115, 0.225, 0.4, 4, 1, rgb('#efe6c8'), q, false);
        P.prism(x, h + 0.43, z, 0.27, 0.25, 0.04, 4, 1, GREEN, q); P.prism(x, h + 0.47, z, 0.25, 0.07, 0.16, 4, 1, GREEN, q);
    };
    for (const [px, pn, nx, nn] of D.lamps) {
        const x = px / 100, z = -pn / 100, q = Math.atan2(nx, -nn), h = y(x, z) + 4;
        P.box(x + nx * 0.32, h + 0.86, z - nn * 0.32, 0.035, 0.035, 0.64, 1, GREEN, q); P.box(x + nx * 0.03, h + 0.35, z - nn * 0.03, 0.12, 0.62, 0.05, 1, GREEN, q);
        lantern(x + nx * 0.62, h, z - nn * 0.62, Math.PI / 4 - q);
    }
    for (const [x, z] of toPoints(D.posts)) {
        P.prism(x, y(x, z) - 0.3, z, 0.15, 0.09, 1.2, 8, 1, GREEN); P.prism(x, y(x, z) + 0.9, z, 0.06, 0.04, 2.2, 6, 1, GREEN);
        lantern(x, y(x, z) + 3.1, z, 0.8); world.addCircle(x, z, 0.12);
    }
    for (const [M, k] of [[S, 'stone'], [R, 'rubble'], [P, 'plain'], [G, 'leaves']]) if (!M.empty) group.add(M.mesh(materials[k]));
    group.add(land(world));
    return group;
}

// Plain fields around the model, from its edge outwards: nothing of what is really there
function land(world) {
    const { west: w, east: e, cell, columns: n, rows, h } = world, z0 = -world.north, z1 = -world.south, rim = [];
    for (let i = 0; i < n; i++) rim.push([w + i * cell, z1, h[i]]);
    for (let j = 1; j < rows; j++) rim.push([e, z1 - j * cell, h[j * n + n - 1]]);
    for (let i = n - 2; i >= 0; i--) rim.push([w + i * cell, z0, h[(rows - 1) * n + i]]);
    for (let j = rows - 2; j > 0; j--) rim.push([w, z1 - j * cell, h[j * n]]);
    const cx = (w + e) / 2, cz = (z0 + z1) / 2, mean = rim.reduce((s, p) => s + p[2], 0) / rim.length, pos = [], col = [], index = [], N = rim.length;
    const near = rgb('#a89b80'), far = rgb('#98998c');
    for (const [k, t] of [[1, 0], [1.25, 0.35], [2, 0.8], [6, 1], [45, 1]]) for (const [x, z, y] of rim) {
        const a = Math.atan2(z - cz, x - cx), round = Math.hypot(x - cx, z - cz) * k, d = k > 1.5 ? 120 * k : round;
        pos.push(cx + Math.cos(a) * d, y + (mean - 1.5 - y) * t, cz + Math.sin(a) * d); col.push(...near.map((v, i) => v + (far[i] - v) * t));
    }
    for (let r = 0; r < 4; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + (i + 1) % N; index.push(a, a + N, b, b, a + N, b + N); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.receiveShadow = true;
    return m;
}
