// The inside of the parish church of Sant Pere: one nave of seven bays, 47 m long and almost 14 m wide, with chapels
// between the buttresses, a raised choir over the entrance and a presbytery of slanted walls. The measurements, the order
// of the chapels and what stands in each come from the doctoral thesis of Jaume Andreu Galmés on the church; the shapes
// and colours of the altarpieces, the organ, the vaults and the floor from published photographs, which are not copied.
// The frame is that of church.js: x from the west front to the apse, z to the south, y from the street before the front.
import * as THREE from 'three';
import { rgb } from './build.js';
import { Interior, arched, rise, ground, GOLD, OLD, WOOD, CLOTH } from './inside.js';

const FL = 0.34, STEP = 0.14, X0 = 0.9, BAY = 6.19, CZ = -11.3, HALF = 7, NEAR = CZ + HALF, FAR = CZ - HALF;       // south and north wall of the nave
const SPRING = 11.7, TOP = 19.35, SIDE = 5.9, DEEP = 3.45, W0 = 1.0, END = X0 + 7 * BAY, PLAT = 39.6;
const mid = i => X0 + BAY * (i + 0.5);
const ashlar = rgb('#c6a68e'), pale = rgb('#d3b69c'), sooty = rgb('#8d7565'), rib = rgb('#a48a76'), dado = rgb('#8a5a4c'), white = [1, 1, 1];
const PINE = rgb('#b3703a'), BLACK = [0.035, 0.03, 0.03], RED = rgb('#8c3a28');

