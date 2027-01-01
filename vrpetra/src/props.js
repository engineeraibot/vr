// Street furniture and plants: monument, palms, cafe tables, garden walls, name plates, lanterns.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { rails, rng, setts, toPoints } from './world.js';
import { signAtlas } from './textures.js';
import { GARDENS } from './finish.js';
import { COURT_TREES, onCourt } from './sports.js';
import { YARD_PINES, YARD_TREES, YARD_PALMS, POLE, inYard } from './kids.js';
import { PLANES, STATION_LAMPS, nearStation, toVerge } from './station_square.js';

const STONE = rgb('#e6d2ab'), PALE = rgb('#efe0bf'), WOOD = rgb('#6b4a2e'), IRON = [0.03, 0.045, 0.04], GREEN = rgb('#2f5247'), CAST = rgb('#26352f');

export function buildProps(world, materials, tex) {
    const group = new THREE.Group();
    const S = new Mesher(), R = new Mesher(), P = new Mesher(), G = new Mesher(), L = new Mesher();     // stone, rubble, plain colour, foliage
    const y = (x, z) => world.height(x, z);
    const r = rng('props');

    monument(world, S, P, G);

    // ---- trees: position and crown size [x, z, radius] seen in the 2024 aerial photo
    const D = world.data, trees = [];
    for (let i = 0; i < D.trees.length; i += 3) trees.push([D.trees[i] / 10, -D.trees[i + 1] / 10, D.trees[i + 2] / 10, D.tall?.[i / 3] / 10]);
    const inSquare = ([x, z]) => Math.hypot(x, z) < 21 || Math.hypot(x - 41, z - 20.6) < 19 || (x < -112 && x > -160 && z < -50 && z > -118) || (x < -78 && x > -113 && z < -60 && z > -80);
    // where the station square has cypresses of its own
    const clear = ([x, z]) => Math.hypot(x - 367.5, z + 53) < 5 || Math.hypot(x - 328.5, z + 108.5) < 8;       // and the lane beside it
    // the survey sees the crowns of the plane trees, not where their trunks stand
    const plane = ([x, z, , h]) => h > 14 && x > 324 && x < 360 && z < -82 && z > -128;
    // four broad trees around the monument, trees and tall palms around the fountain, and the churchyard: olives in
    // front, cypresses on the north side, old pines along the south wall. Places and heights are from the laser survey.
    const broad = [[-8.4, -5.2, 5.2, 4.7], [3, -9.8, 5.2, 4.6], [-5.2, 8.2, 5.4, 4.8], [7.8, 6.2, 4.9, 4.7]];
    const olives = [[49.8, 25.4, 2.6, 5.4], [47, 29.8, 2.3, 5.5], [37, 32.2, 2.5, 6], [43, 31.4, 2.4, 5.7], [45.4, 10.6, 3.2, 4.9], [40, 10.4, 3, 4.7], [31, 29.4, 2.3, 5.8],
        [35, 12.6, 3, 4.5], [29.8, 23, 2, 4.6], [30.2, 13.4, 2.2, 4.1], [29.4, 18.6, 1.9, 4.4], [51, 17, 2.7, 4.1], [51.4, 8.6, 2, 2.6],
        [-144.2, -77.8, 3.1, 5.1], [-141.3, -67.4, 3.7, 5.6], [-139.4, -59.4, 3.3, 5.5], [-154.6, -64.6, 2.2, 4.4], [-151.8, -110, 2.7, 3.6]];
    const byChurch = [...YARD_TREES, [-140.2, -93.8, 3.7, 9.3], [-131, -52.6, 3.3, 7], [-125, -53, 3, 6.4]];
    const cypress = [[-132.6, -98.6, 16, 2], [-124.6, -94.6, 19, 2.4], [-126.6, -101, 10, 1.5]];
    const pine = [[-126.2, -58.2, 3.9, 11.8], [-116.6, -60.4, 3.9, 16], [-112.8, -62.4, 3.4, 15], [-99.6, -65.4, 3.6, 16.2], [-93, -70.6, 3.6, 19], [-89, -69.6, 3.1, 18.2], [-88, -74.6, 2.9, 18.2], [-83, -77.4, 2.8, 17.4], ...YARD_PINES];
    const palms = [[34.6, 18.7, 11.4], [42.9, 16.3, 11.4], [37, 26.9, 11.2], [44.9, 24.9, 11.3]];
    for (const [x, z] of toPoints(D.palms)) if (!inSquare([x, z]) && !inYard(x, z)) palms.push([x, z, 4 + r() * 4]);
    palms.push(...YARD_PALMS);
    for (const [x, z] of [...palms, ...broad, ...olives, ...byChurch, ...COURT_TREES, ...cypress, ...pine]) world.addCircle(x, z, 0.35);
    for (const [x, z] of PLANES) world.addCircle(x, z, 0.6);
    group.add(palmTrees(world, palms, materials), crowns(world, broad, '#6f9440', materials), crowns(world, olives, '#93a083', materials), crowns(world, byChurch, '#6f9440', materials), crowns(world, COURT_TREES, '#647f48', materials), pines(world, pine, materials), planeTrees(world, PLANES, materials));
    // the rest in blocks of 160 m, so that only the blocks in view are drawn
    const blocks = new Map(), inRow = [];
    for (const t of trees) {
        if (inSquare(t) || clear(t) || plane(t) || onCourt(...t) || inYard(...t)) continue;
        if (toVerge(world, t)) {
            if (inRow.some(o => Math.hypot(o[0] - t[0], o[1] - t[1]) < 2.5)) continue;       // one crown, seen twice
            inRow.push(t);
        } else if (!offStreet(world, t)) continue;
        offRails(t);
        if (t[2] > 1.5) world.addCircle(t[0], t[1], 0.3);
        const key = Math.floor(t[0] / 160) + ',' + Math.floor(t[1] / 160);
        if (!blocks.has(key)) blocks.set(key, []);
        blocks.get(key).push(t);
    }
    for (const [key, list] of blocks) {
        const g = crowns(world, list, '#66803f', materials, true), [i, j] = key.split(',');
        g.name = 'trees';
        g.userData = { x: (+i + 0.5) * 160, z: (+j + 0.5) * 160 };
        group.add(g);
    }
    // tall cypresses in rows, as the laser survey has them; one group for each row
    const lines = new Map();
    for (const [x, n, w, h] of D.cypresses || []) {
        const key = Math.floor(x / 120) + ',' + Math.floor(n / 120);
        if (!lines.has(key)) lines.set(key, []);
        lines.get(key).push([x, -n, w, h]); world.addCircle(x, -n, 0.4);
    }
    for (const list of lines.values()) {
        const g = cypresses(world, list, materials), m = i => list.reduce((s, t) => s + t[i], 0) / list.length;
        g.name = 'trees'; g.userData = { x: m(0), z: m(1) }; group.add(g);
    }
    for (const [x, z, h, w] of cypress) {
        G.prism(x, y(x, z) + 0.8, z, w * 0.55, w, h * 0.3, 9, 1.5, rgb('#3f5c30'));
        G.prism(x, y(x, z) + 0.8 + h * 0.3, z, w, w * 0.62, h * 0.35, 9, 1.5, rgb('#46653a'), 0, false);
        G.prism(x, y(x, z) + 0.8 + h * 0.65, z, w * 0.62, 0.05, h * 0.35 - 0.8, 9, 1.5, rgb('#46653a'), 0, false);
        P.prism(x, y(x, z) - 0.2, z, 0.2, 0.2, 1.1, 6, 1, WOOD);
    }

    // ---- clipped hedges along the old railway line
    for (const w of world.data.hedges || []) {
        const p = toPoints(w);
        for (let i = 0; i + 1 < p.length; i++) gardenWall(world, G, p[i], p[i + 1], 0.85, 0.9, rgb('#56703a'));
    }

    // ---- garden walls
    world.data.walls.forEach((w, j) => {
        const p = toPoints(w), known = world.data.wallHeights[j] / 10;
        const own = GARDENS.find(g => p.some(q => Math.hypot(q[0] - g[0], q[1] - g[1]) < 0.5));
        for (let i = 0; i + 1 < p.length; i++) {
            // as measured from the air; elsewhere high around the yards of the village, low dry-stone walls in the fields
            const town = world.ground(...p[i]).built > -3.9 || world.ground(...p[i]).street > -3;
            if (own) gardenWall(world, own[2] === 'plaster' ? L : own[2] === 'stone' ? S : R, p[i], p[i + 1], own[4], 0.22, rgb(own[3]));
            else gardenWall(world, R, p[i], p[i + 1], known || (town ? 1.9 : 1.1), town ? 0.3 : 0.45, rgb('#c8b395'));
        }
    });
    // ---- low wall with pillars around the churchyard, with a gap for the steps to the west door. The pillars of the
    // northern part have pointed tops, those of the southern part are flat.
    for (const [yard, pointed] of [[[[-144.6, -77.6], [-148.7, -92.3], [-138, -98.6], [-125, -107], [-111.5, -116.5]], true], [[[-143.4, -73.6], [-140.4, -62]], false]]) for (let i = 0; i + 1 < yard.length; i++) {
        const [a, b] = [yard[i], yard[i + 1]];
        gardenWall(world, S, a, b, 1.3, 0.45, rgb('#cdb691'));
        world.addLine(a[0], a[1], b[0], b[1]);
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 7));
        const ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
        for (let k = i && pointed ? 1 : 0; k <= m; k++) {
            const x = a[0] + (b[0] - a[0]) * k / m, z = a[1] + (b[1] - a[1]) * k / m;
            S.box(x, y(x, z) - 0.3, z, 0.7, 2.25, 0.7, 4, STONE, ang);
            S.box(x, y(x, z) + 1.95, z, 0.86, 0.14, 0.86, 4, PALE, ang);
            if (!pointed) continue;
            S.prism(x, y(x, z) + 2.09, z, 0.44, 0.4, 0.2, 8, 4, STONE, ang);
            S.prism(x, y(x, z) + 2.29, z, 0.4, 0.08, 0.42, 8, 4, STONE, ang, false);
            S.prism(x, y(x, z) + 2.71, z, 0.1, 0.03, 0.12, 6, 4, STONE, ang);
        }
    }
    arcade(world, S);
    {                                                // bust on a pedestal inside a clipped hedge
        const [bx, bz, a] = [-143.6, -89.2, 0.3], b = y(bx, bz);
        for (const [u, v, w, d] of [[0, 1, 2.4, 0.4], [0, -1, 2.4, 0.4], [1, 0, 0.4, 1.6], [-1, 0, 0.4, 1.6]]) G.box(bx + u * Math.cos(a) + v * Math.sin(a), b - 0.2, bz - u * Math.sin(a) + v * Math.cos(a), w, 0.75, d, 1.5, rgb('#46653a'), a);
        S.box(bx, b - 0.2, bz, 0.7, 0.4, 0.7, 4, PALE, a);
        S.box(bx, b + 0.2, bz, 0.5, 0.95, 0.5, 4, STONE, a);
        const m = new THREE.Matrix4().makeTranslation(bx, b + 1.15, bz), bronze = rgb('#4d5a4c');
        P.add(new THREE.SphereGeometry(0.26, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.9, 0.65).rotateY(a + Math.PI / 2), m, bronze);
        P.add(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 8).translate(0, 0.27, 0), m, bronze);
        P.add(new THREE.SphereGeometry(0.12, 12, 10).scale(1, 1.25, 1).translate(0, 0.44, 0), m, bronze);
        world.addCircle(bx, bz, 1.3);
    }
    group.add(shrubs(world, [[-158.6, -81.2, 1.1], [-156.9, -82.6, 0.8], [-156.4, -79.8, 0.9], [-155.9, -76.4, 1.2], [-141.6, -92.8, 1.9], [-139, -95.6, 2]], materials));

    // the south garden: a low wall with square pillars along the street, oleanders behind it
    {
        const a = Math.atan2(15.12, 47.99), at = (u, v) => [-130.4 + Math.cos(a) * u + Math.sin(a) * v, -66 - Math.sin(a) * u + Math.cos(a) * v];
        const p = at(38, 13), q = at(54.6, 13);
        gardenWall(world, S, p, q, 0.75, 0.4, rgb('#dfc99e'));
        world.addLine(...p, ...q);
        for (let u = 38; u < 55; u += 5.5) {
            const [x, z] = at(u, 13);
            S.box(x, y(x, z) - 0.3, z, 0.85, 1.85, 0.85, 4, rgb('#cdb286'), a);
            S.box(x, y(x, z) + 1.5, z, 1.02, 0.12, 1.02, 4, STONE, a);
        }
        const bushes = [];
        for (let u = 41; u < 54; u += 2.9) bushes.push([...at(u, 11.5), 0.95 + r() * 0.35]);
        group.add(shrubs(world, bushes, materials));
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
    terrace(13.5, 9.5, 2, 2, T, '#f2efe6');
    terrace(50.5, 20, 2, 4, T, '#f2efe6');
    terrace(45.6, 30.2, 2, 1, T, '#f2efe6');

    // ---- fountain, post box, benches
    fountain(world, S, P, G);
    P.prism(58.1, y(58.1, 30.1), 30.1, 0.28, 0.28, 1.25, 12, 1, rgb('#f2b705'));
    P.prism(58.1, y(58.1, 30.1) + 1.25, 30.1, 0.3, 0.05, 0.16, 12, 1, rgb('#d99f00'));
    world.addCircle(58.1, 30.1, 0.35);
    for (const [x, z, a] of [[-11, 2, 1.86], [11, -1, 1.86], [1, -11.5, T], [-120, -58.8, T], [-104, -63.5, T], [-138, -54, 1.86], [31.6, 24.4, 1.86], [38, 11.5, T]]) bench(P, x, y(x, z), z, a);

    for (const [x, n, a] of world.data.benches) if (!inSquare([x, -n])) bench(P, x, y(x, -n), -n, a * Math.PI / 180);

    // ---- swimming pools and water tanks in the yards
    for (const flat of world.data.pools) {
        const p = toPoints(flat), h = Math.max(...p.map(k => y(...k))) + 0.06;
        for (const f of THREE.ShapeUtils.triangulateShape(p.map(k => new THREE.Vector2(k[0], -k[1])), [])) {
            const v = f.map(i => [p[i][0], h, p[i][1]]);
            const up = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) > 0;
            P.tri(v[0], v[up ? 1 : 2], v[up ? 2 : 1], [0, 0], [0, 0], [0, 0], rgb('#5fb7c9'));
        }
    }

    // ---- lamp posts, wooden electricity poles and the lanterns on the walls
    const posts = toPoints(world.data.posts).filter(p => !nearStation(p) && Math.hypot(p[0] - POLE[0], p[1] - POLE[1]) > 0.6).concat(STATION_LAMPS.map(p => [...p]));      // those of the station square are after photos
    posts.forEach(offRails);
    for (const p of posts) {                         // the four of Es Brollador stand on the grass, in its corners
        const c = LAWN.corners(LAWN.half - 0.55).find(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.5);
        if (c) [p[0], p[1]] = c;
    }
    for (const [x, z] of posts) world.addCircle(x, z, 0.12);
    group.add(lampPosts(world, posts, r, materials));
    for (const [x, z] of toPoints(world.data.poles || [])) {
        const h = y(x, z);
        P.prism(x, h - 0.4, z, 0.14, 0.09, 8.2, 8, 1, rgb('#7d6f60'));
        P.box(x, h + 7.3, z, 0.9, 0.08, 0.08, 1, rgb('#6b5e50'), r() * 3);
        world.addCircle(x, z, 0.16);
    }
    for (const [px, py, nx, ny] of world.data.lamps) {
        const x = px / 100, z = -py / 100, a = Math.atan2(nx, -ny), h = y(x, z) + 4.0;
        const out = d => [x + nx * d, z - ny * d];
        const [ax, az] = out(0.32), [bx, bz] = out(0.17), [lx, lz] = out(0.62), [wx, wz] = out(0.03);
        P.box(wx, h + 0.35, wz, 0.12, 0.62, 0.05, 1, GREEN, a);
        P.box(ax, h + 0.86, az, 0.035, 0.035, 0.64, 1, GREEN, a);
        P.box(bx, h + 0.62, bz, 0.03, 0.24, 0.03, 1, GREEN, a);
        P.box(lx, h + 0.7, lz, 0.03, 0.17, 0.03, 1, GREEN, a);
        lantern(P, lx, h, lz, Math.PI / 4 - a);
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

    group.add(S.mesh(materials.stone), R.mesh(materials.rubble), P.mesh(materials.plain), G.mesh(materials.leaves), L.mesh(materials.plaster));
    return group;
}

