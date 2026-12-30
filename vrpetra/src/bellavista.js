// The health centre and the bar beside it at the start of Carrer de Bellavista, with their garden, the long white hall and the
// yard after them, the walls at Plaça de sa Creu and the white house at Carrer de na Pelada, after a video taken from a car in
// December 2026. The walls and roofs come from houses.js and their colours from finish.js; here are the openings, the arches of
// the bar and its black terrace, the railings, fences, garden walls and plants.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { bench, crowns, gardenWall, shrubs } from './props.js';
import { between, box, roof } from './shapes.js';
import { lay } from './station_square.js';
import { KERB, rng, toPoints } from './world.js';

const HEALTH = '275e156c-5678', BAR = '9280e025-0aaa', HALL = '5f327a43-9568', PINK = 'cb1ad39b-39cd';
const CREAM = rgb('#faecd6'), IRON = [0.045, 0.048, 0.055], NAVY = rgb('#1f2732'), BROWN = rgb('#4b2f22'), GLASS = rgb('#39434b'), GREEN = rgb('#1f4a38'), WHITE = rgb('#ecebe6'), GREY = rgb('#8b8f92'), WOOD = rgb('#55463b');
const STONE = rgb('#cbb291'), SLATE = rgb('#5c6066');

// Openings [middle, foot, width, height], metres from the left end of the wall and above the ground at its middle
const OPEN = {
    [`${HEALTH}/1/0`]: [[2.75, 4.2, 2.94, 1.34], [8.6, 4.24, 1.2, 1.3], [7.53, 1.62, 3.64, 0.97], [2.69, 0.04, 4.7, 2.96]],
    [`${HEALTH}/1/2`]: [[2.6, 4.2, 1.88, 1.33], [2.42, 1.52, 1.8, 1.0], [4.76, 1.5, 0.5, 1.02]],
    [`${HEALTH}/2/0`]: [[1.8, 1.5, 0.95, 1.0]],
    [`${HEALTH}/3/0`]: [[3.0, 1.62, 2.7, 1.02]],
    [`${PINK}/0/0`]: [[2.35, 5.0, 1.0, 1.35]],
};
// The arches of the bar, from the left end of the wall: [from, to, open or with a window]
const ARCHES = { [`${BAR}/1/2`]: [[2.25, 4.35, 0], [4.87, 6.97, 0], [7.45, 9.5, 1]], [`${BAR}/1/3`]: [[0.4, 2.4, 1], [2.9, 4.95, 0], [5.45, 7.45, 0]] };
const TOP = 2.5, FLOOR = 0.06, DEEP = 0.28;