export function* buildChurchInside(world, church, outside) {
    const R = new Interior(outside), g = ground(world, church);

    // --- nave: wall of every bay with the arch of its chapel below and a walled-up pointed window above the cornice
    for (let i = 0; i < 7; i++) for (const s of [1, -1]) {
        const x = mid(i), z = CZ + s * HALF, a = BAY / 2, turn = s > 0 ? Math.PI : 0;
        const door = i === 3 && s > 0, wide = i === 3 && s < 0, low = i === 0;
        const [w, foot, spring, r] = door ? [1.75, FL, 3.35, 1.75] : wide ? [2.45, FL, 5.6, 3.2] : low ? [2.4, FL, 3.3, 1.9] : [2.4, FL, 5.7, 3.1];
        R.frame(x, 0, z, turn);
        const open = arched(0, w, foot + 0.001, spring, r), blind = arched(0, 0.95, 12.75, 15.1, 1.35);
        const holes = [open];
        if (i > 0) holes.push(blind);
        R.plate('stone', [[-a, FL], [a, FL], ...arched(0, a, SPRING, SPRING, SIDE, 12).reverse().slice(1, -1)], 0, ashlar, { holes });
        if (i > 0) {
            const glass = i === 6 && s < 0;
            if (glass) R.pic('glass0', 0, 12.75, -0.3, 1.9, 3.75, white, { m: 'glow', outline: arched(0, 0.95, 0, 2.35, 1.35) });
            else R.plate('stone', blind, -0.3, rgb('#c09a7a'));
            reveal(R, blind, -0.3, rib);
            R.box('stone', 0, 12.6, 0.02, 2.2, 0.15, 0.25, pale);
        }
        // moulding round the arch
        const rim = arched(0, w + 0.26, foot, spring, r + 0.3);
        if (!low) R.plate('stone', rim, 0.001, pale, { holes: [open.slice().reverse()], d: 0.09 });
        // cornice between the piers, and the foot of the wall
        R.box('stone', 0, SPRING - 0.5, 0.1, BAY - 0.8, 0.5, 0.22, pale);
        R.box('stone', 0, SPRING - 0.16, 0.18, BAY - 0.8, 0.16, 0.38, pale);
        for (const q of [-1, 1]) R.box('stone', q * (w + (a - w) / 2), FL, 0.05, a - w, 1.05, 0.12, dado);
    }
    // piers of half an octagon with their capitals, one arch from each to the one opposite
    yield;
    for (let i = 0; i <= 7; i++) for (const s of [1, -1]) {
        const x = i === 0 ? W0 : X0 + BAY * i;
        R.frame(x, 0, CZ + s * HALF, s > 0 ? Math.PI : 0);
        const shaft = (y, h, r, col, m = 'stone') => R.add(m, new THREE.CylinderGeometry(r, r, h, 8).rotateY(Math.PI / 8).translate(0, y + h / 2, 0), col, 0.4);
        shaft(FL, 0.45, 0.72, dado); shaft(FL + 0.45, 1.5, 0.6, dado); shaft(FL + 1.95, 0.12, 0.68, pale);
        shaft(FL + 2.07, SPRING - FL - 3, 0.55, ashlar);
        shaft(SPRING - 0.95, 0.16, 0.62, pale); shaft(SPRING - 0.79, 0.4, 0.68, rib); shaft(SPRING - 0.39, 0.4, 0.82, pale);
        if (s > 0) R.frame().arch('stone', [x, NEAR], [x, FAR], SPRING, TOP - SPRING - 0.1, [[-0.48, -0.1], [-0.48, 0.12], [-0.3, 0.2], [-0.24, 0.42], [0.24, 0.42], [0.3, 0.2], [0.48, 0.12], [0.48, -0.1]], rib, [x, SPRING + 1, CZ], 14);
        if (i > 0 && i < 7) {                                  // Stations of the Cross in black frames on the piers
            R.frame(x, 0, CZ + s * HALF, s > 0 ? Math.PI : 0).framed(i % 2 ? 'w0' : 'w1', 0, 3.2, 0.56, 0.5, 0.62, BLACK, 0.07);
            R.box('plain', 0, 3.9, 0.6, 0.05, 0.3, 0.05, BLACK); R.box('plain', 0, 4.03, 0.6, 0.18, 0.05, 0.05, BLACK);
        }
    }
    yield;
    R.frame();
    for (let i = 0; i < 7; i++) {
        const a = i === 0 ? W0 : X0 + BAY * i, b = X0 + BAY * (i + 1), x = (a + b) / 2;
        R.vault('stone', [[a, NEAR], [b, NEAR], [b, FAR], [a, FAR]], SPRING, [x, TOP + 0.05, CZ], [SIDE, TOP - SPRING, SIDE, TOP - SPRING], sooty, rib);
    }

    // --- floor: brown marble with a paler way through the middle, three steps up to the altar
    yield;
    R.box('marble', (W0 + PLAT) / 2, FL - 0.1, CZ, PLAT - W0, 0.1, 2 * HALF + 0.4, white, 0, 2);
    R.box('plain', (W0 + PLAT) / 2, FL - 0.095, CZ, PLAT - W0, 0.1, 1.7, rgb('#a8957a'));
    for (let i = 0; i < 3; i++) R.box('marble', PLAT + i * 0.36 + 3, FL, CZ, 6, 0.15 * (i + 1), 2 * HALF - 0.6 - i * 0.02, [1.15, 1.1, 1]);
    for (let i = 0; i < 3; i++) R.box('plain', PLAT + i * 0.36 - 0.005, FL + 0.15 * i, CZ, 0.012, 0.135, 2 * HALF - 0.6, rgb('#7d6148'));
    const PF = FL + 0.45;
    yield;
    {
        const s = new THREE.Shape([[PLAT + 0.72, NEAR], [END, NEAR], [48.6, -7.9], [48.6, -15.3], [END, FAR], [PLAT + 0.72, FAR]].map(p => new THREE.Vector2(p[0], -p[1])));
        R.add('marble', new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, PF + 0.002, 0), [1.1, 1.05, 0.98], 2);
    }

    yield;
    presbytery(R, PF);
    yield;
    choir(R);
    yield;
    doorway(R);
    yield;
    yield* chapels(R);
    yield;
    roser(R);

    // --- benches in two blocks, with a gap at the side door
    yield;
    for (const s of [1, -1]) {
        for (let x = 9.6; x < 37.6; x += 0.96) if (x < 20.6 || x > 24.2) R.pew(x, FL, CZ + s * 3.15, 4.1);
        for (const x of [21.1, 37.9]) {                        // carved front rail
            R.box('plain', x, FL, CZ + s * 3.15, 0.06, 0.95, 4.1, rgb('#4b2a1d'));
            for (let i = 0; i < 7; i++) R.box('plain', x + 0.04, FL + 0.2, CZ + s * 3.15 + (i - 3) * 0.56, 0.03, 0.55, 0.4, WOOD);
            R.box('plain', x, FL + 0.93, CZ + s * 3.15, 0.3, 0.05, 4.1, WOOD);
        }
        for (const [a, b] of [[9.1, 21.3], [24.3, 38.1]]) g.rect(a, b, CZ + s * 3.15 - 2.05, CZ + s * 3.15 + 2.05);
    }
    // pulpit on the pier between the chapels of the Dolors and Santa Praxedis
    yield;
    {
        const x = X0 + BAY * 5, z = NEAR - 1.25;
        for (let i = 0; i < 8; i++) R.frame(x, 0, z, i * Math.PI / 4).pic('carve', 0, 2.55, 0.74, 0.62, 1.05);
        R.frame(x, 0, z);
        R.rod('plain', 0, FL, 0, 0.16, 0.13, 1.9, WOOD); R.rod('plain', 0, FL + 1.8, 0, 0.14, 0.78, 0.45, WOOD, 8);
        R.rod('plain', 0, 3.58, 0, 0.82, 0.82, 0.09, WOOD, 8); R.rod('plain', 0, 5.3, 0, 1.05, 1.05, 0.14, WOOD, 8); R.rod('plain', 0, 5.44, 0, 0.95, 0.1, 0.55, WOOD, 8);
        R.box('plain', 0, 3.5, 0.72, 0.9, 1.9, 0.06, WOOD);
        g.rect(x - 0.4, x + 0.4, z - 0.4, z + 1);
        R.frame();
    }
    yield;
    R.chandelier(16.4, 9.2, CZ, 1.05, TOP, 24);
    R.chandelier(35, 9.2, CZ, 1.05, TOP, 24);

    // --- daylight and lamps
    const day = [0.93, 0.96, 1];
    R.lamp(43, 14.5, -17, day, 9, 0.8); R.lamp(43, 14.5, -5.6, day, 9, 0.8);
    R.lamp(2.6, 15.3, CZ, day, 9, 0.9); R.lamp(1.8, 2.4, CZ, day, 5, 1.2); R.lamp(mid(3), 2.4, NEAR - 0.3, day, 4, 1.2);
    R.lamp(44, 7.5, CZ, [1, 0.84, 0.6], 6, 1.0);
    for (const x of [7.5, 21, 29]) R.lamp(x, 7.6, CZ, [1, 0.8, 0.56], 7, 0.45);

    // --- where feet go
    yield;
    const z0 = NEAR - 0.62, z1 = FAR + 0.62;
    for (let i = 0; i < 7; i++) for (const s of [1, -1]) {
        const x = mid(i), z = CZ + s * HALF, w = 2.4, out = z + s * DEEP;
        const a = X0 + BAY * i, b = a + BAY, zz = s > 0 ? z0 : z1;
        if (i === 3 && s > 0) { g.line(a, zz, a + 0.5, zz, a + 0.5, z, x - 1.72, z, x - 1.72, -0.7); g.line(b, zz, b - 0.5, zz, b - 0.5, z, x + 1.72, z, x + 1.72, -0.7); g.rect(x - 0.12, x + 0.12, -0.9, -0.5); continue; }
        if (i === 3) { g.line(a, zz, a + 0.5, zz, a + 0.5, z, x - 2.45, z, x - 2.45, -22.4, 18.9, -22.4, 18.9, -30.3, 26.2, -30.3, 26.2, -22.4, x + 2.45, -22.4, x + 2.45, z, b - 0.5, z, b - 0.5, zz, b, zz); continue; }
        if (i === 6) { g.line(a, zz, a + 0.5, zz, a + 0.5, z, x - w, z, x - w, out - s * 1.4, x + w, out - s * 1.4, x + w, z, b - 0.5, z); continue; }
        g.line(a, zz, a + 0.5, zz, a + 0.5, z, x - w, z, x - w, out - s * 1.4, x + w, out - s * 1.4, x + w, z, b - 0.5, z, b - 0.5, zz, b, zz);
    }
    g.line(END - 0.5, NEAR, 48.4, -8, 48.4, -15.2, END - 0.5, FAR);
    g.rect(47.3, 48.5, -14.4, -8.2);
    g.line(W0 + 0.1, NEAR, W0 + 0.1, CZ + 1.25, -0.8, CZ + 1.25); g.line(W0 + 0.1, FAR, W0 + 0.1, CZ - 1.25, -0.8, CZ - 1.25);
    g.deck((x, z) => {
        if (z > 0 || x > 48.6 || z < -30.4 || x < -0.62) return undefined;
        if (x < W0) return Math.abs(z - CZ) < 1.4 ? FL : undefined;
        if (z > NEAR) return Math.abs(x - mid(3)) < 1.8 ? (z < -0.55 ? FL : undefined) : z < NEAR + DEEP ? FL + STEP : undefined;
        if (z < FAR) return Math.abs(x - mid(3)) < 3.75 ? FL + STEP * (z < -28 ? 2 : 1) : z > FAR - DEEP && x < END ? FL + STEP : undefined;
        return x < PLAT ? FL : x < PLAT + 0.36 ? FL + 0.15 : x < PLAT + 0.72 ? FL + 0.3 : PF;
    });

    yield;
    const group = R.finish([0.31, 0.275, 0.24]);
    group.userData = { room: R, middle: g.out(23, CZ), reach: 62, name: 'Església de Sant Pere', inside: (x, z) => { const [u, v] = g.back(x, z); return u > -0.6 && u < 48.6 && v < -0.8 && v > (Math.abs(u - mid(3)) < 3.75 ? -30.4 : -21.8); } };
    return group;
}

