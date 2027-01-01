// The stone house on the corner of Carrer des Sol and Carrer d'en Font, and its neighbour with the blue shutters, after a photo
// taken in the street in January 2027: brown louvres, dressed stones round the openings, a moulding under the eaves, a side wall of
// rough stones, and the round traffic mirror on the corner. The walls come from houses.js, their stone from finish.js.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { opening } from './openings.js';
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
