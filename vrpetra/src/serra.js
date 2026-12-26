// Three places that remember Fra Juníper Serra, modelled by hand from photographs: the garden of his museum in Carrer des
// Barracar Alt, the front and the yard of the house where he lived as a child (the rooms of both are in serra_inside.js),
// and the monument of 1984 in Placeta des Convent with the trees around it. Places and heights come from the laser survey of 2024.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { place } from './landmarks.js';
import { araucaria, bench, conifers, crowns, gardenWall, palmTrees, shrubs } from './props.js';
import { V, arch, box, leaf, plate, rect, roof, sheet, side } from './shapes.js';

const IRON = [0.025, 0.028, 0.03], TILE = [1, 0.96, 0.93];

export function buildSerra(world, materials) {
    const group = new THREE.Group();
    group.add(museum(world, materials), garden(world, materials), birthplace(world, materials), yard(world, materials), monument(world, materials));
    return group;
}

// A wall of rubble between the street and the garden: an arched gate and three windows with iron bars in dressed stone
function museum(world, materials) {
    const group = new THREE.Group();
    if (!world.data.buildings.some(b => b.k === 'museum')) return group;
    const LEN = 13.85, TOP = 3.3, GATE = 8.95, { g, at } = place(world, [-122.55, 337.8], [-127.02, 324.7], GATE);
    const R = new Mesher(), S = new Mesher(), T = new Mesher(), D = new Mesher(), P = new Mesher(), m = side(0, 0, 0), back = side(LEN, -0.5, Math.PI);
    const rubble = rgb('#ffe6bd'), stone = rgb('#ffdfae'), sill = rgb('#d9bb8c'), green = [0.03, 0.055, 0.045];
    const windows = [[2.25, 1.3, 0.62, 1.15, 0.24], [5.6, 1.3, 0.95, 1.2, 0.34], [11.8, 1.3, 1.2, 1.4, 0.42]], r = 0.7, spring = 1.6;
    plate(R, m, sheet(0, LEN, -1, TOP, [...windows.map(([x, y, w, h]) => rect(x, y, w, h)), arch(GATE, r, 0.12, spring)]), -0.5, 0.5, rubble, 2.4);
    for (const [x, y, w, h, b] of windows) {
        plate(S, m, sheet(x - w / 2 - b, x + w / 2 + b, y - 0.02, y + h + b, [rect(x, y, w, h)]), 0, 0.025, stone);
        for (const e of [-1, 1]) for (let i = 0; i < 3; i++) box(S, m, x + e * (w / 2 + b + 0.09), y + h * i / 3 + 0.02, 0.0125, 0.2, h / 6 + 0.06, 0.025, stone);      // long stones between short ones
        box(S, m, x, y - 0.2, 0.02, w + 2 * b + 0.1, 0.18, 0.24, sill);
        for (let i = 0; i <= Math.round(w / 0.13); i++) box(D, m, x - w / 2 + i * w / Math.round(w / 0.13), y, -0.08, 0.018, h, 0.018, IRON);
        for (let i = 0; i <= Math.round(h / 0.13); i++) box(D, m, x, y + i * h / Math.round(h / 0.13) - 0.009, -0.08, w, 0.018, 0.018, IRON);
    }
    // the gate: big stones around it, the ring of the arch, a step, green iron bars
    const ring = new THREE.Shape();
    ring.moveTo(GATE - r - 0.42, 0); ring.lineTo(GATE - r - 0.42, spring); ring.absarc(GATE, spring, r + 0.42, Math.PI, 0, true); ring.lineTo(GATE + r + 0.42, 0); ring.closePath();
    ring.holes.push(arch(GATE, r, 0, spring));
    plate(S, m, ring, 0, 0.03, stone);
    box(S, m, GATE, -0.5, 0.06, 2 * r + 0.3, 0.63, 0.66, rgb('#d9cbb2'));
    const high = x => spring + Math.sqrt(Math.max(0, r * r - x * x));
    for (const e of [-1, 1]) {                   // its two leaves stand open towards the garden
        const k = m.clone().multiply(new THREE.Matrix4().makeRotationY(e * 1.5).setPosition(GATE + e * r, 0, -0.45)), at = u => e * (u - r);
        for (let i = 0; i <= 5; i++) { const u = r - i * r / 5.02; box(D, k, -e * (r - u), 0.14, 0, i % 5 ? 0.018 : 0.04, high(u) - 0.14, 0.02, green); }
        for (let y = 0.4; y < 2.2; y += 0.26) { const w = y > spring ? Math.sqrt(r * r - (y - spring) ** 2) : r; box(D, k, at(w / 2), y, 0, w, 0.018, 0.02, green); }
        box(D, k, at(r / 2), 0.14, 0, r, 0.24, 0.025, green);
    }
    // letter box, plaque, grille of a vent, and the board of the town's walk
    box(D, m, GATE - r - 0.12, 1.3, 0.06, 0.2, 0.3, 0.1, IRON);
    box(P, m, GATE - 1.85, 1.4, 0.015, 0.22, 0.5, 0.03, rgb('#e9dfca'));
    box(D, m, GATE + 1.5, 0.55, 0.01, 0.42, 0.36, 0.03, [0.2, 0.19, 0.17]);
    box(P, m, 3.75, 1.2, 0.02, 0.45, 0.8, 0.03, rgb('#e6dcae'));
    // tiles along the top; the roof of the porch goes on from them
    const edge = 0.22;
    roof(T, [4.4, TOP - 0.05, edge], [LEN, TOP - 0.05, edge], [LEN, TOP + 0.22, -0.3], [4.4, TOP + 0.22, -0.3]);
    roof(T, [4.4, TOP - 0.1, -0.75], [LEN, TOP - 0.1, -0.75], [LEN, TOP + 0.22, -0.3], [4.4, TOP + 0.22, -0.3]);
    S.add(new THREE.BoxGeometry(LEN, 0.05, 0.05).translate(LEN / 2, TOP - 0.09, edge - 0.02), m, sill, 4);
    S.add(new THREE.PlaneGeometry(LEN, edge).rotateX(Math.PI / 2).translate(LEN / 2, TOP - 0.06, edge / 2), m, sill, 4);

    // porch along the south side of the garden: a tiled roof on pillars, against the house next door
    const DEEP = 11.2, WIDE = 4.1, HIGH = TOP + 0.75;
    roof(T, [0, TOP - 0.05, edge], [4.4, TOP - 0.05, edge], [4.4, HIGH, -DEEP], [0, HIGH, -DEEP]);
    S.add(new THREE.PlaneGeometry(4.4, Math.hypot(DEEP + edge, 0.8)).rotateX(Math.PI / 2 + Math.atan2(0.8, DEEP + edge)).translate(2.2, TOP + 0.27, -DEEP / 2 + edge / 2), m, rgb('#b99a72'), 4);
    for (const z of [-3.4, -7, -10.9]) {
        const y = world.height(...at(WIDE, z)) - g.position.y;
        box(S, m, WIDE, y - 0.3, z, 0.38, TOP + 0.02 - 0.075 * z - y, 0.38, stone);
    }
    box(S, side(WIDE, 0, Math.PI / 2), DEEP / 2, TOP - 0.05, 0, DEEP, 0.2, 0.24, sill);
    const line = (a, b) => world.addLine(...at(...a), ...at(...b));
    for (const z of [0, -0.5]) { line([0, z], [GATE - r, z]); line([GATE + r, z], [LEN, z]); }
    line([GATE - r, 0], [GATE - r, -1.1]); line([GATE + r, 0], [GATE + r, -1.1]);
    for (const z of [-3.4, -7, -10.9]) world.addCircle(...at(WIDE, z), 0.3);
    g.add(R.mesh(materials.rubble), S.mesh(materials.stone), T.mesh(materials.tiles), D.mesh(materials.dark, false), P.mesh(materials.plain));

    const green1 = [[6.9, -2.6, 0.7], [11.6, -1.6, 0.8], [12.4, -2.2, 1.3], [12.3, -4.6, 1.5], [12.4, -7, 1.3], [11.4, -5.2, 0.7], [6.5, -5, 0.9], [6.2, -7.6, 0.8]];
    const pots = [[0.7, 0.45, 0.32], [3.2, 0.4, 0.34], [4.3, 0.4, 0.24], [6.4, 0.4, 0.22], [10.6, 0.4, 0.24], [12, 0.45, 0.4], [13.3, 0.45, 0.42]];
    group.add(g, shrubs(world, [...green1, ...pots].map(([x, z, s]) => [...at(x, z), s]), materials));
    // the very tall palm behind the gate, overgrown with ivy
    const palm = [-130.1, 335.3, 18];
    world.addCircle(palm[0], palm[1], 0.4);
    const L = new Mesher();
    for (let i = 0; i < 14; i++) L.prism(palm[0], world.height(palm[0], palm[1]) + i * 0.62 - 0.1, palm[1], 0.44 + 0.1 * Math.sin(i * 2.3), 0.44 + 0.1 * Math.sin((i + 1) * 2.3), 0.63, 9, 1.2, rgb('#5f7f3c'), i * 0.7, false);
    group.add(palmTrees(world, [palm], materials), L.mesh(materials.leaves));
    return group;
}

