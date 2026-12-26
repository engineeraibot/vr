// Bar Stop, on the corner of Carrer del Pare Antoni Perelló: the door across the corner under its awning, the upper floor that
// steps out over the two streets, the terrace on the roof and the low wing. Outlines and heights are from the laser survey,
// doors, windows and colours were measured in the photo of the Catastro.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { V, box, leaf, plate, rect, roof, sheet, side } from './shapes.js';

// Local frame: x along the building from its corner to the east, z out towards the street in the south, y as in the world.
const FROM = [329.6, -143.6], TURN = 0.21;
const BASE = 3.66, TOP = 6.92, DECK = 6.75, KERB = 7.22, RAIL = 8.2;   // upper floor: foot, line under the parapet; terrace
const FLOOR = 0.62, DADO = 1.0;
const WHITE = rgb('#f3f1ea'), LINE = rgb('#dcd8cc'), RUST = rgb('#74402b'), WOOD = rgb('#8a4a22'), DARK = rgb('#4a2a1c'), SLAT = rgb('#5b3322');
const CLOTH = rgb('#d9c8a4'), PIPE = rgb('#9a9c9c'), CLAY = rgb('#c98a52'), EDGE = rgb('#8f5230'), ROCK = rgb('#d9bf92'), FLAT = rgb('#a9a69e'), IRON = [0.03, 0.03, 0.032];
const GLASS = [0.045, 0.048, 0.05], SKY = [0.12, 0.15, 0.17], O = [0, 0];

// the walls at the foot, and above them those of the upper floor, each from left to right as seen from the street
const NW = [-2.15, -9.78], LEFT = [-1.0, -1.85], RIGHT = [0.35, 0.24], SE = [21.9, 2.7], NE = [21.9, -9.6];
const UPPER = [[-2.3, -9.78], [-2.3, -5.95], [-1.8, -5.95], [-1.8, -1.66], [-1.35, -1.66], [-1.35, 0.5], [2.04, 0.5], [2.04, 1.35], [10.1, 1.35], [10.1, 1.9], [13.9, 1.9], [13.9, 2.35], [18.2, 2.35], [18.2, 2.75], [21.95, 2.75], [21.95, -2.1]];

const far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const facing = (a, b) => side(a[0], a[1], Math.atan2(a[1] - b[1], b[0] - a[0]));

export function buildBarStop(world, materials) {
    const group = new THREE.Group();
    if (!world.data.buildings.some(b => b.k === 'stop')) return group;
    group.position.set(FROM[0], 0, FROM[1]);
    group.rotation.y = TURN;
    const c = Math.cos(TURN), s = Math.sin(TURN), at = (x, z) => [FROM[0] + x * c + z * s, FROM[1] - x * s + z * c];
    const M = {};
    for (const k of ['plaster', 'stone', 'rubble', 'tiles', 'plain', 'dark', 'openings']) M[k] = new Mesher();
    const B = { world, M, at, text: lettering(), line: (a, b) => world.addLine(...at(...a), ...at(...b)) };
    street(B); door(B); upper(B); terrace(B); house(B); pots(B); stripes(B);
    for (const [a, b] of [[NW, LEFT], [RIGHT, SE], [SE, NE], [NE, NW]]) B.line(a, b);
    for (const k in M) if (!M[k].empty) group.add(M[k].mesh(materials[k], k !== 'dark'));
    group.add(B.text.mesh());
    return group;
}

// --- parts
// a window of small panes: dark glass, a wooden frame, `across` by `down` panes
function panes({ dark, plain }, m, x, y, w, h, across, down, z = -0.12, col = WOOD) {
    const p = (a, b) => new THREE.Vector3(x + a * w / 2, y + b * h, z - 0.02).applyMatrix4(m).toArray();
    dark.quad(p(-1, 0), p(1, 0), p(1, 1), p(-1, 1), O, O, O, O, GLASS, SKY);
    for (let i = 0; i <= across; i++) box(plain, m, x - w / 2 + 0.03 + i * (w - 0.06) / across, y, z, i % 2 ? 0.035 : 0.07, h, 0.05, col);
    for (let i = 0; i <= down; i++) box(plain, m, x, y + i * (h - 0.06) / down, z, w, i % down ? 0.035 : 0.06, 0.045, col);
}

const rod = (M, a, b, r, col) => {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), l = d.length();
    M.add(new THREE.BoxGeometry(r, l, r), new THREE.Matrix4().compose(p.add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), col);
};