function wall(world, key) {
    const [id, part, edge] = key.split('/'), P = world.data.buildings.find(b => b.id === id)?.v[part]?.pts;
    if (!P) return null;
    const p = P[edge], q = P[(+edge + 1) % P.length], y = world.height((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    return { ...between(p, q, y), y, p, q };
}

// Before the houses are built: the holes
export function openBellavista(world) {
    const cut = (key, list) => {
        const f = wall(world, key);
        if (!f) return;
        world.cutouts.set(key, () => list.map(o => ({ ...o, y0: f.y + o.y0, y1: f.y + o.y1, through: true })));
        world.handmade.add(key); world.exact.add(key);
    };
    for (const key in OPEN) cut(key, OPEN[key].map(([s, y, w, h]) => ({ a: s - w / 2, b: s + w / 2, y0: y, y1: y + h, rise: 0 })));
    for (const key in ARCHES) cut(key, ARCHES[key].map(([a, b, open]) => ({ a, b, y0: open ? FLOOR : 0.72, y1: TOP, rise: (b - a) / 2 })));
    // seen without any opening
    for (const key of [`${HEALTH}/1/1`, `${BAR}/1/1`, `${HALL}/0/3`, `${HALL}/0/4`, 'v910226/0/2']) cut(key, []);
    const canopy = world.data.buildings.find(b => b.id === 'v910209');
    if (canopy) canopy.v[0].own = true;
}

export function* buildBellavista(world, materials) {
    const group = new THREE.Group(), M = {};
    if (!wall(world, `${HEALTH}/1/0`) || !wall(world, `${BAR}/1/2`)) return group;
    for (const k of ['plaster', 'stone', 'rubble', 'plain', 'roofs', 'leaves']) M[k] = new Mesher();
    health(M, k => wall(world, k));
    const words = bar(M, world, k => wall(world, k));
    yield; garden(M, world);
    yield; yard(M, world);
    square(M, world);
    yield; corner(M, world); yield;
    group.add(plants(world, materials), words, M.streetName, ...M.roundSign, ...meshes(world), pavement(world));
    for (const k in materials) if (M[k] && !M[k].empty) group.add(M[k].mesh(materials[k], true));
    return group;
}

// The sides of an opening and what closes it, `d` deep
function niche({ plain }, m, [s, y, w, h], d, col, back = GLASS) {
    for (const e of [-1, 1]) box(plain, m, s + e * (w / 2 + 0.02), y, -d / 2, 0.04, h, d, col);
    box(plain, m, s, y - 0.04, -d / 2, w, 0.04, d, col); box(plain, m, s, y + h, -d / 2, w, 0.04, d, col);
    box(plain, m, s, y, -d - 0.02, w, h, 0.04, back);
}

// A window of brown wood: `n` panes under a row of `upper` low ones
function panes(M, m, o, n, upper, light) {
    const [s, y, w, h] = o, d = 0.14, z = -d + 0.03, cut = y + h * 0.68, bar = (x, yy, ww, hh) => box(M.plain, m, x, yy, z, ww, hh, 0.05, BROWN);
    niche(M, m, o, d, CREAM);
    for (let i = 0; i < n; i++) if (light && i % 2 !== light % 2) box(M.plain, m, s - w / 2 + w * (i + 0.5) / n, y, z - 0.03, w / n * 0.8, h, 0.01, rgb('#b9bcc0'));      // curtains
    for (const e of [-1, 1]) bar(s + e * (w / 2 - 0.035), y, 0.07, h);
    for (const yy of [y, cut, y + h - 0.07]) bar(s, yy, w, 0.07);
    for (let i = 1; i < n; i++) bar(s - w / 2 + w * i / n, y, 0.06, cut - y);
    for (let i = 1; i < upper; i++) bar(s - w / 2 + w * i / upper, cut, 0.06, y + h - cut);
    box(M.plain, m, s, y - 0.05, 0.02, w + 0.08, 0.05, 0.09, rgb('#c9a98a'));
}

// White boards or metal slats lying one over the other
function slats(M, m, o, n, col, dark) {
    const [s, y, w, h] = o;
    niche(M, m, o, 0.08, CREAM, dark);
    for (let i = 0; i < n; i++) M.plain.add(new THREE.BoxGeometry(w - 0.02, h / n * 0.86, 0.025).rotateX(-0.25).translate(s, y + (i + 0.5) * h / n, -0.03), m, col);
}

function health(M, on) {
    const { plain, roofs } = M, front = on(`${HEALTH}/1/0`), inner = on(`${HEALTH}/1/2`), step = on(`${HEALTH}/1/1`), low = on(`${HEALTH}/2/0`), wing = on(`${HEALTH}/3/0`);
    const [wide, single, roller, door] = OPEN[`${HEALTH}/1/0`], f = front.m;
    panes(M, f, wide, 6, 3, 1); panes(M, f, single, 2, 1, 1); slats(M, f, roller, 9, WHITE, rgb('#8d8f90'));
    {   // the glass front with its iron grilles, and the double door in it
        const [s, y, w, h] = door, a = s - w / 2, z = -0.16, line = y + 2.24, D = [1.42, 3.3];
        niche(M, f, door, 0.2, CREAM, rgb('#4a5357'));
        for (const x of [a + 0.04, a + D[0], a + D[1], a + w - 0.04]) box(plain, f, x, y, z, 0.08, h, 0.07, NAVY);
        for (const yy of [y, line, y + h - 0.08]) box(plain, f, s, yy, z, w, 0.08, 0.07, NAVY);
        for (const [x0, x1] of [[a, a + D[0]], [a + D[0], a + D[1]], [a + D[1], a + w]]) {
            const n = Math.round((x1 - x0) / 0.12);
            for (let i = 1; i < n; i++) box(plain, f, x0 + (x1 - x0) * i / n, y + 0.08, z + 0.03, 0.014, line - y - 0.1, 0.014, NAVY);
            for (const yy of [0.62, 1.12, 1.62]) box(plain, f, (x0 + x1) / 2, y + yy, z + 0.03, x1 - x0, 0.02, 0.02, NAVY);
            for (const yy of [0.24, 0.48]) box(plain, f, (x0 + x1) / 2, line + yy, z + 0.02, x1 - x0, 0.02, 0.02, NAVY);
        }
        for (let i = 1; i < 6; i++) box(plain, f, a + w * i / 6, line, z, 0.05, h - 2.3, 0.05, NAVY);
        box(plain, f, a + (D[0] + D[1]) / 2, y, z + 0.02, D[1] - D[0], 0.28, 0.05, NAVY); box(plain, f, a + (D[0] + D[1]) / 2, y, z + 0.02, 0.09, line - y, 0.05, NAVY);
    }
    box(plain, f, 5.4, 1.58, 0.015, 0.5, 0.3, 0.02, rgb('#e6d3a6')); box(plain, f, 5.4, 1.77, 0.027, 0.42, 0.05, 0.004, rgb('#4a3f31')); box(plain, f, 5.2, 1.3, 0.03, 0.09, 0.14, 0.05, rgb('#26282a'));
    lantern(M, f, -0.32, 3.1); lantern(M, f, 5.2, 2.75);
    // the face that stands back: window, louvres, a small barred window, a metal plate
    const g = inner.m, [upper, louvre, small] = OPEN[`${HEALTH}/1/2`];
    panes(M, g, upper, 4, 1, 0); slats(M, g, louvre, 10, rgb('#a9adae'), rgb('#26292b')); niche(M, g, small, 0.14, CREAM);
    for (const x of [-0.12, 0, 0.12]) box(plain, g, small[0] + x, small[1], -0.05, 0.02, small[3], 0.02, BROWN);
    for (const y of [small[1], small[1] + 0.35, small[1] + small[3] - 0.05]) box(plain, g, small[0], y, -0.07, small[2], 0.05, 0.03, BROWN);
    box(plain, g, 1.95, 2.8, 0.015, 0.62, 0.36, 0.03, rgb('#8f979b'));
    // gutter pipes at the corners
    for (const [m, s, h] of [[g, inner.l - 0.1, 7], [f, front.l - 0.12, 6.4], [low.m, 0.12, 3.2]]) box(plain, m, s, 0, 0.06, 0.09, h, 0.09, GREY);
    // the little building with tiles in the corner: a perforated window and a grey door
    {
        const m = step.m, W = step.l, out = 1.62, T = rgb('#f3ead8'), top = 2.72;
        // its front carries on the main front: from the corner towards the bar
        const n = f.clone().multiply(new THREE.Matrix4().makeTranslation(front.l, 0, 0));
        box(plain, n, out / 2, -0.4, -W / 2, out, top + 0.05, W, T);
        const at = (s, y, z) => new THREE.Vector3(s, y, z).applyMatrix4(n).toArray();
        roof(roofs, at(-0.02, top + 0.24, 0.16), at(out + 0.16, top - 0.1, 0.16), at(out + 0.16, top - 0.1, -W), at(-0.02, top + 0.24, -W));
        box(plain, n, out / 2, top - 0.35, 0.0, out, 0.3, 0.06, T);
        box(plain, n, 0.45, 1.15, 0.02, 0.72, 0.85, 0.05, rgb('#a3a8a9')); box(plain, n, 0.45, 1.25, 0.05, 0.3, 0.62, 0.01, rgb('#2c3033'));
        box(plain, n, 1.18, 0.02, 0.02, 0.62, 2.15, 0.05, rgb('#6f777c')); box(plain, n, 1.12, 0.05, 0.05, 0.36, 1.7, 0.01, rgb('#2f3437')); box(plain, n, 1.14, 1.2, 0.06, 0.12, 0.14, 0.01, rgb('#3d7fb6'));
        box(plain, m, W * 0.35, 2.95, 0.12, 0.34, 0.42, 0.2, rgb('#d9dcdc'));
    }
    // the low wing beside the bar: one leaf of the brown shutters is open against the wall
    const l = low.m, [win] = OPEN[`${HEALTH}/2/0`];
    niche(M, l, win, 0.14, CREAM);
    box(plain, l, 1.8, 1.5, -0.08, 0.05, 1.0, 0.04, WHITE); for (const x of [2.0, 2.12]) box(plain, l, x, 1.5, -0.04, 0.02, 1.0, 0.02, IRON);
    for (const s of [0.76, 1.3]) { box(plain, l, s, 1.5, 0.03, 0.5, 1.02, 0.04, rgb('#8a6a47')); for (let i = 0; i < 12; i++) box(plain, l, s, 1.55 + i * 0.078, 0.052, 0.42, 0.02, 0.008, rgb('#5e4630')); }
    slats(M, wing.m, OPEN[`${HEALTH}/3/0`][0], 9, WHITE, rgb('#8d8f90'));
}

// A lantern of iron and glass on a bracket
function lantern({ plain }, m, s, y) {
    box(plain, m, s, y - 0.05, 0.02, 0.1, 0.24, 0.04, rgb('#cbb89a')); box(plain, m, s, y + 0.05, 0.22, 0.04, 0.05, 0.42, IRON); box(plain, m, s, y + 0.1, 0.36, 0.04, 0.2, 0.04, IRON);
    plain.add(new THREE.CylinderGeometry(0.15, 0.08, 0.34, 4, 1).rotateY(Math.PI / 4).translate(s, y + 0.44, 0.36), m, rgb('#c9cdc4'));
    plain.add(new THREE.CylinderGeometry(0.03, 0.2, 0.17, 4, 1).rotateY(Math.PI / 4).translate(s, y + 0.69, 0.36), m, IRON);
}

// --- the bar: a gallery of round arches, a black awning with clear curtains before two of them
function bar(M, world, on) {
    const { plain, plaster } = M, east = on(`${BAR}/1/2`), north = on(`${BAR}/1/3`), PALE = rgb('#efdfc0');
    for (const f of [east, north]) {
        const m = f.m, list = ARCHES[`${BAR}/1/${f === east ? 2 : 3}`], y0 = f.y;
        for (const [a, b, open] of list) {
            const r = (b - a) / 2, c = (a + b) / 2, spring = TOP - r, foot = open ? FLOOR : 0.72;
            // the thickness of the wall all round, a moulding where the arch begins
            const ring = new THREE.Shape(); ring.moveTo(a - 0.03, foot - 0.02); ring.lineTo(b + 0.03, foot - 0.02); ring.lineTo(b + 0.03, TOP + 0.03); ring.lineTo(a - 0.03, TOP + 0.03); ring.closePath();
            const hole = new THREE.Path(); hole.moveTo(a, foot); hole.lineTo(a, spring); hole.absarc(c, spring, r, Math.PI, 0, true); hole.lineTo(b, foot); hole.closePath(); ring.holes.push(hole);
            plain.add(new THREE.ExtrudeGeometry(ring, { depth: DEEP, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, 0.006 - DEEP), m, CREAM);
            for (const s of [a, b]) box(plaster, m, s, spring - 0.09, -0.1, 0.16, 0.1, 0.3, PALE);
            if (open) continue;
            // a window with three panes, and glass in the round part
            const w = b - a, z = -0.2, pane = new THREE.Shape(); pane.moveTo(a, foot); pane.lineTo(a, spring); pane.absarc(c, spring, r, Math.PI, 0, true); pane.lineTo(b, foot); pane.closePath();
            plain.add(new THREE.ShapeGeometry(pane, 16).translate(0, 0, z - 0.03), m, GLASS);
            for (const [yy, h] of [[foot, 0.08], [spring - 0.05, 0.1]]) box(plain, m, c, yy, z, w, h, 0.07, BROWN);
            for (const s of [a + 0.04, a + w * 0.3, a + w * 0.66, b - 0.04]) box(plain, m, s, foot, z, 0.08, spring - foot, 0.07, BROWN);
            box(plain, m, c, foot - 0.05, 0.02, w + 0.16, 0.05, 0.14, PALE);
        }
        // heads of the beams under the eaves, lamps at the pillars
        const eave = 2.98;
        for (let s = 0.35; s < f.l; s += 0.83) box(plain, m, s, eave - 0.17, 0.2, 0.11, 0.15, 0.42, rgb('#3a2a20'));
        for (const s of f === east ? [4.6, 7.2, 9.7] : [2.65, 5.2, 7.8]) lantern({ plain }, m, s, 1.45);
    }
    // inside the porch at the corner: its floor, the two walls behind with doors of brown wood
    const p = north.m, back = -2.1;
    box(plaster, p, 1.3, 0, back / 2 - 0.1, 2.6, 0.05, -back, rgb('#b3aca0'));
    box(plain, p, 1.45, 0, back - 0.1, 2.9, 3.0, 0.08, CREAM); box(plain, p, 2.7, 0, back / 2, 0.08, 3.0, -back, CREAM); box(plain, p, 1.3, 2.75, back / 2, 2.8, 0.04, -back, CREAM);
    for (const [a, b] of [[0.45, 1.35], [1.5, 2.45]]) {
        const s = (a + b) / 2; box(plain, p, s, 0.05, back - 0.04, b - a, 2.15, 0.06, BROWN); box(plain, p, s, 0.22, back, b - a - 0.18, 1.85, 0.02, GLASS);
    }

    // the awning, along the first two arches from the south
    const a = -0.9, b = 4.57, out = 3.54, m = east.m, c = (a + b) / 2, L = b - a, H = 2.42, BLACK = rgb('#1d2430');
    box(plain, m, c, H, out / 2, L, 0.06, out, rgb('#dcdcd8'));
    box(plain, m, c, H - 0.55, out - 0.04, L, 0.63, 0.1, BLACK);
    for (const s of [a + 0.05, b - 0.05]) box(plain, m, s, H - 0.55, out / 2, 0.1, 0.63, out, BLACK);
    const low = s => world.height(...new THREE.Vector3(s, 0, out).applyMatrix4(m).toArray().filter((_, i) => i !== 1)) - east.y;
    for (const s of [a + 0.12, b - 0.12]) { box(plain, m, s, low(s) - 0.2, out - 0.12, 0.24, H - 0.55 - low(s) + 0.2, 0.24, WHITE); box(plain, m, s, 0, 0.12, 0.12, H - 0.5, 0.12, BLACK); }
    const curtain = (matrix, x0, x1, z) => {               // black below and round the edges, clear plastic between
        const s = (x0 + x1) / 2, w = x1 - x0;
        box(plain, matrix, s, -0.3, z, w, 0.42, 0.05, WHITE); box(plain, matrix, s, 0.12, z, w, 0.72, 0.05, rgb('#22252a'));
        for (const x of [x0 + 0.06, x1 - 0.06]) box(plain, matrix, x, 0.8, z, 0.12, H - 1.3, 0.05, rgb('#22252a'));
        box(plain, matrix, s, H - 0.72, z, w, 0.2, 0.05, rgb('#22252a'));
    };
    curtain(m, a + 0.24, b - 0.24, out - 0.1);
    const sideways = s => m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(s, 0, 0));
    curtain(sideways(b - 0.08), -out + 0.24, -0.9, 0); curtain(sideways(a + 0.08), -out + 0.24, -0.9, 0);
    const group = new THREE.Group(), clear = new THREE.MeshLambertMaterial({ color: '#dfe5e6', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
    const film = (matrix, x0, x1, z) => group.add(new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, H - 1.5).translate((x0 + x1) / 2, (0.84 + H - 0.66) / 2, z).applyMatrix4(matrix), clear));
    film(m, a + 0.3, b - 0.3, out - 0.1); film(sideways(b - 0.08), -out + 0.3, -1, 0); film(sideways(a + 0.08), -out + 0.3, -1, 0);
    const corners = [[a, out], [b, out], [b, 0.6]].map(([s, z]) => new THREE.Vector3(s, 0, z).applyMatrix4(m));
    corners.slice(1).forEach((q, i) => world.addLine(corners[i].x, corners[i].z, q.x, q.z));
    const back1 = new THREE.Vector3(a, 0, 0.2).applyMatrix4(m); world.addLine(back1.x, back1.z, corners[0].x, corners[0].z);
    group.add(...lettering(m, sideways(b), { a, b, out, y: H - 0.52 }));

    // steps of slate up to the terrace, tables and chairs
    const [s0, s1] = STEPS, up = line(world, FENCE, s0, s1), ground = world.height(...up.p);
    for (let i = 0; i < 3; i++) box(plain, up.m, up.l / 2, ground - 0.2 - up.y, -0.1 - i * 0.42 - 0.42, up.l, 0.2 + (i + 1) * 0.17, 0.9, i % 2 ? SLATE : SLATE.map(v => v * 1.08));
    for (const [s, z, dark] of [[5.9, 1.6, 0], [7.9, 1.5, 0], [10.9, 1.2, 1], [10.2, 3.1, 1]]) table(plain, m, s, z, dark ? rgb('#3b444c') : rgb('#8a7f70'), world, east.y);
    return group;
}

function table(plain, m, s, z, col, world, y) {
    const v = new THREE.Vector3(s, 0, z).applyMatrix4(m), g = world.height(v.x, v.z) - y;
    box(plain, m, s, g + 0.7, z, 0.8, 0.04, 0.8, rgb('#d8d6cf')); for (const e of [-1, 1]) for (const k of [-1, 1]) box(plain, m, s + e * 0.34, g, z + k * 0.34, 0.05, 0.7, 0.05, IRON);
    for (const [e, k] of [[-1, 0], [1, 0], [0, 1]]) {
        const cx = s + e * 0.72, cz = z + k * 0.72;
        box(plain, m, cx, g + 0.42, cz, 0.46, 0.06, 0.46, col); box(plain, m, cx + e * 0.21, g + 0.42, cz + k * 0.21, e ? 0.05 : 0.46, 0.46, k ? 0.05 : 0.46, col);
        for (const i of [-1, 1]) for (const j of [-1, 1]) box(plain, m, cx + i * 0.2, g, cz + j * 0.2, 0.04, 0.44, 0.04, col);
    }
    world.addCircle(v.x, v.z, 0.6);
}

// The name of the bar, drawn here
function lettering(front, side, { a, b, out, y }) {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 1024; c.height = 256;
    g.fillStyle = '#1d2430'; g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#e9e9e6'; g.textBaseline = 'middle'; g.font = '800 74px Verdana, Arial, sans-serif'; g.fillText('CA S’ESCOLANA', 14, 66, 470); g.font = '600 62px Verdana, Arial, sans-serif'; g.fillText('CAFETERIA · BAR', 540, 66, 470);
    g.font = '700 74px Verdana, Arial, sans-serif'; g.fillText('PA AMB OLI · BOCADILLOS', 60, 194, 900);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const material = new THREE.MeshLambertMaterial({ map });
    const strip = (m, x0, x1, z, v0, v1) => {
        const q = new THREE.PlaneGeometry(x1 - x0, 0.56), t = q.attributes.uv;
        for (let i = 0; i < 4; i++) t.setY(i, t.getY(i) ? v1 : v0);
        return new THREE.Mesh(q.translate((x0 + x1) / 2, y + 0.3, z).applyMatrix4(m), material);
    };
    return [strip(front, a + 0.1, b - 0.1, out + 0.02, 0.5, 1), strip(side, -out + 0.1, -0.2, 0.02, 0, 0.5)];
}

// --- the garden along the street. [x, north] from its south to its north end
const FENCE = [[-41.35, -647.3], [-40.92, -646.6], [-37.02, -636.43], [-33.3, -626.72], [-31.55, -621.4]], STEPS = [19.55, 22.4];
const flat = p => [p[0], -p[1]];

// The stretch of a line of points between two distances from its start
function cutLine(points, s0, s1) {
    const out = [], P = points.map(flat);
    let s = 0;
    for (let i = 0; i + 1 < P.length; i++) {
        const [p, q] = [P[i], P[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), at = t => [p[0] + (q[0] - p[0]) * t / l, p[1] + (q[1] - p[1]) * t / l];
        if (s + l > s0 && s < s1) { if (!out.length) out.push(at(Math.max(0, s0 - s))); out.push(at(Math.min(l, s1 - s))); }
        s += l;
    }
    return out;
}
const line = (world, points, s0, s1) => { const P = cutLine(points, s0, s1), p = P[0], q = P.at(-1), y = world.height(...p); return { ...between(p, q, y), y, p, q }; };

// The same line with a point at least every 6 m, so that what stands on it follows the ground without steps
const fine = P => P.slice(0, -1).flatMap((p, i) => { const q = P[i + 1], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }).concat([P.at(-1)]);

// Iron bars between four rails; every other bar is only as high as the lower half
function railing({ plain }, world, P, foot, high = 1.0) {
    P = fine(P);
    for (let i = 0; i + 1 < P.length; i++) {
        const [p, q] = [P[i], P[i + 1]], y0 = world.height(...p) + foot, y1 = world.height(...q) + foot, { m, l } = between(p, q, 0), n = Math.max(1, Math.round(l / 0.13));
        const slope = Math.atan2(y1 - y0, l), put = (y, t) => plain.add(new THREE.BoxGeometry(l / Math.cos(slope), t, t).rotateZ(slope).translate(l / 2, (y0 + y1) / 2 + y, 0), m, IRON);
        for (const k of [0.1, 0.4, 0.7, 1]) put(0.08 + (high - 0.08) * k, 0.028);
        for (let k = 0; k < n; k++) { const s = (k + 0.5) * l / n, y = y0 + (y1 - y0) * s / l; if (k % 2) box(plain, m, s, y + high * 0.36, 0, 0.016, high * 0.66, 0.016, IRON); else box(plain, m, s, y - 0.12, 0, 0.016, high * 0.62, 0.016, IRON); }
        world.addLine(...p, ...q);
    }
}

// Courses of big blocks, as thick as `w`
function blocks({ stone }, world, P, h, w, colour = STONE, name = 'blocks', long = [0.7, 1.15], row = 0.42) {
    const r = rng(name), n = Math.max(1, Math.round(h / row));
    P = fine(P);
    for (let i = 0; i + 1 < P.length; i++) {
        const [p, q] = [P[i], P[i + 1]], { m, l } = between(p, q, 0), y0 = world.height(...p), y1 = world.height(...q), g = s => y0 + (y1 - y0) * s / l;
        for (let k = 0; k < n; k++) for (let s = -r() * 0.4; s < l;) {
            const e = Math.min(l, s + long[0] + r() * (long[1] - long[0])), a = Math.max(0, s), y = g((a + e) / 2), t = 0.86 + r() * 0.26;
            if (e - a > 0.04) box(stone, m, (a + e) / 2, y + (k ? h * k / n : -0.5), 0, e - a - 0.012, h / n + (k ? 0 : 0.5) - 0.012, w - (k % 2) * 0.012, colour.map(v => Math.min(1, v * t)));
            s = e;
        }
        world.addLine(...p, ...q);
    }
}

// A gate pillar with a stone ball on it
function pillar({ plaster, stone, plain }, world, x, n, turn, high = 1.75, ball = true, col = rgb('#ead0a0')) {
    const y = world.height(x, -n), m = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, -n), OLD = rgb('#a69880');
    box(plaster, m, 0, -0.4, 0, 0.44, high + 0.4, 0.44, col);
    box(stone, m, 0, high, 0, 0.6, 0.13, 0.6, OLD);
    if (ball) {
        box(stone, m, 0, high + 0.13, 0, 0.42, 0.1, 0.42, OLD);
        stone.add(new THREE.CylinderGeometry(0.1, 0.18, 0.24, 12, 1).translate(0, high + 0.35, 0), m, OLD); stone.add(new THREE.SphereGeometry(0.235, 18, 12).translate(0, high + 0.66, 0), m, OLD);
    }
    world.addCircle(x, -n, 0.3);
}

function garden(M, world) {
    const { plain, plaster } = M, r = rng('garden'), turn = Math.atan2(-9.71, 3.72) * -1;
    const south = [1.75, STEPS[0]], north = [STEPS[1], 27.6];
    for (const [a, b] of [south, north]) { const P = cutLine(FENCE, a, b); blocks(M, world, P, a < 10 ? 0.5 : 0.36, 0.3, rgb('#b9a184'), 'foot' + a); railing(M, world, P, a < 10 ? 0.44 : 0.3, 0.98); }
    // the railing goes up along both sides of the steps
    for (const s of STEPS) { const l = line(world, FENCE, s, s + 0.5), q = new THREE.Vector3(0, 0, -1.35).applyMatrix4(l.m); railing(M, world, [l.p, [q.x, q.z]], 0.36, 0.95); }
    pillar(M, world, -40.98, -646.1, turn);
    // south of the way in: a curved railing beside it, then along the street and back along the car park
    pillar(M, world, -43.75, -653.1, turn); pillar(M, world, -46.62, -661.05, turn);
    const lower = [[-43.85, -653.5], [-46.45, -660.6]].map(flat);
    blocks(M, world, lower, 0.42, 0.34, rgb('#c3ad8b'), 'lower'); railing(M, world, lower, 0.38, 0.98);
    railing(M, world, [[-43.95, -653.2], [-45.0, -652.9], [-46.2, -652.75], [-47.6, -652.55]].map(flat), 0.05, 0.9);
    railing(M, world, [[-46.8, -660.75], [-49.0, -658.8], [-51.0, -656.5]].map(flat), 0.15, 0.95);

    // the bar's round bed of big blocks towards the square, with the tiles of the street name on its first stone
    const bed = [[-31.45, -621.1], [-30.4, -617.9], [-29.95, -615.9], [-30.15, -614.1], [-31.1, -612.7], [-32.6, -611.9], [-34.36, -611.89], [-39.15, -613.99]].map(flat);
    blocks(M, world, bed, 0.95, 0.3, rgb('#b5a48c'), 'bed', [0.5, 0.75], 0.47);
    const sign = between(bed[0], bed[1], world.height(...bed[0]));
    box(M.stone, sign.m, 0.35, 0.9, 0, 0.7, 0.14, 0.31, rgb('#c4ad8c')); box(plain, sign.m, 0.37, 0.5, 0.16, 0.56, 0.4, 0.02, rgb('#28324a')); box(plain, sign.m, 0.37, 0.515, 0.172, 0.53, 0.37, 0.01, rgb('#eceae2'));
    {
        const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 256; c.height = 180;
        g.fillStyle = '#efede5'; g.fillRect(0, 0, 256, 180); g.strokeStyle = '#c9c7bd'; for (const x of [85, 170]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 180); g.stroke(); } for (const y of [60, 120]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
        g.fillStyle = '#26345e'; g.textAlign = 'center'; g.font = 'italic 46px Georgia, serif'; g.fillText('Carrer', 150, 52); g.fillText('de', 140, 100); g.fillText('Bellavista', 132, 150);
        g.fillStyle = '#a5333a'; g.fillRect(24, 24, 24, 30);
        const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
        M.streetName = new THREE.Mesh(new THREE.PlaneGeometry(0.53, 0.37).translate(0.37, 0.7, 0.182).applyMatrix4(sign.m), new THREE.MeshLambertMaterial({ map }));
    }
    // a bust on a pale pedestal
    {
        const [x, z] = flat([-33.4, -615.6]), m = new THREE.Matrix4().makeRotationY(1.2).setPosition(x, world.height(x, z), z), BRONZE = rgb('#4c5a52');
        box(plain, m, 0, -0.2, 0, 0.55, 1.75, 0.5, rgb('#b4b8b6'));
        plain.add(new THREE.SphereGeometry(0.24, 14, 10).scale(1.1, 0.8, 0.62).translate(0, 1.72, 0), m, BRONZE); plain.add(new THREE.CylinderGeometry(0.07, 0.09, 0.16, 10).translate(0, 1.92, 0), m, BRONZE); plain.add(new THREE.SphereGeometry(0.125, 14, 12).scale(0.92, 1.2, 1).translate(0, 2.08, 0.02), m, BRONZE);
        world.addCircle(x, z, 0.4);
    }
    // a wooden post with cables at the tip, another in the garden, the sign of the crossing
    for (const [x, n, h] of [[-29.55, -614.6, 7.8], [-40.95, -643.3, 7.8]]) { const y = world.height(x, -n); plain.prism(x, y - 0.4, -n, 0.15, 0.1, h + 0.4, 8, 1, rgb('#6d5d4f')); world.addCircle(x, -n, 0.17); }

    // the little playground: a slide with a spotted dog, a red fruit, pickets round it, benches
    const l = line(world, FENCE, 1.5, 19), at = (s, d) => { const v = new THREE.Vector3(s - 1.5, 0, -d).applyMatrix4(l.m); return [v.x, v.z]; };
    const pickets = (P, h = 0.85) => { for (let i = 0; i + 1 < P.length; i++) {
        const [p, q] = [P[i], P[i + 1]], { m, l } = between(p, q, 0), n = Math.round(l / 0.135), g = s => world.height(p[0] + (q[0] - p[0]) * s / l, p[1] + (q[1] - p[1]) * s / l);
        for (let k = 0; k <= n; k++) { const s = k * l / n, post = k % 12 === 0; box(plain, m, s, g(s) - 0.1, 0, post ? 0.1 : 0.085, h + 0.1 + (post ? 0.16 : (r() - 0.5) * 0.04), post ? 0.1 : 0.02, WOOD.map(v => v * (0.85 + r() * 0.3))); }
        for (const y of [0.22, 0.62]) box(plain, m, l / 2, (g(0) + g(l)) / 2 + y, -0.03, l, 0.09, 0.03, WOOD);
        world.addLine(...p, ...q); } };
    pickets([at(3.3, 2.9), at(9.6, 2.9), at(9.9, 1.0)]);
    {
        const [x, z] = at(7.7, 1.35), m = l.m.clone().setPosition(x, world.height(x, z), z), RED = rgb('#b52b4a'), DOG = rgb('#f0f0ec'), INK = rgb('#1c1d1f');
        const slide = new THREE.BoxGeometry(2.1, 0.05, 0.42).rotateZ(0.72).translate(-0.95, 0.85, 0); plain.add(slide, m, RED);
        for (const e of [-1, 1]) plain.add(new THREE.BoxGeometry(2.15, 0.22, 0.03).rotateZ(0.72).translate(-0.98, 0.94, e * 0.22), m, RED);
        for (const e of [-1, 1]) {                             // the dog, sitting, cut out of a board on both sides of the ladder
            const s = new THREE.Shape(); [[-0.12, 0], [0.2, 0], [0.36, 0.12], [0.34, 0.7], [0.26, 1.15], [0.2, 1.4], [0.3, 1.75], [0.2, 2.05], [0.02, 2.12], [-0.14, 2.0], [-0.3, 1.78], [-0.24, 1.62], [-0.06, 1.56], [-0.12, 1.2], [-0.24, 0.8], [-0.1, 0.4]].forEach(([u, v], i) => i ? s.lineTo(u, v) : s.moveTo(u, v));
            plain.add(new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false }).translate(0.12, 0, e * 0.27), m, DOG);
            for (const [u, v, q] of [[0.02, 0.35, 0.05], [0.2, 0.55, 0.075], [0.02, 0.9, 0.07], [0.16, 1.1, 0.05], [0.02, 1.28, 0.055], [0.22, 0.9, 0.04], [0.12, 1.92, 0.045], [-0.16, 1.76, 0.03], [0.26, 1.7, 0.05], [0.25, 0.2, 0.06]])
                plain.add(new THREE.CylinderGeometry(q, q, 0.04, 14, 1).rotateX(Math.PI / 2).translate(0.12 + u, v, e * 0.28 + 0.012), m, INK);
        }
        for (let i = 0; i < 4; i++) box(plain, m, 0.42 - i * 0.06, 0.25 + i * 0.3, 0, 0.12, 0.03, 0.5, RED);
        world.addCircle(x, z, 0.5);
        const [u, w] = at(4.6, 1.2), f = l.m.clone().setPosition(u, world.height(u, w), w);
        for (const e of [-1, 1]) plain.add(new THREE.SphereGeometry(0.36, 16, 10).scale(1, 0.95, 0.12).translate(0, 0.42, e * 0.18), f, rgb('#c8303a'));
        plain.add(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 16, 1).rotateX(Math.PI / 2).translate(0.05, 0.42, 0.24), f, rgb('#2c9c77')); box(plain, f, 0, 0.3, 0, 0.5, 0.05, 0.36, rgb('#c8303a'));
    }
    // grass and weeds in the beds, over the paving of the block
    const grass = (P, col, lift = 0.02) => lay(world, M.leaves, P, rgb(col), 2.2, 0.6, KERB + lift);
    grass([at(1.9, 0.1), at(10, 0.1), at(10, 2.7), at(1.9, 2.3)], '#a9a864'); grass([at(10, 0.1), at(18.9, 0.1), at(18.9, 1.5), at(10, 1.7)], '#8f9a58');
    grass([[-43.95, -653.6], [-46.4, -660.4], [-48.9, -658.7], [-47.5, -652.75], [-45.2, -653.05]].map(flat), '#93a655');
    grass([...bed.slice(0, 7), flat([-35.2, -615.4]), flat([-33.4, -621.2])], '#7f7a4c');
    const face = Math.atan2(l.q[0] - l.p[0], l.q[1] - l.p[1]) - Math.PI / 2;
    for (const [s, d] of [[2.4, 2.7]]) { const [x, z] = at(s, d); bench(plain, x, world.height(x, z), z, face); world.addCircle(x, z, 0.6); }
    // the bar's round sign on a post of its own
    {
        const [x, z] = at(16.9, 0.75), m = l.m.clone().setPosition(x, world.height(x, z), z);
        plain.prism(x, world.height(x, z) - 0.2, z, 0.05, 0.04, 3.6, 10, 1, rgb('#1f3a33')); box(plain, m, 0, 0, 0, 0.2, 0.75, 0.2, rgb('#1f3a33'));
        for (const [q, d, c] of [[0.58, 0.14, '#17191c'], [0.53, 0.145, '#d9d9d5'], [0.51, 0.15, '#17191c']]) plain.add(new THREE.CylinderGeometry(q, q, d, 28, 1).rotateX(Math.PI / 2).translate(0, 2.95, 0), m, rgb(c));
        const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 256;
        g.fillStyle = '#17191c'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e4e4e0'; g.textAlign = 'center'; g.font = '800 34px Verdana, Arial, sans-serif'; g.fillText('CA S’ESCOLANA', 128, 128, 220); g.font = '600 24px Verdana, Arial, sans-serif'; g.fillText('CAFETERIA · BAR', 128, 164, 180);
        const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
        M.roundSign = [0, Math.PI].map(a => new THREE.Mesh(new THREE.CircleGeometry(0.5, 28).translate(0, 0, 0.08).rotateY(a).translate(0, 2.95, 0).applyMatrix4(m), new THREE.MeshLambertMaterial({ map })));
        world.addCircle(x, z, 0.15);
    }
    // two yuccas in the round bed
    for (const [x, n, h] of [[-35.4, -613.5, 1.5], [-34.2, -613.2, 1.0]]) {
        const y = world.height(x, -n); plain.prism(x, y - 0.2, -n, 0.12, 0.09, h + 0.2, 8, 1, rgb('#75654f'));
        for (let i = 0; i < 46; i++) {
            const g = new THREE.ConeGeometry(0.035, 0.75, 3, 1).scale(1, 1, 0.3).translate(0, 0.4, 0).rotateZ(-0.15 - (i / 46) * 1.75).rotateY(i * 2.4).translate(x, y + h, -n);
            plain.add(g, new THREE.Matrix4(), rgb('#4e6a3c').map(v => v * (0.8 + r() * 0.5)));
        }
    }
}