// The lantern used all over the village: four panes, wider at the top, under a green cap.
function lantern(P, x, y, z, turn) {
    P.prism(x, y, z, 0.13, 0.13, 0.03, 4, 1, GREEN, turn);
    P.prism(x, y + 0.03, z, 0.115, 0.225, 0.4, 4, 1, rgb('#efe6c8'), turn, false);
    for (let i = 0; i < 4; i++) {
        const a = turn + i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), n = [-s * 0.014, c * 0.014], g = GREEN;
        const p = (r, h, k) => [x + c * r + n[0] * k, y + h, z + s * r + n[1] * k];
        P.quad(p(0.125, 0.03, 1), p(0.125, 0.03, -1), p(0.24, 0.43, -1), p(0.24, 0.43, 1), [0, 0], [0, 0], [0, 0], [0, 0], g);
    }
    P.prism(x, y + 0.43, z, 0.27, 0.25, 0.04, 4, 1, GREEN, turn);
    P.prism(x, y + 0.47, z, 0.25, 0.07, 0.16, 4, 1, GREEN, turn);
    P.prism(x, y + 0.63, z, 0.07, 0.02, 0.1, 6, 1, GREEN);
}

// Trees and lamps stand beside the bed of the old railway, not on it
// The survey gives the middle of a crown, which can hang over the street: the trunk stands in the green beside it, or on the
// pavement where there is none. False where there is neither, because that was no tree.
function offStreet(world, t) {
    const road = (x, z) => { const g = world.ground(x, z); return g.street > -0.4 && g.paved < 0 || setts(x, z); };
    if (!road(t[0], t[1])) return true;
    const free = (x, z) => !road(x, z) && world.ground(x, z).built < -0.7, raised = (x, z) => world.pavement(x, z) - world.height(x, z) > 0.03;
    for (const green of [true, false]) for (let r = 0.4; r < Math.max(4, t[2] + 1.5); r += 0.4) for (let k = 0; k < 24; k++) {
        const x = t[0] + Math.cos(k * 0.2618) * r, z = t[1] + Math.sin(k * 0.2618) * r;
        if (!free(x, z) || green && (raised(x, z) || world.ground(x, z).paved > -0.3)) continue;
        // a little further, so that the whole trunk is clear of the edge
        const u = t[0] + Math.cos(k * 0.2618) * (r + 0.5), v = t[1] + Math.sin(k * 0.2618) * (r + 0.5);
        [t[0], t[1]] = free(u, v) ? [u, v] : [x, z];
        return true;
    }
    return false;
}

