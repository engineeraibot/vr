// Corners in and around Carrer Forà after photos taken in the street in December 2026: the stone house with its low yard wall, the
// rough stone corner with Carrer des Pou, the yellow house at Carrer de Francesc Torrens i Nicolau, the unfinished house with
// the garden wall of big blocks, the cream house and the old shed at Carrer d'en Botelles, the gables at the corners of Carrer
// d'en Font with Carrer de Califòrnia and Carrer de Francesc Torrens i Nicolau. The walls and roofs come from houses.js, their
// colours from finish.js; here are the openings and what sticks out of the walls.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { opening } from './openings.js';
import { between, box } from './shapes.js';
import { rng } from './world.js';

const GREEN = '#1f4f3c', LEAF = '#2f7d5a', OCHRE = '#a8712f', TURQUOISE = '#58bd98', BROWN = '#5f3a2a', SHUT = '#6fae90', SEA = '#2f6b60', GREY = rgb('#85888a'), WHITE = rgb('#e6e4dc');
const SAND = rgb('#dcbd94'), IRON = [0.05, 0.05, 0.055];
const HOUSE = { yard: '3bed327e-6a98', rough: '73f1e473-f44b', next: 'aa09e1d9-f68f', yellow: '3c15ab91-0321', beside: 'be407174-d2da', bare: '04c9ffac-89bb', cream: 'c1b7f0b5-198d', long: 'e09a1b88-3692', rail: '749781a4-d225', shed: 'v582296', gable: '9c4e4497-8030', ashlar: '81b0c178-afcf' };

// The thickness of the walls round the openings: painted like the plaster outside
const INNER = { stone: rgb('#c9b18a'), aa09e1d9: rgb('#f3cf9a'), '3c15ab91': rgb('#f0cb96'), be407174: rgb('#f0cb96'), '81b0c178': rgb('#ecd0a4'), b9e29569: rgb('#fbeccb'), c1b7f0b5: rgb('#fbeccb'), e09a1b88: rgb('#fbeccb'), '04c9ffac': rgb('#6f675d') };