// --- the hall and its yard behind the green fence
const YARD = [[-47.95, -665.35], [-53.85, -681.0], [-58.3, -674.6]];
function yard(M, world) {
    const { plain, plaster, roofs } = M, P = YARD.map(flat);
    blocks(M, world, [P[1], P[0]], 0.62, 0.32, rgb('#b8a083'), 'yard', [1.1, 1.7], 0.62);
    gardenWall(world, plaster, P[2], P[1], 0.7, 0.24, rgb('#d9c7a6'));
    const east = wall(world, `${HALL}/0/3`), m = east.m;
    // an air duct with rust under it, and a small notice, near the corner of the car park
    const s = east.l - 1.0, y = 16.0 - east.y;
    box(plain, m, s, y + 2.78, 0.05, 0.56, 0.34, 0.12, rgb('#1d1c1b'));
    for (const [dx, h, k] of [[-0.12, 1.2, 0.8], [0.04, 1.9, 0.9], [0.16, 0.8, 0.75]]) box(plain, m, s + dx, y + 2.78 - h, 0.004, 0.12, h, 0.008, rgb('#c99a62').map(v => Math.min(1, v * (0.7 + k * 0.4))));
    box(plain, m, s - 1.15, y + 2.36, 0.015, 0.52, 0.3, 0.02, rgb('#e3e5e8')); box(plain, m, s - 1.15, y + 2.45, 0.027, 0.44, 0.07, 0.004, rgb('#9c3340'));
    // a low shelter with old tiles against the hall: a wall, posts and wire
    const c = [[-52.45, -671.9], [-54.0, -677.0]].map(flat), f = between(c[1], c[0], world.height(...c[0])), D = 2.35, T = rgb('#cdb394');
    box(plaster, f.m, f.l / 2, -0.3, -0.1, f.l, 0.95, 0.2, T); box(plaster, f.m, f.l - 0.1, -0.3, -D / 2, 0.2, 0.95, D, T); box(plaster, f.m, 0.1, -0.3, -D / 2, 0.2, 0.95, D, T);
    box(plain, f.m, f.l / 2, 0.65, -0.1, f.l + 0.06, 0.06, 0.28, rgb('#d9d0c0')); box(plain, f.m, f.l - 0.1, 0.65, -D / 2, 0.28, 0.06, D, rgb('#d9d0c0'));
    for (let i = 0; i < 5; i++) box(plain, f.m, 0.1 + (f.l - 0.2) * i / 4, 0.7, -0.1, 0.05, 0.85, 0.05, GREY);
    box(plain, f.m, f.l / 2, 1.5, -0.1, f.l, 0.06, 0.06, GREY); box(plain, f.m, f.l / 2, 0.7, -0.14, f.l - 0.2, 0.8, 0.01, rgb('#4c4f4e'));
    const at = (x, yy, z) => new THREE.Vector3(x, yy, z).applyMatrix4(f.m).toArray();
    roof(roofs, at(-0.2, 1.55, 0.25), at(f.l + 0.2, 1.55, 0.25), at(f.l + 0.2, 2.2, -D), at(-0.2, 2.2, -D));
    box(plain, f.m, f.l + 0.17, 1.5, 0, 0.05, 0.05, 0.05, WOOD);
    [c, [c[0], [c[0][0] - 2.2, c[0][1] - 0.8]]].forEach(([p, q]) => world.addLine(...p, ...q));
}

