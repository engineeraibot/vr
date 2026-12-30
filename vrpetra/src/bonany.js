// The hermitage of Bonany on its hill: the front of the church with its two towers, the dome, the houses of the hermits, the
// forecourt with the well, the avenue of cypresses, the gate with its painted tiles and the stone cross that recalls Serra.
// Outlines and position from the base map of the IDEIB and the aerial photo of 2024; heights and shapes after published
// photographs, which are not copied. The backs of the houses and the yard are estimated.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { V, arch, box, leaf, plate, rect, roof, sheet, side } from './shapes.js';
import { crowns, cypresses, palmTrees, pines, shrubs } from './props.js';

// Local frame: x along the front to the right, z out of it down the avenue, y from the ground before the door.
export const DOOR = [-2131.77, 2197.09], TURN = 2.2607, FLOOR = 0.5;
export const at = (x, z) => [DOOR[0] + x * Math.cos(TURN) + z * Math.sin(TURN), DOOR[1] - x * Math.sin(TURN) + z * Math.cos(TURN)];
export const back = (x, z) => [(x - DOOR[0]) * Math.cos(TURN) - (z - DOOR[1]) * Math.sin(TURN), (x - DOOR[0]) * Math.sin(TURN) + (z - DOOR[1]) * Math.cos(TURN)];

const SAND = rgb('#dcc294'), DARK = rgb('#b39b74'), PALE = rgb('#e3d2ae'), GREY = rgb('#b5ab9b'), RUBBLE = rgb('#d9c6a2'), LIME = rgb('#e6ddd0'), MOSS = rgb('#8d8571');
const BROWN = rgb('#4e3024'), IRON = [0.03, 0.03, 0.032], CLAY = rgb('#b5603a'), GLASS = [0.05, 0.055, 0.06];
const SHUTTER = [0.3, 0.165, 0.115];
const HALF = 5.9, EDGE = 12.3, HOME = -17;                        // sides of the front, of the hermits' wing and of the old house

