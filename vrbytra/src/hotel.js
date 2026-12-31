// Hotel Bytra, on the corner opposite the church: the front with its three stone balconies, the set-back attic behind the
// balustrade, the long side with the low wing, the courtyard, the pool on its terrace and the two terraces on the roof.
// After photos that the hotel made for this model; the outlines and the heights of the roofs are from the laser survey.
import * as THREE from 'three';
import { Mesher, rgb } from '../../vrpetra/src/build.js';
import { V, arch, box, leaf, plate, rect, roof, sheet, side } from '../../vrpetra/src/shapes.js';
import { shrubs } from '../../vrpetra/src/props.js';
import { DECK, F1, FROM, LEN, POOL, S0, S1, TURN, G as YARD, wing as onWing } from './frame.js';

// Local frame: x along the front from the corner with the street of the church, z out towards the street in front,
// y as in the world. All of the building lies at z < 0.
const ROSE = rgb('#f6e4d8'), CREAM = rgb('#e6dccd'), STONE = rgb('#ddd2c0'), WARM = rgb('#dcc3a0'), DADO = rgb('#a3988f');
const TAUPE = rgb('#a08c78'), WOOD = rgb('#6a3d22'), TILE = rgb('#cf9071'), RUBBLE = rgb('#fdeddb'), IRON = [0.03, 0.03, 0.032];
const GLASS = [0.045, 0.05, 0.05], SKY = [0.13, 0.17, 0.19], ROPE = rgb('#b98d58'), TEAK = rgb('#a87840'), CUSHION = rgb('#8d8074'), GREY = rgb('#6b645e'), RUST = rgb('#7c4527');
const WHITE = rgb('#f1efea'), POT = rgb('#b98f6c'), CLAY = rgb('#c0643a');

export function buildHotel(world, materials) {
    const group = new THREE.Group();
    if (!world.data.buildings.some(b => b.k === 'hotel')) return group;
    group.position.set(FROM[0], 0, FROM[1]);
    group.rotation.y = TURN;
    const c = Math.cos(TURN), s = Math.sin(TURN);
    const M = {};
    for (const k of ['plaster', 'stone', 'rubble', 'tiles', 'plain', 'dark', 'openings', 'leaves', 'glass']) M[k] = new Mesher();
    const H = {
        world, M, bushes: [], sprigs: [], at: (x, z) => [FROM[0] + x * c + z * s, FROM[1] - x * s + z * c],
        line(a, b, lo, hi) { world.addLine(...this.at(...a), ...this.at(...b), lo, hi); },
        block(x, z, w, d, lo, hi) {
            const p = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
            p.forEach((q, i) => this.line(q, p[(i + 1) % 4], lo, hi));
        },
    };
    front(H); corner(H); attic(H); terraces(H); wing(H); yard(H); pool(H); furniture(H, group, materials); floors(H);
    for (let i = 0; i < M.tiles.col.length; i += 3) { M.tiles.col[i] *= 1.12; M.tiles.col[i + 1] *= 0.9; M.tiles.col[i + 2] *= 0.78; }     // new tiles
    neighbour(H);
    // leaves, chairs and cloth are thin: they show from both sides
    const both = m => Object.assign(m.clone(), { side: THREE.DoubleSide, onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey });
    for (const k in M) if (M[k].pos.length) group.add(M[k].mesh(k === 'plain' || k === 'leaves' || k === 'tiles' ? both(materials[k]) : k === 'glass' ? new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }) : materials[k], k !== 'dark' && k !== 'glass'));
    group.add(lettering());
    return group;
}

// --- parts used all over the house. A wall runs from a to b, seen from outside from left to right.
const facing = (a, b) => side(a[0], a[1], Math.atan2(a[1] - b[1], b[0] - a[0]));
const far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const flat = (M, y, col, scale, ...p) => {                        // a level floor through points in any order round it
    const v = p.map(([x, z]) => [x, y, z]), up = (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) > 0;
    if (!up) v.reverse();
    for (let i = 1; i + 1 < v.length; i++) M.tri(v[0], v[i], v[i + 1], ...[v[0], v[i], v[i + 1]].map(q => [q[0] / scale, q[2] / scale]), col);
};
const bar = (M, a, b, r, col) => {                                // a thin rod between two points
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), l = d.length();
    M.add(new THREE.BoxGeometry(r, l, r), new THREE.Matrix4().compose(p.add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), col);
};
const PROFILE = [[0.075, 0], [0.075, 0.1], [0.045, 0.14], [0.05, 0.3], [0.075, 0.5], [0.04, 0.72], [0.045, 0.86], [0.07, 0.9], [0.07, 1]];
const baluster = (M, m, x, y, z, h, col, r = 1) => M.add(new THREE.LatheGeometry(PROFILE.map(([a, t]) => V(a * r, t * h)), 7).translate(x, y, z), m, col);

// A glazed door or window in a frame, some way back in its opening; panes: how many leaves, bars: heights of the glazing bars
// With `clear` one looks through it into the rooms
function glazing({ dark, plain, glass }, m, x, y, w, h, panes, bars, col, z = -0.3, kick = 0, clear = false) {
    if (clear) dark = glass;
    const at = (a, b) => new THREE.Vector3(x + a * w / 2, y + b * h, z - 0.02).applyMatrix4(m).toArray(), t = [0, 0];
    dark.quad(at(-1, 0), at(1, 0), at(1, 0.55), at(-1, 0.55), t, t, t, t, GLASS, SKY);
    dark.quad(at(-1, 0.55), at(1, 0.55), at(1, 1), at(-1, 1), t, t, t, t, SKY, GLASS);
    box(plain, m, x, y + h - 0.07, z, w, 0.07, 0.06, col);
    box(plain, m, x, y, z, w, 0.09 + kick, 0.06, col);
    for (let i = 0; i <= panes; i++) box(plain, m, x - w / 2 + 0.04 + i * (w - 0.08) / panes, y, z, i % panes ? 0.1 : 0.08, h, 0.065, col);
    for (const b of bars) box(plain, m, x, y + b, z, w, 0.035, 0.05, col);
}

// Slatted shutters: closed in the opening, or folded back against its sides
function shutters({ openings, plain }, m, x, y, w, h, open) {
    if (!open) return leaf(openings, m, 'persiana', x, y, w, h, -0.03, TAUPE);
    for (const e of open) {
        const k = m.clone().multiply(new THREE.Matrix4().makeRotationY(e * -1.35).setPosition(x + e * (w / 2 - 0.03), 0, -0.01));
        box(plain, k, -e * w / 4, y, -0.02, w / 2, h, 0.03, TAUPE);
        for (const f of [0, Math.PI]) leaf(openings, k.clone().multiply(new THREE.Matrix4().makeRotationY(f).setPosition(-e * w / 4, 0, -0.02)), 'persiana', 0, y, w / 2, h, 0.02, TAUPE);
    }
}

// Roughcast panels between cream lines, with a round notch where two meet; free: stretches [from, to] without them
function dado({ plaster, plain }, m, from, to, top, foot, free) {
    let x = from;
    const runs = [];
    for (const [a, b] of [...free, [to, to]]) { if (a > x + 0.05) runs.push([x, a]); x = Math.max(x, b); }
    for (const [a, b] of runs) {
        plate(plaster, m, sheet(a, b, -0.6, foot - 0.03), 0, 0.045, DADO.map(k => k * 1.15), 1.6);
        plate(plain, m, sheet(a, b, foot - 0.03, top + 0.03), 0, 0.02, ROSE);
        const n = Math.max(1, Math.round((b - a) / 0.54)), w = (b - a) / n, q = 0.07;
        for (let i = 0; i < n; i++) {
            const l = a + i * w + 0.02, r = l + w - 0.04, p = new THREE.Shape();
            p.moveTo(l + q, foot); p.lineTo(r - q, foot); p.quadraticCurveTo(r - q, foot + q, r, foot + q); p.lineTo(r, top - q); p.quadraticCurveTo(r - q, top - q, r - q, top);
            p.lineTo(l + q, top); p.quadraticCurveTo(l + q, top - q, l, top - q); p.lineTo(l, foot + q); p.quadraticCurveTo(l + q, foot + q, l + q, foot);
            plate(plaster, m, p, 0, 0.035, DADO, 1.6);
        }
    }
}

const course = ({ plain }, m, a, b) => { for (const [y, h, d] of [[4.46, 0.05, 0.05], [4.53, 0.05, 0.075], [4.6, 0.06, 0.1]]) box(plain, m, (a + b) / 2, y, d / 2, b - a, h, d, CREAM); };
const cornice = ({ stone }, m, a, b) => { for (const [y, h, d] of [[8.02, 0.1, 0.12], [8.12, 0.1, 0.24], [8.22, 0.12, 0.4], [8.34, 0.16, 0.48]]) box(stone, m, (a + b) / 2, y, d / 2 - 0.15, b - a + (d - 0.1) * 2, h, d + 0.3, STONE); };

function quoins({ plain }, m, x, e, foot) {
    for (let y = foot, i = 0; y < 7.95; y += 0.323, i++) {
        if (y > 4.2 && y < 4.62) continue;
        const w = i % 2 ? 0.48 : 0.63;
        box(plain, m, x + e * w / 2, y, 0.015, w, 0.3, 0.03, CREAM);
    }
}

// Stone balusters between posts, from a to b on top of the cornice; ball: at which ends a ball stands
function balustrade({ stone }, a, b, bays, balls) {
    const m = facing(a, b), l = far(a, b), z = -0.12;
    box(stone, m, l / 2, DECK, z, l, 0.12, 0.26, STONE);
    box(stone, m, l / 2, DECK + 0.86, z, l + 0.1, 0.12, 0.3, STONE);
    for (let i = 0; i <= bays; i++) {
        const x = Math.min(l - 0.14, Math.max(0.14, i * l / bays));
        box(stone, m, x, DECK, z, 0.28, 1.02, 0.3, STONE);
        if (i < bays) { const n = Math.round((l / bays - 0.28) / 0.235); for (let k = 0; k < n; k++) baluster(stone, m, i * l / bays + 0.14 + (k + 0.5) * (l / bays - 0.28) / n, DECK + 0.12, z, 0.74, STONE); }
    }
    for (const e of balls) {
        const x = e ? l - 0.14 : 0.14;
        stone.add(new THREE.LatheGeometry([[0.12, 0], [0.07, 0.05], [0.09, 0.1], [0.15, 0.2], [0.16, 0.27], [0.13, 0.35], [0.07, 0.4], [0, 0.42]].map(p => V(...p)), 12).translate(x, DECK + 1.02, z), m, STONE);
    }
}