// Fences of green wire panels: [points, height of the foot, height of the panels]
const PANELS = [[[YARD[1], YARD[0]], 0.62, 2.35], [[YARD[2], YARD[1]], 0.7, 2.25], [[[-48.6, -667.2], [-53.2, -669.0]], 0.05, 1.9], [[[-50.9, -662.4], [-53.2, -669.0]], 0.05, 1.9]];
function meshes(world) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 64; c.height = 256;
    g.fillStyle = '#fff'; for (const x of [0, 16, 32, 48]) g.fillRect(x + 6, 0, 3, 256); for (const y of [20, 126, 148, 200]) g.fillRect(0, y, 64, 4);
    const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const N = new Mesher(), M = new Mesher();
    for (const [points, foot, high] of PANELS) {
        const [p, q] = points.map(flat), l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 2.5), at = k => { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; return [x, world.height(x, z) + foot, z]; };
        for (let k = 0; k <= n; k++) {
            const [x, y, z] = at(k); M.prism(x, y - 0.1, z, 0.032, 0.032, high + 0.16, 8, 1, GREEN);
            if (k === n) break;
            const [u, v, w] = at(k + 1), L = l / n / 0.2;
            N.quad([x, y + 0.04, z], [u, v + 0.04, w], [u, v + high, w], [x, y + high, z], [0, 0], [L, 0], [L, high / 0.8], [0, high / 0.8], GREEN);
        }
        world.addLine(...p, ...q);
    }
    const net = N.mesh(new THREE.MeshLambertMaterial({ map, vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false }), false);
    return [net, M.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }))];
}