// wrought iron in front of a window that swells out below, with curls at its foot
function grille({ dark, plain }, m, x, y, w, h) {
    const P = [[1, 0.06], [0.62, 0.07], [0.42, 0.12], [0.24, 0.24], [0.1, 0.3], [0.02, 0.26], [0, 0.2]], q = (a, t, o) => new THREE.Vector3(a, y + t * h, o).applyMatrix4(m).toArray();
    const n = Math.round(w / 0.13);
    for (let i = 0; i <= n; i++) {
        const a = x - w / 2 + i * w / n;
        for (let k = 0; k + 1 < P.length; k++) rod(plain, q(a, ...P[k]), q(a, ...P[k + 1]), 0.018, IRON);
        if (i < n) plain.add(new THREE.TorusGeometry(0.05, 0.007, 3, 8).translate(a + w / n / 2, y + 0.3 * h, 0.215), m, IRON);
    }
    for (const k of [0, 2, 3, 6]) {
        const [t, o] = P[k];
        rod(plain, q(x - w / 2, t, o), q(x + w / 2, t, o), 0.024, IRON);
        for (const e of [-1, 1]) rod(plain, q(x + e * w / 2, t, 0), q(x + e * w / 2, t, o), 0.022, IRON);
    }
    // plants that hang through the bars
    const green = rgb('#6f7f45');
    for (let i = 0; i < 60; i++) {
        const a = x - w * 0.3 + (i * 0.618 % 1) * w * 0.45, d = 0.1 + (i * 0.37 % 1) * 0.42, k = 0.7 + (i * 0.23 % 1) * 0.6;
        plain.add(new THREE.PlaneGeometry(0.028, d).rotateY(i).translate(a, y + 0.08 * h + 0.06 - d / 2, 0.2 + (i % 5) * 0.03), m, green.map(v => v * k));
        plain.add(new THREE.PlaneGeometry(0.028, d).rotateY(i + Math.PI).translate(a, y + 0.08 * h + 0.06 - d / 2, 0.2 + (i % 5) * 0.03), m, green.map(v => v * k));
    }
}

// cloth on two arms, from `y` at the wall to its hem `out` metres away, with the words on the hem
function awning(B, m, x0, x1, y, drop, out, words) {
    const { plain } = B.M, p = (x, h, o) => new THREE.Vector3(x, h, o).applyMatrix4(m).toArray(), f = y - drop, shade = CLOTH.map(k => k * 0.72);
    plain.quad(p(x0, f, out), p(x1, f, out), p(x1, y, 0.06), p(x0, y, 0.06), O, O, O, O, CLOTH);
    plain.quad(p(x1, f - 0.01, out), p(x0, f - 0.01, out), p(x0, y - 0.02, 0.06), p(x1, y - 0.02, 0.06), O, O, O, O, shade);
    for (const [z, e] of [[out, 1], [out - 0.012, -1]]) plain.quad(p(e > 0 ? x0 : x1, f - 0.24, z), p(e > 0 ? x1 : x0, f - 0.24, z), p(e > 0 ? x1 : x0, f, z), p(e > 0 ? x0 : x1, f, z), O, O, O, O, e > 0 ? CLOTH : shade);
    box(plain, m, (x0 + x1) / 2, y - 0.05, 0.05, x1 - x0, 0.1, 0.1, LINE);
    for (const x of [x0 + 0.08, x1 - 0.08]) { rod(plain, p(x, f - 0.02, out - 0.04), p(x, y - 1.15, 0.05), 0.03, DARK); box(plain, m, x, y - 1.22, 0.03, 0.07, 0.14, 0.05, DARK); }
    B.text.put(words, m, (x0 + x1) / 2, f - 0.215, out + 0.012, 0.19);
}

const slats = ({ openings, plain }, m, x, y, w, h, z = 0.02) => { leaf(openings, m, 'persiana', x, y, w, h, z, SLAT); box(plain, m, x, y - 0.06, 0.03, w + 0.12, 0.06, 0.1, LINE); };