// 'house/part/wall': openings [kind, middle, height over the street, width, height, colour], metres from the left end
const OPEN = {
    [`${HOUSE.yard}/0/2`]: [['window', 2.35, 1.1, 1.0, 0.95, '#8d857a'], ['window', 2.48, 4.95, 1.0, 0.85, OCHRE], ['window', 5.03, 4.95, 0.95, 0.8, OCHRE], ['attic', 0.97, 5.6, 0.14, 0.26], ['attic', 6.96, 5.45, 0.14, 0.26]],
    [`${HOUSE.yard}/0/1`]: [['attic', 2.54, 5.35, 0.12, 0.42]],
    [`${HOUSE.yard}/0/0`]: [['window', 2.66, 4.75, 0.72, 0.95, OCHRE], ['attic', 0.6, 4.9, 0.14, 0.34]],
    [`${HOUSE.yard}/2/0`]: [],
    [`${HOUSE.yard}/2/1`]: [['garage', 3.1, 0.02, 1.0, 2.2, '#b9813f', 0.42]],
    [`${HOUSE.rough}/0/4`]: [],
    [`${HOUSE.rough}/0/5`]: [['attic', 3.08, 1.61, 0.75, 0.66], ['garage', 7.59, 0.02, 1.48, 2.28, '#948b7e', 0.25], ['window', 13.4, 0.84, 0.9, 1.29, '#8d8b86'], ['attic', 4.79, 4.22, 0.5, 0.5], ['attic', 8.63, 4.22, 0.75, 0.75]],
    [`${HOUSE.next}/0/1`]: [['window', 2.64, 1.12, 1.15, 1.13, TURQUOISE], ['persiana', 5.15, 0.02, 1.3, 2.38, TURQUOISE], ['window', 7.6, 1.12, 1.05, 1.13, TURQUOISE], ['window', 2.64, 4.12, 0.85, 0.92, TURQUOISE], ['persiana', 5.15, 3.4, 1.0, 1.95, TURQUOISE], ['window', 7.43, 4.62, 0.85, 1.0, BROWN]],
    [`${HOUSE.yellow}/1/4`]: [['persiana', 1.9, 0.02, 1.5, 2.4, GREEN], ['window', 3.9, 1.4, 0.4, 0.42, GREEN], ['persiana', 6.0, 0.02, 1.2, 2.4, GREEN], ['window', 7.7, 0.35, 0.55, 0.6, GREEN], ['window', 8.6, 1.85, 1.1, 1.5, GREEN], ['window', 2.2, 4.3, 1.0, 1.3, GREEN], ['window', 6.0, 4.3, 1.0, 1.3, GREEN], ['attic', 9.2, 5.25, 1.4, 0.6]],
    [`${HOUSE.yellow}/1/5`]: [['persiana', 2.57, 4.4, 1.0, 1.8, GREEN], ['window', 7.15, 4.5, 1.05, 1.3, GREEN], ['persiana', 7.2, 0.45, 0.8, 1.95, GREEN]],
    [`${HOUSE.yellow}/0/5`]: [['persiana', 1.45, 0.02, 0.95, 2.3, GREEN]],
    [`${HOUSE.yellow}/2/4`]: [],
    [`${HOUSE.beside}/1/2`]: [['window', 1.05, 4.1, 1.05, 1.05, GREEN], ['window', 4.7, 4.1, 1.05, 1.05, GREEN], ['window', 0.95, 0.85, 0.9, 1.2, GREEN]],
    [`${HOUSE.bare}/0/1`]: [['attic', 2.3, 2.45, 0.28, 0.65], ['attic', 3.75, 4.25, 0.3, 0.95]],
    [`${HOUSE.bare}/1/1`]: [],
    [`${HOUSE.bare}/0/2`]: [['attic', 2.4, 3.7, 0.85, 2.0], ['attic', 4.12, 3.7, 0.8, 2.0]],
    '587167b3-83d2/0/1': [],
    [`${HOUSE.shed}/0/5`]: [['garage', 1.87, 0.02, 2.46, 1.98, '#a9743f'], ['garage', 2.91, 2.5, 1.15, 1.33, '#a39c92']],
    [`${HOUSE.shed}/0/0`]: [], 'v585321/0/0': [],
    [`${HOUSE.gable}/0/0`]: [['roller', 2.32, 0.02, 1.85, 2.2], ['window', 2.14, 4.18, 0.72, 1.28, SHUT]],
    [`${HOUSE.gable}/3/0`]: [['window', 0.91, 4.38, 0.75, 1.32, SHUT], ['window', 0.8, 1.36, 0.72, 1.36, SHUT], ['attic', 1.81, 0.02, 0.46, 0.4]],
    [`${HOUSE.ashlar}/0/0`]: [['glass', 2.7, 4.97, 0.72, 1.0], ['window', 12.0, 3.95, 0.9, 1.25, SEA], ['attic', 8.74, 1.82, 0.52, 0.72], ['window', 11.0, 1.48, 0.95, 1.47, SEA]],
    [`${HOUSE.ashlar}/0/5`]: [['persiana', 2.68, 3.67, 0.85, 1.85, SEA], ['garage', 2.72, 0.02, 0.95, 2.48, '#4a382c', 0.3]],
    'f800f6cf-118f/0/0': [['persiana', 1.5, 0.02, 1.34, 2.15, SEA]],
    '62a22d18-1364/0/0': [['persiana', 0.95, 0.02, 1.84, 2.15, SEA], ['window', 1.8, 3.95, 0.95, 1.35, SEA]],
    'b9e29569-cb3f/0/5': [['window', 1.7, 5.1, 0.95, 1.2, '#c98f4c'], ['window', 4.2, 5.1, 0.95, 1.2, '#c98f4c']],
    [`${HOUSE.cream}/0/3`]: [['persiana', 2.53, 0.02, 1.08, 2.2, LEAF], ['window', 3.48, 1.5, 0.4, 0.42, LEAF], ['window', 4.51, 1.0, 0.75, 1.25, LEAF], ['window', 2.33, 4.0, 0.95, 1.2, LEAF], ['window', 4.4, 4.0, 0.93, 1.2, LEAF]],
    [`${HOUSE.cream}/0/2`]: [['garage', 1.3, 0.02, 0.8, 2.3, '#cdb68a']],
    [`${HOUSE.long}/0/3`]: [['attic', 6.2, 4.2, 0.35, 0.7], ['glass', 3.8, 4.2, 0.9, 1.1], ['glass', 4.3, 1.5, 0.45, 0.6], ['glass', 7.4, 1.5, 0.45, 0.6]],
    [`${HOUSE.rail}/0/4`]: [['window', 1.35, 0.97, 1.4, 1.2, BROWN], ['persiana', 4.69, 0.02, 1.26, 2.5, BROWN], ['window', 1.35, 3.94, 0.83, 1.15, BROWN], ['window', 4.86, 3.94, 0.83, 1.15, BROWN]],
};