// Carrer des Barracar Alt 6: around the door big dressed stones, above it a framed window; plaque and number
function birthplace(world, materials) {
    const { g } = place(world, [-114.78, 352.71], [-117.98, 344.54], 5.6);
    const S = new Mesher(), P = new Mesher(), D = new Mesher(), m = side(0, 0, 0), X = 5.6, stone = rgb('#f3d3a8'), pale = rgb('#f1e2c4');
    plate(S, m, sheet(X - 1.35, X + 1.35, -0.4, 2.72, [arch(X, 0.66, -0.4, 1.42)]), 0, 0.075, stone, 2.2);
    plate(S, m, sheet(X - 0.5, X + 0.5, 3.02, 4.0, [rect(X, 3.07, 0.6, 0.76)]), 0, 0.075, rgb('#edcfa0'));
    box(S, m, X, 2.95, 0.07, 1.04, 0.12, 0.2, stone);
    box(P, m, X, 2.27, 0.08, 0.22, 0.22, 0.02, pale);
    P.add(new THREE.TorusGeometry(0.032, 0.012, 4, 10).translate(X, 2.355, 0.092), m, IRON);               // a 6
    P.add(new THREE.TorusGeometry(0.075, 0.012, 4, 8, 1.5).rotateZ(1.75).translate(X + 0.045, 2.365, 0.092), m, IRON);
    box(P, m, X - 2.25, 2.1, 0.02, 0.72, 0.52, 0.04, pale);
    for (let i = 0; i < 5; i++) box(P, m, X - 2.25, 2.17 + i * 0.09, 0.042, [0.3, 0.44, 0.56, 0.5, 0.36][i], 0.028, 0.005, rgb('#b08a5a'));
    box(D, m, X + 2.3, 0.95, 0.03, 0.5, 0.9, 0.04, IRON);
    box(P, m, X + 2.3, 0.98, 0.045, 0.46, 0.74, 0.03, rgb('#e8e6da'));
    box(P, m, X + 2.3, 1.72, 0.045, 0.46, 0.1, 0.03, rgb('#c9a545'));
    // shutters over the door and in the small window beside it, the low door of the store for the cart in its frame
    const O = new Mesher(), wood = [0.17, 0.075, 0.05], low = world.height(-114.9, 351.3) - g.position.y + 0.03;
    leaf(O, m, 'planks', X, 3.07, 0.6, 0.76, -0.14, wood); leaf(O, m, 'planks', 2.375, 3.9, 0.35, 0.45, -0.14, wood); leaf(O, m, 'planks', 1.4, low, 1.2, 2.0, -0.012, wood);
    plate(S, m, sheet(0.62, 2.18, low - 0.4, low + 2.24, [rect(1.4, low - 0.39, 1.2, 2.39)]), -0.2, 0.225, stone);
    plate(S, m, sheet(2.1, 2.65, 3.78, 4.45, [rect(2.375, 3.9, 0.35, 0.45)]), -0.12, 0.14, pale);
    plate(S, m, sheet(X - 0.4, X + 0.4, 2.98, 3.93, [rect(X, 3.07, 0.6, 0.76)]), -0.14, 0.14, stone);
    g.add(S.mesh(materials.stone), P.mesh(materials.plain), D.mesh(materials.dark, false), O.mesh(materials.openings, false));
    return g;
}