// The side of an opening in the wall, from its outline back to depth z
function reveal(R, outline, z, col, m = 'stone') {
    const p = outline.map(q => [q.x, q.y]), a = new THREE.Matrix4().copy(R.at), M = R.M[m];
    const T = (x, y, d) => new THREE.Vector3(x, y, d).applyMatrix4(a).toArray();
    let run = 0;
    for (let i = 0; i + 1 < p.length; i++) {
        const [q, r] = [p[i], p[i + 1]], l = Math.hypot(r[0] - q[0], r[1] - q[1]);
        M.quad(T(...q, 0), T(...q, z), T(...r, z), T(...r, 0), [0, run / 2.5], [Math.abs(z) / 2.5, run / 2.5], [Math.abs(z) / 2.5, (run + l) / 2.5], [0, (run + l) / 2.5], col);
        run += l;
    }
}

// ---------------------------------------------------------------- main altar
function presbytery(R, PF) {
    const A = [END, NEAR], B = [48.6, -7.9], C = [48.6, -15.3], D = [END, FAR];
    R.frame().vault('stone', [A, B, C, D], SPRING, [45.6, TOP, CZ], [5.2, 6.4, 5.2, TOP - SPRING], sooty, rib);
    for (const [P, Q, r] of [[A, B, 5.2], [B, C, 6.4], [C, D, 5.2]]) {
        const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]), m = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2], slant = P !== B;
        const turn = Math.atan2(-(Q[1] - P[1]), Q[0] - P[0]) + Math.PI;
        R.frame(m[0], 0, m[1], turn);
        const holes = slant ? [arched(0, 1.0, 11.9, 15.0, 1.7)] : [];
        R.plate('stone', [[-l / 2, PF], [l / 2, PF], ...arched(0, l / 2, SPRING, SPRING, r, 12).reverse().slice(1, -1)], 0, ashlar, { holes });
        R.box('stone', 0, SPRING - 0.5, 0.1, l, 0.5, 0.22, pale); R.box('stone', 0, SPRING - 0.16, 0.16, l, 0.16, 0.36, pale);
        if (!slant) continue;
        // stained glass of two lights with tracery
        R.pic(P === A ? 'glass0' : 'glass1', 0, 11.9, -0.3, 2, 4.8, white, { m: 'glow', outline: arched(0, 1.0, 0, 3.1, 1.7) });
        reveal(R, holes[0], -0.3, pale);
        R.box('stone', 0, 11.9, -0.24, 0.11, 3.1, 0.12, pale);
        for (const x of [-0.5, 0.5]) R.add('stone', new THREE.TorusGeometry(0.46, 0.05, 5, 12, Math.PI).scale(1, 1.4, 1).translate(x, 14.85, -0.24), pale);
        R.add('stone', new THREE.TorusGeometry(0.3, 0.05, 5, 14).translate(0, 15.75, -0.24), pale);
        // large dark painting over the doorway to the sacristy
        R.framed(P === A ? 'p4' : 'p5', 0, 6.6, 0, 2.5, 3.9, BLACK, 0.18);
        // Renaissance doorway: fluted half columns, lintel with a garland, two angel heads
        R.box('stone', 0, PF + 3.1, 0.12, 2.9, 0.32, 0.36, pale); R.box('stone', 0, PF + 3.42, 0.1, 2.7, 0.5, 0.26, rib); R.box('stone', 0, PF + 3.92, 0.16, 3.1, 0.18, 0.46, pale);
        for (const s of [-1, 1]) {
            R.box('stone', s * 1.22, PF, 0.12, 0.5, 0.6, 0.36, pale);
            R.column(s * 1.22, PF + 0.6, 0.2, 0.17, 2.5, pale, pale);
            for (let i = 0; i < 5; i++) R.box('stone', s * 1.22 + (i - 2) * 0.065, PF + 0.95, 0.37 - Math.abs(i - 2) * 0.02, 0.022, 1.7, 0.02, rib);
            R.ball(s * 0.62, PF + 4.35, 0.2, 0.2, pale); for (const q of [-1, 1]) R.ball(s * 0.62 + q * 0.26, PF + 4.3, 0.17, 0.17, pale, 1.2, 0.6, 0.4);
            R.box('stone', s * 0.88, PF, 0.08, 0.2, 3.1, 0.2, pale);
        }
        for (let i = 0; i < 9; i++) R.ball((i - 4) * 0.24, PF + 3.66 - Math.sin(i / 8 * Math.PI * 2) ** 2 * 0.07, 0.25, 0.07, pale);
        R.pic('panels', 0, PF, 0.03, 1.56, 3.08);
    }

    // The altarpiece: marbled foot, gilded wood, St Peter in the middle niche between two tall paintings
    R.frame(48.55, PF, CZ, -Math.PI / 2);
    R.retable({
        base: 2.3, h: 5.0, d: 0.5, r: 0.21, wrap: 0.33, plinth: 'redmarble',
        lanes: [{ w: 1.95, picture: 'p1', foot: 0.5, h: 4.1 }, { w: 2.3, niche: rgb('#7a4a2a'), foot: 0.6, h: 4.1, robe: [rgb('#31558a'), rgb('#c08a3a')], pose: {} }, { w: 1.95, picture: 'p3', foot: 0.5, h: 4.1 }],
        attic: { w: 2.5, h: 2.5, picture: 'p7' }, crown: 'triangle', statue: { max: 2.3 },
    });
    R.framed('p2', 0, 11.35, 0.35, 0.7, 0.8, GOLD, 0.08);
    for (const s of [-1, 1]) {                                 // statues on brackets beside it
        R.box('stone', s * 3.35, 2.4, 0.4, 0.55, 0.3, 0.6, pale);
        R.saint(s * 3.35, 2.7, 0.4, 1.6, s > 0 ? rgb('#6a4b33') : rgb('#e4dccb'), s > 0 ? rgb('#8c3a28') : rgb('#4a6286'));
    }
    R.box('plain', 0, 0, 1.0, 1.6, 1.0, 0.5, rgb('#8d4a38'));
    R.box('plain', 0, 1.0, 1.0, 0.75, 0.85, 0.5, GOLD); R.pic('gold', 0, 1.02, 1.26, 0.6, 0.76); R.ball(0, 1.95, 1.0, 0.22, GOLD);
    for (const x of [-2.3, -1.5, 1.5, 2.3]) R.candle(x, 0, 1.4, 1.9);

    // table with the white cloth on a carpeted step, chairs, and the font at the side
    R.frame(43.4, PF, CZ, -Math.PI / 2);
    R.box('plain', 0, 0, 0, 4.2, 0.12, 2.6, rgb('#8e2f27'));
    R.box('stone', 0, 0.12, 0, 2.3, 0.9, 0.8, pale); R.box('plain', 0, 1.02, 0, 2.7, 0.05, 1.0, CLOTH); R.box('plain', 0, 0.36, 0.5, 2.72, 0.68, 0.02, CLOTH);
    for (const s of [-1, 1]) R.candle(s * 1.1, 1.07, 0, 0.5);
    R.cross(0.5, 1.07, 0, 0.45);
    for (const x of [-0.9, 0, 0.9]) {
        const k = x ? 1 : 1.25;
        for (const q of [-1, 1]) for (const d of [-1, 1]) R.box('plain', x + q * 0.24 * k, 0, -2.6 + d * 0.22, 0.05, 0.45, 0.05, WOOD);
        R.box('plain', x, 0.42, -2.6, 0.55 * k, 0.09, 0.5, rgb('#9c2f2a')); R.box('plain', x, 0.5, -2.83, 0.55 * k, 0.72 * k, 0.06, rgb('#9c2f2a')); R.box('plain', x, 0.5 + 0.72 * k, -2.83, 0.6 * k, 0.07, 0.08, WOOD);
    }
    R.frame(41.6, PF, FAR + 2.1);
    R.rod('stone', 0, 0, 0, 0.45, 0.36, 0.16, pale, 8); R.rod('stone', 0, 0.16, 0, 0.17, 0.15, 0.5, pale, 8); R.rod('stone', 0, 0.62, 0, 0.2, 0.52, 0.35, pale, 12); R.rod('stone', 0, 0.97, 0, 0.55, 0.53, 0.09, pale, 12);
    // reading desk on the other side
    R.frame(41.2, PF, NEAR - 2.4, -Math.PI / 2);
    R.box('plain', 0, 0, 0, 0.12, 1.1, 0.12, GOLD); R.box('plain', 0, 1.1, 0, 0.55, 0.05, 0.42, WOOD); R.box('plain', 0, 0, 0, 0.5, 0.06, 0.5, GOLD);
    R.frame();
}

