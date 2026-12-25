// Three places that remember Fra Juníper Serra, modelled by hand from photographs: the garden wall of his museum in Carrer
// des Barracar Alt, the doorway of the house where he was born, and the monument of 1984 in Placeta des Convent with the
// trees around it. Places and heights come from the laser survey of 2024.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { place } from './landmarks.js';
import { araucaria, bench, conifers, crowns, gardenWall, palmTrees, shrubs } from './props.js';
import { V, arch, box, leaf, plate, rect, roof, sheet, side } from './shapes.js';

const IRON = [0.025, 0.028, 0.03], TILE = [1, 0.96, 0.93];

export function buildSerra(world, materials) {
    const group = new THREE.Group();
    group.add(museum(world, materials), birthplace(world, materials), monument(world, materials));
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
    for (let i = -5; i <= 5; i++) { const x = i * r / 5.02; box(D, m, GATE + x, 0.14, -0.1, i ? 0.018 : 0.05, high(x) - 0.14, 0.02, green); }
    for (let y = 0.4; y < 2.2; y += 0.26) { const w = y > spring ? Math.sqrt(r * r - (y - spring) ** 2) : r; box(D, m, GATE, y, -0.1, 2 * w, 0.018, 0.02, green); }
    box(D, m, GATE, 0.14, -0.1, 2 * r, 0.24, 0.025, green);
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
    line([0, 0], [LEN, 0]); line([0, -0.5], [LEN, -0.5]);
    for (const z of [-3.4, -7, -10.9]) world.addCircle(...at(WIDE, z), 0.3);
    g.add(R.mesh(materials.rubble), S.mesh(materials.stone), T.mesh(materials.tiles), D.mesh(materials.dark, false), P.mesh(materials.plain));

    const green1 = [[7.2, -2.6, 0.8], [10.9, -1.6, 0.9], [12.4, -2.2, 1.3], [12.3, -4.6, 1.5], [12, -7, 1.4], [10.6, -5.2, 0.8], [6.5, -5, 0.9], [6.2, -7.6, 0.8]];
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
    g.add(S.mesh(materials.stone), P.mesh(materials.plain), D.mesh(materials.dark, false));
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