export function* buildBonany(world, materials) {
    const group = new THREE.Group(), M = {}, foot = world.height(...at(0, 0.6));
    group.position.set(DOOR[0], foot, DOOR[1]);
    group.rotation.y = TURN;
    for (const k of ['stone', 'plaster', 'rubble', 'tiles', 'plain', 'dark', 'openings']) M[k] = new Mesher();
    const land = (x, z) => world.height(...at(x, z)) - foot;
    front(M); yield; towers(M); yield; church(M); yield; wing(M); house(M); yield; rear(M); terrace(M, land); court(M, land); gate(M, land); fences(M, land);
    yield;
    for (const k in M) if (!M[k].empty) group.add(M[k].mesh(materials[k], k !== 'dark'));
    yield;
    group.add(tiles(land));
    yield;
    group.updateMatrixWorld(true);
    group.traverse(o => { if (o !== group) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
    const all = new THREE.Group();
    all.name = 'bonany';
    yield;
    all.add(group, cross(world, materials), ...green(world, materials));
    all.userData = { front: group, foot };
    borders(world);
    return all;
}

const flat = new THREE.Matrix4();
const turned = (M, g, x, y, z, col, m = flat, scale = 3) => M.add(g.translate(x, y, z), m, col, scale);
const ring = (r, tube, n = 28) => new THREE.TorusGeometry(r, tube, 7, n);

// Window with brown shutters, open or closed, in a frame of darker stone
function window_({ openings, plain, stone, dark }, m, x, y, w, h, open, frame = 0.16) {
    if (frame) plate(stone, m, sheet(x - w / 2 - frame, x + w / 2 + frame, y - frame, y + h + frame, [rect(x, y, w, h)]), 0, 0.03, DARK);
    if (!open) { leaf(openings, m, 'persiana', x, y, w, h, 0.02, SHUTTER); return; }
    box(dark, m, x, y, 0.004, w, h, 0.01, GLASS);
    box(plain, m, x, y, 0.02, 0.05, h, 0.03, LIME);
    for (const e of [-1, 1]) leaf(openings, m, 'halfShutter', x + e * w * 0.76, y, w / 2, h, 0.05, SHUTTER);
}

function door({ openings, stone }, m, x, y, w, h, tile = 'planks', frame = 0.2) {
    plate(stone, m, sheet(x - w / 2 - frame, x + w / 2 + frame, y, y + h + frame, [rect(x, y + 0.001, w, h)]), 0, 0.05, DARK);
    leaf(openings, m, tile, x, y, w, h, 0.02, SHUTTER);
}

function lantern({ plain }, x, y, z) {
    box(plain, flat, x, y - 0.35, z + 0.05, 0.05, 0.7, 0.05, IRON); box(plain, flat, x, y + 0.02, z + 0.3, 0.035, 0.035, 0.55, IRON);
    turned(plain, new THREE.CylinderGeometry(0.17, 0.1, 0.4, 6), x, y + 0.32, z + 0.52, [0.5, 0.5, 0.46]);
    turned(plain, new THREE.CylinderGeometry(0.03, 0.2, 0.16, 6), x, y + 0.6, z + 0.52, IRON);
}

// ---------------------------------------------------------------- front
function front(M) {
    const { stone, plain, openings } = M, w = 1.0, top = 3.95;
    plate(stone, flat, sheet(-HALF, HALF, -2.5, 7.75, [rect(0, 0, 2 * w, top)]), -0.45, 0.45, SAND);
    box(stone, flat, 0, -2.5, 0.03, 2 * HALF, 3.05, 0.1, DARK);
    for (const s of [-1, 1]) {                                    // stone benches along the wall
        box(stone, flat, s * (1.6 + (HALF - 1.6) / 2), -2.5, 0.22, HALF - 1.6, 2.92, 0.44, MOSS);
        box(stone, flat, s * 1.25, 0, 0.09, 0.5, top, 0.18, PALE); box(stone, flat, s * 1.32, 0, 0.12, 0.64, 0.5, 0.24, PALE);
        box(stone, flat, s * w * 1.0, 0, -0.22, 0.02, top, 0.44, PALE);
        // urns on both ends of the lintel
        for (const [r0, r1, h, y] of [[0.17, 0.12, 0.18, 4.72], [0.09, 0.2, 0.22, 4.9], [0.2, 0.16, 0.2, 5.12], [0.18, 0.03, 0.2, 5.32], [0.04, 0.02, 0.2, 5.5]]) turned(stone, new THREE.CylinderGeometry(r1, r0, h, 10), s * 1.36, y + h / 2, 0.24, PALE);
        // potted palms beside the door
        turned(plain, new THREE.CylinderGeometry(0.32, 0.22, 0.52, 14), s * 1.75, 0.32, 0.78, CLAY); turned(plain, new THREE.CylinderGeometry(0.35, 0.35, 0.07, 14), s * 1.75, 0.58, 0.78, CLAY);
    }
    box(stone, flat, 0, top, 0.1, 3.0, 0.32, 0.22, PALE);
    for (const [y, h, d, k] of [[4.27, 0.12, 0.3, 3.1], [4.39, 0.18, 0.22, 2.95], [4.57, 0.09, 0.42, 3.3], [4.66, 0.07, 0.5, 3.42]]) box(stone, flat, 0, y, d / 2, k, h, d, PALE);
    // curved top with the arms of Petra and the year 1789
    const crest = new THREE.Shape();
    crest.moveTo(-1.05, 4.72); crest.quadraticCurveTo(-0.78, 5.0, -0.8, 5.55); crest.quadraticCurveTo(-0.5, 5.62, -0.42, 5.9); crest.quadraticCurveTo(0, 6.3, 0.42, 5.9);
    crest.quadraticCurveTo(0.5, 5.62, 0.8, 5.55); crest.quadraticCurveTo(0.78, 5.0, 1.05, 4.72);
    plate(stone, flat, crest, 0, 0.14, PALE);
    const rim = [[-0.95, 5.62], [-0.55, 5.72], [-0.42, 6.02], [0, 6.24], [0.42, 6.02], [0.55, 5.72], [0.95, 5.62]];
    for (let i = 0; i + 1 < rim.length; i++) {
        const [a, b] = [rim[i], rim[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        stone.add(new THREE.BoxGeometry(l + 0.06, 0.12, 0.34), new THREE.Matrix4().makeRotationZ(Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.17), PALE, 3);
    }
    turned(stone, new THREE.SphereGeometry(0.3, 12, 8).scale(0.95, 1.2, 0.3), 0, 5.2, 0.16, DARK);
    for (const s of [-1, 1]) turned(stone, ring(0.13, 0.035, 12), s * 0.42, 5.5, 0.15, PALE);
    // lattice over the door, leaves folded back inside
    for (let i = -6; i <= 6; i++) for (const s of [-1, 1]) plain.add(new THREE.BoxGeometry(0.028, 0.8, 0.02), new THREE.Matrix4().makeRotationZ(s * 0.72).setPosition(i * 0.155, 3.62, -0.2), IRON);
    box(plain, flat, 0, 3.24, -0.2, 2 * w, 0.09, 0.12, BROWN);
    for (const s of [-1, 1]) leaf(openings, side(s * (w - 0.03), -0.95, -s * Math.PI / 2), 'planks', 0, 0.45, 0.98, 2.8, 0, [0.6, 0.38, 0.3]);
    // cornice and the pierced balustrade in front of the terrace
    for (const [y, h, d] of [[7.62, 0.13, 0.1], [7.75, 0.14, 0.2], [7.89, 0.12, 0.32]]) box(stone, flat, 0, y, d / 2 - 0.2, 2 * HALF + d, h, d + 0.4, DARK);
    pierced(stone);
    lantern(M, -HALF - 0.35, 4.55, 0); lantern(M, HALF + 0.35, 4.55, 0);
    box(plain, flat, -HALF - 0.12, -1, 0.07, 0.13, 9, 0.13, CLAY);            // drainpipe
    // floor of the terrace over the porch
    box(M.plaster, flat, 0, 7.7, -2.6, 2 * HALF, 0.2, 4.4, GREY);
}

function pierced(stone) {
    const n = 6, w = (2 * HALF - 0.4) / n, y = 8.01;
    box(stone, flat, 0, y, -0.12, 2 * HALF, 0.14, 0.32, DARK); box(stone, flat, 0, y + 0.88, -0.12, 2 * HALF + 0.1, 0.14, 0.38, DARK);
    for (let i = 0; i <= n; i++) box(stone, flat, -HALF + 0.2 + i * w, y, -0.12, i % n ? 0.36 : 0.44, 1.1, 0.4, DARK);
    for (let i = 0; i < n; i++) {
        const x = -HALF + 0.2 + (i + 0.5) * w;
        for (const e of [-1, 1]) {                                 // four petals round a ring, twice in every bay
            const c = x + e * (w - 0.36) / 4;
            turned(stone, ring(0.12, 0.045, 10), c, y + 0.51, -0.12, DARK);
            for (let k = 0; k < 4; k++) stone.add(new THREE.TorusGeometry(0.17, 0.045, 5, 8, Math.PI), new THREE.Matrix4().makeRotationZ(k * Math.PI / 2).setPosition(c + Math.cos(k * Math.PI / 2 + Math.PI / 2) * 0.17, y + 0.51 + Math.sin(k * Math.PI / 2 + Math.PI / 2) * 0.17, -0.12), DARK);
            for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) stone.add(new THREE.BoxGeometry(0.24, 0.05, 0.08), new THREE.Matrix4().makeRotationZ(a * b * 0.8).setPosition(c + a * 0.28, y + 0.51 + b * 0.28, -0.12), DARK);
        }
        box(stone, flat, x, y + 0.14, -0.12, 0.05, 0.74, 0.08, DARK);
    }
}

// ---------------------------------------------------------------- towers and gable, set back behind the terrace
function towers(M) {
    const { stone, plain, dark } = M, Z = -4, W = 2.5, X = 4.28;
    for (const s of [-1, 1]) {
        const cx = s * X, cz = Z - W / 2, m = new THREE.Matrix4().makeTranslation(cx, 0, 0);
        box(stone, flat, cx, 7.8, cz, W, 5.8, W, SAND);
        for (const [y, h, d] of [[8.0, 0.35, 0.16], [11.05, 0.1, 0.1], [11.15, 0.14, 0.22], [13.45, 0.12, 0.14], [13.57, 0.14, 0.3]]) box(stone, flat, cx, y, cz, W + d, h, W + d, DARK);
        turned(stone, new THREE.SphereGeometry(0.34, 10, 8).scale(0.85, 1.3, 0.25), cx, 12.35, Z + 0.03, DARK);        // shield
        turned(stone, ring(0.2, 0.04, 12), cx, 12.8, Z + 0.04, DARK);
        // belfry: open on its four sides
        for (let k = 0; k < 4; k++) {
            const a = k * Math.PI / 2, f = side(cx + Math.sin(a) * (W / 2 - 0.14), cz + Math.cos(a) * (W / 2 - 0.14), a);
            plate(stone, f, sheet(-W / 2 + 0.14, W / 2 - 0.14, 13.7, 17.2, [arch(0, 0.55, 14.5, 15.65)]), -0.22, 0.32, SAND);
            plate(stone, f, archFrame(0.72, 0.55, 14.5, 15.65), 0.1, 0.08, PALE);
            box(stone, f, 0, 14.42, 0.1, 1.5, 0.1, 0.24, DARK); box(stone, f, 0, 15.6, 0.1, 0.0001, 0.1, 0.1, DARK);
            turned(stone, ring(0.18, 0.05, 10), 0, 14.85, -0.05, DARK, f); for (const e of [-1, 1]) turned(stone, ring(0.13, 0.045, 8), e * 0.33, 14.85, -0.05, DARK, f);
            box(stone, f, 0, 15.12, -0.05, 1.1, 0.08, 0.14, DARK);
            for (const e of [-1, 1]) box(stone, f, e * (W / 2 - 0.22), 13.7, 0.06, 0.34, 3.5, 0.24, SAND);
        }
        turned(plain, new THREE.CylinderGeometry(0.16, 0.42, 0.62, 12), cx, 15.75, cz, rgb('#5d5a45')); box(plain, flat, cx, 16.05, cz, 1.9, 0.12, 0.12, BROWN);
        for (const [y, h, d] of [[17.1, 0.12, 0.14], [17.22, 0.12, 0.3], [17.34, 0.14, 0.5]]) box(stone, flat, cx, y, cz, W + d, h, W + d, DARK);
        const cap = new THREE.LatheGeometry([[1.5, 0], [1.42, 0.22], [1.36, 0.3], [0.95, 0.62], [0.5, 0.95], [0.26, 1.12], [0.26, 1.26], [0.16, 1.34], [0.14, 1.5], [0, 1.56]].map(p => V(...p)), 8);
        turned(stone, cap.rotateY(Math.PI / 8), cx, 17.48, cz, GREY);
        crossOf(stone, cx, 19.0, cz, 0.62);
    }
    // gable with a stepped, curved outline, the saint in his niche and the rose
    const g = new THREE.Shape(), L = X - W / 2 + 0.05;
    g.moveTo(-L, 7.8); g.lineTo(-L, 14.35); g.lineTo(-2.45, 14.35); g.quadraticCurveTo(-1.95, 14.5, -1.95, 15.55); g.lineTo(0, 16.25); g.lineTo(1.95, 15.55); g.quadraticCurveTo(1.95, 14.5, 2.45, 14.35); g.lineTo(L, 14.35); g.lineTo(L, 7.8);
    const eye = new THREE.Path(); eye.absarc(0, 12.2, 1.32, 0, Math.PI * 2, true); g.holes.push(eye);
    plate(stone, flat, g, Z - 0.75, 0.6, SAND);
    for (const s of [-1, 1]) {
        stone.add(new THREE.BoxGeometry(2.2, 0.16, 0.8), new THREE.Matrix4().makeRotationZ(-s * 0.345).setPosition(s * 1.03, 15.98, Z - 0.42), DARK, 3);
        box(stone, flat, s * 2.62, 14.3, Z - 0.42, 0.75, 0.14, 0.78, DARK); turned(stone, ring(0.2, 0.09, 12), s * 2.35, 14.62, Z - 0.3, DARK);
    }
    for (const [r, t, z] of [[1.72, 0.09, 0], [1.5, 0.13, 0.02], [1.33, 0.05, -0.02]]) turned(stone, ring(r, t, 40), 0, 12.2, Z - 0.13 + z, DARK);
    box(dark, flat, 0, 10.85, Z - 0.62, 2.7, 2.7, 0.02, GLASS);
    turned(stone, ring(0.22, 0.07, 12), 0, 12.2, Z - 0.35, GREY);
    for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6, r = new THREE.Matrix4().makeRotationZ(a).setPosition(0, 12.2, Z - 0.35);
        stone.add(new THREE.BoxGeometry(0.055, 0.55, 0.12).translate(0, 0.52, 0), r, GREY, 3);
        stone.add(new THREE.TorusGeometry(0.17, 0.035, 5, 8, Math.PI).translate(0, 0.78, 0).rotateZ(Math.PI / 12), r, GREY);
        stone.add(new THREE.TorusGeometry(0.16, 0.035, 5, 10).translate(0, 1.08, 0), r, GREY);
    }
    plate(stone, flat, archFrame(0.42, 0.3, 13.95, 14.95), Z - 0.15, 0.08, DARK);
    turned(stone, new THREE.CylinderGeometry(0.12, 0.24, 0.8, 9), 0, 14.4, Z - 0.05, GREY); turned(stone, new THREE.SphereGeometry(0.12, 9, 7), 0, 14.92, Z - 0.05, GREY); box(stone, flat, 0, 13.85, Z - 0.02, 0.8, 0.14, 0.4, DARK);
    box(stone, flat, 0, 16.2, Z - 0.42, 0.4, 0.4, 0.4, DARK); crossOf(stone, 0, 16.6, Z - 0.42, 0.95);
}

function archFrame(r, hole, y, spring) {
    const s = new THREE.Shape();
    s.moveTo(-r, y); s.lineTo(-r, spring); s.absarc(0, spring, r, Math.PI, 0, true); s.lineTo(r, y);
    s.lineTo(hole, y); s.lineTo(hole, spring); s.absarc(0, spring, hole, 0, Math.PI, false); s.lineTo(-hole, y);
    return s;
}

function crossOf(M, x, y, z, h, col = DARK) {
    turned(M, new THREE.CylinderGeometry(0.07, 0.14, h * 0.3, 8), x, y + h * 0.15, z, col);
    box(M, flat, x, y + h * 0.25, z, h * 0.12, h * 0.75, h * 0.1, col); box(M, flat, x, y + h * 0.62, z, h * 0.55, h * 0.12, h * 0.1, col);
    for (const [a, b] of [[-0.28, 0.68], [0.28, 0.68], [0, 0.98]]) turned(M, new THREE.SphereGeometry(h * 0.09, 7, 5), x + a * h, y + b * h, z, col);
}

// ---------------------------------------------------------------- nave, transept, dome
function church(M) {
    const { stone, plaster, dark } = M, N = 3.95, Z0 = -4.6, Z1 = -16.5, Z2 = -23.1, Z3 = -28.8, T = 6.95, H = 13.1;
    for (const s of [-1, 1]) {
        const m = side(s * N, s > 0 ? Z0 : Z1, s * Math.PI / 2), l = Z0 - Z1, bay = l / 3;
        const holes = [0, 1, 2].map(i => arch((i + 0.5) * bay, 0.42, 10.4, 11.7));
        plate(stone, m, sheet(0, l, 6.5, H, holes), -0.4, 0.4, SAND);
        for (const i of [0, 1, 2]) { box(dark, m, (i + 0.5) * bay, 10.35, -0.3, 1, 1.9, 0.02, GLASS); plate(stone, m, archFrame(0.56, 0.42, 10.4, 11.7), 0, 0.04, DARK); }
        for (const [y, h, d] of [[H - 0.3, 0.14, 0.12], [H - 0.16, 0.18, 0.26]]) box(stone, m, l / 2, y, d / 2, l, h, d, DARK);
        for (const i of [1, 2]) {                                  // buttresses over the roofs beside the nave
            const b = new THREE.Shape([V(0, 6.5), V(2.0, 6.5), V(2.0, 8.6), V(0, 12.2)]);
            stone.add(new THREE.ExtrudeGeometry(b, { depth: 0.6, bevelEnabled: false }).translate(0, 0, -0.3), new THREE.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI).setPosition(s * N, 0, Z0 - i * bay), GREY, 3);
        }
    }
    const low = (x0, x1, z0, z1, y, rise) => {                     // very flat vaulted roof of pale mortar
        const n = 8, p = i => { const t = i / n * 2 - 1; return [(x0 + x1) / 2 + t * (x1 - x0) / 2, y + rise * (1 - t * t)]; };
        for (let i = 0; i < n; i++) { const [a, b] = [p(i), p(i + 1)]; plaster.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [a[0] / 3, 0], [b[0] / 3, 0], [b[0] / 3, (z0 - z1) / 3], [a[0] / 3, (z0 - z1) / 3], rgb('#d9c29a')); }
    };
    low(-N, N, Z0, Z1, H, 0.9);
    // transept, with a rose in each end
    for (const s of [-1, 1]) {
        const m = side(s * T, s > 0 ? Z1 : Z2, s * Math.PI / 2), l = Z1 - Z2, eye = new THREE.Path();
        eye.absarc(l / 2, 11.9, 1.0, 0, Math.PI * 2, true);
        plate(stone, m, sheet(0, l, -3, 14.2, [eye]), -0.45, 0.45, GREY);
        for (const r of [1.3, 1.08]) turned(stone, ring(r, 0.08, 32), l / 2, 11.9, 0.03, DARK, m);
        box(dark, m, l / 2, 10.8, -0.32, 2.2, 2.2, 0.02, GLASS);
        for (let k = 0; k < 8; k++) { const r = new THREE.Matrix4().makeRotationZ(k * Math.PI / 4).setPosition(l / 2, 11.9, -0.2).premultiply(m); stone.add(new THREE.BoxGeometry(0.06, 0.9, 0.12).translate(0, 0.5, 0), r, GREY, 3); stone.add(new THREE.TorusGeometry(0.24, 0.04, 5, 10).translate(0, 0.72, 0).rotateZ(Math.PI / 8), r, GREY); }
        for (const [y, h, d] of [[13.85, 0.16, 0.12], [14.01, 0.22, 0.3]]) box(stone, m, l / 2, y, d / 2 - 0.2, l + d, h, d + 0.4, DARK);
        for (const z of [Z1, Z2]) plate(stone, side(s > 0 ? N : -T, z, z === Z1 ? 0 : Math.PI).multiply(new THREE.Matrix4().makeTranslation(z === Z1 ? 0 : -(T - N), 0, 0)), sheet(0, T - N, -3, 14.2), -0.3, 0.3, GREY);
    }
    const flatRoof = new THREE.Shape([V(-T + 0.2, Z2 + 0.2), V(T - 0.2, Z2 + 0.2), V(T - 0.2, Z1 - 0.2), V(-T + 0.2, Z1 - 0.2)]), eye = new THREE.Path();
    eye.absarc(0, (Z1 + Z2) / 2, 3.2, 0, Math.PI * 2, true); flatRoof.holes.push(eye);
    plaster.add(new THREE.ExtrudeGeometry(flatRoof, { depth: 0.15, bevelEnabled: false }).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(0, 14.15, 0), LIME, 3);
    // dome of white mortar with its lantern
    const cz = (Z1 + Z2) / 2, dome = [[3.45, 0], [3.45, 0.6], [3.55, 0.68], [3.3, 0.8]];
    for (let i = 1; i <= 9; i++) { const a = i / 9 * 1.28; dome.push([3.3 * Math.cos(a), 0.8 + Math.sin(a) * 2.5]); }
    turned(plaster, new THREE.LatheGeometry(dome.map(p => V(...p)), 32), 0, 14.1, cz, rgb('#ddd3c8'));
    const L = 17.2;
    turned(stone, new THREE.CylinderGeometry(1.15, 1.2, 0.35, 24), 0, L, cz, PALE); turned(dark, new THREE.CylinderGeometry(0.72, 0.72, 2.2, 12), 0, L + 1.2, cz, GLASS);
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; turned(stone, new THREE.CylinderGeometry(0.13, 0.15, 1.7, 8), Math.cos(a) * 0.92, L + 1.0, cz + Math.sin(a) * 0.92, PALE); const f = side(Math.cos(a + Math.PI / 8) * 0.86, cz + Math.sin(a + Math.PI / 8) * 0.86, Math.PI / 2 - a - Math.PI / 8); plate(stone, f, archFrame(0.36, 0.25, L + 1.8, L + 1.85), -0.06, 0.12, PALE); }
    turned(stone, new THREE.CylinderGeometry(1.2, 1.05, 0.34, 24), 0, L + 2.4, cz, PALE);
    turned(stone, new THREE.LatheGeometry([[1.05, 0], [0.98, 0.3], [0.72, 0.68], [0.4, 0.92], [0.24, 1.1], [0.24, 1.3], [0.12, 1.42], [0.1, 1.65], [0, 1.72]].map(p => V(...p)), 20), 0, L + 2.55, cz, PALE);
    crossOf(stone, 0, L + 4.25, cz, 1.0);
    // presbytery and the rooms behind it
    for (const s of [-1, 1]) plate(stone, side(s * N, s > 0 ? Z2 : Z3, s * Math.PI / 2), sheet(0, Z2 - Z3, 6, 12.9, [arch((Z2 - Z3) / 2, 0.42, 10.4, 11.7)]), -0.4, 0.4, SAND);
    plate(stone, side(N, Z3, Math.PI), sheet(0, 2 * N, 6, 13.3), -0.3, 0.3, SAND);
    low(-N, N, Z2, Z3, 12.9, 0.7);
}