// --- the ground floor along both streets
function street(B) {
    const { M } = B, W = facing(NW, LEFT), S = facing(RIGHT, SE), w = far(NW, LEFT), s = far(RIGHT, SE);
    const west = [[3.73, 1.34, 1.85, 1.62], [6.42, 1.34, 1.9, 1.62]], south = [[3.98, 1.32, 1.8, 1.64], [7.79, 1.32, 1.8, 1.64]];
    const slit = [13.27, 2.12, 0.36, 0.84], small = [15.86, 1.58, 1.75, 1.35], shed = [19.45, -0.05, 1.42, 2.98];
    const wall = (m, l, holes) => plate(M.plain, m, sheet(0, l, -1.4, BASE, holes.map(q => rect(...q))), -0.3, 0.3, WHITE);
    wall(W, w, west); wall(S, s, [...south, slit, small, shed]);
    for (const [m, a, b] of [[W, 0, 1.08], [W, 1.86, w], [S, 0, 18.74], [S, 20.16, s]]) plate(M.plain, m, sheet(a, b, -1.4, DADO), 0, 0.02, RUST);
    for (const [m, list] of [[W, west], [S, south]]) for (const q of list) { panes(M, m, ...q, 6, 4); grille(M, m, q[0], q[1], q[2] + 0.12, q[3]); box(M.plain, m, q[0], q[1] - 0.05, 0.02, q[2] + 0.1, 0.05, 0.14, LINE); }

    // by the back corner of the west side: a painted panel, a slatted hatch, a round hole
    box(M.plain, W, 1.16, -0.6, 0.01, 1.44, 2.75, 0.03, WHITE);
    box(M.plain, W, 1.16, 2.15, 0.02, 1.5, 0.05, 0.06, PIPE);
    box(M.plain, W, 1.47, -0.6, 0.03, 0.76, 2.52, 0.03, PIPE);
    leaf(M.openings, W, 'persiana', 1.47, 0.0, 0.7, 1.88, 0.05, rgb('#8d8f90'));
    M.dark.add(new THREE.CircleGeometry(0.1, 12).translate(1.23, 3.32, 0.006), W, IRON);

    awning(B, W, 2.15, 4.95, 3.45, 0.42, 1.1, 'Rte. STOP');
    awning(B, W, 5.0, 7.72, 3.45, 0.42, 1.1, 'RESTAURANTE');
    awning(B, S, 2.55, 5.4, 3.42, 0.3, 0.8, 'Bar STOP');
    awning(B, S, 6.4, 9.2, 3.42, 0.3, 0.8, 'Rte. STOP');

    // the wing: a slit, a window with its shutters ajar, a metal door
    panes(M, S, ...slit, 1, 1, -0.1, DARK);
    panes(M, S, ...small, 2, 1, -0.16, DARK);
    for (const e of [-1, 1]) leaf(M.openings, S, 'persiana', small[0] + e * 0.6, small[1], 0.55, small[3], -0.04, SLAT);
    box(M.plain, S, small[0], small[1] - 0.05, 0.02, small[2] + 0.1, 0.05, 0.1, LINE);
    box(M.plain, S, shed[0], shed[1], -0.16, shed[2], shed[3], 0.04, rgb('#77706a'));
    for (let y = 0.1; y < 2.9; y += 0.14) box(M.plain, S, shed[0], y, -0.135, shed[2], 0.02, 0.02, rgb('#5c5651'));

    // beside the entrance: the menu in its case, the plaque, the letter box and the yellow badge
    box(M.plain, S, 1.02, 1.25, 0.03, 0.88, 0.98, 0.07, DARK);
    box(M.plain, S, 1.02, 1.32, 0.045, 0.74, 0.84, 0.06, rgb('#b9c2ae'));
    for (const [x, y, a, b] of [[0.86, 1.62, 0.24, 0.46], [1.14, 1.72, 0.22, 0.36], [1.18, 1.38, 0.18, 0.24]]) box(M.plain, S, x, y, 0.078, a, b, 0.002, rgb('#e9e7da'));
    box(M.plain, S, 1.05, 2.36, 0.02, 0.72, 0.92, 0.05, rgb('#7d7a70'));
    box(M.plain, S, 0.33, 1.42, 0.08, 0.28, 0.34, 0.14, rgb('#e6dcc4'));
    M.plain.add(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 18).rotateX(Math.PI / 2).translate(7.8, 2.42, 0.01), W, rgb('#d8a52c'));

    // cables under the upper floor and the rain pipes
    for (const [m, l] of [[W, w], [S, s]]) box(M.plain, m, l / 2, BASE - 0.12, 0.03, l, 0.05, 0.05, rgb('#3a3835'));
    for (const [m, x] of [[W, w - 0.07], [S, 1.72], [S, 9.83], [S, 17.93]]) M.plain.add(new THREE.CylinderGeometry(0.05, 0.05, BASE + 1, 8).translate(x, (BASE - 1) / 2, 0.07), m, PIPE);
}