// ---------------------------------------------------------------- entrance and raised choir
function choir(R) {
    const x1 = X0 + BAY + 0.35, y = 6.9;
    R.frame(W0, 0, CZ, Math.PI / 2);
    const door = arched(0, 1.25, FL, 4.35, 0.2, 5);
    const ring = Array.from({ length: 32 }, (_, i) => new THREE.Vector2(Math.cos(i / 16 * Math.PI) * 1.5, 15.35 + Math.sin(i / 16 * Math.PI) * 1.5));
    R.plate('stone', [[-HALF, FL], [HALF, FL], ...arched(0, HALF, SPRING, SPRING, TOP - SPRING, 12).reverse().slice(1, -1)], 0, ashlar, { holes: [door, ring] });
    R.pic('rose', 0, 13.85, -0.2, 3, 3, white, { m: 'glow', outline: ring.map(p => new THREE.Vector2(p.x, p.y - 13.85)) });
    reveal(R, ring.concat(ring[0]), -0.2, pale);
    R.add('stone', new THREE.TorusGeometry(1.66, 0.16, 6, 36).translate(0, 15.35, 0.02), pale);
    // passage of the door: sides and ceiling; the leaves belong to the front
    for (const s of [-1, 1]) R.box('stone', s * 1.35, FL, -0.8, 0.2, 4.2, 1.6, pale);
    R.box('stone', 0, 4.5, -0.8, 2.9, 0.2, 1.6, pale); R.box('stone', 0, FL - 0.12, -0.8, 2.6, 0.12, 1.66, pale);
    R.box('stone', 0, 0.02, -1.75, 2.5, 0.17, 0.35, pale);
    R.box('stone', 0, 4.55, 0.06, 3.1, 0.3, 0.2, pale); for (const s of [-1, 1]) R.box('stone', s * 1.4, FL, 0.06, 0.3, 4.25, 0.2, pale);
    // two small doors beside it: to the font on the left, to the spiral stairs on the right
    for (const s of [-1, 1]) { R.pic('panels', s * 4.6, FL, 0.03, 1.0, 2.3); R.box('stone', s * 4.6, FL + 2.3, 0.05, 1.4, 0.2, 0.16, pale); for (const q of [-1, 1]) R.box('stone', s * 4.6 + q * 0.6, FL, 0.05, 0.2, 2.3, 0.16, pale); }
    R.framed('w0', -4.6, 3.3, 0, 1.4, 1.0, BLACK, 0.09); R.cross(4.6, 3.2, 0.06, 1.3);
    // blind arch beside the rose
    R.plate('stone', arched(4.1, 0.95, 8.2, 11, 1.2), 0.012, rgb('#c09a7a'));

    // the choir: a very flat vault on a flat ribbed arch, floor, balustrade
    R.frame();
    const soffit = z => 4.75 + rise(HALF, 1.55, 1 - Math.abs(z - CZ) / HALF);
    R.patch('stone', (u, v) => { const z = FAR + v * 2 * HALF; return [W0 + u * (x1 - W0), soffit(z), z]; }, 4, 18, sooty, [4, 1, CZ]);
    for (const x of [W0 + 0.3, 3.9, x1 - 0.2]) R.arch('stone', [x, NEAR], [x, FAR], 4.75, 1.55, [[-0.25, -0.05], [-0.25, 0.1], [-0.12, 0.24], [0.12, 0.24], [0.25, 0.1], [0.25, -0.05]], rib, [x, 2, CZ], 10);
    R.frame(x1, 0, CZ, Math.PI / 2);
    R.plate('stone', [[-HALF, y], ...arched(0, HALF, 4.75, 4.75, 1.55, 12).slice(1, -1), [HALF, y]].reverse(), 0, ashlar);
    R.box('stone', 0, y - 0.05, 0.1, 2 * HALF, 0.22, 0.4, pale);
    const n = 30;
    for (let i = 0; i <= n; i++) {
        const X = -HALF + 0.2 + i * (2 * HALF - 0.4) / n;
        if (i % 6 === 0) R.box('stone', X, y + 0.17, 0.06, 0.3, 0.85, 0.3, pale);
        else { R.rod('stone', X, y + 0.17, 0.06, 0.06, 0.09, 0.4, pale, 8); R.rod('stone', X, y + 0.57, 0.06, 0.09, 0.05, 0.45, pale, 8); }
    }
    R.box('stone', 0, y + 1.0, 0.06, 2 * HALF, 0.14, 0.36, pale);
    R.frame().box('stone', (W0 + x1) / 2, y, CZ, x1 - W0, 0.12, 2 * HALF, pale);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) R.box('plain', 2.6 + i * 0.7, y + 0.1, CZ + s * 6.3, 0.6, 1.1, 0.5, WOOD);          // stalls
    R.box('plain', 1.35, y + 0.1, CZ, 0.4, 1.3, 4, WOOD);
}