// The yard behind it: the oven for the bread under a lean-to roof of tiles on round beams, a trough, a ladder, a frame of
// branches for the vine, two steps down from the door. After a published photograph; the roof is measured from the air.
function yard(world, materials) {
    const { g, at } = place(world, [-114.78, 352.71], [-117.98, 344.54], 5.6), land = (x, z) => world.height(...at(x, z)) - g.position.y;
    const S = new Mesher(), R = new Mesher(), T = new Mesher(), P = new Mesher(), D = new Mesher(), m = side(0, 0, 0), y = land(6, -12);
    const rubble = rgb('#ffe2b4'), stone = rgb('#e8cfa2'), earth = rgb('#d9b98c'), log = rgb('#6b4a30'), X0 = 3.25, X1 = 6.35, Z0 = -9.5, Z1 = -14.3, HIGH = y + 2.75, LOW = y + 2.1;
    const bar = (p, q, r, col = log) => { const a = new THREE.Vector3(...p), v = new THREE.Vector3(...q).sub(a), l = v.length(); P.add(new THREE.CylinderGeometry(r * 0.85, r, l, 7).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3, v.normalize())).translate(...p), m, col); };
    const V3 = new THREE.Vector3(0, 1, 0);
    roof(T, [X0, HIGH + 0.12, Z0], [X0, HIGH + 0.12, Z1], [X1 + 0.3, LOW + 0.06, Z1], [X1 + 0.3, LOW + 0.06, Z0]);
    S.quad([X0, HIGH + 0.05, Z1], [X1 + 0.3, LOW, Z1], [X1 + 0.3, LOW, Z0], [X0, HIGH + 0.05, Z0], [0, 0], [0.9, 0], [0.9, 1.2], [0, 1.2], rgb('#8a6a48'));
    for (let i = 0; i < 8; i++) { const z = Z0 - 0.35 - i * 0.6; bar([X0, HIGH - 0.05, z], [X1 + 0.32, LOW - 0.1, z], 0.07); }
    bar([X1, LOW - 0.19, Z0], [X1, LOW - 0.19, Z1], 0.09); bar([X1, y - 0.2, -13.6], [X1, LOW - 0.2, -13.6], 0.08);
    R.wall(X0, Z1, X0, Z0, y - 0.6, HIGH + 0.1, 3.4, earth); R.wall(X1 + 0.1, Z1, X0, Z1, y - 0.6, LOW, 3.4, rubble, HIGH, y - 0.6); R.wall(X0, Z1 - 0.3, X1 + 0.1, Z1 - 0.3, y - 0.6, HIGH, 3.4, rubble, LOW, y - 0.6); R.wall(X1 + 0.1, Z1 - 0.3, X1 + 0.1, Z1, y - 0.6, LOW, 3.4, rubble);
    box(R, m, 4.35, y - 0.3, -10.35, 1.5, 1.75, 1.6, rubble, 3.4); box(S, m, 5.13, y + 0.7, -10.35, 0.12, 0.62, 0.62, stone); box(D, m, 5.2, y + 0.8, -10.35, 0.01, 0.38, 0.36, [0.02, 0.016, 0.014]); box(S, m, 5.25, y + 0.62, -10.35, 0.45, 0.08, 0.8, stone);
    for (let i = 0; i < 9; i++) bar([4.9 + (i % 3) * 0.1, y + 0.07 + Math.floor(i / 3) * 0.11, -11.5], [5.0 + (i % 3) * 0.1, y + 0.07 + Math.floor(i / 3) * 0.11, -12.1], 0.05);
    box(S, m, 4.0, y, -12.6, 0.55, 0.45, 0.9, stone); box(D, m, 4.0, y + 0.452, -12.6, 0.4, 0.004, 0.72, [0.04, 0.036, 0.03]);
    for (const z of [-13.35, -13.75]) bar([4.4, y, z], [3.45, y + 1.9, z], 0.03); for (let i = 1; i < 6; i++) bar([4.4 - i * 0.158, y + i * 0.316, -13.35], [4.4 - i * 0.158, y + i * 0.316, -13.75], 0.018);
    // the frame for the vine
    bar([8.9, y - 0.2, -13.4], [8.8, y + 2.7, -13.3], 0.08); bar([8.8, y + 2.6, -13.3], [8.4, y + 3.1, -9.6], 0.05); bar([X1, LOW, -13.5], [10.6, y + 2.75, -13.2], 0.05); bar([7.2, y + 2.4, -13.4], [7.0, y + 2.9, -9.6], 0.04); bar([8.8, y + 2.0, -13.3], [9.5, y + 2.6, -13.2], 0.035);
    box(S, m, 7.55, y - 0.3, -9.6, 1.5, 0.28 - y + 0.12 - 0.08, 0.55, stone); box(S, m, 7.55, y - 0.3, -9.95, 1.5, 0.3 - y - 0.18, 0.55, stone);
    for (const [x, z, r] of [[5.6, -9.8, 0.16], [6.7, -10.0, 0.15]]) P.prism(...[x, land(x, z), z], r * 0.75, r, r * 2, 10, 1, rgb('#b5613a'));
    const line = (...p) => { for (let i = 0; i + 3 < p.length; i += 2) world.addLine(...at(p[i], p[i + 1]), ...at(p[i + 2], p[i + 3])); };
    line(5.2, Z0, 5.2, -11.2, X0, -11.2); line(X0, Z0, X0, Z1, X1 + 0.1, Z1, X1 + 0.1, Z1 - 0.3); world.addCircle(...at(8.9, -13.4), 0.1); world.addCircle(...at(X1, -13.6), 0.1);
    g.add(S.mesh(materials.stone), R.mesh(materials.rubble), T.mesh(materials.tiles), P.mesh(materials.plain), D.mesh(materials.dark, false));
    const group = new THREE.Group();
    group.add(g, shrubs(world, [[9.6, -14.6, 1.0], [10.4, -13.6, 0.8], [6.0, -14.9, 0.6], [5.5, -9.9, 0.4]].map(([x, z, s]) => [...at(x, z), s]), materials));
    return group;
}