// --- the door, set back in the corner at the top of four steps
function door(B) {
    const { M, world, at } = B, m = facing(LEFT, RIGHT), l = far(LEFT, RIGHT), mid = 1.22, W = 1.72, IN = 0.85, H = 2.95;
    plate(M.plain, m, sheet(0, l, H, BASE), -0.3, 0.3, WHITE);
    for (const e of [-1, 1]) {                                    // the slanting sides
        const x = e < 0 ? 0 : l, a = new THREE.Vector3(x, 0, 0), b = new THREE.Vector3(mid + e * W / 2, 0, -IN), p = [a, b].map(q => q.applyMatrix4(m)).map(q => [q.x, q.z]);
        const [u, v] = e < 0 ? p : [p[1], p[0]], k = facing(u, v), n = far(u, v);
        plate(M.plain, k, sheet(0, n, -0.6, BASE), -0.2, 0.2, WHITE);
        rod(M.plain, new THREE.Vector3(e < 0 ? 0.12 : n - 0.12, 1.42, 0.09).applyMatrix4(k).toArray(), new THREE.Vector3(e < 0 ? n - 0.15 : 0.15, 1.72, 0.09).applyMatrix4(k).toArray(), 0.075, rgb('#8a6a40'));
        B.line(u, v);
    }
    box(M.plain, m, l / 2, H, -0.55, l, 0.1, 1.1, WHITE);
    // three leaves with small panes above wooden panels
    panes(M, m, mid, FLOOR + 0.72, W, H - FLOOR - 0.72, 6, 4, -IN - 0.02);
    for (const i of [-1, 0, 1]) {
        const x = mid + i * W / 3;
        box(M.plain, m, x, FLOOR, -IN - 0.03, W / 3 - 0.01, 0.74, 0.06, WOOD);
        box(M.plain, m, x, FLOOR + 0.12, -IN + 0.005, W / 3 - 0.16, 0.48, 0.02, WOOD.map(k => k * 1.2));
        for (const [y, h] of [[FLOOR + 0.8, 0.95]]) M.plain.add(new THREE.PlaneGeometry(W / 3 - 0.12, h).translate(x, y + h / 2, -IN - 0.035), m, rgb('#b9b59f'));      // curtains
    }
    for (const e of [-0.5, 0.5]) box(M.plain, m, mid + e * W / 3, FLOOR, -IN + 0.01, 0.05, H - FLOOR, 0.05, WOOD.map(k => k * 0.8));
    B.line(...[-1, 1].map(e => new THREE.Vector3(mid + e * W / 2, 0, -IN).applyMatrix4(m)).map(q => [q.x, q.z]));
    // steps of tiles with a darker nosing; the feet climb them
    const OUT = [0.8, 0.54, 0.28, 0.02];
    OUT.forEach((o, i) => {
        const y = -0.06 + 0.17 * (i + 1), a = i < 3 ? l + 0.04 : l;
        box(M.plain, m, l / 2, -0.5, (o - IN) / 2, a, y + 0.45, o + IN, CLAY);
        box(M.plain, m, l / 2, y - 0.05, (o - IN) / 2 + 0.01, a + 0.02, 0.055, o + IN + 0.02, EDGE);
    });
    const inv = m.clone().invert(), v = new THREE.Vector3(), c = Math.cos(TURN), s = Math.sin(TURN);
    world.decks.push((X, Z) => {
        const dx = X - FROM[0], dz = Z - FROM[1];
        if (Math.abs(dx) > 5 || Math.abs(dz) > 5) return -Infinity;
        v.set(dx * c - dz * s, 0, dx * s + dz * c).applyMatrix4(inv);
        if (v.x < 0 || v.x > l || v.z > OUT[0] || v.z < -IN) return -Infinity;
        return -0.055 + 0.17 * OUT.filter(o => v.z < o).length;
    });
    awning(B, m, 0.02, l - 0.02, 3.45, 0.5, 0.95, 'Rte. STOP');
}

