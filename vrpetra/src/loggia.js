// The modern house in Carrer d'en Font after a photo taken in the street in December 2026: a garage and a double door of wood,
// a loggia with a glass railing beside a box of green louvres, and a terrace under a roof on pairs of columns. The walls come
// from houses.js, their colour from finish.js.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { between, box, leaf, roof } from './shapes.js';

const HOUSE = '5c318e47-6839', KEY = `${HOUSE}/0/3`;
// metres from the left end of the front and above the street
const GARAGE = [0.68, 3.95, 3.35], DOOR = [5.42, 7.24, 3.35], LOGGIA = [3.1, 7.33, 3.86, 6.8], SILL = 4.88, RAIL = 5.3, SHALLOW = [2.05, 3.1, 4.88, 6.6], TOP = 8.1, SLAB = 9.55;
const IVORY = rgb('#fbefd3'), MARBLE = rgb('#8f877d'), GREEN = rgb('#1f4538'), DARK = rgb('#4d2c1e'), STEEL = rgb('#b9bcbd'), GLASS = rgb('#2a3034');

function front(world) {
    const P = world.data.buildings.find(b => b.id === HOUSE)?.v[0]?.pts;
    if (!P) return null;
    const p = P[3], q = P[0], y = world.height((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    return { ...between(p, q, y), y };
}

// Before the houses are built: the openings
export function openLoggia(world) {
    const f = front(world);
    if (!f) return;
    const hole = (a, b, y0, y1) => ({ a, b, y0: f.y + y0, y1: f.y + y1, rise: 0, through: true });
    world.cutouts.set(KEY, () => [hole(GARAGE[0], GARAGE[1], -0.05, GARAGE[2]), hole(DOOR[0], DOOR[1], -0.05, DOOR[2]), hole(...SHALLOW), hole(...LOGGIA)]);
    world.handmade.add(KEY); world.exact.add(KEY);
}

export function buildLoggia(world, materials) {
    const group = new THREE.Group(), f = front(world), M = {};
    if (!f) return group;
    for (const k of ['plaster', 'plain', 'openings', 'roofs']) M[k] = new Mesher();
    const { m, l } = f;
    // the four sides of an opening and its back, `d` deep; without a top or a back where something else closes it
    const niche = (a, b, y0, y1, d, col, back = true) => {
        for (const s of [a - 0.02, b + 0.02]) box(M.plaster, m, s, y0, -d / 2, 0.04, y1 - y0, d, col);
        box(M.plaster, m, (a + b) / 2, y0 - 0.04, -d / 2, b - a, 0.04, d, col); box(M.plaster, m, (a + b) / 2, y1, -d / 2, b - a, 0.04, d, col);
        if (back) box(M.plaster, m, (a + b) / 2, y0, -d - 0.02, b - a, y1 - y0, 0.04, col);
    };
    garage(M, m, niche); door(M, m, niche);
    // slabs of marble at the foot of the pillars, a step
    for (const [a, b] of [[GARAGE[1], DOOR[0]], [DOOR[1], l]]) box(M.plain, m, (a + b) / 2, -0.4, 0.012, b - a, 0.85, 0.024, MARBLE);
    box(M.plain, m, (DOOR[0] + DOOR[1]) / 2, -0.4, -0.02, DOOR[1] - DOOR[0] + 0.2, 0.5, 0.36, MARBLE);
    box(M.plain, m, 4.4, 1.2, 0.01, 0.32, 0.7, 0.03, rgb('#a88f55')); box(M.plain, m, 5.23, 1.05, 0.06, 0.26, 0.32, 0.12, rgb('#eceae4')); box(M.plain, m, 5.23, 1.45, 0.01, 0.14, 0.16, 0.03, STEEL);

    // first floor: a shallow panel, the box of louvres, the loggia
    niche(...SHALLOW, 0.12, IVORY);
    // the loggia: open to the terrace over its rear half, where the windows of the rooms behind look out
    const D = 2.85, H = 1.55, [a, b, y0, y1] = LOGGIA, BOX = 4.4, high = SLAB + 0.8;
    box(M.plaster, m, (a + b) / 2, y0 - 0.04, -D / 2, b - a, 0.04, D, IVORY); box(M.plaster, m, (a + b) / 2, y1, -H / 2, b - a, 0.3, H, IVORY);
    box(M.plaster, m, b + 0.02, y0, -D / 2, 0.04, TOP - y0, D, IVORY); box(M.plaster, m, BOX - 0.02, y0, -D / 2 - 0.1, 0.04, TOP - y0, D, IVORY);
    box(M.plaster, m, (BOX + b) / 2, y0, -D - 0.02, b - BOX, high - y0, 0.04, IVORY);
    box(M.plaster, m, (a + RAIL) / 2, y0, -0.1, RAIL - a, SILL - y0, 0.2, IVORY);
    louvres(M, m, a, BOX, SILL, 6.65, 0.02);
    box(M.plain, m, BOX, SILL, -0.7, 0.07, 1.85, 1.4, GREEN); box(M.plain, m, (a + BOX) / 2, 6.65, -0.7, BOX - a, 0.15, 1.4, GREEN);
    leaf(M.openings, m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(BOX + 0.02, 0, -2.0)), 'persiana', 0, y0 + 0.03, 1.1, 2.5, 0.02, GREEN);
    for (const y of [6.35, 7.95]) { box(M.plain, m, 5.05, y, -D + 0.02, 0.62, 0.95, 0.05, rgb('#5a3524')); box(M.plain, m, 5.05, y + 0.07, -D + 0.03, 0.48, 0.81, 0.05, GLASS); }
    // glass railing
    box(M.plain, m, (RAIL + b) / 2, 5.0, -0.06, b - RAIL, 0.05, 0.05, STEEL);
    for (const s of [RAIL + 0.04, b - 0.04]) box(M.plain, m, s, y0, -0.06, 0.03, 1.15, 0.03, STEEL);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(b - RAIL - 0.1, 1.05).translate((RAIL + b) / 2, y0 + 0.58, -0.06).applyMatrix4(m), new THREE.MeshLambertMaterial({ color: '#cfdcd9', transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }));
    group.add(pane);

    // the terrace on top: a wall set back, pairs of columns, a thin roof that rises towards the back
    const back = 3.0, W = l + 0.6, c = l / 2 - 0.25;
    box(M.plain, m, l / 2, TOP, -0.1, l + 0.04, 0.05, 0.34, rgb('#cdbd9b'));
    box(M.plaster, m, l / 2, TOP - 0.1, -back, l, SLAB - TOP + 0.95, 0.12, IVORY);
    for (const [s, w] of [[1.9, 1.6], [6.4, 1.2]]) { box(M.plain, m, s, TOP + 0.02, -back + 0.05, w, 2.0, 0.06, GLASS); box(M.plain, m, s, TOP + 0.02, -back + 0.08, 0.06, 2.0, 0.05, rgb('#5a4030')); }
    for (const s of [2.5, 2.95, 4.88, 5.33]) M.plaster.add(new THREE.CylinderGeometry(0.12, 0.12, SLAB - TOP + 0.2, 14).translate(s, (TOP + SLAB) / 2 + 0.1, -0.35), m, rgb('#f7efdf'));
    const rise = 0.289, from = 0.8, to = -5.3, at = (s, z, up) => new THREE.Vector3(s, SLAB + (from - z) * rise + up, z).applyMatrix4(m).toArray();
    const x0 = c - W / 2, x1 = c + W / 2, O = [0, 0], quad = (p, col) => M.plain.quad(...p, O, O, O, O, col), T = 0.16, UNDER = rgb('#efe8d8');
    quad([at(x0, to, 0), at(x1, to, 0), at(x1, from, 0), at(x0, from, 0)], UNDER);
    roof(M.roofs, at(x0, from, T), at(x1, from, T), at(x1, to, T), at(x0, to, T));
    quad([at(x0, from, 0), at(x1, from, 0), at(x1, from, T), at(x0, from, T)], STEEL);
    quad([at(x0, to, 0), at(x0, from, 0), at(x0, from, T), at(x0, to, T)], UNDER); quad([at(x1, from, 0), at(x1, to, 0), at(x1, to, T), at(x1, from, T)], UNDER);
    // rain pipe at the left
    box(M.plain, m, 0.06, 3.4, 0.1, 0.1, SLAB - 3.4, 0.1, STEEL);
    for (const k in M) if (!M[k].empty) group.add(M[k].mesh(materials[k], true));
    return group;
}