function offRails(t) { while (rails(t[0], t[1])) { t[0] += 0.247; t[1] -= 0.171; } }

// Cast posts with a fluted foot, 3.9 m high.
function lampPosts(world, list, r, materials) {
    const P = new Mesher();
    P.prism(0, -0.3, 0, 0.17, 0.17, 0.42, 8, 1, CAST);
    P.prism(0, 0.12, 0, 0.13, 0.085, 0.75, 8, 1, CAST, 0, false);
    P.prism(0, 0.87, 0, 0.11, 0.11, 0.07, 8, 1, CAST);
    P.prism(0, 0.94, 0, 0.06, 0.038, 2.1, 6, 1, CAST, 0, false);
    P.prism(0, 2.2, 0, 0.07, 0.07, 0.05, 6, 1, CAST);
    P.prism(0, 3.0, 0, 0.045, 0.1, 0.12, 6, 1, CAST);
    lantern(P, 0, 3.12, 0, Math.PI / 4);
    const ms = list.map(([x, z]) => new THREE.Matrix4().compose(new THREE.Vector3(x, world.height(x, z), z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.29 + (r() - 0.5) * 0.3), new THREE.Vector3(1, 1, 1)));
    return instances(P.geometry(), materials.plain, ms);
}

export function gardenWall(world, S, a, b, h, w, col) {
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

// Two rows of arches on columns that are left of an old cloister opposite the church: one from the corner of the
// neighbouring house to the street and one along it, 4.7 m high in the laser survey.
function arcade(world, S) {
    const old = rgb('#a89a84'), warm = rgb('#cdb08a'), g = world.height(-157.5, -81.5), low = -1.6;
    const V = (x, y) => new THREE.Vector2(x, y), TOP = 4.7, SILL = 0.75, SPRING = 2.82, R = 1.3, STEP = 3.02;
    for (const [a, b, first] of [[[-161.5, -82.6], [-155.2, -85], 0.25], [[-155.2, -85], [-153.3, -78.4], 0.62]]) {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = new THREE.Matrix4().makeRotationY(Math.atan2(a[1] - b[1], b[0] - a[0])).setPosition(a[0], g, a[1]);
        const put = (geometry, col) => S.add(geometry, m, col, 4);
        const wall = new THREE.Shape([V(-0.2, SILL), V(l + 0.2, SILL), V(l + 0.2, TOP - (first > 0.5 ? 0.7 : 0)), V(l - 0.1, TOP), V(-0.2, TOP)]);
        const mids = [first + R, first + R + STEP], ends = [first, first + R + STEP / 2, first + STEP + 2 * R];
        for (const x of mids) {
            const h = new THREE.Path();
            h.moveTo(x - R, SILL + 0.01); h.lineTo(x - R, SPRING); h.absarc(x, SPRING, R, Math.PI, 0, true); h.lineTo(x + R, SILL + 0.01); h.closePath();
            wall.holes.push(h);
        }
        // between the two openings only the column stays, so the strip of wall there starts at the capital
        const cut = new THREE.Shape(wall.getPoints());
        const loop = new THREE.Path();
        loop.moveTo(mids[0] - R, SILL + 0.01); loop.lineTo(mids[0] - R, SPRING); loop.absarc(mids[0], SPRING, R, Math.PI, 0, true);
        loop.lineTo(mids[1] - R, SPRING); loop.absarc(mids[1], SPRING, R, Math.PI, 0, true); loop.lineTo(mids[1] + R, SILL + 0.01); loop.closePath();
        cut.holes.push(loop);
        put(new THREE.ExtrudeGeometry(cut, { depth: 0.42, bevelEnabled: false, curveSegments: 18 }).translate(0, 0, -0.21), old);
        for (const x of mids) put(new THREE.TorusGeometry(R - 0.03, 0.1, 6, 24, Math.PI).translate(x, SPRING, 0), warm);
        for (const x of ends) {
            put(new THREE.CylinderGeometry(0.165, 0.185, SPRING - SILL - 0.3, 14).translate(x, (SPRING + SILL) / 2 - 0.02, 0), warm);
            put(new THREE.CylinderGeometry(0.26, 0.17, 0.12, 14).translate(x, SPRING - 0.15, 0), warm);
            put(new THREE.BoxGeometry(0.5, 0.09, 0.5).translate(x, SPRING - 0.045, 0), warm);
            put(new THREE.CylinderGeometry(0.2, 0.25, 0.1, 14).translate(x, SILL + 0.13, 0), warm);
            put(new THREE.BoxGeometry(0.54, 0.08, 0.54).translate(x, SILL + 0.04, 0), warm);
        }
        put(new THREE.BoxGeometry(l + 0.5, 0.14, 0.6).translate(l / 2, SILL - 0.07, 0), old);
        put(new THREE.BoxGeometry(l + 0.4, SILL - 0.14 - low, 0.44).translate(l / 2, (SILL - 0.14 + low) / 2, 0), warm);
        world.addLine(...a, ...b);
    }
    const e = [[-153.3, -78.4], [-151.6, -73.8]];
    gardenWall(world, S, ...e, 0.75, 0.44, old);
    world.addLine(...e[0], ...e[1]);
    gardenWall(world, S, [-161.6, -83.5], [-155.4, -85.9], 0.35, 0.5, old);
}

// Wrought iron between two pillars, `half` metres to both sides: bars, a row of rings at the top and pairs of scrolls at the foot
function railing(P, m, half, y, z, col) {
    const bar = (x, y0, w, h, t = 0.022) => P.add(new THREE.BoxGeometry(w, h, t).translate(x, y + y0 + h / 2, z), m, col);
    for (const k of [0.06, 0.24, 0.9, 1.1]) bar(0, k, 2 * half, 0.028, 0.03);
    const n = Math.round(2 * half / 0.17), d = 2 * half / n;
    for (let i = 0; i < n; i++) {
        const x = -half + d * (i + 0.5);
        bar(x, 0, 0.022, 1.12);
        for (const [dx, dy, r, arc] of [[d / 2, 1.0, 0.062, 2 * Math.PI], [d / 2, 0.74, d / 2 - 0.01, Math.PI], [-0.035, 0.33, 0.034, 1.5 * Math.PI], [0.035, 0.33, 0.034, 1.5 * Math.PI]]) P.add(new THREE.TorusGeometry(r, 0.009, 4, 10, arc).translate(x + dx, y + dy, z), m, col);
    }
}

// Monument to Juniper Serra (0, 0), after a photo; the laser survey gives 4.1 m to the top of the pedestal. A flower
// bed with clipped hedges inside a low kerb, stepped base, a tapering pedestal with scrolls, an inscription in a carved
// frame, a figure on each flank, and the friar in his habit with one hand raised.
function monument(world, S, P, G) {
    const y0 = world.height(0, 0), T = 0.29;       // the square is turned like the streets
    const old = rgb('#cdb48b'), light = rgb('#e2cba2'), dark = rgb('#9b8a70');
    const m = new THREE.Matrix4().makeRotationY(T).setPosition(0, y0, 0);
    const put = (g, col, turn = 0) => S.add(g, m.clone().multiply(new THREE.Matrix4().makeRotationY(turn)), col, 4);
    const local = (x, z) => [x * Math.cos(T) + z * Math.sin(T), -x * Math.sin(T) + z * Math.cos(T)];
    const slab = (y, w, h, col, w1 = w) => put(new THREE.CylinderGeometry(w1 / Math.SQRT2, w / Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4).translate(0, y + h / 2, 0), col);
    // bed after a photo of January 2027: a low wall on a step, under a rounded coping, with pillars at the corners and a railing of
    // wrought iron between them; rosemary and two small cypresses inside
    const H = 3.3, WALL = 0.58, C0 = H - 0.33, iron = rgb('#2b2624'), stone = rgb('#c9bca6'), cement = rgb('#9f978a');
    put(new THREE.BoxGeometry(2 * H - 0.3, 0.55, 2 * H - 0.3).translate(0, 0.1, 0), rgb('#6d5a41'));
    for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2, q = m.clone().multiply(new THREE.Matrix4().makeRotationY(a));
        put(new THREE.BoxGeometry(2 * H + 0.5, 0.5, 0.36).translate(0, -0.11, H + 0.07), stone, a);
        put(new THREE.BoxGeometry(2 * H, WALL + 0.4, 0.5).translate(0, (WALL - 0.4) / 2, H - 0.25), cement, a);
        put(new THREE.BoxGeometry(2 * H + 0.16, 0.12, 0.66).translate(0, WALL + 0.06, H - 0.25), stone, a);
        put(new THREE.CylinderGeometry(0.06, 0.06, 2 * H + 0.16, 10).rotateZ(Math.PI / 2).translate(0, WALL + 0.06, H + 0.08), stone, a);
        put(new THREE.BoxGeometry(0.46, 1.25, 0.46).translate(C0, WALL + 0.12 + 0.62, C0), stone, a);
        for (const [y, w, h] of [[1.37, 0.52, 0.06], [1.43, 0.62, 0.1], [0, 0.5, 0.32]]) put(new THREE.BoxGeometry(w, h, w).translate(C0, WALL + 0.12 + y + h / 2 - 0.12, C0), stone, a);
        railing(P, q, C0 - 0.23, WALL + 0.14, C0, iron);
        for (let k = 0; k < 11; k++) {
            const x = -2.3 + k * 0.46, z = H - 1.0 - (k * 0.37 % 1) * 0.55, r = 0.3 + (k * 0.61 % 1) * 0.16;
            G.add(new THREE.IcosahedronGeometry(r, 1).scale(1.1, 0.95, 1).translate(x, 0.5 + r * 0.5, z), q, rgb(['#44573a', '#4d6141', '#3c4f35'][k % 3]), 1.5);
            for (let n = 0; n < 5; n++) G.add(new THREE.ConeGeometry(0.05, 0.42, 5).rotateZ((n - 2) * 0.28).translate(x + (n - 2) * 0.13, 0.62 + r, z + (n % 2) * 0.16 - 0.08), q, rgb(n % 2 ? '#5a7049' : '#4d6141'), 1.5);
        }
    }
    for (const [x, z, h] of [[-2.0, 1.75, 2.5], [-1.95, -0.6, 1.35]]) for (let k = 0; k < 9; k++) {
        const t = k / 9, r = 0.5 * (1 - t) + 0.07;
        G.add(new THREE.ConeGeometry(r, h / 5, 7).rotateY(k).translate(x + Math.sin(k * 2.1) * 0.07, 0.5 + h * (t + 0.1), z + Math.cos(k * 1.7) * 0.07), m, rgb(k % 2 ? '#47603f' : '#3c5236'), 1.5);
    }
    // the black stand with the explanation, at the north-west corner
    const sign = m.clone().multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(-H - 0.75, 0, -H - 0.25));
    P.add(new THREE.BoxGeometry(0.62, 1.05, 0.2).translate(0, 0.52, 0), sign, rgb('#1f1e20')); P.add(new THREE.BoxGeometry(0.66, 0.04, 0.42).rotateX(0.45).translate(0, 1.1, 0), sign, rgb('#d7dadb'));
    // steps, plinth and the lower die with its cornice
    S.prism(0, y0 - 0.1, 0, 1.95, 1.95, 0.4, 8, 4, old, Math.PI / 8 - T);
    S.prism(0, y0 + 0.3, 0, 1.68, 1.68, 0.16, 8, 4, old, Math.PI / 8 - T);
    slab(0.46, 2.0, 0.55, dark); slab(1.01, 2.0, 0.16, dark, 1.62);
    slab(1.17, 1.5, 0.68, old);
    for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) put(new THREE.BoxGeometry(0.3, 0.7, 0.3).translate(x * 0.68, 1.51, z * 0.68), old);
    slab(1.85, 1.62, 0.07, light); slab(1.92, 1.86, 0.11, light); slab(2.03, 1.7, 0.06, light);
    // shaft
    slab(2.09, 1.24, 0.5, old, 1.1); slab(2.59, 1.06, 1.25, light, 0.94);
    slab(3.84, 1.02, 0.05, light); slab(3.89, 0.98, 0.26, old); slab(4.15, 1.08, 0.07, light, 1.24); slab(4.22, 1.26, 0.09, light);
    for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        for (const x of [-0.28, 0, 0.28]) put(new THREE.TorusGeometry(0.075, 0.028, 5, 10).translate(x, 4.02, 0.5), light, a);
        for (const x of [-0.55, 0.55]) {             // scrolls at the foot of the shaft
            put(new THREE.TorusGeometry(0.15, 0.07, 6, 14).translate(x, 2.27, 0.66), light, a);
            put(new THREE.SphereGeometry(0.08, 8, 6).translate(x, 2.27, 0.68), old, a);
            put(new THREE.TorusGeometry(0.1, 0.05, 6, 12).translate(x * 0.96, 2.62, 0.56), light, a);
        }
        if (i % 2 === 0) {                           // inscription in an oval frame with a shell on top
            put(new THREE.SphereGeometry(0.33, 16, 10).scale(1, 1.3, 0.2).translate(0, 3.0, 0.54), light, a);
            put(new THREE.TorusGeometry(0.35, 0.065, 7, 24).scale(1, 1.28, 1).translate(0, 3.0, 0.56), old, a);
            for (const [x, y, r] of [[0, 3.52, 0.13], [-0.13, 3.47, 0.09], [0.13, 3.47, 0.09], [-0.36, 3.26, 0.08], [0.36, 3.26, 0.08], [-0.34, 2.68, 0.09], [0.34, 2.68, 0.09], [0, 2.5, 0.1]]) put(new THREE.DodecahedronGeometry(r).translate(x, y, 0.57), old, a);
        } else {                                     // standing figure
            put(new THREE.CylinderGeometry(0.13, 0.24, 0.75, 9).scale(1, 1, 0.75).translate(0, 2.55, 0.66), light, a);
            put(new THREE.CylinderGeometry(0.1, 0.15, 0.36, 9).translate(0, 3.08, 0.63), light, a);
            put(new THREE.SphereGeometry(0.1, 10, 8).translate(0, 3.38, 0.63), light, a);
            put(new THREE.CapsuleGeometry(0.045, 0.3, 3, 6).rotateZ(0.9).translate(0.12, 3.05, 0.76), light, a);
        }
    }
    // the friar: long habit in folds, short cape with the hood, wide sleeves, one hand raised
    const f = 4.31;
    const robe = [[0, 0], [0.42, 0], [0.4, 0.14], [0.34, 0.6], [0.29, 1.0], [0.3, 1.25], [0.34, 1.5], [0.27, 1.68], [0.12, 1.76], [0, 1.77]].map(p => new THREE.Vector2(...p));
    const habit = new THREE.LatheGeometry(robe, 40), v = habit.attributes.position;
    for (let i = 0; i < v.count; i++) {
        const x = v.getX(i), z = v.getZ(i), y = v.getY(i), k = 1 + 0.07 * Math.sin(Math.atan2(z, x) * 10) * Math.max(0, 1 - y / 1.15);
        v.setXYZ(i, x * k * 1.08, y, z * k * 0.86);
    }
    habit.computeVertexNormals();
    put(habit.translate(0, f, 0), light);
    put(new THREE.TorusGeometry(0.29, 0.025, 5, 24).rotateX(Math.PI / 2).scale(1.08, 1, 0.88).translate(0, f + 1.04, 0), old);        // cord
    for (const x of [0.04, 0.1]) put(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 5).translate(x, f + 0.72, 0.3), old);
    put(new THREE.TorusGeometry(0.17, 0.075, 7, 18).rotateX(Math.PI / 2 - 0.2).translate(0, f + 1.72, -0.02), old);
    put(new THREE.SphereGeometry(0.135, 14, 12).scale(0.92, 1.2, 1).translate(0, f + 1.96, 0.03), light);
    put(new THREE.TorusGeometry(0.12, 0.03, 5, 14).rotateX(Math.PI / 2 + 0.25).translate(0, f + 1.99, 0.01), old);
    const limb = (a, b, r0, r1) => {
        const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
        put(new THREE.CylinderGeometry(r1, r0, d.length(), 10).applyQuaternion(q).translate((a[0] + b[0]) / 2, f + (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), light);
    };
    limb([0.3, 1.55, 0], [0.42, 1.18, 0.08], 0.12, 0.15); limb([0.42, 1.18, 0.08], [0.3, 1.52, 0.27], 0.16, 0.06);
    limb([-0.3, 1.55, 0], [-0.42, 1.15, 0.08], 0.12, 0.15); limb([-0.42, 1.15, 0.08], [-0.02, 1.28, 0.32], 0.16, 0.06);
    put(new THREE.SphereGeometry(0.06, 8, 6).translate(0.3, f + 1.57, 0.28), light);
    put(new THREE.SphereGeometry(0.06, 8, 6).translate(0.02, f + 1.3, 0.33), light);
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(p => p.map(v => v * (H + 0.25))).map(p => local(...p));
    c.forEach((p, i) => { const q = c[(i + 1) % 4]; world.addLine(p[0], p[1], q[0], q[1]); });
}