function wall(world, key) {
    const [id, part, edge] = key.split('/'), P = world.data.buildings.find(b => b.id === id)?.v[part]?.pts;
    if (!P) return null;
    const p = P[edge], q = P[(+edge + 1) % P.length];
    const y = world.height((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    return { ...between(p, q, y), y };
}

// Before the houses are built: the openings
export function openFora(world) {
    for (const key in OPEN) {
        const f = wall(world, key);
        if (!f) continue;
        world.cutouts.set(key, () => OPEN[key].map(([kind, s, h, w, high, colour, deep]) => {
            const o = opening(kind, s, f.y + h, colour, 9, { w, h: high });
            return { ...o, plain: true, inner: INNER[key.split('-')[0]] || INNER.stone, ...deep && { d: deep } };
        }));
        world.handmade.add(key); world.exact.add(key);
    }
}

export function buildFora(world, materials) {
    const group = new THREE.Group(), M = {}, on = (id, k) => wall(world, `${id}/${k}`), r = rng('fora');
    for (const k of ['stone', 'rubble', 'plaster', 'plain', 'edges']) M[k] = new Mesher();
    const missing = Object.keys(OPEN).some(k => !wall(world, k));
    if (missing) return group;
    yard(M, k => on(HOUSE.yard, k), r);
    yellow(M, k => on(HOUSE.yellow, k), on(HOUSE.beside, '1/2'), r);
    cream(M, k => on(HOUSE.cream, k), r);
    bare(M, world, on(HOUSE.bare, '0/2'), r);
    shed(M, k => on(HOUSE.shed, k));
    gable(M, k => on(HOUSE.gable, k));
    ashlar(M, k => on(HOUSE.ashlar, k));
    sign(world, M.plain);
    for (const k in M) if (!M[k].empty) group.add(M[k].mesh(materials[k], true));
    return group;
}

const shade = (c, r, much = 0.16) => { const k = 1 - much / 2 + r() * much; return c.map(v => Math.min(1, v * k)); };

// Rows of slabs from `a` to `b`, leaving out the openings [from, to, foot, top]. `long`: shortest and longest slab.
function slabs(M, m, a, b, y0, rows, long, d, colour, r, holes = [], much = 0.16, joint = 0.012) {
    for (const h of rows) {
        let s = a - r() * long[0];
        while (s < b - 0.02) {
            const e = s + long[0] + r() * (long[1] - long[0]);
            let bits = [[Math.max(a, s), Math.min(b, e)]];
            for (const [p, q, low, top] of holes) if (low < y0 + h - 0.02 && top > y0 + 0.02) bits = bits.flatMap(([u, v]) => q <= u || p >= v ? [[u, v]] : [[u, p], [q, v]]);
            const col = shade(colour, r, much);
            for (const [u, v] of bits) if (v - u > 0.05) box(M, m, (u + v) / 2, y0 + joint, d / 2, v - u - 2 * joint, h - 2 * joint, d, col);
            // what is left of a slab under or over an opening that only reaches into this row
            for (const [p, q, low, top] of holes) for (const [y, z] of [[y0, Math.min(y0 + h, low)], [Math.max(y0, top), y0 + h]]) {
                const u = Math.max(a, s, p), v = Math.min(b, e, q);
                if (low < y0 + h - 0.02 && top > y0 + 0.02 && z - y > 0.03 && v - u > 0.03) box(M, m, (u + v) / 2, y, d / 2, v - u, z - y - joint, d, col);
            }
            s = e;
        }
        y0 += h;
    }
}

const holesOf = key => OPEN[key].map(([, s, h, w, high]) => [s - w / 2, s + w / 2, h, h + high]);
const pipe = (M, m, s, y0, y1, col, t = 0.09) => box(M, m, s, y0, 0.07, t, y1 - y0, t, col);

function yard(M, on, r) {
    const street = on('0/2'), low = on('2/1'), side = on('0/1');
    // the outlines of windows that were walled up, and the stones left at the corner for a house that never came
    for (const [f, a, b, y0, y1] of [[street, 9.2, 10.0, 4.8, 5.7], [side, 0.95, 1.95, 4.75, 5.85]]) {
        box(M.plain, f.m, (a + b) / 2, y0, 0.014, b - a, y1 - y0, 0.02, rgb('#e9d6b4'));
        for (const s of [a, b]) box(M.plain, f.m, s, y0, 0.016, 0.03, y1 - y0, 0.024, rgb('#b59f7a'));
        box(M.plain, f.m, (a + b) / 2, y1, 0.016, b - a + 0.03, 0.03, 0.024, rgb('#b59f7a'));
    }
    for (const y of [3.95, 4.65, 5.3]) box(M.stone, side.m, side.l - 0.24, y, 0.09, 0.46, 0.33, 0.2, SAND);
    // the yard wall: tiles along its sloping top, the frame of the door and the lid of the water meter
    for (let i = 0; i < 13; i++) { const s = 0.15 + i * 0.29; box(M.edges, low.m, s, 2.27 + s * 0.21, 0.02, 0.27, 0.09, 0.3, rgb('#b98f68')); }
    box(M.stone, low.m, 3.1, 2.24, 0.02, 1.35, 0.16, 0.06, rgb('#cfa678'));
    box(M.plain, low.m, 1.45, 0.5, 0.012, 0.56, 0.56, 0.024, rgb('#7e7b74')); box(M.plain, low.m, 1.45, 0.54, 0.016, 0.48, 0.48, 0.03, rgb('#b4ab99'));
    pipe(M.plain, on('0/0').m, 3.35, 2.1, 6.1, GREY);
}

function yellow(M, on, beside, r) {
    const FOOT = rgb('#d0b18c'), CAP = rgb('#dcc194'), rows = [0.22, 0.42, 0.42], deep = 0.04;
    const south = on('1/4'), north = on('1/5'), low = on('0/5');
    for (const [f, key] of [[south, `${HOUSE.yellow}/1/4`], [north, `${HOUSE.yellow}/1/5`], [low, `${HOUSE.yellow}/0/5`], [beside, `${HOUSE.beside}/1/2`]]) {
        const holes = holesOf(key);
        box(M.plain, f.m, f.l / 2, -0.4, 0.008, f.l, 0.4, 0.016, FOOT);
        slabs(M.plain, f.m, 0, f.l, 0, rows, [0.38, 0.62], deep, FOOT, r, holes, 0.42, 0.004);
        slabs(M.plain, f.m, 0, f.l, 1.06, [0.07], [2, 3], 0.075, CAP, r, holes, 0.04, 0);
    }
    // a moulding under the eaves, the pipe at the corner, the stone that keeps the wheels off it
    for (const f of [south, north]) { box(M.plain, f.m, f.l / 2, 6.55, 0.05, f.l + 0.1, 0.12, 0.1, rgb('#e0bf95')); box(M.plain, f.m, f.l / 2, 6.67, 0.09, f.l + 0.18, 0.12, 0.18, rgb('#e0bf95')); }
    pipe(M.plain, south.m, south.l - 0.35, 3.3, 6.6, GREY);
    pipe(M.plain, north.m, 0.75, 0, 3.3, rgb('#c79c68'));
    M.plain.add(new THREE.SphereGeometry(0.2, 12, 8).scale(1, 1.9, 1).translate(-0.05, 0.1, 0.22), north.m, rgb('#c3b28e'));
    // the railing of the terrace
    const top = 4.2 - low.y, n = Math.round(low.l / 0.12);
    for (const [y, t] of [[0.08, 0.025], [0.95, 0.04]]) box(M.plain, low.m, low.l / 2, top + y, -0.1, low.l, t, t, IRON);
    for (let i = 0; i <= n; i++) box(M.plain, low.m, low.l * i / n, top, -0.1, 0.016, 0.95, 0.016, IRON);
}

function cream(M, on, r) {
    const front = on('0/3'), side = on('0/2');
    for (const [f, key] of [[front, `${HOUSE.cream}/0/3`], [side, `${HOUSE.cream}/0/2`]]) {
        box(M.plain, f.m, f.l / 2, -0.4, 0.006, f.l, 0.4, 0.012, rgb('#857d72'));
        slabs(M.plain, f.m, 0, f.l, 0, [0.6, 0.6], [0.58, 0.62], 0.035, rgb('#857d72'), r, holesOf(key), 0.14, 0.006);
    }
    pipe(M.plain, front.m, front.l - 0.08, 0, 6.2, rgb('#c9c4b8'));
    pipe(M.plain, side.m, side.l - 0.25, 0, 3, rgb('#6c6d6e'));
    for (const [s, y, w, h] of [[0.32, 4.0, 0.3, 0.42], [0.28, 3.3, 0.22, 0.32], [0.55, 3.32, 0.16, 0.28]]) box(M.plain, front.m, s, y, 0.07, w, h, 0.14, WHITE);
    for (const [, s, h, w, high] of OPEN[`${HOUSE.cream}/0/3`]) if (h > 0.9 && w > 0.5) box(M.plain, front.m, s, h - 0.05, 0.03, w + 0.16, 0.05, 0.12, rgb('#e9dcb8'));
}

// The wall of the unfinished house towards its garden: hollow bricks between two bands of concrete, with planks nailed across the
// empty doorways; and the garden wall along the street, with its gate
function bare(M, world, f, r) {
    const BRICK = rgb('#bd6f55'), CONCRETE = rgb('#a39c92'), holes = [[1.95, 2.85, 3.7, 5.7], [3.7, 4.54, 3.7, 5.7]];
    slabs(M.plain, f.m, 0.3, f.l, 3.3, Array(14).fill(0.2), [0.4, 0.42], 0.02, BRICK, r, holes, 0.22, 0.006);
    box(M.plain, f.m, f.l / 2, 2.9, 0.05, f.l, 0.36, 0.14, CONCRETE);
    for (const y of [3.95, 4.45, 5.0]) box(M.plain, f.m, 3.35, y, 0.12, 4.3, 0.14, 0.04, rgb('#8b7d6c'));
    for (const s of [1.35, 5.3]) box(M.plain, f.m, s, 3.6, 0.08, 0.06, 1.6, 0.05, rgb('#7d6f60'));

    // [x, z]: from the corner of the house to the white house
    const a = [206.31, 147.11], b = [203.83, 137.05], g = world.height((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), { m, l } = between([a[0] + 0.09, a[1] - 0.02], [b[0] + 0.09, b[1] - 0.02], g), T = 0.42, OLD = rgb('#b9a283');
    const GATE = [0.75, 3.1, 2.1, 2.6], END = 3.55;                 // from, to, height where the arch begins, its top
    const top = s => 4.5 - 0.9 * s / END;
    const shape = new THREE.Shape([[0, -0.4], [GATE[0], -0.4], [GATE[0], GATE[2]]].map(p => new THREE.Vector2(...p))), mid = (GATE[0] + GATE[1]) / 2, half = (GATE[1] - GATE[0]) / 2;
    for (let i = 1; i < 12; i++) { const t = Math.PI * (1 - i / 12); shape.lineTo(mid + half * Math.cos(t), GATE[2] + (GATE[3] - GATE[2]) * Math.sin(t)); }
    for (const p of [[GATE[1], GATE[2]], [GATE[1], -0.4], [END, -0.4], [END, top(END)], [0, top(0)]]) shape.lineTo(...p);
    M.rubble.add(new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false }).translate(0, 0, -T), m, OLD, 3.4);
    for (let s = GATE[0]; s < GATE[1] - 0.05; s += 0.147) box(M.plain, m, s + 0.0735, 0.03, -0.2, 0.135, 2.6, 0.04, shade(rgb('#2c6a58'), r, 0.2));
    // blocks of sandstone, higher towards the white house
    const from = END, S = 6.4;
    box(M.stone, m, (from + l) / 2, -0.4, -T / 2 - 0.02, l - from, 2.88, T - 0.04, rgb('#8f7d62'));
    box(M.stone, m, (S + l) / 2, 2.4, -T / 2 - 0.02, l - S, 0.48, T - 0.04, rgb('#8f7d62'));
    slabs(M.plaster, m, from, l, -0.1, [0.55, 0.52, 0.5, 0.52, 0.5], [0.55, 1.25], 0.03, SAND, r, [], 0.34, 0.01);
    slabs(M.plaster, m, S, l, 2.49, [0.44], [0.6, 1.1], 0.03, SAND, r, [], 0.34, 0.01);
    box(M.plain, m, END + 0.25, 0.55, 0.02, 0.3, 0.42, 0.04, rgb('#8b8a80'));
    // what is left of the corner of an older house beside the white one
    for (let y = -0.1, i = 0; y < 6.2; y += 0.52, i++) box(M.stone, m, l + 0.17, y, -0.02, i % 2 ? 0.34 : 0.42, 0.5, 0.12, shade(rgb('#a8936f'), r, 0.3));
    world.addLine(...a, ...b);
}

// The patches of old plaster on the wall of the shed, and its gutter-less corner with the post of the signs
function shed(M, on) {
    const f = on('0/0'), post = rgb('#8b8f91');
    box(M.plaster, f.m, 2.93, 1.75, 0.012, 4.3, 1.68, 0.024, rgb('#fbeed2')); box(M.plaster, f.m, 2.93, 0.18, 0.008, 4.3, 1.57, 0.016, rgb('#d9d3c4'));
    box(M.plain, f.m, 1.15, -0.1, 0.4, 0.07, 3.1, 0.05, post);
    const disc = (r, h, y, n, tilt) => M.plain.add(new THREE.CylinderGeometry(r, r, 0.02, n, 1).rotateY(tilt).rotateX(Math.PI / 2).translate(1.15, y, 0.44), f.m, post);
    disc(0.27, 0, 2.75, 24, 0); disc(0.3, 0, 2.2, 3, Math.PI);
}

// The gable in Carrer de Califòrnia: smooth frames round garage and windows, long pipes, big stones at its end
function gable(M, on) {
    const a = on('0/0'), b = on('3/0'), frame = rgb('#dcc6a0'), P = rgb('#cfcfcb');
    const round = (f, s, w, y0, y1, side, over) => { for (const e of [-1, 1]) box(M.plaster, f.m, s + e * (w + side) / 2, y0, 0.01, side, y1 - y0, 0.02, frame); box(M.plaster, f.m, s, y1, 0.01, w + 2 * side, over, 0.02, frame); };
    round(a, 2.32, 1.85, 0, 2.22, 0.25, 0.55); round(b, 0.8, 0.72, 1.0, 2.72, 0.28, 0.9); round(b, 0.91, 0.75, 3.95, 5.7, 0.2, 0.14); round(b, 1.81, 0.46, 0, 0.42, 0.12, 0.3);
    box(M.plain, a.m, a.l / 2, 5.88, 0.08, a.l, 0.12, 0.12, P); box(M.plain, b.m, 2.05, 5.9, 0.08, 4.1, 0.12, 0.12, P);
    box(M.plain, b.m, 4.1, 3.85, 0.08, 0.12, 2.17, 0.12, P); box(M.plain, b.m, 3.4, 5.9, 0.08, 0.1, 1.0, 0.1, P);
    for (let y = -0.2, i = 0; y < 6.9; y += 0.42, i++) box(M.plaster, b.m, b.l - (i % 2 ? 0.36 : 0.45), y + 0.006, 0.01, i % 2 ? 0.72 : 0.9, 0.408, 0.03, rgb(['#d8c3a2', '#cdb899', '#dfcaa6'][i % 3]));
}

function ashlar(M, on) {
    const side = on('0/0'), front = on('0/5'), HOOD = rgb('#d9bc8c'), WOOD = rgb('#5a4030');
    for (const [s, y] of [[2.7, 6.0], [12.0, 5.25]]) box(M.plain, side.m, s, y, 0.08, 1.15, 0.07, 0.18, HOOD);
    for (const s of [2.36, 2.7, 3.04]) box(M.plain, side.m, s, 4.97, -0.1, 0.05, 1.0, 0.05, WOOD);
    for (const y of [4.97, 5.3, 5.62, 5.93]) box(M.plain, side.m, 2.7, y, -0.1, 0.72, 0.035, 0.05, WOOD);
    box(M.plain, front.m, 2.16, 0, -0.14, 0.09, 2.5, 0.3, WHITE);
    box(M.plain, front.m, 4.38, 1.45, 0.012, 0.34, 0.5, 0.024, rgb('#8d8b86'));
    box(M.plain, front.m, 0.85, 0, 0.08, 0.1, 5.7, 0.1, rgb('#b98058'));
    box(M.plain, front.m, 4.7, 3.55, 0.08, 0.26, 0.42, 0.16, WHITE); box(M.plain, front.m, 5.05, 3.42, 0.08, 0.2, 0.32, 0.16, WHITE);
}

// The back of the traffic sign at the corner of Carrer des Pou
function sign(world, plain) {
    const f = wall(world, `${HOUSE.rough}/0/5`), p = new THREE.Vector3(0.75, 0, 0.35).applyMatrix4(f.m), y = world.height(p.x, p.z), at = f.m.clone().setPosition(p.x, y, p.z);
    box(plain, at, 0, 0, 0, 0.07, 2.65, 0.05, GREY);
    plain.add(new THREE.CylinderGeometry(0.33, 0.33, 0.03, 8, 1).rotateY(Math.PI / 8).rotateX(Math.PI / 2).translate(0, 2.4, 0.04), at, rgb('#6f7376'));
    world.addCircle(p.x, p.z, 0.08);
}
