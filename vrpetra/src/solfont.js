// The stone house on the corner of Carrer des Sol and Carrer d'en Font, and its neighbour with the blue shutters, after a photo
// taken in the street in January 2027: brown louvres, dressed stones round the openings, a moulding under the eaves, a side wall of
// rough stones, and the round traffic mirror on the corner. The walls come from houses.js, their stone from finish.js.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { opening, terrace } from './openings.js';
import { between, box } from './shapes.js';
import { rng } from './world.js';

const HOUSE = '544f8a57-8928', FRONT = `${HOUSE}/0/1`, BLUE = `${HOUSE}/0/0`, SIDE = `${HOUSE}/0/2`, EAVES = 6.2;
const BROWN = '#5d4233', SKY = '#6fa3ad', STONE = rgb('#d9b98c'), PIPE = rgb('#a89a86');

// 'house/part/wall': openings [kind, middle, height over the street, width, height, colour], metres from the left end
const OPEN = {
    [FRONT]: [['persiana', 1.69, 0.05, 1.3, 2.66, BROWN], ['persiana', 3.8, 0.72, 1.13, 1.97, BROWN], ['window', 0.48, 1.47, 0.48, 0.48, BROWN], ['window', 1.6, 4.52, 0.62, 1.13, BROWN], ['window', 3.88, 4.52, 0.62, 1.15, BROWN]],
    [BLUE]: [['persiana', 3.2, 0.03, 1.25, 2.65, SKY], ['window', 0.8, 1.05, 0.75, 1.4, SKY], ['window', 0.8, 4.3, 0.65, 1.15, SKY], ['window', 3.17, 4.33, 0.65, 1.15, SKY]],
    [SIDE]: [],
};