// ---------------------------------------------------------------- side door with the organ above it
function doorway(R) {
    const x = mid(3), w = 1.75, spring = 3.35;
    R.frame(x, 0, NEAR, Math.PI);
    const back = -(DEEP) + 0.02, o = arched(0, w, FL, spring, w), pts = o.map(p => [p.x, p.y]);
    R.frame();
    R.patch('stone', (u, v) => { const t = v * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(t)), f = t - i; return [x - (pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f), pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, NEAR + u * -back]; }, 3, pts.length - 1, ashlar, [x, 2.4, NEAR + 1.7]);
    // wall round the two door openings
    R.frame(x, 0, NEAR - back, Math.PI);
    const holes = [-0.925, 0.925].map(q => [[q - 0.72, FL + 0.001], [q + 0.72, FL + 0.001], [q + 0.72, 3.4], [q - 0.72, 3.4]]);
    R.plate('stone', o, 0, pale, { holes });
    R.box('stone', 0, FL - 0.1, 1.75, 2 * w, 0.1, 3.7, pale);
    R.box('stone', 0, 0.12, -0.35, 3.3, 0.12, 0.3, pale);
    // holy-water stoups on both sides
    for (const s of [-1, 1]) { R.frame(x + s * 2.25, 0, NEAR - 0.15, Math.PI); R.rod('stone', 0, 1.35, 0.2, 0.06, 0.26, 0.28, pale, 8); R.plate('stone', [[-0.24, 1.6], [0.24, 1.6], [0.24, 2.3], [0, 2.9], [-0.24, 2.3]], 0.16, pale, { d: 0.05 }); }

    // organ of 1608: a gallery of green and gilded panels, a tall case with three towers, trumpets that stand out
    R.frame(x, 0, NEAR, Math.PI);
    const green = rgb('#3d5b46'), case_ = rgb('#7b3226'), y = 5.75;
    R.box('plain', 0, y - 0.35, 0.75, 5.0, 0.35, 1.7, rgb('#4d3324'));
    for (let i = 0; i < 6; i++) R.box('plain', -2.2 + i * 0.88, y - 0.75, 0.55, 0.16, 0.42, 1.3, GOLD);
    for (let i = 0; i < 7; i++) { R.pic(i % 2 ? 'goldblue' : 'gold', -2.14 + i * 0.714, y + 0.1, 1.61, 0.56, 0.72); }
    R.box('plain', 0, y, 1.55, 5.0, 0.92, 0.1, green); for (const s of [-1, 1]) R.box('plain', s * 2.45, y, 0.8, 0.1, 0.92, 1.5, green);
    R.box('plain', 0, y + 0.92, 1.55, 5.1, 0.08, 0.2, GOLD);
    // the small chair organ in the middle of the gallery
    R.box('plain', 0, y - 0.1, 1.8, 1.7, 1.75, 0.5, case_); R.pic('pipes', 0, y + 0.25, 2.06, 1.45, 1.2); R.pic('gold', 0, y + 1.4, 2.07, 1.6, 0.26, white, { part: [0, 0.4, 1, 0.6] }); R.box('plain', 0, y + 1.65, 1.8, 1.9, 0.1, 0.6, GOLD);
    // the great case
    R.box('plain', 0, y, 0.45, 3.9, 1.9, 0.75, case_);
    for (let i = 0; i < 4; i++) R.pic('goldred', -1.45 + i * 0.97, y + 0.95, 0.835, 0.8, 0.85);
    R.box('plain', 0, y + 1.9, 0.5, 4.3, 0.14, 0.95, GOLD);
    R.box('plain', 0, y + 2.04, 0.4, 4.2, 3.3, 0.6, case_);
    for (const [q, w2, h] of [[-1.6, 0.85, 3.2], [0, 1.0, 3.5], [1.6, 0.85, 3.2]]) {
        R.box('plain', q, y + 2.04, 0.6, w2, h, 0.5, case_); R.pic('pipes', q, y + 2.1, 0.86, w2 * 0.88, h - 0.7, white, { part: [0.2, 0, 0.8, 1] });
        R.pic('gold', q, y + 2.04 + h - 0.62, 0.87, w2 * 0.9, 0.55, white, { part: [0, 0.2, 1, 0.6] });
        R.box('plain', q, y + 2.04 + h, 0.6, w2 + 0.2, 0.12, 0.7, GOLD);
        for (const s of [-1, 1]) R.box('plain', q + s * (w2 / 2 + 0.02), y + 2.04, 0.84, 0.07, h, 0.08, GOLD);
    }
    for (const s of [-1, 1]) { R.pic('pipes', s * 0.84, y + 2.1, 0.71, 0.62, 2.3); R.pic('goldred', s * 0.84, y + 4.42, 0.71, 0.62, 0.85); }
    R.pic('gold', 0, y + 5.65, 0.5, 1.9, 1.0); R.box('plain', 0, y + 5.6, 0.4, 1.9, 1.05, 0.18, OLD);
    R.plate('plain', arched(0, 0.95, y + 6.65, y + 6.68, 0.5), 0.35, GOLD, { d: 0.2 });
    for (const [q, h, r] of [[-1.6, 5.4, 1], [1.6, 5.4, -1], [0, 7.2, 1]]) { R.saint(q, y + h, 0.5, 0.95, GOLD, rgb('#a8433a'), { halo: false, gold: 0.4 }); R.add('plain', new THREE.CylinderGeometry(0.06, 0.015, 0.6, 7).rotateZ(r * 1.3).translate(q - r * 0.35, y + h + 0.95, 0.65), GOLD); }
    for (let i = 0; i < 19; i++) { const q = (i - 9) * 0.2, l = 0.75 + Math.abs(i - 9) * 0.035; R.add('plain', new THREE.CylinderGeometry(0.055, 0.018, l, 7).rotateX(Math.PI / 2 - 0.12).translate(q, y + 2.0, 0.95 + l / 2), rgb('#b9a05f')); }
    R.frame();
}