// --- the upper floor in steps, with brown shutters
function upper(B) {
    const { M } = B, walls = UPPER.slice(1).map((b, i) => facing(UPPER[i], b)), len = UPPER.slice(1).map((b, i) => far(UPPER[i], b));
    const holes = { 2: [[0.72, 4.9, 0.6, 1.43], [2.7, 4.92, 1.12, 1.4]], 5: [[1.18, 4.9, 1.03, 1.18]], 7: [[2.27, 4.92, 2.1, 1.17], [6.48, 4.98, 1.95, 1.17]], 9: [[1.18, 4.88, 1.02, 1.22]], 11: [[2.2, 4.9, 1.1, 1.22]], 13: [[2.2, 4.94, 1.05, 1.18]] };
    walls.forEach((m, i) => {
        const wing = i > 8, l = len[i], z = i < 14 ? UPPER[i][1] : 0;
        if (i < 14) plate(M.plain, m, sheet(0, l, BASE, wing ? 6.92 : KERB), -0.2, 0.2, WHITE);
        else plate(M.plain, m, new THREE.Shape([V(0, BASE), V(l, BASE), V(l, 7.8), V(0, 6.72)]), -0.2, 0.2, WHITE);
        for (const q of holes[i] || []) slats(M, m, ...q);
        if (!wing && l > 0.6) box(M.plain, m, l / 2, TOP, 0.03, l, 0.1, 0.08, LINE);
        if (!wing) box(M.plain, m, l / 2, KERB - 0.06, -0.05, l, 0.08, 0.2, WHITE);
    });
    // seen from below, where it stands out over the pavement
    const soffit = new THREE.Shape([...UPPER, [2, -2], [2, -9.78]].map(p => V(p[0], p[1])));
    M.plain.add(new THREE.ShapeGeometry(soffit).rotateX(Math.PI / 2).translate(0, BASE, 0), new THREE.Matrix4(), WHITE.map(k => k * 0.8));
    // the round hole, the old picture below the window, the name and the sign on the corner
    M.dark.add(new THREE.CircleGeometry(0.12, 14).translate(1.22, 6.25, 0.006), walls[0], IRON);
    M.plain.add(new THREE.TorusGeometry(0.13, 0.03, 5, 14).translate(1.22, 6.25, 0.01), walls[0], LINE);
    box(M.plain, walls[2], 2.72, 3.82, 0.02, 1.9, 0.96, 0.05, DARK);
    B.text.put('*picture', walls[2], 2.72, 3.86, 0.05, 0.88);
    B.text.put('*bar', walls[4], 1.12, 6.0, 0.01, 0.6);
    B.text.put('*stop', walls[4], 1.16, 4.41, 0.012, 1.24);
    // rain pipes and the round red sign on its bracket
    const pipe = (x, z, y0, y1, col = PIPE) => M.plain.add(new THREE.CylinderGeometry(0.045, 0.045, y1 - y0, 8).translate(x, (y0 + y1) / 2, z), new THREE.Matrix4(), col);
    pipe(-1.87, -5.88, BASE - 0.2, 7.1, WHITE); pipe(1.97, 0.57, BASE - 0.1, 7.1); pipe(7.4, 1.41, BASE - 0.1, 7.2, WHITE); pipe(10.03, 1.97, BASE - 0.1, 6.8);
    const k = side(1.2, 1.25, -0.75);
    M.plain.add(new THREE.CylinderGeometry(0.44, 0.44, 0.16, 28).rotateX(Math.PI / 2).translate(0, 4.15, 0), k, rgb('#b3201c'));
    M.plain.add(new THREE.TorusGeometry(0.44, 0.02, 5, 28).translate(0, 4.15, 0.08), k, rgb('#8c1512'));
    rod(M.plain, [1.2, 3.72, 1.25], [1.6, 3.62, 0.45], 0.035, DARK); rod(M.plain, [1.2, 4.55, 1.25], [1.5, 4.55, 0.5], 0.035, DARK);
}

// --- the terrace on the roof behind its iron railing
function terrace(B) {
    const { M } = B, up = new THREE.Matrix4(), path = [[-2.2, -7.35], [-2.2, -5.85], [-1.7, -5.85], [-1.7, -1.56], [-1.25, -1.56], [-1.25, 0.4], [2.14, 0.4], [2.14, 1.25], [10.0, 1.25], [10.0, -0.6]];
    const floor = new THREE.Shape([...UPPER.slice(0, 9), [10.1, -2.2], [2, -2.2], [2, -9.78]].map(p => V(p[0], -p[1])));
    M.plaster.add(new THREE.ShapeGeometry(floor).rotateX(-Math.PI / 2).translate(0, DECK, 0), up, rgb('#e4e2da'), 4);
    plate(M.plain, facing([10.1, 1.35], [10.1, -2.2]), sheet(0, 3.55, DECK, KERB), -0.2, 0.2, WHITE);
    for (let i = 0; i + 1 < path.length; i++) {
        const a = path[i], b = path[i + 1], l = far(a, b), n = Math.max(2, Math.round(l / 0.125)), m = facing(a, b);
        for (const [y, h] of [[KERB + 0.06, 0.03], [RAIL - 0.04, 0.045]]) box(M.plain, m, l / 2, y, 0, l, h, 0.04, IRON);
        for (let k = 0; k <= n; k++) box(M.plain, m, k * l / n, KERB, 0, k % n ? 0.016 : 0.045, RAIL - KERB, k % n ? 0.016 : 0.045, IRON);
    }
    // inside of the parapet
    for (let i = 0; i < 8; i++) { const m = facing(UPPER[i + 1], UPPER[i]), l = far(UPPER[i], UPPER[i + 1]); plate(M.plain, m, sheet(-0.2, l + 0.2, DECK, KERB), 0.18, 0.03, WHITE); }
}