// --- the front
const UPPER = [[2.87, 2.06, 0.78], [7.28, 2.62, 1.0], [12.95, 2.06, 0.78]], DOORX = 7.25;
function front(H) {
    const { M, line } = H, m = side(0, 0, 0), F = 4.75;
    const low = [[2.83, 0.96, 1.12, 2.68], [12.97, 0.96, 1.12, 2.68]], small = [[14.67, 1.92, 0.36, 0.78], [15.36, 0.95, 0.66, 1.75]];
    plate(M.plain, m, sheet(0, LEN, -0.6, DECK, [...UPPER.map(([x]) => rect(x, F, 1.12, 2.72)), ...low.map(q => rect(...q)), rect(DOORX, -0.5, 1.88, 4.12)]), -0.45, 0.45, ROSE, 3);
    for (const [x, y, w, h] of low) {
        glazing(M, m, x, y, w, h, 2, [], WOOD, -0.3, 0.5);
        for (const e of [-1, 1]) M.plain.add(new THREE.TorusGeometry(0.42, 0.03, 4, 10, 1.3).rotateZ(e > 0 ? 0.1 : Math.PI - 1.4).translate(x + e * 0.06, y + h - 0.62, -0.26), m, WOOD);
        shutters(M, m, x, y, w, h, x < 5 ? [-1] : [1]);
        box(M.plain, m, x, y - 0.05, 0, w, 0.05, 0.12, CREAM);
    }
    for (const [x, y, w, h] of small) { box(M.plain, m, x, y, 0.02, w, h, 0.05, TAUPE); leaf(M.openings, m, 'persiana', x, y, w, h, 0.05, TAUPE); }
    course(M, m, 0, LEN);
    cornice(M, m, 0, LEN);
    quoins(M, m, 0.03, 1, 1.47);
    quoins(M, m, LEN, -1, 1.47);
    dado(M, m, 0, LEN, 1.44, 0.7, [[2.27, 3.39], [5.9, 8.6], [12.41, 13.53], [15.03, 15.69]]);
    for (const x of [2.83, 12.97]) plate(M.plaster, m, sheet(x - 0.56, x + 0.56, -0.6, 0.9), 0, 0.045, DADO.map(k => k * 1.15), 1.6);
    plate(M.plaster, m, sheet(15.03, 15.69, -0.6, 0.93), 0, 0.045, DADO.map(k => k * 1.15), 1.6);

    // the door: old planks in a sandstone frame
    plate(M.stone, m, sheet(DOORX - 1.34, DOORX + 1.34, -0.3, 4.02, [rect(DOORX, -0.29, 1.88, 3.91)]), 0, 0.05, WARM, 3);
    for (const e of [-1, 1]) { box(M.stone, m, DOORX + e * 1.16, -0.1, 0.08, 0.42, 0.7, 0.16, WARM); box(M.stone, m, DOORX + e * 0.97, 0, -0.18, 0.06, 3.62, 0.36, WARM); }
    box(M.stone, m, DOORX, -0.2, 0, 1.9, 0.84, 0.44, WARM);
    const old = rgb('#8a5f38'), dim = rgb('#5d3d22');
    for (const e of [-1, 1]) {                                     // both leaves stand open towards the hall
        const k = m.clone().multiply(new THREE.Matrix4().makeRotationY(-e * 1.5).setPosition(DOORX + e * 0.93, 0, -0.42)), x = -e * 0.465;
        box(M.plain, k, x, 0.67, 0, 0.92, 2.94, 0.045, dim);
        for (const f of [0, Math.PI]) {
            const q = k.clone().multiply(new THREE.Matrix4().makeRotationY(f).setPosition(x, 0, 0));
            leaf(M.openings, q, 'boards', 0, 0.67, 0.9, 2.94, 0.026, old);
            for (const [y, h] of [[0.68, 0.1], [2.45, 0.14], [3.5, 0.1]]) box(M.plain, q, 0, y, 0.035, 0.9, h, 0.03, dim);
            for (const g of [-1, 1]) box(M.plain, q, g * 0.42, 0.67, 0.035, 0.08, 2.94, 0.03, dim);
        }
    }
    box(M.plain, m, DOORX, 3.74, 0.055, 0.2, 0.2, 0.02, WHITE);
    box(M.dark, m, DOORX, 3.78, 0.067, 0.022, 0.12, 0.005, IRON);
    for (const x of [5.5, 8.94]) box(M.plain, m, x, 3.72, 0.06, 0.1, 0.28, 0.12, WHITE);
    // the plate of the four-star interior hotel
    box(M.plain, m, 5.59, 2.0, 0.015, 0.4, 0.43, 0.03, WHITE);
    box(M.plain, m, 5.59, 2.02, 0.025, 0.36, 0.39, 0.03, rgb('#2a9a9c'));
    for (const [x, y, w, h] of [[5.53, 2.22, 0.02, 0.12], [5.53, 2.33, 0.1, 0.02], [5.65, 2.22, 0.02, 0.13]]) box(M.plain, m, x, y, 0.042, w, h, 0.004, WHITE);
    for (let i = 0; i < 4; i++) box(M.plain, m, 5.49 + i * 0.066, 2.15, 0.042, 0.028, 0.028, 0.004, WHITE);

    for (const [x, W, D] of UPPER) {
        // frame: slender pilasters, caps and a hood with a low curve
        for (const e of [-1, 1]) {
            box(M.stone, m, x + e * 0.75, F + 0.98, 0.05, 0.28, 0.22, 0.1, STONE);
            box(M.stone, m, x + e * 0.75, F + 1.2, 0.04, 0.24, 1.5, 0.08, STONE);
            box(M.stone, m, x + e * 0.76, F + 2.66, 0.055, 0.32, 0.26, 0.11, STONE);
            box(M.stone, m, x + e * 0.79, F + 2.92, 0.075, 0.42, 0.07, 0.15, STONE);
        }
        const hood = new THREE.Shape();
        hood.moveTo(x - 0.6, F + 2.72); hood.lineTo(x + 0.6, F + 2.72); hood.lineTo(x + 0.6, F + 2.95); hood.quadraticCurveTo(x, F + 3.32, x - 0.6, F + 2.95); hood.closePath();
        plate(M.stone, m, hood, 0, 0.07, STONE);
        for (let i = 0; i < 8; i++) {
            const u = i / 8, v = (i + 1) / 8, y = t => F + 2.95 + 2 * t * (1 - t) * 0.37, a = [x - 0.6 + 1.2 * u, y(u), 0.09], b = [x - 0.6 + 1.2 * v, y(v), 0.09];
            M.stone.add(new THREE.BoxGeometry(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.02, 0.08, 0.17).rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.085), m, STONE);
        }
        glazing(M, m, x, F, 1.12, 2.72, 2, [0.85, 2.05], WOOD, -0.34, 0.5);
        shutters(M, m, x, F, 1.12, 2.72, x < 5 ? [-1] : x < 10 ? [-1, 1] : [1]);
        balcony(M, m, x, W, D, F);
    }
    // two pots with small palms beside the door
    for (const x of [5.35, 9.2]) pot(H, x, 0.42, null, 0.24, 0.62, POT, 'palm');
    line.call(H, [0, 0], [DOORX - 0.94, 0]); line.call(H, [DOORX + 0.94, 0], [LEN, 0]);
}

function balcony(M, m, x, W, D, F) {
    const bow = (w, d, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n, p = 2 / 2.7; return [x + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** p * w / 2, Math.abs(Math.sin(a)) ** p * d]; });
    const slab = (w, d, y, h, col = STONE) => M.stone.add(new THREE.ExtrudeGeometry(new THREE.Shape(bow(w, d).map(([a, b]) => V(a, -b))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), m, col, 4);
    for (const [k, y, h] of [[0.84, F - 0.44, 0.1], [0.91, F - 0.34, 0.1], [0.96, F - 0.24, 0.09], [1, F - 0.15, 0.15]]) slab(W * k, D * k, y, h);
    // rail and foot follow the edge, the balusters stand evenly along it
    const edge = bow(W - 0.16, D - 0.08, 90), at = [0];
    for (let i = 1; i < edge.length; i++) at.push(at[i - 1] + far(edge[i - 1], edge[i]));
    const on = d => { const i = Math.min(edge.length - 2, at.findLastIndex(k => k <= d)), t = (d - at[i]) / (at[i + 1] - at[i]); return [0, 1].map(k => edge[i][k] + (edge[i + 1][k] - edge[i][k]) * t); };
    const total = at.at(-1), n = 30;
    for (let i = 0; i < n; i++) {
        const a = on(total * i / n), b = on(total * (i + 1) / n), l = far(a, b) + 0.03, turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
        for (const [y, h, w] of [[F, 0.08, 0.14], [F + 0.78, 0.06, 0.15], [F + 0.84, 0.07, 0.2]]) M.stone.add(new THREE.BoxGeometry(l, h, w).rotateY(turn).translate((a[0] + b[0]) / 2, y + h / 2, (a[1] + b[1]) / 2), m, STONE);
        if (i > 1 && i < n - 2) M.dark.add(new THREE.BoxGeometry(l, 0.018, 0.018).rotateY(turn).translate((a[0] + b[0]) / 2, F + 1.06, (a[1] + b[1]) / 2), m, IRON);
    }
    for (const t of [0.07, 0.3, 0.5, 0.7, 0.93]) { const [a, b] = on(total * t); box(M.dark, m, a, F + 0.9, b, 0.018, 0.17, 0.018, IRON); }
    const k = Math.round(total / 0.215);
    for (let i = 0; i < k; i++) { const [a, b] = on(total * (i + 0.5) / k); baluster(M.stone, m, a, F + 0.08, b, 0.7, STONE); }
}

// --- the side towards the church, up to the wing
const NE = [-1.06, -9.71];
function corner(H) {
    const { M } = H, m = facing(NE, [0, 0]), l = far(NE, [0, 0]), at = l - 6.4;
    plate(M.plain, m, sheet(0, l, -0.6, DECK, [rect(at, 4.72, 1, 2.35), rect(at, 0.55, 1, 2.68)]), -0.45, 0.45, ROSE, 3);
    for (const [y, h] of [[4.72, 2.35], [0.55, 2.68]]) { box(M.dark, m, at, y, -0.12, 1, h, 0.03, GLASS); shutters(M, m, at, y, 1, h); box(M.plain, m, at, y - 0.05, 0, 1, 0.05, 0.1, CREAM); }
    course(M, m, 0, l);
    cornice(M, m, 0, l);
    quoins(M, m, l - 0.03, -1, 1.47);
    dado(M, m, 0, l, 1.44, 0.55, [[at - 0.5, at + 0.5]]);
    plate(M.plaster, m, sheet(at - 0.5, at + 0.5, -0.6, 0.5), 0, 0.045, DADO.map(k => k * 1.15), 1.6);
    balustrade(M, [0, 0], [LEN, 0], 7, [0, 1]);
    balustrade(M, NE, [0, 0], 4, [0]);
    H.line(NE, [0, 0]);
    // the end that stands above the roof of the wing
    plate(M.plain, side(NE[0], NE[1], Math.PI), sheet(-5.3, 0, 4, 6.62, [rect(-3.81, 4.05, 1.3, 2.5)]), -0.22, 0.22, ROSE, 3);
}