// ---------------------------------------------------------------- the chapels
function* chapels(R) {
    const c = h => rgb(h), saintly = (a, b) => [c(a), c(b)];
    // from the west door to the altar; null where the side door and the Roser are
    const south = [
        { name: 'Sants Metges', wall: '#e8dcc6', dado: 'bluetile', piece: { base: 1.2, h: 2.3, d: 0.2, r: 0.08, main: GOLD, field: 'gold', lanes: [{ w: 1.1, picture: 'p0' }, { w: 1.2, picture: 'w0' }, { w: 1.1, picture: 'p1' }], altar: { w: 2.6, front: 'altarcloth' }, crown: 0 } },
        { name: 'Santa Bàrbara', wall: '#dcc9ae', piece: { base: 1.5, h: 3.1, r: 0.12, main: PINE, field: 'orange', col: PINE, cap: rgb('#c98a4c'), lanes: [{ w: 0.85 }, { w: 1.7, niche: c('#8c2c22'), robe: [GOLD, rgb('#b8863a')], pose: { gold: 0.5 } }, { w: 0.85 }], attic: { w: 1.5, h: 1.5, niche: c('#6b3a20') }, crown: 'triangle', altar: { w: 2.8 } } },
        { name: 'Sant Antoni', wall: '#d9d2c2', bands: '#7d93a4', piece: { base: 1.5, h: 3.2, r: 0.14, main: GOLD, field: 'orange', col: BLACK, cap: GOLD, wrap: 0.3, lanes: [{ w: 0.95, picture: 'p6' }, { w: 1.7, niche: c('#6c4326'), robe: saintly('#2b2320', '#3a2c26') }, { w: 0.95, picture: 'p3' }], attic: { w: 1.7, h: 1.5, picture: 'p5' }, crown: 'arc', altar: { w: 2.8, front: 'altarcloth' } }, blue: true },
        null,
        { name: 'Mare de Déu dels Dolors', wall: '#cdb59a', gothic: { base: 1.3, h: 3.6, main: GOLD, second: c('#7a3c2e'), lanes: [{ w: 1.05, k: 0.8, robe: saintly('#7a2f2a', '#c79a45') }, { w: 1.6, k: 1.05, back: c('#2f4668'), robe: saintly('#1d1b22', '#2a2430') }, { w: 1.05, k: 0.8, robe: saintly('#3d5a42', '#b8863a') }], altar: { w: 2.8 } } },
        { name: 'Santa Praxedis', wall: '#e2d2b8', bands: '#a65a48', piece: { base: 1.4, h: 3.3, r: 0.13, main: GOLD, field: 'gold', lanes: [{ w: 0.95, niche: c('#5a3a20'), robe: saintly('#8a6a3c', '#5a4632') }, { w: 1.7, niche: c('#7a2620'), robe: saintly('#d9cdb4', '#a8433a') }, { w: 0.95, niche: c('#5a3a20'), robe: saintly('#5a4632', '#8a6a3c') }], attic: { w: 1.9, h: 1.5, picture: 'p2' }, crown: 'shell', altar: { w: 2.8 } } },
        { name: 'Sant Sebastià', wall: '#d3b896', piece: { base: 1.3, h: 3.6, d: 0.25, r: 0.1, main: GOLD, field: 'goldblue', lanes: [{ w: 1.15, picture: 'p1' }, { w: 1.4, niche: c('#3a5470'), robe: [rgb('#dcb08c'), rgb('#c8a888')] }, { w: 1.15, picture: 'p7' }], attic: { w: 1.9, h: 1.35, picture: 'w1', sides: false }, crown: 'triangle', altar: { w: 2.8 } } },
    ];
    const north = [
        { name: 'Sant Crist', wall: '#a89078', grille: true, crucifix: true },
        { name: 'Sant Josep', wall: '#ddcdb2', piece: { base: 1.5, h: 3.2, r: 0.14, main: GOLD, field: 'gold', plinth: 'darkmarble', wrap: 0.3, lanes: [{ w: 0.95, niche: c('#5c3a22'), robe: saintly('#5a4030', '#2f2a28') }, { w: 1.7, niche: c('#7a4a2a'), robe: saintly('#5c4a72', '#b07a35') }, { w: 0.95, niche: c('#5c3a22'), robe: saintly('#d8ccb2', '#6a4b33') }], attic: { w: 1.6, h: 1.5, picture: 'p5' }, crown: 'arc', altar: { w: 2.8 } } },
        { name: 'Ànimes', wall: '#cfd6d8', bands: '#6d8596', piece: { base: 1.5, h: 3.2, r: 0.14, twist: 4, main: OLD, field: 'bluemarble', col: c('#6b3a22'), cap: GOLD, lanes: [{ w: 0.9, field: 'bluemarble' }, { w: 1.8, field: 'darkmarble' }, { w: 0.9, field: 'bluemarble' }], attic: { w: 1.7, h: 1.4, picture: 'w0' }, crown: 'arc', altar: { w: 2.8 } }, christ: true },
        null,
        { name: 'Puríssima', wall: '#d2bfa2', gothic: { base: 1.3, h: 3.7, main: c('#6d4527'), second: GOLD, lanes: [{ w: 1.0, k: 0.78, back: c('#8a6a3c'), robe: saintly('#5a4632', '#b8863a') }, { w: 1.7, k: 1.05, back: c('#c79a45'), robe: saintly('#eee6d6', '#4a78a8') }, { w: 1.0, k: 0.78, back: c('#8a6a3c'), robe: saintly('#d8ccb2', '#8c3a28') }], altar: { w: 2.8 } } },
        { name: 'Santa Anna', wall: '#c8ad8c', triple: true },
        { name: 'Cor de Jesús', wall: '#d8c4a4', piece: { base: 1.4, h: 3.2, r: 0.13, main: GOLD, field: 'gold', lanes: [{ w: 0.9 }, { w: 1.8, niche: c('#d8c79c'), robe: saintly('#efe6d4', '#a8332c') }, { w: 0.9 }], attic: { w: 1.5, h: 1.2, picture: 'p2' }, crown: 'shell', altar: { w: 2.8 } } },
    ];
    for (const [n, list] of [south, north].entries()) for (const [i, q] of list.entries()) {
        if (!q) continue;
        yield;
        const s = n ? -1 : 1, x = mid(i), z = CZ + s * HALF, w = 2.4, low = i === 0, spring = low ? 3.3 : 5.7, r = low ? 1.9 : 3.1, y = FL + STEP, wall = c(q.wall);
        R.frame(x, 0, z + s * DEEP, s > 0 ? Math.PI : 0);
        const o = arched(0, w, y, spring, r, 8), pts = o.map(p => [p.x, p.y]), sgn = s > 0 ? -1 : 1;
        R.plate(q.bands ? 'plaster' : 'stone', o, 0, wall);
        R.box('marble', 0, FL, DEEP / 2 + 0.1, 2 * w, STEP, DEEP - 0.1, white, 0, 2);
        const hold = R.at.clone();
        R.frame().patch(q.bands ? 'plaster' : 'stone', (u, v) => { const t = v * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(t)), f = t - k; return [x + sgn * (pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f), pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f, z + s * DEEP * u]; }, 3, pts.length - 1, wall, [x, 3, z + s * 1.7]);
        R.at = hold;
        if (q.bands) for (const [d, wide] of [[0.9, 0.3], [2.6, 0.2]]) {          // painted bands round the vault
            const M = [];
            for (let k = 0; k < pts.length; k++) M.push([pts[k][0] * 0.996, pts[k][1] * 0.998]);
            for (let k = 0; k + 1 < M.length; k++) { const T = (p, e) => new THREE.Vector3(p[0], p[1], d + e).applyMatrix4(hold).toArray(); R.M.plain.quad(T(M[k + 1], 0), T(M[k], 0), T(M[k], wide), T(M[k + 1], wide), [0, 0], [0, 0], [0, 0], [0, 0], c(q.bands)); R.M.plain.quad(T(M[k], 0), T(M[k + 1], 0), T(M[k + 1], wide), T(M[k], wide), [0, 0], [0, 0], [0, 0], [0, 0], c(q.bands)); }
        }
        // pictures and tiles on the side walls
        for (const e of [-1, 1]) {
            R.at = hold.clone().multiply(new THREE.Matrix4().makeRotationY(-e * Math.PI / 2).setPosition(e * (w - 0.01), 0, DEEP * 0.55));
            if (q.dado || i % 3 === 2) for (let k = 0; k < 3; k++) R.pic(q.dado || 'bluetile', (k - 1) * 0.95, y, 0.01, 0.95, 0.95);
            else R.box('stone', 0, y, 0.02, DEEP - 0.6, 0.9, 0.05, dado);
            if (!low) R.framed(['p0', 'p1', 'p3', 'p4', 'p6', 'p7'][(i * 2 + n + (e + 1) / 2) % 6], 0, 2.6, 0, 1.0, 1.7, i % 2 ? GOLD : BLACK, 0.1);
        }
        R.at = hold.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, 0));
        if (q.piece) R.retable(q.piece);
        if (q.gothic) R.gothic(q.gothic);
        if (q.christ) R.cross(0, 1.75, 0.4, 2.7);
        if (q.crucifix) {
            R.box('stone', 0, 0, 0.45, 3.2, 1.0, 0.9, dado); R.box('plain', 0, 1.0, 0.45, 3.3, 0.05, 0.95, CLOTH);
            R.plate('plain', arched(0, 1.5, 1.1, 2.6, 1.3), 0.02, c('#5a1f1c')); R.cross(0, 1.2, 0.2, 2.9); for (const e of [-1.2, 1.2]) R.candle(e, 1.05, 0.6, 0.7);
        }
        if (q.triple) {                                        // dark wood, three round arches with a relief in the middle one
            const dark = c('#4a2c1b');
            R.altar(0.35, 2.8, null, {}); R.box('plain', 0, 0, 0.2, 4.0, 1.4, 0.4, dark); R.box('plain', 0, 1.4, 0.15, 4.1, 3.9, 0.3, dark);
            for (const [e, a, h, p] of [[-1.35, 0.52, 2.0, 'p6'], [0, 0.68, 2.3, 'p5'], [1.35, 0.52, 2.0, 'p1']]) {
                const oo = arched(e, a, 1.7, 1.7 + h - a, a, 8);
                R.pic(p, e, 1.7, 0.32, a * 2, h, white, { outline: oo.map(v => new THREE.Vector2(v.x - e, v.y - 1.7)) });
                R.plate('plain', arched(e, a + 0.12, 1.6, 1.7 + h - a, a + 0.12, 8), 0.31, c('#7a4d2e'), { holes: [oo.reverse()], d: 0.08 });
            }
            for (const e of [-2, -0.72, 0.72, 2]) R.column(e, 1.45, 0.42, 0.08, 3.0, c('#6a3f25'), OLD);
            R.box('plain', 0, 4.5, 0.3, 4.4, 0.14, 0.6, dark); R.box('plain', 0, 5.2, 0.3, 4.5, 0.12, 0.65, c('#7a4d2e')); R.pic('carve', 0, 4.66, 0.33, 4.0, 0.52, white, { part: [0, 0.4, 1, 0.55] });
            for (const e of [-1.35, 0, 1.35]) R.plate('plain', arched(e, 0.6, 5.32, 5.33, 0.45, 6), 0.2, c('#7a4d2e'), { d: 0.15 });
        }
        if (q.grille) {                                        // iron bars across the arch
            R.at = hold.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, DEEP - 0.15));
            for (let k = -11; k <= 11; k++) if (Math.abs(k) > 3) R.rod('plain', k * 0.2, y, 0, 0.012, 0.012, 2.3, BLACK, 5);
            for (const e of [-1, 1]) for (const h of [y + 0.1, y + 1.2, y + 2.25]) R.box('plain', e * 1.52, h, 0, 1.6, 0.04, 0.03, BLACK);
        }
        R.lamp(x, low ? 3.6 : 5.2, z + s * 0.4, [1, 0.82, 0.58], 3, 0.8);
    }
    // carved confessional by the north wall
    R.frame(X0 + BAY * 2, 0, FAR + 0.62);
    R.box('plain', 0, FL, 0.45, 1.0, 2.3, 0.85, rgb('#5a2a1c')); R.pic('carve', 0, FL + 0.05, 0.885, 0.9, 2.1); R.box('plain', 0, FL + 2.3, 0.45, 1.15, 0.12, 0.95, rgb('#5a2a1c')); R.plate('plain', arched(0, 0.5, FL + 2.42, FL + 2.43, 0.35, 6), 0.4, rgb('#6b3524'), { d: 0.1 });
    R.frame();
}