// ---------------------------------------------------------------- the wing of the hermits, to the right of the front
function wing(M) {
    const { stone, plaster, rubble, plain, openings, dark } = M, L = 19.6, top = 8.35;
    const f = side(HALF, 0, 0), w = EDGE - HALF;
    plate(plaster, f, sheet(0, w, -2.5, top), -0.4, 0.4, rgb('#d9c294'));
    const r = side(EDGE, 0, Math.PI / 2);
    plate(plaster, r, sheet(0, L, -2.5, top), -0.4, 0.4, rgb('#cdb589'));
    plate(plaster, side(EDGE, -L, Math.PI), sheet(0, EDGE - 6.4, -2.5, top), -0.4, 0.4, rgb('#cdb589'));
    for (const [m, l] of [[f, w], [r, L]]) {
        for (const [y, h, d] of [[6.95, 0.1, 0.08], [7.05, 0.12, 0.2], [7.17, 0.1, 0.3]]) box(stone, m, l / 2, y, d / 2, l + d, h, d, MOSS);
        box(stone, m, l / 2, top, -0.15, l, 0.14, 0.5, DARK);
        for (let x = 1.6; x < l; x += 3.2) box(stone, m, x, 7.27, 0.02, 0.3, top - 7.27, 0.06, DARK);
        for (let y = -0.4, i = 0; y < 6.8; y += 0.42, i++) box(stone, m, m === f ? l - (i % 2 ? 0.3 : 0.22) : (i % 2 ? 0.22 : 0.3), y, 0.0, i % 2 ? 0.6 : 0.44, 0.4, 0.05, DARK);
    }
    box(stone, f, w / 2 + 0.6, -2.5, 0.2, w - 2.6, 2.95, 0.4, MOSS);
    door(M, f, 1.25, 0.12, 1.1, 2.7); box(stone, f, 1.25, 2.95, 0.05, 1.5, 0.34, 0.1, DARK); box(stone, f, 1.25, 0, 0.2, 1.5, 0.12, 0.4, MOSS);
    window_(M, f, 1.25, 4.75, 0.85, 1.35, true);
    for (const y of [1.15, 4.7]) { plate(stone, f, sheet(3.95, 5.45, y - 0.4, y + 1.9), 0, 0.03, DARK); plate(plaster, f, sheet(4.27, 5.13, y, y + 1.55), 0, 0.045, rgb('#e2c9a0')); }        // walled up
    lantern({ plain }, EDGE + 0.001, 5.2, -3.4);
    for (const x of [2.2, 5.6, 8.8, 11.9, 14.9]) for (const y of [1.5, 4.5]) { plate(stone, r, sheet(x - 0.72, x + 0.72, y - 0.34, y + 1.5, [rect(x, y, 0.84, 1.2)]), 0, 0.02, DARK); leaf(openings, r, 'persiana', x, y, 0.84, 1.2, 0.012, SHUTTER); }
    plate(stone, r, sheet(16.2, L, -2.5, 6.95), 0, 0.03, DARK);
    for (const x of [17.1, 18.1]) leaf(openings, r, 'persiana', x, 4.5, 0.9, 1.2, 0.045, SHUTTER);
    leaf(openings, r, 'persiana', 17.0, 1.7, 0.8, 1.1, 0.045, SHUTTER);
    box(dark, r, 18.5, 0.3, 0.04, 0.95, 2.2, 0.01, GLASS); box(plain, r, 18.5, 2.5, 0.06, 1.1, 0.08, 0.06, DARK);
    box(M.plaster, flat, (HALF + EDGE) / 2 - 0.1, 7.35, -L / 2, w - 0.5, 0.2, L - 0.5, rgb('#b9a88c'));
    // stair head on the roof and a chimney
    box(plaster, flat, HALF + 1.4, 7.5, -2.4, 1.7, 2.4, 2.6, rgb('#cdb589')); box(stone, flat, HALF + 1.4, 9.9, -2.4, 2.0, 0.14, 2.9, DARK);
    box(stone, flat, HALF + 0.9, 8.3, -0.75, 0.7, 0.7, 0.7, GREY); box(plain, flat, HALF + 0.9, 9.0, -0.75, 0.95, 0.09, 0.95, IRON);
}

