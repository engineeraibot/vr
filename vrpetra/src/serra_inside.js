// Two houses of Fra Juníper Serra in Carrer des Barracar Alt that one can walk through, each with its upper floor.
//
// The house where he lived as a child (number 6), after published photographs of its rooms and the description by the
// town: an entrance hall with a pebbled way for the animals that goes under an arch to the yard, a kitchen, a small bedroom
// and a stable at the back; up the stairs the main bedroom with its alcove and the store room.
// The museum (1959): two low arches in the garden, the hall with the big stairs, the room of the showcases, the room with
// the models of the missions, and the meeting room upstairs.
// Outer walls and roofs are surveyed. No plan of the inside was at hand, so the sizes of the rooms are estimated from the
// photographs. The pictures on the walls are drawn here and only stand for the real ones.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { Interior, arched, ground, GOLD, CLOTH } from './inside.js';
import { place } from './landmarks.js';

const HOME = 'ee462566-dc14', MUSEUM = '37e4bec4-ece8', white = [1, 1, 1];
const LIME = rgb('#f1ebe0'), EARTH = rgb('#b59b78'), OLDWOOD = rgb('#4a2f1f'), DARKWOOD = rgb('#33201a'), RUSH = rgb('#b08d56'), IRON = [0.03, 0.028, 0.026], CLAY = rgb('#c39a6b'), BRICK = rgb('#7c3d2a');

// Frame of each house: x along the front from its left end, z out to the front, y = 0 on the floor
const home = world => { const { g, at } = place(world, [-114.78, 352.71], [-117.98, 344.54], 5.6); g.position.y += 0.1; return { g, at }; };
const museum = world => { const { g, at } = place(world, [-137.64, 337.11], [-138.42, 327.78], 6.6); g.position.y += 0.08; return { g, at }; };

// Openings in the outer walls. Called before the houses are built.
export function openHouses(world) {
    const hole = (a, b, y0, y1, rise = 0) => ({ a, b, y0, y1, rise, through: true }), of = id => world.data.buildings.find(b => b.id === id);
    if (of(HOME)) {
        const y = home(world).g.position.y, p = of(HOME).v[0].pts;
        world.cutouts.set(`${HOME}/0/3`, F => [hole(4.94, 6.26, y - 0.04, y + 1.98, 0.66), hole(5.3, 5.9, y + 2.97, y + 3.73), hole(2.2, 2.55, y + 3.8, y + 4.25), hole(0.8, 2.0, F.ground(1.4) + 0.03, F.ground(1.4) + 2.0)]);
        world.cutouts.set(`${HOME}/0/5`, () => [hole(3.56, 4.66, y - 0.02, y + 2.15), hole(7.2, 7.7, y + 1.3, y + 1.9)]);
        world.openLine(p[3], p[4], 4.94, 6.26);
        world.openLine(p[5], p[0], 3.56, 4.66);
    }
    if (of(MUSEUM)) {
        const y = museum(world).g.position.y, p = of(MUSEUM).v[3].pts, cut = (k, top) => world.cutouts.set(`${MUSEUM}/${k}`, (F, low) => [hole(0, F.l, low, y + top)]);
        world.cutouts.set(`${MUSEUM}/3/5`, () => [...ARCHES.map(x => hole(x - 1.8, x + 1.8, y - 0.05, y + 3.0, 0.95)), ...WINDOWS.map(x => hole(x - 0.55, x + 0.55, y + 4.25, y + 5.75))]);
        for (const i of [0, 1, 2, 3]) cut(`3/${i}`, 6.4);         // walls between parts of the building with different roofs
        cut('5/0', 6.2); cut('5/4', 6.2); cut('2/1', 3.2); cut('2/2', 6.2);
        world.openLine(p[5], p[6], 0.75, 8.45);
    }
}

export function buildSerraInside(world, outside) {
    const has = id => world.data.buildings.some(b => b.id === id);
    return [has(HOME) && birthplace(world, outside), has(MUSEUM) && collection(world, outside)].filter(Boolean);
}

// Darkness behind the open doors while the rooms are too far away to be drawn
function shade(G, outside, doors) {
    const M = new Mesher();
    for (const [x, w, h] of doors) M.add(new THREE.PlaneGeometry(w, h).translate(x, h / 2 - 0.05, -0.12), G.matrixWorld, [0.05, 0.043, 0.036]);
    return M.mesh(outside.plain);
}

// ------------------------------------------------------------ pieces for both
// Wall from (x0, z0) to (x1, z1), seen from both sides; `top` is a height or [at the start, at the end]
export function wall(R, x0, z0, x1, z1, top, { holes = [], d = 0.18, col = LIME, foot = -0.05, m = 'plaster' } = {}) {
    const l = Math.hypot(x1 - x0, z1 - z0), [a, b] = Array.isArray(top) ? top : [top, top];
    R.frame(x0, 0, z0, Math.atan2(z0 - z1, x1 - x0)).plate(m, [[0, foot], [l, foot], [l, b], [0, a]], -d / 2, col, { d, holes });
    return R;
}
export const gap = (x, w, h, y = -0.045) => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, h], [x - w / 2, h]];

// A bar from p to q
export function bar(R, m, p, q, r, col, n = 6) {
    const a = new THREE.Vector3(...p), v = new THREE.Vector3(...q).sub(a), l = v.length();
    R.add(m, new THREE.CylinderGeometry(r, r, l, n).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate(...p), col);
}

// Chair with a rush seat, as they stand all through the house
function chair(R, x, z, turn, y = 0, wood = OLDWOOD) {
    R.frame(x, y, z, turn);
    for (const s of [-1, 1]) { R.box('plain', s * 0.2, 0, -0.18, 0.045, 1.0, 0.045, wood); R.box('plain', s * 0.21, 0, 0.18, 0.045, 0.46, 0.045, wood); R.box('plain', s * 0.205, 0.16, 0, 0.03, 0.035, 0.36, wood); }
    R.box('plain', 0, 0.42, 0, 0.44, 0.05, 0.42, RUSH);
    for (const k of [0.6, 0.93]) R.box('plain', 0, k, -0.18, 0.4, 0.06, 0.03, wood);
    for (let i = -1; i <= 1; i++) R.box('plain', i * 0.1, 0.64, -0.18, 0.03, 0.3, 0.02, wood);
    R.box('plain', 0, 0.2, 0.18, 0.4, 0.035, 0.03, wood);
}

function table(R, x, z, w, d, h, turn, wood = OLDWOOD, y = 0) {
    R.frame(x, y, z, turn).box('plain', 0, h - 0.05, 0, w, 0.05, d, wood);
    R.box('plain', 0, h - 0.17, 0, w - 0.1, 0.12, d - 0.1, wood);
    for (const s of [-1, 1]) for (const e of [-1, 1]) R.box('plain', s * (w / 2 - 0.07), 0, e * (d / 2 - 0.07), 0.055, h - 0.1, 0.055, wood);
    R.box('plain', 0, 0.16, 0, w - 0.14, 0.04, 0.05, wood);
}

const jar = (R, x, y, z, h, col = CLAY) => { R.ball(x, y + h * 0.42, z, h * 0.3, col, 1, 1.35, 1); R.rod('plain', x, y + h * 0.7, z, h * 0.16, h * 0.1, h * 0.3, col, 8); };

// Bed with four turned posts, its head at -z
function bed(R, x, z, turn, y, { w = 1.25, l = 1.95, posts = 1.9, canopy = false }) {
    R.frame(x, y, z, turn);
    const wood = rgb('#4b211a');
    for (const s of [-1, 1]) for (const e of [-1, 1]) { const h = e < 0 || canopy ? posts : posts * 0.8; R.rod('plain', s * w / 2, 0, e * l / 2, 0.045, 0.03, h, wood, 7); if (!canopy) for (const k of [0, 0.12]) R.ball(s * w / 2, h - 0.1 + k, e * l / 2, 0.055, wood); }
    R.box('plain', 0, 0.3, 0, w, 0.12, l, wood); R.box('plain', 0, 0.42, 0, w - 0.05, 0.22, l - 0.06, CLOTH);
    R.pic('quilt', 0, 0.66, l / 2 - 0.02, w + 0.06, l - 0.45, white, { tilt: -Math.PI / 2 });
    for (const s of [-1, 1]) R.box('plain', s * (w / 2 + 0.015), 0.38, 0.2, 0.02, 0.27, l - 0.5, rgb('#e6dfd2'));
    R.box('plain', 0, 0.38, l / 2 + 0.01, w, 0.27, 0.02, rgb('#e6dfd2'));
    R.ball(0, 0.72, -l / 2 + 0.24, 0.2, CLOTH, 1.7, 0.5, 0.9);
    R.box('plain', 0, 0.3, -l / 2, w, 0.75, 0.05, wood);
    R.plate('plain', [[-0.42, 1.05], [0.42, 1.05], [0.3, 1.25], [0.4, 1.45], [0.2, 1.62], [0, 1.72], [-0.2, 1.62], [-0.4, 1.45], [-0.3, 1.25]], -l / 2 - 0.02, DARKWOOD, { d: 0.05 });
    R.box('plain', 0, 1.2, -l / 2 + 0.04, 0.24, 0.26, 0.02, [0.03, 0.02, 0.018]);
    if (!canopy) return;
    R.box('plain', 0, posts, 0, w + 0.06, 0.025, l + 0.06, CLOTH);
    for (const s of [-1, 1]) { R.box('plain', s * (w / 2 + 0.03), posts - 0.24, 0, 0.015, 0.25, l, CLOTH); R.box('plain', 0, posts - 0.24, s * (l / 2 + 0.03), w, 0.25, 0.015, CLOTH); }
}