// ---------------------------------------------------------------- Roser chapel, a small domed church of 1687 to 1689
function roser(R) {
    const x = mid(3), w = 2.45, z0 = FAR, z1 = -22.4, z2 = -30.3, cx = 22.55, hw = 3.65, cz = (z1 + z2) / 2, y = FL + STEP, lime = rgb('#eee3cf'), warm = rgb('#cdb48c');
    const o = arched(0, w, y, 5.6, 3.2, 8).map(p => [p.x, p.y]);
    R.frame().patch('plaster', (u, v) => { const t = v * (o.length - 1), k = Math.min(o.length - 2, Math.floor(t)), f = t - k; return [x + o[k][0] + (o[k + 1][0] - o[k][0]) * f, o[k][1] + (o[k + 1][1] - o[k][1]) * f, z0 + (z1 - z0) * u]; }, 4, o.length - 1, lime, [x, 3, -20]);
    R.box('marble', x, FL, (z0 + z1) / 2, 2 * w, STEP, z0 - z1, white, 0, 2); R.box('marble', cx, FL, cz, 2 * hw, STEP, z1 - z2, white, 0, 2);
    R.box('marble', cx, y, -29.15, 2 * hw, STEP, 2.3, [1.15, 1.1, 1], 0, 2);
    const sp = 5.0, hh = (z1 - z2) / 2, top = 8.95;
    // four walls with a round arch each, pendentives, a low drum with windows, the ribbed dome
    for (const [fx, fz, turn, l] of [[cx, z2, 0, hw], [cx, z1, Math.PI, hw], [cx - hw, cz, Math.PI / 2, hh], [cx + hw, cz, -Math.PI / 2, hh]]) {
        R.frame(fx, 0, fz, turn);
        const holes = turn === Math.PI ? [arched(cx - x, w, y + 0.001, 5.6, 3.0)] : [];
        R.plate('plaster', [[-l, y], [l, y], [l, top], [-l, top]], 0, lime, { holes });
        const a = l - 0.35;
        R.plate('stone', arched(0, a, sp - 0.2, sp, a * 0.98, 12), 0.01, warm, { holes: [arched(0, a - 0.35, sp - 0.19, sp, a * 0.98 - 0.35, 12).reverse()], d: 0.12 });
        R.box('stone', 0, sp - 0.4, 0.1, 2 * l, 0.3, 0.3, warm);
        for (const s of [-1, 1]) R.column(s * (l - 0.25), y, 0.25, 0.16, sp - y - 0.4, warm, warm, { twist: 4 });
    }
    R.frame();
    const rad = 3.4, V3 = (r, a, h) => [cx + Math.cos(a) * r, h, cz + Math.sin(a) * r];
    for (let q = 0; q < 4; q++) R.patch('plaster', (u, v) => {   // the corners lean in to the ring
        const a = (q + u) * Math.PI / 2, e = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), b = hw / e, t = v, r = b + (rad - b) * t;
        const p = V3(r, a, sp + 0.9 + (top - sp - 0.9) * t ** 0.55); p[2] = cz + (p[2] - cz) * Math.min(1, (hh + (rad - hh) * t) / Math.max(hh, 0.01) * hh / hw + (1 - hh / hw)); return p;
    }, 12, 5, warm, [cx, 4, cz]);
    R.patch('stone', (u, v) => V3(rad + 0.02 - 0.22 * Math.sin(v * Math.PI), u * Math.PI * 2, top - 0.1 + v * 0.3), 32, 3, warm, [cx, top, cz]);
    R.patch('plaster', (u, v) => V3(rad, u * Math.PI * 2, top + 0.2 + v * 1.4), 32, 2, lime, [cx, top, cz]);
    R.patch('plaster', (u, v) => V3(rad * Math.cos(v * Math.PI / 2 * 0.98), u * Math.PI * 2, top + 1.6 + Math.sin(v * Math.PI / 2 * 0.98) * 2.9), 32, 9, lime, [cx, top, cz]);
    for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + Math.PI / 8;
        R.sweep('stone', Array.from({ length: 11 }, (_, j) => { const t = j / 10 * Math.PI / 2 * 0.97; return V3(rad * Math.cos(t), a, top + 1.6 + Math.sin(t) * 2.9); }), [[-0.12, 0], [-0.09, 0.12], [0.09, 0.12], [0.12, 0]], [cx, top, cz], warm);
        const b = i * Math.PI / 4, p = V3(rad - 0.03, b, 0);
        R.frame(p[0], 0, p[2], -b - Math.PI / 2);
        R.plate('glowplain', arched(0, 0.42, top + 0.45, top + 0.95, 0.42, 6), 0, [0.86, 0.92, 1]);
        R.frame();
    }
    R.rod('stone', cx, top + 4.35, cz, 0.35, 0.3, 0.2, warm);
    // main altar with its columns of blue marbling, two altars on each side
    R.frame(cx, y + STEP, z2 + 0.03);
    R.retable({ base: 1.5, h: 3.1, d: 0.45, r: 0.16, twist: 4, main: GOLD, field: 'bluemarble', plinth: 'bluemarble', col: rgb('#8fb0c4'), lanes: [{ w: 1.15, niche: rgb('#d9c9a4'), robe: [rgb('#efe8d8'), rgb('#25262b')] }, { w: 2.0, niche: rgb('#c08a3a'), robe: [rgb('#b8433a'), rgb('#3a6296')] }, { w: 1.15, niche: rgb('#d9c9a4'), robe: [rgb('#efe8d8'), rgb('#25262b')] }], attic: { w: 2.0, h: 1.5, picture: 'p5' }, crown: 'shell', altar: { w: 3.0, candles: 6 } });
    const side = (s, z, piece) => { R.frame(cx + s * (hw - 0.02), y, z, -s * Math.PI / 2); R.retable({ base: 1.3, h: 2.2, d: 0.25, r: 0.09, main: GOLD, attic: { w: 1.1, h: 0.95, picture: 'p2' }, crown: 'arc', altar: { w: 1.8, d: 0.55, candles: 2 }, ...piece }); };
    side(1, cz + 1.75, { field: 'goldred', lanes: [{ w: 1.9, niche: rgb('#6b3a20'), robe: [rgb('#c8a24a'), rgb('#a8433a')] }] });
    side(1, cz - 1.45, { field: 'gold', lanes: [{ w: 1.9, niche: rgb('#3a5470'), robe: [rgb('#efe8d8'), rgb('#2a2a2e')] }] });
    side(-1, cz + 1.75, { field: 'gold', lanes: [{ w: 1.9, niche: rgb('#7a4a2a'), robe: [rgb('#5b3a26'), rgb('#efe6d2')] }] });
    side(-1, cz - 1.45, { field: 'goldblue', lanes: [{ w: 1.9, picture: 'w0' }] });
    R.frame(cx + 2.9, 0, z2 + 0.03).pic('panels', 0, y + STEP, 0.02, 0.85, 2.2);
    R.frame();
    R.lamp(cx, top + 1.0, cz, [0.95, 0.97, 1], 5, 0.62); R.lamp(cx, 4.2, cz, [1, 0.86, 0.64], 4, 0.55); R.lamp(x, 4.8, -20, [1, 0.86, 0.64], 3, 0.5);
}