// ---------------------------------------------------------------- old house of rubble to the left, with a tiled roof
function house(M) {
    const { rubble, stone, openings, plain } = M, f = side(HOME, 0, 0), w = -HALF - HOME, top = 7.3, D = 12.5, y0 = -4.5;
    const holes = [rect(w - 2.1, -0.35, 1.5, 2.75), rect(w - 2.1, 4.75, 1.0, 1.4)];
    plate(rubble, f, sheet(0, w, y0, top, holes), -0.4, 0.4, RUBBLE);
    plate(rubble, side(HOME, -D, -Math.PI / 2), sheet(0, D, y0, top), -0.4, 0.4, RUBBLE);
    plate(stone, f, sheet(w - 2.95, w - 1.25, -0.4, 2.68, [rect(w - 2.1, -0.35, 1.5, 2.75)]), 0, 0.03, DARK);
    leaf(openings, f, 'planks', w - 2.1, 1.0, 1.5, 1.4, -0.12, SHUTTER); box(plain, f, w - 2.1, -0.35, -0.12, 1.5, 1.36, 0.03, IRON);
    plate(stone, f, sheet(w - 2.8, w - 1.4, 4.55, 6.35, [rect(w - 2.1, 4.75, 1.0, 1.4)]), 0, 0.03, DARK);
    box(M.dark, f, w - 2.1, 4.75, -0.25, 1.0, 1.4, 0.02, GLASS); for (const e of [-1, 1]) leaf(openings, f, 'halfShutter', w - 2.1 + e * 0.76, 4.75, 0.5, 1.4, 0.05, SHUTTER);
    for (let i = -2; i <= 2; i++) box(plain, f, w - 2.1 + i * 0.2, 4.75, -0.1, 0.025, 1.4, 0.025, LIME);
    turned(plain, new THREE.CylinderGeometry(0.16, 0.16, 0.08, 14).rotateX(Math.PI / 2), w - 2.1, 3.15, 0.06, IRON, f);
    for (const [x, y] of [[2.6, 4.75], [5.6, 4.75], [2.6, 1.2]]) window_(M, f, x, y, 0.85, 1.25, false);
    for (const x of [3, 7, 10]) for (const y of [4.6, 1.2]) window_(M, side(HOME, -D, -Math.PI / 2), x, y, 0.8, 1.2, false);
    // roof of two slopes along the front
    const e = 0.35, y = top + 0.05, R = top + 1.5;
    roof(M.tiles, [HOME - e, y, e], [-HALF, y, e], [-HALF, R, -5.8], [HOME - e, R, -5.8]);
    roof(M.tiles, [HOME - e, y, -D - e], [-HALF, y, -D - e], [-HALF, R, -5.8], [HOME - e, R, -5.8]);
    rubble.tri([HOME, top, -D], [HOME, top, 0], [HOME, R, -5.8], [0, 0], [4, 0], [2, 0.5], RUBBLE);
    box(stone, f, w / 2, top - 0.1, 0.12, w, 0.14, 0.3, DARK);
    for (let x = HOME; x < -HALF; x += 0.225) turned(M.tiles, new THREE.CylinderGeometry(0.085, 0.085, 0.4, 7, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2 - 0.2), x, y - 0.01, e - 0.05, [1.05, 0.98, 0.95]);
}

