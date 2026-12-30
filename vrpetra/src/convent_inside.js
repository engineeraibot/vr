// The inside of the convent church of Sant Bernadí: a barrel-vaulted nave with three chapels on each side, a low arch
// with the choir over the entrance, two latticed galleries that face each other, and the gilded altarpiece of Gaspar Oms
// from the 1720s with the Immaculate in a lit niche. Shapes and colours after a published photograph; no picture is
// copied. The size of the shell is surveyed; how it is divided inside is estimated from the photograph, and so is which
// saint has which chapel. Same frame as convent.js: x from the west end to the street, z to the south; y from the floor.
import * as THREE from 'three';
import { rgb } from './build.js';
import { Interior, arched, rise, ground, GOLD, OLD, WOOD, CLOTH } from './inside.js';

const CZ = 9.64, HALF = 4.6, S = CZ + HALF, N = CZ - HALF, DEEP = 4.0;       // south and north wall of the nave
const WEST = 0.75, CHANCEL = 8.6, BAY = 7.55, CHOIR = CHANCEL + 3 * BAY, EAST = 41.45, SPRING = 8.5, CROWN = 4.6;
const mid = i => CHANCEL + BAY * (i + 0.5);
const cream = rgb('#eadcc0'), vault = rgb('#d8c6a4'), pale = rgb('#e6d3b0'), rib = rgb('#d0b98f'), dark = rgb('#4a3a34'), white = [1, 1, 1], BLACK = [0.03, 0.026, 0.024];

// Takes the terrain out where the room is. Called before the ground is built.
export function openConvent(world, convent) {
    const g = ground(world, convent);
    world.cuts.push([[WEST - 0.4, CZ - HALF - DEEP - 0.2], [EAST + 0.2, CZ - HALF - DEEP - 0.2], [EAST + 0.2, CZ + HALF + DEEP + 0.2], [WEST - 0.4, CZ + HALF + DEEP + 0.2]].map(p => g.out(...p)));
}

