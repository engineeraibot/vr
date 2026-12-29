// The front of the theatre and the old railway station, modelled by hand from photographs. Heights and the lengths of the
// walls come from the laser survey of 2024.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { Facade } from './openings.js';
import { V, box, leaf, plate, rect, roof, sheet, side } from './shapes.js';

export function buildLandmarks(world, materials) {
    const group = new THREE.Group();
    group.add(theatre(world, materials), station(world, materials), terraces(world, materials));
    return group;
}

// Roof terraces that stick out over the street, on both sides of the taller stair of the corner house at the square in
// Carrer de l'Hospital
function terraces(world, materials) {
    const S = new Mesher(), M = new Mesher(), group = new THREE.Group(), b = world.data.buildings.find(k => k.id === 'f758fc35-37a3');
    if (!b) return group;
    for (const [part, wall] of [[0, 1], [2, 1]]) {
        const v = b.v[part], F = new Facade(v.pts[wall], v.pts[wall + 1], () => 0, 0, () => 0, 0);
        F.balcony(S, M, F.l / 2, v.t / 100 - 0.4, F.l - 0.3, 1, 's', rgb('#' + (world.facades.tones[b.id]?.[0] || 'eddcb4').replace('#', '')));
    }
    group.add(S.mesh(materials.plaster), M.mesh(materials.openings));
    return group;
}

// A group whose x axis runs along a wall from one corner to the other, seen from outside, with y = 0 on the ground at `mid`
export function place(world, from, to, mid) {
    const g = new THREE.Group(), angle = Math.atan2(from[1] - to[1], to[0] - from[0]), c = Math.cos(angle), s = Math.sin(angle);
    const at = (x, z) => [from[0] + x * c + z * s, from[1] - x * s + z * c];
    g.position.set(from[0], world.height(...at(mid, 1)), from[1]);
    g.rotation.y = angle;
    return { g, at };
}

function letters(text, w, h, colour, back) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = Math.round(1024 * h / w);
    const g = c.getContext('2d');
    if (back) { g.fillStyle = back; g.fillRect(0, 0, c.width, c.height); }
    g.fillStyle = colour;
    g.font = `600 ${c.height * 0.92}px "Avenir Next", Futura, "Century Gothic", Arial, sans-serif`;
    g.textBaseline = 'middle';
    // spread over the whole width
    const free = c.width * (back ? 0.9 : 1) - [...text].reduce((n, k) => n + g.measureText(k).width, 0), gap = free / (text.length - 1);
    let x = back ? c.width * 0.05 : 0;
    for (const k of text) { g.fillText(k, x, c.height * 0.54); x += g.measureText(k).width + gap; }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map, transparent: !back }));
}

