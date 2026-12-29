// Ses Escoles Velles, the old school of 1927 that houses the municipal offices, modelled by hand from photographs: one
// high storey around a courtyard with arcades, white walls with ochre columns, cornice and base, a tiled roof.
// Plan and heights come from the survey map and the laser survey: wings 6.6 m to the eaves and 8.2 m to the ridge,
// lean-to roofs over the arcades from 6 m down to 4.9 m. The back has
// the three arches of the front over five steps, with a glazed door to the courtyard; the sides have their windows in threes.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { tileUV } from './textures.js';

const V = (x, y) => new THREE.Vector2(x, y);
const LEN = 28.46, DEEP = 23.6, EAVES = 6.35, RIDGE = 8.15;
const X = [7.0, 9.75, 18.75, 21.6], Z = [-3.9, -10.95, -15.9];        // walls behind the arcades and the edges of the courtyard

export function buildOffices(world, materials) {
    const group = new THREE.Group();
    if (!world.data.buildings.some(b => b.k === 'offices')) return group;
    // Local frame: x along the front from the south-west corner, y up from the floor of the arcades, z out towards the street
    const west = [73.29, -229.72], east = [100.83, -236.9], angle = Math.atan2(west[1] - east[1], east[0] - west[0]);
    const c = Math.cos(angle), s = Math.sin(angle), at = (x, z) => [west[0] + x * c + z * s, west[1] - x * s + z * c];
    const ground = world.height(...at(14, 2));
    group.position.set(west[0], ground + 0.2, west[1]);
    group.rotation.y = angle;

    const P = new Mesher(), T = new Mesher(), D = new Mesher(), O = new Mesher(), S = new Mesher(), C = new Mesher(), G = new Mesher();
    const white = rgb('#fdfcfa'), ochre = rgb('#ecc07a'), cream = rgb('#e8dcb6'), wood = [0.075, 0.042, 0.03], iron = [0.035, 0.045, 0.045], grey = rgb('#7f8a8c'), tile = [1, 0.96, 0.93];
    const side = (x, z, turn) => new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z);
    const line = (a, b) => world.addLine(...at(...a), ...at(...b));

    // A wall seen from outside, x to the right from its left end: round-headed openings [middle, half width, foot, springing]
    const wall = (m, l, y0, y1, holes, depth, col = white) => {
        holes.sort((p, q) => p[0] - q[0]);
        const w = new THREE.Shape([V(0, y0), V(l, y0), V(l, y1), V(0, y1)]);
        for (let i = 0; i < holes.length; i++) {     // openings with only a column between them share one hole
            const h = new THREE.Path(), [x, r, foot, spring] = holes[i];
            h.moveTo(x - r, foot); h.lineTo(x - r, spring); h.absarc(x, spring, r, Math.PI, 0, true);
            while (holes[i + 1] && holes[i + 1][0] - holes[i][0] < 2 * r + 0.8) { i++; h.lineTo(holes[i][0] - r, spring); h.absarc(holes[i][0], spring, r, Math.PI, 0, true); }
            h.lineTo(holes[i][0] + r, foot); h.closePath();
            w.holes.push(h);
        }
        P.add(new THREE.ExtrudeGeometry(w, { depth, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -depth), m, col, 4);
    };
    const box = (M, m, x, y, z, w, h, d, col) => M.add(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), m, col, 4);
    const column = (m, x, z, foot, top, r = 0.2) => {
        box(P, m, x, foot, z, r * 3, 0.13, r * 3, ochre);
        P.add(new THREE.CylinderGeometry(r * 1.12, r * 1.35, 0.12, 14).translate(x, foot + 0.19, z), m, ochre, 4);
        P.add(new THREE.CylinderGeometry(r * 0.86, r * 1.06, top - foot - 0.42, 14).translate(x, (foot + top) / 2 + 0.03, z), m, ochre, 4);
        P.add(new THREE.CylinderGeometry(r * 1.35, r * 0.9, 0.1, 14).translate(x, top - 0.16, z), m, ochre, 4);
        box(P, m, x, top - 0.12, z, r * 3, 0.12, r * 3, ochre);
    };

    // --- outer walls. Windows stand in groups: round heads on ochre columns, filled with cream shutters
    const SILL = 1.15, IMPOST = 3.0, R = 1.15;
    const windows = (m, list) => {                   // list of groups, each with the middles of its windows
        const [u0, u1, v0, v1] = tileUV('persiana');
        for (const g of list) {
            const a = g[0] - R, b = g[g.length - 1] + R;
            box(P, m, (a + b) / 2, SILL - 0.16, 0.05, b - a + 0.55, 0.16, 0.34, ochre);
            for (const x of [a - 0.02, ...g.slice(1).map((v, i) => (v + g[i]) / 2), b + 0.02]) column(m, x, -0.14, SILL, IMPOST, 0.15);
            for (const x of g) {
                D.add(new THREE.PlaneGeometry(2 * R, IMPOST - SILL).translate(x, (SILL + IMPOST) / 2, -0.42), m, [0.05, 0.045, 0.04]);
                D.add(new THREE.CircleGeometry(R, 20, 0, Math.PI).translate(x, IMPOST, -0.42), m, [0.05, 0.045, 0.04]);
                // slats: the head and the two outer leaves are fixed, the middle ones stand open
                for (let y = IMPOST + 0.06; y < IMPOST + R - 0.08; y += 0.085) {
                    const w = Math.sqrt(R * R - (y - IMPOST) ** 2);
                    box(P, m, x, y, -0.33, 2 * w, 0.05, 0.05, cream);
                }
                for (const o of [-0.4, 0, 0.4]) box(P, m, x + o, IMPOST, -0.31, 0.07, Math.sqrt(R * R - o * o) - 0.02, 0.07, cream);
                box(P, m, x, IMPOST - 0.05, -0.31, 2 * R, 0.1, 0.09, cream);
                box(D, m, x, SILL, -0.36, 0.95, IMPOST - SILL - 0.05, 0.02, [0.06, 0.05, 0.045]);
                box(D, m, x, SILL, -0.33, 0.06, IMPOST - SILL - 0.05, 0.04, wood);
                for (const e of [-1, 1]) {
                    const leaf = (w, x0, turn, z) => {
                        const q = new THREE.PlaneGeometry(w, IMPOST - SILL - 0.05), t = q.attributes.uv;
                        for (let i = 0; i < 4; i++) t.setXY(i, t.getX(i) ? u0 + (u1 - u0) * 0.5 : u0, t.getY(i) ? v1 : v0);
                        for (const flip of [0, Math.PI]) O.add(q.clone().rotateY(flip).translate(w / 2 * -e, 0, 0).rotateY(turn).translate(x0, (SILL + IMPOST) / 2 - 0.02, z), m, [0.86, 0.79, 0.62]);
                    };
                    leaf(0.62, x + e * (R - 0.02), 0, -0.3);
                    leaf(0.5, x + e * 0.5, e * -1.9 + (e > 0 ? Math.PI : -Math.PI), -0.28);
                }
            }
        }
    };
    const shell = (m, l, groups, low, extra = []) => {
        const holes = [...groups.flat().map(x => [x, R, SILL, IMPOST]), ...extra];
        wall(m, l, low, EAVES, holes, 0.45);
        windows(m, groups);
        const gaps = extra.map(h => [h[0] - h[1] - 0.3, h[0] + h[1] + 0.3]), a = gaps.length ? Math.min(...gaps.map(g => g[0])) : l, b = gaps.length ? Math.max(...gaps.map(g => g[1])) : l;
        for (const [p, q] of [[0, a], [b, l]]) if (q - p > 0.1) box(P, m, (p + q) / 2, low, 0.02, q - p, 0.12 - low, 0.12, ochre);
        for (const [y, h, d] of [[EAVES - 0.48, 0.16, 0.14], [EAVES - 0.32, 0.14, 0.3], [EAVES - 0.18, 0.14, 0.5]]) box(P, m, l / 2, y, d / 2, l + d * 2, h, d, ochre);
        const gut = new THREE.CylinderGeometry(0.09, 0.09, l + 1.1, 8).rotateZ(Math.PI / 2).translate(l / 2, EAVES + 0.03, 0.56);
        P.add(gut, m, grey, 4);
    };
    const front = side(0, 0, 0), left = side(0, -DEEP, -Math.PI / 2), right = side(LEN, 0, Math.PI / 2), back = side(LEN, -DEEP, Math.PI);
    const arches = [11.25, 14.25, 17.25], trio = [3.65, 6.5, 9.35], trio2 = [14.2, 17.05, 19.9];
    shell(front, LEN, [[3.85], [24.65]], -0.9, arches.map(x => [x, 1.32, 0.005, 2.8]));
    shell(left, DEEP, [trio.map(x => x + 0.05), trio2], -1.3);
    shell(right, DEEP, [trio, trio2], -1.3);
    shell(back, LEN, [[3.85], [24.65]], -1.3, arches.map(x => [LEN - x, 1.32, 0.005, 2.8]));
    for (const x of [9.78, 12.75, 15.75, 18.72]) column(side(0, -DEEP, 0), x, 0.22, 0, 2.8);
    for (const x of [9.78, 12.75, 15.75, 18.72]) column(front, x, -0.22, 0, 2.8);
    // rain pipes on the front corners
    for (const x of [0.25, LEN - 0.25]) P.add(new THREE.CylinderGeometry(0.05, 0.05, EAVES + 0.6, 8).translate(x, EAVES / 2 - 0.35, 0.1), front, grey, 4);

    // --- railings between the front columns, the middle gate stands half open
    const rail = (m, x0, x1) => {
        for (const y of [0.06, 1.0, 2.05]) box(D, m, (x0 + x1) / 2, y, 0, x1 - x0, 0.045, 0.03, iron);
        const n = Math.round((x1 - x0) / 0.125);
        for (let i = 0; i <= n; i++) {
            const x = x0 + (x1 - x0) * i / n;
            box(D, m, x, 0, 0, 0.02, 2.3, 0.02, iron);
            D.add(new THREE.ConeGeometry(0.022, 0.12, 4).translate(x, 2.36, 0), m, iron);
            if (i < n) box(D, m, x + 0.06, 0, 0, 0.016, 0.72, 0.016, iron);
        }
    };
    const deep = side(0, -0.25, 0);
    rail(deep, 9.98, 12.55);
    rail(deep, 15.95, 18.52);
    rail(deep, 12.95, 14.2);
    rail(new THREE.Matrix4().makeRotationY(1.9).setPosition(15.55, 0, -0.25), 0, 1.25);
    line([9.78, -0.25], [14.2, -0.25]); line([15.6, -0.25], [18.72, -0.25]);

    // --- arcades around the courtyard, with rooms behind them
    const [xa, xb, xc, xd] = X, [za, zb, zc] = Z, court = xc - xb, run = za - zb;
    const three = l => [l / 6, l / 2, l * 5 / 6];
    const arcade = (m, l) => {
        const r = l / 6 - 0.22;
        const w = new THREE.Shape([V(0, 4.72), V(0, 2.55)]);                    // stands on the columns only
        for (const x of three(l)) { w.lineTo(x - r, 2.55); w.absarc(x, 2.55, r, Math.PI, 0, true); }
        w.lineTo(l, 2.55); w.lineTo(l, 4.72); w.closePath();
        P.add(new THREE.ExtrudeGeometry(w, { depth: 0.32, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -0.32), m, white, 4);
        for (const x of [0.02, l / 3, l * 2 / 3, l - 0.02]) column(m, x, -0.16, 0, 2.55, 0.17);
        for (const [y, h, d] of [[4.5, 0.12, 0.1], [4.62, 0.14, 0.26]]) box(P, m, l / 2, y, d / 2, l, h, d, ochre);
        P.add(new THREE.CylinderGeometry(0.07, 0.07, l, 8).rotateZ(Math.PI / 2).translate(l / 2, 4.82, 0.32), m, grey, 4);
    };
    arcade(side(xc, za, Math.PI), court);                            // south, seen from the courtyard
    arcade(side(xb, zb, 0), court);                                  // north
    arcade(side(xb, za, Math.PI / 2), run);                          // west
    arcade(side(xc, zb, -Math.PI / 2), run);                         // east
    const shutter = (m, x, wide = 1.1) => {
        const [u0, u1, v0, v1] = tileUV('persiana'), q = new THREE.PlaneGeometry(wide, 1.7), t = q.attributes.uv;
        for (let i = 0; i < 4; i++) t.setXY(i, t.getX(i) ? u1 : u0, t.getY(i) ? v1 : v0);
        O.add(q.translate(x, 1.95, 0.05), m, [0.86, 0.79, 0.62]);
        box(P, m, x, 1.02, 0.04, wide + 0.2, 0.08, 0.14, white);
    };
    const door = (m, x) => {
        const [u0, u1, v0, v1] = tileUV('panelled'), q = new THREE.PlaneGeometry(1.15, 2.4), t = q.attributes.uv;
        for (let i = 0; i < 4; i++) t.setXY(i, t.getX(i) ? u1 : u0, t.getY(i) ? v1 : v0);
        O.add(q.translate(x, 1.2, 0.04), m, [0.3, 0.16, 0.11]);
    };
    const inner = [[side(xa, 0, Math.PI / 2), -zc], [side(xd, zc, -Math.PI / 2), -zc]];
    for (const [m, l] of inner) {
        wall(m, l, 0, 6.3, [], 0.2);
        for (const x of [l * 0.16, l * 0.5, l * 0.84]) door(m, x);
        for (const x of [l * 0.33, l * 0.67]) shutter(m, x);
    }
    {   // north: a passage to the porch at the back, closed by a glazed door
        const m = side(xa, zc, 0), l = xd - xa, p = 14.25 - xa, pz = -DEEP + 3.2, long = zc - pz, inside = side(18.75, pz, Math.PI);
        wall(inside, 9, -0.9, 6.3, [[4.5, 1.32, 0.005, 2.8]], 0.2);
        for (const [x, z, turn] of [[9.75, -DEEP + 0.4, Math.PI / 2], [18.75, pz, -Math.PI / 2]]) P.add(new THREE.PlaneGeometry(2.8, 4.6).translate(1.4, 2.3, 0), side(x, turn > 0 ? pz : pz - 2.8, turn), white, 4);
        P.add(new THREE.PlaneGeometry(9, 2.8).rotateX(Math.PI / 2).translate(14.25, 4.55, pz - 1.4), front, white, 4);
        for (const x of [4.5 - 3.05, 4.5 + 3.05]) shutter(inside, x, 1.4);
        for (const e of [-1, 1]) {                   // ochre pilasters beside the door
            box(P, inside, 4.5 + e * 1.4, 0, -0.05, 0.2, 2.68, 0.36, ochre); box(P, inside, 4.5 + e * 1.42, 0, -0.05, 0.3, 0.14, 0.44, ochre);
            box(P, inside, 4.5 + e * 1.45, 2.64, -0.05, 0.42, 0.16, 0.46, ochre);
        }
        for (const x of [-1.27, -0.76, 0, 0.76, 1.27]) box(D, inside, 4.5 + x, 0, -0.1, x ? 0.05 : 0.08, 2.5, 0.05, iron);
        for (const y of [0, 2.44]) box(D, inside, 4.5, y, -0.1, 2.6, 0.07, 0.06, iron);
        for (const x of [-0.42, 0.42]) D.add(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 14).rotateX(Math.PI / 2).translate(4.5 + x, 1.42, -0.08), inside, rgb('#a01f28'));
        wall(m, l, 0, 6.3, [[p, 1.32, 0.005, 2.8]], 0.2);
        shutter(m, p - 3.9); shutter(m, p + 3.9);
        for (const x of [p - 5.6, p + 5.6]) door(m, x);
        for (const e of [-1, 1]) {
            const w = side(14.25 + e * 1.5, e > 0 ? pz : zc, e > 0 ? -Math.PI / 2 : Math.PI / 2);
            P.add(new THREE.PlaneGeometry(long, 4.4).translate(long / 2, 2.2, 0), w, white, 4);
            column(front, 14.25 + e * 1.47, zc - 0.05, 0, 2.8, 0.18);
        }
        P.add(new THREE.PlaneGeometry(3, long).rotateX(Math.PI / 2).translate(14.25, 4.3, (zc + pz) / 2), front, white, 4);
    }

    // --- roofs: four wings with hips at the corners, lean-to roofs over the arcades
    const face = (...p) => {
        const flat = p.map(q => new THREE.Vector3(...q)), n = flat[1].clone().sub(flat[0]).cross(flat[2].clone().sub(flat[0]));
        if (n.y < 0) { p.reverse(); flat.reverse(); }
        // the rows of tiles run up the slope
        const up = Math.abs(n.x) > Math.abs(n.z), t = p.map(q => (up ? [q[2] / 1.8, q[0] / 1.8] : [q[0] / 1.8, q[2] / 1.8]));
        for (let i = 1; i + 1 < p.length; i++) T.tri(p[0], p[i], p[i + 1], t[0], t[i], t[i + 1], tile);
    };
    const o = 0.6, W = xa + 0.1, E = xd - 0.1, N = -DEEP, h = EAVES, k = RIDGE, w1 = (W - o) / 2, e1 = (E + LEN + o) / 2, n1 = (zc + N - o) / 2, in1 = EAVES + 0.15;
    face([-o, h, o], [W, h, o], [w1, k, -3.2]);                                             // west wing
    face([-o, h, o], [w1, k, -3.2], [w1, k, n1], [-o, h, N - o]);
    face([W, h, o], [W, in1, zc], [w1, k, n1], [w1, k, -3.2]);
    face([E, h, o], [LEN + o, h, o], [e1, k, -3.2]);                                        // east wing
    face([LEN + o, h, o], [LEN + o, h, N - o], [e1, k, n1], [e1, k, -3.2]);
    face([E, h, o], [e1, k, -3.2], [e1, k, n1], [E, in1, zc]);
    face([-o, h, N - o], [w1, k, n1], [e1, k, n1], [LEN + o, h, N - o]);                    // north wing
    face([W, in1, zc], [E, in1, zc], [e1, k, n1], [w1, k, n1]);
    const g = 4.75, q = 0.3;                                                                // courtyard edge of the lean-to roofs
    face([W, h, o], [E, h, o], [E, h - 0.05, 0.1], [W, h - 0.05, 0.1]);
    face([W, 6.0, 0.1], [E, 6.0, 0.1], [xc - q, g, za - q], [xb + q, g, za - q]);
    face([W, 6.0, 0.1], [xb + q, g, za - q], [xb + q, g, zb + q], [W, 5.9, zc]);
    face([E, 6.0, 0.1], [E, 5.9, zc], [xc - q, g, zb + q], [xc - q, g, za - q]);
    face([W, 5.9, zc], [xb + q, g, zb + q], [xc - q, g, zb + q], [E, 5.9, zc]);
    P.add(new THREE.PlaneGeometry(E - W, 0.42).rotateY(Math.PI).translate((W + E) / 2, 6.18, 0.1 - 0.46), front, white, 4);
    // ceilings with dark beams under them
    const lid = (x0, x1, z0, z1, n, along) => {
        P.add(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(Math.PI / 2).translate((x0 + x1) / 2, 4.55, (z0 + z1) / 2), front, rgb('#d9b98a'), 4);
        for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n;
            if (along) box(D, front, x0 + (x1 - x0) * t, 4.36, (z0 + z1) / 2, 0.13, 0.19, z1 - z0, wood);
            else box(D, front, (x0 + x1) / 2, 4.36, z0 + (z1 - z0) * t, x1 - x0, 0.19, 0.13, wood);
        }
    };
    lid(xa, xd, za + 0.1, -0.4, 24, true); lid(xa, xd, zc, zb - 0.1, 24, true);
    lid(xa, xb - 0.1, zb - 0.1, za + 0.1, 12, false); lid(xc + 0.1, xd, zb - 0.1, za + 0.1, 12, false);

    // --- floors: a raised platform with a step in front, patterned grey tiles inside
    const floor = rgb('#a89f92');
    S.box((xa + xd) / 2, -0.9, (zc + 1.0) / 2, xd - xa, 0.9, 1.0 - zc, 4, floor);
    S.box(14.25, -0.9, (zc - DEEP) / 2, 3.1, 0.9, DEEP + zc, 4, floor);
    S.box(14.25, -0.9, -DEEP + 1.3, 9.0, 0.9, 3.8, 4, floor);
    for (let i = 1; i < 5; i++) S.box(14.25, -1.2, -DEEP - 0.6 - 0.34 * i + 0.17, 9.3, 1.2 - 0.16 * i, 0.34, 4, rgb('#b9b1a4'));      // five steps
    S.box((xa + xd) / 2, -0.9, 1.05, xd - xa + 0.3, 0.92, 0.3, 4, rgb('#b9b1a4'));
    S.box(xa - 1.6, -0.55, 0.6, 3.4, 0.45, 1.1, 4, floor);                                  // ramp with its handrails
    for (const z of [0.12, 1.1]) {
        for (const y of [0.45, 0.85]) box(D, front, xa - 1.5, y - 0.08, z, 3.2, 0.045, 0.045, iron);
        for (const x of [xa - 3.0, xa - 1.5, xa]) box(D, front, x, -0.3, z, 0.045, 1.1, 0.045, iron);
    }

    // --- the courtyard: eight-sided well with an iron arch, the carved stone of 1927 behind it, plants in pots
    const mx = (xb + xc) / 2, wz = -6.3, old = rgb('#b9a98d'), dusk = rgb('#8d816d');
    S.prism(mx, 0, wz, 0.82, 0.8, 0.12, 8, 4, old, Math.PI / 8);
    S.prism(mx, 0.12, wz, 0.72, 0.72, 0.68, 8, 4, rgb('#d8d2c6'), Math.PI / 8);
    S.prism(mx, 0.8, wz, 0.8, 0.8, 0.13, 8, 4, rgb('#e2ddd2'), Math.PI / 8);
    D.box(mx, 0.94, wz, 0.75, 0.01, 0.75, 1, [0.04, 0.04, 0.04]);
    D.add(new THREE.TorusGeometry(0.6, 0.025, 5, 20, Math.PI).scale(1, 1.1, 1).translate(mx, 1.75, wz), new THREE.Matrix4(), iron);
    for (const e of [-1, 1]) D.box(mx + e * 0.6, 0.9, wz, 0.04, 0.9, 0.04, 1, iron);
    C.prism(mx, 1.6, wz, 0.16, 0.24, 0.32, 10, 1, rgb('#8a4f35'));
    {
        const z = -8.6;
        S.box(mx, 0, z, 0.86, 0.2, 0.86, 4, dusk);
        S.prism(mx, 0.2, z, 0.56, 0.47, 0.98, 4, 4, old, Math.PI / 4);
        S.prism(mx, 1.18, z, 0.5, 0.66, 0.1, 4, 4, dusk, Math.PI / 4);
        S.prism(mx, 1.28, z, 0.66, 0.36, 0.2, 4, 4, dusk, Math.PI / 4);
        S.box(mx, 1.46, z, 0.46, 0.27, 0.3, 4, old);
        const top = new THREE.Shape([V(-0.24, 1.75), V(0.24, 1.75), V(0.24, 1.9), V(0.13, 2.0), V(0.11, 2.1), V(-0.11, 2.1), V(-0.13, 2.0), V(-0.24, 1.9)]);
        S.add(new THREE.ExtrudeGeometry(top, { depth: 0.16, bevelEnabled: false }).translate(mx, 0, z - 0.08), new THREE.Matrix4(), old, 4);
        for (const e of [-1, 1]) S.box(mx, 0.62, z + e * 0.42, 0.24, 0.3, 0.06, 4, rgb('#c9b896'));
        world.addCircle(...at(mx, z), 0.6);
    }
    world.addCircle(...at(mx, wz), 0.95);
    const pots = [[xb + 0.6, za - 0.6, 1], [xc - 0.6, za - 0.6, 1], [xb + 0.6, zb + 0.6, 0.8], [xc - 0.6, zb + 0.6, 0.8], [mx - 1.8, zb + 0.4, 0.6], [mx + 1.8, zb + 0.4, 0.6]];
    for (const [x, z, b] of pots) {
        C.prism(x, 0, z, 0.2 * b + 0.04, 0.3 * b + 0.04, 0.45 * b + 0.05, 10, 1, rgb('#9c5a3c'));
        for (let i = 0; i < 22; i++) {               // sago palms: arching leaves
            const a = i * 2.4, up = 0.25 + (i % 4) * 0.28, l = 0.95 * b, y0 = 0.45 * b + 0.12, p = t => [x + Math.cos(a) * l * t * Math.cos(up * 0.6), y0 + l * (Math.sin(up) * 1.5 * t - 0.75 * t * t), z + Math.sin(a) * l * t * Math.cos(up * 0.6)];
            const n = [-Math.sin(a) * 0.09, Math.cos(a) * 0.09], col = rgb(i % 2 ? '#3f5f2c' : '#4f7336');
            for (let j = 0; j < 3; j++) {
                const A = p(j / 3), B = p((j + 1) / 3), wa = 1 - j * 0.12, wb = j === 2 ? 0.1 : 1 - (j + 1) * 0.12;
                const v = [[A[0] - n[0] * wa, A[1], A[2] - n[1] * wa], [B[0] - n[0] * wb, B[1], B[2] - n[1] * wb], [B[0] + n[0] * wb, B[1], B[2] + n[1] * wb], [A[0] + n[0] * wa, A[1], A[2] + n[1] * wa]];
                G.quad(...v, [0, 0], [0, 0], [0, 0], [0, 0], col);
                G.quad(...v.slice().reverse(), [0, 0], [0, 0], [0, 0], [0, 0], col.map(q => q * 0.8));
            }
        }
        world.addCircle(...at(x, z), 0.35);
    }
    // lanterns: one on the corner, one in the middle arch
    for (const [x, y, z] of [[0.05, 4.2, 0.65], [14.25, 3.1, -1.9]]) {
        D.prism(x, y, z, 0.1, 0.19, 0.42, 6, 1, [0.55, 0.52, 0.42]);
        D.prism(x, y + 0.42, z, 0.23, 0.05, 0.2, 6, 1, iron);
        if (z > 0) { D.box(x, y - 0.1, z / 2 + 0.05, 0.04, 0.04, 0.7, 1, iron); D.box(x, y - 0.5, 0.05, 0.05, 0.7, 0.05, 1, iron); } else D.box(x, y + 0.6, z, 0.02, 0.85, 0.02, 1, iron);
    }

    // --- the back: low walls beside the steps, a bin, a bench, lanterns and the coat of arms over the middle arch
    for (const e of [-1, 1]) {
        const x = 14.25 + e * 4.82;
        box(P, front, x, -1.2, -DEEP - 0.8, 0.3, 1.24, 1.6, ochre); box(P, front, x, 0, -DEEP - 0.8, 0.4, 0.1, 1.66, ochre);
        box(P, front, x, -1.2, -DEEP - 1.86, 0.44, 1.12, 0.5, ochre); box(P, front, x, -0.08, -DEEP - 1.86, 0.52, 0.1, 0.58, ochre);
        line([x, -DEEP], [x, -DEEP - 2.1]);
    }
    for (const x of [19.55, 20.05]) box(D, front, x, -1, -DEEP - 1.9, 0.07, 1.0, 0.34, [0.12, 0.06, 0.05]);
    box(D, front, 19.8, 0, -DEEP - 1.9, 0.6, 0.04, 0.4, [0.12, 0.06, 0.05]);
    C.prism(19.8, -0.75, -DEEP - 1.9, 0.18, 0.21, 0.6, 12, 1, rgb('#2456a8'));
    world.addCircle(...at(19.8, -DEEP - 1.9), 0.35);
    for (const o of [0.35, 0.47, 0.59]) box(P, front, 22.9, -0.5, -DEEP - o, 1.7, 0.05, 0.1, rgb('#8b7a66'));
    for (const h of [-0.28, -0.12]) box(P, front, 22.9, h, -DEEP - 0.27, 1.7, 0.12, 0.04, rgb('#8b7a66'));
    for (const x of [22.2, 23.6]) box(D, front, x, -1, -DEEP - 0.45, 0.06, 0.5, 0.34, iron);
    for (const x of [8.5, 20.0]) {
        const z = -DEEP - 0.62;
        D.prism(x, 3.65, z, 0.09, 0.18, 0.4, 6, 1, [0.55, 0.52, 0.42]);
        D.prism(x, 4.05, z, 0.22, 0.05, 0.2, 6, 1, iron);
        D.box(x, 3.6, -DEEP - 0.32, 0.04, 0.04, 0.6, 1, iron); D.box(x, 3.3, -DEEP - 0.04, 0.05, 0.6, 0.05, 1, iron);
    }
    {
        const w = new THREE.Shape([V(-0.32, 5.86), V(-0.32, 5.4), V(-0.2, 5.18), V(0, 5.06), V(0.2, 5.18), V(0.32, 5.4), V(0.32, 5.86)]);
        P.add(new THREE.ExtrudeGeometry(w, { depth: 0.1, bevelEnabled: false }).translate(0, 0, 0), side(14.25, -DEEP, Math.PI), rgb('#c79a72'), 4);
    }

    // --- where one cannot walk
    line([0, 0], [9.6, 0]); line([18.9, 0], [LEN, 0]); line([LEN, 0], [LEN, -DEEP]); line([0, 0], [0, -DEEP]);
    line([0, -DEEP], [LEN, -DEEP]); line([12.75, -DEEP + 3.2], [15.75, -DEEP + 3.2]);            // the glazed door is shut, the porch stands high over the playground
    for (const x of [9.75, 18.75]) line([x, -DEEP], [x, -DEEP + 3.2]);
    for (const [x, o] of [[12.75, 9.75], [15.75, 18.75]]) { line([x, zc], [x, -DEEP + 3.2]); line([x, -DEEP + 3.2], [o, -DEEP + 3.2]); world.addCircle(...at(x, -DEEP + 0.2), 0.22); }
    line([xa, 0], [xa, zc]); line([xd, 0], [xd, zc]); line([xa, zc], [12.75, zc]); line([15.75, zc], [xd, zc]);
    for (const x of three(court).slice(0, 2).map(v => v + court / 6)) for (const z of [za + 0.15, zb - 0.15]) world.addCircle(...at(xb + x, z), 0.22);
    for (const z of three(run).slice(0, 2).map(v => v + run / 6)) for (const x of [xb - 0.15, xc + 0.15]) world.addCircle(...at(x, za - z), 0.22);
    for (const x of [xb, xc]) for (const z of [za, zb]) world.addCircle(...at(x, z), 0.25);

    group.add(P.mesh(materials.plaster), S.mesh(materials.stone), T.mesh(materials.tiles), O.mesh(materials.openings), D.mesh(materials.dark, false), C.mesh(materials.plain), G.mesh(materials.plain));
    return group;
}