// The pavement along the street: small grey squares, from the wall to the kerb
function pavement(world) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), r = rng('pavement'), N = 8; c.width = c.height = 256;
    g.fillStyle = '#69655f'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const v = 156 + r() * 14 + ((i >> 2) + (k >> 2)) % 2 * 9, a = 256 / N; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(i * a + 2, k * a + 2, a - 4, a - 4); }
    const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const M = new Mesher(), kerbs = [];
    for (const ring of world.data.pavement.flat()) toPoints(ring).forEach((q, i, P) => {
        const p = P[i - 1];
        if (i && Math.min(p[0], q[0]) < -20 && Math.max(p[0], q[0]) > -65 && Math.min(p[1], q[1]) < 690 && Math.max(p[1], q[1]) > 605) kerbs.push([...p, ...q]);
    });
    const line = fine([[-32.6, -611.7], [-31.1, -612.5], [-30.0, -614.1], [-29.8, -615.9], [-30.25, -617.9], FENCE[4], FENCE[3], FENCE[1], [-43.75, -653.1], [-46.5, -661.0], YARD[0], YARD[1]].map(flat)), rim = [];
    line.forEach((p, i) => {
        const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l;      // towards the road
        let best = 9;
        for (const [x0, z0, x1, z1] of kerbs) {
            const dx = x1 - x0, dz = z1 - z0, d = nx * dz - nz * dx, t = ((x0 - p[0]) * dz - (z0 - p[1]) * dx) / d, u = ((x0 - p[0]) * nz - (z0 - p[1]) * nx) / d;
            if (t > 0.5 && t < best && u >= 0 && u <= 1) best = t;
        }
        rim.push(best < 4 ? [p[0] + nx * (best - 0.15), p[1] + nz * (best - 0.15)] : null);
    });
    for (let i = 0; i + 1 < line.length; i++) if (rim[i] && rim[i + 1]) lay(world, M, [line[i], line[i + 1], rim[i + 1], rim[i]], [1, 1, 1], 0.8, 0.36, KERB + 0.012);
    const mesh = M.mesh(new THREE.MeshLambertMaterial({ map, vertexColors: true }), false);
    mesh.receiveShadow = true;
    return mesh;
}