// ---------------------------------------------------------------- everything behind: flat-roofed rooms round a small yard
function rear(M) {
    const { rubble, plaster, stone } = M, tone = rgb('#d0bb92');
    const block = (x0, x1, z0, z1, top, y0 = -5, sun = GREY) => {
        for (const [m, l] of [[side(x0, z0, 0), x1 - x0], [side(x1, z0, Math.PI / 2), z0 - z1], [side(x1, z1, Math.PI), x1 - x0], [side(x0, z1, -Math.PI / 2), z0 - z1]]) {
            plate(plaster, m, sheet(0, l, y0, top), -0.25, 0.25, tone); box(stone, m, l / 2, top, -0.12, l, 0.14, 0.34, DARK);
        }
        box(plaster, flat, (x0 + x1) / 2, top - 0.65, (z0 + z1) / 2, x1 - x0 - 0.3, 0.2, z0 - z1 - 0.3, sun);
    };
    block(-22, HOME + 0.8, -10, -29.6, 7.4); block(HOME + 0.8, -6.9, -19.6, -29.6, 7.6, -5, rgb('#c99a78')); block(HOME, -9, -12.5, -14.4, 7.2); block(-9, -6.95, -4.6, -19.6, 7.5); block(-6.95, -3.95, -4.6, -16.4, 7.5);
    block(-6.95, -3.95, -23.1, -29.6, 8.6); block(3.95, 6.4, -23.1, -29.6, 8.6); block(-3.95, 3.95, -28.8, -29.6, 8.6); block(-25, -20.2, 1.5, -8.9, 3.4, -6); block(-22, -17.6, -29.6, -32.9, 5.6); block(-6, 3.5, -29.6, -35.5, 1.8, -5);
    const w = side(-22, -29.6, -Math.PI / 2);
    for (let x = 2; x < 19; x += 3.2) for (const y of [4.4, 0.9]) window_(M, w, x, y, 0.8, 1.15, false);
    const b = side(6.4, -29.6, Math.PI);
    for (const x of [2, 5.5, 9]) window_(M, b, x, 4.6, 0.8, 1.2, false);
    box(plaster, flat, -13, -0.6, -17, 8, 0.3, 5.2, GREY);
}