export function cafeTable(P, x, y, z, turn, parasol) {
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

export function bench(P, x, y, z, a) {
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

export function palmTrees(world, list, materials) {
    const T = new Mesher(), F = new Mesher();
    const r = rng('palm');
    for (let i = 0; i < 30; i++) T.prism(0, i / 30, 0, i ? 0.86 : 1.15, 0.95, 1 / 30, 10, 3, rgb(['#6b5646', '#76604d', '#645040'][i % 3]));     // rings of old leaf stalks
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

// Round-headed trees: a trunk, a dark core and clusters of leaves around it.
// list: [x, z, radius of the crown, height if measured]
export function crowns(world, list, color, materials, simple = false) {
    const trunkH = 2.3, rx = 2.3, ry = 1.65, cy = trunkH + 1.5;      // before scaling
    const T = new Mesher(), C = new Mesher(), F = new Mesher(), r = rng(color);
    T.prism(0, -0.4, 0, 0.17, 0.1, trunkH + 1.2, simple ? 5 : 8, 1, rgb('#6d5a45'), 0, false);
    if (!simple) {
        for (let i = 0; i < 5; i++) {               // main branches
            const a = i * 1.257 + 0.4;
            T.add(new THREE.CylinderGeometry(0.035, 0.075, 1.9, 5).translate(0, 0.95, 0).rotateZ(-0.75).rotateY(a), new THREE.Matrix4().makeTranslation(0, trunkH - 0.1, 0), rgb('#6d5a45'));
        }
    }
    leafBall(C, F, r, cy, rx, ry, simple);
    const ms = [], cs = [], base = new THREE.Color(color);
    for (const [x, z, rad, tall] of list) {
        let s = rad / rx, t = Math.min(1.7, 0.45 + s * 0.45);
        if (tall > 1.5) {                            // measured; a very slender one is part of a wider tree
            t = Math.min(2.8, Math.max(tall / (cy + ry), s * 0.65));
            s = Math.max(s, t / 1.6);
        }
        ms.push(new THREE.Matrix4().compose(new THREE.Vector3(x, world.height(x, z), z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28),
            new THREE.Vector3(s * (0.95 + r() * 0.1), t * (0.9 + r() * 0.25), s * (0.95 + r() * 0.1))));
        cs.push(base.clone().offsetHSL((r() - 0.5) * 0.05, (r() - 0.5) * 0.1, (r() - 0.5) * 0.1));
    }
    const g = new THREE.Group();
    g.add(instances(T.geometry(), materials.plain, ms), instances(C.geometry(), materials.leaves, ms, cs), instances(F.geometry(), materials.foliage, ms, cs));
    return g;
}

// A ball of leaves at height cy: a dark core in C, clusters of leaves around it in F.
function leafBall(C, F, r, cy, rx, ry, simple, size = simple ? 1.55 : 0.82) {
    C.add(new THREE.IcosahedronGeometry(1, simple ? 0 : 1).scale(rx * 0.72, ry * 0.7, rx * 0.72), new THREE.Matrix4().makeTranslation(0, cy, 0), [0.4, 0.42, 0.36], 0.5);
    const n = simple ? 20 : 120;
    const v = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3(), nor = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
        const h = 1 - 1.75 * (i + 0.5) / n, a = i * 2.39996, k = Math.sqrt(1 - h * h), f = 0.72 + r() * 0.24;
        nor.set(Math.cos(a) * k, h, Math.sin(a) * k);
        p.set(nor.x * rx * f, cy + nor.y * ry * f, nor.z * rx * f);
        q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.set(nor.x + r() - 0.5, nor.y + r() * 0.9 - 0.1, nor.z + r() - 0.5).normalize());
        q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), r() * 6.283));
        const s = size * (0.8 + r() * 0.45), at = (x, y) => p.clone().add(v.set(x * s, y * s, 0).applyQuaternion(q)).toArray();
        const from = F.nor.length, light = 0.72 + 0.34 * (h * 0.5 + 0.5) + r() * 0.1;
        F.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), [0, 0], [1, 0], [1, 1], [0, 1], [light, light, light]);
        for (let j = from; j < F.nor.length; j += 3) { F.nor[j] = nor.x; F.nor[j + 1] = nor.y * 0.8 + 0.3; F.nor[j + 2] = nor.z; }
    }
}