// --- the attic behind the balustrade: one slope towards the street, and one at the end towards the church
const BACK = -4.72, RIDGE = 11.92;
function attic(H) {
    const { M } = H, W = -0.7, EDGE = 10.98, SLOPE = (RIDGE - EDGE) / (W - BACK), m = side(0, W, 0), x0 = 0.9, hip = 4.55;
    const holes = Array.from({ length: 7 }, (_, i) => 3.18 + i * 1.86);
    plate(M.plain, m, sheet(x0, LEN, DECK - 0.2, EDGE, holes.map(x => arch(x, 0.58, 9.5, 10.15))), -0.3, 0.3, ROSE, 3);
    for (const x of holes) {
        if (Math.abs(x - 8.76) < 0.01) { M.glass.add(new THREE.PlaneGeometry(1.16, 1.24).translate(x, 10.1, -0.28), m, SKY.map(v => v * 4)); continue; }        // the window over the stairs
        box(M.dark, m, x, 9.48, -0.3, 1.18, 1.28, 0.03, GLASS);
        for (const [y, w] of [[9.5, 1.14], [10.12, 1.14], [10.45, 0.9]]) box(M.plain, m, x, y, -0.26, w, 0.04, 0.04, TAUPE);
        box(M.plain, m, x, 9.5, -0.26, 0.05, 1.2, 0.04, TAUPE);
    }
    // end wall under the hip, back wall with the four doors to the terraces
    const end = facing([0.6, BACK], [x0, W]), eL = far([0.6, BACK], [x0, W]);
    plate(M.plain, end, sheet(0, eL, DECK - 0.2, EDGE), -0.3, 0.3, ROSE, 3);
    const b = facing([LEN, BACK], [0.6, BACK]), l = LEN - 0.6, doors = [[4.8, 0.9], [6.35, 0.72], [11.4, 0.72], [12.85, 0.85]].map(([x, w]) => [LEN - x, w]);
    const wall = new THREE.Shape([V(0, DECK - 0.3), V(l, DECK - 0.3), V(l, EDGE - 0.02), V(LEN - hip, RIDGE), V(0, RIDGE)]);
    wall.holes.push(...doors.map(([x, w]) => rect(x, DECK + 0.02, w, 2.12)));
    plate(M.plain, b, wall, -0.35, 0.35, ROSE, 3);
    for (const [x, w] of doors) glazing(M, b, x, DECK + 0.02, w, 2.12, 1, [], TAUPE, -0.25);
    for (const x of [1.8, 3.4, 7.2, 9.4]) box(M.plain, b, LEN - x, 10.1, 0.05, 0.09, 0.14, 0.1, WHITE);
    for (const x of [7.5, 9.9]) M.plain.add(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 12).rotateX(Math.PI / 2).translate(LEN - x, 11.1, 0.01), b, CLAY);
    // roof
    const e = 0.5, y0 = EDGE - e * SLOPE + 0.12, y1 = RIDGE + 0.12, nw = [x0 - e, y0, W + e], ne = [0.6 - e, y0, BACK - 0.02], top = [hip, y1, BACK - 0.02], se = [LEN + 0.02, y1, BACK - 0.02], sw = [LEN + 0.02, y0, W + e];
    roof(M.tiles, nw, top, se, sw);
    roof(M.tiles, nw, ne, top);
    bar(M.tiles, [nw[0], y0 + 0.03, nw[2]], [hip, y1 + 0.03, BACK], 0.16, [1, 0.9, 0.85]);
    bar(M.plain, [hip, y1 - 0.04, BACK + 0.02], [LEN, y1 - 0.04, BACK + 0.02], 0.1, CREAM);
    bar(M.plain, [ne[0], y0 - 0.02, BACK + 0.02], [hip, y1 - 0.04, BACK + 0.02], 0.08, CREAM);
    plate(M.plain, facing([LEN - 0.02, W], [LEN - 0.02, BACK]), new THREE.Shape([V(0, 7), V(W - BACK, 7), V(W - BACK, RIDGE + 0.06), V(0, EDGE + 0.06)]), -0.2, 0.2, ROSE);
    // eaves: boards on a row of corbels, gutter
    for (const [k, len] of [[side(x0, W, 0), LEN - x0], [end, eL]]) {
        const g = k === end;
        box(M.stone, k, len / 2 + (g ? 0.2 : -0.25), y0 - 0.12, e / 2, len + 0.5, 0.06, e, STONE);
        box(M.stone, k, len / 2, EDGE - 0.28, 0.05, len, 0.1, 0.1, STONE);
        for (let x = 0.2; x < len; x += 0.36) box(M.stone, k, x, y0 - 0.24, e / 2 - 0.08, 0.12, 0.12, e - 0.16, STONE);
        box(M.plain, k, len / 2 + (g ? 0.2 : -0.25), y0 - 0.1, e + 0.05, len + 0.6, 0.12, 0.12, rgb('#7d8883'));
    }
}

// --- the two terraces behind the attic, and the yard of the air conditioners beside them
const PARAPET = 9.12, END = 13.1;
function terraces(H) {
    const { M } = H, z0 = BACK, z1 = -9.7, o = side(0, 0, 0);
    flat(M.plain, DECK - 0.02, CREAM, 1, [0, 0], [LEN, 0], [LEN, -0.98], [-0.11, -0.98]);
    flat(M.plain, DECK - 0.02, CREAM, 1, [-0.11, -0.98], [1, -0.98], [1, BACK], [-0.5, BACK]);
    flat(M.plain, DECK, TILE, 1, [-0.4, z0], [END, z0], [END, z1], [-0.95, z1]);
    for (let x = -0.6; x < END; x += 0.33) box(M.plain, o, x, DECK, (z0 + z1) / 2, 0.012, 0.004, z0 - z1 - 0.2, rgb('#b98066'));
    for (let z = z1 + 0.33; z < z0; z += 0.33) box(M.plain, o, END / 2 - 0.3, DECK, z, END + 0.4, 0.004, 0.012, rgb('#b98066'));
    // outer wall towards the courtyard, plastered above, stone below
    const w = facing([LEN, z1], NE), l = LEN - NE[0];
    plate(M.plain, w, sheet(0, l, 6.6, PARAPET), -0.22, 0.22, ROSE, 3);
    box(M.plain, w, l / 2, PARAPET, -0.11, l, 0.06, 0.32, CREAM);
    for (let x = 0.4; x < l; x += 1.45) box(M.dark, w, x, PARAPET + 0.06, -0.11, 0.02, 0.12, 0.02, IRON);
    box(M.dark, w, l / 2, PARAPET + 0.17, -0.11, l, 0.022, 0.022, IRON);
    // low walls between them, with the screen of heather
    box(M.plain, o, 7.55, DECK, (z0 + z1) / 2, 0.14, 0.75, z0 - z1, ROSE);
    box(M.leaves, o, 7.68, DECK + 0.45, (z0 + z1) / 2, 0.06, 0.95, z0 - z1 - 0.2, rgb('#a8743c'));
    box(M.plain, o, END + 0.07, 7.4, (z0 + z1) / 2, 0.14, PARAPET - 7.4, z0 - z1, ROSE);
    box(M.plain, o, END + 0.07, PARAPET, z0 - 0.75, 0.14, 1.5, 1.5, ROSE);
    box(M.plain, o, LEN - 0.08, 7.4, (z0 + z1) / 2, 0.16, 2.6, z0 - z1, ROSE);
    flat(M.plain, 7.6, rgb('#c9c2b8'), 1, [END, z0], [LEN, z0], [LEN, z1], [END, z1]);
    for (const [x, z] of [[13.9, -8.9], [14.9, -8.9], [14.3, -7.4], [15.4, -6.6]]) {
        box(M.plain, o, x, 7.55, z, 0.95, 1.2, 0.4, WHITE);
        M.dark.add(new THREE.CircleGeometry(0.38, 18).translate(x - 0.12, 8.2, z + 0.205), o, IRON);
    }
    for (const [x, z] of [[2.65, -8.3], [12.05, -7.9]]) jacuzzi(H, x, z, x < 5 ? 1 : -1);
    for (const z of [-6.0, -7.35]) lounger(H, 0.55, DECK, z, Math.PI / 2 + 0.25);
    lounger(H, 9.4, DECK, -5.7, -0.5); lounger(H, 10.6, DECK, -5.8, 0.4);
    umbrella(H, 5.35, DECK, -8.1, 1.55); umbrella(H, 9.6, DECK, -7.7, 1.55);
    // little table with two chairs
    M.plain.prism(5.9, DECK, -5.9, 0.2, 0.2, 0.03, 10, 1, GREY); M.plain.prism(5.9, DECK, -5.9, 0.03, 0.03, 0.7, 6, 1, GREY); M.plain.prism(5.9, DECK + 0.7, -5.9, 0.32, 0.32, 0.03, 16, 1, WHITE);
    chair(H, 6.5, DECK, -5.5, 0.9, GREY); chair(H, 5.3, DECK, -5.6, -0.8, GREY);
    H.planters = [[7.15, -6.0], [7.15, -8.4], [8.1, -7.3], [8.1, -9.0]].map(([x, z]) => { box(M.plain, o, x, DECK, z, 0.36, 0.38, 0.9, CLAY); return [x, DECK + 0.4, z, 0.4]; });
    // what stops the feet up there
    const lo = 7.6;
    for (const [a, b] of [[[-0.45, z0], [LEN, z0]], [[-0.4, z0], [-0.95, z1 + 0.3]], [[-0.95, z1 + 0.3], [END, z1 + 0.3]], [[END, z0], [END, z1]], [[7.6, z0], [7.6, z1]]]) H.line(a, b, lo);
    for (const [x, z] of [[2.65, -8.3], [12.05, -7.9]]) H.block(x, z, 1.5, 2, lo);
}