// In the garden of the museum: shutters over the arches, the side porch with its tiled floor, table, chairs and benches, and
// the arched door at its end
function garden(world, materials) {
    const { g, at } = place(world, [-137.64, 337.11], [-138.42, 327.78], 6.6), S = new Mesher(), O = new Mesher(), P = new Mesher(), D = new Mesher(), m = side(0, 0, 0);
    const brown = [0.2, 0.09, 0.05], sand = rgb('#e6cda0'), F = 0.08, wood = rgb('#6d4326');
    for (const x of [2.55, 6.65]) {
        const y = F + 4.25;
        plate(S, m, sheet(x - 0.75, x + 0.75, y - 0.05, y + 1.72, [rect(x, y, 1.1, 1.5)]), 0, 0.03, sand); box(S, m, x, y - 0.14, 0.06, 1.6, 0.12, 0.2, sand);
        box(D, m, x, y, -0.13, 1.1, 1.5, 0.02, [0.05, 0.03, 0.02]);
        for (const e of [-1, 1]) leaf(O, m, 'persiana', x + e * 0.275, y, 0.55, 1.5, -0.08, brown);
    }
    // --- side porch: x from the garden to the house, z from its end by the museum to the street
    const land = (x, z) => world.height(...at(x, z)) - g.position.y;
    for (let i = 0; i < 6; i++) { const a = 3.4 + i * 1.85, b = a + 1.85, c = (a + b) / 2; box(P, m, -0.2, Math.max(land(-2, c), land(1.6, c)) - 0.5, c, 3.7, 0.53, 1.86, i % 2 ? rgb('#8f4630') : rgb('#944a33')); }
    const y = Math.max(land(-2, 6), land(1.6, 6)) + 0.03, seat = (x, z, turn) => {
        const k = side(x, z, turn).setPosition(x, y, z);
        for (const s of [-1, 1]) { box(P, k, s * 0.2, 0, -0.19, 0.045, 0.98, 0.045, wood); box(P, k, s * 0.21, 0, 0.19, 0.045, 0.46, 0.045, wood); }
        box(P, k, 0, 0.42, 0, 0.45, 0.05, 0.43, rgb('#c2a064')); for (const h of [0.58, 0.74, 0.9]) box(P, k, 0, h, -0.19, 0.4, 0.06, 0.025, wood);
    };
    for (const z of [6.2, 8.2]) { box(P, m, -0.2, y + 0.7, z, 1.0, 0.05, 1.7, wood); for (const s of [-1, 1]) for (const e of [-1, 1]) box(P, m, -0.2 + s * 0.42, y, z + e * 0.75, 0.07, 0.7, 0.07, wood); for (const e of [-1, 1]) seat(-0.2 + e * 0.85, z, -e * Math.PI / 2); }
    for (let i = 0; i < 5; i++) seat(-1.75, 9.6 + i * 0.62, Math.PI / 2);
    const end = side(-1.4, 3.02, -0.21).setPosition(-1.4, 0, 3.02);
    D.add(new THREE.ShapeGeometry(new THREE.Shape(arch(0, 0.6, y, y + 1.55).getPoints(16))).translate(0, 0, 0.03), end, [0.09, 0.05, 0.032]);
    plate(S, end, (() => { const s = new THREE.Shape(arch(0, 0.78, y, y + 1.55).getPoints(16)); s.holes.push(arch(0, 0.6, y + 0.001, y + 1.55)); return s; })(), 0, 0.05, sand);
    for (const [z, w, h] of [[5.2, 0.6, 0.8], [6.4, 0.8, 0.6], [7.7, 0.5, 0.7]]) box(P, side(-2.2, z, Math.PI / 2), 0, y + 1.45, 0.02, w, h, 0.03, z > 6 && z < 7 ? rgb('#cfc8b8') : rgb('#6f6552'));
    world.addLine(...at(-0.7, 5.35), ...at(-0.7, 9.05)); world.addLine(...at(0.3, 5.35), ...at(0.3, 9.05)); world.addLine(...at(-0.7, 9.05), ...at(0.3, 9.05)); world.addLine(...at(-0.7, 5.35), ...at(0.3, 5.35));
    g.add(S.mesh(materials.stone), O.mesh(materials.openings, false), P.mesh(materials.plain), D.mesh(materials.dark, false));
    return g;
}