// Teatre de Petra, es Quarter: the former barracks. The long front on Carrer des Sol stands as a skin before the wall
function theatre(world, materials) {
    const LEN = 44.31, MID = 22.87, { g, at } = place(world, [278.42, -34.47], [236.33, -20.62], MID);
    const P = new Mesher(), O = new Mesher(), D = new Mesher(), S = new Mesher(), m = side(0, 0, 0), Z = 0.03;
    const wall = rgb('#f6dfbd'), white = rgb('#f4f0ea'), foot = rgb('#e4b990'), rust = rgb('#4a2f28'), steel = [0.32, 0.31, 0.3], green = [0.06, 0.13, 0.1];
    const up = [2.7, 6.8, 10.8, 15.4, 19.3, MID + 0.05, 26.4, 30.3, 34.4, 38.4, 42], down = [2.8, 10.8, 15.4, 30.3, 34.4, 38.4, 42];
    const windows = [...up.map(x => [x, 5.35, 0.92, 1.8]), ...down.map(x => [x, 1.1, 0.95, 1.8])];
    const gate = [19.3, 26.48, 3.2], low = -0.9;
    plate(P, m, sheet(0, LEN, low, 7.8, [...windows.map(w => rect(...w)), rect((gate[0] + gate[1]) / 2, 0.02, gate[1] - gate[0], gate[2]), rect(6.85, 0.05, 1.6, 2.5)]), Z, 0.12, wall);
    const face = Z + 0.12;
    for (const [x, y, w, h] of windows) {
        leaf(O, m, 'persiana', x, y, w, h, Z + 0.05, y > 3 ? [0.05, 0.1, 0.13] : green);
        plate(P, m, sheet(x - w / 2 - 0.19, x + w / 2 + 0.19, y - 0.25, y + h + 0.2, [rect(x, y, w, h)]), face, 0.02, white);
        box(P, m, x, y - 0.06, face + 0.03, w + 0.1, 0.06, 0.08, white);
    }
    leaf(O, m, 'panelled', 6.85, 0.05, 1.6, 2.5, Z + 0.04, [0.16, 0.1, 0.07]);
    // band between the floors, rough foot, cornice
    box(P, m, LEN / 2 + 0.07, 3.85, face, LEN + 0.14, 0.32, 0.07, white);
    for (const [a, b] of [[0, 6.05], [7.65, gate[0]], [gate[1], LEN + 0.185]]) {
        const cuts = down.filter(x => x > a && x < b);
        box(P, m, (a + b) / 2, low, face, b - a, 0.84 - low, 0.07, foot);
        let x0 = a;
        for (const x of [...cuts, null]) { const x1 = x === null ? b : x - 0.68; if (x1 > x0) box(P, m, (x0 + x1) / 2, 0.84, face, x1 - x0, 0.23, 0.07, foot); x0 = x + 0.68; }
    }
    for (const [y, h, d] of [[7.75, 0.1, 0.08], [7.85, 0.12, 0.2], [7.97, 0.08, 0.3]]) box(P, m, (LEN + 0.15 + d) / 2, y, Z + d / 2 + 0.06, LEN + 0.15 + d, h, d + 0.12, y > 7.9 ? rgb('#d8cbb8') : white);
    // parapet: higher between the outer pilasters, with a low arch in the middle
    const X = [17.55, 21.18, 24.56, 28.2];
    box(P, m, LEN / 2 + 0.05, 8.05, Z - 0.05, LEN + 0.1, 0.62, 0.24, wall);
    box(P, m, LEN / 2 + 0.065, 8.62, Z - 0.05, LEN + 0.13, 0.06, 0.3, rgb('#d8c4a4'));
    for (const [a, b] of [[X[0], X[1]], [X[2], X[3]]]) {
        box(P, m, (a + b) / 2, 8.05, Z - 0.03, b - a, 0.95, 0.24, wall);
        box(P, m, (a + b) / 2, 8.93, Z, b - a, 0.17, 0.34, white);
    }
    const bow = y => { const s = new THREE.Shape([V(X[1], 8.05), V(X[2], 8.05), V(X[2], y)]); s.quadraticCurveTo(MID, y + 0.62, X[1], y); s.closePath(); return s; };
    plate(P, m, bow(9.42), Z - 0.15, 0.27, white);
    plate(P, m, bow(9.22), Z + 0.1, 0.06, wall);
    for (const [i, x] of X.entries()) {
        const t = i % 3 ? 9.62 : 9.22;
        box(P, m, x, 7.3, face + 0.06, 0.5, 0.46, 0.14, white);
        box(P, m, x, 7.76, face + 0.1, 0.72, 0.34, 0.36, white);
        box(P, m, x, 8.08, Z + 0.06, 0.52, 0.12, 0.42, white);
        box(P, m, x, 8.2, Z + 0.05, 0.4, t - 8.2, 0.34, white);
        for (const d of [-0.09, 0, 0.09]) box(D, m, x + d, 8.4, Z + 0.222, 0.025, t - 8.65, 0.006, rgb('#c9bfb4'));
        box(P, m, x, t, Z + 0.06, 0.52, 0.08, 0.42, white);
        P.add(new THREE.CylinderGeometry(0.21, 0.21, 0.34, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(x, t + 0.08, Z + 0.06), m, white, 4);
    }
    // entrance: rusty steel leaves on either side, the two halves of the grille folded back over them, a glass canopy.
    // What lies behind is in theatre_inside.js.
    const [a, b, top] = gate, l0 = 21.13, l1 = 24.67, red = rgb('#a3231f'), bars = [0.1, 0.085, 0.08];
    for (const [p, q] of [[a, l0], [l1, b]]) {
        box(S, m, (p + q) / 2, 0.02, Z + 0.1, q - p, top, 0.06, rust);
        for (const y of [0.25, 1.26, 2.24]) box(D, m, (p + q) / 2, y, Z + 0.131, q - p, 0.012, 0.004, [0.02, 0.012, 0.01]);
        for (const x of [p + 0.05, q - 0.05]) box(D, m, x, 0.02, Z + 0.19, 0.07, top - 0.05, 0.05, bars);
        for (const y of [0.03, top - 0.09]) box(D, m, (p + q) / 2, y, Z + 0.19, q - p - 0.1, 0.07, 0.05, bars);
        for (let x = p + 0.18; x < q - 0.1; x += 0.14) box(D, m, x, 0.05, Z + 0.19, 0.014, top - 0.1, 0.014, bars);
        for (let y = 0.2; y < top - 0.1; y += y > 0.8 && y < 1.1 ? 0.06 : 0.14) box(D, m, (p + q) / 2, y, Z + 0.19, q - p - 0.1, 0.014, 0.014, bars);
    }
    // red ironwork beside the gate: a line that runs down from the name, a sun and a mask; the sign on the right leaf
    const iron = (pts, z = face) => plate(D, m, new THREE.Shape(pts.map(([x, y]) => V(x, y))), z, 0.03, red);
    box(D, m, 19.5, 4.7, face + 0.02, 1.25, 0.06, 0.03, red); box(D, m, 18.88, 3.55, face + 0.02, 0.07, 1.2, 0.03, red); box(D, m, 18.74, 3.55, face + 0.02, 0.025, 1.08, 0.03, red); box(D, m, 19.45, 4.62, face + 0.02, 1.4, 0.02, 0.03, red);
    for (const [y, r] of [[3.18, 0.06], [2.86, 0.09], [1.72, 0.065], [1.57, 0.05], [1.45, 0.035]]) D.add(new THREE.CylinderGeometry(r, r, 0.05, 12).rotateX(Math.PI / 2).translate(18.7, y, face + 0.025), m, red);
    for (let i = 0; i < 9; i++) { const t = i / 9 * Math.PI * 2, p = (r, o) => [18.7 + Math.sin(t + o) * r, 2.86 + Math.cos(t + o) * r]; iron([p(0.1, -0.25), p(0.27, 0), p(0.1, 0.25)]); }
    iron([[18.43, 2.45], [18.48, 2.62], [18.62, 2.68], [18.78, 2.6], [18.86, 2.48], [18.93, 2.55], [18.95, 2.66], [19.0, 2.5], [18.95, 2.33], [18.88, 2.26], [18.82, 2.0], [18.66, 1.82], [18.52, 2.02], [18.45, 2.26]]);
    for (const [x, y, w, h] of [[18.6, 2.3, 0.16, 0.02], [18.79, 2.3, 0.12, 0.02], [18.7, 2.06, 0.013, 0.24], [18.7, 2.0, 0.14, 0.018], [18.66, 2.42, 0.36, 0.014]]) box(D, m, x, y, face + 0.035, w, h, 0.004, wall);
    box(D, m, 18.62, 1.27, face + 0.02, 0.07, 0.22, 0.03, red); box(D, m, 18.95, 1.24, face + 0.02, 0.7, 0.07, 0.03, red); box(D, m, 18.42, 1.38, face + 0.02, 0.1, 0.17, 0.03, red);
    iron([[25.26, 2.16], [25.9, 2.1], [26.08, 2.14], [26.07, 1.95], [25.92, 1.76], [25.78, 1.72], [25.78, 1.42], [25.6, 1.42], [25.6, 1.86], [25.78, 1.92], [25.86, 2.0], [25.28, 1.96]], Z + 0.215);
    const c0 = 17.95, c1 = 27.95;
    for (const [y, z] of [[3.3, 1.15], [3.46, 0.16]]) box(D, m, (c0 + c1) / 2, y, z, c1 - c0, 0.07, 0.06, [0.05, 0.045, 0.045]);
    for (let i = 0; i <= 15; i++) D.add(new THREE.BoxGeometry(0.05, 0.05, 1.1).rotateX(0.15).translate(c0 + (c1 - c0) * i / 15, 3.43, 0.68), m, [0.05, 0.045, 0.045]);
    D.add(new THREE.BoxGeometry(c1 - c0, 0.015, 1.05).rotateX(0.15).translate((c0 + c1) / 2, 3.47, 0.67), m, [0.5, 0.56, 0.54]);
    box(S, m, MID, -0.4, 0.95, 9.2, 0.42, 1.9, rgb('#b8ab9a'));
    flank(world, at, { LEN, Z, P, D, m, wall, white, foot });
    const sign = letters('TEATRE DE PETRA', 5.95, 0.4, '#4d2a26');
    sign.position.set(22.9, 4.58, face + 0.03);
    const plaque = letters('ES QUARTER', 1.45, 0.26, '#efe6dc', '#4d2a26');
    plaque.position.set(22.95, 4.02, face + 0.09);
    g.add(P.mesh(materials.plaster), O.mesh(materials.openings), D.mesh(materials.dark, false), S.mesh(materials.stone), sign, plaque);
    return g;
}

// The side of the theatre on Carrer de Monterrei, with the white corner stones it shares with the front: two blind windows
// near the corner, two wide arched doors, rain pipes, and the cornice and parapet of the front all along.
function flank(world, at, { LEN, Z, P, D, m, wall, white, foot }) {
    const L = 30.18, face = Z + 0.12, w = side(LEN, 0, Math.PI / 2 - 0.017), low = -0.9, cream = rgb('#ecd2ae');
    const brown = rgb('#442f27'), seam = rgb('#261712'), black = [0.03, 0.03, 0.03];
    const ground = s => world.height(...at(LEN + 0.4, -s)) - world.height(...at(22.87, 1));
    const base = s => 1.07 + s * 0.005;                                     // top of the rough foot
    // [middle, half width, top of the opening; half width and top of the white frame; middle and half width of the doorway]
    const doors = [[8.37, 1.88, 2.68, 2.46, 3.16, 8.37, 0.9], [26.85, 1.65, 2.82, 2.15, 3.28, 26.85, 0.93]];
    // flat arch, with a doorway [middle, half width, foot] below it
    const bow = (P, x, r, y, top, [d, h, g] = []) => {
        P.moveTo(x - r, y);
        P.absellipse(x, y, r, top - y, Math.PI, 0, true);
        if (h) for (const k of [[d + h, y], [d + h, g], [d - h, g], [d - h, y]]) P.lineTo(...k);
        P.lineTo(x - r, y);
        return P;
    };
    const windows = [[2.55, 5.44, 1.0, 1.86], [2.56, 1.08, 1.03, 2.0]];
    const holes = [...windows.map(k => rect(...k)), ...doors.map(([x, r, top, , , d, h]) => bow(new THREE.Path(), x, r, base(x), top, [d, h, ground(x)]))];
    plate(P, w, sheet(-0.15, L, low, 7.8, holes), Z, 0.12, wall);
    for (const [x, y, a, b] of windows) {
        plate(P, w, sheet(x - a / 2, x + a / 2, y, y + b), Z, 0.03, wall);
        plate(P, w, sheet(x - a / 2 - 0.21, x + a / 2 + 0.21, y - (y > 3 ? 0.34 : 0.05), y + b + 0.2, [rect(x, y, a, b)]), face, 0.045, white);
    }
    box(D, w, 2.42, 1.08, Z + 0.04, 0.35, 1.52, 0.02, black);               // a slit in the lower one, with a bar
    box(D, w, 2.42, 1.08, Z + 0.07, 0.025, 1.52, 0.025, [0.2, 0.19, 0.18]);
    // foot of rough render, left open at the doors
    let from = -0.15;
    for (const to of [...doors.map(k => k[5] - k[6]), L]) {
        plate(P, w, new THREE.Shape([V(from, low), V(to, low), V(to, base(to)), V(from, base(from))]), face - 0.01, 0.045, foot);
        const next = doors.find(k => k[5] - k[6] === to);
        if (next) from = next[5] + next[6];
    }
    for (const [x, r, top, R, Top, d, h] of doors) {
        const y = base(x), g = ground(x), frame = bow(new THREE.Shape(), x, R, y, Top);
        frame.holes.push(bow(new THREE.Path(), x, r, y, top));
        plate(P, w, frame, face, 0.03, white);
        plate(D, w, bow(new THREE.Shape(), x, r + 0.02, y - 0.03, top + 0.02), Z + 0.01, 0.03, brown);
        box(D, w, d, g - 0.1, Z + 0.03, h * 2, top - 0.5 - g, 0.05, brown);
        for (const k of [-h + 0.02, 0, h - 0.02]) box(D, w, d + k, g, Z + 0.057, 0.018, top - 0.6 - g, 0.006, seam);
        box(D, w, d, top - 0.6, Z + 0.057, h * 2, 0.018, 0.006, seam);
        box(D, w, d + 0.09, g + 1.0, Z + 0.08, 0.04, 0.2, 0.05, black);
        for (const k of [-0.07, 0.07]) box(D, w, x + k, Top - 0.1, face + 0.09, 0.09, 0.13, 0.12, black);
        box(D, w, x, Top - 0.06, face + 0.03, 0.18, 0.05, 0.06, black);
    }
    box(D, w, 29.4, 0.75, face + 0.045, 0.3, 0.22, 0.02, [0.2, 0.17, 0.13]);
    box(P, w, 2.4, 3.85, face, 5.1, 0.35, 0.07, white);
    for (const [y, h, d] of [[7.75, 0.1, 0.08], [7.85, 0.12, 0.2], [7.97, 0.08, 0.3]]) box(P, w, L / 2, y, Z + d / 2 + 0.06, L + 2 * Z, h, d + 0.12, y > 7.9 ? rgb('#d8cbb8') : white);
    box(P, w, L / 2 + 0.07, 8.05, Z - 0.05, L - 0.14, 0.62, 0.24, wall);
    box(P, w, L / 2 + 0.07, 8.62, Z - 0.05, L - 0.14, 0.06, 0.3, rgb('#d8c4a4'));
    // corner stones, long and short in turn on both faces
    const n = 15, h = (7.75 - 1.07) / n;
    for (let i = 0; i < n; i++) {
        const y = 1.07 + i * h, a = i % 2 ? 0.43 : 0.62, b = i % 2 ? 0.62 : 0.43, C = LEN + 0.15;
        box(P, m, C + 0.05 - (a + 0.05) / 2, y + 0.012, face + 0.025, a + 0.05, h - 0.024, 0.05, white);
        box(P, w, -0.15 + b / 2, y + 0.012, face + 0.025, b, h - 0.024, 0.05, white);
        box(P, m, a / 2, y + 0.012, face + 0.025, a, h - 0.024, 0.05, white);
    }
    // rain pipes and the cable that comes in from the street
    const tube = (M, k, a, b, r, col) => {
        const A = new THREE.Vector3(...a), dir = new THREE.Vector3(...b).sub(A), l = dir.length();
        M.add(new THREE.CylinderGeometry(r, r, l, 8, 1).translate(0, l / 2, 0)
            .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())).translate(...a), k, col);
    };
    const O = face + 0.09;
    for (const [s, y] of [[5.05, 7.6], [15.6, 7.78], [24.3, 7.2], [30.0, 7.78]]) tube(P, w, [s, ground(s), O], [s, y, O], 0.05, cream);
    tube(P, w, [5.05, 6.88, O], [9.6, 7.68, O], 0.05, cream);
    tube(P, w, [24.3, 7.18, O], [22.2, 7.7, O], 0.05, cream);
    tube(P, m, [36.6, -0.4, O], [36.6, 7.78, O], 0.05, cream);
    const wire = [[44.2, 5.2], [44.05, 4.9], [43.98, 4.2], [43.8, 3.83], [40, 3.81], [36.6, 3.83], [32, 3.81], [28.3, 3.83]];
    for (let i = 1; i < wire.length; i++) tube(D, m, [...wire[i - 1], face + 0.08], [...wire[i], face + 0.08], 0.015, black);
    // parking place for people with a disability
    const s = 19.5, g = ground(s), blue = rgb('#1f55b0'), z = 1.3;
    tube(D, w, [s, g - 0.1, z], [s, g + 2.75, z], 0.03, [0.55, 0.56, 0.56]);
    const board = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(s, 0, z).premultiply(w);         // seen by who drives up the street
    box(D, board, 0, g + 2.15, 0.04, 0.42, 0.6, 0.02, blue);
    const chair = (pts, t = 0.045) => pts.slice(1).forEach((q, i) => tube(D, board, [pts[i][0], g + 2.45 + pts[i][1], 0.052], [q[0], g + 2.45 + q[1], 0.052], t / 2, [0.9, 0.9, 0.9]));
    chair([[-0.03, 0.12], [-0.02, -0.03], [0.08, -0.03], [0.12, -0.16]]);
    chair([[-0.06, 0.02], [-0.11, -0.06], [-0.09, -0.15], [0, -0.18], [0.07, -0.12]], 0.03);
    box(D, board, -0.03, g + 2.6, 0.052, 0.06, 0.06, 0.01, [0.9, 0.9, 0.9]);
}