// --- the walls at Plaça de sa Creu: big blocks with a flat top, stone benches, two pillars where a yard opens
const WEST = [[-29.41, -594.92], [-32.03, -597.16], [-40.2, -602.9], [-52.5, -609.2], [-68.48, -616.73]], EAST = [[-14.13, -582.25], [-26.2, -592.35]];
function square(M, world) {
    const { stone, plain } = M, GOLD = rgb('#dcb988'), CAP = rgb('#b3a58f');
    for (const [list, h, name] of [[EAST, 1.02, 'east'], [WEST, 0.98, 'west']]) {
        const P = fine(list.map(flat).reverse()); blocks(M, world, P, h, 0.26, GOLD, name, [0.45, 1.0], 0.34);
        for (let i = 0; i + 1 < P.length; i++) { const [p, q] = [P[i], P[i + 1]], y0 = world.height(...p), y1 = world.height(...q), { m, l } = between(p, q, 0); stone.add(new THREE.BoxGeometry(l, 0.09, 0.36).rotateZ(Math.atan2(y1 - y0, l)).translate(l / 2, (y0 + y1) / 2 + h + 0.03, 0), m, CAP); }
    }
    const turn = Math.atan2(10.1, 12.07);
    for (const [x, n] of [[-26.3, -592.45], [-29.45, -595.0]]) pillar(M, world, x, n, turn, 1.32, false, GOLD);
    for (const [x, n] of [[-15.95, -584.5], [-21.0, -588.8], [-31.0, -596.95], [-36.6, -601.0]]) {              // benches of stone
        const m = new THREE.Matrix4().makeRotationY(turn).setPosition(x, world.height(x, -n), -n).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.42));
        box(stone, m, 0, 0.4, 0, 1.75, 0.12, 0.44, rgb('#a59a87')); for (const e of [-0.62, 0.62]) box(stone, m, e, -0.1, 0, 0.2, 0.5, 0.36, rgb('#b3a58f'));
        const v = new THREE.Vector3().applyMatrix4(m); world.addCircle(v.x, v.z, 0.5);
    }
    // the one window of the house beside it, high up under its eaves
    {
        const f = wall(world, `${PINK}/0/0`), o = OPEN[`${PINK}/0/0`][0], [s, y, w, h] = o, T = rgb('#d8c3a0');
        niche(M, f.m, o, 0.16, T);
        for (const e of [-1, 1]) { box(stone, f.m, s + e * (w / 2 + 0.09), y - 0.12, 0.015, 0.18, h + 0.3, 0.03, T); box(plain, f.m, s + e * w / 4, y, -0.1, w / 2 - 0.02, h, 0.05, BROWN); box(plain, f.m, s + e * w / 4, y + 0.1, -0.07, w / 2 - 0.16, h - 0.2, 0.01, GLASS); }
        for (const yy of [y - 0.16, y + h]) box(stone, f.m, s, yy, 0.015, w + 0.36, 0.17, 0.03, T);
    }
    // a board of rusted steel with a map of the paths
    const m = new THREE.Matrix4().makeRotationY(turn).setPosition(-18.2, world.height(-18.2, 586.35), 586.35), RUST = rgb('#5a3428');
    box(plain, m, 0, -0.1, 0.3, 0.62, 2.0, 0.09, RUST); box(plain, m, -0.01, 0.95, 0.35, 0.5, 0.86, 0.012, rgb('#d9dcd6')); box(plain, m, -0.01, 1.71, 0.352, 0.5, 0.1, 0.014, rgb('#c9a52e')); plain.add(new THREE.CircleGeometry(0.15, 12).scale(0.8, 1.2, 1).translate(0, 1.3, 0.36), m, rgb('#c2ad7a'));
}