// Old Aleppo pines: a crooked trunk that forks low, and flat dark tufts at the ends of the limbs.
// list: [x, z, radius of the crown, height]
export function pines(world, list, materials) {
    const T = new Mesher(), C = new Mesher(), F = new Mesher(), r = rng('pine'), bark = rgb('#a08d7c');
    leafBall(C, F, r, 0, 1, 0.5, false, 0.52);
    const limb = (a, b, w0, w1) => {
        const n = 4, d = new THREE.Vector3().subVectors(b, a), up = new THREE.Vector3(0, 1, 0);
        const bend = new THREE.Vector3(r() - 0.5, 0, r() - 0.5).multiplyScalar(d.length() * 0.22);
        const p = t => a.clone().addScaledVector(d, t).addScaledVector(bend, Math.sin(t * Math.PI));
        for (let i = 0; i < n; i++) {
            const u = p(i / n), v = p((i + 1) / n), e = new THREE.Vector3().subVectors(v, u), l = e.length();
            const m = new THREE.Matrix4().compose(u.clone().add(v).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, e.normalize()), new THREE.Vector3(1, 1, 1));
            T.add(new THREE.CylinderGeometry(w0 + (w1 - w0) * (i + 1) / n, w0 + (w1 - w0) * i / n, l * 1.06, 7, 1, true), m, bark, 1);
        }
    };
    const ms = [], cs = [], base = new THREE.Color('#5f7d3c');
    for (const [x, z, rad, h] of list) {
        const y = world.height(x, z), fork = h * (0.14 + r() * 0.12), turn = r() * 6.28;
        const foot = new THREE.Vector3(x, y - 0.3, z), split = new THREE.Vector3(x + (r() - 0.5) * 0.8, y + fork, z + (r() - 0.5) * 0.8);
        limb(foot, split, 0.34, 0.27);
        const n = 7;
        const knees = [0, 1].map(i => {
            const a = turn + i * 2.7, k = new THREE.Vector3(x + Math.cos(a) * rad * 0.42, y + h * 0.6, z + Math.sin(a) * rad * 0.42);
            limb(split, k, 0.21, 0.13);
            return k;
        });
        for (let i = 0; i < n; i++) {
            const a = turn + i * 2.4, d = i === n - 1 ? 0 : rad * (0.5 + 0.3 * r()), s = rad * (0.33 + 0.14 * r());
            const tip = new THREE.Vector3(x + Math.cos(a) * d, y + h * (0.68 + 0.19 * r()), z + Math.sin(a) * d);
            if (i === n - 1) tip.y = y + h - s * 0.6;
            limb(knees[i % 2], tip, 0.1, 0.03);
            for (let k = 0; k < 2; k++) {
                ms.push(new THREE.Matrix4().compose(tip.clone().add(new THREE.Vector3((r() - 0.5) * s, k * s * 0.3, (r() - 0.5) * s)),
                    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28), new THREE.Vector3(s, s, s)));
                cs.push(base.clone().offsetHSL((r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.08));
            }
        }
    }
    const g = new THREE.Group();
    g.add(T.mesh(materials.plain), instances(C.geometry(), materials.leaves, ms, cs), instances(F.geometry(), materials.foliage, ms, cs));
    return g;
}