export function* buildConventInside(world, convent, outside) {
    const R = new Interior(outside), g = ground(world, convent), floor = convent.userData.floor;

    // --- barrel vault on a strong cornice with a dark marbled frieze below it
    const cuts = [WEST, CHANCEL, mid(0) + BAY / 2, mid(1) + BAY / 2, CHOIR, EAST];
    for (let i = 0; i + 1 < cuts.length; i++) R.patch('stone', (u, v) => { const a = v * Math.PI; return [cuts[i] + (cuts[i + 1] - cuts[i]) * u, SPRING + Math.sin(a) * CROWN, CZ + Math.cos(a) * HALF]; }, 6, 18, vault, [20, SPRING, CZ], 3);
    for (const x of cuts) R.arch('stone', [x, S], [x, N], SPRING, CROWN, [[-0.42, -0.05], [-0.42, 0.14], [-0.3, 0.2], [0.3, 0.2], [0.42, 0.14], [0.42, -0.05]], pale, [x, SPRING, CZ], 12);
    yield;
    for (const s of [1, -1]) {
        const turn = s > 0 ? Math.PI : 0, z = CZ + s * HALF, L = EAST - WEST, x = (EAST + WEST) / 2;
        R.frame(x, 0, z, turn);
        for (let i = 0; i < 14; i++) R.pic('frieze', (i - 6.5) * L / 14, SPRING - 1.0, 0.08, L / 14, 0.55);
        R.box('stone', 0, SPRING - 1.12, 0.06, L, 0.12, 0.16, pale); R.box('stone', 0, SPRING - 0.45, 0.12, L, 0.16, 0.26, pale);
        R.box('stone', 0, SPRING - 0.29, 0.2, L, 0.14, 0.42, pale); R.box('stone', 0, SPRING - 0.15, 0.28, L, 0.15, 0.6, pale);

        // walls: one piece per bay, with the round arch of its chapel
        for (let i = 0; i < 3; i++) {
            R.frame(mid(i), 0, z, turn);
            const o = arched(0, 2.35, 0.001, 3.75, 2.35, 10);
            R.plate('plaster', [[-BAY / 2, 0], [BAY / 2, 0], [BAY / 2, SPRING], [-BAY / 2, SPRING]], 0, cream, { holes: [o] });
            R.plate('stone', arched(0, 2.65, 0, 3.75, 2.65, 10), 0.001, pale, { holes: [o.slice().reverse()], d: 0.1 });
            for (const q of [-1, 1]) {
                R.box('stone', q * 2.5, 3.55, 0.05, 0.42, 0.22, 0.24, pale);
                R.box('stone', q * BAY / 2, 0, 0.05, 0.84, SPRING - 1.1, 0.24, pale);
                R.pic('zigzag', q * 2.98, 0, 0.012, 0.66, 1.3, white, { part: [0, 0, 0.6, 1] });
                R.framed(q > 0 ? 'w0' : 'w1', q * 3.0, 2.4, 0.02, 0.42, 0.5, BLACK, 0.06); R.box('plain', q * 3.0, 3.02, 0.05, 0.04, 0.24, 0.04, BLACK); R.box('plain', q * 3.0, 3.13, 0.05, 0.15, 0.04, 0.04, BLACK);
            }
            chapel(R, i, s);
        }
        // chancel: dark painted pilasters with saints, a door to the sacristy
        const l = CHANCEL - WEST;
        R.frame(WEST + l / 2, 0, z, turn);
        R.plate('plaster', [[-l / 2, 0], [l / 2, 0], [l / 2, SPRING], [-l / 2, SPRING]], 0, cream);
        for (const q of [-3.1, 0.2, 3.1]) { R.box('plain', q * 1, 0, 0.09, 1.3, SPRING - 1.1, 0.18, dark); R.framed(q > 1 ? 'p1' : q < -1 ? 'p6' : 'p3', q, 3.2, 0.18, 0.86, 2.6, GOLD, 0.07); R.pic('goldred', q, 0.5, 0.185, 0.9, 1.9); }
        R.pic('panels', 1.65, 0.5, 0.02, 1.1, 2.3); R.box('stone', 1.65, 2.8, 0.06, 1.5, 0.2, 0.18, pale);
        // under and over the choir
        const c = EAST - CHOIR;
        R.frame(CHOIR + c / 2, 0, z, turn);
        R.plate('plaster', [[-c / 2, 0], [c / 2, 0], [c / 2, SPRING], [-c / 2, SPRING]], 0, cream);
        for (let i = 0; i < 8; i++) R.pic('zigzag', (i - 3.5) * c / 8, 0, 0.012, c / 8, 1.3);
        for (const q of [-2.6, 2.4]) R.framed(q * s > 0 ? 'p0' : 'p7', q, 1.75, 0.02, 1.0, 1.7, BLACK, 0.1);
        R.box('plain', 0, 0, 0.45, 1.1, 2.3, 0.85, WOOD); R.pic('lattice', 0, 1.0, 0.885, 0.5, 0.6); R.pic('carve', 0, 0.05, 0.884, 0.95, 0.85); R.box('plain', 0, 2.3, 0.45, 1.25, 0.12, 0.95, WOOD);      // confessional
    }

    // --- west wall with the altarpiece
    yield;
    R.frame(WEST, 0, CZ, Math.PI / 2);
    R.plate('plaster', [[-HALF, 0], [HALF, 0], ...arched(0, HALF + 0.15, SPRING, SPRING, CROWN + 0.15, 12).reverse().slice(1, -1)], 0, cream);
    R.frame(WEST + 0.03, 0.45, CZ, Math.PI / 2);
    const brown = rgb('#5a3f2c'), habit = rgb('#6b5038');
    yield;
    R.retable({
        base: 2.4, h: 4.4, d: 0.75, r: 0.2, twist: 5, main: GOLD, field: 'gold', plinth: 'goldred', col: rgb('#b98a3a'), cap: rgb('#dcb35c'),
        lanes: [{ w: 2.1, niche: rgb('#7a5527'), robe: [brown, habit], foot: 0.4, h: 3.7 }, { w: 2.7, niche: rgb('#f0d48a'), robe: [rgb('#f0e8da'), rgb('#3a6fae')], foot: 0.3, h: 3.9 }, { w: 2.1, niche: rgb('#7a5527'), robe: [habit, brown], foot: 0.4, h: 3.7 }],
        attic: { w: 2.9, h: 2.5, niche: rgb('#2a1c12'), robe: [brown, habit] }, crown: 0, statue: { max: 2.3 },
        altar: { w: 3.4, d: 0.9, front: 'altarcloth', candles: 6 },
    });
    R.pic('p2', 0, 9.95, 0.5, 1.3, 1.7, white, { outline: Array.from({ length: 24 }, (_, i) => new THREE.Vector2(Math.cos(i / 12 * Math.PI) * 0.6, 0.85 + Math.sin(i / 12 * Math.PI) * 0.8)) });
    R.add('plain', new THREE.TorusGeometry(0.7, 0.13, 6, 24).scale(0.95, 1.25, 1).translate(0, 10.8, 0.5), GOLD);
    for (const s of [-1, 1]) { R.saint(s * 1.25, 9.95, 0.5, 0.95, GOLD, rgb('#e8c878'), { halo: false, gold: 0.5 }); R.add('plain', new THREE.CapsuleGeometry(0.1, 0.45, 2, 6).rotateZ(s * 0.9).translate(s * 1.55, 10.7, 0.4), GOLD); }
    R.box('plain', 0, 1.0, 1.0, 1.0, 1.25, 0.5, GOLD); R.pic('gold', 0, 1.05, 1.26, 0.8, 1.1); R.ball(0, 2.35, 1.0, 0.3, rgb('#dcb35c'), 1, 0.8, 1);     // tabernacle
    R.lamp(WEST + 1.4, 5.2, CZ, [1, 0.8, 0.45], 2.2, 1.3);
    // free-standing altar, chairs, font
    yield;
    R.frame(6.2, 0.45, CZ, Math.PI / 2);
    R.box('stone', 0, 0, 0, 1.7, 0.95, 0.7, pale); R.box('plain', 0, 0.95, 0, 2.3, 0.05, 0.95, CLOTH); R.box('plain', 0, 0.4, 0.48, 2.3, 0.57, 0.02, CLOTH); for (const s of [-1, 1]) R.candle(s * 0.95, 1, 0, 0.45);
    for (const x of [-0.75, 0, 0.75]) { R.box('plain', x, 0, -1.7, 0.55, 0.48, 0.5, WOOD); R.box('plain', x, 0.48, -1.95, 0.55, 0.75, 0.07, rgb('#8c2f28')); }

    // --- floor: yellow-ochre tiles with grey bands, three steps to the chancel, the slab of the crypt
    yield;
    R.frame().box('ochre', (WEST + EAST) / 2, -0.1, CZ, EAST - WEST, 0.1, 2 * HALF, white, 0, 1.6);
    for (const z of [-1.0, 1.0]) R.box('plain', (CHANCEL + 1 + EAST) / 2, -0.095, CZ + z, EAST - CHANCEL - 1, 0.1, 0.3, rgb('#8d877c'));
    for (let i = 0; i <= 3; i++) R.box('plain', CHANCEL + BAY * i + (i ? 0 : 1.6), -0.0945, CZ, 0.3, 0.1, 2 * HALF, rgb('#8d877c'));
    for (let i = 0; i < 3; i++) R.box(i < 2 ? 'stone' : 'ochre', (WEST + CHANCEL + 0.9 - i * 0.36) / 2, 0, CZ, CHANCEL + 0.9 - i * 0.36 - WEST, 0.15 * (i + 1), 2 * HALF - 0.02 * i, i < 2 ? rgb('#9d968a') : white, 0, 1.6);
    R.box('plain', mid(1), -0.09, CZ, 1.9, 0.1, 1.0, rgb('#b9b3a6')); for (const q of [-1, 1]) R.ball(mid(1) + q * 0.75, 0.01, CZ, 0.06, BLACK, 1, 0.3, 1);

    // --- the two galleries over the first arches: a tray with a coffered underside, lattice and painted panels
    yield;
    for (const s of [1, -1]) {
        R.frame(mid(0), 0, CZ + s * HALF, s > 0 ? Math.PI : 0);
        const w = 5.0, y = 5.75, paint = s < 0;
        R.box('plain', 0, y, 0.55, w, 0.18, 1.1, WOOD); R.pic('coffer', 0, y - 0.005, 0, w, 1.1, white, { tilt: Math.PI / 2 });
        for (let i = 0; i < 6; i++) R.box('plain', (i - 2.5) * 0.95, y - 0.28, 0.4, 0.14, 0.28, 0.75, OLD);
        for (let i = 0; i < 7; i++) R.pic(paint ? (i % 2 ? 'goldblue' : 'goldred') : 'carve', (i - 3) * 0.7, y + 0.2, 1.11, 0.6, 0.72);
        R.box('plain', 0, y + 0.18, 1.07, w, 0.78, 0.05, WOOD); R.box('plain', 0, y + 0.94, 1.08, w + 0.1, 0.08, 0.14, paint ? CLOTH : WOOD);
        if (paint) for (let i = 0; i < 24; i++) R.rod('plain', (i - 11.5) * 0.205, y + 1.02, 1.08, 0.035, 0.05, 0.6, i % 3 ? CLOTH : rgb('#a8332c'), 6);
        else for (let i = 0; i < 6; i++) R.pic('lattice', (i - 2.5) * 0.82, y + 1.02, 1.1, 0.78, 0.6);
        R.box('plain', 0, y + 1.6, 1.08, w + 0.1, 0.09, 0.14, paint ? CLOTH : WOOD);
        for (const q of [-1, 1]) { R.box('plain', q * (w / 2 - 0.03), y, 0.55, 0.06, 1.65, 1.1, WOOD); R.box('plain', q * (w / 2 - 0.05), y + 1.6, 1.05, 0.1, 0.02, 0.1, WOOD); }
        R.pic('pipes', 0, y + 0.2, 0.02, 2.4, 1.4);
    }
    // pulpit with its sounding board, and the small organ on the left as one comes in
    yield;
    {
        const x = mid(0) + BAY / 2, z = S - 0.95;
        for (let i = 0; i < 8; i++) R.frame(x, 0, z, i * Math.PI / 4).pic('carve', 0, 2.3, 0.72, 0.6, 1.05);
        R.frame(x, 0, z);
        R.rod('plain', 0, 1.5, 0, 0.08, 0.76, 0.8, WOOD, 8); R.rod('plain', 0, 3.33, 0, 0.8, 0.8, 0.09, WOOD, 8); R.rod('plain', 0, 5.0, 0, 1.05, 1.05, 0.14, WOOD, 8); R.rod('plain', 0, 5.14, 0, 0.9, 0.08, 0.6, WOOD, 8); R.box('plain', 0, 3.3, 0.7, 0.9, 1.7, 0.06, WOOD);
        for (const s of [-1, 1]) { R.frame(CHANCEL + 1.5, 0, CZ + s * 3.9); R.box('plain', 0, 0, 0, 0.1, 1.05, 0.1, WOOD); R.box('plain', 0, 1.05, 0, 0.45, 0.05, 0.5, WOOD); }
        R.frame(CHANCEL + 0.55, 0.45, S - 0.02, Math.PI);
        R.box('plain', -1.0, 0, 0.4, 1.5, 1.2, 0.7, WOOD); R.box('plain', -1.0, 1.2, 0.35, 1.6, 1.7, 0.5, WOOD); R.pic('pipes', -1.0, 1.3, 0.61, 1.4, 1.35);
    }

    // --- entrance: low arch, flat vault, the choir with its rail, the round window
    yield;
    R.frame();
    const soffit = z => 3.3 + rise(HALF, 1.0, 1 - Math.abs(z - CZ) / HALF), top = 4.95;
    R.patch('stone', (u, v) => { const z = N + v * 2 * HALF; return [CHOIR + u * (EAST - CHOIR), soffit(z), z]; }, 6, 14, vault, [36, 1, CZ]);
    for (const x of [CHOIR + 0.2, CHOIR + 3.5, CHOIR + 6.8, EAST - 0.2]) R.arch('stone', [x, S], [x, N], 3.3, 1.0, [[-0.28, -0.05], [-0.28, 0.12], [0.28, 0.12], [0.28, -0.05]], pale, [x, 1, CZ], 10);
    R.box('stone', (CHOIR + EAST) / 2, top - 0.1, CZ, EAST - CHOIR, 0.1, 2 * HALF, pale);
    yield;
    R.frame(CHOIR, 0, CZ, -Math.PI / 2);
    R.plate('plaster', [[-HALF, top], ...arched(0, HALF, 3.3, 3.3, 1.0, 12).slice(1, -1), [HALF, top]].reverse(), 0, cream);
    R.box('stone', 0, top - 0.05, 0.06, 2 * HALF, 0.18, 0.3, pale); R.box('plain', 0, top + 1.0, 0.02, 2 * HALF, 0.1, 0.2, WOOD);
    for (let i = 0; i < 37; i++) R.rod('plain', (i - 18) * 0.25, top + 0.13, 0.02, 0.045, 0.03, 0.88, WOOD, 6);
    yield;
    R.frame(EAST, 0, CZ, -Math.PI / 2);
    const RY = 12.5 - 0.64, ring = Array.from({ length: 28 }, (_, i) => new THREE.Vector2(Math.cos(i / 14 * Math.PI) * 1.1, RY + Math.sin(i / 14 * Math.PI) * 1.1));
    const door = [[-1.22, 0.001], [1.22, 0.001], [1.22, 3.7], [-1.22, 3.7]];
    R.plate('plaster', [[-HALF, 0], [HALF, 0], ...arched(0, HALF + 0.15, SPRING, SPRING, CROWN + 0.15, 12).reverse().slice(1, -1)], 0, cream, { holes: [door, ring] });
    R.pic('plainrose', 0, RY - 1.1, -0.25, 2.2, 2.2, white, { m: 'glow', outline: ring.map(p => new THREE.Vector2(p.x, p.y - RY + 1.1)) });
    for (const s of [-1, 1]) R.box('stone', s * 1.32, 0, -0.12, 0.2, 3.8, 0.34, pale);
    R.box('stone', 0, 3.7, -0.12, 2.8, 0.2, 0.34, pale); R.box('stone', 0, -0.1, -0.3, 2.5, 0.1, 0.7, pale);
    R.frame();

    // --- plain brown benches
    yield;
    for (const s of [1, -1]) for (let x = CHANCEL + 3; x < CHOIR - 0.6; x += 0.95) bench(R, x, CZ + s * 2.25);
    for (const s of [1, -1]) g.rect(CHANCEL + 2.75, CHOIR - 0.5, CZ + s * 2.25 - 1.1, CZ + s * 2.25 + 1.1);

    // --- light
    const day = [0.96, 0.97, 1];
    R.lamp(EAST - 1, RY, CZ, day, 9, 1.3); R.lamp(EAST - 0.6, 1.8, CZ, day, 4.5, 1.1);
    for (const x of [4.5, 14, 23, 31]) R.lamp(x, 7.6, CZ, [1, 0.87, 0.66], 7, 0.62);
    R.lamp(36.5, 2.6, CZ, [1, 0.85, 0.62], 4, 0.4);

    // --- where feet go
    yield;
    for (const s of [1, -1]) {
        const z = CZ + s * HALF, out = z + s * (DEEP - 1.5);
        const p = [WEST + 2, z, CHANCEL, z];
        for (let i = 0; i < 3; i++) p.push(mid(i) - 2.35, z, mid(i) - 2.35, out, mid(i) + 2.35, out, mid(i) + 2.35, z);
        g.line(...p, EAST, z, EAST, CZ + s * 1.22, 41.9, CZ + s * 1.22, 41.9, CZ + s * 2.15, 43.95, CZ + s * 2.15);
        g.rect(36.4 - 0.55, 36.4 + 0.55, z - s * 0.9, z);
    }
    g.rect(WEST, WEST + 1.9, N, S); g.rect(5.7, 6.7, CZ - 1.15, CZ + 1.15);
    const F = floor - 0.64;
    g.deck((x, z) => {
        const d = Math.abs(z - CZ);
        if (x > EAST) return d > 2.2 || x > 44.35 ? undefined : x > 43.95 ? F + 0.12 : x > 43.2 ? F + 0.22 : x > 42.85 ? F + 0.43 : floor;
        if (x < WEST || d > HALF + DEEP) return undefined;
        if (d > HALF) return x > CHANCEL && x < CHOIR ? floor + 0.12 : undefined;
        return floor + (x < CHANCEL + 0.18 ? 0.45 : x < CHANCEL + 0.54 ? 0.3 : x < CHANCEL + 0.9 ? 0.15 : 0);
    });

    yield;
    const group = R.finish([0.36, 0.33, 0.28]);
    group.position.y = floor;
    group.userData = { room: R, middle: g.out(24, CZ), reach: 60, name: 'Convent de Sant Bernadí', inside: (x, z) => { const [u, v] = g.back(x, z); return u > WEST && u < 41.7 && Math.abs(v - CZ) < HALF + DEEP; } };
    return group;
}