function jacuzzi({ M }, x, z, e) {
    const o = side(0, 0, 0), dark = rgb('#4a4643'), Y = DECK;
    box(M.plain, o, x, Y + 0.04, z, 1.36, 0.72, 1.86, dark);
    for (const [a, b] of [[-0.6, -0.85], [0.6, -0.85], [0.6, 0.85], [-0.6, 0.85]]) box(M.plain, o, x + a * 1.03, Y + 0.04, z + b * 1.02, 0.24, 0.72, 0.24, rgb('#2f2c2b'));
    const rim = new THREE.Shape(), R = (p, w, h, r) => { p.moveTo(-w + r, -h); p.lineTo(w - r, -h); p.quadraticCurveTo(w, -h, w, -h + r); p.lineTo(w, h - r); p.quadraticCurveTo(w, h, w - r, h); p.lineTo(-w + r, h); p.quadraticCurveTo(-w, h, -w, h - r); p.lineTo(-w, -h + r); p.quadraticCurveTo(-w, -h, -w + r, -h); return p; };
    R(rim, 0.75, 1, 0.16); rim.holes.push(R(new THREE.Path(), 0.56, 0.78, 0.2));
    M.plain.add(new THREE.ExtrudeGeometry(rim, { depth: 0.13, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2).translate(x, Y + 0.72, z), null_, rgb('#eef0ef'));
    M.plain.add(new THREE.PlaneGeometry(1.2, 1.64).rotateX(-Math.PI / 2).translate(x, Y + 0.79, z), null_, rgb('#8fd3d2'));
    for (const [a, b] of [[-0.62, 0.7], [0.62, -0.7], [0.4, 0.88]]) box(M.plain, o, x + a, Y + 0.85, z + b, 0.16, 0.05, 0.12, dark);
    for (const [y, d] of [[0.2, 0.42], [0.36, 0.24]]) box(M.plain, o, x + e * (0.68 + d / 2), Y, z, d, y, 0.7, rgb('#3b3f42'));
}
const null_ = new THREE.Matrix4();

// Umbrella with six points and hollow edges
function umbrella({ M }, x, y, z, r) {
    M.plain.prism(x, y, z, 0.26, 0.24, 0.1, 14, 1, IRON); M.plain.prism(x, y, z, 0.022, 0.022, 2.45, 6, 1, GREY);
    const p = i => { const a = i * Math.PI / 6 + 0.3, k = i % 2 ? 0.8 : 1; return [x + Math.cos(a) * r * k, y + (i % 2 ? 2.07 : 1.98), z + Math.sin(a) * r * k]; }, t = [0, 0], top = [x, y + 2.5, z];
    for (let i = 0; i < 12; i++) {
        const a = p(i), b = p(i + 1), f = [WHITE, WHITE.map(k => k * 0.94)][(i >> 1) % 2];
        M.plain.tri(top, b, a, t, t, t, f);
        M.plain.tri([x, y + 2.47, z], a.map((k, j) => k - (j === 1 ? 0.02 : 0)), b.map((k, j) => k - (j === 1 ? 0.02 : 0)), t, t, t, WHITE.map(k => k * 0.72));
    }
}

function lounger({ M }, x, y, z, turn) {
    const m = side(x, z, turn).setPosition(x, y, z), g = rgb('#5b5450');
    box(M.plain, m, 0, 0.32, 0.35, 0.62, 0.04, 1.3, g);
    M.plain.add(new THREE.BoxGeometry(0.62, 0.04, 0.75).translate(0, 0, -0.37).rotateX(0.72).translate(0, 0.35, -0.3), m, g);
    for (const e of [-0.3, 0.3]) for (const k of [-0.6, 0.85]) box(M.plain, m, e, 0, k, 0.04, 0.34, 0.05, rgb('#3a3634'));
    for (const e of [-0.32, 0.32]) box(M.plain, m, e, 0.31, 0.1, 0.03, 0.05, 1.85, rgb('#3a3634'));
}

// Armchair with a round back of rope
function chair({ M }, x, y, z, turn, col = null, high = 0) {
    const m = side(x, z, turn).setPosition(x, y, z), wood = col || TEAK, rope = col || ROPE, S = high ? 0.76 : 0.44;
    for (const [a, b] of [[-0.24, 0.24], [0.24, 0.24], [-0.2, -0.22], [0.2, -0.22]]) box(M.plain, m, a, 0, b, 0.035, b > 0 || high ? S : S + 0.2, 0.035, wood);
    box(M.plain, m, 0, S - 0.03, 0, 0.5, 0.05, 0.48, wood);
    box(M.plain, m, 0, S + 0.02, 0.01, 0.46, high ? 0.02 : 0.07, 0.45, high ? rope : col || CUSHION);
    if (high) { for (let i = -4; i <= 4; i++) box(M.plain, m, i * 0.05, S + 0.12, -0.23, 0.035, 0.26, 0.025, rope); for (const y of [0.1, 0.36]) box(M.plain, m, 0, S + y, -0.23, 0.46, 0.04, 0.04, rope); for (const e of [-0.21, 0.21]) box(M.plain, m, e, S, -0.23, 0.035, 0.4, 0.035, wood); box(M.plain, m, 0, 0.3, 0.24, 0.48, 0.03, 0.03, wood); return; }
    const n = 20, ring = k => { const a = Math.PI * (1 + 1.16 * (k / n - 0.5) + 0.5); return [Math.cos(a) * 0.3, S + 0.16 + 0.1 * Math.sin(Math.PI * k / n), Math.sin(a) * 0.29 + 0.02]; }, t = [0, 0];
    const strip = (k, l, y0, y1, col) => {
        const q = ([X, Y, Z], h) => new THREE.Vector3(X, Y + h, Z).applyMatrix4(m).toArray(), a = ring(k), b = ring(l);
        M.plain.quad(q(a, y0), q(b, y0), q(b, y1), q(a, y1), t, t, t, t, col); M.plain.quad(q(b, y0), q(a, y0), q(a, y1), q(b, y1), t, t, t, t, col.map(v => v * 0.75));
    };
    for (let i = 0; i < n; i++) strip(i + 0.15, i + 0.8, 0, 0.17, rope.map(v => v * (i % 2 ? 0.85 : 1)));       // cords between two rails
    for (let i = 0; i < n; i += 4) { strip(i, i + 4, -0.02, 0.02, rope); strip(i, i + 4, 0.15, 0.2, rope); }
}

// Pot with a plant: a small fan palm, an aloe or a leafy one
function pot(H, x, z, y, r, h, col, plant, size = 1) {
    const { M, world } = H, Y = y ?? world.height(...H.at(x, z)) + 0.03;
    M.stone.prism(x, Y, z, r * 0.86, r, h, 14, 2, col);
    M.plain.prism(x, Y + h - 0.02, z, r * 0.86, r * 0.86, 0.025, 12, 1, rgb('#4a3626'));
    if (y === null) world.addCircle(...H.at(x, z), r + 0.05);
    const T = Y + h;
    if (plant === 'leaves') { H.bushes.push([x, T + 0.1, z, r * 1.15 * size]); return; }
    const aloe = plant === 'aloe', trunk = aloe ? 1.3 * size : 0.14, n = aloe ? 34 : 26, full = (aloe ? 0.85 : 0.42) * size, g = rgb(aloe ? '#5c8a45' : '#58743a');
    M.plain.prism(x, T - 0.05, z, aloe ? 0.08 : 0.06, 0.05, trunk + 0.05, 7, 1, rgb('#8a7458'));
    const wx = S1[0] - S0[0], wz = S1[1] - S0[1], wl = Math.hypot(wx, wz), off = Math.abs((x - S0[0]) * wz - (z - S0[1]) * wx) / wl - 0.1;      // no leaf goes into the wall of the wing
    for (let i = 0; i < n; i++) {
        const a = i * 2.4, up = 1.25 - 1.5 * (i / n), d = [Math.cos(a), Math.sin(a)], w = full * 0.09, out = (d[0] * wz - d[1] * wx) / wl * Math.cos(up) * full, long = out > off ? full * off / out : full, t = [0, 0], k = g.map(v => v * (0.75 + 0.45 * ((i * 7) % 10) / 10));
        const p = (u, e) => [x + d[0] * u * long * Math.cos(up) - d[1] * e, T + trunk + u * long * Math.sin(up) - (aloe ? 0.55 : 0.25) * u * u * long, z + d[1] * u * long * Math.cos(up) + d[0] * e];
        for (const [u, v, e, f] of [[0, 0.5, w * 0.6, w], [0.5, 1, w, 0.002]]) { M.plain.quad(p(u, -e), p(u, e), p(v, f), p(v, -f), t, t, t, t, k); M.plain.quad(p(u, e), p(u, -e), p(v, -f), p(v, f), t, t, t, t, k.map(q => q * 0.7)); }
    }
}

// --- the low wing along the street of the church, with the old gate through it
const N0 = NE, N1 = [-2.88, -24.6], EAVE = 6.1, HIGH = 7.5;
const GATE = 22.2;                                              // metres along the street from the corner of the front
function wing(H) {
    const { M, world } = H, m = facing(N1, N0), l = far(N1, N0), along = d => l - (d - 9.77), g = along(GATE), r = 0.72;
    const up = [[along(14.4), 4.05, 0.7, 1.15], [along(19.7), 4.05, 0.7, 1.15]], low = [along(16.2), 1.85, 0.62, 1.45];
    plate(M.plain, m, sheet(0, l, -0.7, EAVE, [...up.map(q => rect(...q)), rect(...low), arch(g, r, -0.6, 1.85)]), -0.45, 0.45, ROSE, 3);
    for (const [x, y, w, h] of up) { glazing(M, m, x, y, w, h, 1, [], TAUPE, -0.22); box(M.plain, m, x, y - 0.05, 0, w + 0.1, 0.05, 0.12, CREAM); }
    box(M.dark, m, low[0], low[1], -0.12, low[2], low[3], 0.03, GLASS); shutters(M, m, ...low);
    dado(M, m, 0, l, 1.44, 0.5, [[g - r, g + r]]);
    // gutter, boards under the tiles, pipe at the corner of the high part
    box(M.stone, m, l / 2, EAVE - 0.14, 0.1, l, 0.14, 0.2, STONE);
    box(M.plain, m, l / 2, EAVE - 0.02, 0.33, l, 0.1, 0.11, rgb('#a9aba8'));
    box(M.plain, m, l - 0.25, 4.3, 0.1, 0.09, EAVE - 4.3, 0.09, rgb('#a9aba8'));
    roof(M.tiles, [N0[0] - 0.33, EAVE + 0.03, N0[1]], [N1[0] - 0.33, EAVE + 0.03, N1[1]], [S1[0] + 0.12, HIGH + 0.05, S1[1]], [S0[0] + 0.12, HIGH + 0.05, S0[1]]);
    // the passage: stone walls, a ramp up to the courtyard, the two leaves of the gate folded back
    const k = facing(S0, S1), sl = far(S0, S1), sg = sl - 1.8, R = 0.95;
    H.inner = { k, sl, sg, R };
    const a = [N1[0] + (N0[0] - N1[0]) * (g / l), N1[1] + (N0[1] - N1[1]) * (g / l)], b = [S0[0] + (S1[0] - S0[0]) * (sg / sl), S0[1] + (S1[1] - S0[1]) * (sg / sl)];
    H.street = a; H.inside = b;
    for (const e of [-1, 1]) {
        const p = [a[0] + 0.3, a[1] + e * 0.98], q = [b[0] - 0.3, b[1] + e * 0.98];
        plate(M.rubble, e > 0 ? facing(q, p): facing(p, q), sheet(0, far(p, q), -0.6, 3.2), -0.1, 0.1, RUBBLE, 2.4);
        H.line(p, q, undefined, 3.4);
        const h = m.clone().multiply(new THREE.Matrix4().makeRotationY(e * 1.42).setPosition(g + e * (r + 0.02), 0, -0.5));
        for (const f of [0, Math.PI]) leaf(M.openings, h.clone().multiply(new THREE.Matrix4().makeRotationY(f).setPosition(e * r / 2, 0, 0)), 'boards', 0, -0.1, r, 2.35, 0.03, rgb('#7d5a3b'));
        const [f0, f1] = [0, e * r].map(x => new THREE.Vector3(x, 0, 0).applyMatrix4(h)); H.line([f0.x, f0.z], [f1.x, f1.z], undefined, 3.4);
    }
    const A = H.at(...a), slope = [[a[0] - 0.1, a[1] - 1], [a[0] - 0.1, a[1] + 1], [b[0] + 0.1, b[1] + 1], [b[0] + 0.1, b[1] - 1]], y0 = world.height(...A) + 0.02;
    H.ramp = (x, z) => { const t = (x - a[0]) / (b[0] - a[0]); return t < -0.03 || t > 1.02 || Math.abs(z - a[1] - (b[1] - a[1]) * t) > 1.05 ? -Infinity : y0 + (YARD - y0) * Math.min(1, Math.max(0, t)); };
    const v = slope.map(([x, z], i) => [x, i < 2 ? y0 : YARD, z]);
    M.stone.quad(...v, [0, 0], [0.7, 0], [0.7, 2], [0, 2], rgb('#c9b79c'));
    M.plain.quad(...[...v].reverse().map(q => [q[0] + (q[0] < a[0] + 1 ? 0.45 : -0.4), 3.2, q[2]]), [0, 0], [0, 0], [0, 0], [0, 0], rgb('#8d7f6c'));
    const cut = (from, to) => [N0[0] + (N1[0] - N0[0]) * from, N0[1] + (N1[1] - N0[1]) * to];
    H.line(N0, cut((l - g - r) / l, (l - g - r) / l)); H.line(cut((l - g + r) / l, (l - g + r) / l), N1);
}

// --- the walls round the courtyard
const E0 = S1, E1 = [13.04, -25.13], SX = 12.1, STEP = -20.13;
function yard(H) {
    const { M } = H, { k, sl, sg, R } = H.inner, rub = (m, l, y0, y1, holes) => plate(M.rubble, m, sheet(0, l, y0, y1, holes), -0.5, 0.5, RUBBLE, 2.6);
    const ring = (m, x, r, spring, w) => {                       // dressed stones round an arch
        const p = new THREE.Shape(); p.moveTo(x - r - w, 0); p.lineTo(x - r - w, spring); p.absarc(x, spring, r + w, Math.PI, 0, true); p.lineTo(x + r + w, 0); p.closePath(); p.holes.push(arch(x, r, 0.1, spring));
        plate(M.stone, m, p, 0, 0.03, WARM, 2.4);
    };
    const frame = (m, x, y, w, h, b) => plate(M.stone, m, sheet(x - w / 2 - b, x + w / 2 + b, y - b, y + h + b, [rect(x, y, w, h)]), 0, 0.025, WARM, 2.4);
    const railing = (m, x, y, w, h) => { for (const t of [0, h]) box(M.dark, m, x, y + t, 0.05, w, 0.03, 0.03, IRON); for (let i = 0; i <= Math.round(w / 0.11); i++) box(M.dark, m, x - w / 2 + i * w / Math.round(w / 0.11), y, 0.05, 0.016, h, 0.016, IRON); };
    // floor of cobbles
    flat(M.rubble, YARD, rgb('#ead9c3'), 3.2, [S0[0] - 0.2, S0[1] + 0.2], [E0[0] - 0.2, E0[1] - 0.2], [E1[0], E1[1] - 0.2], [13.3, STEP], [SX + 0.3, STEP], [SX + 0.3, -14.5], [8.8, -14.4], [8.8, -9.5]);
    // north: back of the wing, with a buttress and the arch of the passage
    const nup = [[1.35, 4.5, 0.65, 0.75], [3.7, 1.5, 0.75, 1.1], [5.4, 4.3, 0.8, 1.1], [9.0, 4.6, 0.6, 0.8], [sg, 4.05, 0.8, 1.6]], way = [1.35, YARD, 1.15, 2.3];
    rub(k, sl, -0.4, HIGH, [...nup.map(q => rect(...q)), rect(way[0], YARD - 0.3, way[2], way[3] + 0.3), arch(sg, R, YARD - 1, 2.2)]);
    ring(k, sg, R, 2.2, 0.34);
    for (const [x, y, w, h] of nup) { glazing(M, k, x, y, w, h, y < 2 ? 2 : 1, [], TAUPE, -0.3, 0, x > 5 && x < 10); frame(k, x, y, w, h, 0.16); }
    frame(k, ...way, 0.2); box(M.stone, k, way[0], YARD - 0.1, -0.25, way[2], 0.11, 0.5, STONE);
    M.plain.add(new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.075, 0.12], [0, 0.11]].map(p => V(...p)), 10).translate(3.8, 1.5, -0.12), k, IRON); H.sprigs.push([...onWing(3.8, -0.12), 1.64, 0.08]);
    railing(k, sg, 4.05, 0.8, 0.95);
    // the buttress, thinner towards its top
    M.stone.add(new THREE.ExtrudeGeometry(new THREE.Shape([V(0, 0.4), V(0.85, 0.4), V(0.3, 6.45), V(0, 6.6)]), { depth: 0.85, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(7.02, 0, 0), k, WARM, 2.4);
    [[6.17, 0], [6.17, 0.8], [7.02, 0.8], [7.02, 0]].reduce((a, b) => { H.line(onWing(...a), onWing(...b), undefined, 3.4); return b; });
    // east: glazed doors under a wide arch, a low arch with a window, a door on the first floor with a railing
    const e = facing(E0, E1), el = far(E0, E1), X = x => x - E0[0], big = X(8.3), low = X(5.45), TOP = 7.0;
    rub(e, el, -0.4, TOP, [arch(big, 1.42, YARD - 0.6, 2.55), arch(low, 0.76, YARD + 0.3, 2.02), rect(X(4.35), 4.15, 1.25, 2.1), rect(X(11.2), 4.5, 0.8, 1.15)]);
    ring(e, big, 1.42, 2.55, 0.3);
    plate(M.plain, e, (() => { const p = new THREE.Shape(); p.moveTo(big - 1.42, 2.9); p.lineTo(big - 1.38, 2.9); p.absarc(big, 2.55, 1.42, Math.PI - 0.25, 0.25, true); p.closePath(); return p; })(), -0.4, 0.05, ROSE);
    glazing(M, e, big, YARD, 2.84, 2.24, 4, [], TAUPE, -0.36);
    box(M.plain, e, big, YARD, -0.2, 2.84, 0.05, 0.4, TILE);
    ring(e, low, 0.76, 2.02, 0.26);
    glazing(M, e, low, YARD + 0.3, 1.52, 2.1, 1, [], TAUPE, -0.4);
    box(M.stone, e, low, YARD, -0.12, 1.52, 0.36, 0.3, STONE);
    for (const x of [-0.18, 0.2]) M.leaves.add(new THREE.SphereGeometry(0.17, 12, 8).scale(1, 1.1, 1).translate(low + x + 0.3, YARD + 0.54, -0.14), e, rgb('#2f8a55'));
    for (const [x, y, w, h, b] of [[X(4.35), 4.15, 1.25, 2.1, 0.2], [X(11.2), 4.5, 0.8, 1.15, 0.22]]) { glazing(M, e, x, y, w, h, w > 1 ? 2 : 1, [], TAUPE, -0.25); frame(e, x, y, w, h, b); railing(e, x, y, w, h > 2 ? 1 : 0.85); }
    for (const x of [low - 0.95, big - 1.9, big + 1.9]) box(M.plain, e, x, 3.05, 0.05, 0.1, 0.26, 0.1, WHITE);
    box(M.stone, e, el / 2, TOP - 0.22, 0.06, el, 0.22, 0.12, CREAM);
    box(M.plain, e, el / 2, TOP - 0.02, 0.3, el + 0.3, 0.11, 0.12, rgb('#a9aba8'));
    box(M.plain, e, el - 0.35, POOL, 0.12, 0.1, TOP - POOL, 0.1, rgb('#a9aba8'));
    roof(M.tiles, [2.3, TOP + 0.04, -24.55], [17.4, TOP + 0.04, -25.0], [17.35, 8.3, -30.64], [2.06, 8.3, -30.19]);
    for (const [a, b, h0, h1] of [[[17.39, -25.27], [17.32, -30.64], TOP, 8.25], [[17.32, -30.64], [2.06, -30.19], 8.25, 8.25], [[2.06, -30.19], [2.63, -24.78], 8.25, TOP]]) {
        const w = facing(b, a), n = far(a, b);
        plate(M.rubble, w, new THREE.Shape([V(0, -0.6), V(n, -0.6), V(n, h0), V(0, h1)]), -0.3, 0.3, RUBBLE, 2.6);
        H.line(a, b);
    }
    plate(M.rubble, facing(E1, [17.39, -25.27]), sheet(0, 4.35, POOL - 1, TOP), -0.4, 0.4, RUBBLE, 2.6);
    // west: back of the house
    const w = facing([8.6, -9.7], S0), wl = far([8.6, -9.7], S0), back = [[1.4, YARD, 1.5, 2.8], [1.4, F1, 1.25, 2.1]];
    plate(M.rubble, w, sheet(0, wl, -0.4, 6.62, back.map(q => rect(...q))), -0.5, 0.5, RUBBLE, 2.6);
    glazing(M, w, 1.4, F1, 1.25, 2.1, 2, [0.75], TAUPE, -0.3, 0, true); for (const q of back) frame(w, ...q, 0.16); railing(w, 1.4, F1 + 0.02, 1.25, 1);
    glazing(M, w, 1.4, YARD + 2.15, 1.5, 0.65, 1, [], TAUPE, -0.3, 0, true); box(M.stone, w, 1.4, YARD - 0.1, -0.25, 1.5, 0.11, 0.5, STONE);
    for (const e of [-1, 1]) glazing(M, w.clone().multiply(new THREE.Matrix4().makeRotationY(e * 1.45).setPosition(1.4 + e * 0.74, 0, -0.3)), -e * 0.36, YARD + 0.01, 0.72, 2.13, 1, [0.75, 1.42], TAUPE, 0, 0.14, true);
    // south: the house in the middle, one roof falling to the east
    const mid = [[8.6, -14.5], [8.6, -9.7]], n = facing(...mid), nl = far(...mid), top = 6.75, high = 8.05;
    const gable = new THREE.Shape([V(0, -0.4), V(nl, -0.4), V(nl, high), V(0, top)]), gh = [[1.4, YARD + 0.02, 1.15, 2.65]];
    gable.holes.push(...gh.map(q => rect(...q)));
    plate(M.rubble, n, gable, -0.45, 0.45, RUBBLE, 2.6);
    for (const [x, y, ww, h] of gh) { glazing(M, n, x, y, ww, h, 1, [1.05, 2.1], TAUPE, -0.3, 0.1); frame(n, x, y, ww, h, 0.18); for (let i = 0; i < 7; i++) box(M.plain, n, x - 0.44 + i * 0.147, y + 0.1, -0.31, 0.09, 1.95, 0.012, rgb('#a39c8d')); }
    const f = facing([16, -14.5], [8.6, -14.5]), fh = [[5.8, YARD + 0.02, 1.15, 2.25], [5.6, 4.6, 0.9, 1.2], [2.2, POOL + 0.02, 1.3, 2.18]];
    plate(M.rubble, f, sheet(0, 7.4, -0.4, top, fh.map(q => rect(...q))), -0.45, 0.45, RUBBLE, 2.6);
    for (const [x, y, ww, h] of fh) { if (ww < 1.2) glazing(M, f, x, y, ww, h, y < 2 ? 1 : 2, [], TAUPE, -0.3, 0, y > 2); frame(f, x, y, ww, h, 0.14); }
    M.plain.add(new THREE.BoxGeometry(1.6, 0.05, 0.75).rotateX(0.12).translate(5.8, 3.2, 0.42), f, rgb('#7fb4d8'));   // canopy over the door
    box(M.plain, f, 3.7, top - 0.02, 0.24, 7.6, 0.1, 0.11, rgb('#4a4846'));
    roof(M.tiles, [8.45, high + 0.06, -9.74], [16.2, high + 0.06, -9.74], [16.2, top + 0.02, -14.72], [8.45, top + 0.02, -14.72]);
    // the low rooms under the terrace of the pool, cream with a grey foot
    const q1 = facing([SX, STEP], [SX, -14.5]), q2 = facing([13.04, STEP], [SX, STEP]), q3 = facing(E1, [13.04, STEP]);
    const doors = [[3.23, YARD + 0.02, 1.15, 2.15], [1.23, YARD + 0.75, 0.36, 1.1]], deep = [[3.9, YARD + 0.75, 0.6, 1.1], [2, YARD + 0.75, 0.6, 1.1]];
    for (const [m, l, holes] of [[q1, 5.63, doors], [q2, 0.94, []], [q3, 5, deep]]) {
        plate(M.plaster, m, sheet(0, l, 0, POOL + 0.1, holes.map(q => rect(...q))), -0.3, 0.3, CREAM, 3);
        const low = new THREE.Shape([V(0, 0), V(l, 0), V(l, YARD + 0.95), V(0, YARD + 0.95)]);
        low.holes.push(...holes.map(([x, y, ww, h]) => { const t = Math.min(YARD + 0.94, y + h); return rect(x, y, ww, t - y); }));
        plate(M.plain, m, low, 0, 0.012, rgb('#a39a92'));
        for (const [x, y, ww, h] of holes) glazing(M, m, x, y, ww, h, 1, [], TAUPE, -0.2);
        lattice(M, m, 0, l);
    }
    for (const [a, b] of [[S0, onWing(0.775, 0)], [onWing(1.925, 0), [k.elements[12] + (sg - R) * k.elements[0], k.elements[14] + (sg - R) * k.elements[2]]], [[S0[0] + (S1[0] - S0[0]) * (sg + R) / sl, S0[1] + (S1[1] - S0[1]) * (sg + R) / sl], S1], [E0, E1], [[8.6, -9.7], [7.95, -9.7]], [[6.45, -9.7], S0], ...[mid], [[SX, -14.5], [8.6, -14.5]], [[SX, -14.5], [SX, STEP]], [[SX, STEP], [13.04, STEP]], [[13.04, STEP], E1]]) H.line(a, b, undefined, 3.4);
    H.line([16.39, 0], [16, -25]);

    // frame of rusty steel for the climbers: over the step in the wall and at the back of the house
    const steel = (x0, x1, z0, z1, y, n, across) => {
        for (const x of [x0, x1]) bar(M.plain, [x, y, z0], [x, y, z1], 0.07, RUST);
        for (let i = 0; i <= n; i++) { const t = i / n; across ? bar(M.plain, [x0, y, z0 + (z1 - z0) * t], [x1, y, z0 + (z1 - z0) * t], 0.06, RUST) : bar(M.plain, [x0 + (x1 - x0) * t, y, z0], [x0 + (x1 - x0) * t, y, z1], 0.06, RUST); }
    };
    steel(11.75, 13.0, STEP - 0.05, -24.95, 3.75, 3, true);
    steel(4.1, 8.55, -9.8, -14.0, 3.75, 2, false);
    for (let i = 1; i < 11; i++) bar(M.plain, [4.1 + i * 0.4, 3.75, -12.75], [4.1 + i * 0.4, 3.75, -14.0], 0.02, IRON);
    bar(M.plain, [4.1, 3.75, -12.75], [8.55, 3.75, -12.75], 0.06, RUST);
    bar(M.plain, [4.3, YARD, -13.95], [4.3, 3.75, -13.95], 0.07, RUST); bar(M.plain, [8.5, YARD, -13.95], [8.5, 3.75, -13.95], 0.07, RUST);
}

// Balustrade of pierced stone: in every field four petals round a ring
function lattice(M, m, a, b) {
    const y = POOL + 0.1, n = Math.max(1, Math.round((b - a) / 0.62)), w = (b - a) / n;
    box(M.stone, m, (a + b) / 2, y, -0.08, b - a, 0.1, 0.22, CREAM);
    box(M.stone, m, (a + b) / 2, y + 0.72, -0.08, b - a + 0.1, 0.1, 0.24, CREAM);
    for (let i = 0; i <= n; i++) box(M.stone, m, a + i * w, y, -0.08, 0.07, 0.75, 0.1, CREAM);
    for (let i = 0; i < n; i++) for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = a + (i + 0.5) * w, cy = y + 0.41;
        M.stone.add(new THREE.TorusGeometry(0.17, 0.026, 4, 8, Math.PI / 2 + 0.5).rotateZ(Math.atan2(dy, dx) + Math.PI - 0.95).translate(x + dx * w * 0.42, cy + dy * 0.27, -0.08), m, CREAM);
        bar(M.stone, new THREE.Vector3(x, cy, -0.08).applyMatrix4(m).toArray(), new THREE.Vector3(x + dx * w * 0.24, cy + dy * 0.16, -0.08).applyMatrix4(m).toArray(), 0.04, CREAM);
    }
}