function wall(world, key) {
    const [id, part, edge] = key.split('/'), P = world.data.buildings.find(b => b.id === id)?.v[part]?.pts;
    if (!P) return null;
    const p = P[edge], q = P[(+edge + 1) % P.length], y = world.height((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    return { ...between(p, q, y), y };
}

// Before the houses are built: the openings
export function openSolFont(world) {
    for (const key in OPEN) {
        const f = wall(world, key);
        if (!f) continue;
        world.cutouts.set(key, () => OPEN[key].map(([kind, s, h, w, high, colour]) => ({ ...opening(kind, s, f.y + h, colour, 9, { w, h: high }), plain: true, inner: STONE })));
        world.handmade.add(key); world.exact.add(key);
    }
}

export function buildSolFont(world, materials) {
    const group = new THREE.Group(), M = {}, f = wall(world, FRONT), blue = wall(world, BLUE), side = wall(world, SIDE), r = rng('solfont');
    if (!f || !blue || !side) return group;
    for (const k of ['stone', 'plain']) M[k] = new Mesher();
    const shade = (c, much = 0.14) => { const k = 1 + (r() - 0.5) * much; return c.map(v => v * k); };

    // the moulding under the eaves, in three steps, with a deeper block at the corner
    for (const [y, h, d] of [[EAVES - 0.3, 0.1, 0.07], [EAVES - 0.2, 0.1, 0.15], [EAVES - 0.1, 0.09, 0.25]]) {
        box(M.stone, f.m, f.l / 2, y, d / 2, f.l, h, d, STONE);
        box(M.stone, f.m, f.l - 0.2, y, d / 2 + 0.03, 0.44, h, d + 0.06, STONE);
    }
    // big stones along the corner, long and short by turns on each side
    for (let y = -0.1, i = 0; y < EAVES - 0.35; i++) {
        const h = Math.min(0.34 + r() * 0.14, EAVES - 0.3 - y), long = i % 2, a = long ? 0.52 : 0.34, b = long ? 0.36 : 0.62;
        box(M.stone, f.m, f.l - a / 2 + 0.012, y, 0.006, a, h - 0.012, 0.02, shade(rgb('#f0d3a4')));
        box(M.stone, side.m, b / 2 - 0.012, y, 0.008, b, h - 0.012, 0.03, shade(rgb('#cdb693'), 0.25));
        y += h;
    }
    // the stones of the side wall stand out of their mortar, lumpy and close together
    const lump = new THREE.IcosahedronGeometry(1, 0);
    for (let y = 0.02; y < 7.3; y += 0.165) for (let s = y % 0.33 < 0.165 ? 0.62 : 0.5; s < side.l - 0.06;) {
        const w = 0.13 + r() * 0.17, x = s + w / 2, h = 0.062 + r() * 0.03;
        if (r() < 0.86 && y + 0.15 < EAVES + x * 0.235) M.plain.add(lump.clone().rotateX(r() * 6).rotateY(r() * 6).scale(w * 0.52, h, 0.035 + r() * 0.03).rotateZ((r() - 0.5) * 0.5).translate(x, y + 0.07 + (r() - 0.5) * 0.04, 0.005), side.m, shade(rgb('#c3a67c'), 0.34));
        s += w + 0.03;
    }
    // sills, the number over the door, the rain pipe between both houses
    box(M.stone, f.m, 3.8, 0.66, 0.03, 1.3, 0.06, 0.1, STONE);
    for (const s of [1.6, 3.88]) box(M.stone, f.m, s, 4.47, 0.02, 0.72, 0.05, 0.07, STONE);
    for (const s of [0.8, 3.17]) box(M.plain, blue.m, s, 4.26, 0.03, 0.8, 0.04, 0.09, rgb(SKY));
    box(M.plain, f.m, 1.69, 2.79, 0.006, 0.13, 0.11, 0.014, rgb('#a98f68'));
    box(M.plain, f.m, 0.07, 2.15, 0.06, 0.08, EAVES - 2.45, 0.08, PIPE);
    box(M.plain, blue.m, 4.55, 1.55, 0.006, 0.36, 0.4, 0.014, rgb('#d5dadb'));         // tiles beside the blue door

    // the traffic mirror: a round glass under a red edge, on an arm from the corner, turned to both streets
    const corner = new THREE.Vector3(f.l + 0.12, 3.35, 0.3).applyMatrix4(f.m), look = Math.atan2(1, 0.42);
    const at = new THREE.Matrix4().makeRotationY(look).scale(new THREE.Vector3(0.82, 0.82, 1)).setPosition(corner);
    const disc = (R, d, z, seg, col, squash = 1) => M.plain.add(new THREE.CylinderGeometry(R * squash, R, d, seg, 1).rotateX(Math.PI / 2).translate(0, 0, z), at, col);
    disc(0.37, 0.04, -0.03, 28, rgb('#8b8f91')); disc(0.36, 0.03, 0.005, 28, rgb('#9fb0bb'), 0.94); disc(0.31, 0.02, 0.03, 28, rgb('#b9c9d2'), 0.8);
    for (let i = 1; i < 14; i++) {                      // the red edge above
        const a = Math.PI * i / 14;
        M.plain.add(new THREE.BoxGeometry(0.095, 0.04, 0.15).rotateZ(a + Math.PI / 2).translate(Math.cos(a) * 0.385, Math.sin(a) * 0.385, 0.03), at, rgb('#c4552f'));
    }
    M.plain.add(new THREE.BoxGeometry(0.05, 0.05, 0.4).translate(0, 0, -0.22), at, rgb('#6f7376'));

    // the sign without parking on both sides of the street, out from the wall of the blue house
    const sign = new THREE.Matrix4().makeRotationY(Math.PI / 2).premultiply(blue.m.clone().setPosition(new THREE.Vector3(4.0, 3.6, 0.42).applyMatrix4(blue.m)));
    for (const [R, d, col] of [[0.3, 0.02, '#8b8f91'], [0.29, 0.03, '#b8322e'], [0.235, 0.036, '#27509a']]) M.plain.add(new THREE.CylinderGeometry(R, R, d, 26, 1).rotateX(Math.PI / 2).translate(0, 0, 0.01), sign, rgb(col));
    box(M.plain, blue.m, 4.0, 3.58, 0.1, 0.03, 0.04, 0.22, rgb('#6f7376'));

    for (const k in M) group.add(M[k].mesh(materials[k]));
    return group;
}

// Further along the street: the narrow stone house with a tiled window, wall to wall with its neighbours, and the grey house with
// a deep doorway under an arched balcony, after a photo of the same day.
const NARROW = '1cc1c0af-8832/1/0', ARCHED = '3e9d65aa-0655/1/0', CEMENT = rgb('#c2bbb1'), LIME = rgb('#e9e4da');

export function openSolRow(world) {
    const a = wall(world, NARROW), b = wall(world, ARCHED);
    if (a) world.cutouts.set(NARROW, () => [['garage', 2.03, 0.05, 1.4, 2.28, '#4a3a34'], ['glass', 1.92, 4.05, 1.0, 1.12], ['window', 0.68, 1.35, 0.46, 0.45, '#55463c']].map(([kind, s, h, w, high, colour]) =>
        ({ ...opening(kind, s, a.y + h, colour, 9, { w, h: high }), plain: true, inner: kind === 'glass' ? LIME : STONE, ...kind === 'glass' && { d: 0.3 } })));
    if (b) world.cutouts.set(ARCHED, () => [
        { ...opening('porch', 2.6, b.y + 0.02, '#8a857d', 9, { w: 2.8, h: 2.3 }), plain: true, inner: CEMENT },
        { ...opening('window', 0.62, b.y + 1.45, '#8d8a84', 9, { w: 0.36, h: 0.4 }), plain: true, inner: CEMENT },
        { ...terrace(1.05, 3.05, 1.95, 1.3, true, [], CEMENT), y0: b.y + 2.95, y1: b.y + 4.9, rise: 0.95, plain: true, bare: true, inner: CEMENT },
    ]);
    for (const [k, f] of [[NARROW, a], [ARCHED, b]]) if (f) { world.handmade.add(k); world.exact.add(k); }
}

export function buildSolRow(world, materials) {
    const group = new THREE.Group(), M = {}, a = wall(world, NARROW), b = wall(world, ARCHED);
    if (!a || !b) return group;
    for (const k of ['stone', 'plain']) M[k] = new Mesher();
    // the door: a leaf with narrow panes, a light above, a letter box and the cover of the meter beside it
    box(M.plain, a.m, 2.03, 2.0, -0.1, 1.4, 0.3, 0.06, rgb('#3d322e')); box(M.plain, a.m, 2.03, 2.05, -0.065, 1.28, 0.2, 0.02, rgb('#8fa0a5'));
    for (const [s, w] of [[1.5, 0.1], [2.1, 0.07]]) for (const [y, h] of [[0.35, 0.5], [0.95, 0.4], [1.45, 0.4]]) box(M.plain, a.m, s, y, -0.125, w, h, 0.03, rgb('#9fb0b6'));
    box(M.plain, a.m, 1.68, 0.1, -0.13, 0.03, 1.9, 0.04, rgb('#2c2421')); box(M.plain, a.m, 1.78, 1.05, -0.08, 0.04, 0.22, 0.05, rgb('#b9bcbd'));
    box(M.plain, a.m, 1.05, 0.95, 0.06, 0.28, 0.34, 0.12, rgb('#232427')); box(M.plain, a.m, 0.62, 0.35, 0.008, 0.46, 0.5, 0.016, rgb('#a8a298'));
    // blue and white tiles in the right side of the window, and its sill
    const blue = rgb('#3d5a86'), white = rgb('#e8ebee');
    for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) box(M.plain, a.m, 2.415, 4.05 + i * 0.0933, -0.05 - j * 0.0933, 0.012, 0.0933, 0.0933, (i + j) % 2 ? blue : white);
    // dark frames of the window
    for (const [x, w] of [[1.45, 0.07], [1.92, 0.07], [2.38, 0.07]]) box(M.plain, a.m, x, 4.05, -0.28, w, 1.12, 0.04, rgb('#2e2622'));
    for (const y of [4.05, 5.1]) box(M.plain, a.m, 1.92, y, -0.28, 1.0, 0.07, 0.04, rgb('#2e2622'));
    box(M.stone, a.m, 1.92, 4.0, 0.0, 1.16, 0.05, 0.16, STONE);
    // tiles laid on the top of the wall, and the grey rain pipes at both ends of the grey house
    const top = world.data.buildings.find(h => h.id === NARROW.slice(0, 13)).v[1].tops?.[0] || [a.y + 6.3, a.y + 6.3];
    for (const s of [0.2, 2.5, 4.75]) box(M.stone, a.m, s, top[0] - a.y, -0.08, 0.42, 0.06, 0.3, rgb('#b39673'));
    box(M.plain, b.m, -0.06, 0.1, 0.07, 0.09, 5.3, 0.09, rgb('#9a9d9f')); box(M.plain, b.m, b.l - 0.08, 2.7, 0.06, 0.08, 2.7, 0.08, rgb('#9a9d9f'));
    // the brown door at the back of the doorway, the door and the wooden rail of the balcony, the cover of the meter
    box(M.plain, b.m, 1.95, 0.05, -1.17, 1.15, 2.2, 0.05, rgb('#5f3b2b')); box(M.plain, b.m, 1.95, 0.75, -1.14, 0.8, 1.35, 0.03, rgb('#2b2e30'));
    box(M.plain, b.m, 2.6, 0.02, -1.195, 2.8, 2.3, 0.01, rgb('#8d877e')); box(M.plain, b.m, 2.05, 2.96, -1.29, 2.0, 1.94, 0.01, rgb('#a59e94'));
    box(M.plain, b.m, 2.05, 2.97, -1.27, 0.95, 1.75, 0.04, rgb('#6a3c28'));
    for (const y of [3.02, 3.82]) box(M.plain, b.m, 2.05, y, -0.12, 2.0, 0.06, 0.06, rgb('#4a3a30'));
    for (let i = 1; i < 17; i++) box(M.plain, b.m, 1.05 + i * 2 / 17, 3.05, -0.12, 0.035, 0.8, 0.035, rgb('#4a3a30'));
    box(M.plain, b.m, 0.62, 0.35, 0.008, 0.42, 0.55, 0.016, rgb('#b3b1ac'));
    for (const k in M) group.add(M[k].mesh(materials[k]));
    return group;
}