// --- the white house at the corner: a smooth white wall with a hedge on it, and an old wall of blocks towards the road
const WHITE_WALL = [[-81.06, -687.03], [-68.62, -677.91], [-65.26, -678.68], [-57.45, -690.35]], OLD_WALL = [[-57.4, -690.4], [-57.84, -691.56], [-70.57, -724.57]];
function corner(M, world) {
    const W = WHITE_WALL.map(flat), O = OLD_WALL.map(flat), LEAF = rgb('#3f5a2c');
    for (let i = 0; i + 1 < W.length; i++) { gardenWall(world, M.plain, W[i + 1], W[i], i ? 1.3 : 1.45, 0.24, rgb('#ebecee')); world.addLine(...W[i], ...W[i + 1]); }
    blocks(M, world, O.slice().reverse(), 1.4, 0.3, rgb('#d6bd97'), 'old', [0.6, 1.1], 0.35);
    // the hedge, set back a little: a leafy box, uneven along its top
    const r = rng('hedge');
    for (const [line, foot, high] of [[W, 1.25, 1.35], [O, 1.35, 1.6]]) for (let i = 0; i + 1 < line.length; i++) {
        const [p, q] = [line[i], line[i + 1]], { m, l } = between(p, q, 0), n = Math.ceil(l / 0.55), into = 0.42;
        for (let k = 0; k < n; k++) {
            const s = (k + 0.5) * l / n, y = world.height(p[0] + (q[0] - p[0]) * s / l, p[1] + (q[1] - p[1]) * s / l), t = 0.8 + r() * 0.4;
            box(M.leaves, m, s, y + foot - 0.25, into, l / n + 0.05, high + 0.25 + (r() - 0.5) * 0.1, 0.55 + r() * 0.12, LEAF.map(v => v * t), 1);
        }
    }
}