// Picture of glazed tiles: a portrait or the friar on his way, in blue and yellow. A sketch, not a copy.
function tiles(kind) {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 192; c.height = 288;
    g.fillStyle = '#f3efe2'; g.fillRect(0, 0, 192, 288);
    g.strokeStyle = '#d9b33f'; g.lineWidth = 7; g.strokeRect(9, 9, 174, 270);
    g.strokeStyle = '#4c78a8'; g.lineWidth = 3; g.strokeRect(18, 18, 156, 252);
    g.fillStyle = '#7fa0b8'; g.fillRect(22, 214, 148, 52);
    g.fillStyle = '#c9b36a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(36 + i * 30, 216, 20, 8 + i % 2 * 6, 0, 0, 7); g.fill(); }
    if (kind) {                                      // the friar, standing
        g.fillStyle = '#7a5a40'; g.beginPath(); g.moveTo(96, 92); g.lineTo(126, 128); g.lineTo(122, 236); g.lineTo(70, 236); g.lineTo(66, 128); g.fill();
        g.fillStyle = '#d8a884'; g.beginPath(); g.arc(96, 84, 13, 0, 7); g.fill();
        g.strokeStyle = '#efe6cc'; g.lineWidth = 3; g.beginPath(); g.moveTo(70, 170); g.lineTo(124, 170); g.moveTo(104, 170); g.lineTo(104, 222); g.stroke();
        g.strokeStyle = '#6b4a2e'; g.lineWidth = 4; g.beginPath(); g.moveTo(140, 90); g.lineTo(140, 236); g.stroke();
    } else {                                         // a portrait in a wreath
        g.strokeStyle = '#4e8a55'; g.lineWidth = 9; g.beginPath(); g.ellipse(96, 122, 52, 66, 0, 0, 7); g.stroke();
        g.fillStyle = '#e9d48a'; g.beginPath(); g.ellipse(96, 122, 46, 60, 0, 0, 7); g.fill();
        g.fillStyle = '#7a5a40'; g.beginPath(); g.ellipse(96, 162, 34, 22, 0, 0, 7); g.fill();
        g.fillStyle = '#d8a884'; g.beginPath(); g.ellipse(96, 116, 17, 23, 0, 0, 7); g.fill();
    }
    g.strokeStyle = 'rgba(120,130,130,0.35)'; g.lineWidth = 1.5;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * 48, 0); g.lineTo(i * 48, 288); g.stroke(); }
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * 48); g.lineTo(192, i * 48); g.stroke(); }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return new THREE.MeshLambertMaterial({ map });
}