// ---------------------------------------------------------------- the terrace with the view, left of the forecourt
function terrace(M, land) {
    const { stone, rubble } = M;
    const wall = (a, b, h, w, col, m = rubble, down = 1.5) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2)), turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
        for (let i = 0; i < n; i++) {
            const p = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * p, z = a[1] + (b[1] - a[1]) * p, y = land(x, z);
            m.box(x, y - down, z, l / n + 0.02, h + down, w, 3, col, turn); stone.box(x, y + h, z, l / n + 0.02, 0.1, w + 0.1, 3, DARK, turn);
        }
    };
    M.fence = wall;
    wall([-20.6, 13.8], [-24.6, 1.6], 0.95, 0.4, RUBBLE, rubble, 4); wall([-15.3, 14.6], [-20.6, 14], 0.95, 0.4, RUBBLE, rubble, 4);
    wall([-17, 0.3], [-20.4, 0.3], 1.2, 0.4, RUBBLE);
}

// ---------------------------------------------------------------- forecourt: well, low walls, tables under the pines
function court(M, land) {
    const { stone, plain, openings } = M, wall = M.fence;
    wall([-15.4, 15.4], [-3.0, 15.4], 0.62, 0.5, GREY); wall([3.0, 15.4], [12.8, 15.4], 0.62, 0.5, GREY);
    const x = 9.4, z = 4.6, y = land(x, z), I = (g, a, b, c) => turned(plain, g, a, b, c, IRON);
    turned(stone, new THREE.CylinderGeometry(1.75, 1.8, 0.3, 20), x, y - 0.02, z, GREY);
    const well = new THREE.LatheGeometry([[0.78, 0], [0.74, 0.12], [0.7, 0.85], [0.84, 0.92], [0.84, 1.06], [0.52, 1.06], [0.52, 0.5]].map(p => V(...p)), 8).rotateY(Math.PI / 8);
    turned(stone, well, x, y + 0.12, z, DARK);
    turned(M.dark, new THREE.CylinderGeometry(0.52, 0.52, 0.02, 8), x, y + 0.65, z, GLASS);
    box(stone, flat, x + 0.95, y + 0.1, z + 0.1, 0.5, 0.8, 0.45, DARK);
    for (const s of [-1, 1]) { I(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 7), x + s * 0.76, y + 1.45, z); I(new THREE.TorusGeometry(0.13, 0.014, 5, 12), x + s * 0.6, y + 2.45, z); }
    I(new THREE.TorusGeometry(0.76, 0.022, 6, 18, Math.PI).scale(1, 0.55, 1), x, y + 2.64, z);
    I(new THREE.BoxGeometry(0.03, 0.42, 0.03), x, y + 3.24, z); I(new THREE.BoxGeometry(0.24, 0.03, 0.03), x, y + 3.3, z);
    I(new THREE.TorusGeometry(0.11, 0.03, 6, 14), x, y + 2.75, z); I(new THREE.CylinderGeometry(0.008, 0.008, 1.0, 4), x + 0.1, y + 2.2, z); turned(plain, new THREE.CylinderGeometry(0.13, 0.1, 0.24, 10), x + 0.1, y + 1.6, z, rgb('#4d5550'));
    // picnic tables on the side of the road
    for (const [a, b, t] of [[25.6, 24.6, 0.2], [25.2, 12.3, 0.15]]) {
        const h = land(a, b), wood = rgb('#6d4a30'), m = new THREE.Matrix4().makeRotationY(t).setPosition(a, h, b);
        box(plain, m, 0, 0.72, 0, 0.8, 0.06, 2.0, wood); for (const s of [-1, 1]) { box(plain, m, s * 0.75, 0.42, 0, 0.3, 0.05, 2.0, wood); box(plain, m, 0, 0, s * 0.7, 1.5, 0.08, 0.1, wood); box(plain, m, 0, 0, s * 0.7, 0.12, 0.74, 0.1, wood); box(plain, m, 0, 0.36, s * 0.7, 1.7, 0.07, 0.08, wood); }
    }
}

// ---------------------------------------------------------------- gate at the car park: four posts, two of them with tiles
function gate(M, land) {
    const { stone, plain } = M;
    const post = (x, z, w, h, col) => {
        const y = land(x, z) - 0.6;
        const b = (yy, ww, hh, c = col) => box(stone, flat, x, y + yy, z, ww, hh, ww, c);
        b(0, w * 1.18, 1.15); b(1.15, w * 1.1, 0.12, DARK); b(1.27, w, h - 2.2);
        b(h * 0.52, w * 1.08, 0.1, DARK); b(h - 1.35, w * 1.1, 0.12, DARK); b(h - 0.95, w * 1.22, 0.12, DARK); b(h - 0.83, w * 1.36, 0.14, DARK);
        for (let k = 0; k < 4; k++) {                              // a small gable on every side
            const m = side(x, z, k * Math.PI / 2), s = new THREE.Shape([V(-w * 0.66, y + h - 0.7), V(w * 0.66, y + h - 0.7), V(0, y + h - 0.32)]);
            plate(stone, m, s, 0, w * 0.62, col);
            for (let i = -3; i <= 3; i++) box(stone, m, i * w * 0.17, y + h - 0.93, w * 0.62, w * 0.09, 0.1, 0.08, DARK);
        }
        turned(stone, new THREE.LatheGeometry([[w * 0.42, 0], [w * 0.2, 0.22], [w * 0.17, 0.42], [w * 0.24, 0.5]].map(p => V(...p)), 12), x, y + h - 0.5, z, col);
        turned(stone, new THREE.SphereGeometry(w * 0.25, 14, 10), x, y + h + 0.16, z, col);
    };
    for (const s of [-1, 1]) {
        post(s * 2.05, 48.4, 1.15, 5.35, GREY); post(s * 5.2, 50.6, 0.9, 4.2, GREY);
        const n = 6, p = t => [s * (2.6 + 2.2 * t), 48.4 + 2.2 * t * t];         // the wall curves out to the outer post
        for (let i = 0; i < n; i++) {
            const a = p(i / n), b = p((i + 1) / n), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, y = land(x, z) - 0.6, l = Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.04, turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
            stone.box(x, y, z, l, 2.55 - 0.25 * Math.sin((i + 0.5) / n * Math.PI), 0.36, 3, GREY, turn); stone.box(x, y + 2.5 - 0.25 * Math.sin((i + 0.5) / n * Math.PI), z, l, 0.14, 0.5, 3, DARK, turn);
        }
    }
    const y = land(0, 48.6), yellow = rgb('#d9a520');                 // bar that keeps cars out
    for (const s of [-1, 1]) turned(plain, new THREE.CylinderGeometry(0.035, 0.035, 0.6, 8), s * 0.16, y + 0.3, 48.6, yellow);
    turned(plain, new THREE.TorusGeometry(0.16, 0.035, 7, 12, Math.PI), 0, y + 0.6, 48.6, yellow);
}