// The old plane trees beside the station: a thick pale trunk with flaking bark, forked a few metres up into limbs that climb
// to the top and hang far out, and an airy crown. list: [x, z, height, radius of the crown, radius of the trunk, height of the fork]
export function planeTrees(world, list, materials) {
    const T = new Mesher(), C = new Mesher(), F = new Mesher(), r = rng('plane'), white = [1, 1, 1], up = new THREE.Vector3(0, 1, 0), P = (x, y, z) => new THREE.Vector3(x, y, z);
    leafBall(C, F, r, 0, 1, 0.72, false, 0.4);
    const ms = [], cs = [], base = new THREE.Color('#6d8c45');
    const tuft = (p, s) => {
        ms.push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(up, r() * 6.28), P(s, s * 0.95, s)));
        cs.push(base.clone().offsetHSL((r() - 0.5) * 0.04, (r() - 0.5) * 0.06, (r() - 0.5) * 0.08));
    };
    // a limb from a to b, with a bend; gives the place at t along it
    const limb = (a, b, w0, w1, n = 5, wild = 0.16) => {
        const d = P().subVectors(b, a), bend = P(r() - 0.5, 0.35 * r(), r() - 0.5).multiplyScalar(d.length() * wild * 2), sway = P(r() - 0.5, 0, r() - 0.5).multiplyScalar(d.length() * wild);
        const p = t => a.clone().addScaledVector(d, t).addScaledVector(bend, Math.sin(t * Math.PI)).addScaledVector(sway, Math.sin(t * 2 * Math.PI)), w = t => w0 + (w1 - w0) * t;
        const sides = w0 > 0.2 ? 11 : w0 > 0.08 ? 7 : 5, ring = Array.from({ length: n + 1 }, (_, i) => {
            const m = p(i / n), e = p(Math.min(1, i / n + 0.05)).sub(p(Math.max(0, i / n - 0.05))).normalize(), u = P().crossVectors(e, Math.abs(e.x) < 0.9 ? P(1, 0, 0) : P(0, 0, 1)).normalize(), v = P().crossVectors(e, u);
            return Array.from({ length: sides + 1 }, (_, k) => { const c = k / sides * 2 * Math.PI, q = u.clone().multiplyScalar(Math.cos(c)).addScaledVector(v, Math.sin(c)); return [m.clone().addScaledVector(q, w(i / n)).toArray(), q.toArray()]; });
        }), l = d.length(), round = Math.max(1, Math.round(w0 * 5));
        for (let i = 0; i < n; i++) for (let k = 0; k < sides; k++) {
            const q = [ring[i][k], ring[i][k + 1], ring[i + 1][k + 1], ring[i + 1][k]], s = T.nor.length, uv = (a, b) => [a / sides * round, b / n * l / 2.2];
            T.quad(...q.map(o => o[0]), uv(k, i), uv(k + 1, i), uv(k + 1, i + 1), uv(k, i + 1), white);
            // round, not in facets
            const order = T.nor.length - s === 12 ? [0, 1, 2, 3] : [0, 1, 2, 0, 2, 3];
            order.forEach((o, j) => { for (let c = 0; c < 3; c++) T.nor[s + j * 3 + c] = q[o][1][c]; });
        }
        return p;
    };
    for (const [x, z, h, rad, w, fork] of list) {
        const y = world.height(x, z), lean = r() * 6.28, split = P(x + Math.cos(lean) * 0.35, y + fork, z + Math.sin(lean) * 0.35);
        limb(P(x, y - 0.3, z), P(x, y + 0.7, z), w * 1.45, w * 1.02, 2, 0);
        limb(P(x, y + 0.6, z), split, w * 1.04, w * 0.8, 5, 0.03);
        limb(split.clone().add(P(0, -0.02, 0)), split.clone().add(P(0, 0.35, 0)), w * 0.8, w * 0.3, 2, 0);
        // one leader to the top, two or three great limbs beside it
        const arms = [[0.12, 0.86, 0.7], [0.55, 0.7, 0.58], [0.62, 0.62, 0.52], [0.5, 0.78, 0.46]];
        arms.forEach(([out, top, thick], i) => {
            const a = lean + i * 1.75 + r() * 0.4, tip = P(x + Math.cos(a) * rad * out, y + h * top, z + Math.sin(a) * rad * out), at = limb(split.clone().add(P(0, -0.5, 0)), tip, w * thick, 0.09, 8, 0.1);
            tuft(tip.clone().add(P(0, h * 0.05, 0)), rad * 0.3);
            for (let k = 0; k < 6; k++) {
                const t = 0.24 + 0.125 * k, from = at(t), b = a + (k % 2 ? 1 : -1) * (0.7 + r() * 1.1), reach = rad * (0.62 - 0.26 * t) * (0.75 + r() * 0.4);
                const end = from.clone().add(P(Math.cos(b) * reach, h * (0.02 + 0.09 * r()) - (k < 2 ? 0.8 : 0), Math.sin(b) * reach)), off = Math.hypot(end.x - x, end.z - z) / rad;
                if (off > 0.86) { end.x = x + (end.x - x) * 0.86 / off; end.z = z + (end.z - z) * 0.86 / off; }
                const twig = limb(from, end, 0.05 + w * 0.2 * (1 - t), 0.025, 4, 0.2);
                tuft(end, rad * (0.17 + 0.07 * r()));
                tuft(twig(0.62).add(P(0, 0.5, 0)), rad * (0.13 + 0.05 * r()));
            }
        });
    }
    const g = new THREE.Group(), bark = new THREE.MeshLambertMaterial({ map: flakes(), vertexColors: true });
    g.name = 'planes';
    g.add(T.mesh(bark), instances(C.geometry(), materials.leaves, ms.map(m => m.clone().multiply(new THREE.Matrix4().makeScale(0.8, 0.8, 0.8))), cs), instances(F.geometry(), materials.foliage, ms, cs));
    return g;
}