// Window with small panes and light behind it, on a wall at z = 0
function pane(R, x, y, w, h, wood = rgb('#8a4a22'), nx = 2, ny = 3) {
    R.box('glowplain', x, y, 0.01, w, h, 0.01, [0.86, 0.9, 0.92]);
    for (const s of [-1, 1]) { R.box('plain', x + s * w / 2, y - 0.05, 0.04, 0.09, h + 0.1, 0.09, wood); R.box('plain', x, s < 0 ? y - 0.06 : y + h - 0.03, 0.04, w + 0.1, 0.09, 0.09, wood); }
    for (let i = 1; i < nx * 2; i++) R.box('plain', x - w / 2 + i * w / nx / 2, y, 0.035, i % 2 ? 0.02 : 0.07, h, 0.03, wood);
    for (let j = 1; j < ny; j++) R.box('plain', x, y + j * h / ny, 0.035, w, 0.025, 0.03, wood);
}

// ------------------------------------------------------------ Carrer des Barracar Alt 6
function birthplace(world, outside) {
    const R = new Interior(outside, 0.25), { g: G } = home(world), g = ground(world, G), at = (...p) => G.localToWorld(new THREE.Vector3(...p));
    G.updateMatrixWorld();
    const U = 2.9, WEST = -9.05, MID = -4.55, north = z => 8.42 - 0.306 * z, south = z => (z > -4.6 ? 0.17 : 2.72 + (-z - 4.6) * 0.153);
    const roof = z => (z > -5.7 ? 4.62 - 0.228 * z : 5.92 - 0.38 * (-z - 5.7)), way = z => (z > MID ? 5.6 + 0.7 * z / MID : 6.3 + 1.25 * (z - MID) / (WEST - MID));
    const beamCol = rgb('#c28d3a'), rough = rgb('#e6ded0'), STEPS = 11, STEP = 0.28, HIGH = U / STEPS, FOOT = 3.9, TOP = FOOT - STEPS * STEP;

    // --- floors: trodden earth, the pebbled way from the street to the yard
    R.frame().patch('plaster', (u, v) => { const z = v * WEST; return [south(z) + (north(z) - south(z)) * u, 0, z]; }, 4, 14, EARTH, [6, 2, -4]);
    R.patch('cobble', (u, v) => { const z = -0.02 + v * (WEST - 0.35); return [way(z) + (u - 0.5) * 1.7, 0.012, z]; }, 1, 12, white, [6, 2, -4], 2);
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const z = -0.1 + (i + 0.5) * (WEST + 0.1) / 12, l = -WEST / 12; R.box('plain', way(z) + s * 0.86, 0, z, 0.08, 0.018, l, rgb('#a58b63'), Math.atan((way(z - 0.1) - way(z + 0.1)) / 0.2) * -1); }

    // --- outer walls, whitewashed
    const front = [gap(5.6, 0.6, U + 0.83, U + 0.07), gap(2.375, 0.35, U + 1.35, U + 0.9), arched(5.6, 0.66, -0.045, 1.32, 0.66, 8)];
    R.frame(0, 0, -0.55).plate('plaster', [[0.15, -0.05], [north(-0.5), -0.05], [north(-0.5), roof(-0.5)], [0.15, roof(-0.5)]], 0, LIME, { d: 0.53, holes: front });
    R.frame(0, 0, -0.56, Math.PI).plate('plaster', [[-north(-0.5), -0.05], [-0.15, -0.05], [-0.15, roof(-0.5)], [-north(-0.5), roof(-0.5)]], 0, LIME, { holes: front.map(h => h.map(p => (p.isVector2 ? [-p.x, p.y] : [-p[0], p[1]]))) });
    for (const [from, to] of [[[north(-0.5), -0.5], [north(MID), MID]], [[north(MID), MID], [north(WEST), WEST]]]) wall(R, ...from, ...to, [roof(from[1]), roof(to[1])], { d: 0.06 });
    wall(R, 0.17, MID, 0.17, -0.5, [roof(MID), roof(-0.5)], { d: 0.06 });
    wall(R, south(WEST), WEST, south(MID - 0.1), MID - 0.1, [roof(WEST), roof(MID)], { d: 0.06 });
    wall(R, south(WEST), WEST, north(WEST), WEST, roof(WEST), { d: 0.5, holes: [gap(7.55 - south(WEST), 1.0, 2.1), gap(4.2 - south(WEST) + 0.01, 0.5, 1.9, 1.3)] });

    // --- the wall with the arch between the two halves of the house
    const arch = arched(6.3 - 0.17, 0.8, -0.045, 1.62, 0.72, 10);
    wall(R, 0.17, MID, north(MID), MID, roof(MID), { d: 0.52, holes: [arch] });
    for (const s of [-1, 1]) { R.box('stone', 6.13 + s * 0.84, 1.42, 0, 0.36, 0.2, 0.62, LIME); R.box('stone', 6.13 + s * 0.88, 0, 0, 0.3, 0.42, 0.62, rgb('#d9cfba')); }

    // --- ceiling of the entrance: beams from the street to the arch, laths and plaster between them
    const room = [3.3, north(-0.5), -0.55, MID + 0.26];
    R.frame().patch('plaster', (u, v) => { const z = room[2] + (room[3] - room[2]) * v; return [room[0] + (north(z) - room[0]) * u, U - 0.14, z]; }, 4, 3, LIME, [6, 0, -2]);
    for (let x = 3.62; x < 9.6; x += 0.62) { const near = x > north(-0.5) - 0.05 ? -(x - 8.42) / 0.306 : -0.55; if (near > -3.9) R.box('plain', x, U - 0.32, (near + room[3]) / 2, 0.13, 0.18, near - room[3], beamCol); }
    for (let i = 0; i < 6; i++) { const z = -0.9 - i * 0.62; R.box('plain', (3.3 + north(z)) / 2, U - 0.18, z, north(z) - 3.3, 0.035, 0.06, beamCol); }

    // --- stairs along the back wall, whitewashed steps; the store for the cart behind the partition is closed
    wall(R, 3.28, -0.55, 3.28, -3.3, U - 0.1, { d: 0.16, holes: [gap(1.2, 0.9, 1.95)] });
    R.frame(3.36, 0, -1.75, Math.PI / 2).pic('plank', 0, 0, 0.0, 0.92, 1.96, OLDWOOD); R.box('plain', 0.32, 0.95, 0.02, 0.05, 0.14, 0.03, IRON);
    for (let i = 0; i < STEPS; i++) R.frame().box('plaster', FOOT - (i + 0.5) * STEP, 0, -3.8, STEP, (i + 1) * HIGH, 0.96, LIME);
    wall(R, 3.2, -3.3, TOP - 0.6, -3.3, U + 0.02, { d: 0.12 });
    R.frame().rod('plain', 3.72, 0, -3.36, 0.05, 0.045, U - 0.2, DARKWOOD, 7); bar(R, 'plain', [3.95, 0.95, -3.36], [3.2, 1.65, -3.36], 0.03, DARKWOOD);
    // upstairs: floor in two parts round the well, and a rail
    const planks = (x0, x1, z0, z1) => R.frame().box('plaster', (x0 + x1) / 2, U - 0.12, (z0 + z1) / 2, x1 - x0, 0.12, z1 - z0, rgb('#c2ac8a'));
    planks(0.17, 2.9, -3.3, -0.55); planks(0.17, TOP, -4.29, -3.3);
    R.patch('plaster', (u, v) => { const z = -0.55 + (MID + 0.26 + 0.55) * v; return [2.9 + (north(z) - 2.9) * u, U, z]; }, 5, 3, rgb('#c2ac8a'), [6, 9, -2]);
    R.box('plaster', 2.9, U - 0.14, -3.8, 0.06, 0.14, 0.98, LIME);
    for (const [a, b] of [[[TOP, -3.33], [2.9, -3.33]], [[2.9, -3.33], [2.9, -4.28]]]) {
        bar(R, 'plain', [a[0], U + 0.92, a[1]], [b[0], U + 0.92, b[1]], 0.03, DARKWOOD);
        const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.19);
        for (let i = 0; i <= n; i++) R.box('plain', a[0] + (b[0] - a[0]) * i / n, U, a[1] + (b[1] - a[1]) * i / n, 0.04, 0.92, 0.04, DARKWOOD);
    }

    // --- entrance: chairs, the table with the visitors' book, a long bench, lamp and pictures
    for (const x of [4.35, 5.05]) chair(R, x, MID + 0.52, 0);
    chair(R, 7.55, MID + 0.52, 0); chair(R, north(-1.0) - 0.4, -0.95, -Math.PI / 2 - 0.3);
    table(R, 8.55, MID + 0.6, 1.15, 0.55, 0.78, 0);
    R.box('plain', -0.3, 0.78, 0, 0.3, 0.1, 0.22, rgb('#b5922f')); R.framed('friar', 0.2, 0.86, -0.14, 0.3, 0.36, OLDWOOD, 0.04); R.candle(0.45, 0.78, 0.1, 0.3); jar(R, -0.42, 0.78, -0.12, 0.2); for (let i = 0; i < 7; i++) R.ball(-0.42 + Math.cos(i * 2) * 0.09, 1.02 + (i % 3) * 0.05, -0.12 + Math.sin(i * 2) * 0.09, 0.06, rgb('#4f6b33'));
    R.frame(0, 0, MID + 0.265);
    R.framed('p6', 4.55, 1.62, 0, 0.24, 0.3, OLDWOOD, 0.06); R.box('plain', 4.72, 1.08, 0.01, 0.2, 0.4, 0.02, [0.04, 0.045, 0.05]);
    bar(R, 'plain', [7.3, 2.1, 0.05], [7.3, 1.55, 0.05], 0.012, IRON); R.add('plain', new THREE.TorusGeometry(0.09, 0.012, 4, 12).translate(7.3, 1.42, 0.05), IRON); R.box('plain', 7.3, 1.28, 0.05, 0.12, 0.05, 0.08, IRON);
    R.plate('plain', [[7.95, 1.75], [8.05, 1.62], [8.15, 1.75], [8.16, 1.93], [7.94, 1.93]], 0.01, BRICK, { d: 0.03 }); R.box('plain', 8.65, 1.5, 0.02, 0.62, 0.32, 0.03, [0.05, 0.045, 0.045]); R.framed('papers', 9.35, 1.45, 0, 0.26, 0.4, CLOTH, 0.02);
    {
        const turn = Math.atan2(-0.306, 1) - Math.PI / 2, z = -2.35;       // along the slanted side wall
        R.frame(north(z) - 0.06, 0, z, turn);
        R.box('plain', 0, 0.42, 0.24, 2.5, 0.05, 0.4, OLDWOOD); for (const y of [0.62, 0.92]) R.box('plain', 0, y, 0.06, 2.5, 0.12, 0.035, OLDWOOD);
        for (const x of [-1.2, 0, 1.2]) { R.box('plain', x, 0, 0.4, 0.06, 0.66, 0.06, OLDWOOD); R.box('plain', x, 0, 0.06, 0.06, 1.06, 0.06, OLDWOOD); R.box('plain', x, 0.62, 0.24, 0.05, 0.05, 0.4, OLDWOOD); }
        R.box('plain', -0.2, 1.5, 0.02, 0.85, 0.62, 0.03, rgb('#b79f74')); for (let i = 0; i < 6; i++) R.box('plain', -0.2, 1.57 + i * 0.085, 0.037, 0.62 - (i % 2) * 0.12, 0.022, 0.004, rgb('#7d6843'));
        R.framed('p0', 0.75, 1.5, 0, 0.3, 0.4, CLOTH, 0.05);
    }
    // both leaves of the front door stand open against the wall
    for (const s of [-1, 1]) R.frame(5.6 + s * 0.68, 0, -0.58, s > 0 ? -2.75 + Math.PI : 2.75).pic('plank', s * 0.33, 0.02, 0.01, 0.64, 1.94, DARKWOOD);
    for (const s of [-1, 1]) R.frame(5.6 + s * 0.68, 0, -0.6, s > 0 ? -2.75 + Math.PI : 2.75).box('plain', s * 0.33, 0.02, -0.02, 0.64, 1.94, 0.04, DARKWOOD);

    // --- behind the arch: passage, kitchen and small bedroom to the left, stable to the right, open to the roof
    const A = [5.25, MID - 0.26], B = [6.65, WEST + 0.25], C = [7.3, MID - 0.26], D = [8.45, WEST + 0.25], K = -6.95, kx = A[0] + (B[0] - A[0]) * (K - A[1]) / (B[1] - A[1]);
    const tops = [roof(MID - 0.26) - 0.1, roof(WEST) - 0.1];
    wall(R, ...A, ...B, tops, { d: 0.2, holes: [gap(1.05, 0.9, 1.95), gap(3.35, 0.85, 1.95)] });
    wall(R, ...C, ...D, tops, { d: 0.2, holes: [gap(2.3, 1.0, 1.95)] });
    wall(R, south(K), K, kx, K, roof(K), { d: 0.16 });
    // the roof from below: round beams and reeds
    const reeds = (z0, z1, x0, x1, lift = 0) => R.frame().patch('reed', (u, v) => { const z = z0 + (z1 - z0) * v; return [x0(z) + (x1(z) - x0(z)) * u, roof(z) + lift, z]; }, 5, 4, white, [6, 0, (z0 + z1) / 2], 1.6);
    reeds(-0.5, MID, south, north); reeds(MID, -5.7, z => south(z), north); reeds(-5.7, WEST, south, north);
    for (let x = 0.5; x < 9.6; x += 0.68) { const near = x > 8.5 ? -(x - 8.42) / 0.306 : -0.55; if (near > -3.8) bar(R, 'plain', [x, roof(near) - 0.09, near], [x, roof(MID + 0.26) - 0.09, MID + 0.26], 0.075, rgb('#5b3a26'), 7); }
    for (let x = 3.1; x < 11; x += 0.68) { const z0 = x > north(MID) ? -(x - 8.42) / 0.306 : MID - 0.26; if (z0 > WEST + 0.4) { if (z0 > -5.7) bar(R, 'plain', [x, roof(z0) - 0.09, z0], [x, roof(-5.7) - 0.09, -5.7], 0.075, rgb('#5b3a26'), 7); const s = Math.min(z0, -5.7); bar(R, 'plain', [x, roof(s) - 0.09, s], [x, roof(WEST) - 0.09, WEST], 0.075, rgb('#5b3a26'), 7); } }

    // passage: kneading trough on its trestle, sieve, lamp
    const along = Math.atan2(D[0] - C[0], C[1] - D[1]);
    const lane = (s, off) => { const t = s / Math.hypot(D[0] - C[0], D[1] - C[1]); return [C[0] + (D[0] - C[0]) * t - Math.cos(along) * off, C[1] + (D[1] - C[1]) * t - Math.sin(along) * off]; };
    { const [x, z] = lane(3.5, 0.38); R.frame(x, 0, z, -Math.PI / 2 - along); R.box('plain', 0, 0.62, 0, 1.1, 0.2, 0.42, BRICK); R.box('plain', 0, 0.82, 0, 1.25, 0.04, 0.48, OLDWOOD); for (const s of [-1, 1]) for (const e of [-1, 1]) bar(R, 'plain', [s * 0.42, 0.62, e * 0.1], [s * 0.5, 0, e * 0.2], 0.03, OLDWOOD); R.rod('plain', 0.1, 0.86, 0, 0.14, 0.15, 0.17, rgb('#c9b58c'), 12); R.ball(0.42, 0.94, 0, 0.09, BRICK); R.ball(0.42, 1.06, 0, 0.055, BRICK); R.ball(-0.4, 0.92, 0, 0.07, CLAY); }
    { const [x, z] = lane(1.2, 0.12); R.frame(x, 0, z, -Math.PI / 2 - along); R.add('plain', new THREE.TorusGeometry(0.2, 0.03, 5, 18).translate(0, 1.7, 0.03), OLDWOOD); R.ball(0, 1.7, 0.02, 0.18, RUSH, 1, 1, 0.1); }
    { const [x, z] = lane(2.9, 0.12); R.frame(x, 0, z, -Math.PI / 2 - along); R.box('plain', 0, 1.6, 0.06, 0.11, 0.2, 0.1, IRON); R.box('glowplain', 0, 1.63, 0.115, 0.07, 0.12, 0.004, [1, 0.8, 0.45]); }
    // the door to the yard, folded back
    R.frame(6.98, 0, WEST + 0.3, Math.PI / 2 + 0.24).box('plain', 0.42, 0.02, 0, 0.84, 2.05, 0.05, DARKWOOD);

    // kitchen: open hearth under a hood in the corner, cauldron, table, plates on a beam, peppers
    {
        const x0 = south(-5.2), z0 = MID - 0.26;
        // the hood: a quarter of a cone in the corner, narrower towards the roof
        const hood = (a, r, y) => [x0 + 0.03 + Math.sin(a) * r, y, z0 - 0.02 - Math.cos(a) * r];
        for (const from of [[7, 1, -9], [x0, 1, z0]]) {
            R.patch('plaster', (u, v) => hood(v * Math.PI / 2, 1.25 - u * 0.75, 1.75 + u * 2.4), 6, 8, rough, from);
            R.patch('plaster', (u, v) => hood(v * Math.PI / 2, 1.25, 1.62 + u * 0.14), 1, 8, rough, from);
        }
        R.frame(x0 + 0.03, 0, z0 - 0.02);
        R.box('plaster', 0.55, 0, -0.55, 1.05, 0.12, 1.05, rgb('#8f8272')); R.ball(0.5, 0.42, -0.5, 0.24, IRON, 1, 0.85, 1); R.rod('plain', 0.5, 0.5, -0.5, 0.21, 0.25, 0.1, IRON, 12); for (let i = 0; i < 3; i++) R.rod('plain', 0.5 + Math.cos(i * 2.1) * 0.17, 0.12, -0.5 + Math.sin(i * 2.1) * 0.17, 0.015, 0.02, 0.2, IRON, 4);
        bar(R, 'plain', [0.5, 0.65, -0.5], [0.5, 2.2, -0.5], 0.01, IRON, 4); for (let i = 0; i < 5; i++) R.ball(0.35 + i * 0.07, 0.15, -0.35 - (i % 2) * 0.2, 0.05, [0.06, 0.04, 0.03]);
        table(R, 4.75, K + 0.55, 0.95, 0.6, 0.72, 0, rgb('#7d5a3c')); jar(R, 0.05, 0.72, 0, 0.32, BRICK); R.rod('plain', -0.28, 0.72, 0.05, 0.09, 0.12, 0.05, rgb('#c08a4c'), 10); R.rod('plain', 0.33, 0.72, 0.05, 0.06, 0.08, 0.13, rgb('#8f6f4a'), 9); bar(R, 'plain', [0.33, 0.8, 0.05], [0.42, 1.0, 0.05], 0.012, RUSH);
        chair(R, 3.6, K + 0.45, 0.4);
        R.frame(0, 0, K + 0.085); R.box('plain', 4.4, 1.98, 0.12, 2.5, 0.12, 0.2, rgb('#b3823f'));
        for (let i = 0; i < 5; i++) R.add('plain', new THREE.CylinderGeometry(0.15, 0.1, 0.03, 14).rotateX(1.35).translate(3.6 + i * 0.4, 2.26, 0.1), i % 2 ? rgb('#d9cba6') : rgb('#a7ad82'));
        for (let i = 0; i < 3; i++) { bar(R, 'plain', [3.75 + i * 0.27, 1.98, 0.06], [3.75 + i * 0.27, 1.72, 0.06], 0.009, IRON, 4); R.add('plain', new THREE.CylinderGeometry(0.1 - i * 0.015, 0.09 - i * 0.015, 0.05, 12).rotateX(Math.PI / 2).translate(3.75 + i * 0.27, 1.62, 0.06), IRON); }
        for (let i = 0; i < 26; i++) R.ball(5.35 + Math.sin(i * 2.4) * 0.05, 1.9 - i * 0.035, 0.07 + Math.cos(i * 2.4) * 0.03, 0.032, rgb('#8f2318'), 0.7, 1.5, 0.7);
        R.frame(south(-6.2) + 0.05, 0, -6.35, Math.PI / 2); R.box('plaster', 0, 0, 0.2, 0.7, 0.8, 0.42, LIME); R.box('plain', 0, 0.8, 0.2, 0.74, 0.04, 0.46, CLAY); jar(R, -0.15, 0.84, 0.2, 0.5); R.add('plain', new THREE.CylinderGeometry(0.17, 0.11, 0.05, 14).rotateX(1.4).translate(0.05, 1.75, 0.05), CLAY);
    }
    // small bedroom
    bed(R, 4.28, -8.05, Math.PI / 2, 0, { w: 1.05, l: 1.8, posts: 1.6 });
    chair(R, 5.7, K - 0.4, 0); R.frame(0, 0, K - 0.085, Math.PI); R.framed('p6', -4.6, 1.45, 0, 0.26, 0.34, DARKWOOD, 0.05);
    R.frame(south(-7.6) + 0.04, 0, -7.35, Math.PI / 2); R.box('plain', 0, 1.7, 0.03, 0.03, 0.12, 0.05, IRON); R.ball(0, 1.6, 0.06, 0.05, IRON, 1.4, 0.5, 1);
    // stable: manger, the loft for the straw on beams, a ladder, a low fence
    {
        const e = z => north(z) - 0.05;
        for (let i = 0; i < 6; i++) { const z = MID - 0.55 - i * 0.42; bar(R, 'plain', [7.45 + i * 0.1, 2.3, z], [e(z), 2.3, z], 0.055, OLDWOOD, 6); }
        R.frame().patch('reed', (u, v) => { const z = MID - 0.3 - v * 2.3; return [7.45 + v * 0.55 + (e(z) - 7.45 - v * 0.55) * u, 2.36, z]; }, 3, 3, white, [9, 0, -6], 1.6);
        R.patch('reed', (u, v) => { const z = MID - 0.3 - v * 2.3; return [7.5 + v * 0.55 + (e(z) - 7.5 - v * 0.55) * u, 2.4 + Math.sin(u * 3.1) * Math.sin(v * 3.1) * 0.55 + 0.05, z]; }, 7, 6, rgb('#f2d58c'), [9, 9, -6], 1.0);
        R.box('plaster', 9.35, 0, MID - 0.6, 1.6, 0.75, 0.5, LIME); R.box('plain', 9.35, 0.76, MID - 0.6, 1.36, 0.02, 0.3, rgb('#c9a95c'));
        for (const x of [9.0, 9.42]) bar(R, 'plain', [x, 0, -7.9], [x, 2.75, -6.95], 0.03, OLDWOOD); for (let i = 1; i < 9; i++) bar(R, 'plain', [9.0, i * 0.3, -7.9 + i * 0.104], [9.42, i * 0.3, -7.9 + i * 0.104], 0.018, OLDWOOD, 5);
        R.frame(10.2, 0, -8.55, 0.05); for (let i = 0; i < 9; i++) R.box('plain', -0.72 + i * 0.18, 0.1, 0, 0.06, 0.8, 0.03, OLDWOOD); for (const y of [0.2, 0.75]) R.box('plain', 0, y, 0.03, 1.55, 0.08, 0.04, OLDWOOD);
        R.frame(e(-6.8) - 0.02, 0, -6.8, -Math.PI / 2 - 0.3); for (const [x, y] of [[-0.5, 1.5], [0.1, 1.62], [0.65, 1.5]]) { R.box('plain', x, y + 0.2, 0.04, 0.03, 0.1, 0.08, IRON); R.add('plain', new THREE.TorusGeometry(0.14, 0.035, 5, 12, 4.4).rotateZ(-0.7).translate(x, y, 0.05), x > 0.4 ? RUSH : OLDWOOD); }
    }

    // --- upstairs: the bedroom with its alcove
    const Y = U, W = 2.92, high = z => roof(z) - 0.02;
    {
        // the alcove opens under an arch of small curves; seen from the room, which lies to the south
        const lobes = [[-0.68, -0.045], [-0.68, 1.35], [-0.58, 1.38], [-0.56, 1.5], [-0.42, 1.55], [-0.36, 1.7], [-0.2, 1.74], [0, 1.8], [0.2, 1.74], [0.36, 1.7], [0.42, 1.55], [0.56, 1.5], [0.58, 1.38], [0.68, 1.35], [0.68, -0.045]];
        const l = 2.0, mid = 1.02, shape = lobes.map(([x, y]) => [x + mid, Y + y]);
        wall(R, W, -0.55, W, -0.55 - l, [high(-0.55), high(-0.55 - l)], { d: 0.16, foot: Y - 0.05, holes: [shape] });
        wall(R, W, -0.55 - l, 4.5, -0.55 - l, high(-0.55 - l), { d: 0.12, foot: Y });
        wall(R, 4.5, -0.55, 4.5, -0.55 - l - 0.06, [high(-0.55), high(-2.6)], { d: 0.14, foot: Y });
        wall(R, 4.5, -3.55, 4.5, MID + 0.2, [high(-3.55), high(MID + 0.2)], { d: 0.14, foot: Y }); wall(R, 4.5, -2.6, 4.5, -3.6, [high(-2.6), high(-3.6)], { d: 0.14, foot: Y + 1.95 });
        bed(R, 3.72, -1.56, 0, Y, { w: 1.3, l: 1.75, posts: 1.72, canopy: true });
        R.frame(0.25, Y, -1.5, Math.PI / 2); R.box('plain', 0, 0.06, 0.25, 1.25, 0.6, 0.46, rgb('#6d2f22')); R.box('plain', 0, 0.66, 0.25, 1.32, 0.05, 0.52, rgb('#5a2a1f')); R.add('plain', new THREE.TorusGeometry(0.05, 0.01, 4, 10).translate(0, 0.42, 0.49), IRON);
        R.add('plain', new THREE.CylinderGeometry(0.17, 0.12, 0.03, 18).rotateX(1.25).scale(1.2, 1, 1).translate(-0.2, 0.88, 0.16), rgb('#e6e2d4')); R.framed('p6', 0.1, 1.15, -0.04, 0.26, 0.3, DARKWOOD, 0.05);
        chair(R, 2.5, -2.9, -0.5, Y); chair(R, 0.55, -0.9, 0.6, Y);
        R.frame(4.4, Y, -1.0, -Math.PI / 2); for (let i = 0; i < 12; i++) R.ball(-0.15 + Math.sin(i / 11 * Math.PI) * 0.04 + i * 0.015, 1.25 - Math.sin(i / 11 * Math.PI) * 0.3, 0.04, 0.018, DARKWOOD);
    }
    // the store room ("sala vella"): cradle, tools and harness on the walls
    {
        R.frame(6.1, Y, -2.5, 0.5);
        const red = rgb('#8a4526');
        for (const s of [-1, 1]) { R.box('plain', s * 0.42, 0.25, 0, 0.04, 0.3, 0.5, red); R.box('plain', 0, 0.25, s * 0.24, 0.84, 0.26, 0.03, red); for (const e of [-1, 1]) { R.rod('plain', s * 0.42, 0.08, e * 0.24, 0.028, 0.03, 0.55, red, 6); } R.add('plain', new THREE.TorusGeometry(0.42, 0.025, 4, 12, 1.5).rotateZ(-Math.PI / 2 - 0.75).rotateY(Math.PI / 2).translate(s * 0.42, 0.47, 0), DARKWOOD); }
        R.box('plain', 0, 0.3, 0, 0.8, 0.08, 0.44, rgb('#3e3a40'));
        chair(R, 7.0, MID + 0.75, 0.2, Y); chair(R, 9.05, -2.6, -1.9, Y);
        R.frame(7.7, Y, -2.2, 0.3); for (const s of [-1, 1]) for (const e of [-1, 1]) bar(R, 'plain', [s * 0.12, 0.45, e * 0.12], [s * 0.3, 0.02, e * 0.3], 0.02, OLDWOOD, 5); for (const [q, h] of [[0.12, 0.45], [0.3, 0.04]]) for (const s of [-1, 1]) { R.box('plain', 0, h, s * q, q * 2, 0.03, 0.03, OLDWOOD); R.box('plain', s * q, h, 0, 0.03, 0.03, q * 2, OLDWOOD); }      // a frame in which children learned to walk
        R.frame(0, Y, MID + 0.28);
        R.pic('plank', 5.9, 0.02, 0.06, 1.0, 1.95, rgb('#8d7a5e'), { tilt: -0.03 });
        for (const [x, y, w, h] of [[4.95, 1.0, 0.42, 0.85], [6.9, 1.2, 0.2, 0.42], [8.2, 1.25, 0.3, 0.4]]) { R.ball(x, y + h * 0.4, 0.09, h * 0.5, rgb('#5c4330'), w / h, 1, 0.18); R.box('plain', x, y + h * 0.85, 0.05, 0.03, 0.06, 0.08, IRON); }
        R.box('plain', 7.35, 0.4, 0.05, 0.16, 1.3, 0.04, DARKWOOD); bar(R, 'plain', [7.7, 0, 0.35], [7.9, 1.5, 0.05], 0.018, OLDWOOD);
        const x = north(-3.4) - 0.1; R.frame(x, Y, -3.3, -Math.PI / 2 - 0.3);
        for (let i = 0; i < 4; i++) R.add('plain', new THREE.TorusGeometry(0.2, 0.025, 5, 14).rotateY(1.2).translate(-0.6 + i * 0.14, 0.23, 0.25), OLDWOOD); R.box('plain', 0.4, 0.3, 0.3, 0.8, 0.07, 0.12, OLDWOOD); for (const s of [0.1, 0.7]) R.box('plain', s, 0, 0.3, 0.06, 0.3, 0.2, OLDWOOD);
        for (const q of [-0.8, 0.6, 1.4]) { R.add('plain', new THREE.TorusGeometry(0.15, 0.04, 5, 12, 4.6).rotateZ(-0.75).translate(q, 1.35, 0.05), OLDWOOD); R.box('plain', q, 1.5, 0.04, 0.03, 0.08, 0.08, IRON); }
        bar(R, 'plain', [6.5, Y + 2.0, -1.2], [8.2, Y + 1.75, -2.6], 0.03, OLDWOOD);
    }

    // --- light: the doors, the small windows, a lamp here and there
    const day = [0.95, 0.97, 1];
    R.lamp(5.6, 1.2, 0.3, day, 2.4, 1.3); R.lamp(5.6, 1.9, -2.2, [1, 0.94, 0.82], 3, 0.55); R.lamp(8.6, 2.1, -2.4, [1, 0.9, 0.72], 2, 0.4);
    R.lamp(7.55, 1.2, WEST - 0.4, day, 2.4, 1.5); R.lamp(6.9, 2.2, -6.8, day, 2.2, 0.4);
    R.lamp(4.5, 2.4, -5.9, [1, 0.88, 0.68], 1.8, 0.75); R.lamp(4.4, 1.7, WEST + 0.35, day, 1.8, 0.8); R.lamp(9.6, 2.0, -7.6, [1, 0.88, 0.68], 1.8, 0.6);
    R.lamp(1.6, U + 1.7, -1.8, [1, 0.93, 0.82], 2, 0.75); R.lamp(3.6, U + 1.2, -1.4, [1, 0.88, 0.7], 1, 0.4); R.lamp(5.6, U + 0.5, -0.8, day, 2, 0.8); R.lamp(7.2, U + 1.9, -2.4, [1, 0.9, 0.74], 2.4, 0.6);

    // --- where feet go
    const low = (...p) => g.level(-9, 1.6, ...p), up = (...p) => g.level(1.6, 9, ...p), box = (f, x0, x1, z0, z1) => f(x0, z0, x1, z0, x1, z1, x0, z1, x0, z0);
    g.line(4.94, 0, 4.94, -0.55); g.line(6.26, 0, 6.26, -0.55);
    low(0.17, -0.55, 4.94, -0.55); low(6.26, -0.55, north(-0.55), -0.55); up(0.17, -0.55, 9, -0.55);
    g.line(north(0), 0, north(WEST), WEST); g.line(0.17, 0, 0.17, MID);
    g.line(0.17, MID + 0.26, 5.5, MID + 0.26); low(5.5, MID + 0.26, 5.5, MID - 0.26); low(7.1, MID + 0.26, 7.1, MID - 0.26); g.line(7.1, MID + 0.26, north(MID), MID + 0.26); up(5.5, MID + 0.26, 7.1, MID + 0.26);
    low(3.28, -0.55, 3.28, -3.3); low(3.28, -3.3, TOP, -3.3); up(TOP, -3.3, 2.9, -3.3, 2.9, MID + 0.26);
    low(5.5, MID - 0.26, A[0], A[1]); low(7.1, MID - 0.26, C[0], C[1], ...lane(1.8, 0), ...lane(1.8, -0.2)); low(...lane(2.8, -0.2), ...lane(2.8, 0), ...D, 8.05, WEST + 0.25);
    const dl = Math.hypot(B[0] - A[0], B[1] - A[1]), on = t => [A[0] + (B[0] - A[0]) * t / dl, A[1] + (B[1] - A[1]) * t / dl];
    low(...A, ...on(0.6)); low(...on(1.5), ...on(2.925)); low(...on(3.775), ...B, 7.05, WEST + 0.25); low(7.05, WEST + 0.25, 7.05, WEST - 0.39); low(8.05, WEST + 0.25, 8.05, WEST - 0.39);
    low(south(K), K, kx, K); low(south(MID), MID - 0.26, A[0], A[1]); low(south(MID), MID - 0.26, south(WEST), WEST); low(south(WEST), WEST + 0.25, B[0], B[1]); low(C[0], C[1], north(MID), MID - 0.26); low(D[0], D[1], north(WEST), WEST + 0.25);
    box(low, 4.2, 5.2, MID + 0.3, MID + 0.75); box(low, 7.35, 9.2, MID + 0.3, MID + 0.85);
    { const p = [-3.5, -1.2].map(z => [north(z) - 0.5, z]); low(north(-3.5), -3.5, ...p[0], ...p[1], north(-1.2), -1.2); }
    { const p = [lane(2.95, 0), lane(2.95, 0.62), lane(4.1, 0.62), lane(4.1, 0)]; low(...p[0], ...p[1], ...p[2], ...p[3]); }
    box(low, south(-5.2), 3.9, -5.9, MID - 0.26); box(low, 4.25, 5.2, K + 0.25, K + 0.8); box(low, 3.05, 5.2, WEST, -7.5);
    box(low, 8.55, 10.2, MID - 0.85, MID - 0.26); box(low, 8.95, 9.5, -7.95, -7.2);
    up(2.92, -0.55, 2.92, -2.55, 4.5, -2.55, 4.5, -2.65); up(4.5, -3.5, 4.5, MID + 0.26); up(4.5, -0.55, 4.5, -2.55); box(up, 0.17, 0.75, -2.15, -0.85); box(up, 5.6, 6.6, -2.8, -2.2); box(up, 7.4, 8.0, -2.5, -1.9);
    g.deck((x, z, h) => {
        if (z < WEST - 0.4 && z > WEST - 1.0 && Math.abs(x - 7.55) < 0.8) return z > WEST - 0.7 ? -0.2 : -0.38;      // steps to the yard
        if (z > 0 || z < WEST - 0.4 || x < south(z) - 0.1 || x > north(z) + 0.1) return undefined;
        if (z < MID + 0.26) return 0;
        if (z < -3.3 && x < FOOT && !(h > 1.6 && x > 2.9)) return x < TOP ? U : Math.min(U, (Math.floor((FOOT - x) / STEP) + 1) * HIGH);
        return h > 1.6 ? U : 0;
    });
    const m = at(5.6, 0, -4.5), group = R.finish([0.46, 0.45, 0.43]);
    G.add(group);
    G.userData = { room: R, middle: [m.x, m.z], reach: 26, far: shade(G, outside, [[5.6, 1.32, 2.1]]), name: 'Casa natal de Fra Juníper Serra', inside: (x, z) => { const [u, v] = g.back(x, z); return v < -0.3 && v > WEST && u > south(v) && u < north(v); } };
    return G;
}

