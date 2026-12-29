// Houses round Plaça de Ramon Llull that need more than doors and windows in a wall, after photos taken in the street:
// Ca na Mulineta with its porch on the corner and the gallery of small arches under the roof, the light top floor and the
// moulding of the yellow house opposite Es Casino, and the cement and the plaster rings of Carrer de Manacor.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { opening } from './openings.js';
import { V, between, box, leaf, plate, rect, sheet, side } from './shapes.js';
import { YARDS } from './finish.js';

const SHOP = '79010847-4ee8', YELLOW = '22df5236-b81b', OLD = '55100e17-d203';
const PORCH = [0.45, 4.3], PIER = 4.3, SPRING = 2.0, ARCHED = 2.95, GREEN = '#1f3d2c', DEEP = 2.7;
const GALLERY = [1.45, 2.65, 3.85, 5.05, 6.25, 7.45, 8.65], SILL = 8.05;
const O = [0, 0];

const through = (a, b, y0, y1, rise = 0) => ({ a, b, y0, y1, rise, through: true });
const of = (world, id) => world.data.buildings.find(b => b.id === id);

// One wall as seen from the street: x from its left end, y from the street, z outwards
function wall(world, id, part, i) {
    const P = of(world, id).v[part].pts, p = P[i], q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const y = world.height((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    return { m: side(p[0], p[1], Math.atan2(p[1] - q[1], q[0] - p[0])).setPosition(p[0], y, p[1]), l, y, p, q };
}

// Before the houses are built: the openings of Ca na Mulineta
export function openCorners(world) {
    if (!of(world, SHOP)) return;
    const { y, l } = wall(world, SHOP, 1, 1), low = y - 0.5, real = (w, h) => ({ w, h }), w = wall(world, SHOP, 1, 0).l;
    const framed = (kind, s, foot, a, b) => Object.assign(opening(kind, s, y + foot, GREEN, 9, real(a, b)), { floor: y + foot });
    world.cutouts.set(`${SHOP}/1/1`, () => [
        through(0, PIER, low, y + SPRING), through(...PORCH, y + SPRING, y + ARCHED, ARCHED - SPRING),
        through(7.1, 8.35, y + 0.1, y + 2.95),
        framed('window', 9.25, 0.35, 0.72, 0.85), framed('window', 9.38, 1.55, 0.36, 0.36),
        framed('window', 2.1, 4.95, 1.05, 1.5), framed('window', 7.7, 4.95, 1.05, 1.5), through(4.4, 5.6, y + 4.2, y + 6.4),
        ...GALLERY.map(x => through(x - 0.34, x + 0.34, y + SILL, y + SILL + 1, 0.34)),
    ]);
    // the end of the side in Carrer del Sol: the other arch of the porch, and the windows that were there
    world.cutouts.set(`${SHOP}/1/0`, () => [
        through(w - 2.5, w, low, y + SPRING), through(w - 2.3, w - 0.45, y + SPRING, y + ARCHED - 0.05, 0.9),
        framed('window', 2.0, 1.1, 0.95, 1.2), framed('window', 5.2, 1.1, 0.95, 1.2), framed('window', 3.6, 4.95, 1.05, 1.5),
        ...[1.6, 3.6, 5.6, 7.6, 9.2].map(x => through(x - 0.34, x + 0.34, y + SILL, y + SILL + 1, 0.34)),
    ]);
    for (const k of [`${SHOP}/1/1`, `${SHOP}/1/0`]) world.handmade.add(k);
}

export function buildCorners(world, materials) {
    const group = new THREE.Group(), M = {};
    for (const k of ['plaster', 'stone', 'plain', 'dark', 'openings']) M[k] = new Mesher();
    if (of(world, SHOP)) shop(world, M);
    if (of(world, YELLOW)) yellow(world, M);
    if (of(world, OLD)) old(world, M);
    for (const y of YARDS) yard(world, y, M);
    for (const k in M) if (!M[k].empty) group.add(M[k].mesh(materials[k], k !== 'dark'));
    return group;
}

const at = (m, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m).toArray();
const quad = (M, m, a, b, c, d, col, k = 3) => M.quad(at(m, ...a), at(m, ...b), at(m, ...c), at(m, ...d), O, [1 / k * 3, 0], [1 / k * 3, 1], [0, 1], col);

// The sides of an opening with a round head, from z = 0 back to -d
function reveal(M, m, a, b, y0, y1, rise, d, col) {
    const c = (a + b) / 2, r = (b - a) / 2, s = y1 - rise, P = [[a, y0], [a, s]];
    for (let i = 1; i < 16; i++) P.push([c - Math.cos(i / 16 * Math.PI) * r, s + Math.sin(i / 16 * Math.PI) * rise]);
    P.push([b, s], [b, y0]);
    for (let i = 0; i + 1 < P.length; i++) quad(M, m, [...P[i], -d], [...P[i + 1], -d], [...P[i + 1], 0], [...P[i], 0], col);
}

// A high wall between two houses, with its doors
function yard(world, { a, b, top, colour, foot, doors }, { plaster, openings, dark }) {
    const y = world.height((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), { m, l } = between(a, b, y), hole = d => rect(d[0], 0.02, d[1], d[2]);
    const s = new THREE.Shape([V(0, -0.6), V(l, -0.6), ...top.slice().reverse().map(([x, h]) => V(Math.min(x, l), h))]);
    s.holes.push(...doors.map(hole));
    plate(plaster, m, s, -0.25, 0.25, rgb(colour), 3);
    let x = 0;
    for (const d of [...doors, null]) { const e = d ? d[0] - d[1] / 2 : l; plate(plaster, m, sheet(x, e, -0.6, 1.05), 0.002, 0.012, rgb(foot), 3); if (d) x = d[0] + d[1] / 2; }
    for (const [c, w, h, col] of doors) { leaf(openings, m, 'boards', c, 0.02, w, h, -0.12, rgb(col)); box(dark, m, c, 0, -0.2, w, h, 0.02, [0.03, 0.03, 0.03]); }
    world.addLine(...a, ...b);
}

function shop(world, { plaster, stone, plain, dark, openings }) {
    const E = wall(world, SHOP, 1, 1), S = wall(world, SHOP, 1, 0), m = E.m, yellow = rgb('#f1dfa6'), inner = yellow.map(v => v * 0.62), sill = rgb('#dccfb4');
    const grey = rgb('#a9a9a5'), pale = rgb('#cfc8b8'), wood = rgb('#6b3c22'), iron = [0.05, 0.05, 0.055], green = rgb(GREEN);
    const FL = 0.32, back = -DEEP, end = PIER + 0.12;
    // --- the porch: two steps, floor, ceiling, back wall with a lattice gate, and the inner side
    box(plain, m, end / 2 + 0.05, -0.5, back / 2 + 0.1, end - 0.1, 0.5 + FL, DEEP - 0.15, rgb('#b9ab95'));
    box(plain, m, 2.4, -0.5, 0.02, 3.6, 0.5 + FL / 2, 0.5, rgb('#b9ab95'));
    quad(plaster, m, [0, ARCHED + 0.1, back], [end, ARCHED + 0.1, back], [end, ARCHED + 0.1, 0], [0, ARCHED + 0.1, 0], inner.map(v => v * 0.8));
    quad(plaster, m, [0.02, FL, back], [end, FL, back], [end, ARCHED + 0.1, back], [0.02, ARCHED + 0.1, back], inner);
    quad(plaster, m, [end, FL, back], [end, FL, 0], [end, ARCHED + 0.1, 0], [end, ARCHED + 0.1, back], inner);
    dark.quad(...[[1.3, FL], [end - 0.2, FL], [end - 0.2, 2.6], [1.3, 2.6]].map(([x, y]) => at(m, x, y, back + 0.02)), O, O, O, O, [0.03, 0.032, 0.036]);
    const strip = (x0, y0, x1, y1, z, w, col) => {
        const l = Math.hypot(x1 - x0, y1 - y0);
        plain.add(new THREE.BoxGeometry(l, w, 0.02).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, z), m, col);
    };
    const bar = rgb('#8f9294');
    for (let x = 1.35; x < end - 0.4; x += 0.2) {
        strip(x, FL, x, 2.6, back + 0.08, 0.02, bar);
        for (let y = FL + 0.1; y < 2.4; y += 0.32) { strip(x, y, x + 0.2, y + 0.3, back + 0.1, 0.012, bar); strip(x, y + 0.3, x + 0.2, y, back + 0.1, 0.012, bar); }
    }
    // the backs of the two arches, their undersides, the column on the corner, the one behind it and the pier
    reveal(plaster, m, ...PORCH, SPRING, ARCHED, ARCHED - SPRING, 0.45, yellow.map(v => v * 0.85));
    reveal(plaster, S.m, S.l - 2.3, S.l - 0.45, SPRING, ARCHED - 0.05, 0.9, 0.45, yellow.map(v => v * 0.85));
    box(plaster, m, 0.24, SPRING, -0.24, 0.46, 1, 0.46, yellow);
    const column = (M, x, z) => {
        const [a, , c] = at(M, x, 0, z), y = E.y;
        const [k] = [new THREE.Euler().setFromRotationMatrix(M).y];
        box(stone, M, x, -0.6, z, 0.62, 1.0, 0.62, pale);
        stone.prism(a, y + 0.4, c, 0.25, 0.23, 1.45, 20, 3, grey.map(v => v * 1.12), k);
        box(stone, M, x, 1.85, z, 0.56, 0.08, 0.56, pale); box(stone, M, x, 1.93, z, 0.5, 0.07, 0.5, pale);
        world.addCircle(a, c, 0.3);
    };
    column(m, 0.26, -0.26);
    column(S.m, S.l - 2.55, -0.26);
    box(stone, m, PIER + 0.02, -0.6, -0.2, 0.42, 1.15, 0.5, pale);
    // the grey slabs along the foot, round the door
    for (const [a, b] of [[PIER, 6.9], [8.55, E.l]]) {
        const holes = a > 8 ? [rect(9.25, 0.35, 0.72, 0.85), rect(9.38, 1.55, 0.36, 0.36)] : [];
        plate(stone, m, sheet(a, b, -0.6, 2.15, holes), 0, 0.03, grey);
        box(stone, m, (a + b) / 2, 2.15, 0.02, b - a, 0.05, 0.07, grey);
        for (let x = a + 0.45; x < b - 0.1; x += 0.45) if (!(x > 8.8 && x < 9.65)) box(plain, m, x, 0, 0.031, 0.012, 2.14, 0.004, grey.map(v => v * 0.6));
    }
    // --- the door of the house: stone frame, two leaves with glass behind iron, a window above
    plate(stone, m, sheet(6.9, 8.55, -0.3, 3.2, [rect(7.725, 0.1, 1.25, 2.85)]), 0, 0.05, pale);
    dark.quad(...[[7.1, 0.1], [8.35, 0.1], [8.35, 2.95], [7.1, 2.95]].map(([x, y]) => at(m, x, y, -0.2)), O, O, O, O, [0.05, 0.045, 0.04]);
    box(plain, m, 7.725, -0.3, -0.05, 1.25, 0.42, 0.3, pale);
    for (const [y, h] of [[2.86, 0.09], [2.3, 0.12]]) box(plain, m, 7.725, y, -0.15, 1.25, h, 0.08, wood);
    for (const x of [7.41, 8.04]) {
        for (const e of [-1, 1]) box(plain, m, x + e * 0.255, 0.12, -0.14, 0.11, 2.75, 0.07, wood);
        box(plain, m, x, 2.2, -0.14, 0.6, 0.12, 0.07, wood);
        box(plain, m, x, 0.12, -0.13, 0.6, 0.62, 0.07, rgb('#8d8674'));
        box(plain, m, x, 0.74, -0.14, 0.6, 0.1, 0.07, wood);
        for (const d of [-0.13, 0, 0.13]) box(plain, m, x + d, 0.84, -0.14, 0.018, 1.36, 0.02, iron);
        for (const h of [1.15, 1.9]) box(plain, m, x, h, -0.14, 0.4, 0.018, 0.02, iron);
    }
    // name of the square
    box(plain, m, 5.0, 2.62, 0.01, 0.72, 0.5, 0.03, rgb('#8c8f96'));
    box(plain, m, 5.0, 2.64, 0.012, 0.68, 0.46, 0.035, rgb('#eef0ee'));
    // --- the green awning over the porch
    const cloth = rgb('#8fcaa4'), drop = [[0.1, 3.18, 0.05], [4.45, 3.18, 0.05], [4.45, 2.95, 0.6], [0.1, 2.95, 0.6]];
    quad(plain, m, drop[3], drop[2], drop[1], drop[0], cloth); quad(plain, m, ...drop, cloth.map(v => v * 0.7));
    const hem = drop.slice(2).map(p => [p[0], p[1] - 0.24, p[2]]);
    quad(plain, m, hem[1], hem[0], drop[2], drop[3], cloth); quad(plain, m, hem[0], hem[1], drop[3], drop[2], cloth.map(v => v * 0.7));
    // --- the first floor: a band, the balcony with its door and the shutters folded back
    box(plaster, m, E.l / 2, 3.98, 0.02, E.l, 0.14, 0.07, sill);
    const B = [3.3, 6.45], F = 4.2;
    box(plaster, m, 4.875, F - 0.14, 0.45, B[1] - B[0], 0.14, 0.9, sill);
    box(plaster, m, 4.875, F - 0.28, 0.36, B[1] - B[0] - 0.3, 0.14, 0.72, sill);
    const post = (x, z, r = 0.016) => box(plain, m, x, F, z, r, 1, r, green);
    for (let x = B[0] + 0.05; x < B[1]; x += 0.12) post(x, 0.85);
    for (const x of [B[0] + 0.05, B[1] - 0.05]) { for (let z = 0.1; z < 0.85; z += 0.12) post(x, z); post(x, 0.85, 0.035); }
    for (const h of [0.08, 0.98]) {
        box(plain, m, 4.875, F + h, 0.85, B[1] - B[0] - 0.08, 0.03, 0.035, green);
        for (const x of [B[0] + 0.05, B[1] - 0.05]) box(plain, m, x, F + h, 0.45, 0.035, 0.03, 0.82, green);
    }
    dark.quad(...[[4.4, F], [5.6, F], [5.6, 6.4], [4.4, 6.4]].map(([x, y]) => at(m, x, y, -0.18)), O, O, O, O, [0.16, 0.17, 0.18]);
    reveal(plaster, m, 4.4, 5.6, F, 6.4, 0.001, 0.2, yellow);
    for (const x of [4.44, 4.97, 5.03, 5.56]) box(plain, m, x, F, -0.14, 0.08, 2.2, 0.06, wood);
    for (const [y, h] of [[F, 0.55], [F + 1.3, 0.07], [F + 2.1, 0.1]]) box(plain, m, 5, y, -0.14, 1.2, h, 0.05, wood);
    for (const x of [4.08, 5.92]) leaf(openings, m, 'persiana', x, F + 0.02, 0.6, 2.18, 0.05, green);
    // --- the gallery under the roof
    for (const [w, X] of [[E, GALLERY], [S, [1.6, 3.6, 5.6, 7.6, 9.2]]]) {
        X.forEach((x, i) => {
            const glazed = w === E && i > 4;
            reveal(plaster, w.m, x - 0.34, x + 0.34, SILL, SILL + 1, 0.34, 0.3, yellow);
            box(plaster, w.m, x, SILL - 0.12, 0.01, 0.92, 0.12, 0.16, sill);
            if (glazed) {
                dark.quad(...[[-0.36, 0], [0.36, 0], [0.36, 1.02], [-0.36, 1.02]].map(([a, h]) => at(w.m, x + a, SILL + h, -0.22)), O, O, O, O, [0.09, 0.13, 0.22]);
                for (const a of [-0.31, 0.31]) box(plain, w.m, x + a, SILL, -0.2, 0.05, 0.75, 0.04, wood);
            }
        });
        const a = 0.3, b = w.l - 0.3, top = SILL + 1.35, z = -2;
        quad(plaster, w.m, [a, SILL - 0.4, z], [b, SILL - 0.4, z], [b, top, z], [a, top, z], inner);
        quad(plain, w.m, [a, top, z], [b, top, z], [b, top, 0], [a, top, 0], rgb('#5a3a26'));
        quad(plaster, w.m, [a, SILL - 0.4, 0], [b, SILL - 0.4, 0], [b, SILL - 0.4, z], [a, SILL - 0.4, z], inner);
        quad(plaster, w.m, [a, SILL - 0.4, 0], [a, SILL - 0.4, z], [a, top, z], [a, top, 0], inner);
        quad(plaster, w.m, [b, SILL - 0.4, z], [b, SILL - 0.4, 0], [b, top, 0], [b, top, z], inner);
    }
}

// The yellow house between the square and Carrer de Manacor: a moulding, and above it the light top floor cut into blocks
function yellow(world, { plaster, stone, plain }) {
    const light = rgb('#ddd8cc'), mould = rgb('#b9a78c'), line = light.map(v => v * 0.72);
    for (const [i, middle] of [[4, [1.4, 2.75, 4.1]], [3, [1.55, 3.14]]]) {
        const { m, l } = wall(world, YELLOW, 2, i), top = 9.25;
        for (const [y, h, d] of [[7.62, 0.1, 0.12], [7.72, 0.1, 0.22], [7.82, 0.14, 0.32]]) box(stone, m, l / 2, y, d / 2, l + 2 * d, h, d, mould);
        plate(plaster, m, sheet(0, l, 7.96, top, middle.map(x => rect(x, 8.2, 0.68, 0.9))), 0.005, 0.12, light);
        for (const y of [8.35, 8.72, 9.06]) for (const [a, b] of [[0, middle[0] - 0.34], ...middle.map((x, k) => [x + 0.34, (middle[k + 1] ?? l + 0.34) - 0.34])])
            box(plain, m, (a + b) / 2, y, 0.126, b - a, 0.015, 0.004, line);
        if (i === 4) for (const [x, w, y0, h] of [[1.9, 1.1, 0, 2.81], [3.87, 1, 0, 2.76], [1.88, 1, 4.15, 2.15], [3.82, 1, 4.15, 2.1]])       // whitewash round the doors
            for (const [a, b, c, d] of [[-w / 2 - 0.24, -w / 2, y0 || 1.05, y0 + h + 0.24], [w / 2, w / 2 + 0.24, y0 || 1.05, y0 + h + 0.24], [-w / 2, w / 2, y0 + h, y0 + h + 0.24]])
                plate(plaster, m, sheet(x + a, x + b, c, d), 0.002, 0.03, rgb('#f0eee8'));
    }
}

// Carrer de Manacor: dark cement as high as a man on the taller house, and two rings of plaster under its roof
function old(world, { plaster }) {
    const { m, l } = wall(world, OLD, 2, 1), cement = rgb('#81796b');
    plate(plaster, m, sheet(0, l, -0.5, 2.2, [rect(7.7, 1.9, 1.16, 0.3), rect(8.85, 1.2, 0.75, 0.85)]), 0.002, 0.02, cement);
    for (const x of [4.6, 8.35]) plaster.add(new THREE.RingGeometry(0.2, 0.32, 24).scale(1, 1.15, 1).translate(x, 7.15, 0.015), m, rgb('#cdbb9d'));
}