// --- terrace with the pool
function pool(H) {
    const { M } = H, o = side(0, 0, 0), S = 15.85, z0 = STEP - 0.1, z1 = -24.95, X0 = 13.5, X1 = 15.45, A = -20.5, B = -24.6, grey = rgb('#8f948c');
    flat(M.plain, POOL, TILE, 1, [SX, -14.5], [S, -14.5], [S, z0], [SX, z0]);
    for (let x = SX + 0.33; x < S; x += 0.33) box(M.plain, o, x, POOL, (z0 - 14.5) / 2, 0.012, 0.004, 5.6, rgb('#b98066'));
    for (let z = -14.8; z > z0; z -= 0.33) box(M.plain, o, (SX + S) / 2, POOL, z, S - SX, 0.004, 0.012, rgb('#b98066'));
    for (const [x, z, w, d] of [[(13.04 + X0) / 2, (z0 + z1) / 2, X0 - 13.04, z0 - z1], [(X1 + S) / 2, (z0 + z1) / 2, S - X1, z0 - z1], [(X0 + X1) / 2, (z0 + A) / 2, X1 - X0, z0 - A], [(X0 + X1) / 2, (B + z1) / 2, X1 - X0, B - z1]]) box(M.stone, o, x, POOL - 0.2, z, w, 0.21, d, grey);
    // basin of green tiles in many shades, seen through the water
    const D = 1.25, sea = (i, j) => rgb('#3f9a7c').map(v => v * (0.72 + 0.5 * Math.abs(Math.sin(i * 12.9 + j * 78.2) * 43758.5 % 1))), t = [0, 0];
    const nx = 13, nz = 27, dx = (X1 - X0) / nx, dz = (A - B) / nz, bottom = POOL - 0.28;       // drawn a little below the water: looks deep, stays cheap
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = X0 + i * dx, z = B + j * dz, ledge = i > nx - 3 || j > nz - 3 || i < 1 || j < 1, step = i < 5 && j > nz - 8 && j % 2 === 0, k = ledge ? 1.12 : step ? 1.25 : 0.78;
        M.plain.quad([x, bottom, z + dz], [x + dx, bottom, z + dz], [x + dx, bottom, z], [x, bottom, z], t, t, t, t, sea(i, j).map(v => v * k));
    }
    for (const [a, b] of [[[X0, A], [X0, B]], [[X1, B], [X1, A]], [[X0, B], [X1, B]], [[X1, A], [X0, A]]]) plate(M.plain, facing(a, b), sheet(0, far(a, b), bottom, POOL), 0, 0.02, rgb('#4d8f78'));
    H.water = [X0, X1, B, A, POOL - 0.08, D];
    // wall of big old blocks towards the neighbour
    plate(M.stone, facing([16.15, z1 - 0.3], [16.15, -14.5]), sheet(0, 10.7, 0, POOL + 1.75), -0.15, 0.3, WARM, 3);
    box(M.stone, side(16.05, -14.5, Math.PI / 2), 5.3, POOL + 1.75, 0, 10.7, 0.08, 0.45, STONE);
    for (const [x, z, a] of [[12.99, -17.05, 2.85], [12.99, -19.14, 0.2], [15.2, -17.5, -1.3], [15.15, -19.4, -1.75]]) { deckchair(H, x, POOL, z, a); H.block(x, z, 0.8, 0.8, 3.4, 7.4); }
    // tall plant with leaves like oars in a pot of clay; the screen of heather on top of the wall
    M.stone.add(new THREE.LatheGeometry([[0.2, 0], [0.33, 0.2], [0.35, 0.5], [0.27, 0.68], [0.22, 0.66], [0, 0.6]].map(p => V(...p)), 20).translate(15.3, POOL, -15.5), o, rgb('#a77d62')); H.block(15.3, -15.5, 0.7, 0.7, 3.4, 7.4);
    for (let i = 0; i < 9; i++) {
        const a = i * 0.7 + 1.6, h = 1.0 + (i % 4) * 0.36, c = Math.cos(a), d = Math.sin(a), q = (u, e, f = 0) => [15.3 + c * u - d * e, POOL + 0.6 + h + 0.75 * (u / 0.62) - 0.75 * (u / 0.62) ** 2 * 0.7 + f, -15.5 + d * u + c * e], t = [0, 0], g = rgb('#6a9a34').map(v => v * (0.75 + (i % 3) * 0.2));
        bar(M.plain, [15.3 + c * 0.05, POOL + 0.55, -15.5 + d * 0.05], [15.3, POOL + 0.62 + h, -15.5], 0.028, g);
        for (let k = 0; k < 6; k++) { const u0 = k * 0.12, u1 = u0 + 0.105, w = 0.17 * Math.sin(Math.PI * (k + 0.8) / 7); for (const e of [-1, 1]) { const v = [q(u0, 0), q(u1, 0), q(u1, e * w, -0.05), q(u0, e * w, -0.05)]; M.plain.quad(...v, t, t, t, t, g); M.plain.quad(...v.reverse(), t, t, t, t, g.map(x => x * 0.8)); } }
    }
    box(M.leaves, o, 16.12, POOL + 1.83, -19.8, 0.07, 0.75, 10.3, rgb('#80624a'));
    for (const [x, z] of [[12.95, -18.14], [15.3, -18.45]]) { box(M.plain, o, x, POOL + 0.36, z, 0.45, 0.04, 0.45, rgb('#5c5049')); for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [0.18, 0.18], [-0.18, 0.18]]) box(M.plain, o, x + a, POOL, z + b, 0.03, 0.36, 0.03, GREY); }
    const lo = 3.4, hi = 7.4;
    for (const [a, b, d] of [[[SX + 0.2, -14.7], [13.25, -14.7], [13.25, -14.5]], [[15.7, -14.7], [14.35, -14.7], [14.35, -14.5]], [[SX + 0.2, -14.7], [SX + 0.2, STEP]], [[SX + 0.2, STEP], [13.24, STEP]], [[15.75, -14.7], [15.75, z1]], [[13.24, STEP], [13.24, z1]]]) { H.line(a, b, lo, hi); if (d) H.line(b, d, lo, hi); }
    H.block((X0 + X1) / 2, (A + B) / 2, X1 - X0, A - B, lo, hi);
}