// S'Estació, the station of 1879, now an arts centre: two floors of rubble with dressed corners and frames, three
// openings on each floor of the long sides, and the outhouse beside it. The far gable is not on any photo.
function station(world, materials) {
    if (!world.data.buildings.some(b => b.k === 'station')) return new THREE.Group();
    const LEN = 12.2, DEEP = 6.62, EAVES = 6.75, RIDGE = 8.1;
    // the survey map has it 0.75 m further from the street than the laser
    const U = [0.569, 0.822], W = [-0.822, 0.569], o = [354.73 + W[0] * 0.75, -70.62 + W[1] * 0.75];
    const { g, at } = place(world, o, [o[0] + U[0] * LEN, o[1] + U[1] * LEN], LEN / 2);
    const R = new Mesher(), S = new Mesher(), O = new Mesher(), T = new Mesher(), D = new Mesher();
    const rubble = rgb('#f3e3c4'), stone = rgb('#ecd3ab'), trim = rgb('#d6bd98'), black = [0.025, 0.024, 0.022], brown = [0.3, 0.14, 0.09], pale = [0.62, 0.6, 0.55];
    const front = side(0, 0, 0), right = side(LEN, 0, Math.PI / 2), back = side(LEN, -DEEP, Math.PI), left = side(0, -DEEP, -Math.PI / 2);
    // stones long and short in turn beside an opening or on a corner
    const jamb = (m, x, dir, y0, y1, a, b, z = 0) => { for (let y = y0, i = 0; y < y1 - 0.05; y += 0.36, i++) { const w = i % 2 ? a : b; box(S, m, x + dir * w / 2, y, z, w, Math.min(0.35, y1 - y), 0.05, stone); } };
    const opening = (m, x, y, w, h, kind) => {
        jamb(m, x - w / 2, -1, y, y + h, 0.3, 0.42); jamb(m, x + w / 2, 1, y, y + h, 0.3, 0.42);
        box(S, m, x, y + h, 0, w + 0.84, 0.36, 0.05, stone);
        if (y > 0.5) box(S, m, x, y - 0.24, 0.08, w + 0.86, 0.22, 0.24, trim);
        else box(S, m, x, -0.4, 0.1, w + 0.3, 0.44, 0.4, trim);
        if (kind === 'glass') {
            box(D, m, x, y, -0.2, w, h, 0.03, black);
            for (const e of [-1, 1]) leaf(O, m, 'planks', x + e * w * 0.36, y, w * 0.28, h, -0.17, [0.26, 0.17, 0.11]);
        } else { box(D, m, x, y, -0.2, w, h, 0.03, black); leaf(O, m, 'planks', x, y, w, h, -0.16, kind); }
    };
    const wall = (m, l, list, gable) => {
        const s = gable ? new THREE.Shape([V(0, -1), V(l, -1), V(l, EAVES), V(l / 2, RIDGE - 0.05), V(0, EAVES)]) : sheet(0, l, -1, EAVES);
        s.holes.push(...list.map(([x, y, w, h]) => rect(x, y, w, h)));
        plate(R, m, s, -0.3, 0.3, rubble, 2.4);
        jamb(m, 0, 1, -0.6, EAVES - 0.2, 0.42, 0.62); jamb(m, l, -1, -0.6, EAVES - 0.2, 0.62, 0.42);
        for (const k of list) opening(m, ...k);
    };
    const X = [2.4, 6.1, 9.8], upper = X.map(x => [x, 5.0, 0.72, 1.3, 'glass']);
    wall(front, LEN, [...upper, [X[0], 1.3, 0.75, 1.75, brown], [X[1], 0.08, 1.4, 2.97, brown], [X[2], 1.3, 0.75, 1.75, brown]]);
    wall(back, LEN, [...upper, ...X.map(x => [x, 0.08, 1.15, 2.95, pale])]);
    wall(left, DEEP, [[DEEP / 2 + 0.1, 4.55, 0.62, 1.4, 'glass']], true);
    wall(right, DEEP, [[DEEP / 2 - 0.1, 4.55, 0.62, 1.4, 'glass']], true);
    box(S, front, X[1], 3.62, 0.03, 0.42, 0.42, 0.06, trim);
    box(S, back, X[1], 3.55, 0.03, 0.75, 0.45, 0.06, trim);
    for (const m of [front, back]) box(S, m, LEN / 2, EAVES - 0.2, 0.05, LEN, 0.16, 0.12, trim);
    // saddle roof with its ridge along the house; two chimneys
    const saddle = (x0, x1, z0, z1, e, r, over, m4) => {
        const k = (z0 + z1) / 2, f = (r - e) / (z1 - k), low = e - over * f + 0.05, q = p => (m4 ? new THREE.Vector3(...p).applyMatrix4(m4).toArray() : p);
        roof(T, ...[[x0 - over, low, z1 + over], [x1 + over, low, z1 + over], [x1 + over, r + 0.05, k], [x0 - over, r + 0.05, k]].map(q));
        roof(T, ...[[x0 - over, low, z0 - over], [x1 + over, low, z0 - over], [x1 + over, r + 0.05, k], [x0 - over, r + 0.05, k]].map(q));
        for (const z of [z1 + over, z0 - over]) {             // the underside, seen from the street
            const p = [[x0 - over, low, z], [x1 + over, low, z], [x1 + over, r + 0.03, k], [x0 - over, r + 0.03, k]].map(q);
            if (z > k) p.reverse();
            S.quad(...p, [0, 0], [3, 0], [3, 1], [0, 1], trim.map(v => v * 0.7));
        }
        for (const [z, y] of [[z1 + over, low], [z0 - over, low]]) for (const x of [x0 - over, x1 + over]) {        // thickness of the edges
            const l = Math.hypot(k - z, r + 0.05 - y), t = new THREE.Matrix4().makeRotationX(Math.atan2(r + 0.05 - y, z - k)).setPosition(x, (y + r + 0.05) / 2 - 0.05, (z + k) / 2);
            if (m4) t.premultiply(m4);
            S.add(new THREE.BoxGeometry(0.06, 0.08, l), t, trim, 4);
        }
        for (const z of [z1 + over - 0.03, z0 - over + 0.03]) S.add(new THREE.BoxGeometry(x1 - x0 + 2 * over, 0.08, 0.06).translate((x0 + x1) / 2, low - 0.05, z), m4 || new THREE.Matrix4(), trim, 4);
        S.add(new THREE.PlaneGeometry(x1 - x0 + 2 * over, over).rotateX(Math.PI / 2).translate((x0 + x1) / 2, low - 0.02, z1 + over / 2), m4 || new THREE.Matrix4(), trim, 4);
        S.add(new THREE.PlaneGeometry(x1 - x0 + 2 * over, over).rotateX(Math.PI / 2).translate((x0 + x1) / 2, low - 0.02, z0 - over / 2), m4 || new THREE.Matrix4(), trim, 4);
    };
    saddle(0, LEN, -DEEP, 0, EAVES, RIDGE, 0.42);
    for (const [x, z, h] of [[11.3, -DEEP / 2 + 0.3, 1.25], [5.6, -DEEP / 2 - 0.4, 0.55]]) {
        S.box(x, RIDGE - 0.4, z, 0.5, h + 0.4, 0.5, 4, trim);
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S.box(x + a * 0.2, RIDGE + h, z + b * 0.2, 0.1, 0.22, 0.1, 4, trim);
        S.box(x, RIDGE + h + 0.22, z, 0.62, 0.08, 0.62, 4, trim);
    }
    for (const x of [0.14, LEN - 0.14]) D.add(new THREE.CylinderGeometry(0.04, 0.04, EAVES, 7).translate(x, EAVES / 2 - 0.1, 0.09), front, [0.12, 0.11, 0.1]);

    // the outhouse, across the end of the garden: its door looks to the railway, a small window to the north-west
    const local = (x, z) => { const p = [x - o[0], z - o[1]]; return [p[0] * U[0] + p[1] * U[1], p[0] * W[0] + p[1] * W[1]]; };
    const [hx, hz] = local(352, -83.47), w = 3.1, l = 4.5, e = 2.55, r = 3.35, y0 = world.height(352, -83.47) - g.position.y;
    const M = t => new THREE.Matrix4().makeTranslation(hx, y0, hz).multiply(t);
    const far = M(side(w / 2, -l / 2, Math.PI)), near = M(side(-w / 2, l / 2, 0)), west = M(side(-w / 2, -l / 2, -Math.PI / 2)), east = M(side(w / 2, l / 2, Math.PI / 2));
    const end = holes => { const s = new THREE.Shape([V(0, -0.6), V(w, -0.6), V(w, e), V(w / 2, r), V(0, e)]); s.holes.push(...holes); return s; };
    plate(R, far, end([rect(w / 2, 0.05, 0.85, 2.05)]), -0.25, 0.25, rubble, 2.4);
    plate(R, near, end([rect(w / 2, 0.05, 0.85, 2.05)]), -0.25, 0.25, rubble, 2.4);
    plate(R, west, sheet(0, l, -0.6, e, [rect(l * 0.47, 1.6, 0.42, 0.5)]), -0.25, 0.25, rubble, 2.4);
    plate(R, east, sheet(0, l, -0.6, e, [rect(l * 0.62, 0.05, 0.8, 2.05)]), -0.25, 0.25, rubble, 2.4);
    for (const [m, n] of [[far, w], [near, w], [west, l], [east, l]]) { jamb(m, 0, 1, -0.4, e - 0.1, 0.35, 0.55); jamb(m, n, -1, -0.4, e - 0.1, 0.55, 0.35); }
    for (const m of [far, near]) opening(m, w / 2, 0.05, 0.85, 2.05, brown);
    opening(east, l * 0.62, 0.05, 0.8, 2.05, brown);
    box(D, west, l * 0.47, 1.6, -0.18, 0.42, 0.5, 0.03, black);
    const turn = M(new THREE.Matrix4().makeRotationY(Math.PI / 2));
    saddle(-l / 2, l / 2, -w / 2, w / 2, e, r, 0.35, turn);

    const line = (p, q) => world.addLine(...at(...p), ...at(...q));
    for (const [x0, x1, z0, z1] of [[0, LEN, -DEEP, 0], [hx - w / 2, hx + w / 2, hz - l / 2, hz + l / 2]]) { line([x0, z0], [x1, z0]); line([x1, z0], [x1, z1]); line([x1, z1], [x0, z1]); line([x0, z1], [x0, z0]); }
    g.add(R.mesh(materials.rubble), S.mesh(materials.stone), O.mesh(materials.openings, false), T.mesh(materials.tiles), D.mesh(materials.dark, false));
    return g;
}