// --- the taller house behind the terrace, the roof of the wing and the flat roofs of the yard
function house(B) {
    const { M } = B, up = new THREE.Matrix4(), X0 = 2, X1 = 11.05, Z0 = -9.78, Z1 = -2.2, EAVE = 9.0, RIDGE = 10.05, MID = 6.55;
    const gable = l => new THREE.Shape([V(0, 6), V(l, 6), V(l, EAVE), V(l / 2, RIDGE), V(0, EAVE)]);
    plate(M.plain, facing([X0, Z1], [X1, Z1]), gable(X1 - X0), -0.2, 0.2, WHITE);
    const north = new THREE.Shape([V(0, -2.4), V(X1 + 2.3, -2.4), V(X1 + 2.3, 7.6), V(X1 + 2.15, 8.0), V(X1 - X0, 8.95), V((X1 - X0) / 2, RIDGE), V(0, EAVE)]);
    plate(M.plain, facing([X1, Z0], [-2.3, Z0]), north, -0.2, 0.2, WHITE);
    const west = facing([X0, Z0], [X0, Z1]);
    plate(M.plain, west, sheet(0, Z1 - Z0, 6, EAVE), -0.2, 0.2, WHITE);
    plate(M.plain, facing([X1, Z1], [X1, Z0]), sheet(0, Z1 - Z0, 2, EAVE), -0.2, 0.2, WHITE);
    slats(M, west, 3.4, DECK + 0.02, 0.95, 2.05); slats(M, west, 5.95, 8.02, 0.7, 0.45);
    slats(M, facing([X0, Z1], [X1, Z1]), 3.0, DECK + 0.02, 0.95, 2.05); slats(M, facing([X0, Z1], [X1, Z1]), 6.2, 7.6, 1.1, 1.1);
    const e = 0.28, drop = e * (RIDGE - EAVE) / (MID - X0);
    for (const [x, k] of [[X0 - e, 1], [X1 + e, -1]]) {
        roof(M.tiles, [x, EAVE - drop + 0.06, Z0 - 0.15], [x, EAVE - drop + 0.06, Z1 + 0.15], [MID, RIDGE + 0.06, Z1 + 0.15], [MID, RIDGE + 0.06, Z0 - 0.15]);
        box(M.tiles, up, x + k * 0.1, EAVE - drop - 0.06, (Z0 + Z1) / 2, 0.2, 0.1, Z1 - Z0 + 0.3, [0.85, 0.75, 0.68]);
    }
    M.tiles.add(new THREE.CylinderGeometry(0.11, 0.11, Z1 - Z0 + 0.3, 8).rotateX(Math.PI / 2).translate(MID, RIDGE + 0.04, (Z0 + Z1) / 2), up, [0.95, 0.85, 0.78]);
    // the lower roof on the corner by the neighbour's field
    plate(M.plain, facing([-2.2, Z0], [-2.2, -7.4]), sheet(0, 2.38, KERB - 0.3, 7.85), -0.2, 0.2, WHITE);
    plate(M.plain, facing([-2.2, -7.4], [X0, -7.4]), new THREE.Shape([V(0, DECK), V(4.2, DECK), V(4.2, 8.85), V(0, 7.85)]), -0.2, 0.2, WHITE);
    slats(M, facing([-2.2, -7.4], [X0, -7.4]), 2.9, DECK + 0.02, 0.85, 1.7);
    roof(M.tiles, [-2.48, 7.84, Z0 - 0.15], [-2.48, 7.84, -7.2], [X0, 8.92, -7.2], [X0, 8.92, Z0 - 0.15]);
    box(M.tiles, up, -2.4, 7.72, (Z0 - 7.35) / 2, 0.18, 0.1, 2.5, [0.85, 0.75, 0.68]);
    // chimney and aerial
    box(M.plain, up, 1.55, 8.2, -7.85, 0.6, 1.9, 0.5, WHITE); box(M.plain, up, 1.55, 10.1, -7.85, 0.72, 0.08, 0.62, LINE); box(M.plain, up, 1.55, 10.3, -7.85, 0.66, 0.07, 0.56, LINE);
    for (const x of [1.32, 1.78]) box(M.plain, up, x, 10.18, -7.85, 0.09, 0.13, 0.45, LINE);
    rod(M.plain, [2.0, 9, -7.7], [2.0, 11.9, -7.7], 0.04, PIPE); rod(M.plain, [1.3, 11.6, -7.9], [2.3, 11.6, -7.6], 0.025, PIPE);
    for (let i = 0; i < 7; i++) rod(M.plain, [1.35 + i * 0.13, 11.6, -8.2 + i * 0.04], [1.25 + i * 0.13, 11.6, -7.6 + i * 0.04], 0.012, PIPE);

    // the wing: one slope down to the street, its eave in three steps
    const top = -2.1, y = z => 7.86 - (z - top) * 0.225;
    for (const [a, b, z] of [[10.1, 13.9, 1.9], [13.9, 18.2, 2.35], [18.2, 21.95, 2.75]]) {
        const o = z + 0.28;
        roof(M.tiles, [a, y(o) + 0.05, o], [b + (b > 21 ? 0.12 : 0), y(o) + 0.05, o], [b + (b > 21 ? 0.12 : 0), y(top) + 0.05, top], [a, y(top) + 0.05, top]);
        box(M.tiles, up, (a + b) / 2, y(o) - 0.07, o - 0.1, b - a, 0.1, 0.2, [0.85, 0.75, 0.68]);
        box(M.plain, up, (a + b) / 2, y(o) - 0.13, z + 0.08, b - a, 0.1, 0.16, WHITE);
    }
    plate(M.plain, facing([10.1, -2.2], [10.1, 1.9]), new THREE.Shape([V(0, DECK), V(4.1, DECK), V(4.1, y(1.9)), V(0, y(-2.2))]), -0.05, 0.1, WHITE);
    plate(M.plain, facing([21.95, top], [10.1, top]), sheet(0, 11.85, 2, 7.84), -0.2, 0.2, WHITE);
    plate(M.plain, facing(SE, [21.9, -2.1]), sheet(0, 4.8, -1.4, BASE), -0.25, 0.25, WHITE);
    // the yard behind, built over: flat roofs at three heights
    for (const [a, b, z0, z1, h] of [[X1, 15.2, Z0 + 0.15, top - 0.2, 6.25], [15.2, 21.9, -9.6, -5, 4.85], [15.2, 21.9, -5, top - 0.2, 5.9]]) {
        box(M.plain, up, (a + b) / 2, -2.4, (z0 + z1) / 2, b - a, h + 2.4, z1 - z0, WHITE);
        box(M.plain, up, (a + b) / 2, h, (z0 + z1) / 2, b - a - 0.3, 0.02, z1 - z0 - 0.3, FLAT);
    }
    M.plain.add(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 16).translate(16.2, 5.2, -8.4), up, rgb('#cfd2d0'));
    box(M.plain, up, 18.2, 4.9, -6.5, 3.6, 0.35, 0.35, rgb('#c3c7c6'));
}

