// Casa de la Vila, the old town hall in Carrer de l'Hospital, modelled by hand from photographs: a pink front with cream
// bands, the stone doorway of 1921, balconies and flagpoles, and the clock tower of 1837 behind a lower wing.
// Plan and heights come from the survey map and the laser survey: eaves 10 m, wing 8.3 m, tower 15.7 m over the street.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { V, arch, box, leaf, plate, rect, roof, sheet, side } from './shapes.js';

const LEN = 20.77, STEP = 10.35, DEEP = 9.5, LOW = -1.2;       // the high part ends at STEP
const EAVES = 9.95, WING = 8.2;

export function buildTownhall(world, materials) {
    const group = new THREE.Group();
    if (!world.data.buildings.some(b => b.k === 'townhall')) return group;
    // Local frame: x along the front from its south end, y up from the street in the middle, z out towards the street
    const from = [0.47, 75.78], to = [-4.61, 55.64], angle = Math.atan2(from[1] - to[1], to[0] - from[0]);
    const c = Math.cos(angle), s = Math.sin(angle), at = (x, z) => [from[0] + x * c + z * s, from[1] - x * s + z * c];
    group.position.set(from[0], world.height(...at(LEN / 2, 0.6)), from[1]);
    group.rotation.y = angle;

    const P = new Mesher(), T = new Mesher(), D = new Mesher(), O = new Mesher(), S = new Mesher(), C = new Mesher();
    const pink = rgb('#fbd3c0'), cream = rgb('#f1e4c9'), pale = rgb('#f3e6d6'), foot = rgb('#8f8a86'), stone = rgb('#d9b98e'), old = rgb('#a08a6c');
    const wood = [0.42, 0.32, 0.22], brown = [0.2, 0.1, 0.07], iron = [0.03, 0.032, 0.035], black = [0.02, 0.02, 0.022];
    const front = side(0, 0, 0);

    // --- fronts. An opening is [middle, foot, width, height, what is in it]
    const fill = (m, list) => {
        for (const [x, y, w, h, kind] of list) {
            if (kind === 'vent') {                   // low windows of the attic behind a little iron grille
                box(D, m, x, y, -0.3, w, h, 0.04, [0.05, 0.045, 0.04]);
                for (const e of [-1, 1]) D.add(new THREE.BoxGeometry(0.02, Math.hypot(w / 2, h * 0.7), 0.02).rotateZ(e * Math.atan2(w / 2, h * 0.7)).translate(x - w / 4, y + h * 0.35, -0.08), m, iron);
                for (const e of [-1, 1]) D.add(new THREE.BoxGeometry(0.02, Math.hypot(w / 2, h * 0.7), 0.02).rotateZ(e * Math.atan2(w / 2, h * 0.7)).translate(x + w / 4, y + h * 0.35, -0.08), m, iron);
                box(D, m, x, y + h * 0.7, -0.08, w, 0.025, 0.025, iron);
            } else {
                box(D, m, x, y, -0.16, w, h, 0.04, kind === 'persiana' ? [0.2, 0.15, 0.1] : brown);
                leaf(O, m, kind, x, y, w, h, -0.1, kind === 'persiana' ? wood : brown);
            }
            if (kind !== 'panelled') box(P, m, x, y - 0.07, 0.03, w + 0.16, 0.07, 0.18, cream);
        }
    };
    const holes = list => list.map(([x, y, w, h]) => rect(x, y, w, h));
    const DOOR = 1.22, R = 0.76, SPRING = 2.42;
    const high = [[1.2, 4.72, 0.8, 1.58, 'persiana'], [4.45, 3.95, 1.1, 2.3, 'persiana'], [7.55, 3.75, 1.05, 2.5, 'persiana'],
        [4.5, 0.55, 1.2, 2.4, 'persiana'], [7.6, 0.55, 1.1, 2.35, 'persiana'],
        [1.2, 8.5, 0.78, 0.56, 'vent'], [4.45, 8.5, 0.98, 0.56, 'vent'], [7.55, 8.5, 0.98, 0.56, 'vent']];
    const wing = [[12.45, 4.45, 0.85, 1.3, 'persiana'], [18.0, 3.8, 1.05, 2.25, 'persiana'], [12.95, 0.12, 1.15, 2.3, 'panelled'], [18.1, 0.6, 1.05, 2.0, 'persiana']];
    plate(P, front, sheet(0, STEP, LOW, EAVES, [arch(DOOR, R, -0.1, SPRING), ...holes(high)]), -0.35, 0.35, pink);
    plate(P, front, sheet(STEP, LEN, LOW, WING, holes(wing)), -0.35, 0.35, pink);
    fill(front, high); fill(front, wing);
    // cream bands from the foot to the eaves, with a pink field in each between the first floor and the attic
    for (const [x, y] of [[1.2, 3.4], [4.45, 0.9], [7.55, 0.9]]) {
        const inside = high.filter(h => Math.abs(h[0] - x) < 0.3 && h[1] + h[3] > y);
        const w = x < 2 ? 0.72 : 0.84;
        const low = inside.filter(h => h[1] < y), b = sheet(x - w, x + w, y, 9.4, [...holes(inside.filter(h => h[1] >= y)), rect(x, 6.72, w * 2 - 0.62, 1.42)]);
        if (low.length) {                            // the shutters of the ground floor reach into the foot of the wall
            const [hx, , hw, hh] = low[0], top = low[0][1] + hh;
            const q = new THREE.Shape([V(x - w, y), V(hx - hw / 2, y), V(hx - hw / 2, top), V(hx + hw / 2, top), V(hx + hw / 2, y), V(x + w, y), V(x + w, 9.4), V(x - w, 9.4)]);
            q.holes.push(...b.holes);
            plate(P, front, q, 0, 0.022, cream);
        } else plate(P, front, b, 0, 0.022, cream);
    }
    for (const [x, y, w, h] of wing) {
        if (y < 0.4) for (const e of [-1, 1]) box(P, front, x + e * (w / 2 + 0.15), 0.95, 0.01, 0.3, h - 0.95 + y, 0.03, cream);
        else for (const e of [-1, 1]) box(P, front, x + e * (w / 2 + 0.13), Math.max(y, 0.95), 0.01, 0.26, h + y - Math.max(y, 0.95), 0.03, cream);
        box(P, front, x, y + h, 0.01, w + 0.56, 0.32, 0.03, cream);
    }
    box(P, front, LEN - 0.3, 0.9, 0.012, 0.6, WING - 0.9, 0.03, pale);
    box(P, front, 0.12, 0.9, 0.012, 0.24, EAVES - 0.9, 0.03, cream);
    // grey foot, interrupted by the openings
    const base = (m, l, gaps, top) => {
        let a = 0;
        for (const [p, q] of [...gaps, [l, l]]) { if (p - a > 0.05) box(P, m, (a + p) / 2, LOW, 0.015, p - a, top - LOW, 0.05, foot); a = q; }
        for (const [p, q, y] of gaps) if (y > 0) box(P, m, (p + q) / 2, LOW, 0.015, q - p, y - 0.07 - LOW, 0.05, foot);
    };
    base(front, LEN, [[0, 2.45, 0], [3.9, 5.1, 0.55], [7.05, 8.15, 0.55], [12.37, 13.53, 0], [17.57, 18.63, 0.6]], 0.95);
    box(D, front, 3.0, 0.15, 0.045, 0.62, 0.75, 0.03, rgb('#8a6f55'));                   // small doors of the meters
    box(D, front, 6.4, 0.4, 0.045, 0.4, 0.4, 0.03, [0.06, 0.06, 0.06]);
    box(P, front, 12.95, -0.25, 0.12, 1.5, 0.35, 0.5, foot);

    {   // the front on Carrer del Sol: seen from there, x from the corner on the right
        const m = side(LEN, 0, Math.PI / 2);
        const list = [[3.6, 4.35, 0.95, 1.65, 'persiana'], [7.5, 4.35, 0.95, 1.65, 'persiana'], [3.6, 1.35, 0.8, 1.0, 'persiana'], [7.4, 1.35, 0.8, 1.0, 'persiana']];
        plate(P, m, sheet(0, DEEP, LOW, 7.4, holes(list)), -0.35, 0.35, pink);
        fill(m, list);
        for (const [x, y, w, h] of list.slice(0, 2)) {
            for (const e of [-1, 1]) box(P, m, x + e * (w / 2 + 0.16), y, 0.01, 0.32, h, 0.03, cream);
            box(P, m, x, y + h, 0.01, w + 0.64, 0.42, 0.03, cream);
        }
        base(m, DEEP, [], 1.15);
        box(P, m, 0.5, 0.9, 0.012, 1.0, WING - 0.9, 0.03, pale);
        P.add(new THREE.CylinderGeometry(0.05, 0.05, 7.2, 8).translate(DEEP - 0.25, 3.7, 0.08), m, rgb('#7f8a8c'), 4);
    }

    // --- stone doorway: dressed jambs, an arch with a carved hood and the arms of the town over it
    {
        const jamb = new THREE.Shape([V(0.02, LOW), V(2.42, LOW), V(2.42, 3.05), V(2.2, 3.05)]);
        jamb.absarc(DOOR, 2.42, 1.17, 0.57, Math.PI - 0.57, false); jamb.lineTo(0.02, 3.05); jamb.closePath();
        jamb.holes.push(arch(DOOR, R, -0.1, SPRING));
        plate(S, front, jamb, -0.02, 0.1, stone);
        for (const e of [-1, 1]) for (let i = 0; i < 7; i++) box(S, front, DOOR + e * (i % 2 ? 1.0 : 0.96), 0.02 + i * 0.43, 0.1, i % 2 ? 0.38 : 0.46, 0.405, 0.05, stone);
        for (let i = 0; i < 9; i++) {                // the stones of the arch
            const t = (i + 0.5) / 9 * Math.PI;
            S.add(new THREE.BoxGeometry(0.33, 0.275, 0.05).translate(R + 0.18, 0, 0.1).rotateZ(t).translate(DOOR, SPRING, 0), front, stone, 4);
        }
        const hood = new THREE.Shape();
        hood.absarc(DOOR, SPRING, 1.42, 0.5, Math.PI - 0.5, false); hood.absarc(DOOR, SPRING, 1.13, Math.PI - 0.5, 0.5, true); hood.closePath();
        plate(S, front, hood, 0, 0.17, stone);
        const lip = new THREE.Shape();
        lip.absarc(DOOR, SPRING, 1.5, 0.46, Math.PI - 0.46, false); lip.absarc(DOOR, SPRING, 1.42, Math.PI - 0.46, 0.46, true); lip.closePath();
        plate(S, front, lip, 0, 0.24, old);
        for (let i = 0; i < 16; i++) {               // the inscription, too small to read from the street
            if (i === 4) continue;
            const t = Math.PI - 0.62 - i * (Math.PI - 1.24) / 15;
            S.add(new THREE.BoxGeometry(0.12, 0.06, 0.02).translate(1.275, 0, 0.175).rotateZ(t).translate(DOOR, SPRING, 0), front, old, 4);
        }
        const arms = new THREE.Shape([V(-0.21, 0.46), V(-0.21, 0.16), V(0, -0.02), V(0.21, 0.16), V(0.21, 0.46)]);
        S.add(new THREE.ExtrudeGeometry(arms, { depth: 0.1, bevelEnabled: false }).translate(DOOR, 3.95, 0.03), front, stone, 4);
        box(S, front, DOOR, 4.41, 0.08, 0.36, 0.07, 0.14, old);
        for (const x of [-0.14, -0.05, 0.05, 0.14]) S.add(new THREE.SphereGeometry(0.05, 7, 5).translate(DOOR + x, 4.53, 0.08), front, stone, 2);
        leaf(O, front, 'panelled', DOOR, -0.1, R * 2, SPRING + 0.1, -0.22, brown);
        D.add(new THREE.CircleGeometry(R, 20, 0, Math.PI).translate(DOOR, SPRING, -0.22), front, [0.1, 0.11, 0.12]);
        box(D, front, DOOR, SPRING - 0.05, -0.18, R * 2, 0.1, 0.08, brown);
        for (const t of [0.8, Math.PI / 2, Math.PI - 0.8]) D.add(new THREE.BoxGeometry(R, 0.04, 0.05).translate(R / 2, 0, 0).rotateZ(t).translate(DOOR, SPRING, -0.19), front, brown);
        box(S, front, DOOR, -0.4, 0.0, 1.9, 0.34, 0.5, old);
        // iron scrolls that carry a lamp on either side
        for (const x of [0.16, 2.72]) {
            box(D, front, x, 3.8, 0.04, 0.04, 0.85, 0.04, iron);
            box(D, front, x, 4.35, 0.3, 0.03, 0.03, 0.56, iron);
            D.add(new THREE.TorusGeometry(0.17, 0.018, 5, 18).rotateY(Math.PI / 2).translate(x, 4.52, 0.42), front, iron);
            D.add(new THREE.TorusGeometry(0.1, 0.015, 5, 14).rotateY(Math.PI / 2).translate(x, 4.2, 0.18), front, iron);
        }
    }

    // --- balconies on moulded stone, with a plain iron railing
    const balcony = (x, y, w, d) => {
        for (const [dy, k] of [[-0.12, 1], [-0.24, 0.86], [-0.36, 0.66], [-0.46, 0.4]]) box(S, front, x, y + dy, d * k / 2, w - (1 - k) * 0.7, 0.12, d * k, stone);
        const bar = (ax, az, bx, bz) => {
            const l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 0.115), t = Math.atan2(az - bz, bx - ax);
            for (const [h, k] of [[0.08, 0.025], [0.8, 0.02], [0.98, 0.045]]) D.box((ax + bx) / 2, y + h, (az + bz) / 2, l, k, k, 1, iron, t);
            for (let i = 0; i <= n; i++) D.box(ax + (bx - ax) * i / n, y, az + (bz - az) * i / n, 0.015, 0.98, 0.015, 1, iron);
            for (let i = 0; i < n; i += 2) D.add(new THREE.TorusGeometry(0.05, 0.008, 4, 10).rotateY(t).translate(ax + (bx - ax) * (i + 1) / n, y + 0.88, az + (bz - az) * (i + 1) / n), front, iron);
        };
        const a = x - w / 2 + 0.06, b = x + w / 2 - 0.06, e = d - 0.06;
        bar(a, e, b, e); bar(a, 0, a, e); bar(b, 0, b, e);
    };
    balcony(7.55, 3.75, 2.35, 0.75);
    balcony(18.0, 3.8, 2.0, 0.65);

    // --- flagpoles, bare
    for (const [x, y] of [[1.3, 3.95], [6.75, 4.0], [9.4, 4.2], [12.6, 3.75], [17.3, 4.0]]) {
        D.add(new THREE.CylinderGeometry(0.03, 0.04, 2.9, 7).translate(0, 1.45, 0).rotateX(0.72).translate(x, y, 0.05), front, [0.16, 0.1, 0.09]);
        box(D, front, x, y - 0.1, 0.05, 0.12, 0.3, 0.1, iron);
        box(D, front, x, y + 0.68, 0.32, 0.03, 0.03, 0.64, iron);
    }

    // --- eaves: a plaster cove under the tiles of the high part, a plain moulding on the wing
    for (let i = 0; i < 5; i++) {
        const t = i / 5 * Math.PI / 2, u = (i + 1) / 5 * Math.PI / 2, y = v => EAVES - 0.5 + Math.sin(v) * 0.5, z = v => (1 - Math.cos(v)) * 0.5;
        P.quad([0, y(t), z(t)], [STEP, y(t), z(t)], [STEP, y(u), z(u)], [0, y(u), z(u)], [0, i / 8], [2.6, i / 8], [2.6, (i + 1) / 8], [0, (i + 1) / 8], rgb('#e7d2a4'));
        for (const [x, f] of [[0, 1], [STEP, 0]]) {
            const p = [[x, y(t), 0], [x, y(t), z(t)], [x, y(u), z(u)], [x, y(u), 0]];
            if (f) p.reverse();
            P.quad(p[3], p[2], p[1], p[0], [0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1], cream);
            P.quad(p[0], p[1], p[2], p[3], [0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1], cream);
        }
    }
    const gutter = rgb('#777d7e');
    P.add(new THREE.CylinderGeometry(0.075, 0.075, STEP + 0.1, 8).rotateZ(Math.PI / 2).translate(STEP / 2, EAVES + 0.02, 0.58), front, gutter, 4);
    P.add(new THREE.CylinderGeometry(0.05, 0.05, 8.9, 8).translate(STEP + 0.02, 4.65, 0.08), front, gutter, 4);
    P.add(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 8).rotateX(0.62).translate(STEP + 0.02, 9.47, 0.33), front, gutter, 4);
    for (const [y, d] of [[WING - 0.2, 0.08], [WING - 0.1, 0.18]]) box(P, front, (STEP + LEN) / 2 + d / 2, y, d / 2, LEN - STEP + d, 0.1, d, rgb('#e7d2a4'));

    // --- roofs
    const lid = (...p) => roof(T, ...p);
    // Upright block from below the roofs up to its own, whose height differs at the two ends of x and at the front and back
    const block = (x0, x1, z0, z1, h, y0, col, over = 0.12) => {          // h: heights at x0 front, x1 front, x1 back, x0 back
        const w = (ax, az, bx, bz, ha, hb) => P.wall(ax, az, bx, bz, y0, ha, 4, col, hb);
        w(x0, z1, x1, z1, h[0], h[1]); w(x1, z1, x1, z0, h[1], h[2]); w(x1, z0, x0, z0, h[2], h[3]); w(x0, z0, x0, z1, h[3], h[0]);
        lid([x0 - over, h[0] + 0.03, z1 + over], [x1 + over, h[1] + 0.03, z1 + over], [x1 + over, h[2] + 0.03, z0 - over], [x0 - over, h[3] + 0.03, z0 - over]);
    };
    const slope = z => EAVES + 0.12 - z * 0.195;                                     // the high part leans to the street
    lid([-0.05, slope(0.6) - 0.02, 0.6], [STEP + 0.05, slope(0.6) - 0.02, 0.6], [STEP + 0.05, slope(-6.5), -6.5], [-0.05, slope(-6.5), -6.5]);
    lid([-0.05, slope(-6.5), -6.5], [5.3, slope(-6.5), -6.5], [5.3, slope(-DEEP), -DEEP], [-0.05, slope(-DEEP), -DEEP]);
    P.wall(0, -DEEP, 0, -0.02, LOW, slope(-DEEP) - 0.04, 4, pale, slope(0) - 0.04);        // side over the lower neighbour
    P.wall(STEP, -0.02, STEP, -6.5, WING - 1, slope(0) - 0.04, 4, pale, slope(-6.5) - 0.04);
    P.wall(STEP, -6.5, 5.25, -6.5, LOW, slope(-6.5) - 0.04, 4, pale);
    P.wall(5.25, -6.5, 5.25, -DEEP, LOW, slope(-6.5) - 0.04, 4, pale, slope(-DEEP) - 0.04);
    P.wall(5.25, -DEEP, 0, -DEEP, LOW, slope(-DEEP) - 0.04, 4, pale);
    block(1.7, 3.9, -4.6, -2.8, [12.25, 12.25, 12.35, 12.35], 9.8, pale);                  // stair head
    block(STEP + 0.3, 15.6, -9.9, -2.75, [12.2, 11.05, 11.05, 12.2], LOW, pale);            // high room behind the tower
    block(5.25, STEP + 0.3, -DEEP, -6.5, [7.7, 7.7, 7.7, 7.7], LOW, pale, 0);                 // terrace over the yard
    lid([15.4, 9.02, -1.05], [LEN + 0.3, 7.36, -1.05], [LEN + 0.3, 7.36, -DEEP], [15.4, 9.02, -DEEP]);   // the wing falls to Carrer del Sol
    P.wall(LEN, -DEEP, 15.4, -DEEP, LOW, 7.4, 4, pale, 9.0);
    lid([STEP, 7.82, -1.05], [15.4, 7.82, -1.05], [15.4, 7.82, -2.8], [STEP, 7.82, -2.8]);
    P.wall(15.4, -1.05, 15.4, -DEEP, 7.7, 9.0, 4, pale);
    P.wall(15.4, -DEEP, 15.4, -1.05, 7.7, 9.0, 4, pale);
    // the wall on the street rises over it with its own strip of tiles
    lid([STEP + 0.02, WING + 0.06, 0.28], [LEN + 0.28, WING + 0.06, 0.28], [LEN + 0.28, WING + 0.36, -1.1], [STEP + 0.02, WING + 0.36, -1.1]);
    P.wall(LEN, -1.05, STEP, -1.05, 7, WING + 0.32, 4, pale);
    P.wall(LEN, -0.02, LEN, -1.05, 7.3, WING, 4, pale, WING + 0.32);
    box(D, front, (15.4 + LEN) / 2, WING + 0.05, -1.09, LEN - 15.4, 0.3, 0.02, old);

    // --- clock tower: a square shaft, an eight-sided belfry and a small dome
    {
        const tx = 13.97, tz = -1.62, w = 2.2, dusk = rgb('#6b5e52'), m = i => new THREE.Matrix4().makeRotationY(i * Math.PI / 2).setPosition(tx, 0, tz);
        P.box(tx, 7, tz, w, 5.3, w, 4, rgb('#f0d8c4'));
        S.box(tx, 12.3, tz, w + 0.24, 0.12, w + 0.24, 4, dusk);
        // the clock on the street: a white face in a square frame
        const f = m(0), z = w / 2, y = 10.55;
        box(P, f, 0, y - 0.86, z, 1.72, 1.72, 0.1, rgb('#d3a58d'));
        box(P, f, 0, y - 0.76, z + 0.02, 1.52, 1.52, 0.1, rgb('#fbf8f0'));
        for (let i = 0; i < 12; i++) D.add(new THREE.BoxGeometry(0.035, i % 3 ? 0.12 : 0.18, 0.01).translate(0, 0.6, 0).rotateZ(i * Math.PI / 6).translate(0, y, z + 0.075), f, black);
        for (const [l, t, k] of [[0.36, -0.35, 0.05], [0.54, 2.9, 0.035]]) D.add(new THREE.BoxGeometry(k, l, 0.012).translate(0, l / 2 - 0.05, 0).rotateZ(t).translate(0, y, z + 0.08), f, black);
        // belfry: a tall round-headed opening in each of the eight sides
        const r = 0.96, half = r * Math.tan(Math.PI / 8), y0 = 12.42, y1 = 14.62, body = rgb('#f3ddca');
        for (let i = 0; i < 8; i++) {
            const g = new THREE.Matrix4().makeRotationY(i * Math.PI / 4).setPosition(tx, 0, tz);
            plate(P, g, sheet(-half, half, y0, y1, [arch(0, 0.215, y0 + 0.16, 13.95)]), r - 0.2, 0.2, body);
            const e = sheet(-0.29, 0.29, 12.42, 14.28, [arch(0, 0.215, y0 + 0.16, 13.95)]);
            plate(P, g, e, r, 0.025, rgb('#dca98f'));
        }
        D.prism(tx, 12.44, tz, 0.72, 0.72, 0.02, 8, 1, [0.1, 0.09, 0.08], Math.PI / 8);
        D.prism(tx, 13.2, tz, 0.3, 0.24, 0.12, 12, 1, [0.13, 0.15, 0.11], 0, false);
        D.prism(tx, 13.32, tz, 0.24, 0.12, 0.36, 12, 1, [0.13, 0.15, 0.11]);
        D.box(tx, 13.66, tz, 1.6, 0.08, 0.08, 1, [0.1, 0.07, 0.05]);
        S.prism(tx, 14.6, tz, 1.12, 1.26, 0.12, 8, 4, dusk, Math.PI / 8);
        S.prism(tx, 14.72, tz, 1.3, 1.22, 0.12, 8, 4, dusk, Math.PI / 8);
        C.add(new THREE.SphereGeometry(0.98, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.86, 1).translate(tx, 14.82, tz), new THREE.Matrix4(), rgb('#ded8cc'));
        C.prism(tx, 15.63, tz, 0.09, 0.05, 0.2, 8, 1, rgb('#ded8cc'));
        C.box(tx, 15.8, tz, 0.05, 0.2, 0.05, 1, rgb('#ded8cc'));
    }

    group.add(P.mesh(materials.plaster), S.mesh(materials.stone), T.mesh(materials.tiles), O.mesh(materials.openings), D.mesh(materials.dark, false), C.mesh(materials.plain));
    return group;
}