// Bark of a plane tree: pale grey with plates that have come off
function flakes() {
    const c = document.createElement('canvas'), S = c.width = c.height = 256, g = c.getContext('2d'), r = rng('bark');
    g.fillStyle = '#a49d89';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 230; i++) {
        const x = r() * S, y = r() * S, w = 3 + r() * 9, h = w * (1.1 + r() * 1.5), t = r();
        g.fillStyle = t < 0.45 ? '#cfcab6' : t < 0.65 ? '#bdb59c' : t < 0.88 ? '#857d6a' : '#746d5a';
        for (const [dx, dy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
            g.beginPath();
            for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, q = 0.7 + 0.5 * Math.abs(Math.sin(k * 7.3 + i)); g.lineTo(x + dx + Math.cos(a) * w * q, y + dy + Math.sin(a) * h * q); }
            g.fill();
        }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}

// Dark cypresses and junipers that have grown wide: clumps of leaves around a trunk, almost to the ground.
// list: [x, z, radius, height]
export function conifers(world, list, materials) {
    const T = new Mesher(), C = new Mesher(), F = new Mesher(), r = rng('conifer'), ms = [], cs = [];
    leafBall(C, F, r, 0, 1, 1, false, 0.42);
    for (const [x, z, rad, h] of list) {
        const y = world.height(x, z), n = Math.round(h * 1.1);
        T.prism(x, y - 0.3, z, 0.19, 0.08, h * 0.8, 7, 1, rgb('#6d5a45'), 0, false);
        for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n, a = i * 2.4 + r(), s = rad * (0.62 - 0.3 * t * t) * (0.9 + r() * 0.2), d = i === n - 1 ? 0 : rad * 0.5 * (1 - t * 0.7);
            ms.push(new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(a) * d, y + 1.7 + (h - 1.7 - s) * t, z + Math.sin(a) * d), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28), new THREE.Vector3(s, s * 1.15, s)));
            cs.push(new THREE.Color('#66844a').offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.06));
        }
    }
    const g = new THREE.Group();
    g.add(T.mesh(materials.plain), instances(C.geometry(), materials.leaves, ms, cs), instances(F.geometry(), materials.foliage, ms, cs));
    return g;
}

// Italian cypresses: slender dark columns of upright sprays, drawn once for a tree of eight metres
export function cypresses(world, list, materials) {
    const T = new Mesher(), C = new Mesher(), F = new Mesher(), r = rng('cypress'), ms = [], cs = [], H = 8, v = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Quaternion();
    const wide = t => Math.min(1, 0.35 + t * 5) * Math.sqrt(Math.max(0, 1 - t ** 2.4));
    T.prism(0, -0.4, 0, 0.13, 0.1, 1.2, 6, 1, rgb('#6d5a45'), 0, false);
    C.add(new THREE.LatheGeometry(Array.from({ length: 11 }, (_, i) => new THREE.Vector2(0.72 * wide(i / 10), 0.5 + i / 10 * (H - 0.7))), 9), new THREE.Matrix4(), [0.34, 0.37, 0.32], 0.5);
    for (let i = 0; i < 230; i++) {
        const t = (i + 0.5) / 230, a = i * 2.39996, R = wide(t) * (0.72 + r() * 0.2), nx = Math.cos(a), nz = Math.sin(a), k = 0.3 + 0.16 * r(), from = F.nor.length, l = 0.6 + 0.3 * t + r() * 0.2;
        q.setFromUnitVectors(v.set(0, 0, 1), new THREE.Vector3(nx + (r() - 0.5) * 0.9, 0.25 + r() * 0.3, nz + (r() - 0.5) * 0.9).normalize()).multiply(w.setFromAxisAngle(v.set(0, 0, 1), (r() - 0.5) * 0.5));
        const at = (x, y) => v.set(x * k, y * k * 1.7, 0).applyQuaternion(q).add(new THREE.Vector3(nx * R, 0.55 + t * (H - 1.0), nz * R)).toArray();
        F.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), [0, 0], [1, 0], [1, 1], [0, 1], [l, l, l]);
        for (let j = from; j < F.nor.length; j += 3) { F.nor[j] = nx; F.nor[j + 1] = 0.35; F.nor[j + 2] = nz; }
    }
    for (const [x, z, rad, h] of list) {
        ms.push(new THREE.Matrix4().compose(new THREE.Vector3(x, world.height(x, z), z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28), new THREE.Vector3(rad, h / H, rad)));
        cs.push(new THREE.Color('#5f7a4c').offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.05));
    }
    const g = new THREE.Group();
    g.add(instances(T.geometry(), materials.plain, ms), instances(C.geometry(), materials.leaves, ms, cs), instances(F.geometry(), materials.foliage, ms, cs));
    return g;
}