// --- small palms in tubs of rough stone on the pavement
function pots({ M, world, at }) {
    for (const [x, z] of [[-1.42, -2.75], [1.25, 0.92], [6.95, 1.55]]) {
        const y = world.floor(...at(x, z)) - 0.02, g = rgb('#5f7a3c'), r = 0.4;
        M.rubble.prism(x, y, z, r * 0.95, r, 0.42, 11, 0.9, ROCK, x);
        M.plain.prism(x, y + 0.4, z, r * 0.85, r * 0.85, 0.03, 11, 1, rgb('#4a3626'));
        world.addCircle(...at(x, z), r + 0.05);
        for (let i = 0; i < 26; i++) {
            const a = i * 2.4, tilt = 1.3 - 1.25 * i / 26, long = 0.8, d = [Math.cos(a), Math.sin(a)], k = g.map(v => v * (0.7 + 0.5 * (i * 7 % 10) / 10));
            const p = (u, w) => [x + d[0] * u * long * Math.cos(tilt) - d[1] * w, y + 0.45 + u * long * Math.sin(tilt) - 0.32 * u * u * long, z + d[1] * u * long * Math.cos(tilt) + d[0] * w];
            for (const [u, v, w, o] of [[0, 0.5, 0.03, 0.06], [0.5, 1, 0.06, 0.004]]) { M.plain.quad(p(u, -w), p(u, w), p(v, o), p(v, -o), O, O, O, O, k); M.plain.quad(p(u, w), p(u, -w), p(v, -o), p(v, o), O, O, O, O, k); }
        }
    }
}