// --- tables, barrels, plants, the well and the strings of lamps in the courtyard
function furniture(H, group, materials) {
    const { M } = H, o = side(0, 0, 0), black = [0.05, 0.05, 0.052];
    for (const [x, z, t] of [[5.3, -16.75, 0.5], [4.9, -18.5, 0.35], [7.0, -18.4, 0.6], [6.3, -20.6, 0.45], [9.0, -17.1, 0.3]]) {
        const m = side(x, z, t).setPosition(x, YARD, z);
        box(M.plain, m, 0, 0.72, 0, 0.82, 0.03, 0.82, rgb('#c79a72'));
        box(M.plain, m, 0, 0, 0, 0.07, 0.72, 0.07, black); box(M.plain, m, 0, 0, 0, 0.62, 0.03, 0.07, black); box(M.plain, m, 0, 0, 0, 0.07, 0.03, 0.62, black);
        M.plain.prism(x, YARD + 0.75, z, 0.04, 0.05, 0.09, 8, 1, CLAY); M.leaves.add(new THREE.IcosahedronGeometry(0.06, 0).translate(x, YARD + 0.88, z), o, rgb('#5f8a4a'));
        for (let i = 0; i < 4; i++) { const a = t + i * Math.PI / 2; chair(H, x + Math.sin(a) * 0.72, YARD, z + Math.cos(a) * 0.72, a + Math.PI); }
        H.block(x, z, 1.2, 1.2, undefined, 3.4);
    }
    for (const [x, z] of [[9.2, -19.6], [10.4, -21.3]]) {
        M.plain.add(new THREE.LatheGeometry([[0.27, 0], [0.32, 0.2], [0.345, 0.45], [0.32, 0.72], [0.28, 0.93], [0, 0.93]].map(p => V(...p)), 16).translate(x, YARD, z), o, rgb('#a5713d'));
        for (const [y, r] of [[0.03, 0.282], [0.18, 0.32], [0.68, 0.33], [0.85, 0.3]]) M.plain.prism(x, YARD + y, z, r, r, 0.05, 16, 1, rgb('#9a9c9c'));
        M.plain.prism(x, YARD + 0.93, z, 0.36, 0.36, 0.03, 18, 1, rgb('#6d4a30'));
        for (let i = 0; i < 4; i++) { const a = 0.4 + i * Math.PI / 2; chair(H, x + Math.sin(a) * 0.72, YARD, z + Math.cos(a) * 0.72, a + Math.PI, null, 1); }
        H.block(x, z, 1.1, 1.1, undefined, 3.4);
    }
    // the well: tall slabs of sandstone under a thick rim, a black lid with letters, an iron bow that ends in two scrolls
    const W = [6.4, -14.9], lathe = (p, x, y, z, col, n = 20, m = M.stone) => m.add(new THREE.LatheGeometry(p.map(q => V(...q)), n).translate(x, y, z), o, col, 2.4);
    lathe([[0.62, 0], [0.62, 0.66]], W[0], YARD, W[1], rgb('#d9b583'), 24);
    for (let i = 0; i < 10; i++) { const a = i * 0.628; box(M.plain, o, W[0] + Math.cos(a) * 0.618, YARD, W[1] + Math.sin(a) * 0.618, 0.02, 0.66, 0.02, rgb('#a07c50')); }
    lathe([[0.6, 0.64], [0.74, 0.68], [0.75, 0.92], [0.7, 0.96], [0, 0.96]], W[0], YARD, W[1], rgb('#cbbca4'), 28);
    M.plain.prism(W[0], YARD + 0.96, W[1], 0.44, 0.44, 0.015, 26, 1, rgb('#4b4a49')); for (const [dx, dz, w, d] of [[-0.09, 0, 0.025, 0.2], [0.09, 0, 0.025, 0.2], [0, 0.09, 0.26, 0.025], [0, -0.09, 0.26, 0.025], [0, 0, 0.18, 0.025]]) box(M.plain, o, W[0] + dx, YARD + 0.975, W[1] + dz, w, 0.02, d, IRON);
    for (const e of [-1, 1]) {
        bar(M.dark, [W[0] + e * 0.78, YARD, W[1]], [W[0] + e * 0.78, YARD + 1.85, W[1]], 0.035, IRON); box(M.dark, o, W[0] + e * 0.74, YARD + 0.75, W[1], 0.12, 0.03, 0.04, IRON);
        M.dark.add(new THREE.TorusGeometry(0.39, 0.02, 5, 14, Math.PI).translate(W[0] + e * 0.39, YARD + 1.85, W[1]), o, IRON);
        M.dark.add(new THREE.TorusGeometry(0.11, 0.018, 5, 12, 4.4).rotateZ(e > 0 ? 3.4 : -1.1).translate(W[0] + e * 0.12, YARD + 1.72, W[1]), o, IRON);
    }
    M.dark.add(new THREE.SphereGeometry(0.045, 10, 8).translate(W[0], YARD + 1.84, W[1]), o, IRON);
    H.block(W[0], W[1], 1.5, 1.4, undefined, 3.4);
    // Christmas stars in bowls of stone, on two boards
    for (const [x, z] of [[5.4, -14.1], [8.2, -14.85]]) {
        box(M.plain, o, x, YARD, z, 0.62, 0.02, 0.5, rgb('#b88f5a')); lathe([[0.12, 0.02], [0.24, 0.1], [0.28, 0.24], [0.25, 0.3], [0.21, 0.29], [0, 0.26]], x, YARD, z, rgb('#b9ac97'), 18);
        for (let i = 0; i < 46; i++) { const a = i * 2.4, u = i / 46, r = 0.27 * Math.sqrt(u), red = i < 32, h = 0.66 - 0.16 * u - (red ? 0 : 0.12), t = [0, 0], c = rgb(red ? '#c3182a' : '#2f5a2c').map(v => v * (0.75 + (i % 4) * 0.14)), q = (d, e, y) => [x + Math.cos(a) * d - Math.sin(a) * e, YARD + h + y, z + Math.sin(a) * d + Math.cos(a) * e];
            for (const f of [0, 1]) { const p = [q(r, 0, 0.03), q(r + 0.07, -0.035, 0.01), q(r + 0.15, 0, -0.03), q(r + 0.07, 0.035, 0.01)]; if (f) p.reverse(); M.plain.quad(...p, t, t, t, t, c); } }
        bar(M.plain, [x, YARD + 0.28, z], [x, YARD + 0.6, z], 0.025, rgb('#55652f')); H.block(x, z, 0.5, 0.5, undefined, 3.4);
    }
    // pots: tall ones with rubber plants, a big one with a tree aloe, olives
    pot(H, 10.9, -23.6, YARD, 0.42, 0.62, POT, 'aloe', 1.25); pot(H, 4.1, -20.3, YARD, 0.3, 0.45, POT, 'palm', 2.1); pot(H, 3.4, -24.2, YARD, 0.26, 0.38, GREY, 'leaves', 1.3);
    pot(H, 9.0, -15.2, YARD, 0.3, 0.45, POT, 'leaves', 1.5); pot(H, 12.4, -24.4, YARD, 0.28, 0.4, GREY, 'leaves', 1.4); pot(H, 11.75, -20.6, YARD, 0.24, 0.35, POT, 'leaves', 1.4); pot(H, 4.35, -13.5, YARD, 0.26, 0.34, GREY, 'palm', 2.1);
    H.bushes.push(...H.planters);
    // climbers in tall cylinders of clay: beside the back door and along the wing
    for (const [x, z, top] of [[8.25, -10.05, 3.5], [4.5, -10.6 - 1.4, 2.6], [3.75, -17.9, 3.2]]) {
        lathe([[0.22, 0], [0.27, 0.08], [0.29, 0.72], [0.31, 0.8], [0.25, 0.8], [0.25, 0.7], [0, 0.7]], x, YARD, z, rgb('#c6a184'), 18); H.block(x, z, 0.6, 0.6, undefined, 3.4);
        for (let k = 0; k < 14; k++) { const u = k / 13, r = 0.16 + 0.11 * Math.sin(k * 2.1) ** 2; H.sprigs.push([x + 0.07 * Math.sin(k * 1.7), z + 0.07 * Math.cos(k * 1.3), YARD + 0.85 + u * (top - 0.7), r]); }
        bar(M.plain, [x, YARD + 0.7, z], [x, YARD + top + 0.1, z], 0.02, rgb('#6b5438'));
    }
    // clipped laurels, a dark ball that hangs over the tables, white flowers in big pots
    for (const [x, z] of [[8.75, -23.9], [6.2, -24.0]]) { pot(H, x, z, YARD, 0.27, 0.4, POT, 'none'); bar(M.plain, [x, YARD + 0.35, z], [x, YARD + 1.5, z], 0.04, rgb('#6b5438')); H.sprigs.push([x, z, YARD + 1.72, 0.34, '#46703a']); H.block(x, z, 0.6, 0.6, undefined, 3.4); }
    H.sprigs.push([6.9, -21.8, YARD + 2.55, 0.42, '#40483a']); bar(M.dark, [6.9, YARD + 2.8, -21.8], [6.9, YARD + 4.2, -21.8], 0.01, IRON);
    for (const [x, z] of [[9.95, -24.0], [4.9, -23.6]]) { pot(H, x, z, YARD, 0.36, 0.62, POT, 'none'); H.sprigs.push([x, z, YARD + 0.78, 0.33, '#7d9450']); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.3 * Math.sqrt(i / 26); box(M.plain, o, x + Math.cos(a) * r, YARD + 1.02 - r * 0.45, z + Math.sin(a) * r, 0.035, 0.03, 0.035, WHITE, 1, 0); } H.block(x, z, 0.8, 0.8, undefined, 3.4); }
    // a trough of rough stone at the corner of the house in the middle, and the louvred cabinet beside the steel one
    box(M.rubble, o, 9.9, YARD, -14.85, 1.1, 0.42, 0.45, RUBBLE, 1.6); for (let i = 0; i < 5; i++) H.sprigs.push([9.5 + i * 0.2, -14.85, YARD + 0.75 + (i % 2) * 0.3, 0.24, '#4f7f38']); H.block(9.9, -14.85, 1.2, 0.6, undefined, 3.4);
    box(M.plain, o, 11.72, YARD, -15.3, 0.6, 1.75, 0.9, TAUPE); for (let i = 0; i < 17; i++) box(M.plain, o, 11.41, YARD + 0.1 + i * 0.095, -15.3, 0.02, 0.06, 0.8, TAUPE.map(v => v * 0.75)); box(M.plain, o, 11.78, YARD, -16.05, 0.5, 1.55, 0.5, rgb('#8d8f8e')); H.block(11.7, -15.6, 0.7, 1.5, undefined, 3.4);
    for (const [x, z] of [[10.9, -23.6], [4.1, -20.3], [9.0, -15.2], [4.35, -13.5]]) H.block(x, z, 0.7, 0.7, undefined, 3.4);
    for (const [x, z, y, r, col = '#5c7c48'] of H.sprigs) sprig(M, x, y, z, r, rgb(col));
    // strings of lamps between the walls
    for (const [a, b] of [[[4.0, 5.6, -13], [11.6, 4.6, -24.7]], [[3.6, 5.2, -17.5], [9.0, 5.3, -24.8]], [[8.6, 5.6, -13.8], [3.2, 5.3, -21]], [[10.2, 5.4, -14.6], [6.2, 5.2, -24.8]], [[11.6, 4.9, -16.5], [11.4, 5, -24.8]]]) {
        const n = 14, p = i => a.map((v, k) => v + (b[k] - v) * i / n - (k === 1 ? 2.4 * (i / n) * (1 - i / n) : 0));
        for (let i = 0; i < n; i++) {
            bar(M.dark, p(i), p(i + 1), 0.014, IRON);
            if (i) { const [x, y, z] = p(i); M.dark.prism(x, y - 0.08, z, 0.02, 0.02, 0.08, 5, 1, IRON); M.plain.add(new THREE.OctahedronGeometry(0.032).translate(x, y - 0.11, z), o, rgb('#f6dca2')); }
        }
    }
    // leafy plants, each at its own height
    const deep = new THREE.Group(), high = new Map();
    for (const [x, y, z, r] of H.bushes) { const k = y.toFixed(2); high.set(k, [...(high.get(k) || []), [x, z, r]]); }
    for (const [y, list] of high) deep.add(shrubs({ height: () => +y - 0.05 }, list, materials));
    const [x0, x1, z0, z1, y] = H.water;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), new THREE.MeshPhongMaterial({ color: '#4fae96', transparent: true, opacity: 0.35, shininess: 90, specular: '#aacfc8' }));
    group.add(deep, water);
}