// ------------------------------------------------------------ the museum
const ARCHES = [2.55, 6.65], WINDOWS = [2.55, 6.65];
function collection(world, outside) {
    const R = new Interior(outside, 0.3), { g: G } = museum(world), g = ground(world, G);
    G.updateMatrixWorld();
    const H = 3.12, U = 3.36, plaster = rgb('#f3ead8'), beam = rgb('#4a2a1e'), brown = rgb('#7d4526'), sand = rgb('#d8bd8f'), BACK = -8.6, N = 8.7;
    const frames = (list, y0 = 0) => list.forEach(([name, x, y, w, h, col = OLDWOOD, b = 0.05]) => R.framed(name, x, y0 + y, 0, w, h, col, b));
    const floor = (m, x0, x1, z0, z1, y = 0, k = 2) => R.frame().box(m, (x0 + x1) / 2, y - 0.1, (z0 + z1) / 2, x1 - x0, 0.1, z1 - z0, white, 0, k);
    const ceiling = (x0, x1, z0, z1, y = H) => R.frame().box('plaster', (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, 0.08, z1 - z0, plaster);

    // --- the porch behind the two arches: sandstone, pebbles, marble plaques on the walls
    const holes = ARCHES.map(x => arched(x, 1.8, -0.045, 2.05, 0.95, 12));
    R.frame(0, 0, -0.5).plate('plaster', [[0.35, -0.05], [N, -0.05], [N, H], [0.35, H]], 0, plaster, { d: 0.48, holes });
    R.frame(0, 0, -0.52, Math.PI).plate('plaster', [[-N, -0.05], [-0.35, -0.05], [-0.35, H], [-N, H]], 0, plaster, { holes: holes.map(h => h.map(p => [-p.x, p.y])) });
    for (const x of ARCHES) R.frame(0, 0, 0).plate('stone', arched(x, 2.02, -0.05, 2.05, 1.18, 12), 0.005, sand, { d: 0.05, holes: [arched(x, 1.8, -0.045, 2.05, 0.95, 12)] });
    for (const [x, w] of [[0.55, 0.44], [4.6, 0.54], [8.58, 0.3]]) { R.box('stone', x, 0, -0.24, w + 0.12, 0.3, 0.7, sand); R.box('stone', x, 1.92, -0.24, w + 0.2, 0.16, 0.74, sand); R.box('stone', x, 0.3, -0.24, w, 1.62, 0.6, sand); }
    floor('cobble', 0.35, N, -2.9, 0.12); ceiling(0.35, N, -2.9, -0.5);
    wall(R, 0.35, -2.9, 0.35, -0.5, H, { col: plaster }); wall(R, N, -0.5, N, -2.9, H, { col: plaster });
    const DOOR = 6.6;
    wall(R, 0.35, -2.9, N, -2.9, H, { d: 0.3, col: plaster, holes: [arched(DOOR - 0.35, 0.72, -0.045, 1.75, 0.72, 10)] });
    R.frame(0, 0, -2.75).plate('stone', arched(DOOR, 0.98, -0.05, 1.75, 0.98, 10), 0.002, sand, { d: 0.05, holes: [arched(DOOR, 0.72, -0.045, 1.75, 0.72, 10)] });
    const plaque = (x, y, w, h, col = rgb('#cfc8b8')) => { R.box('plain', x, y, 0.02, w, h, 0.03, col); for (let i = 0; i < h / 0.09 - 1.5; i++) R.box('plain', x, y + h - 0.12 - i * 0.09, 0.037, w * (0.75 - (i % 3) * 0.1), 0.02, 0.004, col.map(v => v * 0.45)); };
    plaque(1.0, 1.1, 0.62, 1.05); plaque(2.05, 1.15, 0.85, 0.8); plaque(3.0, 1.45, 0.55, 0.62, rgb('#54655f')); plaque(3.0, 1.0, 0.45, 0.34, rgb('#3f4a4c')); plaque(4.1, 1.2, 0.75, 1.0); plaque(8.15, 1.3, 0.55, 0.75, rgb('#6b5040'));
    R.box('plain', 2.55, 2.25, 0.1, 0.16, 0.3, 0.16, IRON); R.box('plain', 5.1, 2.25, 0.1, 0.16, 0.3, 0.16, IRON);
    R.frame(2.4, 0, -2.45); R.box('plain', 0, 0.42, 0, 2.4, 0.05, 0.42, brown); R.box('plain', 0, 0.6, -0.2, 2.4, 0.3, 0.04, brown); for (const s of [-1.1, 0, 1.1]) { R.box('plain', s, 0, 0, 0.07, 0.62, 0.42, brown); R.box('plain', s, 0, -0.2, 0.07, 0.95, 0.05, brown); }
    for (const x of [0.75, 4.75]) { R.frame(x, 0, -2.4); jar(R, 0, 0, 0, 0.75, rgb('#9a5a34')); for (let i = 0; i < 11; i++) bar(R, 'plain', [0, 0.6, 0], [Math.cos(i * 2.4) * 0.45, 0.85 + (i % 4) * 0.13, Math.sin(i * 2.4) * 0.28], 0.018, rgb('#46662f'), 4); }

    // --- hall: red six-sided tiles, pictures up to the ceiling, the big stairs
    floor('hex', 0.3, N, BACK, -2.76); ceiling(0.3, 7.62, -7.42, -2.9); ceiling(0.3, 4.7, BACK, -7.42); ceiling(7.62, N, -5.0, -2.9);
    const TALL = 6.3;
    wall(R, 0.3, BACK, 0.3, -2.9, [H, H], { d: 0.2, col: plaster, holes: [arched(1.7, 1.12, -0.045, 1.7, 1.12, 12)] });
    for (const s of [1, -1]) R.frame(0.3 + s * 0.1, 0, -6.9, s * Math.PI / 2).plate('stone', arched(0, 1.42, -0.05, 1.7, 1.42, 12), 0.002, sand, { d: 0.05, holes: [arched(0, 1.12, -0.045, 1.7, 1.12, 12)] });
    wall(R, 0.3, BACK, N, BACK, TALL, { d: 0.1, col: plaster }); wall(R, N, -2.9, N, BACK, TALL, { d: 0.1, col: plaster });
    {
        const RISE = U / 18, T = 0.3, wood = rgb('#5b2c1c'), step = rgb('#cdbfa6');
        for (let i = 0; i < 7; i++) { const z = -5.1 - (i + 0.5) * T; R.frame().box('plaster', 8.16, 0, z, 1.0, (i + 1) * RISE - 0.04, T, plaster); R.box('stone', 8.15, (i + 1) * RISE - 0.04, z + 0.01, 1.04, 0.04, T + 0.03, step); }
        R.box('plaster', 8.16, 0, -7.9, 1.0, 7 * RISE - 0.04, 1.4, plaster); R.box('stone', 8.16, 7 * RISE - 0.04, -7.9, 1.0, 0.04, 1.4, step);
        for (let i = 0; i < 10; i++) { const x = 7.66 - (i + 0.5) * T; R.box('plaster', x, 0, -8.05, T, (i + 8) * RISE - 0.04, 1.1, plaster); R.box('stone', x + 0.01, (i + 8) * RISE - 0.04, -8.04, T + 0.03, 0.04, 1.14, step); }
        const rail = (p, q, n) => {
            bar(R, 'plain', [p[0], p[1] + 0.9, p[2]], [q[0], q[1] + 0.9, q[2]], 0.045, wood); bar(R, 'plain', [p[0], p[1] + 0.1, p[2]], [q[0], q[1] + 0.1, q[2]], 0.035, wood);
            for (let i = 0; i <= n; i++) { const t = i / n, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, z = p[2] + (q[2] - p[2]) * t; if (i % n === 0) { R.box('plain', x, y, z, 0.11, 1.05, 0.11, wood); R.ball(x, y + 1.1, z, 0.07, wood); } else { R.rod('plain', x, y + 0.12, z, 0.02, 0.045, 0.28, wood, 6); R.ball(x, y + 0.45, z, 0.045, wood); R.rod('plain', x, y + 0.48, z, 0.042, 0.018, 0.38, wood, 6); } }
        };
        rail([7.66, RISE, -5.15], [7.66, 7.6 * RISE, -7.4], 13); rail([7.55, 8 * RISE, -7.46], [4.7, U, -7.46], 16);
        rail([4.7, U, -7.38], [7.6, U, -7.38], 16); rail([7.6, U, -7.38], [7.6, U, -4.95], 13); rail([7.6, U, -4.95], [N - 0.08, U, -4.95], 6);
        // the great painting over the landing, carved panel and pictures beside it
        R.frame(6.2, 0, BACK + 0.055); R.framed('w1', 0, 3.75, 0, 3.0, 1.5, OLDWOOD, 0.1);
        R.frame(N - 0.055, 0, -6.6, -Math.PI / 2); frames([['p5', -1.2, 2.5, 0.7, 1.0], ['mission0', 0, 2.3, 0.6, 0.6], ['p2', 1.1, 1.5, 0.6, 0.9, GOLD], ['mission1', -0.1, 3.4, 0.7, 0.6], ['p4', 1.2, 3.1, 0.7, 1.0]]);
        R.frame(2.2, 0, BACK + 0.055);              // cupboard under an arch
        R.plate('plain', arched(1.2, 0.5, 0.35, 1.7, 0.5, 8), 0.002, [0.05, 0.03, 0.025]); R.plate('plain', arched(1.2, 0.58, 0.28, 1.7, 0.58, 8), 0.004, wood, { d: 0.05, holes: [arched(1.2, 0.5, 0.35, 1.7, 0.5, 8)] }); for (const y of [0.75, 1.15, 1.55]) R.box('plain', 1.2, y, 0.03, 1.0, 0.03, 0.05, wood); R.pic('papers', 1.2, 0.8, 0.02, 0.7, 0.24); R.pic('papers', 1.2, 0.42, 0.02, 0.7, 0.24); R.ball(1.2, 1.7, 0.05, 0.1, rgb('#5d7d6c'), 1, 1.2, 0.5);
        frames([['friar', -0.3, 1.35, 0.6, 0.9, GOLD, 0.08], ['p6', -1.3, 1.4, 0.45, 0.65]]);
    }
    R.frame(0.41, 0, -4.2, Math.PI / 2); frames([['map', 0, 1.1, 0.75, 1.15], ['mission0', 0.85, 1.4, 0.45, 0.4], ['mission1', -0.85, 1.4, 0.45, 0.4]]);
    R.frame(0, 0, -3.06, Math.PI); frames([['p1', -2.5, 1.3, 0.7, 1.0, GOLD, 0.08], ['p3', -3.7, 1.35, 0.6, 0.85], ['mission1', -4.8, 1.45, 0.6, 0.55]]);
    table(R, 3.2, -3.45, 1.4, 0.5, 0.78, 0, DARKWOOD); R.pic('papers', 0, 0.785, 0.2, 1.1, 0.36, white, { tilt: -Math.PI / 2 });
    for (const x of [1.6, 5.0]) armchair(R, x, -3.5, Math.PI, 0);
    for (const s of [-1, 1]) R.frame(DOOR + s * 0.74, 0, -3.1, s > 0 ? -0.25 : 0.25).box('plain', s * 0.36, 0.01, 0, 0.7, 2.1, 0.05, brown);
    chandelier(R, 3.6, 2.35, -5.3, H);

    // --- the room of the showcases
    const W = -8.0, X = 0.2, Z0 = -5.35, Z1 = -11.55;
    floor('hex', W, X + 0.02, Z1, Z0); ceiling(W, X, Z1, Z0);
    wall(R, -8.5, Z0 + 0.1, X, Z0 + 0.1, H, { d: 0.24, col: plaster, holes: [arched(6.3, 0.72, -0.045, 1.7, 0.72, 10)] });
    for (const [z, t] of [[Z0 - 0.02, Math.PI], [Z0 + 0.22, 0]]) R.frame(W + 5.8, 0, z, t).plate('plain', arched(0, 0.84, -0.05, 1.7, 0.84, 10), 0.0, brown, { d: 0.05, holes: [arched(0, 0.72, -0.045, 1.7, 0.72, 10)] });
    wall(R, W, Z1, X, Z1, H, { d: 0.1, col: plaster }); wall(R, W, Z1, W, Z0, H, { d: 0.1, col: plaster }); wall(R, X, Z1, X, BACK, H, { d: 0.1, col: plaster });
    for (const x of [-2.6, -5.3]) R.frame().box('plain', x, H - 0.3, (Z0 + Z1) / 2, 0.3, 0.3, Z0 - Z1, beam);
    R.frame(0, 0, Z1 + 0.055); for (const x of [-6.7, -3.95, -1.2]) pane(R, x, 0.95, 1.0, 1.4); frames([['p2', -5.35, 1.2, 0.6, 0.9], ['map', -2.55, 1.15, 0.65, 1.0], ['mission0', -5.35, 2.25, 0.4, 0.35], ['mission1', -2.55, 2.3, 0.4, 0.35]]);
    R.frame(W + 0.055, 0, (Z0 + Z1) / 2, Math.PI / 2);   // carved panelling with the portrait, small pictures round it
    R.box('plain', 0, 0, 0.12, 2.1, 2.45, 0.24, rgb('#4d2a1d')); R.box('plain', 0, 2.45, 0.14, 2.35, 0.12, 0.34, rgb('#4d2a1d')); R.box('plain', 0, 0.78, 0.18, 2.2, 0.06, 0.4, rgb('#4d2a1d')); R.box('plain', 0, 0.9, 0.245, 1.8, 1.45, 0.01, rgb('#6d2a20'));
    R.framed('friar', 0, 1.2, 0.25, 0.55, 0.75, GOLD, 0.07); for (const [i, [x, y]] of [[-0.65, 1.95], [0.65, 1.95], [-0.65, 1.5], [0.65, 1.5], [-0.65, 1.05], [0.65, 1.05]].entries()) R.framed(i % 2 ? 'mission0' : 'mission1', x, y, 0.25, 0.28, 0.24, GOLD, 0.03);
    frames([['p7', -2.2, 1.0, 0.8, 1.3, GOLD, 0.06], ['mission0', 1.7, 1.5, 0.4, 0.35], ['p0', 2.35, 1.3, 0.5, 0.75], ['mission1', 1.7, 2.05, 0.4, 0.35], ['map', -1.5, 2.1, 0.3, 0.35]]);
    R.frame(0, 0, Z0 - 0.025, Math.PI); for (let i = 0; i < 9; i++) R.framed(['mission0', 'mission1', 'p6', 'map', 'w0'][i % 5], 3.35 + (i % 5) * 0.85 + (i > 4 ? 0.3 : 0), i > 4 ? 2.0 : 1.25 + (i % 2) * 0.12, 0, i % 5 === 4 ? 0.62 : 0.42, i > 4 ? 0.42 : 0.5, i % 3 ? DARKWOOD : GOLD, 0.05);
    const showcase = (x, z, turn, w = 2.0) => { R.frame(x, 0, z, turn); for (const s of [-1, 1]) for (const e of [-1, 1]) R.rod('plain', s * (w / 2 - 0.08), 0, e * 0.36, 0.028, 0.05, 0.75, DARKWOOD, 7); R.box('plain', 0, 0.72, 0, w, 0.12, 0.9, DARKWOOD); R.box('plain', 0, 0.84, 0, 0.08, 0.2, 0.9, DARKWOOD); R.box('plain', 0, 0.98, 0, w, 0.03, 0.1, DARKWOOD); for (const s of [-1, 1]) { R.pic('papers', 0, 0.86, s * 0.42, w - 0.12, 0.4, white, { tilt: -s * 1.25 }); for (const e of [-1, 1]) R.box('plain', e * (w / 2 - 0.02), 0.84, s * 0.22, 0.04, 0.08, 0.42, DARKWOOD); } };
    showcase(-1.9, -8.6, 0); showcase(-1.9, -10.2, 0); showcase(-5.6, -8.2, 0, 2.2); showcase(-5.6, -9.9, 0, 2.2);
    for (const [x, z, t] of [[-7.4, -5.85, -2.4], [-3.95, Z0 - 0.45, Math.PI], [-0.4, Z1 + 0.5, -0.5]]) armchair(R, x, z, t, 0);
    chandelier(R, -1.2, 2.3, -8.4, H, true); chandelier(R, -4.0, 2.3, -8.4, H, true); chandelier(R, -6.7, 2.3, -8.4, H, true);

    // --- the room of the models: tables with cloths in the colours of Mexico, white missions under glass
    const E = 2.45, S = -8.45, Q = -0.4, Zb = -5.0;
    floor('hex', S, Q, Zb - 0.4, E); ceiling(S, Q, Zb, E); R.box('plain', -4.4, H - 0.3, (E + Zb) / 2, 0.3, 0.3, E - Zb, beam);
    wall(R, S, E, Q, E, H, { d: 0.1, col: plaster }); wall(R, S, Zb, S, E, H, { d: 0.1, col: plaster }); wall(R, Q, Zb, Q, E, H, { d: 0.1, col: plaster });
    const board = (x, k) => { R.box('plain', x, 1.0, 0.02, 0.95, 1.05, 0.04, rgb('#cbb994')); R.pic(k % 2 ? 'mission1' : 'mission0', x, 1.36, 0.045, 0.85, 0.64); for (let i = 0; i < 3; i++) R.box('plain', x, 1.08 + i * 0.08, 0.043, 0.75 - i * 0.12, 0.02, 0.004, rgb('#6a5a44')); };
    R.frame(0, 0, E - 0.055, Math.PI); for (const [i, x] of [2.9, 4.05, 6.4, 7.7].entries()) board(x, i); pane(R, 5.2, 1.0, 0.95, 1.35);
    R.frame(-1.45, 0, E - 0.055, Math.PI); R.plate('plain', arched(0, 0.62, 0, 1.6, 0.62, 10), 0.01, brown, { d: 0.05 }); for (const s of [-1, 1]) for (const y of [0.2, 0.85, 1.45]) R.box('plain', s * 0.28, y, 0.06, 0.4, 0.5, 0.03, rgb('#8f5530')); R.ball(0.08, 1.05, 0.1, 0.03, IRON);
    R.frame(S + 0.055, 0, (E + Zb) / 2, Math.PI / 2); for (const [i, x] of [-2.7, -1.5, 1.4, 2.7].entries()) board(x, i + 1); pane(R, -0.05, 1.0, 1.0, 1.35);
    R.frame(Q - 0.055, 0, (E + Zb) / 2, -Math.PI / 2); for (const [i, x] of [-2.6, -1.4, -0.2, 1.0, 2.2].entries()) board(x, i);
    R.frame(W, 0, Z0 + 0.225); for (const [i, x] of [1.0, 2.2, 3.4, 4.5].entries()) board(x, i + 1);
    const flag = [rgb('#1f6b45'), rgb('#efeae0'), rgb('#b0212c')], model = (x, z, k) => {
        const pale = rgb('#e8d9b8'), dim = rgb('#cbb68e'), y = 0.98;
        R.box('plain', x, y - 0.02, z, 1.0, 0.03, 0.8, dim); R.box('plain', x - 0.28, y, z, 0.24, 0.26, 0.66, pale); R.box('plain', x + 0.16, y, z - 0.28, 0.62, 0.14, 0.12, pale); R.box('plain', x + 0.16, y, z + 0.28, 0.62, 0.14, 0.12, pale); R.box('plain', x + 0.42, y, z, 0.1, 0.14, 0.62, pale);
        for (const s of k ? [-1, 1] : [1]) { R.box('plain', x - 0.28, y, z + s * 0.3, 0.13, 0.42, 0.13, pale); R.box('plain', x - 0.28, y + 0.42, z + s * 0.3, 0.09, 0.09, 0.09, pale); R.ball(x - 0.28, y + 0.52, z + s * 0.3, 0.045, pale); }
        if (!k) R.ball(x - 0.28, y + 0.28, z - 0.1, 0.11, pale); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) R.box('plain', x - 0.04 + i * 0.1, y + 0.01, z + s * 0.218, 0.05, 0.08, 0.004, [0.16, 0.12, 0.08]);
        for (const [a, b, w, d] of [[0, 0.41, 1.04, 0.012], [0, -0.41, 1.04, 0.012], [0.52, 0, 0.012, 0.82], [-0.52, 0, 0.012, 0.82]]) { R.box('plain', x + a, y + 0.6, z + b, w, 0.012, d, [0.7, 0.74, 0.74]); }
        for (const a of [-0.52, 0.52]) for (const b of [-0.41, 0.41]) R.box('plain', x + a, y, z + b, 0.012, 0.6, 0.012, [0.7, 0.74, 0.74]);
    };
    const stand = (x, z, turn, w, k) => { R.frame(x, 0, z, turn); for (let i = 0; i < 3; i++) R.box('plain', 0, 0.02 + i * 0.3, 0, w, 0.3, 1.0, flag[i]); R.box('plain', 0, 0.92, 0, w + 0.01, 0.03, 1.01, rgb('#24305a')); for (let i = 0; i < Math.floor(w / 1.2); i++) model((i - (Math.floor(w / 1.2) - 1) / 2) * 1.2, 0, (i + k) % 2); };
    stand(-2.7, -0.9, Math.PI / 2, 3.7, 0); stand(-5.6, -0.9, Math.PI / 2, 3.7, 1);
    for (const [x, z, t] of [[-7.7, 1.9, 2.6], [-0.95, -4.3, -1.2]]) armchair(R, x, z, t, 0);
    chandelier(R, -2.7, 2.35, -1.2, H, true); chandelier(R, -6.0, 2.35, -1.2, H, true);

    // --- upstairs: a landing with books, and the meeting room with portraits over the garden
    const top = U + 2.85;
    floor('hex', 0.3, N, -4.9, -0.5, U); floor('hex', 0.3, 7.6, -7.4, -4.9, U); floor('hex', 0.3, 4.7, BACK, -7.4, U); ceiling(0.3, N, BACK, -0.5, top);
    wall(R, 0.35, BACK, 0.35, -0.5, top, { d: 0.1, col: plaster, foot: H }); wall(R, N, -0.5, N, -4.9, top, { d: 0.1, col: plaster, foot: H });
    wall(R, 0.35, -4.88, N, -4.88, top, { d: 0.16, col: plaster, foot: U - 0.05, holes: [gap(1.75, 1.1, U + 2.1, U - 0.045)] });
    R.frame(0, 0, -0.55, Math.PI).plate('plaster', [[-N, U], [-0.35, U], [-0.35, top], [-N, top]], 0, plaster);
    R.frame(0, U, -0.56, Math.PI); for (const x of WINDOWS) pane(R, -x, 0.85, 1.15, 1.45); R.framed('friar', -4.6, 1.15, 0, 0.85, 1.2, GOLD, 0.1); frames([['p1', -0.95, 1.35, 0.5, 0.7], ['p4', -3.55, 1.35, 0.4, 0.6], ['p6', -7.95, 1.3, 0.6, 0.85]]);
    R.frame(N - 0.055, U, -2.7, -Math.PI / 2); frames(['p3', 'p7', 'p2'].map((n, i) => [n, -1.3 + i * 1.3, 1.2, 0.75, 1.1, GOLD, 0.08]));
    R.frame(0.405, U, -2.7, Math.PI / 2); frames(['p0', 'p6', 'p5'].map((n, i) => [n, -1.3 + i * 1.3, 1.2, 0.75, 1.1, i % 2 ? OLDWOOD : GOLD, 0.08]));
    R.frame(0, U, -4.79); frames([['p2', 3.9, 1.25, 0.7, 1.0, GOLD, 0.08], ['w0', 5.6, 1.3, 1.3, 0.95], ['p1', 7.4, 1.25, 0.7, 1.0, GOLD, 0.08]]);
    R.frame(4.6, U, -1.75); R.box('plain', 0, 0.74, 0, 2.2, 0.06, 0.8, OLDWOOD); R.box('plain', 0, 0.805, 0, 2.0, 0.006, 0.45, rgb('#c9ab4e')); for (const s of [-1, 1]) { for (const e of [-1, 1]) { bar(R, 'plain', [s * 0.8, 0.74, e * 0.25], [s * 0.95, 0.04, e * 0.33], 0.04, OLDWOOD); } R.box('plain', s * 0.95, 0, 0, 0.09, 0.08, 0.8, OLDWOOD); bar(R, 'plain', [s * 0.9, 0.2, 0], [0, 0.7, 0], 0.012, IRON); }
    R.saint(0.55, 0.81, 0, 0.42, rgb('#e0d6bf'), rgb('#d6cbb2'), { halo: false }); for (let i = 0; i < 9; i++) R.ball(0.75 + Math.cos(i * 2.4) * 0.09, 0.9 + (i % 3) * 0.04, 0.1 + Math.sin(i * 2.4) * 0.07, 0.04, i % 2 ? rgb('#c8321f') : rgb('#d98a2a'));
    for (const x of [1.4, 2.6, 3.7, 4.6, 5.5, 6.6, 7.8]) armchair(R, x, -0.95, 0, U);
    for (const x of [1.4, 2.2, 3.4, 4.2, 5.0, 5.8, 6.6, 7.4]) chair(R, x, -3.7, Math.PI, U, brown);
    R.frame(0.42, U, -6.5, Math.PI / 2);         // bookcases
    for (const x of [-0.95, 0.35]) { R.box('plain', x, 0, 0.17, 1.2, 2.1, 0.34, DARKWOOD); for (let j = 0; j < 5; j++) { R.box('plain', x, 0.12 + j * 0.39, 0.342, 1.1, 0.33, 0.004, [0.03, 0.02, 0.015]); for (let i = 0; i < 14; i++) R.box('plain', x - 0.5 + i * 0.077, 0.13 + j * 0.39, 0.33, 0.06, 0.2 + ((i * 7 + j * 3) % 5) * 0.02, 0.05, rgb(['#6d2a20', '#33483a', '#8a6a3a', '#2c3850', '#d3c5a4'][(i * 3 + j) % 5])); } }
    chandelier(R, 2.6, U + 2.15, -2.6, top); chandelier(R, 6.4, U + 2.15, -2.6, top);

    // --- light
    const day = [0.95, 0.97, 1], warm = [1, 0.86, 0.64];
    for (const x of ARCHES) R.lamp(x, 1.5, 0.4, day, 2.6, 1.1);
    R.lamp(6.6, 1.3, -2.4, day, 2, 0.5); R.lamp(5.5, 5.6, -6.6, warm, 3.5, 0.6);
    for (const x of [-6.7, -3.95, -1.2]) R.lamp(x, 1.7, Z1 + 0.5, day, 2, 0.6);
    R.lamp(-5.2, 1.7, E - 0.5, day, 2, 0.6); R.lamp(S + 0.5, 1.7, -1.3, day, 2, 0.6);
    for (const x of WINDOWS) R.lamp(x, U + 1.6, -1.0, day, 2.2, 0.6);

    // --- where feet go
    const low = (...p) => g.level(-9, 2.2, ...p), up = (...p) => g.level(2.2, 12, ...p), box = (f, x0, x1, z0, z1) => f(x0, z0, x1, z0, x1, z1, x0, z1, x0, z0);
    low(0.75, 0, 0.75, -0.5, 0.35, -0.5); g.line(0.35, -0.5, 0.35, -2.9); low(4.35, 0, 4.85, 0, 4.85, -0.5, 4.35, -0.5, 4.35, 0); low(8.45, 0, 8.45, -0.5, N, -0.5); g.line(N, -0.5, N, BACK, 0.35, BACK);
    low(0.35, -2.9, DOOR - 0.72, -2.9); low(DOOR + 0.72, -2.9, N, -2.9); low(0.3, -2.9, 0.3, -5.78); low(0.3, -8.02, 0.3, BACK);
    box(low, 1.2, 3.6, -2.75, -2.2); box(low, 2.5, 3.9, -3.7, -3.1);
    g.line(7.63, -5.1, 7.63, -7.46, 4.7, -7.46); low(4.7, -7.46, 4.7, BACK); up(7.63, -5.0, N, -5.0);
    low(0.3, -5.35, W + 6.52, Z0, W + 6.52, Zb); low(W, Z0, W + 5.08, Z0, W + 5.08, Zb);           // on either side of the arch between the two rooms
    low(X, -8.02, X, Z1, W, Z1, W, Z0); low(W + 5.08, Zb, S, Zb, S, E, Q, E, Q, Zb, W + 6.52, Zb);
    box(low, -3.0, -0.8, -9.1, -8.1); box(low, -3.0, -0.8, -10.7, -9.7); box(low, -6.8, -4.4, -8.7, -7.7); box(low, -6.8, -4.4, -10.4, -9.4);
    box(low, -3.25, -2.15, -2.8, 1.0); box(low, -6.15, -5.05, -2.8, 1.0);
    up(0.35, -0.55, N, -0.55); g.level(2.2, 12, 0.35, -0.5, 0.35, BACK); up(0.35, -4.88, 1.55, -4.88); up(2.65, -4.88, N, -4.88); box(up, 3.5, 5.7, -2.15, -1.35);
    g.deck((x, z, h) => {
        if (x > 0.3) {
            if (z > 0.1 || x > N + 0.1 || z < BACK - 0.1) return undefined;
            const RISE = U / 18;
            if (x > 7.63 && z < -5.1) return z > -7.2 ? (Math.floor((-5.1 - z) / 0.3) + 1) * RISE : 7 * RISE;
            if (x > 4.7 && z < -7.46) return Math.min(U, (Math.floor((7.66 - x) / 0.3) + 8) * RISE);
            return h > 2.2 ? U : 0;
        }
        return x > S - 0.1 && (z > Z0 - 0.1 ? x < Q + 0.6 && z < E : z > Z1 && x > W) ? 0 : undefined;
    });
    const m = new THREE.Vector3(0, 0, -3).applyMatrix4(G.matrixWorld), group = R.finish([0.5, 0.48, 0.44]);
    G.add(group);
    G.userData = { room: R, middle: [m.x, m.z], reach: 30, far: shade(G, outside, ARCHES.map(x => [x, 3.6, 3.1])), name: 'Museu Juníper Serra', inside: (x, z) => { const [u, v] = g.back(x, z); return v < -0.3 && v > Z1 && u > S && u < N && (u > 0.3 ? v > BACK : v < E); } };
    return G;
}