function fences(M, land) {
    const wall = M.fence, W = p => back(p[0], -p[1]);
    // round the car park, above the slope, and along the side of the road
    const park = [[-2101, -2139.2], [-2096, -2142.2], [-2088.7, -2149.8], [-2085, -2158.7], [-2085.5, -2164.9], [-2089.2, -2168.9], [-2093.6, -2172.4]].map(W);
    for (let i = 0; i + 1 < park.length; i++) wall(park[i], park[i + 1], 0.7, 0.42, GREY, M.stone, 2.5);
    const west = [[27.4, 34], [29.7, 29], [30, 23], [28.4, 16], [28, 11], [29.4, 4.5]];
    for (let i = 0; i + 1 < west.length; i++) wall(west[i], west[i + 1], 0.55, 0.42, GREY, M.rubble, 2);
    for (const s of [-1, 1]) for (let z = 17; z < 46; z += 2) M.rubble.box(s * 2.75, land(s * 2.75, z) - 0.4, z, 0.35, 0.55, 2.02, 2, GREY);       // edge of the avenue
    delete M.fence;
}

// ---------------------------------------------------------------- the painted tiles of the gate
function tiles(land) {
    const c = document.createElement('canvas'), W = 256, H = 384, g = c.getContext('2d');
    c.width = 2 * W; c.height = H;
    const oval = (x, y, a, b, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
    [['Sa trobada', 'de la Mare de Déu'], ["L'any 1600 fou", 'per Petra Bon any']].forEach((text, i) => {
        g.save(); g.translate(i * W, 0); g.beginPath(); g.rect(0, 0, W, H); g.clip();
        const sky = g.createLinearGradient(0, 0, 0, H * 0.7);
        sky.addColorStop(0, '#6fa3c8'); sky.addColorStop(1, '#e4ecec'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
        g.fillStyle = '#d9b24a'; g.beginPath(); g.moveTo(0, 250); g.quadraticCurveTo(120, 210, W, 246); g.lineTo(W, 310); g.lineTo(0, 310); g.fill();
        if (i) {                                                   // the Virgin over the ripe corn
            oval(128, 120, 62, 84, 'rgba(247,226,140,0.8)'); g.fillStyle = '#40639a'; g.beginPath(); g.moveTo(128, 70); g.lineTo(178, 200); g.lineTo(78, 200); g.fill();
            g.fillStyle = '#c9634c'; g.beginPath(); g.moveTo(128, 90); g.lineTo(152, 198); g.lineTo(104, 198); g.fill(); oval(128, 78, 16, 19, '#e3bd97'); oval(142, 130, 11, 13, '#e3bd97');
            for (let k = 0; k < 60; k++) { g.strokeStyle = k % 2 ? '#b98a2c' : '#efd27a'; g.beginPath(); g.moveTo(k * 4.4, 306); g.lineTo(k * 4.4 + 4, 262 + (k % 5) * 3); g.stroke(); }
        } else {                                                   // the shepherd before the cave
            oval(180, 190, 74, 92, '#8b7a5c'); oval(184, 200, 46, 66, '#3a3024'); oval(184, 196, 22, 40, '#f0dc9a'); g.fillStyle = '#40639a'; g.fillRect(172, 178, 24, 48); oval(184, 172, 9, 11, '#e3bd97');
            g.fillStyle = '#6e4a2c'; g.beginPath(); g.moveTo(62, 176); g.lineTo(92, 262); g.lineTo(34, 262); g.fill(); oval(64, 166, 12, 14, '#d9b28c'); oval(28, 262, 18, 11, '#f1ece0'); oval(110, 270, 18, 11, '#f1ece0');
        }
        g.fillStyle = '#f4efe2'; g.fillRect(0, 306, W, 78); g.fillStyle = '#2f3f66'; g.textAlign = 'center'; g.font = 'italic 27px Georgia, serif'; g.fillText(text[0], 128, 338, 240); g.fillText(text[1], 128, 368, 240);
        g.strokeStyle = 'rgba(60,70,90,0.35)'; g.lineWidth = 1.5; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, H); g.stroke(); } for (let k = 0; k <= 6; k++) { g.beginPath(); g.moveTo(0, k * 64); g.lineTo(W, k * 64); g.stroke(); }
        g.restore();
    });
    const t = new THREE.CanvasTexture(c), h = 1.25, w = 0.72;
    t.colorSpace = THREE.SRGBColorSpace;
    const pos = [], uv = [], idx = [];
    [-1, 1].forEach((s, i) => {                                    // round-headed, on the side of the car park
        const o = [[-w / 2, 0], [w / 2, 0]], n = 10, y = land(s * 2.05, 48.4) + 2.35, k0 = pos.length / 3;
        for (let k = 0; k <= n; k++) o.push([Math.cos(k / n * Math.PI) * w / 2, h - 0.24 + Math.sin(k / n * Math.PI) * 0.24]);
        for (const [x, v] of o) { pos.push(s * 2.05 + x, y + v, 48.4 + 0.585); uv.push((i + x / w + 0.5) / 2, v / h); }
        for (let k = 1; k + 1 < o.length; k++) idx.push(k0, k0 + k, k0 + k + 1);
    });
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); G.computeVertexNormals();
    const m = new THREE.Mesh(G, new THREE.MeshLambertMaterial({ map: t }));
    m.receiveShadow = true;
    return m;
}