// --- the pedestrian crossing in front, seven white stripes as they lie in the aerial photo of 2024
function stripes({ M, world }) {
    const c = Math.cos(TURN), s = Math.sin(TURN), white = rgb('#e9e7e0');
    for (let i = 0; i < 7; i++) {
        const p = (u, v) => {
            const x = 319.7 + 3.3 * (i + v) / 6.5 + 2.4 * u, z = -138.5 + 4.6 * (i + v) / 6.5 - 1.67 * u, dx = x - FROM[0], dz = z - FROM[1];
            return [dx * c - dz * s, world.height(x, z) + 0.02, dx * s + dz * c];
        };
        for (let k = 0; k < 4; k++) M.plain.quad(p(k / 4, 0.5), p((k + 1) / 4, 0.5), p((k + 1) / 4, 0), p(k / 4, 0), O, O, O, O, white);
    }
}

// --- the words on the awnings and the wall, all on one sheet
function lettering() {
    const S = 512, c = document.createElement('canvas'), M = new Mesher(), INK = '#7a3a24';
    c.width = c.height = S;
    const g = c.getContext('2d'), spot = {};
    const words = (name, x, y, w, h, draw) => { spot[name] = [x, y, w, h]; g.save(); g.translate(x, y); draw(w, h); g.restore(); };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    ['Rte. STOP', 'RESTAURANTE', 'Bar STOP'].forEach((t, i) => words(t, 0, i * 52 + 4, i === 1 ? 400 : 300, 44, (w, h) => { g.fillStyle = INK; g.font = '700 42px Georgia, "Times New Roman", serif'; g.fillText(t, w / 2, h / 2 + 2, w - 6); }));
    words('*bar', 0, 168, 250, 88, () => {                         // square strokes, as painted on the wall
        g.strokeStyle = '#24262a'; g.lineWidth = 13;
        const path = (...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
        path([12, 7], [66, 7], [66, 38], [74, 46], [74, 81], [12, 81], [12, 7]); path([12, 43], [70, 43]);
        path([94, 88], [94, 7], [154, 7], [154, 88]); path([94, 50], [154, 50]);
        path([178, 88], [178, 7], [236, 7], [236, 48], [178, 48]); path([206, 48], [240, 86]);
    });
    words('*stop', 260, 160, 240, 240, w => {
        const r = w / 2, ring = (k, col) => { g.fillStyle = col; g.beginPath(); g.arc(r, r, k, 0, 7); g.fill(); };
        ring(119, '#6f7067'); ring(104, '#b23a2c'); ring(94, '#f1eee6');
        g.strokeStyle = '#b23a2c'; g.lineWidth = 11; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(r - 84, 76); g.lineTo(r + 84, 76); g.lineTo(r, 212); g.closePath(); g.stroke();
        g.fillStyle = '#26282c'; g.font = '700 34px Verdana, Arial, sans-serif'; g.fillText('BAR', r, 52); g.font = '700 38px Verdana, Arial, sans-serif'; g.fillText('STOP', r, 107, 104);
    });
    words('*picture', 0, 410, 186, 94, (w, h) => {                 // an old view in browns; only the tones of it can be made out
        const f = g.createLinearGradient(0, 0, 0, h);
        f.addColorStop(0, '#b7a78c'); f.addColorStop(0.3, '#8f7c62'); f.addColorStop(0.42, '#4e4032'); f.addColorStop(1, '#2c241d');
        g.fillStyle = f; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(190,170,140,0.5)';
        for (let i = 0; i < 16; i++) g.fillRect(8 + i * 11, 36 + (i * 7 % 9), 8, 10 + (i * 5 % 8));
    });
    return {
        put(name, m, x, y, z, h) {                                // middle, foot, height
            const [a, b, w, k] = spot[name], l = h * w / k, u = [a / S, (a + w) / S], v = [1 - (b + k) / S, 1 - b / S];
            const p = (i, j) => new THREE.Vector3(x + (i - 0.5) * l, y + j * h, z).applyMatrix4(m).toArray();
            M.quad(p(0, 0), p(1, 0), p(1, 1), p(0, 1), [u[0], v[0]], [u[1], v[0]], [u[1], v[1]], [u[0], v[1]], [1, 1, 1]);
        },
        mesh() {
            const map = new THREE.CanvasTexture(c);
            map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
            return M.mesh(new THREE.MeshLambertMaterial({ map, transparent: true, vertexColors: true }), false);
        },
    };
}