// Norfolk Island pine: a straight trunk with whorls of level branches that turn up at their ends
export function araucaria(world, [x, z, rad, h], materials) {
    const T = new Mesher(), F = new Mesher(), r = rng('araucaria'), y = world.height(x, z);
    T.prism(x, y - 0.3, z, 0.2, 0.03, h + 0.2, 8, 1, rgb('#75675a'), 0, false);
    for (let at = 2.6, k = 0; at < h - 0.4; at += 0.72, k++) {
        const len = rad * Math.min(1, (h - at) / h * 1.5 + 0.1), n = 7;
        for (let i = 0; i < n; i++) {
            const a = i / n * 6.283 + k * 0.5 + r() * 0.2, c = Math.cos(a), s = Math.sin(a), w = 0.26 + len * 0.07;
            const p = (t, e) => [x + c * len * t - s * w * e, y + at - 0.25 * Math.sin(t * 2.6) * len * 0.4 + t * t * t * len * 0.22 - Math.abs(e) * 0.05, z + s * len * t + c * w * e];
            for (let j = 0; j < 3; j++) for (const e of [-1, 1]) {
                const t0 = j / 3, t1 = (j + 1) / 3, q = [p(t0, 0), p(t1, 0), p(t1, e), p(t0, e)], u = [[t0, 0.5], [t1, 0.5], [t1, e > 0 ? 1 : 0], [t0, e > 0 ? 1 : 0]];
                if (e > 0) { q.reverse(); u.reverse(); }
                F.quad(...q, ...u, [0.75, 0.9, 0.7]);
            }
        }
    }
    const g = new THREE.Group();
    g.add(T.mesh(materials.plain), F.mesh(materials.frond));
    return g;
}

// Bushes that touch the ground. list: [x, z, radius]
export function shrubs(world, list, materials) {
    const C = new Mesher(), F = new Mesher(), r = rng('shrub');
    leafBall(C, F, r, 0.75, 1, 0.95, false, 0.36);
    const ms = list.map(([x, z, s]) => new THREE.Matrix4().compose(new THREE.Vector3(x, world.height(x, z), z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28), new THREE.Vector3(s, s * 1.15, s)));
    const cs = list.map(() => new THREE.Color('#5d7d3c').offsetHSL((r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.08));
    const g = new THREE.Group();
    g.add(instances(C.geometry(), materials.leaves, ms, cs), instances(F.geometry(), materials.foliage, ms, cs));
    return g;
}

// The green of Plaça de Ramon Llull: a square of 11.7 m, turned with the streets. `corners(d)` are the corners of the square
// whose sides lie d from its middle. Size and place are from the laser survey of 2024 and the aerial photos of 2018 to 2023.
const LAWN = {
    x: 40.04, z: 21, half: 5.85, turn: -0.2945,
    corners: d => [0, 1, 2, 3].map(i => { const a = LAWN.turn + (i + 0.5) * Math.PI / 2; return [LAWN.x + Math.cos(a) * d * Math.SQRT2, LAWN.z + Math.sin(a) * d * Math.SQRT2]; }),
};

// Es Brollador, the fountain of Plaça de Ramon Llull: a round basin with a broad stone rim on a low mound of grass, a bowl on
// a pedestal in the middle and thin jets from the rim. The grass is a square with iron hoops along its edge, a palm and a
// street lamp in each corner and a clipped bush in the middle of each side.
function fountain(world, S, P, G) {
    const { x, z, half, turn } = LAWN, y = world.height(x, z) + 0.15, grass = rgb('#7f9a4e'), rim = rgb('#efe5d2'), leaf = rgb('#54733a');
    const ring = (M, r0, y0, r1, y1, col, scale = 4, n = 40) => {
        for (let i = 0; i < n; i++) {
            const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, q = (r, t, h) => [x + Math.cos(t) * r, h, z + Math.sin(t) * r], w = Math.max(r0, r1) * (b - a) / scale, l = Math.hypot(r1 - r0, y1 - y0) / scale;
            M.quad(q(r0, b, y0), q(r0, a, y0), q(r1, a, y1), q(r1, b, y1), [i * w, 0], [(i + 1) * w, 0], [(i + 1) * w, l], [i * w, l], col);
        }
    };
    for (let i = 0; i < 4; i++) {
        // `at`: d from the middle towards this side, o along it
        const m = turn + i * Math.PI / 2, c = Math.cos(m), s = Math.sin(m), at = (d, o) => [x + c * d - s * o, z + s * d + c * o];
        // the mound: from the kerb up to the rim
        const p = (k, f) => {
            const e = (k - 0.5) * Math.PI / 2, [ox, oz] = at(half, half * Math.tan(e)), [ix, iz] = at(3.8 * Math.cos(e), 3.8 * Math.sin(e)), h = world.height(ox, oz) + 0.12;
            return [ix + (ox - ix) * f, h + (y + 0.22 - h) * (1 - f * f), iz + (oz - iz) * f];
        };
        const uv = q => [q[0] / 4, q[2] / 4];
        for (let j = 0; j < 12; j++) for (let l = 0; l < 3; l++) {
            const q = [p((j + 1) / 12, (l + 1) / 3), p(j / 12, (l + 1) / 3), p(j / 12, l / 3), p((j + 1) / 12, l / 3)];
            G.quad(...q, ...q.map(uv), grass);
        }
        for (let j = 0; j < 12; j++) {               // the kerb
            const k = (e, d, up) => { const q = at(half + d, (half + d) * (e / 6 - 1)); return [q[0], world.height(...at(half, half * (e / 6 - 1))) + up, q[1]]; };
            const strip = (d0, y0, d1, y1) => S.quad(k(j + 1, d0, y0), k(j, d0, y0), k(j, d1, y1), k(j + 1, d1, y1), [(j + 1) / 4, 0], [j / 4, 0], [j / 4, 0.05], [(j + 1) / 4, 0.05], PALE);
            strip(0.08, -0.25, 0.08, 0.15); strip(0.08, 0.15, -0.08, 0.15); strip(-0.08, 0.15, -0.08, 0);
        }
        for (let j = 0; j < 23; j++) {               // iron hoops that overlap
            const [hx, hz] = at(half - 0.2, (j - 11) * 0.495);
            P.add(new THREE.TorusGeometry(0.3, 0.011, 4, 10, Math.PI).scale(1, 1.15, 1).rotateY(-m - Math.PI / 2).translate(hx, world.height(hx, hz) + 0.12, hz), new THREE.Matrix4(), IRON);
        }
        const [bx, bz] = at(4.95, 0);
        G.box(bx, y, bz, 1.15, 0.88, 1.05, 2, leaf, -m - Math.PI / 2);
        world.addLine(...at(half, -half), ...at(half, half));
    }
    ring(S, 3.85, y - 0.3, 3.85, y + 0.2, rim); ring(S, 3.92, y + 0.2, 3.92, y + 0.32, rim); ring(S, 3.92, y + 0.32, 3.3, y + 0.34, rim); ring(S, 3.3, y + 0.34, 3.3, y - 0.2, rim);
    P.prism(x, y - 0.05, z, 3.32, 3.32, 0.14, 40, 1, rgb('#9fb3a0'));
    // pedestal and bowl
    S.prism(x, y - 0.05, z, 0.34, 0.24, 0.3, 8, 4, PALE);
    S.prism(x, y + 0.25, z, 0.2, 0.2, 0.42, 8, 4, PALE);
    S.prism(x, y + 0.67, z, 0.24, 0.62, 0.16, 12, 4, PALE, 0, false);
    S.prism(x, y + 0.83, z, 0.62, 0.66, 0.14, 12, 4, PALE);
    P.prism(x, y + 0.965, z, 0.54, 0.54, 0.012, 12, 1, rgb('#9fb8b4'));
    for (let i = 0; i < 16; i++) {                   // jets that arch from the rim to the middle
        const a = i / 16 * Math.PI * 2 + 0.1, q = t => { const r = 3.25 - 2.3 * t; return [x + Math.cos(a) * r, y + 0.3 + 3.2 * t * (1 - t) - 0.2 * t, z + Math.sin(a) * r]; };
        for (let j = 0; j < 7; j++) {
            const A = q(j / 7), B = q((j + 1) / 7), w = 0.012, nx = -Math.sin(a) * w, nz = Math.cos(a) * w;
            for (const f of [1, -1]) P.quad([A[0] - nx * f, A[1], A[2] - nz * f], [A[0] + nx * f, A[1], A[2] + nz * f], [B[0] + nx * f, B[1], B[2] + nz * f], [B[0] - nx * f, B[1], B[2] - nz * f], [0, 0], [0, 0], [0, 0], [0, 0], rgb('#e8f1f2'));
        }
    }
}