// Old Spanish armchair in leather
function armchair(R, x, z, turn, y) {
    const wood = rgb('#5a2f1d'), hide = rgb('#4d2419');
    R.frame(x, y, z, turn);
    for (const s of [-1, 1]) { R.box('plain', s * 0.27, 0, 0.2, 0.05, 0.66, 0.05, wood); R.box('plain', s * 0.27, 0, -0.22, 0.05, 1.12, 0.05, wood); R.box('plain', s * 0.27, 0.66, 0, 0.07, 0.04, 0.52, wood); R.box('plain', s * 0.27, 0.06, 0, 0.04, 0.04, 0.4, wood); }
    R.box('plain', 0, 0.42, 0, 0.5, 0.05, 0.44, hide); R.box('plain', 0, 0.66, -0.22, 0.5, 0.36, 0.035, hide); R.box('plain', 0, 1.04, -0.22, 0.56, 0.08, 0.05, wood); R.box('plain', 0, 0.22, 0.2, 0.5, 0.08, 0.03, wood);
}

// Turned and gilded wood with six candles; red in the rooms of the collection
function chandelier(R, x, y, z, top, red = false) {
    const col = red ? rgb('#a3201f') : GOLD;
    R.frame().rod('plain', x, y + 0.3, z, 0.012, 0.012, top - y - 0.3, col, 5);
    for (const [h, r] of [[-0.12, 0.04], [-0.02, 0.08], [0.12, 0.05], [0.24, 0.07], [0.34, 0.035]]) R.ball(x, y + h, z, r, h % 0.24 ? col : GOLD);
    for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), p = [0, 0.33, 0.66, 1].map(t => [x + c * 0.4 * t, y - Math.sin(t * 2.6) * 0.09 + t * 0.06, z + s * 0.4 * t]);
        for (let k = 0; k < 3; k++) bar(R, 'plain', p[k], p[k + 1], 0.013, i % 2 ? GOLD : col, 4);
        R.rod('plain', p[3][0], p[3][1], p[3][2], 0.035, 0.045, 0.02, GOLD, 7); R.rod('plain', p[3][0], p[3][1] + 0.02, p[3][2], 0.013, 0.013, 0.11, CLOTH, 5);
        R.add('glowplain', new THREE.SphereGeometry(0.02, 5, 4).scale(1, 1.9, 1).translate(p[3][0], p[3][1] + 0.165, p[3][2]), [1, 0.88, 0.6]);
    }
    R.lamp(x, y + 0.1, z, [1, 0.86, 0.64], 2.6, 0.75);
}