// Upright boards in three leaves that fold up
function garage(M, m, niche) {
    const [a, b, top] = GARAGE, tones = ['#b07a3c', '#a87238', '#b98344', '#a06b34'].map(c => rgb(c)), n = 30, w = (b - a) / n;
    niche(a, b, -0.05, top, 0.2, IVORY, false);
    [[0, 1.31, 0.8], [1.33, 2.57, 1], [2.59, top, 0.92]].forEach(([y0, y1, k], j) => {
        for (let i = 0; i < n; i++) box(M.plain, m, a + w * (i + 0.5), y0, -0.18, w - 0.008, y1 - y0, 0.04, tones[(i * 7 + j * 3) % 4].map(v => v * k));
    });
    box(M.plain, m, (a + b) / 2, 0, -0.21, b - a, top, 0.02, rgb('#3a2816'));
}

// Two panelled leaves with bars to pull them, and a window over them
function door(M, m, niche) {
    const [a, b, top] = DOOR, c = (a + b) / 2, light = rgb('#5f3826');
    niche(a, b, -0.05, top, 0.35, IVORY, false);
    box(M.plain, m, c, 0.1, -0.33, b - a, top - 0.1, 0.05, DARK);
    box(M.plain, m, c, 2.5, -0.3, b - a - 0.24, 0.72, 0.03, rgb('#5d666a'));
    box(M.plain, m, c, 2.32, -0.3, b - a, 0.1, 0.06, DARK);
    for (const e of [-1, 1]) for (const [y, h] of [[0.25, 0.75], [1.15, 1.08]]) box(M.plain, m, c + e * 0.45, y, -0.3, 0.62, h, 0.03, light);
    for (const e of [-1, 1]) box(M.plain, m, c + e * 0.43, 1.05, -0.26, 0.6, 0.06, 0.04, STEEL);
    box(M.plain, m, c, 0.1, -0.3, 0.02, 2.2, 0.035, rgb('#2a1710'));
}

function louvres({ plain }, m, a, b, y0, y1, z) {
    const n = Math.round((y1 - y0) / 0.075), slat = rgb('#28564a');
    box(plain, m, (a + b) / 2, y0, z - 0.06, b - a, y1 - y0, 0.02, rgb('#1d3d33'));
    for (const s of [a + 0.03, (a + b) / 2, b - 0.03]) box(plain, m, s, y0, z - 0.02, 0.06, y1 - y0, 0.06, GREEN);
    for (let i = 0; i < n; i++) box(plain, m, (a + b) / 2, y0 + (i + 0.2) * (y1 - y0) / n, z - 0.03, b - a, 0.045, 0.04, slat);
}