// Placeta des Convent: a square stone pillar with a little domed roof, a picture of glazed tiles on each side under a
// tiled canopy, a ball and an iron cross on top; 3.3 m to the ball
function monument(world, materials) {
    const group = new THREE.Group(), [x, z] = [-67.05, 319], g = new THREE.Group();
    g.position.set(x, world.height(x, z), z);
    g.rotation.y = 0.32;                             // square with the street
    const S = new Mesher(), R = new Mesher(), T = new Mesher(), D = new Mesher(), o = side(0, 0, 0);
    const stone = rgb('#e3d8c6'), slab = rgb('#d2c3aa'), W = 1.2, EAVES = 2.4;
    R.box(0, -0.4, 0, 1.96, 0.72, 1.96, 2.4, rgb('#ddc49c'));
    S.box(0, 0.32, 0, 2.1, 0.08, 2.1, 4, slab);
    S.box(0, 0.4, 0, W, EAVES - 0.4, W, 4, stone);
    S.box(0, EAVES, 0, W + 0.2, 0.07, W + 0.2, 4, slab);
    // roof with hollow slopes, in rings
    const roofLine = [[0.68, 2.47], [0.6, 2.62], [0.46, 2.8], [0.28, 2.95], [0.12, 3.05], [0.06, 3.14]], q = Math.SQRT2;
    for (let i = 0; i + 1 < roofLine.length; i++) S.prism(0, roofLine[i][1], 0, roofLine[i][0] * q, roofLine[i + 1][0] * q, roofLine[i + 1][1] - roofLine[i][1], 4, 4, rgb('#cfc0a6'), Math.PI / 4, false);
    S.add(new THREE.SphereGeometry(0.11, 14, 10).translate(0, 3.22, 0), o, rgb('#c2ac8c'));
    D.box(0, 3.3, 0, 0.025, 0.72, 0.025, 1, IRON); D.box(0, 3.58, 0, 0.2, 0.025, 0.025, 1, IRON);
    D.add(new THREE.SphereGeometry(0.06, 8, 6).scale(1, 1.9, 0.4).translate(0, 4.02, 0), o, IRON);
    const pictures = [tiles(0), tiles(1)];
    for (let i = 0; i < 4; i++) {
        const m = new THREE.Matrix4().makeRotationY(i * Math.PI / 2).multiply(new THREE.Matrix4().makeTranslation(0, 0, W / 2));
        box(D, m, 0, 0.98, 0.005, 0.74, 1.08, 0.03, [0.09, 0.09, 0.085]);
        const p = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.98), pictures[i % 2]);
        p.position.set(0, 1.52, 0.024);
        p.applyMatrix4(m);
        g.add(p);
        roof(T, ...[[-0.46, 2.12, 0.2], [0.46, 2.12, 0.2], [0.46, 2.24, 0], [-0.46, 2.24, 0]].map(k => new THREE.Vector3(...k).applyMatrix4(m).toArray()));
        for (let k = -3; k <= 3; k++) T.add(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 6, 1, false, 0, Math.PI).rotateX(Math.PI / 2 - 0.5).translate(k * 0.13, 2.17, 0.12), m, TILE);
        // a curved bracket on each corner of the foot
        const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.5, 0); s.lineTo(0.5, 0.1); s.quadraticCurveTo(0.14, 0.12, 0.1, 0.5); s.lineTo(0, 0.5); s.closePath();
        S.add(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false, curveSegments: 6 }).translate(W / 2 * q - 0.06, 0.4, -0.07).rotateY(Math.PI / 4 + i * Math.PI / 2), o, stone, 4);
    }
    g.add(S.mesh(materials.stone), R.mesh(materials.rubble), T.mesh(materials.tiles), D.mesh(materials.dark, false));
    world.addCircle(x, z, 1.4);

    // trees, hedges and seats of the little square
    const palm = [-69.9, 326.3, 14.6], dark = [[-62.1, 316.8, 2.3, 15.4], [-64.3, 323, 2, 14], [-65.4, 320.6, 1.5, 9.2]], pine = [-73.6, 318.4, 2.7, 9.9];
    const round = [[-71.6, 313.5, 1.8, 4.4], [-73.8, 316.2, 1.4, 4.4], [-65.6, 310.8, 1.6, 4]];
    for (const [a, b] of [palm, ...dark, pine, ...round]) world.addCircle(a, b, 0.35);
    group.add(g, palmTrees(world, [palm], materials), conifers(world, dark, materials), araucaria(world, pine, materials), crowns(world, round, '#6f8f45', materials));
    const H = new Mesher(), K = new Mesher(), P = new Mesher();
    for (const [a, b, h] of [[[-74.9, 313.8], [-69.6, 312.1], 1.1], [[-74.9, 314.3], [-74, 317], 1.2], [[-66.8, 309.9], [-62.4, 308.6], 1.1]]) {
        gardenWall(world, H, a, b, h, 0.8, rgb('#5d7a3c'));
        world.addLine(...a, ...b);
    }
    for (const [a, b] of [[[-62.9, 310.6], [-61.5, 314.8]], [[-66.4, 325], [-63.9, 324.2]]]) gardenWall(world, K, a, b, 0.32, 0.3, rgb('#dcc6a2'));
    const beds = [[-62.1, 311.4, 0.45], [-61.8, 312.5, 0.5], [-61.4, 313.6, 0.45], [-65.4, 325.4, 0.45], [-68.6, 326.6, 0.6], [-67.2, 327, 0.5]];
    bench(P, -63.6, world.height(-63.6, 319.3), 319.3, 0.32 + Math.PI / 2);
    group.add(H.mesh(materials.leaves), K.mesh(materials.stone), P.mesh(materials.plain), shrubs(world, beds, materials));
    return group;
}