// A tuft of leaves, each one a small quad seen from both sides
function sprig(M, x, y, z, r, col) {
    if (r > 0.3) M.leaves.add(new THREE.SphereGeometry(r * 0.82, 14, 10).translate(x, y, z), side(0, 0, 0), col.map(v => v * 0.8));
    const n = Math.round(40 + 620 * r), t = [0, 0], s = 0.028 + r * 0.022;
    for (let i = 0; i < n; i++) {
        const u = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + r * 50, q = Math.sqrt(1 - u * u), d = r * (0.62 + 0.38 * ((i * 7) % 11) / 10), c = [x + Math.cos(a) * q * d, y + u * d, z + Math.sin(a) * q * d], b = a + (i % 5) * 0.5;
        const p = (f, g, h) => [c[0] + Math.cos(b) * f - Math.sin(b) * g, c[1] + h, c[2] + Math.sin(b) * f + Math.cos(b) * g], v = [p(0, 0, 0), p(s, -s * 0.5, -s * 0.25), p(s * 2.1, 0, -s * 0.9), p(s, s * 0.5, -s * 0.25)], k = col.map(w => w * (0.55 + 0.4 * (u + 1) / 2 + 0.22 * ((i * 3) % 5) / 4));
        M.plain.quad(...v, t, t, t, t, k); M.plain.quad(...v.reverse(), t, t, t, t, k.map(w => w * 0.8));
    }
}