function plants(world, materials) {
    const group = new THREE.Group(), l = line(world, FENCE, 1.5, 19), at = (s, d) => { const v = new THREE.Vector3(s - 1.5, 0, -d).applyMatrix4(l.m); return [v.x, v.z]; }, up = h => ({ height: (x, z) => world.height(x, z) + h });
    // along the street: hibiscus, low green, a rubber tree; oleanders in the southern part
    group.add(shrubs(world, [[...at(14.3, 0.9), 0.95], [...at(12.7, 0.8), 0.4], [...at(11.6, 0.8), 0.45], [...at(10.8, 0.8), 0.35], [...at(16.2, 0.7), 0.4], [...at(18.9, 0.6), 0.4], [...at(24.9, 1.0), 0.85], [...at(26.8, 0.9), 0.95]], materials));
    group.add(crowns(world, [[...at(15.6, 1.1), 1.0, 3.6]], '#55752f', materials), crowns(world, [[...at(18.2, 0.9), 1.25, 8.2]], '#6d7f5a', materials));
    group.add(shrubs(world, [...[[-45.9, -655.7, 1.15], [-46.7, -657.9, 1.05], [-47.5, -659.0, 0.95], [-46.4, -654.1, 1.0], [-45.0, -654.6, 0.4], [-46.4, -659.3, 0.4]], ...[[-31.9, -616.4, 1.15], [-31.7, -614.4, 1.1], [-33.0, -613.3, 1.0], [-32.0, -618.3, 1.0]]].map(([x, n, s]) => [x, -n, s]), materials));
    // oleanders behind the wall at the square, and the bead tree on its pavement
    group.add(shrubs(up(0.1), [[-15.6, -581.6, 1.35], [-17.2, -583.0, 1.4], [-18.8, -584.4, 1.35], [-20.3, -585.6, 1.2]].map(([x, n, s]) => [x, -n, s]), materials), crowns(world, [[-13.6, 586.9, 2.9, 7.2]], '#a39a4e', materials));
    for (const [x, z] of [at(15.6, 1.1), at(18.2, 0.9), [-13.6, 586.9]]) world.addCircle(x, z, 0.25);
    return group;
}