function bench(R, x, z, w = 2.2) {
    const col = rgb('#7a4f30');
    R.box('plain', x, 0.42, z, 0.36, 0.045, w, col);
    for (const y of [0.6, 0.78]) R.box('plain', x + 0.2, y, z, 0.035, 0.11, w, col);
    for (const s of [-1, 1]) { R.box('plain', x, 0, z + s * (w / 2 - 0.15), 0.34, 0.42, 0.05, col); R.box('plain', x + 0.2, 0.4, z + s * (w / 2 - 0.15), 0.05, 0.5, 0.05, col); }
}

// Three chapels on each side, from the altar to the entrance
function chapel(R, i, s) {
    const c = h => rgb(h), q = (a, b) => [c(a), c(b)], brown = '#5a3f2c', x = mid(i), z = CZ + s * (HALF + DEEP), w = 2.75, turn = s > 0 ? Math.PI : 0, h0 = 3.75;
    R.frame(x, 0, z, turn);
    const o = arched(0, w, 0.12, h0, w, 10), pts = o.map(p => [p.x, p.y]), hold = R.at.clone(), sgn = s > 0 ? -1 : 1;
    R.plate('plaster', o, 0, cream);
    R.box('ochre', 0, 0, DEEP / 2 + 0.1, 2 * w, 0.12, DEEP - 0.05, white, 0, 1.6);
    R.frame().patch('plaster', (u, v) => { const t = v * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(t)), f = t - k; return [x + sgn * (pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f), pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f, z - s * (DEEP - 0.15) * u]; }, 3, pts.length - 1, cream, [x, 3, z - s * 2]);
    for (const e of [-1, 1]) {                                 // back of the wall beside the arch, tiles and a picture
        R.at = hold.clone().multiply(new THREE.Matrix4().makeRotationY(-e * Math.PI / 2).setPosition(e * (w - 0.012), 0, DEEP * 0.5));
        for (let k = 0; k < 3; k++) R.pic('zigzag', (k - 1) * 1.2, 0.12, 0, 1.2, 1.2);
        R.framed(['p0', 'p6', 'p3', 'p7', 'p4', 'p1'][(i * 2 + (e + 1) / 2 + (s > 0 ? 1 : 0)) % 6], 0, 1.9, 0, 0.95, 1.5, i % 2 ? BLACK : GOLD, 0.09);
    }
    R.at = hold.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.12, 0));
    const base = { base: 1.35, h: 2.5, d: 0.35, r: 0.11, altar: { w: 2.5, candles: 4 } };
    const spec = s > 0 ? [
        { ...base, main: GOLD, field: 'gold', twist: 4, lanes: [{ w: 0.85, picture: 'p6' }, { w: 1.7, niche: c('#7a2620'), robe: q(brown, '#6b5038') }, { w: 0.85, picture: 'p1' }], attic: { w: 1.6, h: 1.1, picture: 'p5' }, crown: 'arc' },
        { ...base, main: OLD, field: 'goldblue', lanes: [{ w: 0.85 }, { w: 1.7, niche: c('#3a5470'), robe: q('#6b5038', brown) }, { w: 0.85 }], attic: { w: 1.6, h: 1.1, picture: 'p2' }, crown: 'triangle' },
        { ...base, main: rgb('#b99a5c'), field: 'bluemarble', plinth: 'redmarble', col: c('#8d4a38'), lanes: [{ w: 0.9, niche: c('#d9c9a4'), robe: q('#d8ccb2', brown) }, { w: 1.6, picture: 'w0' }, { w: 0.9, niche: c('#d9c9a4'), robe: q('#8c3a28', '#c79a45') }], attic: { w: 1.5, h: 1.0, picture: 'p7' }, crown: 'shell' },
    ] : [
        { ...base, main: GOLD, field: 'goldred', twist: 4, lanes: [{ w: 0.85 }, { w: 1.7, niche: c('#d9b866'), robe: q('#efe8da', '#3a6fae') }, { w: 0.85 }], attic: { w: 1.6, h: 1.1, picture: 'w1' }, crown: 'arc' },
        { ...base, main: OLD, field: 'gold', lanes: [{ w: 0.85, picture: 'p3' }, { w: 1.7, niche: c('#5a3a20'), robe: q(brown, '#6b5038') }, { w: 0.85, picture: 'p0' }], attic: { w: 1.6, h: 1.1, picture: 'p6' }, crown: 'triangle' },
        { ...base, main: GOLD, field: 'goldblue', lanes: [{ w: 0.85 }, { w: 1.7, niche: c('#efe0b8'), robe: q('#e8e2d2', '#c79a45') }, { w: 0.85 }], attic: { w: 1.6, h: 1.1, picture: 'p2' }, crown: 'shell' },
    ];
    R.retable(spec[i]);
    R.frame();
    R.lamp(x, 3.9, z - s * (DEEP - 0.6), [1, 0.84, 0.6], 3, 0.8);
}