// Folding chair of dark wood with grey cloth, and the tall plant of the terrace
function deckchair({ M }, x, y, z, turn) {
    const m = side(x, z, turn).setPosition(x, y, z), w = rgb('#4f453e'), g = rgb('#6d6b6d'), at = (a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(m).toArray(), t = [0, 0];
    for (const e of [-0.3, 0.3]) { bar(M.plain, at(e, 0.02, 0.62), at(e, 1.02, -0.58), 0.04, w); bar(M.plain, at(e * 0.88, 0.02, -0.5), at(e * 0.88, 0.42, 0.62), 0.04, w); bar(M.plain, at(e * 1.1, 0.03, -0.62), at(e * 1.1, 0.7, -0.22), 0.03, w); }
    for (const [b, c] of [[0.42, 0.62], [1.02, -0.58], [0.04, -0.5], [0.04, 0.6]]) bar(M.plain, at(-0.32, b, c), at(0.32, b, c), 0.035, w);
    const p = i => { const u = i / 8, k = 1 - u; return [k * k * 0.44 + 2 * k * u * 0.02 + u * u * 1.02, k * k * 0.62 + 2 * k * u * 0.0 + u * u * -0.58]; };
    for (let i = 0; i < 8; i++) { const [b, c] = p(i), [d, f] = p(i + 1), q = [at(-0.27, b, c), at(0.27, b, c), at(0.27, d, f), at(-0.27, d, f)]; M.plain.quad(...q, t, t, t, t, g); M.plain.quad(...q.reverse(), t, t, t, t, g.map(v => v * 0.7)); }
}

// --- where the feet stand: courtyard and passage, and for those who come flying the terraces
function floors(H) {
    const { world } = H, c = Math.cos(TURN), s = Math.sin(TURN), sd = (a, b, x, z) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
    const area = [S0, S1, E1, [13.04, STEP], [SX, STEP], [SX, -14.5], [8.6, -14.5], [8.6, -9.7]];
    const inside = (x, z) => { let odd = false; for (let i = 0, j = area.length - 1; i < area.length; j = i++) { const [a, b] = area[i], [p, q] = area[j]; if (b > z !== q > z && x < (p - a) * (z - b) / (q - b) + a) odd = !odd; } return odd; };
    // Surfaces in the frame of the house; inside.js adds those of the rooms. The feet go to the highest that they can step on to,
    // or to the lowest of all when they are under every one.
    world.levels = [
        (x, z) => z < -0.2 && z > -9.5 && x > z * 0.109 && x < (z < BACK ? END : LEN) && !(z > BACK && z < -0.7) ? DECK : -Infinity,
        (x, z) => x > SX && x < 15.8 && z < -14.5 && z > -24.95 && (z > STEP || x > 13.04) ? POOL : -Infinity,
        (x, z) => (inside(x, z) ? YARD : H.ramp(x, z))];
    world.rooms.push((X, Z, y) => {
        const dx = X - FROM[0], dz = Z - FROM[1], x = dx * c - dz * s, z = dx * s + dz * c;
        if (x < -4 || x > 17 || z > 1 || z < -26) return -Infinity;
        let best = -Infinity, low = Infinity;
        for (const f of world.levels) { const h = f(x, z); if (h === -Infinity) continue; if (h < low) low = h; if (h <= y + 0.55 && h > best) best = h; }
        return best > -Infinity ? best : low < Infinity ? low : -Infinity;
    });
    world.cuts.push([S0, S1, E1, [13.04, -9.7]].map(p => H.at(...p)), [[H.street[0] + 0.4, H.street[1] - 1], [H.street[0] + 0.4, H.street[1] + 1], [H.inside[0], H.inside[1] + 1], [H.inside[0], H.inside[1] - 1]].map(p => H.at(...p)));
}

// The name of the hotel in metal letters that stand off the wall and throw a shadow
function lettering() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 92px Georgia, "Times New Roman", serif';
    g.fillStyle = 'rgba(60,45,40,0.55)'; g.fillText('BYTRA', 244, 78, 460);
    g.fillStyle = '#1d1a19'; g.fillText('BYTRA', 262, 60, 460);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.22), new THREE.MeshLambertMaterial({ map, transparent: true }));
    q.position.set(8.98, 2.2, 0.03);
    return q;
}

// The old house beyond the gate, that shares the wing's roof line: weathered walls, a barn door, brown tiles
function neighbour(H0) {
    const a = [-3.53, -30.04], b = [2.06, -30.19], m = facing(a, N1), l = far(a, N1), old = rgb('#b9a48a'), brown = rgb('#5a4636'), H = 5.7, { M } = H0;
    plate(M.rubble, m, sheet(0, l, -0.8, H, [rect(1.6, -0.7, 1.7, 3.2), rect(4.2, -0.7, 0.95, 2.8), rect(1.7, 3.7, 0.8, 1.2)]), -0.4, 0.4, old, 2.6);
    leaf(M.openings, m, 'planks', 1.6, -0.35, 1.7, 2.85, -0.12, brown); leaf(M.openings, m, 'planks', 4.2, -0.35, 0.95, 2.45, -0.12, brown); leaf(M.openings, m, 'planks', 1.7, 3.7, 0.8, 1.2, -0.1, brown);
    const w = facing(b, a), n = far(a, b);
    plate(M.rubble, w, new THREE.Shape([V(0, -0.8), V(n, -0.8), V(n, H), V(0, HIGH - 0.4)]), -0.3, 0.3, old, 2.6);
    roof(M.tiles, [N1[0] - 0.3, H + 0.04, N1[1]], [a[0] - 0.3, H + 0.04, a[1]], [b[0] + 0.1, HIGH - 0.35, b[1]], [S1[0] + 0.1, HIGH - 0.35, S1[1]]);
    plate(M.rubble, facing(N1, S1), new THREE.Shape([V(0, 5), V(far(N1, S1), 5), V(far(N1, S1), HIGH), V(0, EAVE)]), -0.05, 0.05, RUBBLE, 2.6);
    H0.line(N1, a); H0.line(a, b);
}