// ---------------------------------------------------------------- the cross of 1949 on its rock, made like one of tree trunks
function cross(world, materials) {
    const M = { stone: new Mesher(), plain: new Mesher(), rubble: new Mesher() }, x = -2083, z = 2128.5, y = world.height(...at(20.8, 76.4)) + 0.05, col = rgb('#9c8a72'), rust = rgb('#b97a3c');
    const m = new THREE.Matrix4().makeRotationY(Math.atan2(-2092 - x, 2131 - z)).setPosition(x, y, z);
    // a level place walled up beside the road; the measured ground has only the slope
    const side = new THREE.Matrix4().makeRotationY(TURN).setPosition(...at(21.9, 79.8).flatMap((v, i) => i ? [y, v] : [v]));
    box(M.rubble, side, 0, -6, 0, 4.6, 5.97, 7.4, RUBBLE); box(M.rubble, side, 0, -0.03, 0, 4.7, 0.05, 7.5, GREY);
    for (const [a, b, w, d] of [[2.15, 0, 0.35, 7.4], [0, 3.55, 4.6, 0.35]]) box(M.rubble, side, a, 0, b, w, 0.5, d, RUBBLE);
    world.decks.push((p, q) => { const [u, v] = back(p, q); return Math.abs(u - 21.9) < 2.3 && Math.abs(v - 79.8) < 3.7 ? y + 0.02 : -Infinity; });
    const log = (a, b, r0, r1) => {
        const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), l = d.length();
        M.stone.add(new THREE.CylinderGeometry(r1, r0, l, 11, 3), m.clone().multiply(new THREE.Matrix4().compose(p.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))), col, 1.5);
    };
    for (const [a, b, s, h] of [[0, 0, 1.0, 0.75], [0.7, 0.3, 0.7, 0.5], [-0.65, -0.2, 0.75, 0.55], [0.1, 0.7, 0.6, 0.4], [-0.3, -0.75, 0.7, 0.45]]) M.stone.add(new THREE.DodecahedronGeometry(1, 1).scale(s, h, s * 0.9).translate(a, h * 0.5, b), m, GREY, 2);
    log([0, 0.6, 0], [0, 4.1, 0], 0.25, 0.2); log([-1.15, 3.2, 0], [1.15, 3.36, 0], 0.18, 0.19);
    for (const [a, b, c, d, e, f] of [[0, 1.7, 0.18, 0, 1.78, 0.32], [0.16, 2.4, 0, 0.32, 2.46, 0.04], [-0.17, 3.85, 0.02, -0.3, 3.9, 0.04], [-0.75, 3.38, 0, -0.77, 3.5, 0.02], [0.7, 3.2, 0.05, 0.72, 3.06, 0.08], [0.45, 3.42, 0.1, 0.46, 3.54, 0.16]]) log([a, b, c], [d, e, f], 0.075, 0.06);
    for (const s of [-1, 1]) log([-0.24, 3.28 - s * 0.24, 0.19], [0.24, 3.28 + s * 0.24, 0.19], 0.03, 0.03);        // ropes
    for (const [a, b] of [[-1.0, 3.36], [0.95, 3.5], [0, 4.1]]) M.stone.add(new THREE.SphereGeometry(0.15, 8, 6).scale(1, 0.35, 1).translate(a, b, 0), m, rust);
    box(M.plain, m, 0, 0.72, 0.98, 0.85, 0.5, 0.06, rgb('#d8d2c4')); box(M.plain, m, 0, 0.85, 1.015, 0.6, 0.03, 0.01, IRON); box(M.plain, m, 0, 0.95, 1.015, 0.5, 0.03, 0.01, IRON); box(M.plain, m, 0, 1.05, 1.015, 0.6, 0.03, 0.01, IRON);
    const g = new THREE.Group();
    g.add(M.stone.mesh(materials.stone), M.plain.mesh(materials.plain), M.rubble.mesh(materials.rubble));
    return g;
}

// ---------------------------------------------------------------- trees
function green(world, materials) {
    const { site } = world, put = l => l.map(([x, z, ...r]) => [...at(x, z), ...r]), rows = [];
    for (const s of [-1, 1]) for (let z = 18.5, i = 0; z < 45; z += 3.1, i++) rows.push([s * (3.75 + (i % 2) * 0.25), z, 0.85 + (i * 7 % 3) * 0.12, i % 4 === 2 ? 4.2 : 7.2 + (i * 5 % 4) * 0.7]);
    const pine = [[7.5, 21, 3.6, 7], [9.5, 29, 4.4, 8.5], [16, 24, 4.6, 8.5], [20.5, 28, 3.8, 7.5], [13.5, 35, 4, 8], [7, 36, 3.6, 7.5], [-9.5, 20, 3.4, 7], [-10, 28, 3.8, 7.5], [-8.5, 37, 3.6, 7], [17.5, 17.5, 3.4, 7], [5.6, 53.5, 2.6, 5.5], [21, 50, 4, 8]];
    const wood = [], light = [];                                   // the wood nearby; around.js draws the rest
    site.wood = [];
    for (let i = 0; i < site.trees.length; i += 3) {
        const x = site.x + site.trees[i] / 10, y = -site.z + site.trees[i + 1] / 10, r = site.trees[i + 2] / 10, [u, v] = back(x, -y);
        if (u > -26 && u < 8 && v < 2 && v > -37) continue;
        if (Math.abs(u) < 6.5 && v > 14 && v < 53) continue;
        if (Math.hypot(x - site.x, y + site.z) < 62) (i % 9 ? wood : light).push([x, -y, r * 1.12, 2.6 + r * 0.95]);
        else site.wood.push(Math.round(x * 10), Math.round(y * 10), Math.round(r * 10));
    }
    return [
        palmTrees(world, put([[3.6, 16.6, 3.4], [-3.6, 16.6, 2.4], [9.3, 16.4, 3], [14.4, 11.5, 3.8], [4.6, 40.5, 0.9], [-4.6, 41, 0.9], [4.9, 31, 1.1], [-5, 26, 1.2]]), materials),
        potted(world, materials),
        cypresses(world, put(rows), materials), pines(world, put(pine), materials),
        crowns(world, wood, '#6d8450', materials, true), crowns(world, light, '#8a9a62', materials, true),
        shrubs(world, put([[-13, 18, 1.1], [-7, 18, 0.8], [12, 19, 0.9], [23, 20, 0.8], [6, 26, 0.7], [-6.2, 33, 0.9], [6.4, 44, 0.9], [-6.6, 46, 1.0], [15, 40, 1.1], [-19, 16.4, 1.2], [-24, 12, 1.4], [8.4, -32, 1.1]]), materials),
    ];
}

// Two small palms in pots beside the door
function potted(world, materials) {
    const all = new THREE.Group();
    for (const s of [-1, 1]) {
        const one = palmTrees({ height: () => 0.2 }, [[0, 0, 0.55]], materials), [x, z] = at(s * 1.75, 0.8);
        one.scale.setScalar(0.3);
        one.position.set(x, world.height(x, z) + 0.45, z);
        all.add(one);
    }
    return all;
}

// ---------------------------------------------------------------- where feet stop
function borders(world) {
    const line = (a, b) => world.addLine(...at(...a), ...at(...b));
    for (const r of world.site.walk) r.forEach((p, i) => {
        const q = r[(i + 1) % r.length], [a, b] = [back(...p), back(...q)];
        if (Math.abs(a[1]) < 0.35 && Math.abs(b[1]) < 0.35 && a[0] > -16.5 && a[0] < 12.5) return;       // the front, which has a door
        world.addLine(...p, ...q);
    });
    line([HOME, 0], [-1.0, 0]); line([1.0, 0], [EDGE, 0]);
    world.addCircle(...at(9.4, 4.6), 0.95);
    for (const x of [-1.75, 1.75]) world.addCircle(...at(x, 0.8), 0.35);
    for (const [x, z] of [[25.6, 24.6], [25.2, 12.3]]) world.addCircle(...at(x, z), 1.1);
    for (const s of [-1, 1]) world.addCircle(...at(s * 2.05, 48.4), 0.7);
    world.addCircle(...at(14.4, 11.5), 0.3); world.addCircle(-2083, 2128.5, 0.9); world.addCircle(...at(0, 48.6), 0.15);
}
